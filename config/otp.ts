export type OtpChannel = "email" | "wa" | "sms";
export type OtpPurpose = "login" | "verify_email" | "verify_phone" | "password_reset";

export const OTP_PURPOSES: readonly OtpPurpose[] = [
  "login",
  "verify_email",
  "verify_phone",
  "password_reset"
];

export const OTP_CHANNELS: readonly OtpChannel[] = ["email", "wa", "sms"];

export const OTP_CONFIG = {
  codeLength: 6,

  expiryMinutes: 10,

  resendCooldownSec: 60,

  maxAttempts: 5,

  hourlySendCap: 5,

  channels: {
    email: true,
    wa: false,
    sms: false
  } as Record<OtpChannel, boolean>
} as const;

export function isOtpChannel(channel: unknown): channel is OtpChannel {
  return channel === "email" || channel === "wa" || channel === "sms";
}

export function isOtpChannelEnabled(channel: unknown): channel is OtpChannel {
  return isOtpChannel(channel) && OTP_CONFIG.channels[channel];
}

export function isOtpPurpose(purpose: unknown): purpose is OtpPurpose {
  return (
    purpose === "login" ||
    purpose === "verify_email" ||
    purpose === "verify_phone" ||
    purpose === "password_reset"
  );
}

export function normalizeOtpTarget(channel: OtpChannel, target: unknown): string | null {
  if (typeof target !== "string") return null;
  const normalized = target.trim().toLowerCase();
  if (!normalized || normalized.length > 254) return null;

  if (channel === "email") {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) ? normalized : null;
  }

  return /^\+?[0-9]{8,15}$/.test(normalized) ? normalized : null;
}
