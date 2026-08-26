"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

export function PricingSection() {
  const t = useTranslations("landing");

  const plans = [
    {
      name: "Gratis",
      price: "Rp 0",
      description: "Sempurna untuk mulai mencoba",
      features: ["Hingga 3 proyek", "Dukungan dasar", "Akses komunitas"],
      cta: "Mulai Sekarang",
      popular: false
    },
    {
      name: "Pro",
      price: "Rp 99rb",
      description: "Terbaik untuk profesional",
      features: ["Proyek tak terbatas", "Dukungan prioritas", "Analitik lanjutan", "Domain kustom"],
      cta: "Tingkatkan ke Pro",
      popular: true
    },
    {
      name: "Perusahaan",
      price: "Rp 499rb",
      description: "Untuk tim skala besar",
      features: ["Semua di paket Pro", "Dukungan khusus 24/7", "SLA kustom", "Single Sign-On (SSO)"],
      cta: "Hubungi Penjualan",
      popular: false
    }
  ];

  return (
    <section id="pricing" className="py-24">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">{t("pricing.title")}</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            {t("pricing.subtitle")}
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, i) => (
            <div key={i} className={`relative bg-background rounded-3xl border p-8 flex flex-col ${plan.popular ? 'border-primary shadow-xl md:scale-105' : 'shadow-sm'}`}>
              {plan.popular && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-medium">
                  Paling Populer
                </div>
              )}
              <h3 className="text-2xl font-semibold mb-2">{plan.name}</h3>
              <p className="text-muted-foreground mb-6">{plan.description}</p>
              <div className="mb-6">
                <span className="text-5xl font-extrabold">{plan.price}</span>
                <span className="text-muted-foreground">/bln</span>
              </div>
              <ul className="space-y-4 mb-8 flex-1">
                {plan.features.map((feature, j) => (
                  <li key={j} className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-primary" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Button variant={plan.popular ? "default" : "outline"} className="w-full" size="lg">
                {plan.cta}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
