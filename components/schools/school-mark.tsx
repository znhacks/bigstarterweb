import { cn } from "@/lib/utils";
import { getSchoolMonogram, type School, type SchoolCategory } from "@/lib/schools";
import { SchoolLogo } from "@/components/schools/school-logo";

const CATEGORY_TONE: Record<SchoolCategory, string> = {
  dasar:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200",
  menengah:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-200",
  atas: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-200",
  lainnya:
    "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-500/25 dark:bg-violet-500/10 dark:text-violet-200"
};

function SchoolMonogram({
  school,
  size,
  className
}: {
  school: School;
  size: number;
  className?: string;
}) {
  const { main, tag } = getSchoolMonogram(school);

  return (
    <div
      role="img"
      aria-label={`Penanda ${school.name}`}
      className={cn(
        "flex shrink-0 flex-col items-center justify-center rounded-xl border",
        CATEGORY_TONE[school.category],
        className
      )}
      style={{ width: size, height: size }}
    >
      <span
        className="font-display leading-none tracking-tight"
        style={{ fontSize: main.length > 2 ? size * 0.26 : size * 0.34 }}
      >
        {main}
      </span>
      <span
        className="mt-1 font-semibold uppercase leading-none tracking-[0.12em] opacity-70"
        style={{ fontSize: Math.max(8, size * 0.13) }}
      >
        {tag}
      </span>
    </div>
  );
}

export function SchoolMark({
  school,
  size = 52,
  className
}: {
  school: School;
  size?: number;
  className?: string;
}) {
  if (school.logo) {
    return (
      <SchoolLogo
        src={school.logo}
        alt={`Logo ${school.name}`}
        size={size}
        className={className}
        fallback={<SchoolMonogram school={school} size={size} className={className} />}
      />
    );
  }

  return <SchoolMonogram school={school} size={size} className={className} />;
}
