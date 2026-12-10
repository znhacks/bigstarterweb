"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { getHostname, resolveVideoSource, type VideoSource } from "@/lib/video-source";

// Ganti satu baris ini untuk memperbarui video demo.
// YouTube: "https://www.youtube.com/watch?v=hYXP0biglpc"
const VIDEO_URL =
  "https://archive.org/download/simulasi-mengajar-thobias-sarbunan-m.-pd-program-pendampingan-dosen-pemula-kemen/Simulasi%20Mengajar%20Thobias%20Sarbunan%2C%20M.Pd%20Program%20Pendampingan%20dosen%20Pemula%20Kementrian%20Agama%20%5BLuaran%20Tes%20Sertifikasi%20Dosen%20Kementrian%20Agama%202022%5D.mp4";

// Opsional: isi URL embed langsung untuk platform yang belum dikenali.
const VIDEO_EMBED_URL = "";

const VIDEO_SOURCE = resolveVideoSource(VIDEO_URL, VIDEO_EMBED_URL);

function VideoStage({ source, posterUrl }: { source: VideoSource; posterUrl?: string }) {
  if (source.kind === "file") {
    return (
      <video
        src={source.src}
        poster={posterUrl}
        controls
        autoPlay
        playsInline
        preload="metadata"
        className="absolute inset-0 h-full w-full bg-black object-contain"
      />
    );
  }

  if (source.kind === "external") {
    return (
      <a
        href={source.src}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Buka video di ${getHostname(source.src)}`}
        className="group absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-800 via-slate-950 to-slate-900 px-6 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
      >
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-white/25 transition-transform duration-300 group-hover:scale-110">
          <ExternalLink className="h-7 w-7" />
        </span>
        <span className="text-sm font-medium text-slate-200">
          Buka video di {getHostname(source.src)}
        </span>
        <span className="max-w-sm text-xs leading-relaxed text-slate-400">
          Platform ini tidak mengizinkan pemutaran langsung di halaman.
        </span>
      </a>
    );
  }

  return (
    <iframe
      src={source.src}
      title="Video demo Jurnal Mengajar"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
      className="absolute inset-0 h-full w-full border-0"
    />
  );
}

type VideoDemoDialogProps = {
  children?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function VideoDemoDialog({ children, open, onOpenChange }: VideoDemoDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isOpen = open ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      {children ? <DialogTrigger asChild>{children}</DialogTrigger> : null}

      <DialogContent
        showCloseButton={false}
        className="w-[calc(100%-1.5rem)] max-w-3xl gap-0 overflow-hidden border-border/80 bg-card p-0 sm:max-w-4xl"
      >
        <DialogTitle className="sr-only">Video demo Jurnal Mengajar</DialogTitle>
        <DialogDescription className="sr-only">
          Cuplikan penggunaan Jurnal Mengajar di aplikasi web dan mobile.
        </DialogDescription>

        <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
          {VIDEO_SOURCE ? (
            <VideoStage source={VIDEO_SOURCE} posterUrl={VIDEO_SOURCE.posterUrl} />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-slate-300">
              Link video belum valid.
            </div>
          )}

          <DialogClose asChild>
            <button
              type="button"
              aria-label="Tutup video demo"
              className="absolute end-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/25 backdrop-blur transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <X className="h-4 w-4" />
            </button>
          </DialogClose>
        </div>

        {VIDEO_SOURCE && VIDEO_SOURCE.kind !== "external" ? (
          <div className="flex flex-col items-center justify-center gap-1 border-t border-border/80 bg-card px-4 py-3 text-center text-xs text-muted-foreground sm:flex-row sm:gap-1.5">
            <span>Video tidak muncul?</span>
            <a
              href={VIDEO_SOURCE.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
            >
              Buka di {getHostname(VIDEO_SOURCE.originalUrl)}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
