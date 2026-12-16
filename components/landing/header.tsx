"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Menu, X, Settings, ChevronDown } from "lucide-react";
import ThemeSwitch from "@/components/layout/header/theme-switch";
import { VideoDemoDialog } from "@/components/landing/video-demo-dialog";
import { cn } from "@/lib/utils";
import logoJurnalTeksImg from "@/assets/logo-jurnal-mengajar-teks.png";
import logoJurnalTeksLightImg from "@/assets/logo-jurnal-mengajar-teks-light.png";

type NavItem = {
  label: string;
  description?: string;
  href?: string;
  external?: boolean;
  onSelect?: () => void;
};

function NavMenuItem({ item }: { item: NavItem }) {
  const content = (
    <>
      <span className="block font-medium text-foreground">{item.label}</span>
      {item.description && (
        <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
          {item.description}
        </span>
      )}
    </>
  );

  const itemClass =
    "block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none";

  if (item.onSelect) {
    return (
      <button type="button" onClick={item.onSelect} className={itemClass}>
        {content}
      </button>
    );
  }

  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" className={itemClass}>
        {content}
      </a>
    );
  }

  return (
    <Link href={item.href ?? "/"} className={itemClass}>
      {content}
    </Link>
  );
}

function NavMenu({ label, items }: { label: string; items: NavItem[] }) {
  return (
    <div className="group relative">
      <button
        type="button"
        aria-haspopup="true"
        className="inline-flex items-center gap-1 rounded-md transition-colors hover:text-foreground group-focus-within:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      >
        {label}
        <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />
      </button>
      <div className="invisible absolute left-0 top-full z-50 pt-3 opacity-0 transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        <div className="w-60 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg">
          {items.map((item) => (
            <NavMenuItem key={item.label} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function LandingHeader({ isAuthenticated, dashboardUrl }: { isAuthenticated: boolean, dashboardUrl?: string }) {
  const t = useTranslations("landing");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);

  const productItems: NavItem[] = [
    {
      label: "Semua Fitur",
      description: "Kelola jurnal, absensi, dan laporan",
      href: "/#features",
    },
    {
      label: "Screenshot",
      description: "Lihat tampilan aplikasi",
      href: "/#screenshots",
    },
    {
      label: "Video Demo",
      description: "Simak alur penggunaan",
      onSelect: () => setVideoOpen(true),
    },
  ];

  const helpItems: NavItem[] = [
    {
      label: "Panduan",
      description: "Petunjuk penggunaan aplikasi",
      href: "https://tutorial.jurnalmengajar.com",
      external: true,
    },
    {
      label: "FAQ",
      description: "Pertanyaan yang sering diajukan",
      href: "/#faq",
    },
  ];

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
        <nav className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-7 text-sm font-medium text-muted-foreground">
          <NavMenu label={t("nav.features")} items={productItems} />
          <Link href="/#pricing" className="hover:text-foreground transition-colors">
            {t("nav.pricing")}
          </Link>
          <Link href="/daftarsekolah" className="hover:text-foreground transition-colors">
            {t("nav.schools")}
          </Link>
          <NavMenu label="Bantuan" items={helpItems} />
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
        <div className="md:hidden border-b border-border bg-background px-4 py-4 shadow-lg">
          <div className="flex flex-col text-sm font-medium">
            <p className="px-3 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
              {t("nav.features")}
            </p>
            <Link
              href="/#features"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              Semua Fitur
            </Link>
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
              href="/#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              {t("nav.pricing")}
            </Link>

            <p className="mt-3 px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
              {t("nav.schools")}
            </p>
            <Link
              href="/daftarsekolah"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              Sekolah Pengguna
            </Link>

            <p className="mt-3 px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
              Bantuan
            </p>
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
              href="/#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              FAQ
            </Link>

            <p className="mt-3 px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
              {t("nav.about")}
            </p>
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
                className="py-2.5 px-3 rounded-md bg-primary text-primary-foreground text-center font-semibold mt-4"
              >
                Login
              </Link>
            ) : (
              <Link
                href={dashboardUrl || "/create-tenant"}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-3 rounded-md bg-primary text-primary-foreground text-center font-semibold mt-4"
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
