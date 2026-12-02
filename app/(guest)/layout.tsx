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
    <div className="relative min-h-screen">
      <div className="absolute left-4 top-4 z-20">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-background/85 px-3 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm hover:bg-muted hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Beranda
        </Link>
      </div>
      <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
        <ThemeSwitch />
      </div>
      {children}
    </div>
  );
}
