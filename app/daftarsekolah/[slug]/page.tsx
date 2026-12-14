import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { getServerSession } from "@/lib/session";
import { getUserTenants } from "@/services/tenant";
import { constructMetadata } from "@/lib/metadata";
import { siteConfig } from "@/config/site";
import { LandingHeader } from "@/components/landing/header";
import { LandingFooter } from "@/components/landing/footer";
import { SchoolCard } from "@/components/schools/school-card";
import { SchoolMark } from "@/components/schools/school-mark";
import { Button } from "@/components/ui/button";
import {
  SCHOOL_USAGE,
  getLevelLabel,
  getLevelParagraph,
  getRelatedSchools,
  getSchoolBySlug,
  getSchoolFacts,
  getSchoolLocation,
  type School
} from "@/lib/schools";

const WHATSAPP_URL =
  "https://wa.me/6282230090067?text=Halo%2C%20saya%20ingin%20bertanya%20tentang%20Jurnal%20Mengajar%20untuk%20sekolah%20kami.";

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const school = getSchoolBySlug(slug);

  if (!school) {
    return constructMetadata({ title: "Sekolah tidak ditemukan", noIndex: true });
  }

  return constructMetadata({
    title: school.name,
    description: `${school.summary} Profil ${school.name}, ${getSchoolLocation(school)}.`
  });
}

function getSchoolJsonLd(school: School) {
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: school.name,
    description: school.summary,
    url: `${siteConfig.url}/daftarsekolah/${school.slug}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: school.address ?? undefined,
      addressLocality: school.city,
      addressRegion: school.province ?? "Jawa Timur",
      postalCode: school.postalCode ?? undefined,
      addressCountry: "ID"
    }
  };
}

export default async function SchoolProfilePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const school = getSchoolBySlug(slug);

  if (!school) {
    notFound();
  }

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

  const facts = getSchoolFacts(school);
  const relatedSchools = getRelatedSchools(school, 3);

  return (
    <main className="landing-editorial flex min-h-screen flex-col bg-background text-foreground selection:bg-primary/15 selection:text-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(getSchoolJsonLd(school)) }}
      />

      <LandingHeader isAuthenticated={!!session} dashboardUrl={dashboardUrl} />

      <div className="flex-1">
        <section className="border-b border-border/80 pb-12 pt-28 md:pb-16 md:pt-36">
          <div className="container mx-auto max-w-6xl px-4">
            <Link
              href="/daftarsekolah"
              className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Daftar sekolah
            </Link>

            <div className="mt-7 flex flex-col gap-6 sm:flex-row sm:items-start">
              <SchoolMark school={school} size={88} className="rounded-2xl" />

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold text-foreground">
                    {school.level}
                  </span>
                  {school.status ? (
                    <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                      {school.status}
                    </span>
                  ) : null}
                  <span className="text-xs font-medium text-muted-foreground">
                    {getSchoolLocation(school)}
                  </span>
                </div>

                <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-foreground sm:text-4xl">
                  {school.name}
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
                  {school.summary}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-14 md:py-20">
          <div className="container mx-auto max-w-6xl px-4">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-7">
                <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground md:text-2xl">
                  Tentang sekolah
                </h2>
                <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground md:text-base">
                  <p>{school.description}</p>
                  <p>{getLevelParagraph(school.level)}</p>
                </div>

                {school.programs && school.programs.length > 0 ? (
                  <div className="mt-10">
                    <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground md:text-2xl">
                      Program keahlian
                    </h2>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {school.programs.map((program) => (
                        <li
                          key={program}
                          className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
                        >
                          {program}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              <aside className="lg:col-span-5">
                <div className="rounded-2xl border border-border bg-card p-6 lg:sticky lg:top-24">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Data sekolah
                  </h2>
                  <dl className="mt-4 divide-y divide-border/80">
                    {facts.map((fact) => (
                      <div
                        key={fact.label}
                        className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                      >
                        <dt className="shrink-0 text-xs text-muted-foreground">{fact.label}</dt>
                        <dd className="text-sm font-medium text-foreground sm:text-right">
                          {fact.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </aside>
            </div>
          </div>
        </section>

        <section className="border-y border-border/80 bg-muted">
          <div className="container mx-auto max-w-6xl px-4 py-14 md:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-4">
                <h2 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-foreground md:text-[1.7rem]">
                  Jurnal mengajar di {school.name}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  Alur yang dipakai guru dan admin sekolah setiap hari, tanpa mengubah kebiasaan
                  mengajar di kelas.
                </p>
              </div>

              <div className="lg:col-span-8">
                {SCHOOL_USAGE.map((item, index) => (
                  <article
                    key={item.title}
                    className={
                      index === 0
                        ? "flex gap-4 pb-6"
                        : "flex gap-4 border-t border-border py-6"
                    }
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-card text-[11px] font-semibold text-muted-foreground">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground md:text-base">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {relatedSchools.length > 0 ? (
          <section className="py-14 md:py-20">
            <div className="container mx-auto max-w-6xl px-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground md:text-[1.7rem]">
                    Sekolah lain di jenjang yang sama
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {getLevelLabel(school.level)} lain yang juga memakai Jurnal Mengajar.
                  </p>
                </div>
                <Link
                  href="/daftarsekolah"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
                >
                  Lihat semua
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {relatedSchools.map((item) => (
                  <SchoolCard key={item.slug} school={item} />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className="bg-foreground text-background">
          <div className="container mx-auto max-w-6xl px-4 py-14 md:py-20">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-7">
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-background md:text-3xl">
                  Ingin melihat alurnya di sekolah Anda?
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-background/75 md:text-base">
                  Kami bisa menyiapkan contoh jurnal, rekap jam mengajar, dan alur persetujuan
                  memakai data sekolah Anda sendiri.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
                <Button
                  asChild
                  className="h-11 rounded-lg bg-background px-5 font-semibold text-foreground hover:bg-background/90"
                >
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                    Tanya lewat WhatsApp
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 rounded-lg border-background/30 bg-transparent px-5 font-semibold text-background shadow-none hover:bg-background/10 hover:text-background"
                >
                  <Link href="/daftarsekolah">Kembali ke daftar</Link>
                </Button>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-background/15 pt-6 text-sm text-background/70">
              <span className="inline-flex items-center gap-2">
                <Check className="h-4 w-4" />
                Data sekolah dapat diperbarui kapan saja
              </span>
              <span className="inline-flex items-center gap-2">
                <Check className="h-4 w-4" />
                Profil ini bagian dari direktori sekolah Jurnal Mengajar
              </span>
            </div>
          </div>
        </section>
      </div>

      <LandingFooter />
    </main>
  );
}
