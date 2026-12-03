"use client";

import { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import heroBgImg from "@/assets/hero-bg.jpg";

// Isi dengan URL embed YouTube (mis. "https://www.youtube.com/embed/...") atau path video .mp4 jika sudah siap
const VIDEO_URL: string | null = null;

export function VideoSection() {
  const [open, setOpen] = useState(false);

  return (
    <section id="video" className="py-16 md:py-24 bg-background border-b border-border/80">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-3">
            Kenali
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-3">
            Kenali Jurnal Mengajar
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
            Lihat bagaimana guru dan pihak sekolah berkolaborasi mencatat serta memantau aktivitas belajar mengajar secara digital.
          </p>
        </div>

        {/* 16:9 Video Thumbnail Card */}
        <div className="max-w-4xl mx-auto">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Putar Kenali Jurnal Mengajar"
            className="group relative block w-full aspect-video overflow-hidden rounded-2xl border border-border bg-slate-950 shadow-[0_24px_60px_-18px_rgba(15,23,42,0.28)] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Image
              src={heroBgImg}
              alt="Thumbnail Kenali Jurnal Mengajar"
              fill
              className="object-cover object-center opacity-75 transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-slate-950/25"
            />

            {/* Centered Play Button */}
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="inline-flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-white/25 transition-transform duration-300 group-hover:scale-110">
                <Play className="h-7 w-7 sm:h-8 sm:w-8 fill-current ml-1" />
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* Video Player Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className={VIDEO_URL ? "sm:max-w-4xl p-2 sm:p-4" : "sm:max-w-md"}>
          {VIDEO_URL ? (
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
              {VIDEO_URL.endsWith(".mp4") ? (
                <video src={VIDEO_URL} controls autoPlay className="h-full w-full" />
              ) : (
                <iframe
                  src={VIDEO_URL}
                  title="Kenali Jurnal Mengajar"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              )}
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Kenali Segera Hadir</DialogTitle>
                <DialogDescription className="pt-1 leading-relaxed">
                  Video komersil Jurnal Mengajar sedang dalam tahap produksi dan akan segera tersedia di sini. Sementara ini, Anda dapat langsung mencoba aplikasi versi Web.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Tutup
                </Button>
                <Button asChild>
                  <a
                    href="https://aplikasi.jurnalmengajar.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                  >
                    Buka Aplikasi Web
                  </a>
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
