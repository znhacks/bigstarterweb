"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { Check, Building2 } from "lucide-react";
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
  const locale = useLocale() || "id";
  const [category, setCategory] = useState<"standard" | "enterprise">("standard");
  const [isYearly, setIsYearly] = useState(false);
  const interval = isYearly ? "yearly" : "monthly";

  const standardPlans = plans.filter((p) => !p.is_enterprise);
  const enterprisePlans = plans.filter((p) => p.is_enterprise);

  // Hitung diskon yearly vs monthly (ambil dari plan pertama yang punya keduanya)
  const yearlyDiscount = (() => {
    const planWithBoth = standardPlans.find((p) => {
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

          {/* Segmented Tab: Paket vs Enterprise */}
          <div className="flex justify-center mt-8">
            <div className="inline-flex items-center p-1.5 rounded-full bg-muted border border-border">
              <button
                type="button"
                onClick={() => setCategory("standard")}
                className={`px-6 py-2 rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${category === "standard"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                Paket
              </button>
              <button
                type="button"
                onClick={() => setCategory("enterprise")}
                className={`px-6 py-2 rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${category === "enterprise"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                Enterprise
              </button>
            </div>
          </div>

          {/* Toggle Monthly / Yearly (hanya untuk Paket reguler) */}
          {category === "standard" && (
            <div className="flex items-center justify-center gap-3 mt-8">
              <button
                type="button"
                className={`text-sm font-medium transition-colors cursor-pointer rounded-sm px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${!isYearly ? "text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                  }`}
                onClick={() => setIsYearly(false)}
              >
                Bulanan
              </button>
              <button
                type="button"
                onClick={() => setIsYearly(!isYearly)}
                className={`relative w-12 h-6 rounded-full transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${isYearly ? "bg-primary" : "bg-muted"
                  }`}
                aria-label="Toggle billing period"
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${isYearly ? "translate-x-6" : "translate-x-0"
                    }`}
                />
              </button>
              <button
                type="button"
                className={`text-sm font-medium transition-colors cursor-pointer rounded-sm px-1 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isYearly ? "text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                  }`}
                onClick={() => setIsYearly(true)}
              >
                Tahunan
                {yearlyDiscount && (
                  <span className="bg-primary/10 text-primary text-xs font-semibold px-2 py-0.5 rounded-full">
                    Hemat {yearlyDiscount}%
                  </span>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Standard Plans List */}
        {category === "standard" && (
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
              const features: string[] =
                plan.display_features?.[locale] ??
                plan.display_features?.["en"] ??
                [];
              const priceLabel = activePrice
                ? formatPrice(activePrice.amount, activePrice.currency)
                : "Rp 0";
              const isPopular = plan.is_recommended;
              const periodLabel = isYearly ? "/thn" : "/bln";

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
                  <div className="mb-6 flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground transition-all duration-300 whitespace-nowrap">
                      {priceLabel}
                    </span>
                    <span className="text-muted-foreground whitespace-nowrap">{periodLabel}</span>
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
                      {isPopular ? "Pilih Paket" : "Pilih Paket"}
                    </Button>
                  </a>
                </div>
              );
            })}
          </div>
        )}

        {/* Enterprise Plans View */}
        {category === "enterprise" && (
          <div className="flex justify-center items-stretch gap-6 max-w-4xl mx-auto pt-6 pb-4 px-2">
            {enterprisePlans.length > 0 ? (
              enterprisePlans.map((plan) => {
                const planName = plan.name[locale] ?? plan.name["en"] ?? plan.id;
                const features: string[] =
                  plan.display_features?.[locale] ??
                  plan.display_features?.["en"] ??
                  [];
                const desc = plan.description?.[locale] ?? plan.description?.["en"] ?? "";

                return (
                  <div
                    key={plan.id}
                    className="relative bg-card rounded-2xl border border-primary/40 shadow-lg p-8 sm:p-10 flex flex-col w-full max-w-2xl mx-auto"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary text-xs font-semibold px-3 py-1 rounded-full mb-3">
                          <Building2 className="w-3.5 h-3.5" />
                          Instansi & Sekolah Besar
                        </span>
                        <h3 className="text-3xl font-bold">{planName}</h3>
                      </div>
                    </div>
                    {desc && <p className="text-muted-foreground mb-6">{desc}</p>}
                    <div className="mb-6 flex items-baseline gap-2">
                      <span className="text-3xl sm:text-4xl font-extrabold text-foreground">
                        Hubungi Kami
                      </span>
                      <span className="text-muted-foreground text-sm">/ kustomisasi sesuai kebutuhan</span>
                    </div>

                    <div className="border-t border-border pt-6 mb-8 flex-1">
                      <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
                        Fitur & Layanan Eksklusif
                      </h4>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {features.map((feature, j) => (
                          <li key={j} className="flex items-start gap-3">
                            <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                            <span className="text-sm">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <a
                      href={`https://wa.me/6282230090067?text=${encodeURIComponent(`Halo, saya tertarik dengan ${planName} Jurnal Mengajar.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full"
                    >
                      <Button
                        className="w-full"
                        size="lg"
                      >
                        Hubungi via WhatsApp
                      </Button>
                    </a>
                  </div>
                );
              })
            ) : (
              <div className="relative bg-background rounded-3xl border border-primary/40 shadow-xl p-8 sm:p-10 flex flex-col w-full max-w-2xl mx-auto text-center">
                <span className="inline-flex items-center justify-center gap-1.5 bg-primary/10 text-primary text-xs font-semibold px-3 py-1 rounded-full mb-3 mx-auto">
                  <Building2 className="w-3.5 h-3.5" />
                  Solusi Kustom
                </span>
                <h3 className="text-3xl font-bold mb-3">Paket Enterprise</h3>
                <p className="text-muted-foreground mb-6">
                  Dapatkan solusi khusus dengan integrasi mendalam, dedicated server, dan SLA prioritas untuk instansi Anda.
                </p>
                <a
                  href={`https://wa.me/6282230090067?text=${encodeURIComponent("Halo, saya tertarik dengan Paket Enterprise Jurnal Mengajar.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full"
                >
                  <Button className="w-full" size="lg">
                    Hubungi via WhatsApp
                  </Button>
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
