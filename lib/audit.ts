import { supabaseAdmin } from "@/lib/api/supabase-server";
import { headers, cookies } from "next/headers";

export * from "./audit-formatters";

export type AuditActionType =
  | "CREATE"
  | "READ"
  | "UPDATE"
  | "DELETE"
  | "LOGIN"
  | "LOGOUT"
  | "REGISTER"
  | "PASSWORD_CHANGE"
  | "BRUTE_FORCE_ATTEMPT"
  | "WEB_LOGIN"
  | "LOGIN_FAILED"
  | string;

export type AuditStatus = "SUCCESS" | "FAILED";

export interface SecurityContext {
  ip: string;
  userAgent: string;
  deviceId?: string;
  country?: string | null;
  city?: string | null;
  region?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface RecordAuditParams {
  userId?: string | null;
  userRole?: string | null;
  action: AuditActionType;
  resource?: string; // Standard nama modul/entitas
  entity?: string;   // Backward compatibility
  resourceId?: string | number | null;
  entityId?: string | number | null;
  payloadDiff?: Record<string, any> | null;
  payloadChanges?: Record<string, any> | null;
  status?: AuditStatus;
  tenantId?: string | null;
  schoolId?: string | null;
  context?: Partial<SecurityContext>;
}

/**
 * Ekstrak konteks keamanan (IP, User Agent, Geo headers) secara deterministik
 * langsung dari header HTTP tanpa evaluasi heuristik/AI.
 */
export async function extractSecurityContext(): Promise<SecurityContext> {
  try {
    const headersList = await headers();
    const cookieStore = await cookies();

    // 1. Deterministik IP Address dari proxy/CDN terpercaya
    const rawIp =
      headersList.get("cf-connecting-ip") ||
      headersList.get("x-real-ip") ||
      headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "127.0.0.1";

    const userAgent = headersList.get("user-agent") || "Unknown Client";

    // 2. Device ID deterministik dari header atau cookie jika ada
    const deviceId =
      headersList.get("x-device-id") ||
      cookieStore.get("jm_device_id")?.value ||
      undefined;

    // 3. Lokasi deterministik yang disediakan langsung oleh Edge CDN (Cloudflare / Vercel)
    const country =
      headersList.get("cf-ipcountry") ||
      headersList.get("x-vercel-ip-country") ||
      null;

    const city =
      headersList.get("x-vercel-ip-city") ||
      headersList.get("cf-ipcity") ||
      null;

    const region =
      headersList.get("x-vercel-ip-country-region") ||
      null;

    return {
      ip: rawIp,
      userAgent,
      deviceId,
      country,
      city,
      region
    };
  } catch {
    return {
      ip: "127.0.0.1",
      userAgent: "System Internal",
      deviceId: "SYSTEM",
      country: null,
      city: null,
      region: null
    };
  }
}

/**
 * Mencatat log audit & keamanan ke tabel public.audit_logs secara deterministik.
 * Eksekusi bersifat non-blocking (asinkron) agar throughput request tidak terhambat.
 */
export async function recordAuditLog(params: RecordAuditParams): Promise<void> {
  try {
    const ctx = params.context || (await extractSecurityContext());

    const finalResource = params.resource || params.entity || "general";
    const finalResourceId = params.resourceId != null
      ? String(params.resourceId)
      : params.entityId != null
        ? String(params.entityId)
        : null;

    const finalPayload = params.payloadDiff || params.payloadChanges || null;
    const finalStatus: AuditStatus = params.status || "SUCCESS";

    const logData = {
      user_id: params.userId || null,
      user_role: params.userRole || null,
      action: params.action,
      resource: finalResource,
      resource_id: finalResourceId,
      payload_diff: finalPayload,
      status: finalStatus,
      // Backward compatibility kolom lama
      entity: finalResource,
      entity_id: finalResourceId,
      payload_changes: finalPayload,
      tenant_id: params.tenantId || null,
      school_id: params.schoolId || null,
      ip_address: ctx.ip || "127.0.0.1",
      user_agent: ctx.userAgent || "Web Client",
      device_id: ctx.deviceId || null,
      country: ctx.country || null,
      city: ctx.city || null,
      region: ctx.region || null,
      is_vpn: false // Tidak ada lagi penandaan vpn palsu pada request pipeline
    };

    // Tulis langsung ke Supabase Admin (Bypass RLS)
    const { error } = await supabaseAdmin.from("audit_logs").insert(logData);
    if (error) {
      console.warn("[AuditLog] Insert warning:", error.message);
    }
  } catch (err: any) {
    console.warn("[AuditLog] Failed to record deterministic audit log:", err?.message || err);
  }
}

/**
 * Higher-Order Function untuk membungkus operasi CUD (Create, Update, Delete)
 * dengan audit logging otomatis deterministik (menangkap status SUCCESS / FAILED).
 */
export async function withAuditLogging<T>(
  auditMeta: {
    action: AuditActionType;
    resource: string;
    resourceId?: string | number;
    userId?: string;
    payloadDiff?: Record<string, any>;
    tenantId?: string;
  },
  operation: () => Promise<T>
): Promise<T> {
  try {
    const result = await operation();

    // Catat keberhasilan mutasi data
    recordAuditLog({
      action: auditMeta.action,
      resource: auditMeta.resource,
      resourceId: auditMeta.resourceId,
      userId: auditMeta.userId,
      payloadDiff: auditMeta.payloadDiff,
      tenantId: auditMeta.tenantId,
      status: "SUCCESS"
    }).catch(console.error);

    return result;
  } catch (err: any) {
    // Catat kegagalan mutasi data
    recordAuditLog({
      action: auditMeta.action,
      resource: auditMeta.resource,
      resourceId: auditMeta.resourceId,
      userId: auditMeta.userId,
      payloadDiff: {
        ...(auditMeta.payloadDiff || {}),
        error: err?.message || "Operation failed"
      },
      tenantId: auditMeta.tenantId,
      status: "FAILED"
    }).catch(console.error);

    throw err;
  }
}
