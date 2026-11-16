"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";

export function LandingHeader({ isAuthenticated, dashboardUrl }: { isAuthenticated: boolean, dashboardUrl?: string }) {
  const t = useTranslations("landing");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 w-full z-50 border-b bg-background/95 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between relative">
        <div className="flex items-center gap-2">
          <Link href="/" className="font-bold text-xl tracking-tight">
            JM-Panel
          </Link>
        </div>
        
        {/* Desktop Navigation */}
        <nav className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-6 text-sm font-medium">
          <Link href="/#features" className="hover:text-primary transition-colors">
            {t("nav.features")}
          </Link>
          <Link href="/#pricing" className="hover:text-primary transition-colors">
            {t("nav.pricing")}
          </Link>
          <Link href="/about" className="hover:text-primary transition-colors">
            {t("nav.about")}
          </Link>
          <Link href="/contact" className="hover:text-primary transition-colors">
            Kontak
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-4">
          {!isAuthenticated && (
            <Link href="/login" className="hidden sm:inline-flex">
              <Button variant="ghost" size="sm">{t("nav.login")}</Button>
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
        <div className="md:hidden border-b bg-background px-4 py-4 space-y-3 shadow-lg">
          <div className="flex flex-col space-y-2 text-sm font-medium">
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
              href="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              {t("nav.about")}
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 rounded-md hover:bg-muted transition-colors"
            >
              Kontak
            </Link>
            {!isAuthenticated && (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-md text-primary font-semibold hover:bg-primary/10 transition-colors"
              >
                {t("nav.login")}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
