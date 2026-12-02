"use client";

import { useState } from "react";
import Image from "next/image";
import { Monitor, Smartphone, Globe } from "lucide-react";
import jmpanelImg from "@/assets/jmpanel.png";
import jmpanelLightImg from "@/assets/jmpanel_light.png";
import jurnalmengajarkuImg from "@/assets/jurnalmengajarku.png";
import webjmImg from "@/assets/webjm.png";
import webjmLightImg from "@/assets/webjm_light.png";

export function IntegrationSection() {
  const [activeTab, setActiveTab] = useState<"mobile" | "web" | "panel">("mobile");

  return (
    <section id="ecosystem" className="py-20 md:py-28 overflow-hidden bg-muted border-b border-border/80">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-14">
          <p className="text-xs font-semibold text-primary tracking-[0.18em] uppercase mb-3">
            Ekosistem Multiplatform
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight mb-4 text-foreground">
            Satu Ekosistem{" "}
            <a
              href="https://aplikasi.jurnalmengajar.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-secondary hover:text-primary transition-colors no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
            >
              Jurnal Mengajar
            </a>
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
            Terintegrasi penuh mulai dari aplikasi guru di ponsel, portal web harian, hingga panel manajemen sekolah.
          </p>
        </div>

        {/* Split layout: tabs left, visual right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Ordered Platform Tabs (1. Jurnal Mengajar -> 2. Jurnal Mengajar Web -> 3. Panel Manajemen) */}
          <div className="lg:col-span-5 space-y-3" role="tablist" aria-label="Pilihan Platform">
            {/* 1. Jurnal Mengajar (Aplikasi Mobile) */}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "mobile"}
              onClick={() => setActiveTab("mobile")}
              className={`w-full text-left flex items-start gap-4 p-4 sm:p-5 rounded-2xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                activeTab === "mobile"
                  ? "bg-card shadow-sm border border-border"
                  : "hover:bg-card/60 border border-transparent"
              }`}
            >
              <div
                className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-xl transition-colors ${
                  activeTab === "mobile"
                    ? "bg-primary text-primary-foreground"
                    : "bg-primary/10 text-primary"
                }`}
              >
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-base sm:text-lg text-foreground mb-1">
                  Jurnal Mengajar
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Guru dapat mengisi jurnal mengajar langsung dari aplikasi mobile dengan mudah, tanpa perlu repot dengan kertas.
                </p>
              </div>
            </button>

            {/* 2. Jurnal Mengajar Web */}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "web"}
              onClick={() => setActiveTab("web")}
              className={`w-full text-left flex items-start gap-4 p-4 sm:p-5 rounded-2xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                activeTab === "web"
                  ? "bg-card shadow-sm border border-border"
                  : "hover:bg-card/60 border border-transparent"
              }`}
            >
              <div
                className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-xl transition-colors ${
                  activeTab === "web"
                    ? "bg-primary text-primary-foreground"
                    : "bg-primary/10 text-primary"
                }`}
              >
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-base sm:text-lg text-foreground mb-1">
                  Jurnal Mengajar Web
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Tidak hanya mobile, kami juga menyediakan versi webnya. Lebih nyaman untuk mengisi jurnal melalui laptop Anda.
                </p>
              </div>
            </button>

            {/* 3. Panel Manajemen (Web ini) */}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "panel"}
              onClick={() => setActiveTab("panel")}
              className={`w-full text-left flex items-start gap-4 p-4 sm:p-5 rounded-2xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                activeTab === "panel"
                  ? "bg-card shadow-sm border border-border"
                  : "hover:bg-card/60 border border-transparent"
              }`}
            >
              <div
                className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-xl transition-colors ${
                  activeTab === "panel"
                    ? "bg-primary text-primary-foreground"
                    : "bg-primary/10 text-primary"
                }`}
              >
                <Monitor className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-base sm:text-lg text-foreground mb-1">
                  Panel Manajemen
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Kelola seluruh data guru, pantau rekap jurnal mengajar, serta atur langganan sekolah Anda melalui panel web ini.
                </p>
              </div>
            </button>
          </div>

          {/* Right: Dynamic Product Mockup */}
          <div className="lg:col-span-7 relative flex items-center justify-center min-h-[360px] md:min-h-[480px] w-full">
            {/* Desktop / Web Frame */}
            <div
              className={`absolute w-full rounded-2xl overflow-hidden border border-border shadow-[0_20px_50px_-20px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] bg-card transition-all duration-500 ease-in-out ${
                activeTab === "mobile"
                  ? "opacity-0 scale-95 pointer-events-none"
                  : "opacity-100 scale-100"
              }`}
            >
              <div className="flex items-center justify-between bg-muted/70 px-4 py-2.5 border-b border-border text-[11px] font-medium text-muted-foreground">
                <span className="truncate">
                  {activeTab === "web" ? "Jurnal Mengajar Web" : "Panel Manajemen"}
                </span>
                <span className="font-mono text-[10px] opacity-80">
                  {activeTab === "web" ? "aplikasi.jurnalmengajar.com" : "jurnalmengajar.com"}
                </span>
              </div>

              <div className="relative w-full aspect-video overflow-hidden">
                <Image
                  src={activeTab === "web" ? webjmLightImg : jmpanelLightImg}
                  alt="Desktop Screenshot (Light)"
                  fill
                  className="block dark:hidden object-cover object-top transition-opacity duration-300"
                  priority
                />
                <Image
                  src={activeTab === "web" ? webjmImg : jmpanelImg}
                  alt="Desktop Screenshot (Dark)"
                  fill
                  className="hidden dark:block object-cover object-top transition-opacity duration-300"
                  priority
                />
              </div>
            </div>

            {/* Mobile Phone Frame */}
            <div
              className={`absolute w-[230px] md:w-[270px] aspect-[9/16] rounded-[2rem] border-[7px] border-foreground/15 overflow-hidden shadow-[0_24px_60px_-15px_rgba(15,23,42,0.28)] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)] bg-card transition-all duration-500 ease-in-out ${
                activeTab === "mobile"
                  ? "opacity-100 scale-100"
                  : "opacity-0 scale-105 pointer-events-none z-[-1]"
              }`}
            >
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
