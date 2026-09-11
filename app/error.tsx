"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function RootError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Root page error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-4">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Ada kendala teknis
        </h2>
        <p className="text-muted-foreground text-sm">
          Maaf, halaman ini tidak dapat dimuat dengan sempurna saat ini.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Button onClick={() => reset()} variant="default">
            Coba Lagi
          </Button>
          <Button onClick={() => window.location.assign("/")} variant="outline">
            Beranda
          </Button>
        </div>
      </div>
    </div>
  );
}
