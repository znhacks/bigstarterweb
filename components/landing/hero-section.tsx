"use client";

import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Settings, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreButtons } from "@/components/landing/store-buttons";
import { PhoneFrame } from "@/components/landing/phone-frame";
import heroBgImg from "@/assets/hero-bg.jpg";
import jurnalmengajarkuImg from "@/assets/jurnalmengajarku.png";

export function HeroSection({ isAuthenticated, dashboardUrl }: { isAuthenticated?: boolean, dashboardUrl?: string }) {
  const t = useTranslations("landing");

  return (
    <section className="relative isolate overflow-hidden pt-28 pb-16 md:pt-36 md:pb-24 border-b border-border/80">
      {/* Subtle Classroom Photo Background with Smooth Blue Fade */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <Image
          src={heroBgImg}
          alt=""
          fill
          priority
          className="object-cover object-center opacity-[0.18] dark:opacity-[0.16] select-none"
        />
        <div className="absolute inset-0 bg-primary/[0.05] dark:bg-secondary/[0.08]" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/65 to-background" />
        <div className="absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_80%_60%_at_25%_0%,rgba(29,78,216,0.12),transparent)] dark:bg-[radial-gradient(ellipse_80%_60%_at_25%_0%,rgba(59,130,246,0.18),transparent)]" />
      </div>

      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left: Headline, Value Prop & Universal CTAs */}
          <div className="lg:col-span-7 text-center lg:text-left flex flex-col items-center lg:items-start">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.12] text-foreground mb-5">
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

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed mb-8 max-w-xl">
              {t("hero.subtitle")}
            </p>

            {/* 1. Store Download Options First */}
            <div className="mb-4 flex flex-col items-center lg:items-start">
              <StoreButtons />
            </div>

            {/* 2. Panel & Aplikasi Buttons Below (Exact Same Width & Height) */}
            <div className="flex flex-row flex-wrap items-center justify-center lg:justify-start gap-2.5">
              <Link href={isAuthenticated ? (dashboardUrl || "/create-tenant") : "/login"}>
                <Button
                  variant="outline"
                  className="h-11 w-[142px] px-4 text-sm font-semibold rounded-lg border-border bg-card text-foreground hover:bg-muted shadow-none transition-colors gap-2"
                >
                  <Settings className="h-4 w-4" />
                  Panel
                </Button>
              </Link>
              <a
                href="https://aplikasi.jurnalmengajar.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button
                  className="h-11 w-[142px] px-4 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all gap-2"
                >
                  <Globe className="h-4 w-4" />
                  Aplikasi
                </Button>
              </a>
            </div>
          </div>

          {/* Right: Apdash-style Realistic Phone Frame Mockup */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-6 rounded-full bg-primary/12 blur-2xl -z-10 dark:bg-primary/20"
              />
              <PhoneFrame
                src={jurnalmengajarkuImg}
                alt="Tampilan Aplikasi Jurnal Mengajar"
                priority
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
