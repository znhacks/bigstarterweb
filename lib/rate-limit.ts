// lib/rate-limit.ts
//
// In-memory sliding window rate limiter.
// Efisien, tanpa dependensi eksternal (tidak butuh Redis), dan aman dari kebocoran memori (auto cleanup).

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
 * Memeriksa apakah suatu identifier (misalnya IP address atau user ID) telah melebihi batas request.
 *
 * @param identifier Kunci unik (contoh: `ip:127.0.0.1:login` atau `user:123:otp`)
 * @param options Opsi limit dan durasi jendela
 * @returns RateLimitResult { success, limit, remaining, resetAt }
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
    // Window baru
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

  // Window aktif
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
 * Mereset limit untuk identifier tertentu (misal saat login berhasil).
 */
export function clearRateLimit(identifier: string): void {
  memoryStore.delete(identifier);
}

/**
 * Ekstraksi IP Client dari request headers Next.js (aman di balik proxy / Vercel / Cloudflare).
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  return "127.0.0.1";
}
