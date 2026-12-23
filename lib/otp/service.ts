// lib/otp/service.ts
//
// Mesin OTP: issue & verify kode. Server-only (memakai service-role krn otp_codes
// RLS deny client). Code disimpan sbg hash; rate-limit via query otp_codes.

import "server-only";
import crypto from "crypto";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { otpCodeRepository } from "@/supabase/repositories/otp-codes";
import {
  OTP_CONFIG,
  isOtpChannelEnabled,
  isOtpPurpose,
  normalizeOtpTarget,
  type OtpChannel,
  type OtpPurpose
} from "@/config/otp";
import { getOtpProvider } from "./provider";

const hashCode = (code: string, salt: string) =>
  crypto.createHash("sha256").update(`${code}:${salt}`).digest("hex");

const safeEqualHex = (a: string, b: string): boolean => {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const genCode = (len: number) =>
  String(crypto.randomInt(0, Math.pow(10, len))).padStart(len, "0");

const genSalt = () => crypto.randomBytes(16).toString("hex");

const GENERIC_VERIFY_ERROR = "Kode OTP tidak valid atau sudah kedaluwarsa.";

export interface IssueResult {
  ok: boolean;
  expiresAt?: string;
  error?: string;
  resendAfterSec?: number;
}

/**
 * Issue & kirim OTP. Rate-limit: cooldown antar kirim + cap per jam per target+channel.
 */
export async function issueOtp(
  target: string,
  channel: string,
  purpose: OtpPurpose,
  ip?: string | null
): Promise<IssueResult> {
  if (!isOtpChannelEnabled(channel)) {
    return { ok: false, error: "Channel OTP tidak diaktifkan." };
  }
  const ch = channel as OtpChannel;

  if (!isOtpPurpose(purpose)) {
    return { ok: false, error: "Tujuan OTP tidak valid." };
  }

  const targetKey = normalizeOtpTarget(ch, target);
  if (!targetKey) {
    return { ok: false, error: "Target OTP tidak valid." };
  }

  const now = Date.now();
  const since = (ms: number) => new Date(now - ms).toISOString();

  const otpCodeRepo = await otpCodeRepository(supabaseAdmin);

  // Rate-limit: jumlah kirim dalam 1 jam terakhir
  const { count: hourlyCount } = await otpCodeRepo
    .query()
    .select("id", { count: "exact", head: true })
    .eq("target", targetKey)
    .eq("channel", ch)
    .gte("created_at", since(60 * 60 * 1000));

  if ((hourlyCount ?? 0) >= OTP_CONFIG.hourlySendCap) {
    return { ok: false, error: "Terlalu banyak permintaan. Coba lagi nanti." };
  }

  // Cooldown: kirim terakhir
  const { data: last } = await otpCodeRepo
    .query()
    .select("created_at")
    .eq("target", targetKey)
    .eq("channel", ch)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (last?.created_at) {
    const elapsedSec = (now - new Date(last.created_at).getTime()) / 1000;
    if (elapsedSec < OTP_CONFIG.resendCooldownSec) {
      return {
        ok: false,
        error: "Tunggu sebentar sebelum meminta kode baru.",
        resendAfterSec: Math.ceil(OTP_CONFIG.resendCooldownSec - elapsedSec)
      };
    }
  }

  const code = genCode(OTP_CONFIG.codeLength);
  const salt = genSalt();
  const expiresAt = new Date(now + OTP_CONFIG.expiryMinutes * 60 * 1000).toISOString();

  // Simpan kode (hashed)
  const { error: insErr } = await otpCodeRepo.query().insert({
    target: targetKey,
    channel: ch,
    purpose,
    code_hash: hashCode(code, salt),
    code_salt: salt,
    expires_at: expiresAt,
    ip: ip ?? null
  });
  if (insErr) {
    console.error("OTP insert failed:", insErr.message);
    return { ok: false, error: "Gagal menerbitkan kode." };
  }

  // Kirim via provider
  try {
    await getOtpProvider(ch).send({ target: targetKey, code, purpose });
  } catch (e: any) {
    console.error("OTP send failed:", e?.message);
    return { ok: false, error: "Gagal mengirim kode." };
  }

  return { ok: true, expiresAt };
}

export interface VerifyResult {
  ok: boolean;
  valid: boolean;
  error?: string;
}

/**
 * Verifikasi kode. Increment attempts bila salah; kunci bila melebihi maxAttempts.
 */
export async function verifyOtp(
  target: string,
  channel: string,
  purpose: OtpPurpose,
  code: string
): Promise<VerifyResult> {
  if (!isOtpChannelEnabled(channel)) {
    return { ok: true, valid: false, error: GENERIC_VERIFY_ERROR };
  }
  const ch = channel as OtpChannel;

  if (!isOtpPurpose(purpose)) {
    return { ok: true, valid: false, error: GENERIC_VERIFY_ERROR };
  }

  const targetKey = normalizeOtpTarget(ch, target);
  if (!targetKey) {
    return { ok: true, valid: false, error: GENERIC_VERIFY_ERROR };
  }

  if (typeof code !== "string" || !new RegExp(`^\\d{${OTP_CONFIG.codeLength}}$`).test(code.trim())) {
    return { ok: true, valid: false, error: GENERIC_VERIFY_ERROR };
  }

  const otpCodeRepo = await otpCodeRepository(supabaseAdmin);

  // Ambil kode aktif (unconsumed) terbaru
  const { data: row } = await otpCodeRepo
    .query()
    .select("id, code_hash, code_salt, attempts, expires_at, verified_at")
    .eq("target", targetKey)
    .eq("channel", ch)
    .eq("purpose", purpose)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!row) {
    return { ok: true, valid: false, error: GENERIC_VERIFY_ERROR };
  }
  if (row.verified_at) {
    return { ok: true, valid: false, error: GENERIC_VERIFY_ERROR };
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    return { ok: true, valid: false, error: GENERIC_VERIFY_ERROR };
  }
  if ((row.attempts ?? 0) >= OTP_CONFIG.maxAttempts) {
    return { ok: true, valid: false, error: GENERIC_VERIFY_ERROR };
  }

  const matches = safeEqualHex(hashCode(code.trim(), row.code_salt), row.code_hash);

  if (!matches) {
    await otpCodeRepo
      .query()
      .update({ attempts: (row.attempts ?? 0) + 1 })
      .eq("id", row.id)
      .eq("attempts", row.attempts ?? 0)
      .lt("attempts", OTP_CONFIG.maxAttempts);
    return { ok: true, valid: false, error: GENERIC_VERIFY_ERROR };
  }

  // Sukses: tandai verified & consumed secara atomik (hanya bila belum dipakai).
  const nowIso = new Date().toISOString();
  const { data: consumed, error: upErr } = await otpCodeRepo
    .query()
    .update({ verified_at: nowIso, consumed_at: nowIso })
    .eq("id", row.id)
    .is("consumed_at", null)
    .is("verified_at", null)
    .select("id")
    .maybeSingle();

  if (upErr || !consumed) {
    return { ok: true, valid: false, error: GENERIC_VERIFY_ERROR };
  }

  return { ok: true, valid: true };
}

/** Tandai semua kode aktif utk target+channel+purpose sbg consumed (invalidasi). */
export async function consumeActiveOtp(
  target: string,
  channel: string,
  purpose: OtpPurpose
) {
  if (!isOtpChannelEnabled(channel) || !isOtpPurpose(purpose)) return;
  const targetKey = normalizeOtpTarget(channel, target);
  if (!targetKey) return;
  const otpCodeRepo = await otpCodeRepository(supabaseAdmin);
  await otpCodeRepo
    .query()
    .update({ consumed_at: new Date().toISOString() })
    .eq("target", targetKey)
    .eq("channel", channel)
    .eq("purpose", purpose)
    .is("consumed_at", null);
}
