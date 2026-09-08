"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

export function LandingFooter() {
  const t = useTranslations("landing");

  return (
    <footer className="bg-muted py-12 border-t">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-12 max-w-3xl mx-auto text-center">
          <div>
            <h3 className="font-semibold mb-4 text-lg">Product</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="/#features" className="hover:text-foreground">{t("nav.features")}</Link></li>
              <li><Link href="/#pricing" className="hover:text-foreground">{t("nav.pricing")}</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-4 text-lg">Company</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="/about" className="hover:text-foreground">{t("nav.about")}</Link></li>
              <li><button onClick={() => toast("Fitur kontak masih dalam tahap development.")} className="hover:text-foreground">Contact</button></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-4 text-lg">Legal</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="/privacy-policy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="/terms-of-service" className="hover:text-foreground">Terms of Service</Link></li>
            </ul>
          </div>
        </div>
        <div className="pt-8 border-t text-center text-muted-foreground text-sm">
          &copy; {new Date().getFullYear()} Jurnal Mengajar. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
