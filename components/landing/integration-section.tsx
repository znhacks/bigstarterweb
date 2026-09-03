"use client";

import Image from "next/image";
import { Monitor, Smartphone } from "lucide-react";
import jmpanelImg from "@/assets/jmpanel.png";
import jurnalmengajarkuImg from "@/assets/jurnalmengajarku.png";

export function IntegrationSection() {
  return (
    <section className="py-20 md:py-32 overflow-hidden bg-muted/30">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm font-semibold px-4 py-1.5 rounded-full mb-4">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
            </span>
            Multi platform
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">
            Hubungkan dengan{" "}
            <a
              href="https://jurnalmengajarku.web.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline underline-offset-4 decoration-primary/50 transition-all"
            >
              Jurnal Mengajarku
            </a>
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Gunakan JM-Panel untuk mengontrol dan pantau jurnal mengajar guru — dari mana saja dan kapan saja
          </p>
        </div>

        {/* Split layout: text left, visual right */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left: Features list */}
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="shrink-0 flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary">
                <Monitor className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Panel Manajemen Sekolah</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Kelola seluruh data guru, jurnal mengajar, serta berlangganan untuk aplikasi Jurnal Mengajarku, dengan JM-Panel.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="shrink-0 flex items-center justify-center w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Aplikasi Jurnal Mengajar</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Guru dapat mengisi jurnal mengajar langsung dari aplikasi mobile atau web desktop, tanpa perlu repot dengan kertas.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Layered image mockup */}
          <div className="relative flex items-center justify-center min-h-[380px]">
            {/* Dashboard screenshot - main */}
            <div className="relative w-full rounded-xl overflow-hidden border border-border/60 shadow-2xl">
              <div className="flex items-center gap-1.5 bg-muted px-3 py-2 border-b border-border/50">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
                <span className="text-[10px] text-muted-foreground ml-2 font-mono"></span>
              </div>
              <Image
                src={jmpanelImg}
                alt="Jurnal Mengajar Dashboard"
                width={1440}
                height={800}
                className="w-full object-cover"
                priority
              />
            </div>

            {/* Mobile app screenshot - floating bottom-right */}
            <div className="absolute -bottom-6 -right-4 md:-right-8 w-28 md:w-36 rounded-2xl overflow-hidden border-2 border-border/60 shadow-2xl ring-4 ring-background">
              <Image
                src={jurnalmengajarkuImg}
                alt="JurnalMengajarku App"
                width={300}
                height={520}
                className="w-full object-cover"
                priority
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
