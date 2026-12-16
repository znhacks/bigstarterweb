"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { PhoneFrame } from "@/components/landing/phone-frame";
import { ScreenshotLightbox, type ScreenshotItem } from "@/components/landing/screenshot-lightbox";
import dasborGuruImg from "@/assets/dasbor_guru.png";
import jadwalGuruImg from "@/assets/jadwal_guru.png";
import isiJurnalImg from "@/assets/isi_jurnal.png";
import approveJurnalImg from "@/assets/approve_jurnal.png";
import statistikGuruImg from "@/assets/statistik_guru.png";
import downloadJurnalImg from "@/assets/download_jurnal.png";

const SCREENSHOTS: ScreenshotItem[] = [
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
  const [direction, setDirection] = useState(1);
  const [previewOpen, setPreviewOpen] = useState(false);

  const prev = () => {
    setDirection(-1);
    setActiveIndex((i) => (i - 1 + SCREENSHOTS.length) % SCREENSHOTS.length);
  };

  const next = () => {
    setDirection(1);
    setActiveIndex((i) => (i + 1) % SCREENSHOTS.length);
  };

  const openPreview = (index: number) => {
    if (index !== activeIndex) {
      setDirection(index > activeIndex ? 1 : -1);
      setActiveIndex(index);
    }
    setPreviewOpen(true);
  };

  const handlePreviewIndexChange = (index: number) => {
    setDirection(index > activeIndex ? 1 : -1);
    setActiveIndex(index);
  };

  const prevIdx = (activeIndex - 1 + SCREENSHOTS.length) % SCREENSHOTS.length;
  const nextIdx = (activeIndex + 1) % SCREENSHOTS.length;
  const current = SCREENSHOTS[activeIndex];

  return (
    <section id="screenshots" className="py-14 md:py-20 bg-background border-b border-border/80 overflow-hidden">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-8 md:mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-3">
            Jelajahi
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-4">
            Screenshot Apps
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
            Dirancang ringkas dan mudah digunakan oleh guru maupun admin sekolah tanpa perlu pelatihan rumit.
          </p>
        </div>

        {/* Desktop 3-Screen Showcase Carousel + Mobile Single Focus with Smooth Motion */}
        <div className="relative flex items-center justify-center gap-4 lg:gap-8">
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
            {/* Left Neighbor (Desktop only, no phone frame) */}
            <motion.button
              type="button"
              onClick={() => openPreview(prevIdx)}
              aria-label={`Perbesar ${SCREENSHOTS[prevIdx].title}`}
              whileHover={{ scale: 0.93, opacity: 0.8 }}
              transition={{ duration: 0.25 }}
              className="group relative hidden md:block w-[140px] lg:w-[160px] opacity-55 scale-90 cursor-zoom-in overflow-hidden rounded-2xl border border-border/80 shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Image
                src={SCREENSHOTS[prevIdx].src}
                alt={SCREENSHOTS[prevIdx].title}
                className="block h-auto w-full"
              />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/35 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md">
                  <Maximize2 className="h-4 w-4" />
                </span>
              </span>
            </motion.button>

            {/* Active Center Screen (Stationary frame, animated screenshot) */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => openPreview(activeIndex)}
                aria-label={`Perbesar ${current.title}`}
                className="group relative cursor-zoom-in rounded-[2.4rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <PhoneFrame className="w-[185px] sm:w-[205px]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeIndex}
                      initial={{ opacity: 0, x: direction * 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: direction * -24 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Image
                        src={current.src}
                        alt={current.title}
                        priority
                        className="block h-auto w-full"
                      />
                    </motion.div>
                  </AnimatePresence>
                </PhoneFrame>
                <span className="pointer-events-none absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/75 text-white opacity-0 shadow-lg backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Maximize2 className="h-4 w-4" />
                </span>
              </button>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeIndex}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="mt-4 text-center max-w-xs"
                >
                  <h3 className="font-semibold text-base sm:text-lg text-foreground">{current.title}</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                    {current.caption}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right Neighbor (Desktop only, no phone frame) */}
            <motion.button
              type="button"
              onClick={() => openPreview(nextIdx)}
              aria-label={`Perbesar ${SCREENSHOTS[nextIdx].title}`}
              whileHover={{ scale: 0.93, opacity: 0.8 }}
              transition={{ duration: 0.25 }}
              className="group relative hidden md:block w-[140px] lg:w-[160px] opacity-55 scale-90 cursor-zoom-in overflow-hidden rounded-2xl border border-border/80 shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Image
                src={SCREENSHOTS[nextIdx].src}
                alt={SCREENSHOTS[nextIdx].title}
                className="block h-auto w-full"
              />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/35 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md">
                  <Maximize2 className="h-4 w-4" />
                </span>
              </span>
            </motion.button>
          </div>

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
      </div>

      <ScreenshotLightbox
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        items={SCREENSHOTS}
        index={activeIndex}
        onIndexChange={handlePreviewIndexChange}
      />
    </section>
  );
}
