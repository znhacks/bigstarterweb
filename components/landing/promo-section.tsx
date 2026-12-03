"use client";

import { Clock, CalendarCheck2, CheckSquare, FileSpreadsheet } from "lucide-react";

const PROMO_ITEMS = [
  {
    icon: Clock,
    title: "Catat Jurnal dalam Hitungan Detik",
    description: "Guru cukup pilih jadwal kelas, isi materi pembelajaran, dan catat absensi siswa langsung dari ponsel."
  },
  {
    icon: CalendarCheck2,
    title: "Jadwal & Kalender Terstruktur",
    description: "Pantau jadwal mengajar harian, jam efektif, serta penanda hari libur sekolah secara otomatis."
  },
  {
    icon: CheckSquare,
    title: "Persetujuan Jurnal Instan",
    description: "Admin dan kepala sekolah dapat memeriksa serta menyetujui jurnal mengajar guru secara real-time."
  },
  {
    icon: FileSpreadsheet,
    title: "Rekap & Ekspor Siap Cetak",
    description: "Unduh laporan aktivitas belajar mengajar dan kehadiran siswa ke format Excel (.xls) atau CSV."
  }
];

export function PromoSection() {
  return (
    <section className="py-14 md:py-16 bg-background border-b border-border/80">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PROMO_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="group rounded-2xl border border-border bg-card p-6 shadow-xs hover:border-primary/40 hover:shadow-md transition-all"
              >
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/15 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-base text-foreground mb-1.5">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
