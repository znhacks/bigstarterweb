"use client";

import { useEffect, useState, useTransition, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { ShieldCheck, ShieldAlert, Loader2, MapPin, RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function VerifySecurityContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextTarget = searchParams.get("next") ? decodeURIComponent(searchParams.get("next")!) : "/";

  const [status, setStatus] = useState<"checking" | "requesting" | "denied" | "success">("checking");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const initVerification = async () => {
    setStatus("requesting");
    setErrorMessage(null);

    // 1. Ekstrak & Set Device Fingerprint
    try {
      const fp = await FingerprintJS.load();
      const result = await fp.get();
      if (result.visitorId) {
        document.cookie = `jm_device_id=${encodeURIComponent(result.visitorId)}; path=/; max-age=31536000; SameSite=Lax`;
      }
    } catch (e) {
      console.warn("[VerifySecurity] Device fingerprint fallback:", e);
    }

    // 2. Evaluasi Geolocation
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setStatus("denied");
      setErrorMessage("Browser atau perangkat ini tidak mendukung layanan GPS/Geolokasi.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        document.cookie = `jm_geo_lat=${lat}; path=/; max-age=86400; SameSite=Lax`;
        document.cookie = `jm_geo_lng=${lng}; path=/; max-age=86400; SameSite=Lax`;

        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=id`
          );
          if (res.ok) {
            const data = await res.json();
            const city = data.city || data.locality || data.principalSubdivision || "";
            const region = data.principalSubdivision || "";
            if (city) {
              document.cookie = `jm_geo_city=${encodeURIComponent(city)}; path=/; max-age=86400; SameSite=Lax`;
            }
            if (region) {
              document.cookie = `jm_geo_region=${encodeURIComponent(region)}; path=/; max-age=86400; SameSite=Lax`;
            }
          }
        } catch {
          // Non-blocking
        }

        setStatus("success");
        // Gunakan hard navigation (window.location.replace) agar parent layout (AuthLayout)
        // ter-render ulang secara utuh bersama SidebarProvider, AppSidebar, dan Header/Drawer,
        // serta memastikan cookie GPS terkirim langsung ke server.
        window.location.replace(nextTarget);
      },
      (err) => {
        setStatus("denied");
        if (err.code === 1) {
          setErrorMessage("Izin lokasi diblokir oleh browser. Klik ikon gembok di bilah alamat browser Anda dan ubah izin Lokasi menjadi 'Izinkan'.");
        } else if (err.code === 2) {
          setErrorMessage("Sinyal lokasi tidak tersedia atau GPS mati. Pastikan layanan lokasi perangkat Anda aktif.");
        } else {
          setErrorMessage("Waktu permintaan lokasi habis. Silakan coba lagi.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  };

  const handleContinueWithIpEstimate = () => {
    // Fallback aman agar user sah tidak terkunci
    document.cookie = `jm_geo_lat=0; path=/; max-age=14400; SameSite=Lax`;
    document.cookie = `jm_geo_lng=0; path=/; max-age=14400; SameSite=Lax`;
    document.cookie = `jm_geo_verified=IP_ESTIMATE; path=/; max-age=14400; SameSite=Lax`;

    setStatus("success");
    window.location.replace(nextTarget);
  };

  useEffect(() => {
    initVerification();
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-muted/20 w-full">
      <Card className="w-full max-w-md shadow-xl border-border">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            {status === "checking" || status === "requesting" ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : status === "success" ? (
              <ShieldCheck className="h-9 w-9 text-emerald-600 animate-in zoom-in" />
            ) : (
              <ShieldAlert className="h-9 w-9 text-amber-500 animate-in shake" />
            )}
          </div>
          <CardTitle className="text-xl font-bold">
            Verifikasi Keamanan Akses
          </CardTitle>
          <CardDescription className="text-sm">
            Sistem Keamanan Terpusat JM-Panel
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 text-center">
          {status === "requesting" && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Memeriksa integritas perangkat dan meminta konfirmasi lokasi presisi Anda...
              </p>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium dark:bg-blue-950/50 dark:text-blue-300">
                <MapPin className="h-3.5 w-3.5 animate-pulse" />
                Pilih &quot;Izinkan / Allow&quot; pada popup browser
              </div>
            </div>
          )}

          {status === "success" && (
            <div className="space-y-2">
              <p className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                Sesi dan lokasi Anda terverifikasi dengan aman. Mengalihkan ke aplikasi...
              </p>
              <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
            </div>
          )}

          {status === "denied" && (
            <div className="space-y-3 text-left bg-destructive/5 border border-destructive/20 rounded-lg p-3.5">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                <div className="text-xs text-muted-foreground space-y-1">
                  <span className="font-semibold text-foreground block">
                    Izin Lokasi Belum Aktif
                  </span>
                  <p>{errorMessage}</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col gap-2 pt-2">
          {status === "denied" && (
            <>
              <Button
                onClick={initVerification}
                className="w-full gap-2 font-medium"
                disabled={isPending}
              >
                <RefreshCw className="h-4 w-4" />
                Coba Verifikasi Ulang
              </Button>

              <Button
                variant="ghost"
                onClick={handleContinueWithIpEstimate}
                className="w-full text-xs text-muted-foreground hover:text-foreground"
                disabled={isPending}
              >
                Lanjutkan dengan Estimasi Jaringan (Akses Terbatas)
              </Button>
            </>
          )}

          <div className="pt-2 text-center w-full">
            <Badge variant="outline" className="text-[11px] font-normal text-muted-foreground">
              Proteksi Multi-Tenant & Anti-Spoofing
            </Badge>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function VerifySecurityPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <VerifySecurityContent />
    </Suspense>
  );
}
