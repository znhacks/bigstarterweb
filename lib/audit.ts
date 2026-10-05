import { supabaseAdmin } from "@/lib/api/supabase-server";
import { headers, cookies } from "next/headers";
import crypto from "crypto";

export * from "./audit-formatters";


export interface SecurityContext {
  ip: string;
  userAgent: string;
  deviceId: string;
  latitude: number | null;
  longitude: number | null;
  city: string | null;
  region: string | null;
  country: string | null;
  isVpn: boolean;
  locationType: "GPS_PRECISE" | "IP_ESTIMATE" | "UNKNOWN";
}

export interface RecordAuditParams {
  tenantId?: string | null;
  schoolId?: string | null;
  userId?: string | null;
  userRole?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  payloadChanges?: Record<string, any> | null;
  // Optional manual overrides if not reading from headers()
  context?: Partial<SecurityContext>;
}

/**
 * Heuristik deteksi VPN / Proxy / Datacenter
 */
export function detectVpnOrProxy(ip: string, headersList?: Headers): boolean {
  if (!ip || ip === "127.0.0.1" || ip === "::1" || ip.startsWith("192.168.") || ip.startsWith("10.") || ip.startsWith("172.")) {
    return false; // Local network
  }

  // Header dari Cloudflare / CDN jika terdeteksi bot/proxy
  if (headersList) {
    const cfThreatScore = headersList.get("cf-threat-score");
    if (cfThreatScore && parseInt(cfThreatScore) > 20) return true;

    const proxyHeader = headersList.get("x-authenticated-user") || headersList.get("via");
    if (proxyHeader && /proxy|vpn|tor/i.test(proxyHeader)) return true;
  }

  // Cek IP range umum non-residensial / Datacenter (AWS, DigitalOcean, Oracle, GCP, dsb)
  // dan periksa apakah IP bukan IP ISP umum Indonesia jika aplikasi ditujukan untuk sekolah lokal
  const isDomesticISP =
    ip.startsWith("180.") || // Telkom
    ip.startsWith("36.") ||  // Telkom Speedy / Indihome
    ip.startsWith("114.") || // Indosat
    ip.startsWith("110.") || // XL / Axis
    ip.startsWith("111.") || // Biznet / FirstMedia
    ip.startsWith("112.") || // MyRepublic
    ip.startsWith("125.") || // Telkomsel
    ip.startsWith("103.") || // APNIC ID Local
    ip.startsWith("202.") || // Telkom / Indosat
    ip.startsWith("203.");   // ISP ID

  return !isDomesticISP;
}

/**
 * Ekstrak context keamanan (IP, Device ID, GPS, VPN) dari request headers & cookies
 */
export async function extractSecurityContext(): Promise<SecurityContext> {
  try {
    const headersList = await headers();
    const cookieStore = await cookies();

    // 1. IP Address
    const rawIp =
      headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      headersList.get("x-real-ip") ||
      headersList.get("cf-connecting-ip") ||
      "127.0.0.1";

    const userAgent = headersList.get("user-agent") || "Web Client";

    // 2. Device Fingerprint (Client FingerprintJS dengan fallback Server-Side Heuristic)
    const clientDeviceId =
      headersList.get("x-device-id") ||
      cookieStore.get("jm_device_id")?.value;

    let deviceId = clientDeviceId;
    if (!deviceId || deviceId === "UNKNOWN" || deviceId === "UNKNOWN_DEVICE") {
      // Fallback: Hash deterministik dari atribut request agar perangkat konsisten terlacak
      // meskipun user berada di mode Incognito atau memblokir script FingerprintJS
      const acceptLang = headersList.get("accept-language") || "";
      const secChUa = headersList.get("sec-ch-ua") || "";
      const secPlatform = headersList.get("sec-ch-ua-platform") || "";
      const rawSeed = `${rawIp}|${userAgent}|${acceptLang}|${secChUa}|${secPlatform}`;
      const serverHash = crypto.createHash("sha256").update(rawSeed).digest("hex").slice(0, 16);
      deviceId = `srv_${serverHash}`;
    }

    // 3. Geolocation Presisi (dari GPS browser via cookie/header)
    const latHeader = headersList.get("x-geo-lat") || cookieStore.get("jm_geo_lat")?.value;
    const lngHeader = headersList.get("x-geo-lng") || cookieStore.get("jm_geo_lng")?.value;
    const clientCity = headersList.get("x-geo-city") || cookieStore.get("jm_geo_city")?.value || null;
    const clientRegion = headersList.get("x-geo-region") || cookieStore.get("jm_geo_region")?.value || null;

    let latitude: number | null = null;
    let longitude: number | null = null;
    let locationType: SecurityContext["locationType"] = "IP_ESTIMATE";

    if (latHeader && lngHeader) {
      const parsedLat = parseFloat(latHeader);
      const parsedLng = parseFloat(lngHeader);
      if (!isNaN(parsedLat) && !isNaN(parsedLng)) {
        latitude = parsedLat;
        longitude = parsedLng;
        locationType = "GPS_PRECISE";
      }
    }

    // 4. Country & City dari Vercel / Cloudflare jika ada
    const country = headersList.get("x-vercel-ip-country") || headersList.get("cf-ipcountry") || "ID";
    const estimatedCity = clientCity || headersList.get("x-vercel-ip-city") || (locationType === "GPS_PRECISE" ? "GPS Location" : "Indonesia");
    const estimatedRegion = clientRegion || headersList.get("x-vercel-ip-country-region") || null;

    // 5. Cek VPN
    const isVpn = detectVpnOrProxy(rawIp, headersList);

    return {
      ip: rawIp,
      userAgent,
      deviceId,
      latitude,
      longitude,
      city: estimatedCity,
      region: estimatedRegion,
      country,
      isVpn,
      locationType
    };
  } catch {
    // Fallback jika dipanggil di luar konteks HTTP request
    return {
      ip: "127.0.0.1",
      userAgent: "System Internal",
      deviceId: "SYSTEM",
      latitude: null,
      longitude: null,
      city: null,
      region: null,
      country: null,
      isVpn: false,
      locationType: "UNKNOWN"
    };
  }
}

function calculateHaversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Jari-jari bumi dalam km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Mencatat log aktivitas & keamanan ke tabel public.audit_logs
 * Bersifat asynchronous non-blocking agar tidak memperlambat respon user.
 */
export async function recordAuditLog(params: RecordAuditParams): Promise<void> {
  try {
    // Jalankan secara asynchronous di background
    const ctx = params.context || (await extractSecurityContext());
    const payload = { ...(params.payloadChanges || {}) };

    // Impossible Travel Detection: Deteksi perpindahan lokasi fisik yang mustahil
    if (params.userId && ctx.latitude != null && ctx.longitude != null) {
      try {
        const { data: prevLog } = await supabaseAdmin
          .from("audit_logs")
          .select("latitude, longitude, created_at, city")
          .eq("user_id", params.userId)
          .not("latitude", "is", null)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (prevLog && prevLog.latitude != null && prevLog.longitude != null && prevLog.created_at) {
          const prevTime = new Date(prevLog.created_at).getTime();
          const nowTime = Date.now();
          const diffHours = (nowTime - prevTime) / (1000 * 60 * 60);

          // Evaluasi jika jeda waktu kurang dari 12 jam
          if (diffHours > 0 && diffHours < 12) {
            const distanceKm = calculateHaversineDistanceKm(
              prevLog.latitude,
              prevLog.longitude,
              ctx.latitude,
              ctx.longitude
            );

            const speedKmh = distanceKm / diffHours;

            // Jika jarak > 100 km dan kecepatan > 800 km/jam (mustahil dicapai manusia biasa)
            if (distanceKm > 100 && speedKmh > 800) {
              payload.impossible_travel = true;
              payload.impossible_travel_details = `Perpindahan mustahil: ${Math.round(distanceKm)} km dalam ${Math.round(diffHours * 60)} menit (${Math.round(speedKmh)} km/jam) dari ${prevLog.city || "lokasi sebelumnya"}`;
            }
          }
        }
      } catch {
        // Non-blocking fallback
      }
    }

    const logData = {
      tenant_id: params.tenantId || null,
      school_id: params.schoolId || null,
      user_id: params.userId || null,
      user_role: params.userRole || null,
      action: params.action,
      entity: params.entity,
      entity_id: params.entityId ? String(params.entityId) : null,
      payload_changes: payload,
      ip_address: ctx.ip || "127.0.0.1",
      user_agent: ctx.userAgent || "Web Client",
      device_id: ctx.deviceId || "UNKNOWN",
      latitude: ctx.latitude ?? null,
      longitude: ctx.longitude ?? null,
      city: ctx.city ?? null,
      region: ctx.region ?? null,
      country: ctx.country ?? null,
      is_vpn: !!ctx.isVpn,
      location_type: ctx.locationType || "IP_ESTIMATE"
    };

    const { error } = await supabaseAdmin.from("audit_logs").insert(logData);
    if (error) {
      console.warn("[AuditLog] Failed to insert audit log:", error.message);
    }
  } catch (err) {
    console.warn("[AuditLog] Error recording audit log:", err);
  }
}
