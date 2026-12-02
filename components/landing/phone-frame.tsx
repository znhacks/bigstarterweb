import Image, { type StaticImageData } from "next/image";

export function PhoneFrame({
  src,
  alt,
  priority = false,
  className = "w-[250px] sm:w-[276px]"
}: {
  src: StaticImageData;
  alt: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative mx-auto select-none ${className}`}>
      {/* Hardware Side Buttons */}
      <span
        aria-hidden="true"
        className="absolute -left-[3px] top-24 h-8 w-[3px] rounded-l-sm bg-slate-600 dark:bg-slate-500"
      />
      <span
        aria-hidden="true"
        className="absolute -left-[3px] top-36 h-12 w-[3px] rounded-l-sm bg-slate-600 dark:bg-slate-500"
      />
      <span
        aria-hidden="true"
        className="absolute -right-[3px] top-28 h-14 w-[3px] rounded-r-sm bg-slate-600 dark:bg-slate-500"
      />

      {/* Outer Phone Chassis */}
      <div className="relative rounded-[2.75rem] bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 p-[9px] shadow-[0_30px_70px_-15px_rgba(15,23,42,0.42)] ring-1 ring-white/20 dark:from-slate-600 dark:via-slate-800 dark:to-slate-950 dark:shadow-[0_32px_80px_-15px_rgba(0,0,0,0.85)]">
        {/* Inner Black Glass Bezel */}
        <div className="relative aspect-[9/19.2] w-full overflow-hidden rounded-[2.15rem] bg-slate-950 ring-1 ring-black">
          {/* Dynamic Island / Camera Notch */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-2.5 z-20 flex h-[18px] w-[76px] -translate-x-1/2 items-center justify-end rounded-full bg-black px-2 ring-1 ring-white/10"
          >
            <span className="h-2 w-2 rounded-full bg-slate-800 ring-1 ring-blue-400/30" />
          </div>

          {/* App Screen */}
          <div className="relative h-full w-full overflow-hidden bg-background">
            <Image
              src={src}
              alt={alt}
              fill
              priority={priority}
              className="object-cover object-top"
            />
          </div>

          {/* Bottom Home Indicator */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 left-1/2 z-20 h-1 w-24 -translate-x-1/2 rounded-full bg-foreground/25"
          />
        </div>
      </div>
    </div>
  );
}
