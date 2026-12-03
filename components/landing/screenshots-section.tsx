"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhoneFrame } from "@/components/landing/phone-frame";
import dasborGuruImg from "@/assets/dasbor_guru.png";
import jadwalGuruImg from "@/assets/jadwal_guru.png";
import isiJurnalImg from "@/assets/isi_jurnal.png";
import approveJurnalImg from "@/assets/approve_jurnal.png";
import statistikGuruImg from "@/assets/statistik_guru.png";
import downloadJurnalImg from "@/assets/download_jurnal.png";

const SCREENSHOTS = [
  {
    src: dasborGuruImg,
    title: "Dasbor Guru",
    caption: "Ringkasan jadwal mengajar hari ini dan status jurnal dalam satu layar."
  },
  {
    src: jadwalGuruImg,
    title: "Jadwal Mengajar",
    caption: "Tampilan jadwal mingguan dan kalender akademik yang rapi."
  },
  {
    src: isiJurnalImg,
    title: "Pengisian Jurnal",
    caption: "Input materi pelajaran dan rekap absensi siswa dengan cepat."
  },
  {
    src: approveJurnalImg,
    title: "Approval Jurnal",
    caption: "Pemeriksaan dan persetujuan jurnal guru oleh admin sekolah."
  },
  {
    src: statistikGuruImg,
    title: "Statistik Mengajar",
    caption: "Pantau capaian jam mengajar dan kedisiplinan pengisian jurnal."
  },
  {
    src: downloadJurnalImg,
    title: "Unduh Laporan",
    caption: "Ekspor rekapitulasi jurnal mengajar ke format siap cetak."
  }
];

export function ScreenshotsSection() {
  const [activeIndex, setActiveIndex] = useState(0);

  const prev = () => setActiveIndex((i) => (i - 1 + SCREENSHOTS.length) % SCREENSHOTS.length);
  const next = () => setActiveIndex((i) => (i + 1) % SCREENSHOTS.length);

  const prevIdx = (activeIndex - 1 + SCREENSHOTS.length) % SCREENSHOTS.length;
  const nextIdx = (activeIndex + 1) % SCREENSHOTS.length;
  const current = SCREENSHOTS[activeIndex];

  return (
    <section id="screenshots" className="py-20 md:py-28 bg-background border-b border-border/80 overflow-hidden">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-12 md:mb-14">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-3">
            Tampilan Aplikasi
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-4">
            Lihat Langsung Antarmuka Jurnal Mengajar
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
            Dirancang ringkas dan mudah digunakan oleh guru maupun admin sekolah tanpa perlu pelatihan rumit.
          </p>
        </div>

        {/* Desktop 3-Screen Showcase Carousel + Mobile Single Focus */}
        <div className="relative flex items-center justify-center gap-4 lg:gap-8">
          {/* Prev Button */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={prev}
            aria-label="Screenshot sebelumnya"
            className="shrink-0 h-10 w-10 rounded-full border-border bg-card shadow-xs hover:bg-muted z-10"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>

          <div className="flex items-center justify-center gap-6 lg:gap-10 py-2">
            {/* Left Neighbor (Desktop only) */}
            <button
              type="button"
              onClick={prev}
              aria-label={`Lihat ${SCREENSHOTS[prevIdx].title}`}
              className="hidden md:block opacity-55 hover:opacity-80 scale-90 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-[2.4rem]"
            >
              <PhoneFrame
                src={SCREENSHOTS[prevIdx].src}
                alt={SCREENSHOTS[prevIdx].title}
                className="w-[210px] lg:w-[230px]"
              />
            </button>

            {/* Active Center Screen */}
            <div className="flex flex-col items-center">
              <PhoneFrame
                src={current.src}
                alt={current.title}
                priority
                className="w-[250px] sm:w-[275px]"
              />
              <div className="mt-6 text-center max-w-xs">
                <h3 className="font-semibold text-lg text-foreground">{current.title}</h3>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                  {current.caption}
                </p>
              </div>
            </div>

            {/* Right Neighbor (Desktop only) */}
            <button
              type="button"
              onClick={next}
              aria-label={`Lihat ${SCREENSHOTS[nextIdx].title}`}
              className="hidden md:block opacity-55 hover:opacity-80 scale-90 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-[2.4rem]"
            >
              <PhoneFrame
                src={SCREENSHOTS[nextIdx].src}
                alt={SCREENSHOTS[nextIdx].title}
                className="w-[210px] lg:w-[230px]"
              />
            </button>
          </div>

          {/* Next Button */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={next}
            aria-label="Screenshot berikutnya"
            className="shrink-0 h-10 w-10 rounded-full border-border bg-card shadow-xs hover:bg-muted z-10"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        {/* Screen Selector Pills / Dots */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {SCREENSHOTS.map((item, idx) => (
            <button
              key={item.title}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                idx === activeIndex
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
