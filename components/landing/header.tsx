"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function LandingHeader({ isAuthenticated, dashboardUrl }: { isAuthenticated: boolean, dashboardUrl?: string }) {
  const t = useTranslations("landing");

  return (
    <header className="fixed top-0 w-full z-50 border-b bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between relative">
        <div className="flex items-center gap-2">
          <Link href="/" className="font-bold text-xl tracking-tight">
            Jurnal Mengajar
          </Link>
        </div>
        
        <nav className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-6 text-sm font-medium">
          <Link href="#features" className="hover:text-primary transition-colors">
            {t("nav.features")}
          </Link>
          <Link href="#pricing" className="hover:text-primary transition-colors">
            {t("nav.pricing")}
          </Link>
        </nav>

        <div className="flex items-center gap-4">
          {!isAuthenticated && (
            <Link href="/login">
              <Button variant="ghost">{t("nav.login")}</Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
