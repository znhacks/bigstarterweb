"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

type StoreKind = "Google Play" | "App Store" | null;

export function StoreButtons({ inverted = false }: { inverted?: boolean }) {
  const [selectedStore, setSelectedStore] = useState<StoreKind>(null);

  const buttonClass = inverted
    ? "h-11 w-[142px] px-4 rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white/20 shadow-none transition-colors justify-center gap-2.5"
    : "h-11 w-[142px] px-4 rounded-lg border border-border bg-card text-foreground hover:bg-muted shadow-none transition-colors justify-center gap-2.5";

  return (
    <>
      <div className="flex flex-row flex-wrap items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          onClick={() => setSelectedStore("Google Play")}
          className={buttonClass}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M3.61 1.814L13.793 12 3.61 22.186a1.75 1.75 0 0 1-.61-1.34V3.154c0-.517.224-.998.61-1.34zm1.132-.752l11.49 6.502-2.976 2.976L4.742 1.062zm12.718 7.197l3.274 1.853c1.021.578 1.021 2.098 0 2.676l-3.274 1.853-3.214-3.214 3.214-3.168zM4.742 22.938l8.514-9.478 2.976 2.976-11.49 6.502z" />
          </svg>
          <span className="flex flex-col items-start leading-none text-left">
            <span className="text-[9px] uppercase tracking-wider opacity-75">Segera di</span>
            <span className="text-xs font-semibold">Google Play</span>
          </span>
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => setSelectedStore("App Store")}
          className={buttonClass}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.08-.52 2.72-1.3" />
          </svg>
          <span className="flex flex-col items-start leading-none text-left">
            <span className="text-[9px] uppercase tracking-wider opacity-75">Segera di</span>
            <span className="text-xs font-semibold">App Store</span>
          </span>
        </Button>
      </div>

      <Dialog open={selectedStore !== null} onOpenChange={(open) => !open && setSelectedStore(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Aplikasi {selectedStore} Segera Hadir</DialogTitle>
            <DialogDescription className="pt-1 leading-relaxed">
              Aplikasi mobile Jurnal Mengajar untuk {selectedStore} sedang dalam tahap persiapan rilis resmi. Sementara ini, guru dan admin dapat langsung menggunakan seluruh fitur melalui versi Web.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" onClick={() => setSelectedStore(null)}>
              Tutup
            </Button>
            <Button asChild>
              <a
                href="https://aplikasi.jurnalmengajar.com"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setSelectedStore(null)}
              >
                Buka Versi Web
              </a>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
