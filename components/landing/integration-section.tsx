"use client";

import { useState } from "react";
import Image from "next/image";
import { Monitor, Smartphone, Globe } from "lucide-react";
import jmpanelImg from "@/assets/jmpanel.png";
import jurnalmengajarkuImg from "@/assets/jurnalmengajarku.png";
import webjmImg from "@/assets/webjm.png";

export function IntegrationSection() {
  const [activeTab, setActiveTab] = useState<"panel" | "mobile" | "web">("panel");

  const getImageSrc = () => {
    switch (activeTab) {
      case "panel":
        return jmpanelImg;
      case "mobile":
        return jurnalmengajarkuImg;
      case "web":
        return webjmImg;
      default:
        return jmpanelImg;
    }
  };

  return (
    <section className="py-20 md:py-32 overflow-hidden bg-muted/30">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <p className="text-xs font-semibold text-primary tracking-wider uppercase mb-3">
            Ekosistem Multiplatform
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">
            Hubungkan dengan{" "}
            <a
              href="https://jurnal-mengajar-ebcc6.web.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline underline-offset-4 decoration-primary/50 transition-all"
            >
              Jurnal Mengajar
            </a>
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Gunakan JM-Panel untuk mengontrol dan pantau jurnal mengajar guru dari mana saja dan kapan saja.
          </p>
        </div>

        {/* Split layout: text left, visual right */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left: Features list */}
          <div className="space-y-4" role="tablist" aria-label="Pilihan Platform">
            {/* Panel Manajemen */}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "panel"}
              onClick={() => setActiveTab("panel")}
              className={`w-full text-left flex items-start gap-4 p-4 rounded-2xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${activeTab === "panel" ? "bg-background shadow-md border border-border/50" : "hover:bg-muted/50 border border-transparent"
                }`}
            >
              <div className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-xl ${activeTab === "panel" ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
                } transition-colors`}>
                <Monitor className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Panel Manajemen</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Kelola seluruh data guru, jurnal mengajar, serta berlangganan untuk aplikasi Jurnal Mengajarku, dengan JM-Panel.
                </p>
              </div>
            </button>

            {/* Aplikasi Jurnal Mengajar (Mobile) */}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "mobile"}
              onClick={() => setActiveTab("mobile")}
              className={`w-full text-left flex items-start gap-4 p-4 rounded-2xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${activeTab === "mobile" ? "bg-background shadow-md border border-border/50" : "hover:bg-muted/50 border border-transparent"
                }`}
            >
              <div className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-xl ${activeTab === "mobile" ? "bg-blue-500 text-white" : "bg-blue-500/10 text-blue-500"
                } transition-colors`}>
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Aplikasi Jurnal Mengajar</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Guru dapat mengisi jurnal mengajar langsung dari aplikasi mobile dengan mudah, tanpa perlu repot dengan kertas.
                </p>
              </div>
            </button>

            {/* Web Jurnal Mengajar */}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "web"}
              onClick={() => setActiveTab("web")}
              className={`w-full text-left flex items-start gap-4 p-4 rounded-2xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${activeTab === "web" ? "bg-background shadow-md border border-border/50" : "hover:bg-muted/50 border border-transparent"
                }`}
            >
              <div className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-xl ${activeTab === "web" ? "bg-green-500 text-white" : "bg-green-500/10 text-green-500"
                } transition-colors`}>
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Web Jurnal Mengajar</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Tidak hanya mobile, kami juga menyediakan versi web nya. Lebih nyaman untuk mengisi jurnal melalui laptop anda.
                </p>
              </div>
            </button>
          </div>

          {/* Right: Dynamic image mockup */}
          <div className="relative flex items-center justify-center min-h-[380px] md:min-h-[500px] w-full">

            {/* Desktop / Browser Frame */}
            <div className={`absolute w-full rounded-xl overflow-hidden border border-border/60 shadow-2xl bg-muted/20 transition-all duration-500 ease-in-out ${activeTab === "mobile" ? "opacity-0 scale-95 pointer-events-none" : "opacity-100 scale-100"
              }`}>
              {/* Fake Browser/App Header */}
              <div className="flex items-center gap-1.5 bg-muted px-3 py-2 border-b border-border/50">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
              </div>

              <div className="relative w-full aspect-video overflow-hidden">
                <Image
                  src={activeTab === "web" ? webjmImg : jmpanelImg}
                  alt="Desktop Screenshot"
                  fill
                  className="object-cover object-top transition-opacity duration-300"
                  priority
                />
              </div>
            </div>

            {/* Mobile Phone Frame */}
            <div className={`absolute w-[240px] md:w-[280px] aspect-[9/16] rounded-[2rem] border-[8px] border-muted-foreground/20 overflow-hidden shadow-2xl bg-background transition-all duration-500 ease-in-out ${activeTab === "mobile" ? "opacity-100 scale-100" : "opacity-0 scale-105 pointer-events-none z-[-1]"
              }`}>
              <div className="relative w-full h-full">
                <Image
                  src={jurnalmengajarkuImg}
                  alt="Mobile Screenshot"
                  fill
                  className="object-cover object-top"
                  priority
                />
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
