"use server";

import { CURRENCY } from "@/config/i18n-culture";
import { getCurrencyProvider } from "@/services/currency/registry";
import { CurrencyRates } from "@/services/currency/types";

interface CacheEntry {
  data: CurrencyRates;
  timestamp: number;
}

const currencyCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 32;
const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

async function fetchRatesWithCache(base: string): Promise<CurrencyRates> {
  const now = Date.now();
  const cached = currencyCache.get(base);

  if (cached && now - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  const provider = getCurrencyProvider();
  try {
    const freshRates = await provider.getLatestRates(base);
    if (currencyCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = currencyCache.keys().next().value;
      if (oldestKey) currencyCache.delete(oldestKey);
    }
    currencyCache.set(base, {
      data: freshRates,
      timestamp: now
    });
    return freshRates;
  } catch (error) {
    if ((CURRENCY.activeProvider as string) !== "mock") {
      console.warn("Mengaktifkan mock provider karena kendala jaringan...");
      const { MockCurrencyService } = await import("@/services/currency/mock-service");
      const mock = new MockCurrencyService();
      const mockRates = await mock.getLatestRates(base);
      return mockRates;
    }
    throw error;
  }
}

export async function convertCurrency(
  amount: number,
  targetCurrency: string,
  sourceCurrency?: string
): Promise<{ amount: number; rate: number }> {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    throw new Error("Nominal tidak valid.");
  }

  const normalizedTarget = String(targetCurrency || "").trim().toUpperCase();
  const normalizedSource = String(sourceCurrency || CURRENCY.base).trim().toUpperCase();

  if (
    !CURRENCY_CODE_PATTERN.test(normalizedTarget) ||
    !CURRENCY_CODE_PATTERN.test(normalizedSource)
  ) {
    throw new Error("Kode mata uang tidak valid.");
  }

  if (normalizedSource === normalizedTarget) {
    return { amount, rate: 1 };
  }

  const rateData = await fetchRatesWithCache(normalizedSource);
  const rate = rateData.rates[normalizedTarget];

  if (!rate) {
    console.warn(`Kurs tidak ditemukan untuk target: ${normalizedTarget}. Menggunakan nilai 1.`);
    return { amount, rate: 1 };
  }

  return {
    amount: amount * rate,
    rate
  };
}
