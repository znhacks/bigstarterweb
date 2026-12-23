import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { MailerSend, EmailParams, Sender, Recipient } from "mailersend";
import { canManageBilling } from "@/lib/billing/tenant-auth";
import { enterpriseInquiryRepository } from "@/supabase/repositories/enterprise-inquiries";
import { siteConfig } from "@/config/site";
import { extractBearerToken } from "@/lib/security/secret";
import { escapeHtml } from "@/lib/security/html";
import { checkRateLimitPersistent } from "@/lib/rate-limit";

const mailersend = new MailerSend({
  apiKey: process.env.MAILERSEND_API_KEY || ""
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanLine(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n]+/g, " ").trim().slice(0, max);
}

export async function POST(req: Request) {
  try {
    const token = extractBearerToken(req.headers.get("authorization"));
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      data: { user },
      error: authError
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const rateLimit = await checkRateLimitPersistent(`billing-enterprise:${user.id}`, {
      limit: 10,
      windowMs: 60_000
    });
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Silakan tunggu 1 menit." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { tenantId, planId } = body || {};
    const name = cleanLine(body?.name, 120);
    const email = cleanLine(body?.email, 254).toLowerCase();
    const rawMessage = typeof body?.message === "string" ? body.message.trim() : "";
    const message = rawMessage.slice(0, 5000);

    if (typeof tenantId !== "string" || !tenantId.trim()) {
      return NextResponse.json({ error: "tenantId wajib dikirimkan" }, { status: 400 });
    }
    if (typeof planId !== "string" || !planId.trim() || planId.length > 100) {
      return NextResponse.json({ error: "planId tidak valid" }, { status: 400 });
    }
    if (!email || !EMAIL_PATTERN.test(email) || !message) {
      return NextResponse.json({ error: "Email dan pesan wajib diisi." }, { status: 400 });
    }

    const allowed = await canManageBilling(supabaseAdmin, user.id, tenantId);
    if (!allowed) {
      return NextResponse.json({ error: "Forbidden: tidak memiliki izin billing" }, { status: 403 });
    }

    const { error } = await (
      await enterpriseInquiryRepository(supabaseAdmin)
    ).insert({
      tenant_id: tenantId,
      user_id: user.id,
      plan_id: planId,
      name: name || null,
      email,
      message,
      status: "new"
    });

    if (error) throw error;

    try {
      const senderEmail = process.env.MAILERSEND_SENDER_EMAIL || "noreply@example.com";
      const superadminEmail = process.env.SUPERADMIN_EMAIL || senderEmail;
      const safeName = escapeHtml(name || "-");
      const safeEmail = escapeHtml(email);
      const safePlan = escapeHtml(planId);
      const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");
      const emailParams = new EmailParams()
        .setFrom(new Sender(senderEmail, siteConfig.name))
        .setTo([new Recipient(superadminEmail, "Superadmin")])
        .setSubject(
          `[Enterprise Inquiry] ${cleanLine(name || "Unknown", 80)} - ${cleanLine(planId, 60)}`
        )
        .setHtml(
          `<div style="font-family:sans-serif;padding:20px;">` +
            `<h3>Enterprise Inquiry Baru</h3>` +
            `<p><b>Nama:</b> ${safeName}</p>` +
            `<p><b>Email:</b> ${safeEmail}</p>` +
            `<p><b>Plan:</b> ${safePlan}</p>` +
            `<p><b>Pesan:</b></p><p>${safeMessage}</p>` +
            `</div>`
        );
      await mailersend.email.send(emailParams);
    } catch (emailErr: any) {
      console.warn("[enterprise] Gagal kirim email notifikasi:", emailErr?.message);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Enterprise Inquiry API Error:", error);
    return NextResponse.json({ error: "Gagal memproses permintaan." }, { status: 500 });
  }
}
