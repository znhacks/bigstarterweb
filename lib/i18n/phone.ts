import { getLocaleMeta } from "@/config/i18n-culture";

/**
 * Membersihkan nomor telepon agar hanya tersisa angka dan karakter '+' di awal.
 */
export function cleanPhoneNumber(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

/**
 * Mengambil default ISO country berdasarkan locale untuk phone input.
 */
export function getDefaultPhoneCountry(locale: string): string {
  const meta = getLocaleMeta(locale);
  return meta.phoneCountry;
}

/**
 * Menormalkan nomor telepon Indonesia ke format E.164 (+62...).
 * Nomor yang sudah diawali "+" dibiarkan sebagai format internasional.
 * Mengembalikan null bila format tidak valid.
 */
export function normalizePhoneNumber(phone: string): string | null {
  const cleaned = cleanPhoneNumber((phone || "").trim());
  if (!cleaned) return null;

  let normalized = cleaned;
  if (!normalized.startsWith("+")) {
    if (normalized.startsWith("0")) {
      normalized = `+62${normalized.slice(1)}`;
    } else if (normalized.startsWith("62")) {
      normalized = `+${normalized}`;
    } else if (normalized.startsWith("8")) {
      normalized = `+62${normalized}`;
    } else {
      normalized = `+${normalized}`;
    }
  }

  return /^\+[1-9]\d{7,14}$/.test(normalized) ? normalized : null;
}
