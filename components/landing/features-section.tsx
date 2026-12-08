"use client";

import { useTranslations } from "next-intl";
import { Smartphone, FileSpreadsheet, Building2 } from "lucide-react";

export function FeaturesSection() {
  const t = useTranslations("landing");

  return (
    <section id="features" className="py-20 md:py-28 bg-background border-b border-border/80">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Editorial Left Column */}
          <div className="lg:col-span-4 lg:sticky lg:top-28">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-3">
              Dashboard Manajemen
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-4 leading-tight">
              {t("features.title")}
            </h2>
            <p className="text-muted-foreground text-base leading-relaxed">
              {t("features.subtitle")}
            </p>
          </div>

          {/* Asymmetric Right Grid (1 Wide Flagship + 2 Supporting Cards) */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Flagship Feature: Sinkronisasi Real-time */}
            <div className="sm:col-span-2 bg-card p-7 sm:p-9 rounded-2xl border border-border shadow-xs hover:border-primary/40 transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-start gap-5">
                <div className="shrink-0 bg-primary/10 w-12 h-12 rounded-xl flex items-center justify-center text-primary border border-primary/15">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">
                    {t("features.items.sync.title")}
                  </h3>
                  <p className="text-muted-foreground text-sm sm:text-base leading-relaxed max-w-xl">
                    {t("features.items.sync.description")}
                  </p>
                </div>
              </div>
            </div>

            {/* Supporting 1: Ekspor CSV & Excel */}
            <div className="bg-muted/60 dark:bg-card p-7 rounded-2xl border border-border hover:border-primary/40 transition-colors">
              <div className="mb-5 bg-primary/10 w-11 h-11 rounded-xl flex items-center justify-center text-primary border border-primary/15">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {t("features.items.export.title")}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {t("features.items.export.description")}
              </p>
            </div>

            {/* Supporting 2: Kendali Multi-Sekolah */}
            <div className="bg-muted/60 dark:bg-card p-7 rounded-2xl border border-border hover:border-primary/40 transition-colors">
              <div className="mb-5 bg-primary/10 w-11 h-11 rounded-xl flex items-center justify-center text-primary border border-primary/15">
                <Building2 className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {t("features.items.multischool.title")}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {t("features.items.multischool.description")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
