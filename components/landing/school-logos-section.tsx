import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SchoolMark } from "@/components/schools/school-mark";
import { getFeaturedSchools, getSchoolStats, type School } from "@/lib/schools";

function SchoolChip({ school, duplicate = false }: { school: School; duplicate?: boolean }) {
  return (
    <Link
      href={`/daftarsekolah/${school.slug}`}
      tabIndex={duplicate ? -1 : undefined}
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
  duration = "26s"
}: {
  items: School[];
  reverse?: boolean;
  duration?: string;
}) {
  return (
    <div className="marquee-group">
      <div
        style={
          {
            "--animation-duration": duration,
            "--animation-direction": reverse ? "reverse" : "forwards"
          } as CSSProperties
        }
        className="marquee-track gap-3"
      >
        {[0, 1].map((copy) => (
          <div
            key={copy}
            aria-hidden={copy === 1 || undefined}
            className="flex shrink-0 gap-3"
          >
            {items.map((school) => (
              <SchoolChip key={`${school.slug}-${copy}`} school={school} duplicate={copy === 1} />
            ))}
          </div>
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
        <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Dipercaya oleh 50+ sekolah
        </p>

        <div className="relative mt-8 flex flex-col gap-3 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-background to-transparent sm:w-20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-background to-transparent sm:w-20"
          />

          <MarqueeRow items={firstRow} duration="26s" />
          <MarqueeRow items={secondRow} reverse duration="29s" />
        </div>

        <div className="mt-8 flex justify-center">
          <Button
            asChild
            variant="outline"
            className="h-9 shrink-0 gap-2 rounded-lg border-border bg-card px-4 text-sm font-semibold text-foreground shadow-none hover:bg-muted"
          >
            <Link href="/daftarsekolah">
              Selengkapnya
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
