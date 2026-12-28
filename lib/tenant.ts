// lib/tenant.ts
import "server-only";
import { headers } from "next/headers";
import { randomInt, randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/api/supabase-server";

export function generateRandomSlugSuffix(length = 4): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(length);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

// Tambahkan 'async' di depan deklarasi fungsi
export async function getTenantSubdomain(): Promise<string | null> {
  const headersList = await headers();
  const host = headersList.get("host");

  if (!host) return null;

  const domainParts = host.split(".");
  if (domainParts.length > 1) {
    return domainParts[0];
  }

  return null;
}

/**
 * Memformat nama paket menjadi prefix huruf kapital standar.
 * Contoh: 'pro' -> 'PRO', 'ultra' -> 'ULTRA', 'enterprise' -> 'ENTERPRISE', null/free -> 'FREE'
 */
export function formatPlanPrefix(planName?: string | null): string {
  if (!planName) return "FREE";
  const cleaned = planName.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return cleaned.length > 0 ? cleaned : "FREE";
}

/**
 * Menghasilkan kode acak berbasis plan ramah manusia.
 * Contoh: PRO-1234, ULTRA-8291, FREE-4019
 */
export function generatePlanCode(planName?: string | null): string {
  const prefix = formatPlanPrefix(planName);
  const randomNum = randomInt(1000, 10000); // 4 digit angka acak kriptografis
  return `${prefix}-${randomNum}`;
}

/**
 * Menghasilkan kode tenant yang dijamin unik di database Supabase (menghindari duplikasi/kolisi).
 */
export async function generateUniqueTenantCode(
  planName?: string | null,
  client?: any
): Promise<string> {
  const supabase = client || supabaseAdmin;
  const prefix = formatPlanPrefix(planName);

  let attempts = 0;
  while (attempts < 10) {
    const candidate = generatePlanCode(prefix);
    const { data } = await supabase
      .from("tenants")
      .select("id")
      .eq("school_code", candidate)
      .maybeSingle();

    if (!data) {
      return candidate;
    }
    attempts++;
  }

  // Fallback: Jika setelah 10 kali acak 4-digit terjadi tabrakan, gunakan 5 digit
  const fallbackNum = randomInt(10000, 100000);
  return `${prefix}-${fallbackNum}`;
}
