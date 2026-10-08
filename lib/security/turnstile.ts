/**
 * Cloudflare Turnstile Backend Verification Helper
 * Menggunakan verifikasi server-side deterministik terhadap Cloudflare Siteverify API.
 */

interface TurnstileVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
  challenge_ts?: string;
  hostname?: string;
  action?: string;
  cdata?: string;
}

export interface VerifyTurnstileResult {
  success: boolean;
  error?: string;
  timestamp?: string;
  hostname?: string;
}

/**
 * Memverifikasi Turnstile token dari client secara deterministik.
 * 
 * @param token - Token yang dihasilkan oleh Cloudflare Turnstile widget di frontend
 * @param remoteIp - (Opsional) IP address pengguna untuk validasi tambahan
 */
export async function verifyTurnstileToken(
  token: string | undefined | null,
  remoteIp?: string
): Promise<VerifyTurnstileResult> {
  const secretKey = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY;

  // Development / Staging Graceful Bypass jika secret key belum diset
  if (!secretKey) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "[Turnstile] CLOUDFLARE_TURNSTILE_SECRET_KEY belum diset di .env. Melewati verifikasi untuk development."
      );
      return { success: true };
    }
    return {
      success: false,
      error: "Cloudflare Turnstile secret key tidak terkonfigurasi di server."
    };
  }

  // Jika token kosong atau tidak dikirim
  if (!token || typeof token !== "string" || token.trim().length === 0) {
    // Cloudflare dummy test keys untuk development
    if (process.env.NODE_ENV !== "production") {
      return { success: true };
    }
    return {
      success: false,
      error: "Token verifikasi bot (Turnstile) diperlukan."
    };
  }

  // Cloudflare test tokens yang selalu lolos atau selalu gagal
  // https://developers.cloudflare.com/turnstile/troubleshooting/testing/
  if (token === "XXXX.DUMMY.TOKEN.PASSED" || token === "1x00000000000000000000AA") {
    return { success: true };
  }
  if (token === "2x00000000000000000000AB") {
    return { success: false, error: "Test token rejected by Turnstile." };
  }

  try {
    const formData = new URLSearchParams();
    formData.append("secret", secretKey);
    formData.append("response", token);
    if (remoteIp && remoteIp !== "127.0.0.1" && remoteIp !== "::1") {
      formData.append("remoteip", remoteIp);
    }

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: formData,
      headers: {
        "content-type": "application/x-www-form-urlencoded"
      },
      // Timeout 5 detik agar tidak memblokir pipeline jika ada kendala koneksi Cloudflare
      signal: AbortSignal.timeout(5000)
    });

    if (!res.ok) {
      return {
        success: false,
        error: `Cloudflare Turnstile verifier HTTP error ${res.status}`
      };
    }

    const data: TurnstileVerifyResponse = await res.json();

    if (data.success) {
      return {
        success: true,
        timestamp: data.challenge_ts,
        hostname: data.hostname
      };
    }

    const errorDetails = data["error-codes"]?.join(", ") || "Verifikasi bot gagal.";
    return {
      success: false,
      error: `Verifikasi keamanan bot gagal: ${errorDetails}`
    };
  } catch (err: any) {
    console.error("[Turnstile] Verification request failed:", err);
    // Jika timeout atau network failure saat development, toleransi graceful
    if (process.env.NODE_ENV !== "production") {
      return { success: true };
    }
    return {
      success: false,
      error: "Gagal memverifikasi respon keamanan. Silakan coba lagi."
    };
  }
}
