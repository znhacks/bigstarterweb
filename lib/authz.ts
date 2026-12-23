import "server-only";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { resolveTenantAuthorityFull } from "@/lib/billing/tenant-auth";
import { hasPermission, type PermissionName } from "@/modules/rbac/shared";

export type TenantAuthority = Awaited<ReturnType<typeof resolveTenantAuthorityFull>>;
export type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

export interface TenantAccess {
  supabase: ServerSupabase;
  user: { id: string; email?: string | null } & Record<string, any>;
  tenant: any;
  authority: TenantAuthority;
}

export type TenantAccessResult =
  | { ok: true; data: TenantAccess }
  | { ok: false; error: string };

function checkPermissions(
  permissions: string[],
  required: PermissionName | PermissionName[],
  anyOf?: boolean
): boolean {
  const list = Array.isArray(required) ? required : required ? [required] : [];
  if (list.length === 0) return true;
  return anyOf
    ? list.some((p) => hasPermission(permissions, p))
    : list.every((p) => hasPermission(permissions, p));
}

async function resolveTenantRow(tenantSlugOrId: string, byId: boolean) {
  const value = (tenantSlugOrId || "").trim();
  if (!value) return null;

  if (byId) {
    const { data } = await supabaseAdmin.from("tenants").select("*").eq("id", value).maybeSingle();
    return data ?? null;
  }

  const { data } = await supabaseAdmin.from("tenants").select("*").eq("slug", value).maybeSingle();
  if (data) return data;
  const { data: ilikeData } = await supabaseAdmin
    .from("tenants")
    .select("*")
    .ilike("slug", value)
    .maybeSingle();
  return ilikeData ?? null;
}

async function authorizeTenant(
  tenant: any,
  required: PermissionName | PermissionName[],
  options: { anyOf?: boolean }
): Promise<TenantAccessResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Tidak terautentikasi." };
  }

  const authority = await resolveTenantAuthorityFull(supabase, user.id, tenant.id);
  const isMember = authority.isSuperadmin || Boolean(authority.roleName);
  if (!isMember) {
    return { ok: false, error: "Akses ditolak: Anda bukan anggota sekolah ini." };
  }

  if (!checkPermissions(authority.permissions, required, options.anyOf)) {
    return {
      ok: false,
      error: "Akses ditolak: Anda tidak memiliki izin untuk tindakan ini."
    };
  }

  return { ok: true, data: { supabase, user, tenant, authority } };
}

export async function requireTenantAccessBySlug(
  tenantSlug: string,
  required: PermissionName | PermissionName[] = [],
  options: { anyOf?: boolean } = {}
): Promise<TenantAccessResult> {
  const tenant = await resolveTenantRow(tenantSlug, false);
  if (!tenant) return { ok: false, error: "Sekolah tidak ditemukan." };
  return authorizeTenant(tenant, required, options);
}

export async function requireTenantAccessById(
  tenantId: string,
  required: PermissionName | PermissionName[] = [],
  options: { anyOf?: boolean } = {}
): Promise<TenantAccessResult> {
  const tenant = await resolveTenantRow(tenantId, true);
  if (!tenant) return { ok: false, error: "Sekolah tidak ditemukan." };
  return authorizeTenant(tenant, required, options);
}

export function parseSchoolCodes(raw: unknown): string[] {
  if (typeof raw !== "string") return [];
  return raw
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
}

export function tenantHasExactSchoolCode(tenant: any, code: string): boolean {
  const target = (code || "").trim().toLowerCase();
  if (!target) return false;
  return parseSchoolCodes(tenant?.school_code).some((c) => c.toLowerCase() === target);
}
