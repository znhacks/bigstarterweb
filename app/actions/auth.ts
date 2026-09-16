"use server";

import { createClient as createServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { headers } from "next/headers";
import { recordAuditLog } from "@/lib/audit";
import { checkRateLimitPersistent, clearRateLimitPersistent } from "@/lib/rate-limit";

export async function loginAction(formData: { email: string; password: string }) {
  try {
    const headersList = await headers();
    const rawIp =
      headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      headersList.get("x-real-ip") ||
      "127.0.0.1";

    const normalizedEmail = (formData.email || "").toLowerCase().trim();
    const failKey = `login_fail:${rawIp}:${normalizedEmail}`;

    // Cek batas percobaan gagal secara persisten (maksimal 5 kali dalam 10 menit)
    const rateCheck = await checkRateLimitPersistent(failKey, { limit: 6, windowMs: 10 * 60 * 1000 });
    if (!rateCheck.success) {
      const waitMinutes = Math.max(1, Math.ceil((rateCheck.resetAt - Date.now()) / 60000));

      recordAuditLog({
        action: "BRUTE_FORCE_ATTEMPT",
        entity: "auth",
        payloadChanges: {
          email: normalizedEmail,
          attempts: 5,
          blocked_minutes: waitMinutes
        }
      }).catch(console.error);

      return {
        error: `Terlalu banyak percobaan login gagal. Akun dibatasi sementara demi keamanan. Silakan coba lagi dalam ${waitMinutes} menit.`
      };
    }

    const supabase = await createServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: formData.email,
      password: formData.password
    });

    if (error) {
      // Catat Percobaan Login Gagal (Suspicious / Failed Attempt) dengan device ID & lokasi presisi
      recordAuditLog({
        action: "LOGIN_FAILED",
        entity: "auth",
        payloadChanges: { email: formData.email, reason: error.message }
      }).catch(console.error);

      return { error: error.message };
    }

    // Login berhasil: reset counter kegagalan
    await clearRateLimitPersistent(failKey);

    let redirectUrl = "/";
    try {
      if (data.user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("is_superadmin")
          .eq("id", data.user.id)
          .maybeSingle();

        const role = prof?.is_superadmin ? "superadmin" : "admin";

        let activeTenantId: string | null = null;

        if (prof?.is_superadmin) {
          redirectUrl = "/superadmin/dashboard";
        } else {
          const { getUserTenants } = await import("@/services/tenant");
          const tenants = await getUserTenants();
          if (tenants && tenants.length > 0) {
            activeTenantId = tenants[0].tenant.id;
            redirectUrl = `/${tenants[0].tenant.slug}/dashboard`;
          } else {
            redirectUrl = "/create-tenant";
          }
        }

        // Catat Web Login ke public.audit_logs dengan device ID, lokasi presisi, dan tenant
        recordAuditLog({
          tenantId: activeTenantId,
          userId: data.user.id,
          userRole: role,
          action: "WEB_LOGIN",
          entity: "auth",
          entityId: data.user.id,
          payloadChanges: { email: data.user.email || formData.email }
        }).catch((e) => console.error("Gagal mencatat login audit:", e));
      }
    } catch {
      redirectUrl = "/";
    }

    return { success: true, redirectUrl, user: data.user };
  } catch (err: any) {
    console.error("Error pada loginAction:", err);
    return { error: err?.message || "Gagal terhubung ke server autentikasi." };
  }
}

export async function logoutAction(params?: { email?: string; userId?: string }) {
  try {
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    const targetUserId = user?.id || params?.userId || null;
    const targetEmail = user?.email || params?.email || null;

    if (targetUserId || targetEmail) {
      const headersList = await headers();
      const ip = headersList.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
      const userAgent = headersList.get("user-agent") || "JM-Panel Web Portal";
      
      let role = "user";
      if (targetUserId) {
        const { data: prof } = await supabaseAdmin
          .from("profiles")
          .select("is_superadmin")
          .eq("id", targetUserId)
          .maybeSingle();
          
        role = prof?.is_superadmin ? "superadmin" : "admin";
      }

      await recordAuditLog({
        action: "LOGOUT",
        entity: "auth",
        userId: targetUserId,
        userRole: role,
        payloadChanges: { email: targetEmail }
      });
    }

    return { success: true };
  } catch (err: any) {
    console.error("Error pada logoutAction:", err);
    return { error: err?.message || "Gagal mencatat logout." };
  }
}

export async function recordPasswordChangedAction() {
  try {
    const supabase = await createServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      await recordAuditLog({
        userId: user.id,
        action: "PASSWORD_CHANGED",
        entity: "auth",
        payloadChanges: { email: user.email }
      });
    }
  } catch (err) {
    console.warn("Gagal mencatat password_changed audit:", err);
  }
}
