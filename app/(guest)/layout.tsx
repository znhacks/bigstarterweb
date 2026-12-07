import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ThemeSwitch from "@/components/layout/header/theme-switch";

export default function GuestLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="flex items-center justify-between px-4 pt-4 sm:pointer-events-none sm:absolute sm:inset-x-0 sm:top-0 sm:z-20 sm:p-4">
        <Link
          href="/"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-background/85 px-3 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm hover:bg-muted hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Beranda
        </Link>
        <div className="pointer-events-auto flex items-center gap-2">
          <ThemeSwitch />
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-center">{children}</div>
    </div>
  );
}
