"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Globe, Play } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { StoreButtons } from "@/components/landing/store-buttons";
import { PhoneFrame } from "@/components/landing/phone-frame";
import { VideoDemoDialog } from "@/components/landing/video-demo-dialog";
import heroBgImg from "@/assets/hero-bg.jpg";
import dasborGuruImg from "@/assets/dasbor_guru.webp";
import laporanJurnalImg from "@/assets/download_jurnal.png";

export function HeroSection({ isAuthenticated, dashboardUrl }: { isAuthenticated?: boolean, dashboardUrl?: string }) {
  const t = useTranslations("landing");
  const [activeScreen, setActiveScreen] = useState<"guru" | "admin">("guru");

  const isGuruFront = activeScreen === "guru";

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
        <div className="absolute inset-0 bg-primary/[0.05] dark:bg-primary/[0.08]" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/65 to-background" />
        <div className="absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_80%_60%_at_25%_0%,rgba(37,99,235,0.10),transparent)] dark:bg-[radial-gradient(ellipse_80%_60%_at_25%_0%,rgba(59,130,246,0.16),transparent)]" />
      </div>

      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left: Headline, Value Prop & Universal CTAs */}
          <div className="lg:col-span-6 text-center lg:text-left flex flex-col items-center lg:items-start">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] xl:text-[2.85rem] font-extrabold tracking-tight leading-[1.15] text-foreground mb-5">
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
                      className="whitespace-nowrap text-primary hover:text-primary/80 transition-colors no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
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

            {/* Store & Web App Actions (Google Play, App Store, Aplikasi, Video Demo) */}
            <div className="flex flex-row flex-wrap items-center justify-center lg:justify-start gap-2.5">
              <StoreButtons />
              <a
                href="https://aplikasi.jurnalmengajar.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button
                  variant="outline"
                  className="h-11 w-[142px] px-4 rounded-lg border border-border bg-card text-foreground hover:bg-muted shadow-none transition-colors justify-center gap-2.5 text-xs font-semibold"
                >
                  <Globe className="h-[18px] w-[18px]" />
                  Aplikasi Web
                </Button>
              </a>
              <VideoDemoDialog>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 px-4 rounded-lg border border-border bg-card text-foreground hover:bg-muted shadow-none transition-colors justify-center gap-2.5 text-xs font-semibold"
                >
                  <Play className="h-[18px] w-[18px] fill-current" />
                  Video Demo
                </Button>
              </VideoDemoDialog>
            </div>
          </div>

          {/* Right: Dual Angled 3D Phone Mockup with Guru / Admin Switcher */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="relative flex items-center justify-center w-full max-w-[440px] py-2 [perspective:1200px]">
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-full bg-primary/15 blur-3xl -z-10 dark:bg-primary/25"
              />

              {/* Offsets are asymmetric, so nudge the whole pair to keep equal side margins */}
              <motion.div
                animate={{ x: isGuruFront ? 32 : -32 }}
                transition={{ type: "spring", stiffness: 240, damping: 24 }}
                className="flex items-center justify-center"
              >
                {/* Back/Left Angled Phone: Laporan Jurnal */}
                <motion.button
                  type="button"
                  onClick={() => setActiveScreen("admin")}
                  aria-label="Tampilkan Laporan Jurnal"
                  animate={{
                    x: isGuruFront ? -52 : 24,
                    y: isGuruFront ? 14 : 0,
                    scale: isGuruFront ? 0.88 : 1,
                    rotateY: isGuruFront ? 12 : 4,
                    rotateZ: isGuruFront ? -4 : -1,
                    opacity: isGuruFront ? 0.85 : 1,
                    zIndex: isGuruFront ? 10 : 20
                  }}
                  transition={{ type: "spring", stiffness: 240, damping: 24 }}
                  className="relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-[2.4rem]"
                >
                  <PhoneFrame
                    src={laporanJurnalImg}
                    alt="Laporan Jurnal Mengajar"
                    priority
                    is3D
                    depthSide="left"
                    className="w-[215px] sm:w-[245px]"
                  />
                </motion.button>

                {/* Front/Right Angled Phone: Dasbor Guru */}
                <motion.button
                  type="button"
                  onClick={() => setActiveScreen("guru")}
                  aria-label="Tampilkan Dasbor Guru"
                  animate={{
                    x: isGuruFront ? -24 : 52,
                    y: isGuruFront ? 0 : 14,
                    scale: isGuruFront ? 1 : 0.88,
                    rotateY: isGuruFront ? -6 : -12,
                    rotateZ: isGuruFront ? 1.5 : 4,
                    opacity: isGuruFront ? 1 : 0.85,
                    zIndex: isGuruFront ? 20 : 10
                  }}
                  transition={{ type: "spring", stiffness: 240, damping: 24 }}
                  className="-ml-36 sm:-ml-40 relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-[2.4rem]"
                >
                  <PhoneFrame
                    src={dasborGuruImg}
                    alt="Dasbor Guru Jurnal Mengajar"
                    priority
                    is3D
                    depthSide="right"
                    className="w-[215px] sm:w-[245px]"
                  />
                </motion.button>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
