/**
 * Formats Supabase / network authentication errors into clear, human-readable Indonesian messages.
 * Handles empty JSON objects ("{}"), HTTP 502/503/504 gateway errors, and network failures.
 */
export function formatAuthErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;

  const anyErr = err as {
    message?: unknown;
    error_description?: unknown;
    status?: unknown;
    name?: unknown;
  };

  const status = typeof anyErr?.status === "number" ? anyErr.status : undefined;
  const errName = typeof anyErr?.name === "string" ? anyErr.name : "";

  let rawMsg = "";
  if (typeof err === "string") {
    rawMsg = err;
  } else if (typeof anyErr?.message === "string") {
    rawMsg = anyErr.message;
  } else if (typeof anyErr?.error_description === "string") {
    rawMsg = anyErr.error_description;
  }

  const trimmed = rawMsg.trim();

  if (status !== undefined && status >= 500) {
    return "Server sedang down atau dalam pemeliharaan. Silakan coba beberapa saat lagi.";
  }

  if (
    !trimmed ||
    trimmed === "{}" ||
    trimmed === "[]" ||
    trimmed === "null" ||
    trimmed === "undefined"
  ) {
    if (
      errName === "AuthRetryableFetchError" ||
      errName === "AuthUnknownError" ||
      errName === "FetchError"
    ) {
      return "Server sedang down atau tidak dapat dijangkau. Silakan coba beberapa saat lagi.";
    }
    return fallback;
  }

  const lower = trimmed.toLowerCase();

  if (
    /502|503|504|bad gateway|service unavailable|gateway timeout|econnrefused|econnreset|etimedout|fetch failed|failed to fetch|networkerror|network request failed|unexpected token|error code:\s*5\d\d/i.test(
      lower
    )
  ) {
    return "Server sedang down atau tidak dapat dijangkau. Silakan coba beberapa saat lagi.";
  }

  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah.";
  }

  if (lower.includes("email not confirmed")) {
    return "Email belum diverifikasi. Silakan cek kotak masuk email Anda.";
  }

  if (lower.includes("too many requests") || lower.includes("rate limit")) {
    return "Terlalu banyak percobaan. Silakan tunggu beberapa saat sebelum mencoba lagi.";
  }

  return trimmed;
}
