import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SchoolMark } from "@/components/schools/school-mark";
import { getSchoolLocation, type School } from "@/lib/schools";

export function SchoolCard({ school }: { school: School }) {
  return (
    <article className="group relative flex flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40 focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/20">
      <div className="flex items-start justify-between gap-3">
        <SchoolMark school={school} size={52} />
        <div className="flex flex-col items-end gap-1">
          <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
            {school.level}
          </span>
          {school.status ? (
            <span className="text-[11px] text-muted-foreground">{school.status}</span>
          ) : null}
        </div>
      </div>

      <h3 className="mt-4 text-[15px] font-semibold leading-snug text-foreground">
        <Link
          href={`/daftarsekolah/${school.slug}`}
          className="rounded-sm outline-none after:absolute after:inset-0 after:rounded-2xl"
        >
          {school.name}
        </Link>
      </h3>

      <p className="mt-1 text-xs text-muted-foreground">{getSchoolLocation(school)}</p>

      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
        {school.summary}
      </p>

      <span className="mt-5 flex items-center gap-1.5 border-t border-border/80 pt-3 text-xs font-semibold text-primary">
        Lihat profil
        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
    </article>
  );
}
