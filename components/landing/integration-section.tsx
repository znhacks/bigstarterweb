"use client";

import { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";

// Tempel link video dari platform apa pun:
// - YouTube, Vimeo, Dailymotion -> otomatis diubah ke URL embed
// - File langsung (.mp4, .webm, .ogg, .mov) -> diputar dengan <video>
// - URL embed platform lain -> dipakai apa adanya
const VIDEO_URL = "https://www.youtube.com/watch?v=aqz-KE-bpKQ";

type VideoSource = {
  kind: "iframe" | "file";
  src: string;
  posterUrl?: string;
  posterFallbackUrl?: string;
};

function extractYouTubeId(url: string): string | null {
  const trimmed = url.trim();

  if (/^[\w-]{11}$/.test(trimmed)) return trimmed;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      return parsed.pathname.split("/")[1] || null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const fromQuery = parsed.searchParams.get("v");
      if (fromQuery) return fromQuery;

      const match = parsed.pathname.match(/\/(embed|shorts|live)\/([^/?#]+)/);
      if (match) return match[2];
    }

    return null;
  } catch {
    return null;
  }
}

function extractVimeoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("vimeo.com")) return null;

    const match = parsed.pathname.match(/(\d+)\/?$/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function extractDailymotionId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");

    if (host === "dai.ly") {
      return parsed.pathname.split("/")[1] || null;
    }

    if (host === "dailymotion.com" || host === "m.dailymotion.com") {
      const match = parsed.pathname.match(/\/video\/([^/?#]+)/);
      return match ? match[1] : null;
    }

    return null;
  } catch {
    return null;
  }
}

function resolveVideoSource(url: string): VideoSource | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  const youtubeId = extractYouTubeId(trimmed);
  if (youtubeId) {
    return {
      kind: "iframe",
      src: `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`,
      posterUrl: `https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg`,
      posterFallbackUrl: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
    };
  }

  const vimeoId = extractVimeoId(trimmed);
  if (vimeoId) {
    return {
      kind: "iframe",
      src: `https://player.vimeo.com/video/${vimeoId}?autoplay=1`
    };
  }

  const dailymotionId = extractDailymotionId(trimmed);
  if (dailymotionId) {
    return {
      kind: "iframe",
      src: `https://www.dailymotion.com/embed/video/${dailymotionId}?autoplay=1`
    };
  }

  if (/\.(mp4|webm|ogg|ogv|m4v|mov)(?:[?#].*)?$/i.test(trimmed)) {
    return { kind: "file", src: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return { kind: "iframe", src: trimmed };
    }
  } catch {
    return null;
  }

  return null;
}

const VIDEO_SOURCE = resolveVideoSource(VIDEO_URL);

export function IntegrationSection() {
  const [playing, setPlaying] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  const posterUrl = VIDEO_SOURCE?.posterUrl
    ? posterFailed
      ? VIDEO_SOURCE.posterFallbackUrl ?? VIDEO_SOURCE.posterUrl
      : VIDEO_SOURCE.posterUrl
    : null;

  return (
    <section id="ecosystem" className="scroll-mt-20 py-20 md:py-28 bg-muted border-b border-border/80">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-10 md:mb-14">
          <p className="text-xs font-semibold text-primary tracking-[0.18em] uppercase mb-3">
            Video Demo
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
          {VIDEO_SOURCE ? (
            <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-slate-950 shadow-[0_24px_60px_-18px_rgba(15,23,42,0.28)] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75)]">
              {playing ? (
                VIDEO_SOURCE.kind === "file" ? (
                  <video
                    src={VIDEO_SOURCE.src}
                    controls
                    autoPlay
                    playsInline
                    className="absolute inset-0 h-full w-full bg-black object-contain"
                  />
                ) : (
                  <iframe
                    src={VIDEO_SOURCE.src}
                    title="Video Jurnal Mengajar"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full border-0"
                  />
                )
              ) : (
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  aria-label="Putar video Jurnal Mengajar"
                  className="group absolute inset-0 block h-full w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                >
                  {posterUrl ? (
                    <Image
                      src={posterUrl}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 896px, 100vw"
                      onError={() => setPosterFailed(true)}
                      className="object-cover object-center opacity-90 transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-950 to-slate-900"
                    />
                  )}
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
          ) : (
            <div className="flex aspect-video items-center justify-center rounded-2xl border border-border bg-card px-6 text-center text-sm text-muted-foreground">
              Link video belum valid.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
