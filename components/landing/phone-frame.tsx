import type { ReactNode } from "react";
import Image, { type StaticImageData } from "next/image";

export function PhoneFrame({
  src,
  alt = "",
  priority = false,
  is3D = false,
  depthSide = "right",
  className = "w-[250px] sm:w-[276px]",
  children
}: {
  src?: StaticImageData;
  alt?: string;
  priority?: boolean;
  is3D?: boolean;
  depthSide?: "left" | "right";
  className?: string;
  children?: ReactNode;
}) {
  const depthOffset =
    depthSide === "left"
      ? "-translate-x-[6px] translate-y-[4px]"
      : "translate-x-[6px] translate-y-[4px]";

  return (
    <div className={`relative mx-auto select-none ${className}`}>
      {is3D && (
        <>
          {/* Contact Shadow Beneath Phone */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-3 inset-x-5 h-5 rounded-full bg-slate-950/35 blur-md dark:bg-black/70"
          />

          {/* 3D Extruded Back/Side Chassis Thickness */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 rounded-[2.5rem] bg-gradient-to-b from-slate-500 via-slate-700 to-slate-950 ring-1 ring-black/40 dark:from-slate-600 dark:via-slate-800 dark:to-black ${depthOffset}`}
          />
        </>
      )}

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
      <div
        className={
          is3D
            ? "relative rounded-[2.5rem] bg-gradient-to-br from-slate-400 via-slate-700 to-slate-900 p-[3px] shadow-[0_28px_60px_-14px_rgba(15,23,42,0.45)] ring-1 ring-white/25 dark:from-slate-500 dark:via-slate-700 dark:to-slate-950 dark:shadow-[0_32px_75px_-14px_rgba(0,0,0,0.85)]"
            : "relative rounded-[2.4rem] bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 p-[8px] shadow-[0_28px_65px_-16px_rgba(15,23,42,0.40)] ring-1 ring-white/20 dark:from-slate-600 dark:via-slate-800 dark:to-slate-950 dark:shadow-[0_32px_80px_-15px_rgba(0,0,0,0.85)]"
        }
      >
        {/* Inner Container */}
        <div
          className={
            is3D
              ? "relative rounded-[2.3rem] bg-slate-950 p-[6px] ring-1 ring-inset ring-white/15"
              : ""
          }
        >
          {/* Inner Screen Container (Grows naturally to image aspect ratio — ZERO CROP) */}
          <div className="relative overflow-hidden rounded-[1.95rem] bg-slate-950 ring-1 ring-black">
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
            <div className="w-full overflow-hidden bg-background">
              {children ??
                (src && (
                  <Image
                    src={src}
                    alt={alt}
                    priority={priority}
                    className="block h-auto w-full"
                  />
                ))}
            </div>

            {/* Bottom Home Indicator Bezel (Below screenshot, never overlaps) */}
            <div
              aria-hidden="true"
              className="flex items-center justify-center bg-slate-950 py-2"
            >
              <span className="h-1 w-20 rounded-full bg-slate-600/70" />
            </div>

            {is3D && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.03] to-white/[0.11]"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
