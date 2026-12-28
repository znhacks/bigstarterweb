"use server";

// Server action mutasi tenant (schema public) dgn cek permission eksplisit.
// Berbeda dari tasks/actions.ts (pakai createTenantServerClient utk schema tenant),
// tabel tenants ada di schema public → pakai createClient() (server user client, RLS).

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { resolveTenantAuthorityFull } from "@/lib/billing/tenant-auth";
import { PERMISSIONS } from "@/modules/rbac/shared";
import { hasPermission } from "@/modules/rbac/shared";
import { tenantRepository } from "@/supabase/repositories/tenants";
import { subscriptionRepository } from "@/supabase/repositories/subscriptions";
import { syncTenantSchools } from "@/app/actions/tenant";
import { updateTenantSchema } from "@/lib/validations/tenants";

type Result = { error?: string };

const TENANT_DETAIL_FIELDS =
  "id, name, slug, logo, description, website, address_line1, address_line2, city, state_province, postal_code, country_code, kecamatan, desa, business_email, phone_number, tax_id, default_locale, timezone, currency, school_code";

const ALLOWED_TENANT_UPDATE_FIELDS = [
  "name",
  "logo",
  "description",
  "website",
  "address_line1",
  "address_line2",
  "city",
  "state_province",
  "postal_code",
  "country_code",
  "kecamatan",
  "desa",
  "business_email",
  "phone_number",
  "tax_id",
  "default_locale",
  "timezone",
  "currency"
] as const;

/** Soft-delete sekolah (status=deleted). Wajib permission organization.delete. */
export async function deleteOrganizationAction(tenantId: string): Promise<Result> {
  try {
    const supabase = await createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return { error: "Tidak terautentikasi." };

    const authority = await resolveTenantAuthorityFull(supabase, user.id, tenantId);
    if (!hasPermission(authority.permissions, PERMISSIONS.organizationDelete)) {
      return { error: "Akses ditolak: butuh permission organization.delete." };
    }

    const tenantRepo = await tenantRepository(supabaseAdmin);

    // Ambil data tenant untuk mendapatkan school_code
    const { data: tenant } = await tenantRepo
      .query()
      .select("id, school_code")
      .eq("id", tenantId)
      .maybeSingle();

    if (!tenant) return { error: "Sekolah tidak ditemukan." };

    const { error } = await tenantRepo
      .query()
      .update({ status: "deleted", deleted_at: new Date().toISOString() })
      .eq("id", tenantId);
    if (error) return { error: "Gagal menghapus sekolah." };

    // Hapus dari tabel schools di database Jurnal Mengajarku jika ada school_code
    if (tenant?.school_code) {
      const codes = tenant.school_code
        .split(",")
        .map((c: string) => c.trim())
        .filter(Boolean);
      if (codes.length > 0) {
        try {
          const { jurnalMengajarSupabaseAdmin } = await import("@/lib/jurnalmengajar-supabase");
          await jurnalMengajarSupabaseAdmin.from("schools").delete().in("code", codes);
        } catch (jErr) {
          console.warn("Gagal menghapus data dari jurnalMengajarSupabase:", jErr);
        }
      }
    }

    return {};
  } catch (e: any) {
    console.error("Error pada deleteOrganizationAction:", e);
    return { error: "Gagal menghapus sekolah." };
  }
}

/** Update Detail Sekolah (Nama, Deskripsi, Alamat, dll). Bypass RLS via supabaseAdmin. */
export async function updateOrganizationDetailsAction(
  tenantId: string,
  payload: Record<string, any>
): Promise<Result> {
  try {
    const supabase = await createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return { error: "Tidak terautentikasi." };

    const authority = await resolveTenantAuthorityFull(supabase, user.id, tenantId);
    if (!hasPermission(authority.permissions, PERMISSIONS.organizationUpdate)) {
      return { error: "Akses ditolak: Anda tidak memiliki izin untuk memperbarui data sekolah." };
    }

    if (!payload || typeof payload !== "object") {
      return { error: "Payload tidak valid." };
    }

    const allowlisted: Record<string, any> = {};
    for (const key of ALLOWED_TENANT_UPDATE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(payload, key)) {
        allowlisted[key] = payload[key];
      }
    }

    const parsed = updateTenantSchema.safeParse(allowlisted);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message || "Data tidak valid." };
    }

    const updatePayload: Record<string, any> = {};
    for (const key of ALLOWED_TENANT_UPDATE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(parsed.data, key)) {
        const value = (parsed.data as Record<string, any>)[key];
        if (value !== undefined) updatePayload[key] = value;
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      return {};
    }

    const { error } = await (await tenantRepository(supabaseAdmin))
      .query()
      .update(updatePayload)
      .eq("id", tenantId);

    if (error) return { error: "Gagal memperbarui data sekolah." };
    return {};
  } catch (e: any) {
    console.error("Error pada updateOrganizationDetailsAction:", e);
    return { error: "Gagal memperbarui data sekolah." };
  }
}

/** Update Kode Sekolah (school_code) untuk koneksi Jurnal Mengajar. Wajib permission organization.update. */
export async function updateSchoolCodeAction(tenantId: string, schoolCode: string): Promise<Result> {
  try {
    const supabase = await createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return { error: "Tidak terautentikasi." };

    const authority = await resolveTenantAuthorityFull(supabase, user.id, tenantId);
    if (!hasPermission(authority.permissions, PERMISSIONS.organizationUpdate)) {
      return { error: "Akses ditolak: Anda tidak memiliki izin untuk memperbarui Kode Sekolah." };
    }

    const tenantRepo = await tenantRepository(supabaseAdmin);
    const { data: existingTenant } = await tenantRepo
      .query()
      .select("id")
      .eq("id", tenantId)
      .maybeSingle();
    if (!existingTenant) return { error: "Sekolah tidak ditemukan." };

    const codes = String(schoolCode || "")
      .split(",")
      .map((c: string) => c.trim());

    const nonEmptyCodes = codes.filter(Boolean);

    // Cek status berlangganan tenant (free vs paid)
    const subRepo = await subscriptionRepository(supabaseAdmin);
    const { data: subData } = await subRepo
      .query()
      .select("status")
      .eq("tenant_id", tenantId)
      .maybeSingle();

    const isPaid = subData?.status === "active" || subData?.status === "trialing";
    const maxAllowed = 1; // Sekarang hanya 1 kolom yang disediakan

    if (nonEmptyCodes.length > maxAllowed) {
      return {
        error: `Maksimal ${maxAllowed} sekolah untuk dipantau secara manual.`
      };
    }

    const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9.-]{1,63}$/;
    for (const code of nonEmptyCodes) {
      if (!CODE_PATTERN.test(code)) {
        return { error: "Format Kode Sekolah tidak valid." };
      }

      // Tolak kode yang sudah dimiliki tenant lain (mencegah pembajakan data sekolah).
      const { data: conflictingTenants } = await tenantRepo
        .query()
        .select("id, school_code")
        .neq("id", tenantId)
        .ilike("school_code", `%${code}%`);

      const ownedByOtherTenant = (conflictingTenants || []).some((t: any) =>
        String(t.school_code || "")
          .split(",")
          .map((c: string) => c.trim().toLowerCase())
          .includes(code.toLowerCase())
      );
      if (ownedByOtherTenant) {
        return { error: "Kode Sekolah sudah terhubung ke sekolah lain." };
      }

      try {
        const { data: conflictingLinks } = await supabaseAdmin
          .from("tenant_schools")
          .select("tenant_id, school_code")
          .neq("tenant_id", tenantId)
          .ilike("school_code", `%${code}%`);
        const linkedToOtherTenant = (conflictingLinks || []).some((l: any) =>
          String(l.school_code || "")
            .split(",")
            .map((c: string) => c.trim().toLowerCase())
            .includes(code.toLowerCase())
        );
        if (linkedToOtherTenant) {
          return { error: "Kode Sekolah sudah terhubung ke sekolah lain." };
        }
      } catch {
        // table might not exist in some deployments; ownership check on tenants still applies
      }

      // Pastikan kode sekolah benar-benar ada di database Jurnal Mengajar.
      try {
        const { jurnalMengajarSupabaseAdmin } = await import("@/lib/jurnalmengajar-supabase");
        const { data: jSchools } = await jurnalMengajarSupabaseAdmin
          .from("schools")
          .select("id, code")
          .ilike("code", `%${code}%`);
        const existsInJurnal = (jSchools || []).some((s: any) =>
          String(s.code || "")
            .split(",")
            .map((c: string) => c.trim().toLowerCase())
            .includes(code.toLowerCase())
        );
        if (!existsInJurnal) {
          return { error: "Kode Sekolah tidak ditemukan." };
        }
      } catch {
        return { error: "Gagal memverifikasi Kode Sekolah." };
      }
    }

    const formattedCode = nonEmptyCodes.length === 0 ? "" : nonEmptyCodes.join(",");

    const { error } = await tenantRepo
      .query()
      .update({ school_code: formattedCode })
      .eq("id", tenantId);
    if (error) return { error: "Gagal memperbarui Kode Sekolah." };

    // Sync to tenant_schools junction table
    await syncTenantSchools(tenantId, nonEmptyCodes);

    return {};
  } catch (e: any) {
    console.error("Error pada updateSchoolCodeAction:", e);
    return { error: "Gagal memperbarui Kode Sekolah." };
  }
}

/**
 * Server Action untuk membaca detail sekolah & hak akses user (bypasses browser RLS issues).
 */
export async function getOrganizationDetailsAction(tenantIdOrSlug: string) {
  const emptyResult = {
    success: false,
    tenant: null as any,
    isPaid: false,
    isSuperadmin: false,
    isOwnerOrAdmin: false,
    permissions: [] as string[]
  };

  try {
    const supabase = await createClient();
    const authRes = await supabase.auth.getUser();
    const user = authRes.data?.user || null;
    if (!user) return emptyResult;

    const identifier = (tenantIdOrSlug || "").trim();
    if (!identifier) return emptyResult;

    // 1. Ambil data tenant (berdasar id atau slug; tanpa fallback tenant lain)
    let tenantData: any = null;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      identifier
    );

    try {
      const repo = await tenantRepository(supabaseAdmin);
      if (isUuid) {
        const { data: t } = await repo
          .query()
          .select(TENANT_DETAIL_FIELDS)
          .eq("id", identifier)
          .maybeSingle();
        tenantData = t;
      } else {
        const { data: t } = await repo
          .query()
          .select(TENANT_DETAIL_FIELDS)
          .eq("slug", identifier)
          .maybeSingle();
        tenantData = t;
      }
    } catch (tErr) {
      console.warn("Error fetching tenantData:", tErr);
    }

    if (!tenantData) return emptyResult;

    const resolvedTenantId = tenantData.id;

    // 2. Verifikasi keanggotaan & otoritas user di tenant ini
    const authority = await resolveTenantAuthorityFull(supabase, user.id, resolvedTenantId);
    let membershipExists = false;
    try {
      const { data: membership } = await supabaseAdmin
        .from("memberships")
        .select("id")
        .eq("tenant_id", resolvedTenantId)
        .eq("user_id", user.id)
        .maybeSingle();
      membershipExists = Boolean(membership);
    } catch {
      membershipExists = false;
    }

    const isMember = authority.isSuperadmin || membershipExists;
    if (!isMember) return emptyResult;

    const isSuperadmin = authority.isSuperadmin;

    // 3. Ambil subscription status (default false untuk paket Free)
    let isPaid = false;
    try {
      const subRepo = await subscriptionRepository(supabaseAdmin);
      const { data: subData } = await subRepo
        .query()
        .select("status, plan_id")
        .eq("tenant_id", resolvedTenantId)
        .maybeSingle();
      if (subData) {
        isPaid = subData.status === "active" && (subData as any).plan_id !== "free";
      }
    } catch {
      isPaid = false;
    }

    const roleName = (authority.roleName || "").toLowerCase();
    const isOwnerOrAdmin =
      isSuperadmin ||
      roleName.includes("owner") ||
      roleName.includes("admin") ||
      roleName.includes("pengelola") ||
      (authority.hierarchy ?? 0) >= 50;

    const permissions = authority.permissions || [];

    return {
      success: true,
      tenant: tenantData,
      isPaid,
      isSuperadmin,
      isOwnerOrAdmin,
      permissions
    };
  } catch (e: any) {
    console.error("Error pada getOrganizationDetailsAction:", e);
    return emptyResult;
  }
}
