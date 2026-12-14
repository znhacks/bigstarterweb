"use client";

import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { VideoDemoDialog } from "@/components/landing/video-demo-dialog";
import logoJurnalTeksImg from "@/assets/logo-jurnal-mengajar-teks.png";
import logoJurnalTeksLightImg from "@/assets/logo-jurnal-mengajar-teks-light.png";

export function LandingFooter() {
  const t = useTranslations("landing");

  return (
    <footer className="bg-muted border-t border-border py-14">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 mb-12">
          {/* Brand Note */}
          <div className="md:col-span-5 space-y-3">
            <Link href="/" className="inline-flex items-center">
              <Image
                src={logoJurnalTeksImg}
                alt="Jurnal Mengajar"
                className="h-8 w-auto object-contain dark:hidden"
              />
              <Image
                src={logoJurnalTeksLightImg}
                alt="Jurnal Mengajar"
                className="hidden h-8 w-auto object-contain dark:block"
              />
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
              Platform pengelolaan, rekapitulasi, dan pemantauan jurnal mengajar guru untuk sekolah modern di Indonesia.
            </p>
          </div>

          {/* Link Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-4">
                Produk
              </h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li>
                  <VideoDemoDialog>
                    <button type="button" className="hover:text-foreground transition-colors">
                      Video Demo
                    </button>
                  </VideoDemoDialog>
                </li>
                <li>
                  <Link href="/#features" className="hover:text-foreground transition-colors">
                    {t("nav.features")}
                  </Link>
                </li>
                <li>
                  <Link href="/#pricing" className="hover:text-foreground transition-colors">
                    {t("nav.pricing")}
                  </Link>
                </li>
                <li>
                  <a
                    href="https://aplikasi.jurnalmengajar.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-foreground transition-colors inline-flex items-center gap-1"
                  >
                    Aplikasi Web
                  </a>
                </li>
                <li>
                  <a
                    href="https://tutorial.jurnalmengajar.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-foreground transition-colors inline-flex items-center gap-1"
                  >
                    Panduan
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-4">
                Perusahaan
              </h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li>
                  <Link href="/about" className="hover:text-foreground transition-colors">
                    {t("nav.about")}
                  </Link>
                </li>
                <li>
                  <Link href="/daftarsekolah" className="hover:text-foreground transition-colors">
                    {t("nav.schools")}
                  </Link>
                </li>
                <li>
                  <a
                    href="https://wa.me/6282230090067?text=Halo%2C%20saya%20ingin%20bertanya%20tentang%20Jurnal%20Mengajar."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-foreground transition-colors inline-flex items-center gap-1"
                  >
                    Kontak
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-4">
                Legal
              </h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li>
                  <Link href="/privacy-policy" className="hover:text-foreground transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-of-service" className="hover:text-foreground transition-colors">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-border/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-muted-foreground text-xs">
          <span>&copy; {new Date().getFullYear()} JurnalMengajar.com</span>
          <span> </span>
        </div>
      </div>
    </footer>
  );
}
