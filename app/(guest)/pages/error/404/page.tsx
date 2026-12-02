import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { generateMeta } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

export async function generateMetadata() {
  return generateMeta({
    title: "404 - Halaman Tidak Ditemukan",
    description: "Halaman yang Anda tuju tidak ditemukan di portal Jurnal Mengajar.",
    canonical: "/pages/error/404"
  });
}

export default function Page() {
  const t = useTranslations("guest.error.404");
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-xl space-y-6 text-center">
        <div className="bg-muted/40 border border-border/80 rounded-2xl p-8 sm:p-12">
          <div className="text-primary mb-2 text-7xl font-extrabold tracking-tight sm:text-8xl">
            {t("404")}
          </div>
          <h1 className="text-foreground text-xl font-semibold sm:text-2xl">{t("title")}</h1>
        </div>

        <div className="flex justify-center">
          <Button asChild variant="outline" size="lg" className="group">
            <Link href="/">
              {t("backhome")}
              <ArrowRight className="rtl:-scale-x-100" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
