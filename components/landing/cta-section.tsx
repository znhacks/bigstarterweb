"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StoreButtons } from "@/components/landing/store-buttons";

export function CtaSection({
  isAuthenticated,
  dashboardUrl
}: {
  isAuthenticated?: boolean;
  dashboardUrl?: string;
}) {
  return (
    <section className="py-16 md:py-24 bg-background">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 sm:px-12 sm:py-16 text-primary-foreground shadow-lg">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl"
          />
          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
                Siap Mendigitalisasi Jurnal Mengajar Sekolah Anda?
              </h2>
              <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                Mulai kelola jadwal, jurnal harian guru, dan rekapitulasi laporan sekolah dalam satu ekosistem terpadu.
              </p>
              <div className="pt-2">
                <StoreButtons inverted />
              </div>
            </div>

            <div className="flex flex-row flex-wrap items-center gap-2.5 shrink-0">
              <Link href={isAuthenticated ? (dashboardUrl || "/create-tenant") : "/login"}>
                <Button
                  variant="outline"
                  className="h-11 w-[142px] px-4 text-sm font-semibold rounded-lg border-white/30 bg-transparent text-white hover:bg-white/15 shadow-none"
                >
                  Panel
                </Button>
              </Link>
              <a
                href="https://aplikasi.jurnalmengajar.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button
                  className="h-11 w-[142px] px-4 text-sm font-semibold rounded-lg bg-white text-primary hover:bg-white/90 shadow-none"
                >
                  Aplikasi
                </Button>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
