"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

export function LandingFooter() {
  const t = useTranslations("landing");

  return (
    <footer className="bg-muted py-12 border-t">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          <div>
            <h3 className="font-semibold mb-4 text-lg">Product</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="#features" className="hover:text-foreground">{t("nav.features")}</Link></li>
              <li><Link href="#pricing" className="hover:text-foreground">{t("nav.pricing")}</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-4 text-lg">Company</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="#" className="hover:text-foreground">{t("nav.about")}</Link></li>
              <li><Link href="#" className="hover:text-foreground">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-4 text-lg">Legal</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="#" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="#" className="hover:text-foreground">Terms of Service</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-2xl tracking-tight mb-4">Jurnal Mengajar</h3>
            <p className="text-muted-foreground text-sm">
              Solusi modern untuk pengelolaan administrasi sekolah.
            </p>
          </div>
        </div>
        <div className="pt-8 border-t text-center text-muted-foreground text-sm">
          &copy; {new Date().getFullYear()} Jurnal Mengajar. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
