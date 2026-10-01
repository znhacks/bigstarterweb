"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { ShieldAlert, Loader2 } from "lucide-react";
import { billingConfig } from "@/config/payment";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getTenantSubscriptionStatusAction } from "@/app/actions/tenant";

export function SubscriptionGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const params = useParams();
  const tenantSlug = (params as any)?.tenant_slug as string | undefined;

  const [status, setStatus] = useState<"loading" | "ok" | "denied">(
    billingConfig.requireActiveSubscription ? "loading" : "ok"
  );

  useEffect(() => {
    if (!billingConfig.requireActiveSubscription) {
      setStatus("ok");
      return;
    }

    // Izinkan akses ke halaman billing, pricing, dan pengaturan organisasi agar user bisa melakukan pembelian/perpanjangan
    if (
      pathname.includes("/billing") ||
      pathname.includes("/pricing") ||
      pathname.includes("/organization")
    ) {
      setStatus("ok");
      return;
    }

    if (!tenantSlug) {
      setStatus("ok");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await getTenantSubscriptionStatusAction(tenantSlug);
        if (cancelled) return;

        if (res.isActive) {
          setStatus("ok");
        } else {
          setStatus("denied");
        }
      } catch (err) {
        console.error("Subscription guard check error:", err);
        if (!cancelled) setStatus("ok");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pathname, tenantSlug]);

  if (status === "ok") return <>{children}</>;

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="text-muted-foreground h-6 w-6 animate-spin" />
      </div>
    );
  }

  const billingUrl = tenantSlug ? `/${tenantSlug}/billing` : "/organization/billing";

  return (
    <div className="mx-auto flex min-h-[75vh] w-full max-w-lg items-center justify-center px-4 py-12">
      <Card className="border-amber-500/30 bg-card shadow-lg">
        <CardContent className="flex flex-col items-center space-y-4 p-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
            <ShieldAlert className="h-8 w-8 animate-pulse" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Masa Aktif / Trial Telah Berakhir
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Masa aktif gratis untuk organisasi ini telah habis. Untuk melanjutkan akses ke dashboard dan seluruh fitur, silakan pilih paket langganan.
            </p>
          </div>
          <div className="w-full pt-2 flex flex-col gap-2">
            <Button asChild className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold">
              <Link href={billingUrl}>Pilih Paket & Berlangganan</Link>
            </Button>
            <Button asChild variant="outline" className="w-full text-xs">
              <Link href="/dashboard">Ganti Organisasi / Kembali</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
