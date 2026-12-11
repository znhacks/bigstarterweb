import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SchoolMark } from "@/components/schools/school-mark";
import { getFeaturedSchools, getSchoolStats, type School } from "@/lib/schools";

function SchoolChip({ school }: { school: School }) {
  return (
    <Link
      href={`/pelanggan/${school.slug}`}
      className="flex shrink-0 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <SchoolMark school={school} size={36} className="rounded-lg" />
      <div className="min-w-0">
        <p className="whitespace-nowrap text-sm font-semibold text-foreground">{school.name}</p>
        <p className="mt-0.5 whitespace-nowrap text-[11px] text-muted-foreground">
          {school.level} · {school.city}
        </p>
      </div>
    </Link>
  );
}

function MarqueeRow({
  items,
  reverse = false,
  duration = "44s"
}: {
  items: School[];
  reverse?: boolean;
  duration?: string;
}) {
  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div className="group relative flex overflow-hidden">
      <div
        style={
          {
            "--animation-duration": duration,
            "--animation-direction": reverse ? "reverse" : "forwards"
          } as CSSProperties
        }
        className="flex w-max shrink-0 gap-3 animate-scroll group-hover:[animation-play-state:paused] motion-reduce:animate-none"
      >
        {repeated.map((school, index) => (
          <SchoolChip key={`${school.slug}-${index}`} school={school} />
        ))}
      </div>
    </div>
  );
}

export function SchoolLogosSection() {
  const featured = getFeaturedSchools();
  const stats = getSchoolStats();
  const splitAt = Math.ceil(featured.length / 2);
  const firstRow = featured.slice(0, splitAt);
  const secondRow = featured.slice(splitAt);

  return (
    <section className="overflow-hidden border-b border-border/80 bg-background py-12 md:py-16">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Dipercaya oleh {stats.total} sekolah &amp; madrasah
            </p>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Dari sekolah dasar di Kota Malang sampai SMK di Banyuwangi, jurnal mengajar guru
              tercatat di satu tempat.
            </p>
          </div>

          <Button
            asChild
            variant="outline"
            className="h-9 shrink-0 gap-2 self-start rounded-lg border-border bg-card px-4 text-sm font-semibold text-foreground shadow-none hover:bg-muted sm:self-auto"
          >
            <Link href="/pelanggan">
              Selengkapnya
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="relative mt-8 space-y-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-background to-transparent sm:w-28"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-background to-transparent sm:w-28"
        />

        <MarqueeRow items={firstRow} duration="52s" />
        <MarqueeRow items={secondRow} reverse duration="58s" />
      </div>
    </section>
  );
}
