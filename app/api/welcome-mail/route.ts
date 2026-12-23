import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/mail/dispatcher";
import { createClient } from "@/lib/supabase/server";
import { timingSafeEqualString } from "@/lib/security/secret";
import { escapeHtml } from "@/lib/security/html";
import { checkRateLimitPersistent, getClientIp } from "@/lib/rate-limit";

function isValidEmail(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  );
}

function extractWelcomePayload(payload: any) {
  if (payload?.record?.email) {
    const record = payload.record;
    const metadata = record.raw_user_meta_data || {};
    return {
      email: record.email,
      fullName: metadata.full_name || record.full_name || "Pengguna"
    };
  }

  if (typeof payload?.email === "string") {
    return {
      email: payload.email,
      fullName: payload.fullName || payload.full_name || "Pengguna"
    };
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rateLimit = await checkRateLimitPersistent(`welcome-mail:${clientIp}`, {
      limit: 10,
      windowMs: 60_000
    });
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Silakan tunggu 1 menit." },
        { status: 429 }
      );
    }

    const authHeader = request.headers.get("x-webhook-secret");
    let isWebhookRequest = false;

    if (authHeader !== null) {
      const expectedSecret = process.env.WEBHOOK_SECRET;
      if (!timingSafeEqualString(authHeader, expectedSecret)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      isWebhookRequest = true;
    }

    const payload = await request.json().catch(() => ({}));

    let email: string | null = null;
    let fullName = "Pengguna";

    if (isWebhookRequest) {
      const welcomePayload = extractWelcomePayload(payload);
      email = welcomePayload?.email || null;
      fullName = welcomePayload?.fullName || "Pengguna";
    } else {
      // Mode aplikasi: hanya boleh mengirim welcome mail untuk akun yang sedang login.
      const supabase = await createClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user || !user.email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      email = user.email;
      const metaName = user.user_metadata?.full_name || user.user_metadata?.name;
      if (typeof metaName === "string" && metaName.trim()) {
        fullName = metaName.trim();
      }
    }

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Email tidak valid." }, { status: 400 });
    }

    const safeName = escapeHtml(String(fullName || "Pengguna").trim().slice(0, 120) || "Pengguna");

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f0f0f0; border-radius: 8px;">
        <h2 style="color: #111;">Halo, ${safeName}!</h2>
        <p>Terima kasih telah mendaftar di platform kami. Akun Anda berhasil dibuat.</p>
        <p>Kami senang Anda bergabung. Jika ada pertanyaan, jangan ragu untuk menghubungi tim dukungan kami.</p>
        <br />
        <p>Salam hangat,</p>
        <p><strong>Tim Kami</strong></p>
      </div>
    `;

    await sendEmail({
      to: email,
      subject: "Selamat Datang!",
      html: htmlContent
    });

    return NextResponse.json({ success: true, message: "Welcome email sent" });
  } catch (error: any) {
    console.error("Webhook Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
