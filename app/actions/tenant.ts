"use server";

import { bigstarterConfig } from "@/bigstarter.config";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { getRoleByName } from "@/supabase/helper/roles";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/api/supabase-server";

import { tenantRepository } from "@/supabase/repositories/tenants";
import { membershipRepository } from "@/supabase/repositories/memberships";
import { jurnalMengajarSupabase } from "@/lib/jurnalmengajar-supabase";
import { generateUniqueTenantCode, generateRandomSlugSuffix } from "@/lib/tenant";
import { resolveTenantAuthorityFull } from "@/lib/billing/tenant-auth";
import { PERMISSIONS, hasPermission } from "@/modules/rbac/shared";
import { z } from "zod";

const createTenantInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama sekolah minimal harus memiliki 2 karakter.")
    .max(100, "Nama sekolah maksimal 100 karakter."),
  plan: z.string().max(50).optional().nullable(),
  school_code: z.string().max(255).optional().nullable(),
  school_ids: z.string().max(4000).optional().nullable()
});

// Selalu gunakan service-role client untuk operasi sistem (tidak pernah fallback ke anon key).
const systemSupabase = supabaseAdmin;

export async function createTenant(formData: FormData) {
  const defaultSupabase = await createServerClient();
  const {
    data: { user }
  } = await defaultSupabase.auth.getUser();

  if (!user) {
    return { redirect: "/login?next=/create-tenant" };
  }

  try {
    const rawName = formData.get("name") as string;
    const rawPlan = formData.get("plan") as string;
    const rawSchoolCode = formData.get("school_code") as string;
    const rawSchoolIds = formData.get("school_ids") as string;

    const validated = createTenantInputSchema.safeParse({
      name: rawName,
      plan: rawPlan,
      school_code: rawSchoolCode,
      school_ids: rawSchoolIds
    });

    if (!validated.success) {
      return { error: validated.error.issues[0]?.message || "Input form tidak valid." };
    }

    const { name } = validated.data;

    // Plan tidak boleh ditentukan oleh klien: semua tenant baru memakai model shared & paket free.
    const config = bigstarterConfig.database.multiTenancy;
    let finalModel: "SHARED" | "ISOLATED" = config.forceModelGlobally || "SHARED";

    if (!config.forceModelGlobally) {
      if (finalModel === "SHARED" && !config.allowModel1Shared) {
        return { error: "Registrasi Model 1 (Shared) sedang dinonaktifkan." };
      }
      if (finalModel === "ISOLATED" && !config.allowModel2Isolated) {
        return { error: "Registrasi Model 2 (Isolated) sedang dinonaktifkan." };
      }
    }

    let slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    const tenantsRepo = await tenantRepository(supabaseAdmin);
    const membershipsRepo = await membershipRepository(supabaseAdmin);

    // [SECURITY] Batasi pembuatan sekolah: 1 akun hanya boleh memiliki/membuat 1 sekolah (sebagai Owner).
    // Pengguna tetap bisa bergabung sebagai member/admin di sekolah lain.
    const { data: ownerRole } = await getRoleByName("Owner", "id", supabaseAdmin);

    if (ownerRole) {
      const { count: ownedTenantCount } = await membershipsRepo
        .query()
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("role_id", ownerRole.id);

      if ((ownedTenantCount ?? 0) >= 1) {
        return { error: "Akun Anda sudah memiliki 1 sekolah. 1 akun hanya dapat membuat 1 sekolah utama (namun Anda tetap dapat bergabung ke sekolah lain via undangan)." };
      }
    }

    const { data: existingTenant } = await tenantsRepo
      .query()
      .select("slug")
      .eq("slug", slug)
      .maybeSingle();

    if (existingTenant) {
      const suffix = generateRandomSlugSuffix(4);
      slug = `${slug}-${suffix}`;
    }

    // Kode sekolah selalu dibuat server-side agar tidak bisa membajak kode sekolah lain.
    const finalSchoolCode = await generateUniqueTenantCode("FREE", supabaseAdmin);
    const schoolList = finalSchoolCode ? [finalSchoolCode] : [];

    const { data: newTenant, error: tenantError } = await tenantsRepo
      .insert({
        name: name.trim(),
        slug: slug,
        db_model: finalModel,
        school_code: finalSchoolCode
      })
      .select()
      .single();

    if (tenantError || !newTenant) {
      console.error("createTenant: gagal insert tenant:", tenantError);
      return { error: "Gagal mendaftarkan sekolah baru." };
    }

    // Sync to tenant_schools junction table
    if (schoolList.length > 0) {
      await syncTenantSchoolsInternal(newTenant.id, schoolList, supabaseAdmin);
    }

    // Pastikan kode sekolah terdaftar di tabel schools agar aplikasi mobile guru langsung terhubung
    if (finalSchoolCode) {
      try {
        const { jurnalMengajarSupabaseAdmin } = await import("@/lib/jurnalmengajar-supabase");
        await jurnalMengajarSupabaseAdmin.from("schools").upsert(
          {
            name: name.trim(),
            code: finalSchoolCode,
            subscription_plan: "free",
            status: "active",
            max_teachers: 30
          },
          { onConflict: "code" }
        );
      } catch (schoolErr) {
        console.warn("Notice upserting school on createTenant:", schoolErr);
      }
    }

    const { error: membershipError } = await membershipsRepo.insert({
      user_id: user.id,
      tenant_id: newTenant.id,
      role_id: ownerRole?.id ?? null
    });

    if (membershipError) {
      console.error("createTenant: gagal insert membership:", membershipError);
      return { error: "Gagal membuat akses membership." };
    }

    // Buat langganan trial 1 tahun otomatis tepat setelah tenant dibuat
    try {
      const now = new Date();
      const endsAt = new Date(now);
      endsAt.setFullYear(endsAt.getFullYear() + 1);

      const { error: subInsertErr } = await supabaseAdmin.from("subscriptions").insert({
        tenant_id: newTenant.id,
        user_id: user.id,
        plan_id: null,
        status: "trialing",
        provider: "trial",
        starts_at: now.toISOString(),
        ends_at: endsAt.toISOString(),
        cancel_at_period_end: true
      });

      if (subInsertErr) {
        console.error("Gagal insert trial subscriptions di createTenant:", subInsertErr);
      }
    } catch (subErr) {
      console.warn("Gagal membuat data trial subscription otomatis:", subErr);
    }

    if (finalModel === "ISOLATED") {
      const { error: rpcError } = await supabaseAdmin.rpc("create_new_tenant_schema", {
        tenant_subdomain: slug
      });

      if (rpcError) {
        console.error("createTenant: gagal menyiapkan schema tenant:", rpcError);
        return {
          error: "Tenant terdaftar, namun gagal menyiapkan ruang penyimpanan data. Silakan hubungi dukungan."
        };
      }
    }

    const cookieStore = await cookies();
    cookieStore.set("active_tenant_id", newTenant.id, {
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax"
    });

    return { success: true, slug: newTenant.slug };
  } catch (error: any) {
    console.error("Error pada server action createTenant:", error);
    return {
      error: "Terjadi kesalahan internal pada server saat memproses data."
    };
  }
}

import { verifyInviteToken } from "@/lib/invite/token";
import { invitationRepository } from "@/supabase/repositories/invitations";

export async function setupRegistrationTenant(params: {
  userId?: string;
  regType: "create" | "join";
  orgName?: string;
  inviteCode?: string;
  schoolCode?: string;
}) {
  const { regType, orgName, inviteCode } = params;

  const defaultSupabase = await createServerClient();
  const {
    data: { user },
    error: authError
  } = await defaultSupabase.auth.getUser();

  if (authError || !user) {
    return { error: "Pengguna tidak terautentikasi." };
  }

  const userId = user.id;
  const sessionEmail = (user.email || "").trim().toLowerCase();

  try {
    const cookieStore = await cookies();

    if (regType === "create") {
      const name = (orgName || "").trim();
      if (name.length < 2) {
        return { error: "Nama sekolah minimal harus 2 karakter." };
      }

      let slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

      const tenantsRepo = await tenantRepository(systemSupabase);
      const membershipsRepo = await membershipRepository(systemSupabase);

      // [SECURITY] Block creation if user already has a tenant (Free tier limit = 1)
      const { count: existingCount } = await membershipsRepo
        .query()
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);

      if ((existingCount ?? 0) >= 1) {
        return { error: "Anda telah mencapai batas maksimum (1 sekolah) untuk paket Gratis." };
      }
      const { data: existingTenant } = await tenantsRepo
        .query()
        .select("slug")
        .eq("slug", slug)
        .maybeSingle();

      if (existingTenant) {
        const suffix = generateRandomSlugSuffix(4);
        slug = `${slug}-${suffix}`;
      }

      const finalSchoolCode = await generateUniqueTenantCode("FREE", supabaseAdmin);

      const { data: newTenant, error: tenantError } = await tenantsRepo
        .insert({
          name: name,
          slug: slug,
          db_model: "SHARED",
          school_code: finalSchoolCode
        })
        .select()
        .single();

      if (tenantError || !newTenant) {
        console.error("setupRegistrationTenant: gagal insert tenant:", tenantError);
        return { error: "Gagal membuat sekolah baru." };
      }

      // Pastikan kode sekolah terdaftar di tabel schools agar aplikasi mobile guru langsung terhubung
      if (finalSchoolCode) {
        try {
          const { jurnalMengajarSupabaseAdmin } = await import("@/lib/jurnalmengajar-supabase");
          await jurnalMengajarSupabaseAdmin.from("schools").upsert(
            {
              name: name.trim(),
              code: finalSchoolCode,
              subscription_plan: "free",
              status: "active",
              max_teachers: 30
            },
            { onConflict: "code" }
          );
        } catch (schoolErr) {
          console.warn("Notice upserting school on setupRegistrationTenant:", schoolErr);
        }
      }

      const { data: ownerRole } = await getRoleByName("Owner", "id", systemSupabase);

      const { error: membershipError } = await membershipsRepo.insert({
        user_id: userId,
        tenant_id: newTenant.id,
        role_id: ownerRole?.id ?? null
      });

      if (membershipError) {
        console.error("setupRegistrationTenant: gagal insert membership:", membershipError);
        return { error: "Gagal membuat keanggotaan." };
      }

      cookieStore.set("active_tenant_id", newTenant.id, {
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
      });

      // Buat langganan trial 1 tahun otomatis tepat setelah tenant dibuat
      try {
        const { supabaseAdmin } = await import("@/lib/api/supabase-server");
        const now = new Date();
        const endsAt = new Date(now);
        endsAt.setFullYear(endsAt.getFullYear() + 1);

        const { error: subInsertErr } = await supabaseAdmin.from("subscriptions").insert({
          tenant_id: newTenant.id,
          user_id: userId,
          plan_id: null,
          status: "trialing",
          provider: "trial",
          starts_at: now.toISOString(),
          ends_at: endsAt.toISOString(),
          cancel_at_period_end: true
        });

        if (subInsertErr) {
          console.error("Gagal insert trial subscriptions di setupRegistrationTenant:", subInsertErr);
        }
      } catch (subErr) {
        console.warn("Gagal membuat data trial subscription otomatis:", subErr);
      }

      // Catat WEB_REGISTER ke audit_logs
      try {
        const { supabaseAdmin } = await import("@/lib/api/supabase-server");
        await supabaseAdmin.from("audit_logs").insert({
          action: "WEB_REGISTER",
          entity: "auth",
          user_id: userId,
          user_role: "owner",
          payload_changes: { tenant_name: name, tenant_slug: newTenant.slug }
        });
      } catch (logErr) {
        console.warn("Gagal mencatat audit log WEB_REGISTER:", logErr);
      }

      return { success: true, tenantSlug: newTenant.slug, tenantId: newTenant.id };
    } else {
      // JOIN OPTION: hanya menerima signed invite token (HMAC) yang terikat ke email undangan.
      const code = (inviteCode || "").trim();
      if (!code) {
        return { error: "Silakan masukkan kode atau token sekolah." };
      }

      const tenantsRepo = await tenantRepository(systemSupabase);
      const membershipsRepo = await membershipRepository(systemSupabase);
      const invitationsRepo = await invitationRepository(systemSupabase);

      let targetTenantId: string | null = null;
      let targetRoleId: string | null = null;
      let invitationIdToDelete: string | null = null;

      const tokenPayload = verifyInviteToken(code);
      if (!tokenPayload) {
        return { error: "Kode atau token sekolah tidak valid atau tidak ditemukan." };
      }

      if (!sessionEmail || sessionEmail !== tokenPayload.e.toLowerCase()) {
        return { error: "Token undangan tidak sesuai dengan akun Anda." };
      }

      const { data: invite } = await invitationsRepo
        .query()
        .select("id, tenant_id, role_id, email")
        .eq("id", tokenPayload.i)
        .maybeSingle();

      if (!invite) {
        return { error: "Kode atau token sekolah tidak valid atau tidak ditemukan." };
      }

      if ((invite.email || "").trim().toLowerCase() !== sessionEmail) {
        return { error: "Token undangan tidak sesuai dengan akun Anda." };
      }

      targetTenantId = invite.tenant_id;
      targetRoleId = invite.role_id;
      invitationIdToDelete = invite.id;

      if (!targetTenantId) {
        return { error: "Kode atau token sekolah tidak valid atau tidak ditemukan." };
      }

      const { data: targetTenant } = await tenantsRepo
        .query()
        .select("id, slug, status")
        .eq("id", targetTenantId)
        .maybeSingle();

      if (!targetTenant || targetTenant.status === "deleted") {
        return { error: "Kode atau token sekolah tidak valid atau tidak ditemukan." };
      }

      // ── Cek batas kuota anggota berdasarkan paket sekolah aktual ──
      const { checkSeatLimit } = await import("@/lib/billing/enforcer");
      const seatCheck = await checkSeatLimit(targetTenantId);

      // Cek apakah membership sudah ada
      const { data: existingMembership } = await membershipsRepo
        .query()
        .select("id")
        .eq("user_id", userId)
        .eq("tenant_id", targetTenantId)
        .maybeSingle();

      if (!existingMembership) {
        if (!seatCheck.allowed) {
          return {
            error: `Sekolah ini sudah mencapai batas maksimal ${seatCheck.max} anggota pada paket ${seatCheck.planName}. Silakan hubungi pemilik sekolah untuk meningkatkan paket.`
          };
        }

        const { error: memErr } = await membershipsRepo.insert({
          user_id: userId,
          tenant_id: targetTenantId,
          role_id: targetRoleId
        });

        if (memErr) {
          console.error("setupRegistrationTenant: gagal join membership:", memErr);
          return { error: "Gagal bergabung ke sekolah." };
        }
      }

      if (invitationIdToDelete) {
        await invitationsRepo.query().delete().eq("id", invitationIdToDelete);
      }

      cookieStore.set("active_tenant_id", targetTenantId, {
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
      });

      return {
        success: true,
        tenantSlug: targetTenant.slug || "",
        tenantId: targetTenantId
      };
    }
  } catch (err: any) {
    console.error("Error pada setupRegistrationTenant:", err);
    return { error: "Gagal memproses pendaftaran sekolah." };
  }
}

async function userIsTenantMember(
  supabase: any,
  userId: string,
  tenantId: string
): Promise<boolean> {
  if (!userId || !tenantId) return false;
  try {
    const authority = await resolveTenantAuthorityFull(supabase, userId, tenantId);
    if (authority.isSuperadmin || authority.roleName) return true;
  } catch {
    // fall through to explicit membership check
  }
  try {
    const { data } = await supabaseAdmin
      .from("memberships")
      .select("id")
      .eq("user_id", userId)
      .eq("tenant_id", tenantId)
      .maybeSingle();
    return Boolean(data);
  } catch {
    return false;
  }
}

async function syncTenantSchoolsInternal(
  tenantId: string,
  schoolCodesOrIds: string[],
  dbClient: any
) {
  if (!tenantId) return;
  try {
    const cleanList = (schoolCodesOrIds || [])
      .flatMap((c) => (typeof c === "string" ? c.split(",") : []))
      .map((c) => c.trim())
      .filter(Boolean);

    // Hapus relasi lama
    await dbClient.from("tenant_schools").delete().eq("tenant_id", tenantId);

    if (cleanList.length > 0) {
      const records = Array.from(new Set(cleanList)).map((codeOrId) => ({
        tenant_id: tenantId,
        school_id: codeOrId,
        school_code: codeOrId
      }));

      const { error } = await dbClient.from("tenant_schools").insert(records);
      if (error) {
        console.warn("Notice inserting tenant_schools:", error.message);
      }
    }
  } catch (err) {
    console.error("Error pada syncTenantSchools:", err);
  }
}

/**
  * Helper untuk menyinkronkan daftar sekolah terpilih ke junction table tenant_schools
  */
export async function syncTenantSchools(tenantId: string, schoolCodesOrIds: string[]) {
  if (!tenantId) return;
  const supabase = await createServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return;

  const authority = await resolveTenantAuthorityFull(supabase, user.id, tenantId);
  if (!hasPermission(authority.permissions, PERMISSIONS.organizationUpdate)) {
    return;
  }

  // Hanya izinkan sinkronisasi kode yang sudah tervalidasi & tersimpan di tenants.school_code
  // (mencegah pemanggilan server action langsung dengan kode sekolah tenant lain).
  const { data: tenant } = await supabaseAdmin
    .from("tenants")
    .select("school_code")
    .eq("id", tenantId)
    .maybeSingle();
  if (!tenant) return;

  const allowedCodes = new Set(
    String(tenant.school_code || "")
      .split(",")
      .map((c: string) => c.trim().toLowerCase())
      .filter(Boolean)
  );
  const requested = (schoolCodesOrIds || [])
    .flatMap((c) => (typeof c === "string" ? c.split(",") : []))
    .map((c) => c.trim())
    .filter(Boolean);
  if (requested.some((c) => !allowedCodes.has(c.toLowerCase()))) {
    return;
  }

  await syncTenantSchoolsInternal(tenantId, requested, supabaseAdmin);
}

/**
 * Server Action untuk mengambil daftar sekolah milik user aktif (Bypasses browser RLS issues).
 */
export async function getUserOrganizationsAction() {
  try {
    const { supabaseAdmin } = await import("@/lib/api/supabase-server");
    const { getUserTenants } = await import("@/services/tenant");
    let tenants = await getUserTenants();

    if (!tenants || tenants.length === 0) {
      // Fallback 1: Query supabaseAdmin directly for memberships of currentUser
      const defaultSupabase = await createServerClient();
      const {
        data: { user }
      } = await defaultSupabase.auth.getUser();

      if (user) {
        const { data: mems } = await supabaseAdmin
          .from("memberships")
          .select("tenant_id, tenants(id, name, slug, logo)")
          .eq("user_id", user.id);

        if (mems && mems.length > 0) {
          tenants = mems
            .filter((m: any) => m.tenants)
            .map((m: any) => ({
              roleId: "member",
              roleName: "Member",
              permissions: [],
              tenant: m.tenants
            }));
        }
      }
    }

    return (tenants || []).map((t) => ({
      id: t.tenant.id,
      name: t.tenant.name,
      slug: t.tenant.slug,
      logo: t.tenant.logo || null
    }));
  } catch (err) {
    console.error("Error pada getUserOrganizationsAction:", err);
    return [];
  }
}

/**
 * Server Action untuk mengambil daftar sekolah terhubung bagi user aktif & tenant (Bypasses browser RLS).
 */
export async function getUserSchoolsAction(tenantSlug?: string) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return [];

    const dbClient = supabaseAdmin;
    const list: any[] = [];
    const addedIds = new Set<string>();

    // 1. Ambil dari user_schools
    const { data: uSchools } = await dbClient
      .from("user_schools")
      .select("id, user_id, school_id, role, school_code, schools(name, code)")
      .eq("user_id", user.id);

    (uSchools || []).forEach((item: any) => {
      const sId = item.school_id || item.school_code || item.id;
      if (sId && !addedIds.has(sId.toString())) {
        addedIds.add(sId.toString());
        list.push({
          id: item.id,
          user_id: item.user_id,
          school_id: sId.toString(),
          role: item.role || "Guru",
          school_name: item.schools?.name || item.school_code || "Sekolah",
          school_code: item.schools?.code || item.school_code || ""
        });
      }
    });

    // 2. Ambil tenant aktif (dari parameter tenantSlug atau cookie active_tenant_id)
    // hanya jika user terverifikasi sebagai anggota tenant tersebut.
    let targetTenant: any = null;
    if (tenantSlug) {
      const { data: tData } = await dbClient
        .from("tenants")
        .select("id, name, school_code")
        .eq("slug", tenantSlug)
        .maybeSingle();

      if (!tData) return list;

      const isMember = await userIsTenantMember(supabase, user.id, tData.id);
      if (!isMember) return list;
      targetTenant = tData;
    }

    if (!targetTenant) {
      const cookieStore = await cookies();
      const activeId = cookieStore.get("active_tenant_id")?.value;
      if (activeId) {
        const { data: tData } = await dbClient
          .from("tenants")
          .select("id, name, school_code")
          .eq("id", activeId)
          .maybeSingle();
        if (tData && (await userIsTenantMember(supabase, user.id, tData.id))) {
          targetTenant = tData;
        }
      }
    }

    if (targetTenant) {
      // Ambil dari tenant_schools
      const { data: tSchools } = await dbClient
        .from("tenant_schools")
        .select("school_id, school_code")
        .eq("tenant_id", targetTenant.id);

      (tSchools || []).forEach((ts: any) => {
        const sId = ts.school_id || ts.school_code;
        if (sId && !addedIds.has(sId.toString())) {
          addedIds.add(sId.toString());
          list.push({
            id: sId.toString(),
            user_id: user.id,
            school_id: sId.toString(),
            role: "Guru",
            school_name: ts.school_code || targetTenant.name || "Sekolah",
            school_code: ts.school_code || ""
          });
        }
      });

      if (targetTenant.school_code) {
        targetTenant.school_code.split(",").forEach((codeStr: string) => {
          const trimmed = codeStr.trim();
          if (trimmed && !addedIds.has(trimmed)) {
            addedIds.add(trimmed);
            list.push({
              id: trimmed,
              user_id: user.id,
              school_id: trimmed,
              role: "Guru",
              school_name: targetTenant.name ? `${targetTenant.name} (${trimmed})` : trimmed,
              school_code: trimmed
            });
          }
        });
      }
    }

    return list;
  } catch (err) {
    console.error("Error pada getUserSchoolsAction:", err);
    return [];
  }
}

export async function getTenantDashboardDataAction(
  tenantId?: string | null,
  tenantSlug?: string,
  schoolCode?: string | null
) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return { members: [], subscription: null, transactions: [] };

    let resolvedTenantId = tenantId || null;
    let targetTenant: any = null;

    if (resolvedTenantId && resolvedTenantId !== "fallback" && !resolvedTenantId.startsWith("direct-")) {
      const { data: t } = await supabaseAdmin
        .from("tenants")
        .select("id, name, slug, school_code")
        .eq("id", resolvedTenantId)
        .maybeSingle();
      targetTenant = t;
    }

    if (!targetTenant && tenantSlug) {
      const { data: t } = await supabaseAdmin
        .from("tenants")
        .select("id, name, slug, school_code")
        .eq("slug", tenantSlug)
        .maybeSingle();
      targetTenant = t;
    }

    if (!targetTenant) {
      return { members: [], subscription: null, transactions: [] };
    }

    const isMember = await userIsTenantMember(supabase, user.id, targetTenant.id);
    if (!isMember) {
      return { members: [], subscription: null, transactions: [] };
    }

    resolvedTenantId = targetTenant.id;

    // Removed Auto-repair logic that automatically inserted users into tenants they visit.

    const membersMap = new Map<string, any>();

    // Fetch auth users for accurate names & emails from Supabase Auth admin
    let authUserMap = new Map<string, any>();
    try {
      const { data: authUsers } = await systemSupabase.auth.admin.listUsers();
      if (authUsers?.users) {
        authUserMap = new Map(authUsers.users.map((u) => [u.id, u]));
      }
    } catch (authErr) {
      console.warn("Notice fetching auth users:", authErr);
    }

    // 1. Query Bigstarter DB memberships for this specific tenant
    const { data: rawMemberships } = await systemSupabase
      .from("memberships")
      .select("id, user_id, created_at, role_id, roles(id, name)")
      .eq("tenant_id", resolvedTenantId);

    if (rawMemberships && rawMemberships.length > 0) {
      const userIds = rawMemberships.map((m: any) => m.user_id).filter(Boolean);
      const { data: profs } = await systemSupabase
        .from("profiles")
        .select("*")
        .in("id", userIds);

      const profMap = new Map((profs || []).map((p: any) => [p.id, p]));
      rawMemberships.forEach((m: any) => {
        const prof = profMap.get(m.user_id);
        const authUser = authUserMap.get(m.user_id);

        const realName =
          prof?.full_name ||
          prof?.name ||
          prof?.username ||
          authUser?.user_metadata?.full_name ||
          authUser?.user_metadata?.name ||
          (authUser?.email ? authUser.email.split("@")[0] : null) ||
          "Workspace Member";

        const realEmail =
          prof?.email ||
          authUser?.email ||
          "";

        membersMap.set(m.user_id, {
          id: m.id,
          user_id: m.user_id,
          created_at: m.created_at,
          role_id: m.role_id,
          profiles: {
            id: m.user_id,
            full_name: realName,
            email: realEmail,
            avatar: prof?.avatar || prof?.avatar_url || null
          },
          roles: m.roles || { id: "member", name: "Member" }
        });
      });
    }

    const membersList = Array.from(membersMap.values());

    // 4. Fetch Subscription
    let { data: subData } = await systemSupabase
      .from("subscriptions")
      .select("*")
      .eq("tenant_id", resolvedTenantId)
      .maybeSingle();

    if (!subData && targetTenant) {
      try {
        const now = new Date();
        const endsAt = new Date(now);
        endsAt.setFullYear(endsAt.getFullYear() + 1);

        const { data: newSub } = await systemSupabase
          .from("subscriptions")
          .insert({
            tenant_id: resolvedTenantId,
            plan_id: null,
            status: "trialing",
            provider: "trial",
            starts_at: now.toISOString(),
            ends_at: endsAt.toISOString(),
            cancel_at_period_end: true
          })
          .select("*")
          .maybeSingle();

        if (newSub) {
          subData = newSub;
        }
      } catch (autoSubErr) {
        console.warn("Gagal auto-provision subscription di getTenantDashboardDataAction:", autoSubErr);
      }
    }

    // Pastikan tagihan perpanjangan otomatis terbit jika mendekati jatuh tempo
    if (resolvedTenantId && subData) {
      try {
        const { ensureUpcomingInvoiceForTenant } = await import("@/lib/billing/invoice-generator");
        await ensureUpcomingInvoiceForTenant(resolvedTenantId, subData, targetTenant?.slug);
      } catch (invErr) {
        console.warn("Gagal memastikan upcoming invoice di getTenantDashboardDataAction:", invErr);
      }
    }

    // 5. Fetch Transactions
    const { data: txsData } = await systemSupabase
      .from("transactions")
      .select("*")
      .eq("tenant_id", resolvedTenantId)
      .order("created_at", { ascending: false })
      .limit(5);

    return {
      members: membersList,
      subscription: subData || null,
      transactions: txsData || []
    };
  } catch (err) {
    console.error("Error pada getTenantDashboardDataAction:", err);
    return { members: [], subscription: null, transactions: [] };
  }
}

export async function getTenantSubscriptionStatusAction(tenantSlug: string) {
  const inactive = {
    ok: false,
    status: "inactive",
    endsAt: null as string | null,
    isExpired: false,
    isActive: false
  };
  try {
    const supabase = await createServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return inactive;

    const slug = (tenantSlug || "").trim();
    if (!slug) return inactive;

    const { data: tenant } = await supabaseAdmin
      .from("tenants")
      .select("id, name, slug")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return inactive;
    }

    const isMember = await userIsTenantMember(supabase, user.id, tenant.id);
    if (!isMember) return inactive;

    let { data: sub } = await supabaseAdmin
      .from("subscriptions")
      .select("id, status, ends_at, starts_at")
      .eq("tenant_id", tenant.id)
      .maybeSingle();

    // Auto-create 1-year trial if missing
    if (!sub) {
      const now = new Date();
      const endsAt = new Date(now);
      endsAt.setFullYear(endsAt.getFullYear() + 1);

      const { data: newSub, error: createErr } = await supabaseAdmin
        .from("subscriptions")
        .insert({
          tenant_id: tenant.id,
          plan_id: null,
          status: "trialing",
          provider: "trial",
          starts_at: now.toISOString(),
          ends_at: endsAt.toISOString(),
          cancel_at_period_end: true
        })
        .select("id, status, ends_at, starts_at")
        .maybeSingle();

      if (!createErr && newSub) {
        sub = newSub;
      }
    }

    if (!sub) {
      return {
        ok: true,
        status: "none",
        endsAt: null as string | null,
        isExpired: false,
        isActive: true
      };
    }

    const endsAt = sub.ends_at ? new Date(sub.ends_at) : null;
    const isExpired = endsAt ? new Date().getTime() > endsAt.getTime() : false;
    const isActive = (sub.status === "active" || sub.status === "trialing") && !isExpired;

    return {
      ok: true,
      tenantId: tenant.id,
      status: sub.status,
      endsAt: sub.ends_at,
      isExpired,
      isActive
    };
  } catch (err: any) {
    console.error("Error in getTenantSubscriptionStatusAction:", err);
    return inactive;
  }
}

/**
 * Server Action agar pengguna dapat Keluar dari Sekolah (Leave Organization) atas inisiatif sendiri.
 */
export async function leaveTenantAction(tenantSlugOrId: string): Promise<{
  success?: boolean;
  redirectUrl?: string;
  error?: string;
}> {
  try {
    const defaultSupabase = await createServerClient();
    const {
      data: { user }
    } = await defaultSupabase.auth.getUser();

    if (!user) {
      return { error: "Tidak terautentikasi." };
    }

    const dbClient = systemSupabase || supabaseAdmin || defaultSupabase;

    // 1. Cari data tenant secara aman (hindari error syntax UUID postgresql)
    const cleanIdentifier = (tenantSlugOrId || "").trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanIdentifier);

    let tenantQuery = dbClient.from("tenants").select("id, name, slug");
    if (isUuid) {
      tenantQuery = tenantQuery.eq("id", cleanIdentifier);
    } else {
      tenantQuery = tenantQuery.eq("slug", cleanIdentifier);
    }

    let { data: tenant } = await tenantQuery.maybeSingle();

    // Fallback: jika tidak ketemu dan bukan UUID, coba cari dari cookie active_tenant_id
    if (!tenant) {
      const cookieStore = await cookies();
      const activeId = cookieStore.get("active_tenant_id")?.value;
      if (activeId) {
        const { data: fallbackTenant } = await dbClient
          .from("tenants")
          .select("id, name, slug")
          .eq("id", activeId)
          .maybeSingle();
        if (fallbackTenant) {
          tenant = fallbackTenant;
        }
      }
    }

    if (!tenant) {
      return { error: "Sekolah tidak ditemukan." };
    }

    // 2. Cari membership user ini di tenant tersebut
    const { data: myMembership } = await dbClient
      .from("memberships")
      .select("id, role_id, roles(id, name)")
      .eq("user_id", user.id)
      .eq("tenant_id", tenant.id)
      .maybeSingle();

    if (!myMembership) {
      return { error: "Anda bukan anggota dari sekolah ini." };
    }

    const roleName = ((myMembership as any)?.roles?.name || "").toLowerCase();

    // 3. Jika user adalah Owner, periksa apakah ada Owner lain
    if (roleName === "owner") {
      const { data: ownerRole } = await dbClient
        .from("roles")
        .select("id")
        .ilike("name", "owner")
        .maybeSingle();

      if (ownerRole) {
        const { count: ownerCount } = await dbClient
          .from("memberships")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenant.id)
          .eq("role_id", ownerRole.id);

        if ((ownerCount ?? 1) <= 1) {
          return {
            error:
              "Sebagai satu-satunya Pemilik (Owner), Anda tidak dapat Keluar dari Sekolah ini. Silakan transfer kepemilikan ke anggota lain terlebih dahulu, atau hapus sekolah jika sudah tidak digunakan."
          };
        }
      }
    }

    // 4. Hapus keanggotaan user dari sekolah
    const { error: delErr } = await dbClient
      .from("memberships")
      .delete()
      .eq("id", myMembership.id);

    if (delErr) {
      console.error("leaveTenantAction: gagal hapus membership:", delErr);
      return { error: "Gagal Keluar dari Sekolah." };
    }

    // 5. Catat audit log
    try {
      const { recordAuditLog } = await import("@/lib/audit");
      await recordAuditLog({
        tenantId: tenant.id,
        userId: user.id,
        action: "MEMBER_LEFT",
        entity: "membership",
        entityId: myMembership.id,
        payloadChanges: {
          tenant_name: tenant.name,
          tenant_slug: tenant.slug
        }
      });
    } catch (auditErr) {
      console.warn("Gagal mencatat audit log saat member keluar:", auditErr);
    }

    // 6. Cari sekolah lain yang masih dimiliki / diikuti oleh user
    const { data: otherMemberships } = await dbClient
      .from("memberships")
      .select("tenant_id, tenants(id, slug, status)")
      .eq("user_id", user.id);

    const validOtherTenants = (otherMemberships || [])
      .map((m: any) => m.tenants)
      .filter((t: any) => t && t.status !== "deleted" && t.id !== tenant.id);

    const cookieStore = await cookies();

    if (validOtherTenants.length > 0) {
      const nextTenant = validOtherTenants[0];
      cookieStore.set("active_tenant_id", nextTenant.id, {
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
      });
      return { success: true, redirectUrl: `/${nextTenant.slug}/dashboard` };
    } else {
      cookieStore.delete("active_tenant_id");
      return { success: true, redirectUrl: "/create-tenant" };
    }
  } catch (err: any) {
    console.error("Error pada leaveTenantAction:", err);
    return { error: "Terjadi kesalahan internal pada server." };
  }
}

