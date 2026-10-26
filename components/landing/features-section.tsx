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
          <div className="bg-background p-8 rounded-2xl border border-primary/30 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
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
            <div className="mt-6 pt-4 border-t border-border/50 text-xs text-primary font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Koneksi Real-time Mobile
            </div>
          </div>

          {/* Ekspor CSV */}
          <div className="bg-background p-8 rounded-2xl border shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <div className="mb-6 bg-muted w-14 h-14 rounded-xl flex items-center justify-center text-foreground">
                <FileSpreadsheet className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-semibold mb-3">
                {t("features.items.export.title")}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {t("features.items.export.description")}
              </p>
            </div>
          </div>

          {/* Kendali Multi-Sekolah */}
          <div className="bg-background p-8 rounded-2xl border shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <div className="mb-6 bg-muted w-14 h-14 rounded-xl flex items-center justify-center text-foreground">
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
      </div>
    </section>
  );
}
