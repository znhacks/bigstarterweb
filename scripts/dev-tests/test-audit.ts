import { parseAuditForHumans, formatFieldLabel, formatFieldValue } from "@/lib/audit-formatters";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env" });

console.log("=================================================");
console.log("PENGUJIAN SISTEM LOG AUDIT KEAMANAN BERBAHASA MANUSIA");
console.log("=================================================");

const testCases = [
  {
    action: "TEACHER_CREATED",
    entity: "User",
    entityId: "usr-101",
    payload: {
      full_name: "Ahmad Dahlan",
      email: "ahmad@sekolah.sch.id",
      role: "guru",
      school_name: "SMKN 11 Malang",
      password: "secretpassword123"
    },
    context: { isVpn: false }
  },
  {
    action: "TEACHER_UPDATED",
    entity: "User",
    entityId: "usr-102",
    payload: {
      full_name: "Siti Rahmawati",
      role: "Admin Sekolah",
      school_code: "SMKN11MLG"
    },
    context: { isVpn: false }
  },
  {
    action: "TEACHER_DELETED",
    entity: "User",
    entityId: "usr-999",
    payload: { id: "usr-999", full_name: "Guru Nonaktif" },
    context: { isVpn: false }
  },
  {
    action: "JOURNAL_CREATED",
    entity: "Journal",
    entityId: "jrn-404",
    payload: {
      date: "2026-10-05",
      material: "Hukum Gerak Newton",
      teacher_attendance: "Hadir",
      student_count: 32,
      sick_count: 2,
      permission_count: 1,
      alpha_count: 0
    },
    context: { isVpn: false }
  },
  {
    action: "MEMBER_INVITED",
    entity: "Invitation",
    entityId: "inv-888",
    payload: {
      email: "staf.keuangan@jurnal.sch.id",
      role: "Admin Sekolah",
      token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    },
    context: { isVpn: false }
  },
  {
    action: "SUPERADMIN_LOGIN_FAILED",
    entity: "Auth",
    entityId: null,
    payload: { email: "suspicious_user@unknown.net" },
    context: { isVpn: true, userAgent: "curl/8.2.0", ip: "103.157.59.216" }
  },
  {
    action: "LOGIN",
    entity: "Auth",
    entityId: "usr-777",
    payload: {
      impossible_travel: true,
      impossible_travel_details: "Perpindahan mustahil: 820 km dalam 15 menit (3280 km/jam) dari Surabaya ke Denpasar"
    },
    context: { isVpn: true }
  }
];

testCases.forEach((c, idx) => {
  const result = parseAuditForHumans(c.action, c.entity, c.entityId, c.payload, c.context);
  console.log(`\n--- [UJI KASUS ${idx + 1}: ${c.action}] ---`);
  console.log("Judul Aktivitas   :", result.actionLabel);
  console.log("Narasi Bahasa     :", result.summary);
  console.log("Tingkat Risiko    :", result.riskLevel);
  if (result.riskExplanation) {
    console.log("Analisis Risiko   :", result.riskExplanation);
  }
  console.log("Rincian Perubahan (Changeset Bersih):");
  result.formattedChanges.forEach((f: any) => {
    console.log(`  * ${f.label} [${f.field}] : ${f.value}`);
  });
});

async function runDbTest() {
  console.log("\n=================================================");
  console.log("VERIFIKASI INTEGRASI KE DATABASE SUPABASE RIIL");
  console.log("=================================================");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    console.error("Konfigurasi SUPABASE_URL atau SERVICE_ROLE_KEY tidak ditemukan di .env");
    return;
  }

  const client = createClient(supabaseUrl, serviceKey);

  // Ambil 3 data log terbaru dari tabel audit_logs
  const { data: logs, error } = await client
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(3);

  if (error) {
    console.error("Gagal mengambil data dari tabel audit_logs:", error.message);
    return;
  }

  console.log(`Berhasil membaca ${logs.length} rekaman log riil dari tabel audit_logs.`);

  logs.forEach((log, i) => {
    const res = parseAuditForHumans(log.action, log.entity, log.entity_id, log.payload_changes, {
      isVpn: log.is_vpn,
      userAgent: log.user_agent,
      ip: log.ip_address
    });

    console.log(`\n[Log Nyata #${i + 1}] ID: ${log.id}`);
    console.log("Aksi Mesin (Teknis) :", log.action);
    console.log("Judul Ramah         :", res.actionLabel);
    console.log("Narasi Manusia      :", res.summary);
    console.log("Level Risiko        :", res.riskLevel);
    console.log("Jumlah Field Terurai:", res.formattedChanges.length);
    if (res.formattedChanges.length > 0) {
      res.formattedChanges.slice(0, 3).forEach((f: any) => {
        console.log(`  * ${f.label}: ${f.value}`);
      });
    }
  });

  console.log("\n>>> SELURUH PENGUJIAN SELESAI DENGAN SUKSES! <<<");
}

runDbTest();
