"use client";

import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import logoJurnalImg from "@/assets/logo-jurnal-mengajar.png";
import heroBgImg from "@/assets/hero-bg.jpg";

export function HeroSection({ isAuthenticated, dashboardUrl }: { isAuthenticated?: boolean, dashboardUrl?: string }) {
  const t = useTranslations("landing");

  return (
    <section className="relative isolate overflow-hidden pt-32 pb-20 md:pt-44 md:pb-28 border-b border-border/60">
      {/* Subtle Classroom Photo Background with Blue Wash & Fade-Out Mask (Opsi 2) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <Image
          src={heroBgImg}
          alt=""
          fill
          priority
          className="object-cover object-center opacity-[0.26] dark:opacity-[0.24] select-none"
        />
        <div className="absolute inset-0 bg-primary/[0.06] dark:bg-secondary/[0.10]" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/25 via-background/45 to-background" />
        <div className="absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(30,58,138,0.12),transparent)] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(59,130,246,0.18),transparent)]" />
      </div>

      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto text-center flex flex-col items-center">
          <div className="mb-8 inline-flex items-center justify-center">
            <Image
              src={logoJurnalImg}
              alt="Jurnal Mengajar"
              className="h-20 sm:h-24 md:h-28 w-auto object-contain"
              priority
            />
          </div>

          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.12] text-foreground mb-6">
            {(() => {
              const title = t("hero.title");
              const highlight = "Jurnal Mengajar";
              const idx = title.indexOf(highlight);
              if (idx === -1) return title;
              return (
                <>
                  {title.slice(0, idx)}
                  <a
                    href="https://aplikasi.jurnalmengajar.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-secondary hover:text-primary transition-colors no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                  >
                    {highlight}
                  </a>
                  {title.slice(idx + highlight.length)}
                </>
              );
            })()}
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-muted-foreground leading-relaxed mb-9 max-w-2xl">
            {t("hero.subtitle")}
          </p>

          <div className="flex flex-row flex-wrap items-center justify-center gap-3">
            <Link href={isAuthenticated ? (dashboardUrl || "/create-tenant") : "/login"}>
              <Button
                size="lg"
                variant="outline"
                className="h-11 px-6 sm:px-8 text-sm font-medium rounded-lg border-border bg-card text-foreground hover:bg-muted shadow-none transition-colors"
              >
                {isAuthenticated ? t("nav.dashboard") : t("hero.ctaPrimary")}
              </Button>
            </Link>
            <a
              href="https://aplikasi.jurnalmengajar.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button
                size="lg"
                variant="outline"
                className="h-11 px-6 sm:px-8 text-sm font-medium rounded-lg border-border bg-card text-foreground hover:bg-muted shadow-none transition-colors"
              >
                {t("hero.ctaApp")}
              </Button>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
