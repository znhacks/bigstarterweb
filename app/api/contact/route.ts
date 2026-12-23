// app/api/contact/route.ts
//
// Contact form (public, no auth required). Reusable untuk enterprise inquiry +
// general contact. Stores ke enterprise_inquiries (dgn subject) + kirim email superadmin.

import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { MailerSend, EmailParams, Sender, Recipient } from "mailersend";
import { enterpriseInquiryRepository } from "@/supabase/repositories/enterprise-inquiries";
import { siteConfig } from "@/config/site";
import { checkRateLimitPersistent, getClientIp } from "@/lib/rate-limit";
import { escapeHtml } from "@/lib/security/html";

const mailersend = new MailerSend({
  apiKey: process.env.MAILERSEND_API_KEY || ""
});

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n]+/g, " ").trim().slice(0, max);
}

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const rateLimit = await checkRateLimitPersistent(`contact:${clientIp}`, {
      limit: 5,
      windowMs: 60_000
    });
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Silakan tunggu 1 menit." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const name = cleanText(body?.name, 120);
    const email = cleanText(body?.email, 254).toLowerCase();
    const subject = cleanText(body?.subject, 150);
    const rawMessage = typeof body?.message === "string" ? body.message.trim() : "";
    const message = rawMessage.slice(0, 5000);

    if (!email || !message) {
      return NextResponse.json(
        { error: "Email dan pesan wajib diisi." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Email tidak valid." }, { status: 400 });
    }

    // Simpan ke enterprise_inquiries (reusable utk contact umum + enterprise).
    const { error: insertErr } = await (
      await enterpriseInquiryRepository(supabaseAdmin)
    ).insert({
      name: name || null,
      email,
      subject: subject || null,
      message,
      plan_id: null,
      status: "new"
    });

    if (insertErr) throw insertErr;

    // Kirim email notifikasi ke superadmin (non-blocking).
    try {
      const senderEmail =
        process.env.MAILERSEND_SENDER_EMAIL || "noreply@example.com";
      const superadminEmail = process.env.SUPERADMIN_EMAIL || senderEmail;
      const safeName = escapeHtml(name || "-");
      const safeEmail = escapeHtml(email);
      const safeSubject = escapeHtml(subject || "-");
      const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");
      const emailParams = new EmailParams()
        .setFrom(new Sender(senderEmail, siteConfig.name))
        .setTo([new Recipient(superadminEmail, "Superadmin")])
        .setSubject(`[Contact] ${cleanText(subject || "Pesan Baru", 100)} - ${name || email}`.replace(/[\r\n]+/g, " "))
        .setHtml(
          `<div style="font-family:sans-serif;padding:20px;">` +
            `<h3>Pesan Kontak Baru</h3>` +
            `<p><b>Nama:</b> ${safeName}</p>` +
            `<p><b>Email:</b> ${safeEmail}</p>` +
            `<p><b>Subjek:</b> ${safeSubject}</p>` +
            `<p><b>Pesan:</b></p><p>${safeMessage}</p>` +
            `</div>`
        );
      await mailersend.email.send(emailParams);
    } catch (emailErr: any) {
      console.warn("[contact] Gagal kirim email:", emailErr?.message);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Contact API Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
