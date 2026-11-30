"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function HeroSection({ isAuthenticated, dashboardUrl }: { isAuthenticated?: boolean, dashboardUrl?: string }) {
  const t = useTranslations("landing");

  return (
    <section className="relative overflow-hidden pt-32 pb-20 md:pt-48 md:pb-32">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-background/5 -z-10" />
      <div className="container mx-auto px-4 flex flex-col items-center text-center">
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 pb-2 max-w-4xl bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
          {t("hero.title")}
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl">
          {t("hero.subtitle")}
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Link href={isAuthenticated ? (dashboardUrl || "/create-tenant") : "/login"} className="w-full sm:w-auto">
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-auto h-11 px-7 text-sm font-medium border-border/80 bg-background text-foreground hover:bg-muted shadow-none transition-all"
            >
              {isAuthenticated ? t("nav.dashboard") : t("hero.ctaPrimary")}
            </Button>
          </Link>
          <a
            href="https://jurnal-mengajar-ebcc6.web.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto"
          >
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-auto h-11 px-7 text-sm font-medium border-border/80 bg-background text-foreground hover:bg-muted shadow-none transition-all"
            >
              {t("hero.ctaApp")}
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}
