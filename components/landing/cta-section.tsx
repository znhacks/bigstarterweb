"use client";

import { Globe, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreButtons } from "@/components/landing/store-buttons";
import {
  FULL_UNLIMITED_WHATSAPP_DISPLAY,
  FULL_UNLIMITED_WHATSAPP_MESSAGE,
  FULL_UNLIMITED_WHATSAPP_URL
} from "@/config/contact";

export function CtaSection({
  isAuthenticated,
  dashboardUrl
}: {
  isAuthenticated?: boolean;
  dashboardUrl?: string;
}) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary to-blue-700 dark:from-primary dark:via-blue-700 dark:to-slate-900 py-16 md:py-24 text-primary-foreground">
      {/* Subtle Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -bottom-24 h-64 w-64 rounded-full bg-white/10 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl"
      />

      {/* Decorative Translucent Angled Phone Silhouettes (Left) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute -left-10 top-1/2 -translate-y-1/2 opacity-[0.14] select-none"
      >
        <div className="flex gap-4 -rotate-12">
          <div className="h-56 w-28 rounded-[1.75rem] border-2 border-white/60 bg-white/10 p-2">
            <div className="h-full w-full rounded-[1.25rem] border border-white/30 bg-white/5" />
          </div>
          <div className="mt-10 h-56 w-28 rounded-[1.75rem] border-2 border-white/60 bg-white/10 p-2">
            <div className="h-full w-full rounded-[1.25rem] border border-white/30 bg-white/5" />
          </div>
        </div>
      </div>

      {/* Decorative Translucent Angled Phone Silhouettes (Right) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute -right-10 top-1/2 -translate-y-1/2 opacity-[0.14] select-none"
      >
        <div className="flex gap-4 rotate-12">
          <div className="mt-10 h-56 w-28 rounded-[1.75rem] border-2 border-white/60 bg-white/10 p-2">
            <div className="h-full w-full rounded-[1.25rem] border border-white/30 bg-white/5" />
          </div>
          <div className="h-56 w-28 rounded-[1.75rem] border-2 border-white/60 bg-white/10 p-2">
            <div className="h-full w-full rounded-[1.25rem] border border-white/30 bg-white/5" />
          </div>
        </div>
      </div>

      {/* Centered Content */}
      <div className="relative container mx-auto px-4 max-w-4xl text-center">
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-4">
          Siap Mendigitalisasi Jurnal Mengajar Sekolah Anda?
        </h2>
        <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-2xl mx-auto mb-4">
          Mulai gratis dengan fitur terbatas, lalu buka akses full unlimited saat sekolah Anda
          siap. Hubungi WhatsApp {FULL_UNLIMITED_WHATSAPP_DISPLAY} dengan teks{" "}
          &ldquo;{FULL_UNLIMITED_WHATSAPP_MESSAGE}&rdquo;.
        </p>

        {/* Centered Action Buttons: Google Play, App Store, Aplikasi, WhatsApp */}
        <div className="flex flex-row flex-wrap items-center justify-center gap-2.5 mt-6">
          <StoreButtons inverted />
          <a
            href="https://aplikasi.jurnalmengajar.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button
              variant="outline"
              className="h-11 w-[142px] px-4 rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white shadow-none transition-colors justify-center gap-2.5 text-xs font-semibold"
            >
              <Globe className="h-[18px] w-[18px]" />
              Aplikasi Web
            </Button>
          </a>
          <a
            href={FULL_UNLIMITED_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button
              className="h-11 px-4 rounded-lg bg-white text-primary hover:bg-white/90 shadow-none transition-colors justify-center gap-2.5 text-xs font-semibold"
            >
              <MessageCircle className="h-[18px] w-[18px]" />
              Full Unlimited
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}
