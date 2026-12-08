"use client";

import { useState } from "react";
import { Monitor, Smartphone, Globe } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { PhoneFrame } from "@/components/landing/phone-frame";
import { DesktopFrame } from "@/components/landing/desktop-frame";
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
            Terintegrasi penuh mulai dari aplikasi guru di ponsel, portal web harian, hingga dashboard manajemen sekolah.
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
              className={`w-full text-left flex items-start gap-4 p-4 sm:p-5 rounded-2xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${activeTab === "mobile"
                ? "bg-card shadow-sm border border-border"
                : "hover:bg-card/60 border border-transparent"
                }`}
            >
              <div
                className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-xl transition-colors ${activeTab === "mobile"
                  ? "bg-primary text-primary-foreground"
                  : "bg-primary/10 text-primary"
                  }`}
              >
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-base sm:text-lg text-foreground mb-1">
                  Mobile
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
              className={`w-full text-left flex items-start gap-4 p-4 sm:p-5 rounded-2xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${activeTab === "web"
                ? "bg-card shadow-sm border border-border"
                : "hover:bg-card/60 border border-transparent"
                }`}
            >
              <div
                className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-xl transition-colors ${activeTab === "web"
                  ? "bg-primary text-primary-foreground"
                  : "bg-primary/10 text-primary"
                  }`}
              >
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-base sm:text-lg text-foreground mb-1">
                  Web Multiplatform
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
              className={`w-full text-left flex items-start gap-4 p-4 sm:p-5 rounded-2xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${activeTab === "panel"
                ? "bg-card shadow-sm border border-border"
                : "hover:bg-card/60 border border-transparent"
                }`}
            >
              <div
                className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-xl transition-colors ${activeTab === "panel"
                  ? "bg-primary text-primary-foreground"
                  : "bg-primary/10 text-primary"
                  }`}
              >
                <Monitor className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-base sm:text-lg text-foreground mb-1">
                  Dashboard Manajemen
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Kelola seluruh data guru, pantau rekap jurnal mengajar, serta atur langganan sekolah Anda melalui dashboard web ini.
                </p>
              </div>
            </button>
          </div>

          {/* Right: Dynamic Product Mockup with Smooth Motion */}
          <div className="lg:col-span-7 relative flex items-center justify-center min-h-[360px] md:min-h-[480px] w-full">
            <AnimatePresence mode="wait">
              {activeTab === "mobile" ? (
                <motion.div
                  key="mobile"
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.96 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  <PhoneFrame
                    src={jurnalmengajarkuImg}
                    alt="Mobile Screenshot"
                    priority
                    className="w-[230px] md:w-[260px]"
                  />
                </motion.div>
              ) : (
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 16, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.97 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full"
                >
                  <DesktopFrame
                    lightSrc={activeTab === "web" ? webjmLightImg : jmpanelLightImg}
                    darkSrc={activeTab === "web" ? webjmImg : jmpanelImg}
                    alt="Desktop Screenshot"
                    title={activeTab === "web" ? "Jurnal Mengajar Web" : "Dashboard Manajemen"}
                    url={activeTab === "web" ? "aplikasi.jurnalmengajar.com" : "jurnalmengajar.com"}
                    priority
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
