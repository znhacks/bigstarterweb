import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, MapPin, School as SchoolIcon, Layers } from "lucide-react";
import { getServerSession } from "@/lib/session";
import { getUserTenants } from "@/services/tenant";
import { constructMetadata } from "@/lib/metadata";
import { LandingHeader } from "@/components/landing/header";
import { LandingFooter } from "@/components/landing/footer";
import { SchoolCard } from "@/components/schools/school-card";
import { SchoolFilterBar } from "@/components/schools/school-filter-bar";
import { Button } from "@/components/ui/button";
import {
  SCHOOL_CATEGORIES,
  filterSchools,
  getCategoryCounts,
  getSchoolStats,
  type SchoolCategoryFilter
} from "@/lib/schools";

export const metadata: Metadata = constructMetadata({
  title: "Daftar Sekolah",
  description:
    "Sekolah dasar, menengah, dan atas di Jawa Timur yang mencatat jurnal mengajar guru bersama Jurnal Mengajar."
});

const PAGE_SIZE = 12;

const WHATSAPP_URL =
  "https://wa.me/6282230090067?text=Halo%2C%20saya%20ingin%20bertanya%20tentang%20Jurnal%20Mengajar%20untuk%20sekolah%20kami.";

function buildPageHref(category: SchoolCategoryFilter, query: string, page: number) {
  const params = new URLSearchParams();

  if (category !== "semua") {
    params.set("jenjang", category);
  }

  if (query.trim()) {
    params.set("q", query.trim());
  }

  if (page > 1) {
    params.set("halaman", String(page));
  }

  const search = params.toString();
  return search ? `/daftarsekolah?${search}` : "/daftarsekolah";
}

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
}

export default async function SchoolsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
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

  const params = await searchParams;
  const rawCategory = readParam(params.jenjang);
  const category = (SCHOOL_CATEGORIES.some((item) => item.id === rawCategory)
    ? rawCategory
    : "semua") as SchoolCategoryFilter;
  const query = readParam(params.q);

  const schools = filterSchools({ category, query });
  const counts = getCategoryCounts();
  const stats = getSchoolStats();

  const totalPages = Math.max(1, Math.ceil(schools.length / PAGE_SIZE));
  const requestedPage = Number.parseInt(readParam(params.halaman), 10);
  const page = Math.min(Math.max(1, Number.isNaN(requestedPage) ? 1 : requestedPage), totalPages);
  const startIndex = (page - 1) * PAGE_SIZE;
  const visibleSchools = schools.slice(startIndex, startIndex + PAGE_SIZE);
  const activeCategory = SCHOOL_CATEGORIES.find((item) => item.id === category);

  return (
    <main className="landing-editorial flex min-h-screen flex-col bg-background text-foreground selection:bg-primary/15 selection:text-primary">
      <LandingHeader isAuthenticated={!!session} dashboardUrl={dashboardUrl} />

      <div className="flex-1">
        <section className="border-b border-border/80 pb-12 pt-28 md:pb-16 md:pt-36">
          <div className="container mx-auto max-w-6xl px-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Daftar sekolah
            </p>
            <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[3rem]">
              Sekolah yang mencatat jurnal mengajar di satu tempat.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
              Dari sekolah dasar di Kota Malang sampai SMK di Banyuwangi. Pilih jenjang yang ingin
              dilihat, lalu buka profil sekolah untuk membaca cara mereka memakai Jurnal Mengajar.
            </p>

            <dl className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
              <div className="flex items-center gap-3 bg-card px-5 py-4">
                <SchoolIcon className="h-4 w-4 text-primary" />
                <div>
                  <dt className="text-xs text-muted-foreground">Sekolah terdaftar</dt>
                  <dd className="text-lg font-semibold text-foreground">{stats.total}</dd>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-card px-5 py-4">
                <MapPin className="h-4 w-4 text-primary" />
                <div>
                  <dt className="text-xs text-muted-foreground">Kota &amp; kabupaten</dt>
                  <dd className="text-lg font-semibold text-foreground">{stats.cities}</dd>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-card px-5 py-4">
                <Layers className="h-4 w-4 text-primary" />
                <div>
                  <dt className="text-xs text-muted-foreground">Jenjang pendidikan</dt>
                  <dd className="text-lg font-semibold text-foreground">{stats.levels}</dd>
                </div>
              </div>
            </dl>
          </div>
        </section>

        <section className="pb-16 md:pb-24">
          <div className="container mx-auto max-w-6xl px-4">
            <SchoolFilterBar category={category} query={query} counts={counts} />

            <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                {schools.length === 0 ? (
                  "Tidak ada sekolah yang cocok dengan pencarian ini."
                ) : (
                  <>
                    Menampilkan{" "}
                    <span className="font-medium text-foreground">
                      {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, schools.length)}
                    </span>{" "}
                    dari <span className="font-medium text-foreground">{schools.length}</span> sekolah
                    {activeCategory && activeCategory.id !== "semua"
                      ? ` pada jenjang ${activeCategory.label.toLowerCase()}`
                      : ""}
                  </>
                )}
              </p>
              {query ? (
                <p className="text-sm text-muted-foreground">
                  Pencarian: <span className="font-medium text-foreground">“{query}”</span>
                </p>
              ) : null}
            </div>

            {visibleSchools.length > 0 ? (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleSchools.map((school) => (
                  <SchoolCard key={school.slug} school={school} />
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
                <p className="text-sm text-muted-foreground">
                  Coba kata kunci lain, atau kembali ke seluruh daftar sekolah.
                </p>
                <Button asChild variant="outline" className="mt-5 h-9 rounded-lg border-border bg-card font-semibold shadow-none">
                  <Link href="/daftarsekolah">Lihat semua sekolah</Link>
                </Button>
              </div>
            )}

            {totalPages > 1 ? (
              <nav
                aria-label="Navigasi halaman sekolah"
                className="mt-10 flex items-center justify-between gap-4 border-t border-border/80 pt-6"
              >
                {page > 1 ? (
                  <Link
                    href={buildPageHref(category, query, page - 1)}
                    className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Sebelumnya
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground/40">
                    <ArrowLeft className="h-4 w-4" />
                    Sebelumnya
                  </span>
                )}

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                    <Link
                      key={pageNumber}
                      href={buildPageHref(category, query, pageNumber)}
                      aria-current={pageNumber === page ? "page" : undefined}
                      className={
                        pageNumber === page
                          ? "flex h-8 min-w-8 items-center justify-center rounded-md bg-foreground px-2 text-sm font-semibold text-background"
                          : "flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      }
                    >
                      {pageNumber}
                    </Link>
                  ))}
                </div>

                {page < totalPages ? (
                  <Link
                    href={buildPageHref(category, query, page + 1)}
                    className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Berikutnya
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground/40">
                    Berikutnya
                    <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </nav>
            ) : null}
          </div>
        </section>

        <section className="bg-muted border-y border-border/80">
          <div className="container mx-auto max-w-6xl px-4 py-14 md:py-16">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
                  Sekolah Anda belum ada di daftar?
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
                  Ceritakan jumlah guru dan jenjang yang Anda kelola. Kami bantu menyiapkan alur
                  jurnal yang sesuai sebelum tahun ajaran berjalan.
                </p>
              </div>
              <Button asChild className="h-11 shrink-0 rounded-lg px-5 font-semibold">
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                  Tanya lewat WhatsApp
                </a>
              </Button>
            </div>
          </div>
        </section>
      </div>

      <LandingFooter />
    </main>
  );
}
