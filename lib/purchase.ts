/**
 * Helper to check whether purchase and payment transactions are enabled.
 * Driven by NEXT_PUBLIC_ENABLE_PURCHASE environment variable.
 * If NEXT_PUBLIC_ENABLE_PURCHASE is explicitly set to "false", returns false.
 * Otherwise defaults to true (e.g. on localhost or standard production).
 */
export function isPurchaseEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_PURCHASE !== "false";
}
