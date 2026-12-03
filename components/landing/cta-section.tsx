"use client";

import Link from "next/link";
import { Settings, Globe } from "lucide-react";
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
        <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 sm:px-12 sm:py-14 text-primary-foreground shadow-lg">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl"
          />
          <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
                Siap Mendigitalisasi Jurnal Mengajar Sekolah Anda?
              </h2>
              <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
                Mulai kelola jadwal, jurnal harian guru, dan rekapitulasi laporan sekolah dalam satu ekosistem terpadu.
              </p>
            </div>

            {/* Right: 2x2 Action Buttons Grid */}
            <div className="lg:col-span-5 flex flex-col items-start lg:items-end gap-2.5">
              <StoreButtons inverted />
              <div className="flex flex-row flex-wrap items-center gap-2.5">
                <Link href={isAuthenticated ? (dashboardUrl || "/create-tenant") : "/login"}>
                  <Button
                    variant="outline"
                    className="h-9 w-[142px] px-4 text-xs font-semibold rounded-lg border-white/30 bg-transparent text-white hover:bg-white/15 shadow-none gap-1.5"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Login
                  </Button>
                </Link>
                <a
                  href="https://aplikasi.jurnalmengajar.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button
                    className="h-9 w-[142px] px-4 text-xs font-semibold rounded-lg bg-white text-primary hover:bg-white/90 shadow-none gap-1.5"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Aplikasi
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
