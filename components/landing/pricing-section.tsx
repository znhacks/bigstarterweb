"use client";

import { useTranslations, useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { Check, MessageCircle } from "lucide-react";
import { FULL_UNLIMITED_WHATSAPP_URL } from "@/config/contact";

type Plan = {
  id: string;
  name: Record<string, string>;
  description: Record<string, string>;
  display_features: Record<string, string[]>;
  is_enterprise: boolean;
  is_recommended: boolean;
  sort_order: number;
};

type Props = {
  plans: Plan[];
  isAuthenticated?: boolean;
  dashboardUrl?: string;
};

const FREE_FALLBACK_FEATURES = [
  "Hingga 30 guru",
  "1 kode aktivasi sekolah",
  "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
  "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen"
];

const FULL_UNLIMITED_FEATURES = [
  "Akses penuh semua fitur Jurnal Mengajar tanpa batas",
  "Kapasitas guru & sekolah sesuai kebutuhan",
  "Kode aktivasi sekolah tanpa batas",
  "Pendampingan implementasi untuk sekolah",
  "Dukungan langsung melalui WhatsApp"
];

export function PricingSection({ plans, isAuthenticated, dashboardUrl }: Props) {
  const t = useTranslations("landing");
  const locale = useLocale() || "id";

  const freePlan = plans.find((plan) => plan.id === "free");
  const freeFeatures =
    freePlan?.display_features?.[locale] ??
    freePlan?.display_features?.["en"] ??
    FREE_FALLBACK_FEATURES;
  const ctaUrl = isAuthenticated ? dashboardUrl || "/create-tenant" : "/register";

  return (
    <section id="pricing" className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary mb-3">
            Paket Jurnal Mengajar
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-4">
            {t("pricing.title")}
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
            Mulai gratis dengan fitur terbatas, atau hubungi kami untuk akses full unlimited.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6 max-w-4xl mx-auto pt-6 pb-4 px-2">
          <div className="relative bg-card rounded-2xl border border-border p-7 flex flex-col w-full shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-2xl font-bold text-foreground">
                Gratis Terbatas
              </h3>
              <span className="bg-muted text-muted-foreground border border-border text-xs font-semibold px-2.5 py-1 rounded-full">
                Rp 0
              </span>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground mb-5">
              Paket gratis untuk sekolah kecil yang baru memulai digitalisasi jurnal mengajar.
            </p>
            <div className="mb-6">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground whitespace-nowrap">
                  Rp 0
                </span>
                <span className="text-muted-foreground whitespace-nowrap">/selamanya</span>
              </div>
            </div>
            <ul className="space-y-3.5 mb-8 flex-1 text-sm text-foreground/90">
              {freeFeatures.map((feature, index) => (
                <li key={index} className="flex items-start gap-3">
                  <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <a href={ctaUrl} className="w-full">
              <Button variant="outline" className="w-full shadow-none" size="lg">
                Mulai Gratis
              </Button>
            </a>
          </div>

          <div className="relative bg-card rounded-2xl border border-primary/60 p-7 flex flex-col w-full shadow-[0_18px_40px_-18px_rgba(29,78,216,0.20)] ring-1 ring-primary/15">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-2xl font-bold text-foreground">
                Full Unlimited
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground mb-5">
              Akses penuh tanpa batas untuk sekolah yang membutuhkan seluruh fitur Jurnal
              Mengajar.
            </p>
            <div className="mb-6">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground whitespace-nowrap">
                  Unlimited
                </span>
              </div>
            </div>
            <ul className="space-y-3.5 mb-8 flex-1 text-sm text-foreground/90">
              {FULL_UNLIMITED_FEATURES.map((feature, index) => (
                <li key={index} className="flex items-start gap-3">
                  <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <Button asChild className="w-full shadow-none gap-2" size="lg">
              <a
                href={FULL_UNLIMITED_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="h-4 w-4" />
                Hubungi Kami
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
