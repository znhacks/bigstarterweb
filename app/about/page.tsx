import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { getServerSession } from "@/lib/session";
import { getUserTenants } from "@/services/tenant";
import { constructMetadata } from "@/lib/metadata";
import { LandingHeader } from "@/components/landing/header";
import { LandingFooter } from "@/components/landing/footer";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = constructMetadata({
  title: "Tentang Jurnal Mengajar",
  description:
    "Kenali Jurnal Mengajar — platform pencatatan, rekapitulasi, dan pemantauan jurnal mengajar untuk guru dan sekolah di Indonesia."
});

const PRINCIPLES = [
  {
    number: "01",
    title: "Ringan dipakai setiap hari",
    description:
      "Input jurnal dibuat singkat, baik di ponsel maupun web, agar pencatatan tidak menjadi pekerjaan tambahan di akhir hari."
  },
  {
    number: "02",
    title: "Satu data, banyak tampilan",
    description:
      "Aplikasi guru, jurnal web, dan dashboard manajemen membaca sumber data yang sama. Tidak ada rekap ulang atau salinan yang berbeda."
  },
  {
    number: "03",
    title: "Transparan untuk sekolah",
    description:
      "Admin dan kepala sekolah dapat melihat aktivitas, kehadiran, dan rekap jam mengajar secara langsung tanpa menunggu laporan manual."
  }
];

const WHATSAPP_URL =
  "https://wa.me/6282230090067?text=Halo%2C%20saya%20ingin%20bertanya%20tentang%20Jurnal%20Mengajar.";

export default async function AboutPage() {
  const session = await getServerSession();
  let dashboardUrl = "/create-tenant";

  if (session) {
    if (session.user.isSuperadmin) {
      dashboardUrl = "/superadmin/dashboard";
    } else {
      const tenants = await getUserTenants();
      if (tenants && tenants.length > 0) {
        dashboardUrl = `/${tenants[0].tenant.slug}/dashboard`;
      }
    }
  }

  return (
    <main className="landing-editorial min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/15 selection:text-primary">
      <LandingHeader isAuthenticated={!!session} dashboardUrl={dashboardUrl} />
      <div className="flex-1">
        {/* Hero */}
        <section className="border-b border-border/80 pt-28 pb-16 md:pt-36 md:pb-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-end">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-3">
                  Tentang Kami
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.08] text-foreground mb-6">
                  Tentang Jurnal Mengajar
                </h1>
                <p className="text-lg md:text-xl text-muted-foreground leading-relaxed max-w-2xl">
                  Kami membangun satu tempat untuk mencatat, memantau, dan memahami aktivitas
                  belajar mengajar — dari jurnal harian guru hingga rekap di tingkat sekolah.
                </p>
              </div>

              <div className="lg:col-span-5 lg:pl-10 lg:border-l border-border">
                <p className="font-display text-xl md:text-2xl font-semibold leading-snug text-foreground">
                  “Administrasi mudah, Pembelajaran teratur.”
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Latar belakang */}
        <section className="border-b border-border/80 py-16 md:py-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
              <div className="lg:col-span-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-3">
                  Latar Belakang
                </p>
                <h2 className="font-display text-2xl md:text-3xl font-extrabold tracking-tight leading-tight text-foreground">
                  Satu jurnal, banyak pihak yang membutuhkannya.
                </h2>
              </div>

              <div className="lg:col-span-8 space-y-5 text-muted-foreground leading-relaxed">
                <p>
                  Setiap hari guru mencatat materi, kehadiran, dan aktivitas kelas. Catatan itu
                  penting untuk guru sendiri, tetapi juga dibutuhkan admin sekolah dan kepala
                  sekolah untuk melihat bagaimana pembelajaran berjalan.
                </p>
                <p>
                  Sayangnya, data sering tersebar di buku tulis, spreadsheet, dan aplikasi yang
                  tidak saling terhubung. Akibatnya rekap dikerjakan berulang, dan kondisi kelas
                  baru terlihat setelah semuanya lewat.
                </p>
                <p>
                  Jurnal Mengajar menyatukan alur tersebut. Guru mencatat sekali dari perangkat
                  yang paling nyaman; data yang sama langsung tersedia untuk rekap, pemantauan,
                  dan laporan di dashboard sekolah.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Prinsip */}
        <section className="bg-muted border-b border-border/80 py-16 md:py-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="max-w-2xl mb-12 md:mb-14">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-3">
                Prinsip
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
                Yang kami jaga di setiap keputusan produk.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-10 gap-y-10">
              {PRINCIPLES.map((item) => (
                <div key={item.number} className="border-t border-border pt-6">
                  <span className="font-mono text-xs font-semibold text-primary">
                    {item.number}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Kontak */}
        <section className="bg-slate-950 text-white">
          <div className="container mx-auto px-4 max-w-6xl py-16 md:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300 mb-3">
                  Hubungi Kami
                </p>
                <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-4">
                  Mari mulai dari percakapan singkat.
                </h2>
                <p className="text-slate-300 text-base md:text-lg leading-relaxed max-w-2xl">
                  Ceritakan kebutuhan sekolah Anda, atau lihat langsung bagaimana jurnal harian
                  berubah menjadi rekap yang siap dipakai.
                </p>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:justify-end gap-3">
                <Button
                  asChild
                  className="h-11 px-5 rounded-lg bg-white text-slate-950 hover:bg-slate-100 font-semibold"
                >
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 px-5 rounded-lg border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white shadow-none font-semibold"
                >
                  <a
                    href="https://aplikasi.jurnalmengajar.com"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Buka Aplikasi
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-white/10 text-sm text-slate-400">
              Ingin melihat fitur lebih dulu?{" "}
              <Link
                href="/#features"
                className="text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-sm"
              >
                Jelajahi fitur Jurnal Mengajar
              </Link>
              .
            </div>
          </div>
        </section>
      </div>
      <LandingFooter />
    </main>
  );
}
