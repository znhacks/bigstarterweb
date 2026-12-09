import type { Metadata } from "next";
import Link from "next/link";
import { getServerSession } from "@/lib/session";
import { getUserTenants } from "@/services/tenant";
import { constructMetadata } from "@/lib/metadata";
import { LandingHeader } from "@/components/landing/header";
import { LandingFooter } from "@/components/landing/footer";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = constructMetadata({
  title: "Tentang Jurnal Mengajar",
  description:
    "Kenali Jurnal Mengajar, tempat mencatat, merekap, dan memantau jurnal mengajar untuk guru dan sekolah di Indonesia."
});

const PRINCIPLES = [
  {
    title: "Ringan dipakai setiap hari",
    description:
      "Input jurnal dibuat singkat, baik di ponsel maupun web, agar pencatatan tidak menumpuk di akhir hari."
  },
  {
    title: "Satu data, banyak tampilan",
    description:
      "Aplikasi guru, jurnal web, dan dashboard sekolah membaca sumber yang sama. Tidak ada rekap ulang atau salinan yang berbeda."
  },
  {
    title: "Terbuka untuk sekolah",
    description:
      "Admin dan kepala sekolah dapat melihat aktivitas, kehadiran, dan rekap jam mengajar tanpa menunggu laporan manual."
  }
];

const PRODUCT_FACTS = [
  {
    label: "Dipakai oleh",
    value: "Guru, admin sekolah, dan kepala sekolah"
  },
  {
    label: "Masuk dari",
    value: "Versi web, aplikasi mobile dalam persiapan rilis"
  },
  {
    label: "Yang direkap",
    value: "Jam mengajar, kehadiran, dan aktivitas jurnal"
  }
];

const WHATSAPP_URL =
  "https://wa.me/6282230090067?text=Halo%2C%20saya%20ingin%20bertanya%20tentang%20Jurnal%20Mengajar.";

const APP_URL = "https://aplikasi.jurnalmengajar.com";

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
        {/* Pembuka */}
        <section className="border-b border-border/80 pt-28 pb-16 md:pt-36 md:pb-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-start">
              <div className="lg:col-span-7">
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.08] text-foreground">
                  Jurnal mengajar, rekap sekolah, satu sumber data.
                </h1>
                <p className="mt-6 text-lg md:text-xl text-muted-foreground leading-relaxed max-w-2xl">
                  Jurnal Mengajar menyatukan aplikasi guru dan dashboard sekolah. Guru mencatat
                  sekali, lalu admin dan kepala sekolah membaca rekapnya tanpa menyalin ulang.
                </p>

                <div className="mt-8 flex flex-col sm:flex-row gap-3">
                  <Button asChild className="h-11 px-5 rounded-lg font-semibold">
                    <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                      Tanya lewat WhatsApp
                    </a>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 px-5 rounded-lg border-border bg-card text-foreground hover:bg-muted shadow-none font-semibold"
                  >
                    <a href={APP_URL} target="_blank" rel="noopener noreferrer">
                      Buka aplikasi guru
                    </a>
                  </Button>
                </div>
              </div>

              <dl className="lg:col-span-5 lg:border-l lg:border-border lg:pl-10">
                {PRODUCT_FACTS.map((fact, index) => (
                  <div
                    key={fact.label}
                    className={index === 0 ? "pb-5" : "border-t border-border/80 py-5"}
                  >
                    <dt className="text-sm text-muted-foreground">{fact.label}</dt>
                    <dd className="mt-1 font-medium text-foreground leading-relaxed">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* Latar belakang */}
        <section className="border-b border-border/80 py-16 md:py-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
              <div className="lg:col-span-5">
                <h2 className="font-display text-2xl md:text-3xl lg:text-[2.1rem] font-extrabold tracking-tight leading-tight text-foreground">
                  Data kelas seharusnya tidak berakhir di tiga tempat berbeda.
                </h2>
              </div>

              <div className="lg:col-span-7 space-y-5 text-muted-foreground leading-relaxed">
                <p>
                  Setiap hari guru mencatat materi, kehadiran, dan aktivitas kelas. Catatan itu
                  penting untuk guru sendiri, tetapi juga dibutuhkan admin sekolah dan kepala
                  sekolah untuk melihat bagaimana pembelajaran berjalan.
                </p>
                <p>
                  Sayangnya, data sering tersebar di buku tulis, spreadsheet, dan aplikasi yang
                  tidak saling terhubung. Rekap pun dikerjakan berulang, dan kondisi kelas baru
                  terlihat setelah semuanya lewat.
                </p>
                <p>
                  Jurnal Mengajar menyatukan alur tersebut. Guru mencatat dari perangkat yang
                  paling nyaman; data yang sama langsung tersedia untuk rekap, pemantauan, dan
                  laporan di dashboard sekolah.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Prinsip */}
        <section className="bg-muted border-b border-border/80 py-16 md:py-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
              <div className="lg:col-span-4 lg:sticky lg:top-28 self-start">
                <h2 className="font-display text-2xl md:text-3xl font-extrabold tracking-tight leading-tight text-foreground">
                  Yang kami jaga di setiap keputusan produk.
                </h2>
              </div>

              <div className="lg:col-span-8">
                {PRINCIPLES.map((item, index) => (
                  <article
                    key={item.title}
                    className={
                      index === 0
                        ? "pb-8"
                        : "border-t border-border py-8"
                    }
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] gap-2 sm:gap-8">
                      <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Kontak */}
        <section className="bg-foreground text-background">
          <div className="container mx-auto px-4 max-w-6xl py-16 md:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-7">
                <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-background">
                  Mari mulai dari percakapan singkat.
                </h2>
                <p className="mt-4 text-background/75 text-base md:text-lg leading-relaxed max-w-2xl">
                  Ceritakan kebutuhan sekolah Anda, atau lihat langsung bagaimana jurnal harian
                  berubah menjadi rekap yang siap dipakai.
                </p>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:justify-end gap-3">
                <Button
                  asChild
                  className="h-11 px-5 rounded-lg bg-background text-foreground hover:bg-background/90 font-semibold"
                >
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                    Tanya lewat WhatsApp
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 px-5 rounded-lg border-background/30 bg-transparent text-background hover:bg-background/10 hover:text-background shadow-none font-semibold"
                >
                  <a href={APP_URL} target="_blank" rel="noopener noreferrer">
                    Buka aplikasi guru
                  </a>
                </Button>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-background/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-background/70">
              <p>Panduan penggunaan tersedia di tutorial.jurnalmengajar.com.</p>
              <Link
                href="/#features"
                className="text-background underline underline-offset-4 decoration-background/40 hover:decoration-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background rounded-sm"
              >
                Lihat fitur Jurnal Mengajar
              </Link>
            </div>
          </div>
        </section>
      </div>
      <LandingFooter />
    </main>
  );
}
