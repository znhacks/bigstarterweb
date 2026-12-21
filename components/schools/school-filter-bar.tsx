import Link from "next/link";
import { Search, X } from "lucide-react";
import {
  SCHOOL_CATEGORIES,
  type SchoolCategoryFilter
} from "@/lib/schools";

function buildHref(category: SchoolCategoryFilter, query: string) {
  const params = new URLSearchParams();

  if (category !== "semua") {
    params.set("jenjang", category);
  }

  if (query.trim()) {
    params.set("q", query.trim());
  }

  const search = params.toString();
  return search ? `/daftarsekolah?${search}` : "/daftarsekolah";
}

export function SchoolFilterBar({
  category,
  query,
  counts
}: {
  category: SchoolCategoryFilter;
  query: string;
  counts: Record<SchoolCategoryFilter, number>;
}) {
  return (
    <div className="sticky top-16 z-30 -mx-4 border-b border-border/80 bg-background/95 px-4 py-3 backdrop-blur">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Filter jenjang sekolah" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:pb-0">
          {SCHOOL_CATEGORIES.map((item) => {
            const isActive = category === item.id;

            return (
              <Link
                key={item.id}
                href={buildHref(item.id, query)}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "inline-flex shrink-0 items-center gap-2 rounded-lg bg-foreground px-3 py-1.5 text-sm font-semibold text-background transition-colors"
                    : "inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
                }
              >
                {item.label}
                <span
                  className={
                    isActive
                      ? "text-xs font-medium text-background/70"
                      : "text-xs font-medium text-muted-foreground/80"
                  }
                >
                  {counts[item.id]}
                </span>
              </Link>
            );
          })}
        </nav>

        <form action="/daftarsekolah" className="relative w-full lg:w-72">
          {category !== "semua" ? (
            <input type="hidden" name="jenjang" value={category} />
          ) : null}
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Cari sekolah, kota, atau jurusan"
            aria-label="Cari sekolah"
            className="h-9 w-full rounded-lg border border-border bg-card pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground/80 focus-visible:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query ? (
            <Link
              href={buildHref(category, "")}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </form>
      </div>
    </div>
  );
}
