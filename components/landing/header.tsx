"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Menu, X, Settings } from "lucide-react";
import ThemeSwitch from "@/components/layout/header/theme-switch";
import { VideoDemoDialog } from "@/components/landing/video-demo-dialog";
import logoJurnalTeksImg from "@/assets/logo-jurnal-mengajar-teks.png";
import logoJurnalTeksLightImg from "@/assets/logo-jurnal-mengajar-teks-light.png";

export function LandingHeader({ isAuthenticated, dashboardUrl }: { isAuthenticated: boolean, dashboardUrl?: string }) {
  const t = useTranslations("landing");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);

  return (
    <header className="fixed top-0 w-full z-50 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="container mx-auto px-4 max-w-6xl h-16 flex items-center justify-between relative">
        <div className="flex items-center">
          <Link
            href="/"
            className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Jurnal Mengajar"
          >
            <Image
              src={logoJurnalTeksImg}
              alt="Jurnal Mengajar"
              className="h-8 w-auto object-contain dark:hidden"
              priority
            />
            <Image
              src={logoJurnalTeksLightImg}
              alt="Jurnal Mengajar"
              className="hidden h-8 w-auto object-contain dark:block"
              priority
            />
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-6 text-sm font-medium text-muted-foreground">
          <button
            type="button"
            onClick={() => setVideoOpen(true)}
            className="hover:text-foreground transition-colors"
          >
            Video Demo
          </button>
          <Link href="/#screenshots" className="hover:text-foreground transition-colors">
            Screenshot
          </Link>
          <Link href="/#features" className="hover:text-foreground transition-colors">
            {t("nav.features")}
          </Link>
          <Link href="/#pricing" className="hover:text-foreground transition-colors">
            {t("nav.pricing")}
          </Link>
          <Link href="/#faq" className="hover:text-foreground transition-colors">
            FAQ
          </Link>
          <Link href="/pelanggan" className="hover:text-foreground transition-colors">
            {t("nav.schools")}
          </Link>
          <a
            href="https://tutorial.jurnalmengajar.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors"
          >
            Panduan
          </a>
          <Link href="/about" className="hover:text-foreground transition-colors">
            {t("nav.about")}
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeSwitch />
          {!isAuthenticated ? (
            <Link href="/login" className="hidden sm:inline-flex">
              <Button variant="outline" size="sm" className="px-4 font-semibold border-border bg-card text-foreground hover:bg-muted shadow-none gap-1.5">
                <Settings className="h-3.5 w-3.5" />
                Login
              </Button>
            </Link>
          ) : (
            <Link href={dashboardUrl || "/create-tenant"} className="hidden sm:inline-flex">
              <Button variant="outline" size="sm" className="px-4 font-semibold border-border bg-card text-foreground hover:bg-muted shadow-none">
                {t("nav.dashboard")}
              </Button>
            </Link>
          )}

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Buka menu navigasi"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-border bg-background px-4 py-4 space-y-3 shadow-lg">
          <div className="flex flex-col space-y-1.5 text-sm font-medium">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setVideoOpen(true);
              }}
              className="text-left py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              Video Demo
            </button>
            <Link
              href="/#screenshots"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              Screenshot
            </Link>
            <Link
              href="/#features"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              {t("nav.features")}
            </Link>
            <Link
              href="/#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              {t("nav.pricing")}
            </Link>
            <Link
              href="/#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              FAQ
            </Link>
            <Link
              href="/pelanggan"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              {t("nav.schools")}
            </Link>
            <a
              href="https://tutorial.jurnalmengajar.com"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              Panduan
            </a>
            <Link
              href="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              {t("nav.about")}
            </Link>
            <a
              href="https://wa.me/6282230090067?text=Halo%2C%20saya%20ingin%20bertanya%20tentang%20Jurnal%20Mengajar."
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              Kontak
            </a>
            {!isAuthenticated ? (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-3 rounded-md bg-primary text-primary-foreground text-center font-semibold mt-2"
              >
                Login
              </Link>
            ) : (
              <Link
                href={dashboardUrl || "/create-tenant"}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-3 rounded-md bg-primary text-primary-foreground text-center font-semibold mt-2"
              >
                {t("nav.dashboard")}
              </Link>
            )}
          </div>
        </div>
      )}

      <VideoDemoDialog open={videoOpen} onOpenChange={setVideoOpen} />
    </header>
  );
}
