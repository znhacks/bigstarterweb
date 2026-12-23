import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { DEFAULT_THEME, THEMES, type ThemeType } from "@/lib/themes";
import { profileRepository } from "@/supabase/repositories/profiles";
import { tenantRepository } from "@/supabase/repositories/tenants";
import { membershipRepository } from "@/supabase/repositories/memberships";
import { resolveTenantAuthorityFull } from "@/lib/billing/tenant-auth";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/shared";
import { extractBearerToken } from "@/lib/security/secret";

const THEME_KEYS = Object.keys(DEFAULT_THEME);
const ALLOWED_PRESETS = new Set(["default", ...THEMES.map((t) => t.value)]);
const SAFE_VALUE_PATTERN = /^[a-zA-Z0-9_-]{1,32}$/;

function isValidTheme(obj: any): boolean {
  return (
    obj &&
    typeof obj === "object" &&
    !Array.isArray(obj) &&
    Object.keys(obj).length > 0 &&
    ("preset" in obj || "radius" in obj || "scale" in obj || "contentLayout" in obj)
  );
}

function sanitizeTheme(obj: unknown): ThemeType | null {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;

  const source = obj as Record<string, unknown>;
  const keys = Object.keys(source);
  if (keys.length > THEME_KEYS.length) return null;

  const clean: Record<string, string> = {};
  for (const key of keys) {
    if (!THEME_KEYS.includes(key)) return null;
    const value = source[key];
    if (typeof value !== "string" || !SAFE_VALUE_PATTERN.test(value)) return null;
    if (key === "preset" && !ALLOWED_PRESETS.has(value)) return null;
    clean[key] = value;
  }

  return { ...DEFAULT_THEME, ...clean } as ThemeType;
}

function resolveTheme(obj: unknown): ThemeType {
  return { ...DEFAULT_THEME, ...(obj && typeof obj === "object" ? obj : {}) } as ThemeType;
}

function isCustomTheme(obj: unknown): boolean {
  const theme = resolveTheme(obj);
  return Object.keys(DEFAULT_THEME).some(
    (key) => theme[key as keyof ThemeType] !== DEFAULT_THEME[key as keyof ThemeType]
  );
}

async function isTenantMemberOrSuperadmin(userId: string, tenantId: string): Promise<boolean> {
  const membershipRepo = await membershipRepository(supabaseAdmin);
  const { data: membership } = await membershipRepo
    .query()
    .select("id")
    .eq("user_id", userId)
    .eq("tenant_id", tenantId)
    .maybeSingle();
  if (membership) return true;

  const authority = await resolveTenantAuthorityFull(supabaseAdmin as any, userId, tenantId);
  return authority.isSuperadmin === true;
}

async function resolveTenantForTheme(tenantId?: string | null, tenantSlug?: string | null) {
  const tenantRepo = await tenantRepository(supabaseAdmin);
  if (tenantSlug) {
    const { data } = await tenantRepo
      .query()
      .select("id, theme")
      .eq("slug", tenantSlug)
      .maybeSingle();
    if (data) return data;
  }
  if (tenantId) {
    const { data } = await tenantRepo.query().select("id, theme").eq("id", tenantId).maybeSingle();
    if (data) return data;
  }
  return null;
}

export async function GET(req: Request) {
  try {
    const token = extractBearerToken(req.headers.get("authorization"));
    if (!token) return NextResponse.json({ theme: DEFAULT_THEME });

    const {
      data: { user }
    } = await supabaseAdmin.auth.getUser(token);
    if (!user) return NextResponse.json({ theme: DEFAULT_THEME });

    const { data: profile } = await (
      await profileRepository(supabaseAdmin)
    )
      .query()
      .select("theme")
      .eq("id", user.id)
      .maybeSingle();

    const userTheme = profile?.theme;
    if (isValidTheme(userTheme) && isCustomTheme(userTheme)) {
      return NextResponse.json({ theme: resolveTheme(userTheme), source: "user" });
    }

    const tenantId = req.headers.get("x-tenant-id");
    const tenantSlug = req.headers.get("x-tenant-slug");
    const tenantData = await resolveTenantForTheme(tenantId, tenantSlug);

    if (tenantData) {
      const allowed = await isTenantMemberOrSuperadmin(user.id, tenantData.id);
      if (allowed && tenantData.theme && isValidTheme(tenantData.theme)) {
        return NextResponse.json({ theme: resolveTheme(tenantData.theme), source: "tenant" });
      }
    }

    return NextResponse.json({ theme: DEFAULT_THEME, source: "default" });
  } catch {
    return NextResponse.json({ theme: DEFAULT_THEME });
  }
}

export async function POST(req: Request) {
  try {
    const token = extractBearerToken(req.headers.get("authorization"));
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const {
      data: { user }
    } = await supabaseAdmin.auth.getUser(token);
    if (!user) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const body = await req.json();
    const { theme, scope, tenantId } = body || {};

    if (!theme || typeof theme !== "object" || Array.isArray(theme)) {
      return NextResponse.json({ error: "Invalid theme shape" }, { status: 400 });
    }

    const safeTheme = sanitizeTheme(theme);
    if (!safeTheme) {
      return NextResponse.json({ error: "Invalid theme shape" }, { status: 400 });
    }

    if (scope === "tenant") {
      if (typeof tenantId !== "string" || !tenantId.trim()) {
        return NextResponse.json({ error: "Tenant ID wajib diisi" }, { status: 400 });
      }

      const authority = await resolveTenantAuthorityFull(
        supabaseAdmin as any,
        user.id,
        tenantId
      );
      const isMember = authority.isSuperadmin || Boolean(authority.roleName);
      const canUpdate = hasPermission(authority.permissions, PERMISSIONS.organizationUpdate);
      if (!isMember || !canUpdate) {
        return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
      }

      const { error } = await (
        await tenantRepository(supabaseAdmin)
      )
        .query()
        .update({ theme: safeTheme })
        .eq("id", tenantId);
      if (error) throw error;
    } else {
      const { error } = await (
        await profileRepository(supabaseAdmin)
      )
        .query()
        .update({ theme: safeTheme })
        .eq("id", user.id);
      if (error) throw error;
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[theme] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
