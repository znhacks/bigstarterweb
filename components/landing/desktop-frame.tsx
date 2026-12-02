import Image, { type StaticImageData } from "next/image";

export function DesktopFrame({
  lightSrc,
  darkSrc,
  alt,
  title,
  url,
  priority = false
}: {
  lightSrc: StaticImageData;
  darkSrc: StaticImageData;
  alt: string;
  title: string;
  url: string;
  priority?: boolean;
}) {
  return (
    <div className="relative mx-auto w-full select-none">
      {/* Laptop / Desktop Display Lid */}
      <div className="relative rounded-t-2xl bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 p-2 sm:p-3 shadow-[0_24px_60px_-18px_rgba(15,23,42,0.35)] ring-1 ring-white/15 dark:from-slate-600 dark:via-slate-800 dark:to-slate-950 dark:shadow-[0_28px_70px_-18px_rgba(0,0,0,0.85)]">
        {/* Top Webcam Dot */}
        <div className="mb-1.5 flex justify-center">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-slate-500 ring-1 ring-white/10"
          />
        </div>

        {/* Inner Screen */}
        <div className="overflow-hidden rounded-lg border border-black/40 bg-card">
          {/* Browser Header Bar */}
          <div className="flex items-center justify-between border-b border-border bg-muted/80 px-3.5 py-2 text-[11px] font-medium text-muted-foreground">
            <span className="truncate">{title}</span>
            <span className="rounded bg-background/80 px-2 py-0.5 font-mono text-[10px] opacity-85 border border-border/60">
              {url}
            </span>
          </div>

          {/* Screen Viewport */}
          <div className="relative aspect-video w-full overflow-hidden bg-background">
            <Image
              src={lightSrc}
              alt={`${alt} (Light)`}
              fill
              priority={priority}
              className="block dark:hidden object-cover object-top transition-opacity duration-300"
            />
            <Image
              src={darkSrc}
              alt={`${alt} (Dark)`}
              fill
              priority={priority}
              className="hidden dark:block object-cover object-top transition-opacity duration-300"
            />
          </div>
        </div>
      </div>

      {/* Laptop Metallic Base Lip */}
      <div className="relative mx-auto h-3 sm:h-3.5 w-[103%] -ml-[1.5%] rounded-b-xl bg-gradient-to-b from-slate-300 via-slate-400 to-slate-500 shadow-md dark:from-slate-600 dark:via-slate-700 dark:to-slate-800">
        <div
          aria-hidden="true"
          className="mx-auto h-1 w-16 sm:w-24 rounded-b-md bg-slate-500/40 dark:bg-slate-950/60"
        />
      </div>
    </div>
  );
}
