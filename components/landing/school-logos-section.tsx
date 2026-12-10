"use client";

import type { CSSProperties } from "react";
import Image from "next/image";

interface SchoolPartner {
  name: string;
  location: string;
  logo: string;
}

const ROW_ONE_SCHOOLS: SchoolPartner[] = [
  {
    name: "SMKN 1 Malang",
    location: "Kota Malang",
    logo: "/images/schools/smkn1malang.png"
  },
  {
    name: "SMKN 4 Malang",
    location: "Kota Malang",
    logo: "/images/schools/smkn4malang.png"
  },
  {
    name: "SMK Telkom Malang",
    location: "Kota Malang",
    logo: "/images/schools/smktelkom.png"
  },
  {
    name: "SMKN 9 Malang",
    location: "Kota Malang",
    logo: "/images/schools/smkn9malang.png"
  }
];

const ROW_TWO_SCHOOLS: SchoolPartner[] = [
  {
    name: "SMKN 11 Malang",
    location: "Kota Malang",
    logo: "/images/schools/smkn11malang.png"
  },
  {
    name: "SMKS PGRI 2 Malang",
    location: "Kota Malang",
    logo: "/images/schools/smkpgri2malang.webp"
  },
  {
    name: "SMKS Nasional Malang",
    location: "Kota Malang",
    logo: "/images/schools/smknasionalmalang.png"
  },
  {
    name: "SMKN 2 Singosari",
    location: "Kab. Malang",
    logo: "/images/schools/smkn2singosari_wiki.png"
  }
];

function SchoolLogoCard({ school }: { school: SchoolPartner }) {
  return (
    <div className="flex shrink-0 items-center gap-3.5 rounded-xl border border-border bg-card px-5 py-3.5 shadow-xs transition-colors hover:border-primary/40">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1 ring-1 ring-border/50">
        <Image
          src={school.logo}
          alt={`Logo ${school.name}`}
          width={36}
          height={36}
          className="h-8 w-8 object-contain"
        />
      </div>
      <div className="min-w-0">
        <p className="whitespace-nowrap text-sm font-semibold text-foreground">
          {school.name}
        </p>
        <span className="mt-1 inline-flex rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
          {school.location}
        </span>
      </div>
    </div>
  );
}

function MarqueeRow({
  items,
  reverse = false,
  duration = "38s"
}: {
  items: SchoolPartner[];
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
        className="flex w-max shrink-0 gap-4 animate-scroll group-hover:[animation-play-state:paused]"
      >
        {repeated.map((school, idx) => (
          <SchoolLogoCard key={`${school.name}-${idx}`} school={school} />
        ))}
      </div>
    </div>
  );
}

export function SchoolLogosSection() {
  return (
    <section className="border-b border-border/80 bg-background py-12 md:py-16 overflow-hidden">
      <div className="container mx-auto max-w-6xl px-4">
        <p className="mb-8 text-center text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Digunakan oleh Sekolah di Malang Raya
        </p>
      </div>

      <div className="relative mx-auto max-w-7xl space-y-4">
        {/* Edge fades */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-background to-transparent sm:w-28"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-background to-transparent sm:w-28"
        />

        <MarqueeRow items={ROW_ONE_SCHOOLS} duration="42s" />
        <MarqueeRow items={ROW_TWO_SCHOOLS} reverse duration="46s" />
      </div>
    </section>
  );
}
