"use client";

import { Building2, KeyRound, BarChart3 } from "lucide-react";
import { InteractiveCard } from "@/components/landing/interactive-card";

const STEPS = [
  {
    step: "01",
    icon: Building2,
    title: "Daftarkan Sekolah",
    description: "Buat akun sekolah melalui dashboard web dan dapatkan kode aktivasi unik untuk instansi Anda."
  },
  {
    step: "02",
    icon: KeyRound,
    title: "Hubungkan Aplikasi Web",
    description: "Masukkan kode aktivasi pada Aplikasi Jurnal Mengajar (Web atau Mobile) agar data sekolah langsung terhubung."
  },
  {
    step: "03",
    icon: BarChart3,
    title: "Pantau & Unduh Laporan",
    description: "Guru mengisi jurnal harian, sementara admin sekolah memantau real-time dan mengekspor laporan siap cetak."
  }
];

export function HowItWorksSection() {
  return (
    <section className="py-20 md:py-24 bg-muted border-b border-border/80">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-14">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-3">
            Alur Penggunaan
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-4">
            Mulai dalam 3 Langkah Sederhana
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
            Proses integrasi cepat dari pendaftaran sekolah hingga pemantauan jurnal guru harian.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <InteractiveCard
                key={item.step}
                className="rounded-2xl border border-border bg-card p-7 shadow-xs"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/15">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                    Langkah {item.step}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </InteractiveCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
