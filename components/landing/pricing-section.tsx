"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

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

function formatPrice(amount: string, currency: string) {
  const num = parseInt(amount, 10);
  if (currency === "IDR") {
    if (num === 0) return "Rp 0";
    if (num >= 1_000_000) return `Rp ${(num / 1_000_000).toFixed(0)}jt`;
    if (num >= 1_000) return `Rp ${(num / 1_000).toFixed(0)}rb`;
    return `Rp ${num}`;
  }
  return `${currency} ${num}`;
}

export function PricingSection({ plans, planPrices, isAuthenticated, dashboardUrl }: Props) {
  const t = useTranslations("landing");
  const locale = "id";
  const [isYearly, setIsYearly] = useState(false);
  const interval = isYearly ? "yearly" : "monthly";

  // Hitung diskon yearly vs monthly (ambil dari plan pertama yang punya keduanya)
  const yearlyDiscount = (() => {
    const planWithBoth = plans.find((p) => {
      const monthly = planPrices.find((pp) => pp.plan_id === p.id && pp.interval === "monthly");
      const yearly = planPrices.find((pp) => pp.plan_id === p.id && pp.interval === "yearly");
      return monthly && yearly;
    });
    if (!planWithBoth) return null;
    const monthly = planPrices.find((pp) => pp.plan_id === planWithBoth.id && pp.interval === "monthly");
    const yearly = planPrices.find((pp) => pp.plan_id === planWithBoth.id && pp.interval === "yearly");
    if (!monthly || !yearly) return null;
    const monthlyAnnual = parseInt(monthly.amount) * 12;
    const yearlyAmount = parseInt(yearly.amount);
    const discount = Math.round(((monthlyAnnual - yearlyAmount) / monthlyAnnual) * 100);
    return discount > 0 ? discount : null;
  })();

  const targetUrl = !isAuthenticated
    ? "/login"
    : dashboardUrl?.includes("/dashboard") && !dashboardUrl.includes("/superadmin")
      ? dashboardUrl.replace("/dashboard", "/billing")
      : (dashboardUrl || "/login");

  return (
    <section id="pricing" className="py-24">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">{t("pricing.title")}</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            {t("pricing.subtitle")}
          </p>

          {/* Toggle Monthly / Yearly */}
          <div className="flex items-center justify-center gap-3 mt-8">
            <span
              className={`text-sm font-medium cursor-pointer transition-colors ${!isYearly ? "text-foreground" : "text-muted-foreground"
                }`}
              onClick={() => setIsYearly(false)}
            >
              Bulanan
            </span>
            <button
              onClick={() => setIsYearly(!isYearly)}
              className={`relative w-12 h-6 rounded-full transition-colors duration-300 focus:outline-none ${isYearly ? "bg-primary" : "bg-muted"
                }`}
              aria-label="Toggle billing period"
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${isYearly ? "translate-x-6" : "translate-x-0"
                  }`}
              />
            </button>
            <span
              className={`text-sm font-medium cursor-pointer transition-colors flex items-center gap-2 ${isYearly ? "text-foreground" : "text-muted-foreground"
                }`}
              onClick={() => setIsYearly(true)}
            >
              Tahunan
              {yearlyDiscount && (
                <span className="bg-primary/10 text-primary text-xs font-semibold px-2 py-0.5 rounded-full">
                  Hemat {yearlyDiscount}%
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan) => {
            const price = planPrices.find(
              (p) => p.plan_id === plan.id && p.interval === interval
            );
            // Fallback ke monthly kalau yearly tidak ada
            const fallbackPrice = planPrices.find(
              (p) => p.plan_id === plan.id && p.interval === "monthly"
            );
            const activePrice = price ?? fallbackPrice;

            const planName = plan.name[locale] ?? plan.name["en"] ?? plan.id;
            const planDesc =
              plan.description[locale] ?? plan.description["en"] ?? "";
            const features: string[] =
              plan.display_features?.[locale] ??
              plan.display_features?.["en"] ??
              [];
            const priceLabel = plan.is_enterprise
              ? "Hubungi Kami"
              : activePrice
                ? formatPrice(activePrice.amount, activePrice.currency)
                : "Rp 0";
            const isPopular = plan.is_recommended;
            const periodLabel = isYearly ? "/thn" : "/bln";

            return (
              <div
                key={plan.id}
                className={`relative bg-background rounded-3xl border p-8 flex flex-col transition-transform duration-200 ${isPopular
                  ? "border-primary shadow-xl md:scale-105"
                  : "shadow-sm"
                  }`}
              >
                {isPopular && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-medium">
                    Disarankan
                  </div>
                )}
                <h3 className="text-2xl font-semibold mb-2">{planName}</h3>
                {planDesc ? (
                  <p className="text-muted-foreground mb-6">{planDesc}</p>
                ) : null}
                <div className="mb-6">
                  {plan.is_enterprise ? (
                    <span className="text-3xl font-extrabold">{priceLabel}</span>
                  ) : (
                    <>
                      <span className="text-5xl font-extrabold transition-all duration-300">
                        {priceLabel}
                      </span>
                      <span className="text-muted-foreground">{periodLabel}</span>
                    </>
                  )}
                </div>
                <ul className="space-y-4 mb-8 flex-1">
                  {features.map((feature, j) => (
                    <li key={j} className="flex items-center gap-3">
                      <Check className="w-5 h-5 text-primary" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                
                {plan.is_enterprise ? (
                  <a href="mailto:contact@jurnalmengajarku.com" className="w-full">
                    <Button
                      variant="outline"
                      className="w-full"
                      size="lg"
                    >
                      Hubungi Penjualan
                    </Button>
                  </a>
                ) : (
                  <a href={targetUrl} className="w-full">
                    <Button
                      variant={isPopular ? "default" : "outline"}
                      className="w-full"
                      size="lg"
                    >
                      {isPopular ? "Mulai Sekarang" : "Mulai Gratis"}
                    </Button>
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
