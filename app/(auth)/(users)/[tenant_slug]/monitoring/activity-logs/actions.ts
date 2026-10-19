"use server";

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { tenantRepository } from "@/supabase/repositories/tenants";
import { jurnalMengajarSupabaseAdmin } from "@/lib/jurnalmengajar-supabase";
import { parseAuditForHumans, type FormattedChangeItem } from "@/lib/audit-formatters";

export interface ActivityLogItem {
  id: string;
  school_code: string;
  user_name: string;
  user_role: string;
  user_email?: string;
  activity_type: string;
  technical_action?: string;
  human_description: string;
  risk_level: "RENDAH" | "SEDANG" | "TINGGI" | "KRITIS";
  risk_explanation?: string;
  category: "KEAMANAN" | "AKTIVITAS_PENGGUNA";
  crud_operation?: "CREATE" | "UPDATE" | "DELETE" | "OTHER";
  event_type: "LOGIN" | "LOGOUT" | "REGISTER" | "PASSWORD_RESET" | "SUSPICIOUS_ATTEMPT" | "ACTIVITY";
  platform: "WEB" | "MOBILE";
  device_info: string;
  device_id?: string;
  ip_address: string;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  city?: string | null;
  is_vpn: boolean;
  location_type: "GPS_PRECISE" | "IP_ESTIMATE" | "UNKNOWN";
  is_suspicious: boolean;
  suspicious_reason?: string;
  status: "success" | "warning" | "error";
  payload_changes?: Record<string, any>;
  formatted_changes: FormattedChangeItem[];
  created_at: string;
}

export async function getActivityLogsData(tenantSlug: string): Promise<{

  schoolCode: string | null;
  tenantName: string | null;
  connectedSchools: { id: string; name: string; code: string }[];
  logs: ActivityLogItem[];
  stats: {
    totalToday: number;
    activeDevices: number;
    suspiciousCount: number;
    successRate: number;
  };
}> {
  try {
    const supabase = await createClient();
    const dbClient = supabaseAdmin || supabase;

    // 1. Ambil data tenant dari DB Bigstarter (bypasses RLS)
    const { data: tenant } = await (await tenantRepository(dbClient))
      .query()
      .select("id, name, school_code")
      .eq("slug", tenantSlug)
      .maybeSingle();

    if (!tenant) {
      return {
        schoolCode: null,
        tenantName: null,
        connectedSchools: [],
        logs: [],
        stats: { totalToday: 0, activeDevices: 0, suspiciousCount: 0, successRate: 100 }
      };
    }

    const [{ data: tSchools }, { data: { user } }] = await Promise.all([
      dbClient.from("tenant_schools").select("school_id, school_code").eq("tenant_id", tenant.id),
      supabase.auth.getUser()
    ]);

    const schoolCodeSet = new Set<string>();
    if (tenant.school_code) {
      tenant.school_code.split(",").forEach((c: string) => {
        if (c.trim()) schoolCodeSet.add(c.trim());
      });
    }

    (tSchools || []).forEach((ts: any) => {
      if (ts.school_id) schoolCodeSet.add(ts.school_id.toString());
      if (ts.school_code) schoolCodeSet.add(ts.school_code.toString());
    });

    if (user) {
      const { data: uSchools } = await dbClient
        .from("user_schools")
        .select("school_id, school_code")
        .eq("user_id", user.id);

      (uSchools || []).forEach((us: any) => {
        if (us.school_id) schoolCodeSet.add(us.school_id.toString());
        if (us.school_code) schoolCodeSet.add(us.school_code.toString());
      });
    }

    const schoolCodes = Array.from(schoolCodeSet);
    const tenantNameDisplay = tenant.name || "Sekolah";

    // 2. Query data sekolah yang diizinkan untuk tenant ini (mencocokkan code, UUID id, npsn, nama)
    const { data: allSchools } = await jurnalMengajarSupabaseAdmin
      .from("schools")
      .select("id, name, code, npsn");

    const tenantNameLower = (tenant.name || "").trim().toLowerCase();

    const matchedSchoolsRaw = (allSchools || []).filter((s: any) => {
      const sCode = (s.code || "").trim().toLowerCase();
      const sId = (s.id || "").toString().trim().toLowerCase();
      const sNpsn = (s.npsn || "").toString().trim().toLowerCase();
      const sName = (s.name || "").trim().toLowerCase();
      const sCodes = sCode.split(",").map((c: string) => c.trim()).filter(Boolean);

      const codeMatch = schoolCodes.some((code: string) => {
        const cLower = code.trim().toLowerCase();
        if (!cLower) return false;
        const cTokens = cLower.split(",").map((t: string) => t.trim()).filter(Boolean);
        return cTokens.some((token) =>
          token === sCode ||
          sCodes.includes(token) ||
          token === sId ||
          (sNpsn && token === sNpsn) ||
          (sName && (sName === token || sName.includes(token)))
        );
      });

      const nameMatch = Boolean(
        tenantNameLower &&
        sName &&
        (sName === tenantNameLower || sName.includes(tenantNameLower) || tenantNameLower.includes(sName))
      );

      return codeMatch || nameMatch;
    });

    const namedSchools = matchedSchoolsRaw.filter((s: any) => s.name && s.name.trim() !== "");
    const matchedSchools = namedSchools.length > 0 ? namedSchools : matchedSchoolsRaw;

    const schoolMap = new Map<string, { name: string; code: string }>();
    const schoolIds: string[] = [];
    matchedSchools.forEach((s: any) => {
      const labelCode = s.code || s.npsn || s.id;
      schoolMap.set(s.id, { name: s.name || tenant.name, code: labelCode });
      if (s.code) schoolMap.set(s.code, { name: s.name || tenant.name, code: s.code });
      schoolIds.push(s.id);
    });

    // 3. Ambil seluruh pengguna (guru & admin) dari sekolah-sekolah terkait
    const schoolUserIds = new Set<string>();
    const userMap = new Map<string, { full_name: string; role: string; school_id?: string }>();

    if (schoolIds.length > 0) {
      const [{ data: jUsers }, { data: uSchoolsData }] = await Promise.all([
        jurnalMengajarSupabaseAdmin
          .from("users")
          .select("id, full_name, email, role, school_id")
          .in("school_id", schoolIds),
        dbClient
          .from("user_schools")
          .select("user_id, role, school_id")
          .in("school_id", schoolIds)
      ]);

      (jUsers || []).forEach((u: any) => {
        if (u.id) {
          schoolUserIds.add(u.id);
          userMap.set(u.id, {
            full_name: u.full_name || u.email || "Pengguna",
            role: u.role === "admin" ? "Admin Sekolah" : u.role === "guru" ? "Guru Pengajar" : (u.role || "Guru"),
            school_id: u.school_id
          });
        }
      });

      (uSchoolsData || []).forEach((us: any) => {
        if (us.user_id) {
          schoolUserIds.add(us.user_id);
          if (!userMap.has(us.user_id)) {
            userMap.set(us.user_id, {
              full_name: "Guru / Staf Sekolah",
              role: us.role === "admin" ? "Admin Sekolah" : (us.role || "Guru"),
              school_id: us.school_id
            });
          }
        }
      });
    }

    const logs: ActivityLogItem[] = [];

    // Helper risk & suspicious detection
    const analyzeRisk = (action: string, agent: string, ip: string, isVpnFlag?: boolean) => {
      const actionLower = (action || "").toLowerCase();
      const agentLower = (agent || "").toLowerCase();

      const isScript = agentLower.includes("postman") || agentLower.includes("python") || agentLower.includes("curl") || agentLower.includes("axios");
      const isFailedAuth = actionLower.includes("fail") || actionLower.includes("unauthorized") || actionLower.includes("denied");
      const isVpnDetected = !!isVpnFlag;

      const isSuspicious = isScript || isFailedAuth || isVpnDetected;
      const reasons: string[] = [];

      if (isScript) reasons.push("Script/Tool HTTP (Curl/Python/Postman)");
      if (isFailedAuth) reasons.push("Percobaan Gagal / Tidak Sah");
      if (isVpnDetected) reasons.push("Terdeteksi VPN / Server Luar");

      let eventType: ActivityLogItem["event_type"] = "ACTIVITY";
      if (actionLower.includes("login") || actionLower.includes("sign_in")) eventType = "LOGIN";
      else if (actionLower.includes("logout") || actionLower.includes("sign_out")) eventType = "LOGOUT";
      else if (actionLower.includes("register") || actionLower.includes("sign_up")) eventType = "REGISTER";
      else if (actionLower.includes("reset") || actionLower.includes("password")) eventType = "PASSWORD_RESET";
      else if (isSuspicious) eventType = "SUSPICIOUS_ATTEMPT";

      return { isSuspicious, reason: reasons.join(" | "), eventType };
    };

    // 4A. Ambil log aktivitas aplikasi mobile dari tabel `school_activity_logs`
    const schoolCodeQueryList = Array.from(new Set([
      ...schoolCodes,
      ...matchedSchools.map((s: any) => s.code).filter(Boolean),
      ...matchedSchools.flatMap((s: any) => (s.code || "").split(",").map((c: string) => c.trim()).filter(Boolean)),
      ...matchedSchools.map((s: any) => s.id).filter(Boolean)
    ]));

    if (schoolCodeQueryList.length > 0) {
      const { data: mobileLogs } = await dbClient
        .from("school_activity_logs")
        .select("id, school_code, user_name, user_role, activity_type, device_info, ip_address, status, created_at")
        .in("school_code", schoolCodeQueryList)
        .order("created_at", { ascending: false })
        .limit(500);

      (mobileLogs || []).forEach((ml: any) => {
        const sInfo = schoolMap.get(ml.school_code) || (schoolIds[0] ? schoolMap.get(schoolIds[0]) : null);
        const schoolLabel = sInfo ? `${sInfo.name} (${sInfo.code})` : (ml.school_code || tenantNameDisplay);
        const actLower = (ml.activity_type || "").toLowerCase();
        const isFailed = /FAILED|ERROR|GAGAL/i.test(ml.activity_type || "") || ml.status === "error";

        let eventType: ActivityLogItem["event_type"] = "ACTIVITY";
        if (actLower.includes("login") || actLower.includes("masuk")) eventType = "LOGIN";
        else if (actLower.includes("logout") || actLower.includes("keluar")) eventType = "LOGOUT";
        else if (actLower.includes("register") || actLower.includes("daftar")) eventType = "REGISTER";
        else if (actLower.includes("password") || actLower.includes("sandi")) eventType = "PASSWORD_RESET";

        const isSecurity = eventType !== "ACTIVITY" || isFailed;
        const category: ActivityLogItem["category"] = isSecurity ? "KEAMANAN" : "AKTIVITAS_PENGGUNA";

        let crudOp: ActivityLogItem["crud_operation"] = undefined;
        if (!isSecurity) {
          if (/input|tambah|create|insert|kirim/i.test(actLower)) crudOp = "CREATE";
          else if (/ubah|edit|update|perbarui/i.test(actLower)) crudOp = "UPDATE";
          else if (/hapus|delete|remove/i.test(actLower)) crudOp = "DELETE";
          else crudOp = "OTHER";
        }

        const humanDetail = parseAuditForHumans(
          ml.activity_type || "Aktivitas Mobile",
          "Mobile",
          ml.id,
          null,
          { isSuspicious: isFailed, userAgent: ml.device_info, ip: ml.ip_address }
        );

        logs.push({
          id: `mobile-act-${ml.id}`,
          school_code: schoolLabel,
          user_name: ml.user_name || "Guru Mobile",
          user_role: ml.user_role || "Guru Pengajar",
          activity_type: humanDetail.actionLabel,
          technical_action: ml.activity_type || "MOBILE_ACTIVITY",
          human_description: isFailed
            ? `Percobaan aktivitas pada aplikasi mobile tidak berhasil dijalankan (${ml.activity_type || "Aktivitas"}).`
            : `Aktivitas tercatat dari aplikasi mobile guru: ${humanDetail.actionLabel}.`,
          risk_level: isFailed ? "TINGGI" : humanDetail.riskLevel,
          risk_explanation: isFailed ? "Terjadi kegagalan atau galat saat melakukan aksi pada aplikasi mobile." : humanDetail.riskExplanation,
          category,
          crud_operation: crudOp,
          event_type: eventType,
          platform: "MOBILE",
          device_info: ml.device_info || "Aplikasi Mobile Guru (Android/iOS)",
          device_id: "Perangkat Mobile Terdaftar",
          ip_address: ml.ip_address || "-",
          location: "Sekolah (Mobile App)",
          is_vpn: false,
          location_type: "UNKNOWN",
          is_suspicious: isFailed,
          suspicious_reason: isFailed ? "Percobaan Aksi Mobile Gagal" : undefined,
          status: isFailed ? "error" : "success",
          formatted_changes: [],
          created_at: ml.created_at || new Date().toISOString()
        });
      });
    }

    // 4B. Ambil log aktivitas pengisian jurnal di sekolah terkait
    if (schoolIds.length > 0) {
      const { data: journalEntries } = await jurnalMengajarSupabaseAdmin
        .from("journals")
        .select("id, school_id, teacher_id, date, material, status, created_at")
        .in("school_id", schoolIds)
        .order("created_at", { ascending: false })
        .limit(200);

      (journalEntries || []).forEach((j: any) => {
        const uInfo = userMap.get(j.teacher_id) || {
          full_name: "Guru Pengajar",
          role: "Guru",
          school_id: j.school_id
        };
        const sInfo = schoolMap.get(j.school_id);
        const schoolLabel = sInfo ? `${sInfo.name} (${sInfo.code})` : tenantNameDisplay;

        const payloadChanges = {
          tanggal: j.date,
          materi: j.material,
          status: j.status
        };
        const humanDetail = parseAuditForHumans("JOURNAL_CREATED", "Journal", j.id, payloadChanges);

        logs.push({
          id: `journal-${j.id}`,
          school_code: schoolLabel,
          user_name: uInfo.full_name,
          user_role: uInfo.role,
          activity_type: humanDetail.actionLabel,
          technical_action: "JOURNAL_CREATED",
          human_description: `Guru mencatat pengisian jurnal pembelajaran pada tanggal ${j.date || "kegiatan"} dengan materi: "${j.material || "Materi Pembelajaran"}".`,
          risk_level: "RENDAH",
          category: "AKTIVITAS_PENGGUNA",
          crud_operation: "CREATE",
          event_type: "ACTIVITY",
          platform: "MOBILE",
          device_info: "Aplikasi Mobile Guru (Android/iOS)",
          device_id: "Perangkat Mobile Terverifikasi",
          ip_address: "-",
          location: "Sekolah (Aplikasi Mobile)",
          is_vpn: false,
          location_type: "UNKNOWN",
          is_suspicious: false,
          status: j.status === "rejected" ? "warning" : "success",
          payload_changes: payloadChanges,
          formatted_changes: humanDetail.formattedChanges,
          created_at: j.created_at || new Date().toISOString()
        });
      });
    }

    // 4C. Ambil log audit (Web & Auth & Mutasi Data) TERISOLASI KETAT
    let logQuery = jurnalMengajarSupabaseAdmin
      .from("audit_logs")
      .select("id, action, entity, ip_address, user_agent, created_at, user_id, user_role, school_id, tenant_id, device_id, latitude, longitude, city, region, country, is_vpn, location_type, payload_changes");

    const schoolUserIdList = Array.from(schoolUserIds);
    const orFilters: string[] = [`tenant_id.eq.${tenant.id}`];

    if (schoolIds.length > 0) {
      orFilters.push(`school_id.in.(${schoolIds.map((id) => `"${id}"`).join(",")})`);
    }
    if (schoolUserIdList.length > 0) {
      const chunkedUserIds = schoolUserIdList.slice(0, 100);
      orFilters.push(`user_id.in.(${chunkedUserIds.map((id) => `"${id}"`).join(",")})`);
    }

    logQuery = logQuery.or(orFilters.join(","));

    const { data: dbLogs } = await logQuery
      .order("created_at", { ascending: false })
      .limit(1000);

    (dbLogs || []).forEach((dl: any) => {
      const uInfo = userMap.get(dl.user_id) || {
        full_name: dl.payload_changes?.email || (dl.user_role === "superadmin" ? "Superadmin" : "Pengguna Sistem"),
        role: dl.user_role || "User",
        school_id: dl.school_id
      };
      const sInfo = schoolMap.get(dl.school_id || uInfo.school_id || "");
      const schoolLabel = sInfo ? `${sInfo.name} (${sInfo.code})` : tenantNameDisplay;

      const actionText = dl.action || dl.entity || "Aktivitas";
      const actionUpper = actionText.toUpperCase();
      const isFailed = /FAILED|ERROR/i.test(actionText);
      const isVpn = dl.is_vpn ?? false;

      let { isSuspicious, reason, eventType } = analyzeRisk(actionText, dl.user_agent || "", dl.ip_address || "", isVpn);

      if (dl.payload_changes?.impossible_travel) {
        isSuspicious = true;
        reason = dl.payload_changes.impossible_travel_details || "Perpindahan Lokasi Mustahil (Impossible Travel)";
      }

      // Klasifikasikan Operasi CRUD
      let crudOp: ActivityLogItem["crud_operation"] = undefined;
      if (actionUpper.includes("CREATE") || actionUpper.includes("INSERT") || actionUpper.includes("ADD")) crudOp = "CREATE";
      else if (actionUpper.includes("UPDATE") || actionUpper.includes("EDIT") || actionUpper.includes("MODIFY") || actionUpper.includes("SET")) crudOp = "UPDATE";
      else if (actionUpper.includes("DELETE") || actionUpper.includes("REMOVE") || actionUpper.includes("DESTROY")) crudOp = "DELETE";

      const isSecurityAuth =
        actionUpper.includes("LOGIN") ||
        actionUpper.includes("LOGOUT") ||
        actionUpper.includes("REGISTER") ||
        actionUpper.includes("SIGN_IN") ||
        actionUpper.includes("SIGN_OUT") ||
        actionUpper.includes("SIGN_UP") ||
        actionUpper.includes("PASSWORD") ||
        isSuspicious;

      const category: ActivityLogItem["category"] = crudOp && !isSecurityAuth
        ? "AKTIVITAS_PENGGUNA"
        : isSecurityAuth
          ? "KEAMANAN"
          : (crudOp ? "AKTIVITAS_PENGGUNA" : "KEAMANAN");

      // Deteksi Platform (Mobile vs Web)
      const uaLower = (dl.user_agent || "").toLowerCase();
      const isMobileDevice =
        uaLower.includes("android") ||
        uaLower.includes("iphone") ||
        uaLower.includes("ipad") ||
        uaLower.includes("mobile") ||
        uaLower.includes("dart") ||
        uaLower.includes("flutter") ||
        uaLower.includes("okhttp") ||
        uaLower.includes("dalvik") ||
        uaLower.includes("expo");

      const platform: "WEB" | "MOBILE" = isMobileDevice ? "MOBILE" : "WEB";

      let displayDeviceInfo = dl.user_agent || "Web Client";
      if (isMobileDevice) {
        if (uaLower.includes("android")) displayDeviceInfo = "Android (Mobile App)";
        else if (uaLower.includes("iphone") || uaLower.includes("ipad")) displayDeviceInfo = "iOS (iPhone/iPad)";
        else displayDeviceInfo = "Mobile App (Flutter/Dart)";
      } else if (dl.user_agent === "Supabase Auth System") {
        displayDeviceInfo = "Sistem Autentikasi Supabase";
      }

      // Tentukan label lokasi: Utamakan GPS presisi jika tersedia
      let locationText = "Indonesia";
      if (dl.location_type === "GPS_PRECISE" && (dl.city || dl.latitude)) {
        locationText = dl.city ? `${dl.city} (GPS)` : `Lat: ${dl.latitude?.toFixed(3)}, Lng: ${dl.longitude?.toFixed(3)}`;
      } else if (dl.city) {
        locationText = `${dl.city} (IP)`;
      } else if (isVpn) {
        locationText = "Lokasi Samaran (VPN)";
      }

      const humanDetail = parseAuditForHumans(
        actionText,
        dl.entity,
        dl.entity_id,
        dl.payload_changes,
        {
          isVpn,
          isSuspicious,
          userAgent: dl.user_agent,
          ip: dl.ip_address
        }
      );

      const isHighRisk = humanDetail.riskLevel === "TINGGI" || humanDetail.riskLevel === "KRITIS";

      logs.push({
        id: dl.id,
        school_code: schoolLabel,
        user_name: uInfo.full_name,
        user_role: uInfo.role,
        user_email: dl.payload_changes?.email,
        activity_type: humanDetail.actionLabel,
        technical_action: humanDetail.technicalAction,
        human_description: humanDetail.summary,
        risk_level: humanDetail.riskLevel,
        risk_explanation: humanDetail.riskExplanation || (isFailed ? "Aksi Gagal Dilakukan" : undefined),
        category,
        crud_operation: crudOp,
        event_type: eventType,
        platform,
        device_info: displayDeviceInfo,
        device_id: dl.device_id || (isMobileDevice ? "Mobile Device ID" : "Perangkat Terverifikasi"),
        ip_address: dl.ip_address || "-",
        location: locationText,
        latitude: dl.latitude,
        longitude: dl.longitude,
        city: dl.city,
        is_vpn: isVpn,
        location_type: dl.location_type || "IP_ESTIMATE",
        is_suspicious: isSuspicious || isFailed || isHighRisk,
        suspicious_reason: humanDetail.riskExplanation || reason || (isFailed ? "Aksi Gagal" : undefined),
        status: isFailed || humanDetail.riskLevel === "KRITIS" ? "error" : isSuspicious || isHighRisk ? "warning" : "success",
        payload_changes: dl.payload_changes || undefined,
        formatted_changes: humanDetail.formattedChanges,
        created_at: dl.created_at
      });
    });

    // Urutkan seluruh log gabungan berdasarkan waktu terbaru
    logs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    // 5. Hitung statistik akurat berdasarkan waktu hari ini
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    const todayLogs = logs.filter((l) => {
      const logTime = new Date(l.created_at).getTime();
      return !isNaN(logTime) && logTime >= startOfToday;
    });

    const totalToday = todayLogs.length;

    // Perangkat unik hari ini dihitung berbasis device_id
    const deviceScope = todayLogs.length > 0 ? todayLogs : logs.slice(0, 20);
    const activeDevices = new Set(
      deviceScope
        .map((l) => l.device_id || l.ip_address)
        .filter((d) => d && d !== "-" && d !== "UNKNOWN" && d !== "Perangkat Terverifikasi")
    ).size || (logs.length > 0 ? 1 : 0);

    const suspiciousCount = logs.filter((l) => l.is_suspicious).length;
    const successCount = logs.filter((l) => l.status === "success").length;
    const successRate = logs.length > 0 ? Math.round((successCount / logs.length) * 100) : 100;

    const connectedSchools = matchedSchools.map((s: any) => ({
      id: s.id,
      name: s.name || s.code,
      code: s.code
    }));

    return {
      schoolCode: schoolCodes.join(", ") || tenant.school_code || "-",
      tenantName: tenantNameDisplay,
      connectedSchools,
      logs,
      stats: { totalToday, activeDevices, suspiciousCount, successRate }
    };
  } catch (error) {
    console.error("Failed to fetch activity logs:", error);
    return {
      schoolCode: null,
      tenantName: null,
      connectedSchools: [],
      logs: [],
      stats: { totalToday: 0, activeDevices: 0, suspiciousCount: 0, successRate: 0 }
    };
  }
}
