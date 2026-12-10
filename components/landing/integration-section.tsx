"use client";

import { useState } from "react";
import Image from "next/image";
import { ExternalLink, Play } from "lucide-react";

// Tempel link video dari platform apa pun:
// - YouTube, Vimeo, Dailymotion, Google Drive, Loom, Streamable, TikTok,
//   Instagram, Facebook, Wistia, dan Internet Archive otomatis diubah ke
//   URL embed.
// - File langsung (.mp4, .webm, .ogg, .mov) diputar dengan <video>.
// - Platform lain yang punya URL embed bisa diisi di VIDEO_EMBED_URL.
// - Link yang tidak mengizinkan embed akan membuka video di tab baru.
//
// Placeholder YouTube (ganti lagi kalau sudah ada video resmi):
// const VIDEO_URL = "https://www.youtube.com/watch?v=hYXP0biglpc";
const VIDEO_URL =
  "https://archive.org/details/simulasi-mengajar-thobias-sarbunan-m.-pd-program-pendampingan-dosen-pemula-kemen";

// Opsional: isi URL embed langsung untuk platform yang belum dikenali.
const VIDEO_EMBED_URL = "";

type VideoSource = {
  kind: "iframe" | "file" | "external";
  src: string;
  originalUrl: string;
  posterUrl?: string;
  posterFallbackUrl?: string;
};

function getHostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "sumber video";
  }
}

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

function extractGoogleDriveId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.replace(/^www\./, "") !== "drive.google.com") return null;

    const pathMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    return pathMatch?.[1] ?? parsed.searchParams.get("id");
  } catch {
    return null;
  }
}

function extractLoomId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("loom.com")) return null;

    return parsed.pathname.match(/(?:share|embed)\/([A-Za-z0-9]+)/)?.[1] ?? null;
  } catch {
    return null;
  }
}

function extractStreamableId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("streamable.com")) return null;

    return parsed.pathname.match(/^\/(?:e\/)?([A-Za-z0-9]+)/)?.[1] ?? null;
  } catch {
    return null;
  }
}

function extractTikTokId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("tiktok.com")) return null;

    return parsed.pathname.match(/\/video\/(\d+)/)?.[1] ?? null;
  } catch {
    return null;
  }
}

function extractInstagramEmbed(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("instagram.com")) return null;

    const match = parsed.pathname.match(/\/(p|reel|tv)\/([^/?#]+)/);
    return match
      ? `https://www.instagram.com/${match[1]}/${match[2]}/embed/`
      : null;
  } catch {
    return null;
  }
}

function extractWistiaId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("wistia.com") && !parsed.hostname.endsWith("wistia.net")) {
      return null;
    }

    return parsed.pathname.match(/\/(?:medias|embed\/iframe)\/([A-Za-z0-9]+)/)?.[1] ?? null;
  } catch {
    return null;
  }
}

function getArchiveEmbed(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host !== "archive.org") return null;

    const details = parsed.pathname.match(/^\/details\/([^/?#]+)/);
    return details ? `https://archive.org/embed/${details[1]}` : null;
  } catch {
    return null;
  }
}

function getFacebookEmbed(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host !== "facebook.com" && host !== "fb.watch") return null;

    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`;
  } catch {
    return null;
  }
}

function resolveVideoSource(url: string, embedOverride?: string): VideoSource | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (embedOverride?.trim()) {
    return { kind: "iframe", src: embedOverride.trim(), originalUrl: trimmed };
  }

  const youtubeId = extractYouTubeId(trimmed);
  if (youtubeId) {
    return {
      kind: "iframe",
      src: `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`,
      originalUrl: trimmed,
      posterUrl: `https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg`,
      posterFallbackUrl: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
    };
  }

  const vimeoId = extractVimeoId(trimmed);
  if (vimeoId) {
    return {
      kind: "iframe",
      src: `https://player.vimeo.com/video/${vimeoId}?autoplay=1`,
      originalUrl: trimmed
    };
  }

  const dailymotionId = extractDailymotionId(trimmed);
  if (dailymotionId) {
    return {
      kind: "iframe",
      src: `https://www.dailymotion.com/embed/video/${dailymotionId}?autoplay=1`,
      originalUrl: trimmed
    };
  }

  const driveId = extractGoogleDriveId(trimmed);
  if (driveId) {
    return {
      kind: "iframe",
      src: `https://drive.google.com/file/d/${driveId}/preview`,
      originalUrl: trimmed
    };
  }

  const loomId = extractLoomId(trimmed);
  if (loomId) {
    return {
      kind: "iframe",
      src: `https://www.loom.com/embed/${loomId}`,
      originalUrl: trimmed
    };
  }

  const streamableId = extractStreamableId(trimmed);
  if (streamableId) {
    return {
      kind: "iframe",
      src: `https://streamable.com/e/${streamableId}`,
      originalUrl: trimmed
    };
  }

  const tiktokId = extractTikTokId(trimmed);
  if (tiktokId) {
    return {
      kind: "iframe",
      src: `https://www.tiktok.com/embed/v2/${tiktokId}`,
      originalUrl: trimmed
    };
  }

  const instagramEmbed = extractInstagramEmbed(trimmed);
  if (instagramEmbed) {
    return { kind: "iframe", src: instagramEmbed, originalUrl: trimmed };
  }

  const facebookEmbed = getFacebookEmbed(trimmed);
  if (facebookEmbed) {
    return { kind: "iframe", src: facebookEmbed, originalUrl: trimmed };
  }

  const wistiaId = extractWistiaId(trimmed);
  if (wistiaId) {
    return {
      kind: "iframe",
      src: `https://fast.wistia.net/embed/iframe/${wistiaId}`,
      originalUrl: trimmed
    };
  }

  const archiveEmbed = getArchiveEmbed(trimmed);
  if (archiveEmbed) {
    const archiveId = archiveEmbed.split("/embed/")[1];
    return {
      kind: "iframe",
      src: archiveEmbed,
      originalUrl: trimmed,
      posterUrl: archiveId ? `https://archive.org/services/img/${archiveId}` : undefined
    };
  }

  if (/\.(mp4|webm|ogg|ogv|m4v|mov)(?:[?#].*)?$/i.test(trimmed)) {
    return { kind: "file", src: trimmed, originalUrl: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }

    const isEmbedPath =
      /\/(embed|player|iframe)(\/|$)/i.test(parsed.pathname) ||
      parsed.hostname.startsWith("player.") ||
      parsed.hostname.startsWith("iframe.");

    return {
      kind: isEmbedPath ? "iframe" : "external",
      src: trimmed,
      originalUrl: trimmed
    };
  } catch {
    return null;
  }
}

const VIDEO_SOURCE = resolveVideoSource(VIDEO_URL, VIDEO_EMBED_URL);

export function IntegrationSection() {
  const [playing, setPlaying] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  const posterUrl = !VIDEO_SOURCE?.posterUrl
    ? null
    : posterFailed
      ? VIDEO_SOURCE.posterFallbackUrl ?? null
      : VIDEO_SOURCE.posterUrl;

  return (
    <section id="ecosystem" className="scroll-mt-20 py-20 md:py-28 bg-muted border-b border-border/80">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-10 md:mb-14">
          <p className="text-xs font-semibold text-primary tracking-[0.18em] uppercase mb-3">
            Video Demo
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight mb-4 text-foreground">
            Kenali{" "}
            <a
              href="https://aplikasi.jurnalmengajar.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
            >
              Jurnal Mengajar{" "}
            </a>
            lebih dekat
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
            Lihat bagaimana Jurnal Mengajar hadir di mobile, web, dan dashboard manajemen sekolah.
          </p>
        </div>

        {/* Inline Video Player */}
        <div className="max-w-4xl mx-auto">
          {VIDEO_SOURCE ? (
            <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-slate-950 shadow-[0_24px_60px_-18px_rgba(15,23,42,0.28)] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75)]">
              {VIDEO_SOURCE.kind === "external" ? (
                <a
                  href={VIDEO_SOURCE.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Buka video di ${getHostname(VIDEO_SOURCE.src)}`}
                  className="group absolute inset-0 block h-full w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-950 to-slate-900"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-slate-950/25 transition-colors group-hover:bg-slate-950/15"
                  />
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
                    <span className="inline-flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-white/25 transition-transform duration-300 group-hover:scale-110">
                      <ExternalLink className="h-7 w-7 sm:h-8 sm:w-8" />
                    </span>
                    <span className="text-sm font-medium text-slate-200">
                      Buka video di {getHostname(VIDEO_SOURCE.src)}
                    </span>
                    <span className="max-w-sm text-xs leading-relaxed text-slate-400">
                      Platform ini tidak mengizinkan pemutaran langsung di halaman.
                    </span>
                  </span>
                </a>
              ) : playing ? (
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

          {VIDEO_SOURCE?.kind === "iframe" ? (
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Video tidak muncul?{" "}
              <a
                href={VIDEO_SOURCE.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
              >
                Buka di {getHostname(VIDEO_SOURCE.originalUrl)}
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
