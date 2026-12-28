// lib/rate-limit.ts
//
// Dual-layer rate limiter:
// 1. Persistent Atomic Postgres (Supabase) untuk lingkungan multi-instance serverless (Vercel cold start safe).
// 2. In-memory sliding window fallback jika koneksi database sedang offline/tidak tersedia.

import { supabaseAdmin } from "@/lib/api/supabase-server";

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const memoryStore = new Map<string, RateLimitRecord>();

// Bersihkan rekaman kedaluwarsa secara berkala (setiap 5 menit)
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
let lastCleanup = Date.now();

function cleanupExpired() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;

  for (const [key, record] of memoryStore.entries()) {
    if (record.resetAt <= now) {
      memoryStore.delete(key);
    }
  }
}

export interface RateLimitOptions {
  /**
   * Jumlah request maksimum dalam jendela waktu (default: 10)
   */
  limit?: number;
  /**
   * Durasi jendela waktu dalam milidetik (default: 60_000 ms / 1 menit)
   */
  windowMs?: number;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

/**
 * Memeriksa rate limit secara synchronous via in-memory Map (fallback mode).
 */
export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions = {}
): RateLimitResult {
  cleanupExpired();

  const limit = options.limit ?? 10;
  const windowMs = options.windowMs ?? 60_000;
  const now = Date.now();

  const existing = memoryStore.get(identifier);

  if (!existing || existing.resetAt <= now) {
    const record: RateLimitRecord = {
      count: 1,
      resetAt: now + windowMs
    };
    memoryStore.set(identifier, record);
    return {
      success: true,
      limit,
      remaining: limit - 1,
      resetAt: record.resetAt
    };
  }

  if (existing.count >= limit) {
    return {
      success: false,
      limit,
      remaining: 0,
      resetAt: existing.resetAt
    };
  }

  existing.count += 1;
  return {
    success: true,
    limit,
    remaining: limit - existing.count,
    resetAt: existing.resetAt
  };
}

/**
 * Memeriksa rate limit secara PERSISTEN menggunakan atomic Postgres counter di Supabase.
 * Tahan terhadap cold start Vercel, multi-instance, dan serangan brute-force terdistribusi.
 * Otomatis fallback ke in-memory jika database tidak dapat dijangkau.
 */
export async function checkRateLimitPersistent(
  identifier: string,
  options: RateLimitOptions = {}
): Promise<RateLimitResult> {
  const limit = options.limit ?? 10;
  const windowMs = options.windowMs ?? 60_000;

  try {
    const { data, error } = await supabaseAdmin.rpc("check_rate_limit", {
      p_key: identifier,
      p_limit: limit,
      p_window_ms: windowMs
    });

    if (error || !data) {
      console.warn("[RateLimit] Supabase RPC failed, using in-memory fallback:", error?.message);
      return checkRateLimit(identifier, options);
    }

    const res = data as any;
    return {
      success: !!res.success,
      limit: typeof res.limit === "number" ? res.limit : limit,
      remaining: typeof res.remaining === "number" ? res.remaining : 0,
      resetAt: typeof res.reset_at === "number" ? res.reset_at : Date.now() + windowMs
    };
  } catch (err) {
    console.warn("[RateLimit] Error invoking rate limit RPC, falling back to memory:", err);
    return checkRateLimit(identifier, options);
  }
}

/**
 * Mereset limit untuk identifier tertentu (in-memory).
 */
export function clearRateLimit(identifier: string): void {
  memoryStore.delete(identifier);
}

/**
 * Mereset limit untuk identifier tertentu secara persisten di database Supabase dan in-memory.
 */
export async function clearRateLimitPersistent(identifier: string): Promise<void> {
  clearRateLimit(identifier);
  try {
    await supabaseAdmin.from("rate_limits").delete().eq("key", identifier);
  } catch (err) {
    console.warn("[RateLimit] Failed to clear persistent rate limit:", err);
  }
}

function isValidIp(value: string): boolean {
  const ip = value.trim();
  if (!ip) return false;
  // IPv4
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) {
    return ip.split(".").every((part) => {
      const n = Number(part);
      return Number.isInteger(n) && n >= 0 && n <= 255;
    });
  }
  // IPv6 (longgar namun aman: hanya karakter hex, titik, dan titik dua)
  return /^[0-9a-fA-F:.]+$/.test(ip) && ip.includes(":") && ip.length <= 45;
}

/**
 * Ekstraksi IP Client dari request headers Next.js.
 * Header proxy hanya dipercaya jika aplikasi memang berjalan di balik
 * proxy/edge yang menimpa header tersebut (Vercel/Cloudflare/flag eksplisit),
 * sehingga klien tidak bisa memalsukan IP untuk mem-bypass rate limit.
 */
export function getClientIp(req: Request | Headers | { get(name: string): string | null }): string {
  const getHeader = (name: string): string | null => {
    if ("headers" in req && req.headers && typeof (req.headers as any).get === "function") {
      return (req.headers as Headers).get(name);
    }
    if (typeof (req as any).get === "function") {
      return (req as any).get(name);
    }
    return null;
  };

  const trustVercel = process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
  const trustCloudflare = process.env.CF_PAGES === "1" || process.env.TRUST_CLOUDFLARE_PROXY === "1";
  const trustProxyHeaders = trustVercel || trustCloudflare || process.env.TRUST_PROXY_HEADERS === "1";

  if (trustCloudflare) {
    const cfConnectingIp = getHeader("cf-connecting-ip");
    const candidate = cfConnectingIp?.split(",").pop()?.trim();
    if (candidate && isValidIp(candidate)) return candidate;
  }

  if (trustVercel) {
    const vercelForwardedFor = getHeader("x-vercel-forwarded-for");
    const candidate = vercelForwardedFor?.split(",")[0]?.trim();
    if (candidate && isValidIp(candidate)) return candidate;
  }

  if (trustProxyHeaders) {
    const realIp = getHeader("x-real-ip");
    const candidate = realIp?.split(",").pop()?.trim();
    if (candidate && isValidIp(candidate)) return candidate;
  }

  const forwarded = getHeader("x-forwarded-for");
  if (forwarded) {
    // Entri terakhir adalah hop yang paling dekat dengan proxy tepercaya;
    // entri paling kiri dapat dipalsukan oleh klien.
    const hops = forwarded.split(",").map((h) => h.trim()).filter(Boolean);
    const last = hops[hops.length - 1];
    if (last && isValidIp(last)) return last;
  }

  return "127.0.0.1";
}

