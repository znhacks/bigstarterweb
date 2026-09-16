import { NextResponse } from "next/server";
import { issueOtp } from "@/lib/otp/service";
import { AUTH_FEATURES } from "@/config/auth";
import { checkRateLimitPersistent, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  if (!AUTH_FEATURES.enablePasswordlessOtp) {
    return NextResponse.json({ ok: false, error: "OTP dinonaktifkan." }, { status: 404 });
  }

  const clientIp = getClientIp(req);
  const rateLimit = await checkRateLimitPersistent(`otp-send:${clientIp}`, { limit: 5, windowMs: 60_000 });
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
    const { target, channel, purpose } = await req.json();
    if (!target || !channel || !purpose) {
      return NextResponse.json(
        { ok: false, error: "target, channel, purpose wajib diisi." },
        { status: 400 }
      );
    }
    const res = await issueOtp(target, channel, purpose, clientIp);
    return NextResponse.json(res, { status: res.ok ? 200 : 400 });
  } catch (e: any) {
    console.error("OTP send error:", e);
    return NextResponse.json({ ok: false, error: "Internal error." }, { status: 500 });
  }
}
