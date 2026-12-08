"use client";

import { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";

// Ganti dengan ID video YouTube final.
const YOUTUBE_VIDEO_ID = "aqz-KE-bpKQ";

const EMBED_URL = `https://www.youtube-nocookie.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&rel=0`;
const POSTER_URL = `https://i.ytimg.com/vi/${YOUTUBE_VIDEO_ID}/maxresdefault.jpg`;
const POSTER_FALLBACK_URL = `https://i.ytimg.com/vi/${YOUTUBE_VIDEO_ID}/hqdefault.jpg`;

export function IntegrationSection() {
  const [playing, setPlaying] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  return (
    <section id="ecosystem" className="scroll-mt-20 py-20 md:py-28 bg-muted border-b border-border/80">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-10 md:mb-14">
          <p className="text-xs font-semibold text-primary tracking-[0.18em] uppercase mb-3">
            Multiplatform
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight mb-4 text-foreground">
            Selalu sedia{" "}
            <a
              href="https://aplikasi.jurnalmengajar.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
            >
              Jurnal Mengajar{" "}
            </a>
            kapanpun
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
            Saksikan bagaimana Jurnal Mengajar hadir di mobile, web, dan dashboard manajemen sekolah.
          </p>
        </div>

        {/* Inline Video Player */}
        <div className="max-w-4xl mx-auto">
          <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-slate-950 shadow-[0_24px_60px_-18px_rgba(15,23,42,0.28)] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75)]">
            {playing ? (
              <iframe
                src={EMBED_URL}
                title="Video Jurnal Mengajar"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0"
              />
            ) : (
              <button
                type="button"
                onClick={() => setPlaying(true)}
                aria-label="Putar video Jurnal Mengajar"
                className="group absolute inset-0 block h-full w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
              >
                <Image
                  src={posterFailed ? POSTER_FALLBACK_URL : POSTER_URL}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 896px, 100vw"
                  onError={() => setPosterFailed(true)}
                  className="object-cover object-center opacity-90 transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-slate-950/25 transition-colors group-hover:bg-slate-950/15"
                />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="inline-flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-white/25 transition-transform duration-300 group-hover:scale-110">
                    <Play className="h-7 w-7 sm:h-8 sm:w-8 fill-current ml-1" />
                  </span>
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
