"use server";

import { createClient as createServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { headers } from "next/headers";
import { recordAuditLog } from "@/lib/audit";
import { checkRateLimitPersistent, clearRateLimitPersistent, getClientIp } from "@/lib/rate-limit";
import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from "@/lib/validations/auth";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { formatAuthErrorMessage } from "@/lib/auth-error";
import { normalizePhoneNumber } from "@/lib/i18n/phone";

/**
 * Deterministic Login Action
 * 1. Zod schema validation
 * 2. Cloudflare Turnstile bot verification
 * 3. Deterministic rate limiting on brute force
 * 4. Supabase Auth session creation
 * 5. Deterministic audit log recording (SUCCESS / FAILED)
 */
export async function loginAction(input: LoginInput) {
  try {
    // 1. Zod Schema Validation
    const validation = loginSchema.safeParse(input);
    if (!validation.success) {
      return {
        error: validation.error.issues[0]?.message || "Payload login tidak valid."
      };
    }
    const { email, phone, password, turnstileToken } = validation.data;

    const headersList = await headers();
    const rawIp = getClientIp(headersList);

    const inputEmail = (email || "").trim().toLowerCase();
    const normalizedPhone = inputEmail ? null : normalizePhoneNumber(phone || "");
    if (!inputEmail && !normalizedPhone) {
      return { error: "Format nomor telepon tidak valid." };
    }
    const loginIdentifier = inputEmail || normalizedPhone!;

    // 2. Cloudflare Turnstile Verification
    const turnstileCheck = await verifyTurnstileToken(turnstileToken, rawIp);
    if (!turnstileCheck.success) {
      await recordAuditLog({
        action: "LOGIN_FAILED",
        resource: "auth",
        status: "FAILED",
        payloadDiff: {
          email: loginIdentifier,
          reason: turnstileCheck.error || "Turnstile verification failed"
        }
      });
      return {
        error: turnstileCheck.error || "Verifikasi bot gagal. Silakan muat ulang halaman."
      };
    }

    // 3. Brute Force Protection (Maks 5 kegagalan dalam 10 menit)
    const failKey = `login_fail:${rawIp}:${loginIdentifier}`;
    const rateCheck = await checkRateLimitPersistent(failKey, {
      limit: 6,
      windowMs: 10 * 60 * 1000
    });

    if (!rateCheck.success) {
      const waitMinutes = Math.max(1, Math.ceil((rateCheck.resetAt - Date.now()) / 60000));

      await recordAuditLog({
        action: "BRUTE_FORCE_ATTEMPT",
        resource: "auth",
        status: "FAILED",
        payloadDiff: {
          email: loginIdentifier,
          attempts: 5,
          blocked_minutes: waitMinutes
        }
      });

      return {
        error: `Terlalu banyak percobaan login gagal. Akun dibatasi sementara demi keamanan. Silakan coba lagi dalam ${waitMinutes} menit.`
      };
    }

    // 4. Supabase Auth Execution
    let loginEmail = inputEmail;
    if (!loginEmail && normalizedPhone) {
      const { data: profileRows, error: phoneLookupError } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("phone", normalizedPhone)
        .limit(1);

      const matchedProfile = profileRows?.[0];
      if (phoneLookupError || !matchedProfile) {
        await recordAuditLog({
          action: "LOGIN_FAILED",
          resource: "auth",
          status: "FAILED",
          payloadDiff: {
            phone: normalizedPhone,
            reason: "Phone not registered"
          }
        });
        return { error: "Email atau password salah." };
      }

      const { data: authUser, error: userLookupError } = await supabaseAdmin.auth.admin.getUserById(
        matchedProfile.id
      );
      if (userLookupError || !authUser?.user?.email) {
        await recordAuditLog({
          action: "LOGIN_FAILED",
          resource: "auth",
          status: "FAILED",
          payloadDiff: {
            phone: normalizedPhone,
            reason: "Failed to resolve phone account"
          }
        });
        return { error: "Email atau password salah." };
      }
      loginEmail = authUser.user.email;
    }

    const supabase = await createServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password
    });

    if (error) {
      const formattedError = formatAuthErrorMessage(
        error,
        "Gagal masuk. Server sedang down atau tidak dapat dijangkau."
      );
      // Catat Kegagalan Login Deterministik
      await recordAuditLog({
        action: "LOGIN_FAILED",
        resource: "auth",
        status: "FAILED",
        payloadDiff: {
          email: loginEmail,
          reason: formattedError
        }
      });

      return { error: formattedError };
    }

    // Reset rate limiter setelah berhasil
    await clearRateLimitPersistent(failKey);

    let redirectUrl = "/";
    if (data.user) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("is_superadmin")
        .eq("id", data.user.id)
        .maybeSingle();

      const isSuperadmin = prof?.is_superadmin === true || data.user.app_metadata?.role === "superadmin";
      const role = isSuperadmin ? "superadmin" : "user";
      let activeTenantId: string | null = null;

      if (isSuperadmin) {
        redirectUrl = "/superadmin/dashboard";
      } else {
        try {
          const { getUserTenants } = await import("@/services/tenant");
          const tenants = await getUserTenants();
          if (tenants && tenants.length > 0) {
            activeTenantId = tenants[0].tenant.id;
            redirectUrl = `/${tenants[0].tenant.slug}/dashboard`;
          } else {
            redirectUrl = "/create-tenant";
          }
        } catch {
          redirectUrl = "/";
        }
      }

      // Catat Sukses Login Deterministik
      await recordAuditLog({
        tenantId: activeTenantId,
        userId: data.user.id,
        userRole: role,
        action: "LOGIN",
        resource: "auth",
        resourceId: data.user.id,
        status: "SUCCESS",
        payloadDiff: {
          email: data.user.email || loginEmail,
          method: "password"
        }
      });
    }

    return { success: true, redirectUrl, user: data.user };
  } catch (err: any) {
    console.error("[LoginAction] Unexpected error:", err);
    return {
      error: formatAuthErrorMessage(err, "Server sedang down atau gagal terhubung ke autentikasi.")
    };
  }
}

/**
 * Deterministic Register Action
 * 1. Zod schema validation
 * 2. Cloudflare Turnstile bot verification
 * 3. Rate limiting pada pembuatan akun
 * 4. Supabase user creation & tenant initialization
 * 5. Deterministic audit log recording
 */
export async function registerAction(input: RegisterInput) {
  try {
    // 1. Zod Schema Validation
    const validation = registerSchema.safeParse(input);
    if (!validation.success) {
      return {
        error: validation.error.issues[0]?.message || "Payload pendaftaran tidak valid."
      };
    }
    const data = validation.data;

    const headersList = await headers();
    const rawIp = getClientIp(headersList);

    // 2. Cloudflare Turnstile Verification
    const turnstileCheck = await verifyTurnstileToken(data.turnstileToken, rawIp);
    if (!turnstileCheck.success) {
      await recordAuditLog({
        action: "REGISTER",
        resource: "auth",
        status: "FAILED",
        payloadDiff: {
          email: data.email,
          reason: turnstileCheck.error || "Turnstile verification failed"
        }
      });
      return {
        error: turnstileCheck.error || "Verifikasi bot gagal. Silakan muat ulang halaman."
      };
    }

    // 3. Rate Limit Registrasi (Maks 10 pendaftaran per IP per 30 menit)
    const regKey = `register_ip:${rawIp}`;
    const rateCheck = await checkRateLimitPersistent(regKey, {
      limit: 10,
      windowMs: 30 * 60 * 1000
    });
    if (!rateCheck.success) {
      return {
        error: "Terlalu banyak permintaan pendaftaran dari jaringan ini. Silakan coba lagi nanti."
      };
    }

    const fullName = `${data.firstName} ${data.lastName}`.trim();
    const normalizedPhone = normalizePhoneNumber(data.phone);
    if (!normalizedPhone) {
      return { error: "Format nomor telepon tidak valid." };
    }

    // 4. Supabase Auth Registration
    const supabase = await createServerClient();
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: { full_name: fullName, phone: normalizedPhone }
      }
    });

    if (authError) {
      await recordAuditLog({
        action: "REGISTER",
        resource: "auth",
        status: "FAILED",
        payloadDiff: {
          email: data.email,
          reason: authError.message
        }
      });
      return { error: formatAuthErrorMessage(authError, "Gagal memproses pendaftaran.") };
    }

    const newUser = authData.user;
    if (newUser) {
      const { error: profileError } = await supabaseAdmin.from("profiles").upsert(
        {
          id: newUser.id,
          full_name: fullName,
          phone: normalizedPhone
        },
        { onConflict: "id" }
      );
      if (profileError) {
        console.error("[RegisterAction] Gagal menyimpan profil:", profileError.message);
      }

      // Catat Sukses Registrasi ke Audit Log
      await recordAuditLog({
        userId: newUser.id,
        action: "REGISTER",
        resource: "auth",
        resourceId: newUser.id,
        status: "SUCCESS",
        payloadDiff: {
          email: data.email,
          regType: data.regType,
          orgName: data.orgName || null
        }
      });
    }

    return {
      success: true,
      user: newUser,
      requiresEmailConfirmation: !authData.session
    };
  } catch (err: any) {
    console.error("[RegisterAction] Unexpected error:", err);
    return { error: "Gagal memproses pendaftaran." };
  }
}

/**
 * Deterministic Logout Action
 */
export async function logoutAction(params?: { email?: string; userId?: string }) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    // Hanya identitas dari sesi server yang sah; parameter klien tidak dipercaya.
    if (user?.id) {
      const { data: prof } = await supabaseAdmin
        .from("profiles")
        .select("is_superadmin")
        .eq("id", user.id)
        .maybeSingle();

      const role = prof?.is_superadmin ? "superadmin" : "user";

      await recordAuditLog({
        action: "LOGOUT",
        resource: "auth",
        resourceId: user.id,
        userId: user.id,
        userRole: role,
        status: "SUCCESS",
        payloadDiff: { email: user.email ?? null }
      });
    }

    await supabase.auth.signOut();
    return { success: true };
  } catch (err: any) {
    console.error("[LogoutAction] Error:", err);
    return { error: "Gagal mencatat logout." };
  }
}

/**
 * Deterministic Password Change Audit
 */
export async function recordPasswordChangedAction() {
  try {
    const supabase = await createServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      await recordAuditLog({
        userId: user.id,
        action: "PASSWORD_CHANGE",
        resource: "auth",
        resourceId: user.id,
        status: "SUCCESS",
        payloadDiff: { email: user.email }
      });
    }
  } catch (err) {
    console.warn("[PasswordChangedAction] Warning:", err);
  }
}
