import { NextResponse } from "next/server";
import { issueOtp } from "@/lib/otp/service";
import { AUTH_FEATURES } from "@/config/auth";
import { isOtpChannelEnabled, isOtpPurpose, normalizeOtpTarget } from "@/config/otp";
import { checkRateLimitPersistent, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  if (!AUTH_FEATURES.enablePasswordlessOtp) {
    return NextResponse.json({ ok: false, error: "OTP dinonaktifkan." }, { status: 404 });
  }

  const clientIp = getClientIp(req);
  const rateLimit = await checkRateLimitPersistent(`otp-send:${clientIp}`, {
    limit: 5,
    windowMs: 60_000
  });
  if (!rateLimit.success) {
    return NextResponse.json(
      { ok: false, error: "Terlalu banyak permintaan OTP. Silakan tunggu 1 menit." },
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
    const { target, channel, purpose } = body || {};

    if (typeof target !== "string" || typeof channel !== "string" || typeof purpose !== "string") {
      return NextResponse.json(
        { ok: false, error: "target, channel, purpose wajib diisi." },
        { status: 400 }
      );
    }
    if (!isOtpChannelEnabled(channel)) {
      return NextResponse.json(
        { ok: false, error: "Channel OTP tidak diaktifkan." },
        { status: 400 }
      );
    }
    if (!isOtpPurpose(purpose)) {
      return NextResponse.json(
        { ok: false, error: "Tujuan OTP tidak valid." },
        { status: 400 }
      );
    }
    const normalizedTarget = normalizeOtpTarget(channel, target);
    if (!normalizedTarget) {
      return NextResponse.json(
        { ok: false, error: "Target OTP tidak valid." },
        { status: 400 }
      );
    }

    const targetLimit = await checkRateLimitPersistent(
      `otp-send-target:${channel}:${normalizedTarget}`,
      { limit: 3, windowMs: 5 * 60_000 }
    );
    if (!targetLimit.success) {
      return NextResponse.json(
        { ok: false, error: "Terlalu banyak permintaan OTP. Coba lagi nanti." },
        { status: 429 }
      );
    }

    const res = await issueOtp(normalizedTarget, channel, purpose, clientIp);
    return NextResponse.json(res, { status: res.ok ? 200 : 400 });
  } catch (e: any) {
    console.error("OTP send error:", e);
    return NextResponse.json({ ok: false, error: "Internal error." }, { status: 500 });
  }
}
