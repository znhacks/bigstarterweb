"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { isPurchaseEnabled } from "@/lib/purchase";

type Plan = {
  id: string;
  name: Record<string, string>;
  description: Record<string, string>;
  display_features: Record<string, string[]>;
  is_enterprise: boolean;
  is_recommended: boolean;
  sort_order: number;
};

type PlanPrice = {
  plan_id: string;
  interval: string;
  amount: string;
  currency: string;
};

type Props = {
  plans: Plan[];
  planPrices: PlanPrice[];
  isAuthenticated?: boolean;
  dashboardUrl?: string;
};

const ORIGINAL_MONTHLY_PRICES: Record<string, number> = {
  pro: 299_000,
  ultra: 799_000
};

function formatPrice(amount: string, currency: string) {
  const num = parseInt(amount, 10);
  if (currency === "IDR") {
    if (num === 0) return "Rp 0";
    if (num >= 1_000_000) {
      const juta = num / 1_000_000;
      const formatted = Number.isInteger(juta)
        ? String(juta)
        : juta.toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
      return `Rp ${formatted}jt`;
    }
    if (num >= 1_000) return `Rp ${Math.round(num / 1_000)}rb`;
    return `Rp ${num}`;
  }
  return `${currency} ${num}`;
}

export function PricingSection({ plans, planPrices, isAuthenticated, dashboardUrl }: Props) {
  const t = useTranslations("landing");
  const locale = useLocale() || "id";
  const [isYearly, setIsYearly] = useState(false);
  const interval = isYearly ? "yearly" : "monthly";

  const standardPlans = plans.filter((p) => !p.is_enterprise);

  const targetUrl = !isAuthenticated
    ? "/login"
    : dashboardUrl?.includes("/dashboard") && !dashboardUrl.includes("/superadmin")
      ? dashboardUrl.replace("/dashboard", "/billing")
      : (dashboardUrl || "/login");

  return (
    <section id="pricing" className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary mb-3">
            Paket Langganan
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-4">
            {t("pricing.title")}
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
            {t("pricing.subtitle")}
          </p>

          {!isPurchaseEnabled() && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary">
              <span className="inline-block h-2 w-2 rounded-full bg-primary" />
              Mode Demo: Transaksi & Pembelian Dinonaktifkan
            </div>
          )}

          {/* Pilih periode dengan klik teks */}
          <div className="flex items-center justify-center mt-8">
            <div className="inline-flex items-center gap-1 p-1.5 rounded-full bg-muted border border-border">
              <button
                type="button"
                className={`text-sm transition-all duration-200 cursor-pointer rounded-full px-6 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${!isYearly ? "bg-card text-foreground font-semibold shadow-xs" : "text-muted-foreground hover:text-foreground font-medium"
                  }`}
                onClick={() => setIsYearly(false)}
              >
                Bulanan
              </button>
              <button
                type="button"
                className={`text-sm transition-all duration-200 cursor-pointer rounded-full px-6 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isYearly ? "bg-card text-foreground font-semibold shadow-xs" : "text-muted-foreground hover:text-foreground font-medium"
                  }`}
                onClick={() => setIsYearly(true)}
              >
                Tahunan
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6 max-w-6xl mx-auto pt-6 pb-4 px-2">
          {standardPlans.map((plan) => {
            const price = planPrices.find(
              (p) => p.plan_id === plan.id && p.interval === interval
            );
            // Fallback ke monthly kalau yearly tidak ada
            const fallbackPrice = planPrices.find(
              (p) => p.plan_id === plan.id && p.interval === "monthly"
            );
            const activePrice = price ?? fallbackPrice;

            const planName = plan.name[locale] ?? plan.name["en"] ?? plan.id;
            const planDescription =
              plan.description?.[locale] ?? plan.description?.["en"] ?? "";
            const features: string[] =
              plan.display_features?.[locale] ??
              plan.display_features?.["en"] ??
              [];
            const priceLabel = activePrice
              ? formatPrice(activePrice.amount, activePrice.currency)
              : "Rp 0";
            const isPopular = plan.is_recommended;
            const periodLabel = isYearly ? "/thn" : "/bln";

            const originalMonthly = ORIGINAL_MONTHLY_PRICES[plan.id];
            const originalAmount = originalMonthly
              ? isYearly
                ? originalMonthly * 12
                : originalMonthly
              : null;
            const activeAmount = activePrice ? parseInt(activePrice.amount, 10) : 0;
            const hasDiscount =
              !!originalAmount &&
              !!activePrice &&
              activePrice.currency === "IDR" &&
              activeAmount > 0 &&
              originalAmount > activeAmount;
            const originalPriceLabel = hasDiscount && activePrice
              ? formatPrice(String(originalAmount), activePrice.currency)
              : null;

            return (
              <div
                key={plan.id}
                className={`relative bg-card rounded-2xl border p-7 flex flex-col w-full transition-all duration-200 ${isPopular
                  ? "border-primary/60 shadow-[0_18px_40px_-18px_rgba(29,78,216,0.20)] ring-1 ring-primary/15"
                  : "border-border shadow-xs hover:border-border/80 hover:shadow-sm"
                  }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-2xl font-bold text-foreground">{planName}</h3>
                  {isPopular && (
                    <span className="bg-primary/12 text-primary border border-primary/25 text-xs font-semibold px-2.5 py-1 rounded-full">
                      Populer
                    </span>
                  )}
                </div>
                {planDescription && (
                  <p className="text-sm leading-relaxed text-muted-foreground mb-5">
                    {planDescription}
                  </p>
                )}
                <div className="mb-6">
                  {hasDiscount && originalPriceLabel && (
                    <div className="mb-1.5">
                      <span className="text-sm font-medium text-muted-foreground line-through decoration-destructive/70 decoration-2">
                        {originalPriceLabel}
                      </span>
                    </div>
                  )}
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground transition-all duration-300 whitespace-nowrap">
                      {priceLabel}
                    </span>
                    <span className="text-muted-foreground whitespace-nowrap">{periodLabel}</span>
                  </div>
                </div>
                <ul className="space-y-3.5 mb-8 flex-1 text-sm text-foreground/90">
                  {features.map((feature, j) => (
                    <li key={j} className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <a href={targetUrl} className="w-full">
                  <Button
                    variant={isPopular ? "default" : "outline"}
                    className="w-full shadow-none"
                    size="lg"
                  >
                    Pilih Paket
                  </Button>
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
