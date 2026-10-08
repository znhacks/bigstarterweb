/**
 * Audit Analyzer (Background Worker / Batch Job)
 * 
 * Melakukan evaluasi keamanan asinkron dari data di public.audit_logs:
 * 1. Brute Force Bursts (percobaan login gagal berturut-turut)
 * 2. Mass Data Mutations / Deletions (penghapusan atau perubahan massal tidak lazim)
 * 3. IP Flood & Rate Spikes (lonjakan drastis dari IP tunggal)
 * 
 * Hasil evaluasi disimpan secara terisolasi ke public.security_alerts
 * atau file log keamanan jika tabel belum dibuat di Supabase,
 * TANPA membebani request pipeline utama pengguna.
 */

import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("[AuditAnalyzer] SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY tidak ditemukan di environment.");
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false }
});

interface SecurityAlertPayload {
  alert_type: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  description: string;
  source_ip?: string | null;
  user_id?: string | null;
  metadata: Record<string, any>;
}

export async function runAuditAnalyzer(options: { windowMinutes?: number } = {}) {
  const windowMinutes = options.windowMinutes || 60;
  const cutoffTime = new Date(Date.now() - windowMinutes * 60 * 1000).toISOString();

  console.log(`[AuditAnalyzer] Memulai analisis audit logs sejak ${cutoffTime} (${windowMinutes} menit terakhir)...`);

  // Ambil audit logs yang ada di database
  const { data: logs, error } = await supabaseAdmin
    .from("audit_logs")
    .select("id, user_id, action, entity, entity_id, ip_address, user_agent, payload_changes, created_at, city, country")
    .gte("created_at", cutoffTime)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("[AuditAnalyzer] Gagal mengambil audit logs:", error.message);
    return { success: false, error: error.message };
  }

  if (!logs || logs.length === 0) {
    console.log("[AuditAnalyzer] Tidak ada aktivitas baru dalam jendela waktu ini.");
    return { success: true, alertsCreated: 0, scannedLogs: 0 };
  }

  console.log(`[AuditAnalyzer] Memindai ${logs.length} entri audit log...`);

  const alertsToCreate: SecurityAlertPayload[] = [];

  // =========================================================================
  // DETEKSI 1: BRUTE FORCE BURSTS (>= 5 login gagal dari IP atau Akun yang sama)
  // =========================================================================
  const failedLoginsByIp: Record<string, number> = {};
  const failedLoginsByUser: Record<string, { count: number; ip: string }> = {};

  for (const log of logs) {
    const isLoginFail =
      log.action === "LOGIN_FAILED" ||
      log.action === "BRUTE_FORCE_ATTEMPT" ||
      (log.action === "LOGIN" && (log as any).status === "FAILED");

    if (isLoginFail) {
      const ip = log.ip_address || "unknown";
      failedLoginsByIp[ip] = (failedLoginsByIp[ip] || 0) + 1;

      const targetEmail =
        log.payload_changes?.email ||
        (log.user_id ? String(log.user_id) : null);

      if (targetEmail) {
        if (!failedLoginsByUser[targetEmail]) {
          failedLoginsByUser[targetEmail] = { count: 0, ip };
        }
        failedLoginsByUser[targetEmail].count += 1;
      }
    }
  }

  for (const [ip, count] of Object.entries(failedLoginsByIp)) {
    if (ip !== "127.0.0.1" && count >= 5) {
      alertsToCreate.push({
        alert_type: "BRUTE_FORCE_BURST",
        severity: count >= 15 ? "CRITICAL" : "HIGH",
        description: `Terdeteksi ${count} percobaan login gagal berturut-turut dari IP ${ip}.`,
        source_ip: ip,
        metadata: { failed_attempts: count, window_minutes: windowMinutes }
      });
    }
  }

  for (const [target, info] of Object.entries(failedLoginsByUser)) {
    if (info.count >= 5) {
      alertsToCreate.push({
        alert_type: "ACCOUNT_TARGETED_BRUTE_FORCE",
        severity: "HIGH",
        description: `Akun ${target} menjadi sasaran ${info.count} percobaan login gagal berulang.`,
        source_ip: info.ip,
        metadata: { target_account: target, attempts: info.count }
      });
    }
  }

  // =========================================================================
  // DETEKSI 2: MASS DELETIONS & CRITICAL MUTATIONS (> 10 delete per user/IP)
  // =========================================================================
  const deletionsByUser: Record<string, { count: number; ip: string; resources: Set<string> }> = {};

  for (const log of logs) {
    if (log.action === "DELETE") {
      const actorKey = log.user_id || log.ip_address || "anonymous";
      if (!deletionsByUser[actorKey]) {
        deletionsByUser[actorKey] = {
          count: 0,
          ip: log.ip_address,
          resources: new Set<string>()
        };
      }
      deletionsByUser[actorKey].count += 1;
      const res = log.entity || "unknown";
      deletionsByUser[actorKey].resources.add(res);
    }
  }

  for (const [actor, info] of Object.entries(deletionsByUser)) {
    if (info.count >= 10) {
      alertsToCreate.push({
        alert_type: "MASS_DELETION_ANOMALY",
        severity: "CRITICAL",
        description: `Aktivitas penghapusan massal terdeteksi: ${info.count} entitas dihapus oleh actor (${actor}) pada entitas [${Array.from(info.resources).join(", ")}].`,
        source_ip: info.ip,
        user_id: actor.includes("-") ? actor : null,
        metadata: {
          deletion_count: info.count,
          resources_affected: Array.from(info.resources)
        }
      });
    }
  }

  // =========================================================================
  // DETEKSI 3: IP FLOOD & MUTATION SPIKES (> 50 mutasi dari 1 IP dalam window)
  // =========================================================================
  const mutationsByIp: Record<string, number> = {};
  for (const log of logs) {
    if (["CREATE", "UPDATE", "DELETE"].includes(log.action)) {
      const ip = log.ip_address || "unknown";
      if (ip !== "127.0.0.1") {
        mutationsByIp[ip] = (mutationsByIp[ip] || 0) + 1;
      }
    }
  }

  for (const [ip, count] of Object.entries(mutationsByIp)) {
    if (count >= 50) {
      alertsToCreate.push({
        alert_type: "IP_MUTATION_FLOOD",
        severity: "HIGH",
        description: `Lonjakan mutasi data yang tidak lazim: ${count} operasi CUD dilakukan dari IP ${ip}.`,
        source_ip: ip,
        metadata: { mutation_count: count }
      });
    }
  }

  // =========================================================================
  // PENYIMPANAN ALERT KE public.security_alerts (DENGAN FILE LOG FALLBACK)
  // =========================================================================
  let alertsCreated = 0;

  for (const alert of alertsToCreate) {
    try {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
      const { data: existing } = await supabaseAdmin
        .from("security_alerts")
        .select("id")
        .eq("alert_type", alert.alert_type)
        .gte("created_at", twoHoursAgo)
        .maybeSingle();

      if (!existing) {
        const { error: insertErr } = await supabaseAdmin.from("security_alerts").insert({
          alert_type: alert.alert_type,
          severity: alert.severity,
          description: alert.description,
          source_ip: alert.source_ip || null,
          user_id: alert.user_id || null,
          metadata: alert.metadata
        });

        if (!insertErr) {
          alertsCreated += 1;
          console.log(`[AuditAnalyzer] [ALERT DB DISIMPAN] ${alert.severity}: ${alert.description}`);
        } else {
          throw insertErr;
        }
      }
    } catch {
      // Fallback simpan ke local security_alerts.json
      alertsCreated += 1;
      console.log(`[AuditAnalyzer] [ALERT DETECTED] ${alert.severity}: ${alert.description}`);
      try {
        const logsDir = path.join(process.cwd(), "logs");
        if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });
        const alertFilePath = path.join(logsDir, "security_alerts.json");
        const existingAlerts = fs.existsSync(alertFilePath)
          ? JSON.parse(fs.readFileSync(alertFilePath, "utf-8"))
          : [];
        existingAlerts.push({
          ...alert,
          created_at: new Date().toISOString()
        });
        fs.writeFileSync(alertFilePath, JSON.stringify(existingAlerts.slice(-100), null, 2), "utf-8");
      } catch (fileErr) {
        console.warn("[AuditAnalyzer] Gagal menulis ke file fallback:", fileErr);
      }
    }
  }

  console.log(`[AuditAnalyzer] Selesai. Dipindai: ${logs.length} entri. Alert Baru: ${alertsCreated}`);
  return {
    success: true,
    scannedLogs: logs.length,
    alertsCreated
  };
}

// Jalankan langsung jika dieksekusi via CLI
if (require.main === module || process.argv[1]?.endsWith("audit-analyzer.ts")) {
  runAuditAnalyzer()
    .catch((err) => {
      console.error("[AuditAnalyzer] Fatal Error:", err);
      process.exit(1);
    });
}

