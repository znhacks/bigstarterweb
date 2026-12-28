"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

type FreePlan = {
  id: string;
  name: Record<string, string>;
  description: Record<string, string>;
  display_features: Record<string, string[]>;
};

const FALLBACK_FEATURES = [
  "Hingga 30 guru",
  "Dashboard web: 1 kode aktivasi sekolah (paket Gratis)",
  "Aplikasi (mobile & web): jurnal mengajar, presensi, jadwal, data guru/siswa/kelas & mode offline",
  "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
  "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen"
];

export function FreePlanSection({
  plan,
  isAuthenticated,
  dashboardUrl
}: {
  plan?: FreePlan | null;
  isAuthenticated?: boolean;
  dashboardUrl?: string;
}) {
  const locale = useLocale() || "id";
  const planName = plan?.name?.[locale] ?? plan?.name?.["en"] ?? "Gratis";
  const description =
    plan?.description?.[locale] ??
    plan?.description?.["en"] ??
    "Paket dasar untuk sekolah kecil. Mulai sekarang tanpa biaya.";
  const features =
    plan?.display_features?.[locale] ??
    plan?.display_features?.["en"] ??
    FALLBACK_FEATURES;
  const ctaUrl = isAuthenticated ? dashboardUrl || "/create-tenant" : "/register";

  return (
    <section
      id="gratis"
      className="relative overflow-hidden border-b border-border/80 bg-background py-20 md:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/[0.07] blur-3xl dark:bg-primary/[0.12]" />
        <div className="absolute -right-24 bottom-0 h-64 w-64 rounded-full bg-primary/[0.06] blur-3xl dark:bg-primary/[0.10]" />
      </div>

      <div className="container mx-auto max-w-6xl px-4">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Paket Gratis
          </p>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
            Jurnal Mengajar, GRATIS
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground md:text-lg">
            Catat jurnal dan pantau kelas. Upgrade kapan saja jika sekolah Anda butuh kapasitas lebih.
          </p>
        </div>

        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-primary/25 bg-card shadow-[0_28px_80px_-36px_rgba(29,78,216,0.38)] ring-1 ring-primary/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/15 blur-3xl"
          />

          <div className="relative grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="flex flex-col justify-center p-8 sm:p-10 lg:p-12">

              <h3 className="font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                {planName}
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                {description}
              </p>

              <div className="mt-7 flex items-end gap-2">
                <span className="font-display text-5xl font-extrabold tracking-tight text-foreground sm:text-6xl">
                  Rp 0
                </span>
                <span className="pb-2 text-sm font-medium text-muted-foreground">
                  /selamanya
                </span>
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="h-12 gap-2 px-6 font-semibold">
                  <Link href={ctaUrl}>
                    Mulai
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 border-border bg-card px-6 font-semibold text-foreground shadow-none hover:bg-muted"
                >
                  <Link href="/pricing">Lainnya</Link>
                </Button>
              </div>
            </div>

            <div className="flex flex-col justify-center border-t border-primary/15 bg-primary/[0.05] p-8 sm:p-10 lg:border-l lg:border-t-0 lg:p-12 dark:bg-primary/[0.09]">
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Yang Anda dapatkan
              </p>
              <ul className="space-y-3">
                {features.map((feature, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 rounded-xl border border-border/70 bg-card/80 px-4 py-3 text-sm font-medium text-foreground shadow-xs"
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
