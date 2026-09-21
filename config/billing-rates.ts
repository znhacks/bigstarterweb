export const APP_BASE_CURRENCY = "IDR";

export const TAX_RATES: Record<string, number> = {
  ID: 0.11,
  GB: 0.2,
  DE: 0.19,
  FR: 0.2,
  IT: 0.22,
  ES: 0.21,
  NL: 0.21,
  JP: 0.1,
  SG: 0.09,
  AE: 0.05,
  SA: 0.15,
  AU: 0.1,
  NZ: 0.15,
  US: 0,
  CA: 0.05
};

export function getTaxRate(countryCode?: string | null): number {
  if (!countryCode) return 0;
  return TAX_RATES[countryCode.toUpperCase()] ?? 0;
}

export const GATEWAY_FEES: Record<string, { pct: number; fixed: Record<string, number> }> = {
  stripe: { pct: 0.029, fixed: { USD: 0.3, IDR: 5000 } },
  paypal: { pct: 0.034, fixed: { USD: 0.3, IDR: 5000 } },
  braintree: { pct: 0.034, fixed: { USD: 0.3, IDR: 5000 } },
  paddle: { pct: 0.05, fixed: { USD: 0.5, IDR: 7500 } },
  lemonsqueezy: { pct: 0.05, fixed: { USD: 0.5, IDR: 7500 } },
  midtrans: { pct: 0, fixed: { IDR: 4000 } },
  xendit: { pct: 0, fixed: { IDR: 4000 } },
  mayar: { pct: 0, fixed: { IDR: 4000 } }
};

export function calculateGatewayFee(
  amount: number,
  provider: string,
  currency: string = "IDR"
): number {
  const fee = GATEWAY_FEES[provider.toLowerCase().trim()];
  if (!fee) return 0;
  const fixed = fee.fixed[currency] ?? fee.fixed["IDR"] ?? 0;
  return amount * fee.pct + fixed;
}

export interface BillingBreakdown {
  baseAmount: number;
  taxRate: number;
  taxAmount: number;
  feeAmount: number;
  totalBuyerPays: number;
  netAmount: number;
  platformProfit: number;
  tenantRevenue: number;
}

export const PLATFORM_PROFIT_SHARE_PCT = 0.20;

export function calculateProfitShare(
  netAmount: number,
  profitPct: number = PLATFORM_PROFIT_SHARE_PCT
) {
  const platformProfit = Math.round(netAmount * profitPct * 100) / 100;
  const tenantRevenue = Math.max(0, Math.round((netAmount - platformProfit) * 100) / 100);
  return { platformProfit, tenantRevenue };
}

export function calculateCheckoutBreakdown(
  baseAmount: number,
  provider?: string | null,
  currency: string = "IDR",
  countryCode: string = "ID",
  profitPct: number = PLATFORM_PROFIT_SHARE_PCT
): BillingBreakdown {
  const safeBase = Math.max(0, baseAmount);
  const taxRate = getTaxRate(countryCode);
  const taxAmount = Math.round(safeBase * taxRate);

  const prov = (provider || "midtrans").toLowerCase().trim();
  const feeRule = GATEWAY_FEES[prov] || { pct: 0, fixed: { IDR: 4000 } };
  const fixedFee = feeRule.fixed[currency] ?? feeRule.fixed["IDR"] ?? 0;
  const pctFee = feeRule.pct || 0;

  let totalBuyerPays: number;
  if (pctFee > 0 && pctFee < 1) {
    totalBuyerPays = Math.ceil((safeBase + taxAmount + fixedFee) / (1 - pctFee));
  } else {
    totalBuyerPays = safeBase + taxAmount + fixedFee;
  }

  const feeAmount = Math.max(0, totalBuyerPays - safeBase - taxAmount);
  const netAmount = safeBase;

  const { platformProfit, tenantRevenue } = calculateProfitShare(netAmount, profitPct);

  return {
    baseAmount: safeBase,
    taxRate,
    taxAmount,
    feeAmount,
    totalBuyerPays,
    netAmount,
    platformProfit,
    tenantRevenue
  };
}
