import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { checkRateLimitPersistent, getClientIp } from "@/lib/rate-limit";
import { timingSafeEqualString, extractBearerToken } from "@/lib/security/secret";

function cleanString(value: unknown, max = 255): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return null;
  return trimmed;
}

export async function POST(req: Request) {
  const clientIp = getClientIp(req);
  const rateLimit = await checkRateLimitPersistent(`monitoring-webhook:${clientIp}`, { limit: 60, windowMs: 60_000 });
  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan webhook. Silakan tunggu 1 menit." },
      {
        status: 429,
        headers: {
          "Retry-After": Math.ceil((rateLimit.resetAt - Date.now()) / 1000).toString()
        }
      }
    );
  }

  const expectedSecret = process.env.MONITORING_WEBHOOK_SECRET;
  const headerSecret = req.headers.get("x-monitoring-secret");
  const providedSecret =
    headerSecret ||
    extractBearerToken(req.headers.get("authorization"));

  if (!timingSafeEqualString(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized monitoring webhook" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { type, school_code, data } = body || {};
    const schoolCode = cleanString(school_code, 100);

    if (!schoolCode || typeof type !== "string" || !data || typeof data !== "object") {
      return NextResponse.json(
        { error: "Parameter `school_code`, `type`, dan `data` wajib diisi." },
        { status: 400 }
      );
    }

    if (type === "activity_log") {
      const { error } = await supabaseAdmin.from("school_activity_logs").insert({
        school_code: schoolCode,
        user_name: cleanString(data.user_name, 150),
        user_role: cleanString(data.user_role, 100) || "Guru",
        activity_type: cleanString(data.activity_type, 100),
        device_info: cleanString(data.device_info, 500),
        ip_address: cleanString(data.ip_address, 100),
        status: cleanString(data.status, 50) || "success"
      });
      if (error) throw error;
    } else if (type === "user") {
      const { error } = await supabaseAdmin.from("school_users").insert({
        school_code: schoolCode,
        full_name: cleanString(data.full_name, 150),
        email: cleanString(data.email, 254),
        nip: cleanString(data.nip, 100),
        subject: cleanString(data.subject, 150),
        role: cleanString(data.role, 100) || "Guru Pengajar",
        status: cleanString(data.status, 50) || "aktif",
        last_active_at: new Date().toISOString()
      });
      if (error) throw error;
    } else if (type === "journal") {
      const { error } = await supabaseAdmin.from("school_journal_logs").insert({
        school_code: schoolCode,
        teacher_name: cleanString(data.teacher_name, 150),
        class_name: cleanString(data.class_name, 100),
        subject: cleanString(data.subject, 150),
        teaching_date: cleanString(data.teaching_date, 30) || new Date().toISOString().split("T")[0],
        start_time: cleanString(data.start_time, 20),
        end_time: cleanString(data.end_time, 20),
        topic: cleanString(data.topic, 500),
        attendance_summary: cleanString(data.attendance_summary, 1000),
        status: cleanString(data.status, 50) || "terverifikasi"
      });
      if (error) throw error;
    } else {
      return NextResponse.json({ error: "Tipe monitoring tidak dikenal." }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `Data ${type} berhasil tersinkronisasi untuk sekolah ${schoolCode}`
    });
  } catch (err: any) {
    console.error("[monitoring-webhook] Failed:", err);
    return NextResponse.json({ error: "Gagal memproses webhook." }, { status: 500 });
  }
}
