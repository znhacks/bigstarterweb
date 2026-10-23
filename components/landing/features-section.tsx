"use client";

import { useTranslations } from "next-intl";
import { Smartphone, FileSpreadsheet, Building2 } from "lucide-react";

export function FeaturesSection() {
  const t = useTranslations("landing");

  const features = [
    {
      key: "sync",
      icon: <Smartphone className="w-8 h-8 text-primary" />,
      highlight: true
    },
    {
      key: "export",
      icon: <FileSpreadsheet className="w-8 h-8 text-primary" />,
      highlight: false
    },
    {
      key: "multischool",
      icon: <Building2 className="w-8 h-8 text-primary" />,
      highlight: false
    },
  ];

  return (
    <section id="features" className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">{t("features.title")}</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            {t("features.subtitle")}
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature) => (
            <div key={feature.key} className="bg-background p-8 rounded-2xl shadow-sm border hover:shadow-md transition-shadow">
              <div className="mb-6 bg-primary/10 w-16 h-16 rounded-lg flex items-center justify-center">
                {feature.icon}
              </div>
              <h3 className="text-xl font-semibold mb-3">
                {t(`features.items.${feature.key}.title`)}
              </h3>
              <p className="text-muted-foreground">
                {t(`features.items.${feature.key}.description`)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
