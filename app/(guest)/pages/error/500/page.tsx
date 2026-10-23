import Link from "next/link";
import { generateMeta } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { ArrowRight, RotateCw } from "lucide-react";

export async function generateMetadata() {
  return generateMeta({
    title: "500 - Terjadi Gangguan Server",
    description: "Terjadi kesalahan internal pada server. Silakan coba beberapa saat lagi.",
    canonical: "/pages/error/500"
  });
}

export default function Page() {
  const t = useTranslations("guest.error.500");
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-xl space-y-6 text-center">
        <div className="border border-destructive/20 bg-destructive/5 rounded-2xl p-8 sm:p-12">
          <div className="text-destructive mb-2 text-7xl font-extrabold tracking-tight sm:text-8xl">
            {t("500")}
          </div>
          <h1 className="text-foreground text-xl font-semibold sm:text-2xl">{t("title")}</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Sistem kami mendeteksi kendala saat memproses permintaan Anda.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button asChild variant="default" size="lg">
            <Link href="/">
              Kembali ke Beranda
              <ArrowRight className="ms-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

