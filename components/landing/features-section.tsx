"use client";

import { useTranslations } from "next-intl";
import { Smartphone, FileSpreadsheet, Building2 } from "lucide-react";

export function FeaturesSection() {
  const t = useTranslations("landing");

  return (
    <section id="features" className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight mb-4">{t("features.title")}</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            {t("features.subtitle")}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {/* Sinkronisasi Real-time */}
          <div className="bg-background p-8 rounded-2xl border border-border/80 shadow-xs hover:border-primary/40 hover:shadow-md transition-all">
            <div className="mb-6 bg-primary/10 w-14 h-14 rounded-xl flex items-center justify-center text-primary">
              <Smartphone className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-semibold mb-3">
              {t("features.items.sync.title")}
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {t("features.items.sync.description")}
            </p>
          </div>

          {/* Ekspor CSV & Excel */}
          <div className="bg-background p-8 rounded-2xl border border-border/80 shadow-xs hover:border-emerald-500/40 hover:shadow-md transition-all">
            <div className="mb-6 bg-emerald-500/10 w-14 h-14 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <FileSpreadsheet className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-semibold mb-3">
              {t("features.items.export.title")}
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {t("features.items.export.description")}
            </p>
          </div>

          {/* Kendali Multi-Sekolah */}
          <div className="bg-background p-8 rounded-2xl border border-border/80 shadow-xs hover:border-blue-500/40 hover:shadow-md transition-all">
            <div className="mb-6 bg-blue-500/10 w-14 h-14 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Building2 className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-semibold mb-3">
              {t("features.items.multischool.title")}
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {t("features.items.multischool.description")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
