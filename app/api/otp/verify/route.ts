import { NextResponse } from "next/server";
import { verifyOtp } from "@/lib/otp/service";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { AUTH_FEATURES } from "@/config/auth";
import {
  OTP_CONFIG,
  isOtpChannel,
  isOtpChannelEnabled,
  isOtpPurpose,
  normalizeOtpTarget
} from "@/config/otp";
import { checkRateLimitPersistent, getClientIp } from "@/lib/rate-limit";

const OTP_CODE_PATTERN = new RegExp(`^\\d{${OTP_CONFIG.codeLength}}$`);

export async function POST(req: Request) {
  if (!AUTH_FEATURES.enablePasswordlessOtp) {
    return NextResponse.json(
      { ok: false, valid: false, error: "OTP dinonaktifkan." },
      { status: 404 }
    );
  }

  const clientIp = getClientIp(req);
  const rateLimit = await checkRateLimitPersistent(`otp-verify:${clientIp}`, {
    limit: 10,
    windowMs: 60_000
  });
  if (!rateLimit.success) {
    return NextResponse.json(
      { ok: false, valid: false, error: "Terlalu banyak percobaan verifikasi. Silakan tunggu 1 menit." },
      {
        status: 429,
        headers: {
          "Retry-After": Math.ceil((rateLimit.resetAt - Date.now()) / 1000).toString()
        }
      }
    );
  }

  try {
    const body = await req.json();
    const { target, channel, purpose, code } = body || {};

    if (
      typeof target !== "string" ||
      typeof channel !== "string" ||
      typeof purpose !== "string" ||
      typeof code !== "string"
    ) {
      return NextResponse.json(
        { ok: false, valid: false, error: "target, channel, purpose, code wajib diisi." },
        { status: 400 }
      );
    }

    if (!isOtpChannelEnabled(channel)) {
      return NextResponse.json(
        { ok: false, valid: false, error: "Kode OTP tidak valid atau sudah kedaluwarsa." },
        { status: 400 }
      );
    }

    if (!isOtpPurpose(purpose)) {
      return NextResponse.json(
        { ok: false, valid: false, error: "Kode OTP tidak valid atau sudah kedaluwarsa." },
        { status: 400 }
      );
    }

    const normalizedTarget = normalizeOtpTarget(channel, target);
    if (!normalizedTarget) {
      return NextResponse.json(
        { ok: false, valid: false, error: "Kode OTP tidak valid atau sudah kedaluwarsa." },
        { status: 400 }
      );
    }

    if (!OTP_CODE_PATTERN.test(code.trim())) {
      return NextResponse.json(
        { ok: false, valid: false, error: "Kode OTP tidak valid atau sudah kedaluwarsa." },
        { status: 400 }
      );
    }

    const targetLimit = await checkRateLimitPersistent(
      `otp-verify-target:${channel}:${normalizedTarget}`,
      { limit: 15, windowMs: 10 * 60_000 }
    );
    if (!targetLimit.success) {
      return NextResponse.json(
        { ok: false, valid: false, error: "Terlalu banyak percobaan verifikasi. Coba lagi nanti." },
        { status: 429 }
      );
    }

    const res = await verifyOtp(normalizedTarget, channel, purpose, code);
    if (!res.valid) {
      return NextResponse.json(res, { status: 400 });
    }

    if (purpose === "login" && channel === "email" && isOtpChannel(channel)) {
      const { data, error } = await supabaseAdmin.auth.admin.generateLink({
        type: "magiclink",
        email: normalizedTarget
      });

      if (error || !data?.properties?.hashed_token) {
        console.error("generateLink failed:", error?.message);
        return NextResponse.json(
          { ok: false, valid: true, error: "Gagal membuat sesi login." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        ok: true,
        valid: true,
        tokenHash: data.properties.hashed_token
      });
    }

    return NextResponse.json({ ok: true, valid: true });
  } catch (e: any) {
    console.error("OTP verify error:", e);
    return NextResponse.json(
      { ok: false, valid: false, error: "Internal error." },
      { status: 500 }
    );
  }
}
