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
      <div className="relative rounded-[2.4rem] bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 p-[8px] shadow-[0_28px_65px_-16px_rgba(15,23,42,0.40)] ring-1 ring-white/20 dark:from-slate-600 dark:via-slate-800 dark:to-slate-950 dark:shadow-[0_32px_80px_-15px_rgba(0,0,0,0.85)]">
        {/* Inner Screen Container (Grows naturally to image aspect ratio — ZERO CROP) */}
        <div className="overflow-hidden rounded-[1.95rem] bg-slate-950 ring-1 ring-black">
          {/* Top Speaker / Camera Bezel Bar (Above screenshot, never overlaps) */}
          <div
            aria-hidden="true"
            className="flex items-center justify-center bg-slate-950 py-2"
          >
            <div className="flex h-3.5 w-16 items-center justify-end rounded-full bg-slate-900 px-2 ring-1 ring-white/10">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-700 ring-1 ring-blue-400/30" />
            </div>
          </div>

          {/* Full Uncropped App Screen */}
          <div className="w-full bg-background">
            <Image
              src={src}
              alt={alt}
              priority={priority}
              className="block h-auto w-full"
            />
          </div>

          {/* Bottom Home Indicator Bezel (Below screenshot, never overlaps) */}
          <div
            aria-hidden="true"
            className="flex items-center justify-center bg-slate-950 py-2"
          >
            <span className="h-1 w-20 rounded-full bg-slate-600/70" />
          </div>
        </div>
      </div>
    </div>
  );
}
