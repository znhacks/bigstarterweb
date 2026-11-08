"use server";

import { bigstarterConfig } from "@/bigstarter.config";
import { createClient as createSystemClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { getRoleByName } from "@/supabase/helper/roles";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/api/supabase-server";

import { tenantRepository } from "@/supabase/repositories/tenants";
import { membershipRepository } from "@/supabase/repositories/memberships";
import { jurnalMengajarSupabase } from "@/lib/jurnalmengajar-supabase";
import { generateUniqueTenantCode } from "@/lib/tenant";
import { z } from "zod";

const createTenantInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama organisasi minimal harus memiliki 2 karakter.")
    .max(100, "Nama organisasi maksimal 100 karakter."),
  plan: z.string().max(50).optional().nullable(),
  school_code: z.string().max(255).optional().nullable(),
  school_ids: z.string().max(4000).optional().nullable()
});

const serviceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY &&
  !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("your_")
    ? process.env.SUPABASE_SERVICE_ROLE_KEY
    : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const systemSupabase = createSystemClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  serviceKey,
  {
    db: { schema: "public" },
    auth: { persistSession: false }
  }
);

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

    const { name, plan: requestedPlan, school_code: schoolCode, school_ids: schoolIdsRaw } = validated.data;

    const config = bigstarterConfig.database.multiTenancy;
    let finalModel: "SHARED" | "ISOLATED" = requestedPlan === "ENTERPRISE" ? "ISOLATED" : "SHARED";

    if (config.forceModelGlobally) {
      finalModel = config.forceModelGlobally;
    } else {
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

    // [SECURITY] Batasi pembuatan organisasi: 1 akun hanya boleh memiliki/membuat 1 organisasi (sebagai Owner).
    // Pengguna tetap bisa bergabung sebagai member/admin di organisasi lain.
    const { data: ownerRole } = await getRoleByName("Owner", "id", supabaseAdmin);
    
    if (ownerRole) {
      const { count: ownedTenantCount } = await membershipsRepo
        .query()
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("role_id", ownerRole.id);

      if ((ownedTenantCount ?? 0) >= 1) {
        return { error: "Akun Anda sudah memiliki 1 organisasi. 1 akun hanya dapat membuat 1 organisasi utama (namun Anda tetap dapat bergabung ke organisasi lain via undangan)." };
      }
    }

    const { data: existingTenant } = await tenantsRepo
      .query()
      .select("slug")
      .eq("slug", slug)
      .maybeSingle();

    if (existingTenant) {
      const suffix = Math.random().toString(36).substring(2, 6);
      slug = `${slug}-${suffix}`;
    }

    let schoolList: string[] = [];
    if (schoolIdsRaw) {
      try {
        schoolList = JSON.parse(schoolIdsRaw);
      } catch {
        schoolList = schoolCode ? schoolCode.split(",") : [];
      }
    } else if (schoolCode) {
      schoolList = schoolCode.split(",");
    }

    const finalSchoolCode =
      schoolCode && schoolCode.trim().length > 0
        ? schoolCode.trim()
        : await generateUniqueTenantCode(requestedPlan || "FREE", supabaseAdmin);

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
      return { error: tenantError?.message || "Gagal mendaftarkan organisasi baru." };
    }

    // Sync to tenant_schools junction table
    if (schoolList.length > 0) {
      await syncTenantSchools(newTenant.id, schoolList);
    }

    // Pastikan kode sekolah terdaftar di tabel schools agar aplikasi mobile guru langsung terhubung
    if (finalSchoolCode) {
      try {
        const { jurnalMengajarSupabaseAdmin } = await import("@/lib/jurnalmengajar-supabase");
        await jurnalMengajarSupabaseAdmin.from("schools").upsert(
          {
            name: name.trim(),
            code: finalSchoolCode,
            subscription_plan: (requestedPlan || "free").toLowerCase(),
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
      return { error: membershipError.message || "Gagal membuat akses membership." };
    }

    // Buat langganan trial 1 tahun otomatis tepat setelah tenant dibuat
    try {
      const now = new Date();
      const endsAt = new Date(now);
      endsAt.setFullYear(endsAt.getFullYear() + 1);

      // Cek apakah plan_id ada di database plans (jika tidak, isi null agar tidak kena foreign key error)
      let finalPlanId: string | null = null;
      if (requestedPlan) {
        const { data: validPlan } = await supabaseAdmin
          .from("plans")
          .select("id")
          .eq("id", requestedPlan)
          .maybeSingle();
        if (validPlan) finalPlanId = validPlan.id;
      }

      const { error: subInsertErr } = await supabaseAdmin.from("subscriptions").insert({
        tenant_id: newTenant.id,
        user_id: user.id,
        plan_id: finalPlanId,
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
        return {
          error: `Tenant terdaftar, namun gagal menyiapkan ruang penyimpanan data: ${rpcError.message}`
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
      error: error?.message || "Terjadi kesalahan internal pada server saat memproses data."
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
  let { userId, regType, orgName, inviteCode, schoolCode } = params;

  if (!userId) {
    const defaultSupabase = await createServerClient();
    const {
      data: { user }
    } = await defaultSupabase.auth.getUser();
    if (user) {
      userId = user.id;
    }
  }

  const isPrecheck = userId === "precheck";

  if (!userId && !isPrecheck) {
    return { error: "Pengguna tidak terautentikasi." };
  }

  try {
    const cookieStore = await cookies();

    if (regType === "create") {
      const name = (orgName || "").trim();
      if (name.length < 2) {
        return { error: "Nama organisasi minimal harus 2 karakter." };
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
        return { error: "Anda telah mencapai batas maksimum (1 organisasi) untuk paket Gratis." };
      }
      const { data: existingTenant } = await tenantsRepo
        .query()
        .select("slug")
        .eq("slug", slug)
        .maybeSingle();

      if (existingTenant) {
        const suffix = Math.random().toString(36).substring(2, 6);
        slug = `${slug}-${suffix}`;
      }

      const finalSchoolCode =
        schoolCode && schoolCode.trim().length > 0
          ? schoolCode.trim()
          : await generateUniqueTenantCode("FREE", supabaseAdmin);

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
        return { error: tenantError?.message || "Gagal membuat organisasi baru." };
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
        return { error: membershipError.message || "Gagal membuat keanggotaan." };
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
      // JOIN OPTION
      const code = (inviteCode || "").trim();
      if (!code) {
        return { error: "Silakan masukkan kode atau token organisasi." };
      }

      const tenantsRepo = await tenantRepository(systemSupabase);
      const membershipsRepo = await membershipRepository(systemSupabase);
      const invitationsRepo = await invitationRepository(systemSupabase);

      let targetTenantId: string | null = null;
      let targetRoleId: string | null = null;
      let invitationIdToDelete: string | null = null;

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code);

      // 1. Cek apakah ini signed invite token (HMAC)
      const tokenPayload = verifyInviteToken(code);
      if (tokenPayload) {
        const { data: invite } = await invitationsRepo
          .query()
          .select("id, tenant_id, role_id")
          .eq("id", tokenPayload.i)
          .maybeSingle();

        if (invite) {
          targetTenantId = invite.tenant_id;
          targetRoleId = invite.role_id;
          invitationIdToDelete = invite.id;
        }
      }

      // 2. Cari berdasarkan slug (case-insensitive)
      if (!targetTenantId) {
        const { data: tenantBySlug } = await tenantsRepo
          .query()
          .select("id, slug")
          .ilike("slug", code)
          .maybeSingle();

        if (tenantBySlug) {
          targetTenantId = tenantBySlug.id;
          const { data: memberRole } = await getRoleByName("Member", "id", systemSupabase);
          targetRoleId = memberRole?.id ?? null;
        }
      }

      // 3. Cari berdasarkan nama organisasi (case-insensitive)
      if (!targetTenantId) {
        const { data: tenantByName } = await tenantsRepo
          .query()
          .select("id, slug")
          .ilike("name", code)
          .maybeSingle();

        if (tenantByName) {
          targetTenantId = tenantByName.id;
          const { data: memberRole } = await getRoleByName("Member", "id", systemSupabase);
          targetRoleId = memberRole?.id ?? null;
        }
      }

      // 4. Jika format UUID, cari berdasarkan ID tenant
      if (!targetTenantId && isUuid) {
        const { data: tenantById } = await tenantsRepo
          .query()
          .select("id, slug")
          .eq("id", code)
          .maybeSingle();

        if (tenantById) {
          targetTenantId = tenantById.id;
          const { data: memberRole } = await getRoleByName("Member", "id", systemSupabase);
          targetRoleId = memberRole?.id ?? null;
        }
      }

      // 5. Jika format UUID, cari di tabel invitations berdasarkan ID undangan
      if (!targetTenantId && isUuid) {
        const { data: inviteById } = await invitationsRepo
          .query()
          .select("id, tenant_id, role_id")
          .eq("id", code)
          .maybeSingle();

        if (inviteById) {
          targetTenantId = inviteById.tenant_id;
          targetRoleId = inviteById.role_id;
          invitationIdToDelete = inviteById.id;
        }
      }

      if (!targetTenantId) {
        return { error: "Kode atau token organisasi tidak valid atau tidak ditemukan." };
      }

      // ── Cek batas kuota anggota berdasarkan paket organisasi aktual ──
      const { checkSeatLimit } = await import("@/lib/billing/enforcer");
      const seatCheck = await checkSeatLimit(targetTenantId);

      if (isPrecheck) {
        if (!seatCheck.allowed) {
          return {
            error: `Organisasi ini sudah mencapai batas maksimal ${seatCheck.max} anggota pada paket ${seatCheck.planName}. Silakan hubungi pemilik organisasi untuk meningkatkan paket.`
          };
        }
        return { success: true };
      }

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
            error: `Organisasi ini sudah mencapai batas maksimal ${seatCheck.max} anggota pada paket ${seatCheck.planName}. Silakan hubungi pemilik organisasi untuk meningkatkan paket.`
          };
        }

        const { error: memErr } = await membershipsRepo.insert({
          user_id: userId,
          tenant_id: targetTenantId,
          role_id: targetRoleId
        });

        if (memErr) {
          return { error: memErr.message || "Gagal bergabung ke organisasi." };
        }
      }

      if (invitationIdToDelete) {
        await invitationsRepo.query().delete().eq("id", invitationIdToDelete);
      }

      const { data: joinedTenant } = await tenantsRepo
        .query()
        .select("slug")
        .eq("id", targetTenantId)
        .single();

      cookieStore.set("active_tenant_id", targetTenantId, {
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
      });

      return {
        success: true,
        tenantSlug: joinedTenant?.slug || "",
        tenantId: targetTenantId
      };
    }
  } catch (err: any) {
    console.error("Error pada setupRegistrationTenant:", err);
    return { error: err?.message || "Gagal memproses pendaftaran organisasi." };
  }
}

/**
  * Helper untuk menyinkronkan daftar sekolah terpilih ke junction table tenant_schools
  */
export async function syncTenantSchools(tenantId: string, schoolCodesOrIds: string[]) {
  if (!tenantId) return;
  try {
    const defaultSupabase = await createServerClient();

    const cleanList = (schoolCodesOrIds || [])
      .flatMap((c) => (typeof c === "string" ? c.split(",") : []))
      .map((c) => c.trim())
      .filter(Boolean);

    // Hapus relasi lama
    await defaultSupabase.from("tenant_schools").delete().eq("tenant_id", tenantId);

    if (cleanList.length > 0) {
      const records = cleanList.map((codeOrId) => ({
        tenant_id: tenantId,
        school_id: codeOrId,
        school_code: codeOrId
      }));

      const { error } = await defaultSupabase.from("tenant_schools").insert(records);
      if (error) {
        console.warn("Notice inserting tenant_schools:", error.message);
      }
    }
  } catch (err) {
    console.error("Error pada syncTenantSchools:", err);
  }
}

/**
 * Server Action untuk mengambil daftar organisasi milik user aktif (Bypasses browser RLS issues).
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

    const dbClient = systemSupabase || supabase;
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
    let targetTenant: any = null;
    if (tenantSlug) {
      const { data: tData } = await dbClient
        .from("tenants")
        .select("id, name, school_code")
        .ilike("slug", tenantSlug)
        .maybeSingle();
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
        targetTenant = tData;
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
    let resolvedTenantId = tenantId || null;
    let targetTenant: any = null;

    if (resolvedTenantId && resolvedTenantId !== "fallback" && !resolvedTenantId.startsWith("direct-")) {
      const { data: t } = await systemSupabase
        .from("tenants")
        .select("id, name, slug, school_code")
        .eq("id", resolvedTenantId)
        .maybeSingle();
      targetTenant = t;
    }

    if (!targetTenant && tenantSlug) {
      const { data: t } = await systemSupabase
        .from("tenants")
        .select("id, name, slug, school_code")
        .ilike("slug", tenantSlug)
        .maybeSingle();
      targetTenant = t;
    }

    if (!targetTenant) {
      const { data: firstT } = await systemSupabase
        .from("tenants")
        .select("id, name, slug, school_code")
        .limit(1)
        .maybeSingle();
      targetTenant = firstT;
    }

    if (!targetTenant) {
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
  try {
    const { data: tenant } = await supabaseAdmin
      .from("tenants")
      .select("id, name, slug")
      .ilike("slug", tenantSlug)
      .maybeSingle();

    if (!tenant) {
      return { ok: true, isExpired: false, isActive: true };
    }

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
      return { ok: true, isExpired: false, isActive: true };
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
    return { ok: true, isExpired: false, isActive: true };
  }
}

/**
 * Server Action agar pengguna dapat keluar dari organisasi (Leave Organization) atas inisiatif sendiri.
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
      tenantQuery = tenantQuery.ilike("slug", cleanIdentifier);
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
      return { error: "Organisasi tidak ditemukan." };
    }

    // 2. Cari membership user ini di tenant tersebut
    const { data: myMembership } = await dbClient
      .from("memberships")
      .select("id, role_id, roles(id, name)")
      .eq("user_id", user.id)
      .eq("tenant_id", tenant.id)
      .maybeSingle();

    if (!myMembership) {
      return { error: "Anda bukan anggota dari organisasi ini." };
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
              "Sebagai satu-satunya Pemilik (Owner), Anda tidak dapat keluar dari organisasi ini. Silakan transfer kepemilikan ke anggota lain terlebih dahulu, atau hapus organisasi jika sudah tidak digunakan."
          };
        }
      }
    }

    // 4. Hapus keanggotaan user dari organisasi
    const { error: delErr } = await dbClient
      .from("memberships")
      .delete()
      .eq("id", myMembership.id);

    if (delErr) {
      return { error: delErr.message || "Gagal keluar dari organisasi." };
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

    // 6. Cari organisasi lain yang masih dimiliki / diikuti oleh user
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
    return { error: err?.message || "Terjadi kesalahan internal pada server." };
  }
}

