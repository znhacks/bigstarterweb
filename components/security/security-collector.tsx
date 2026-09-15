"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { toast } from "sonner";
import { ShieldCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SecurityCollector() {
  const pathname = usePathname();
  const [showPrompt, setShowPrompt] = useState(false);
  const [isDeniedInBrowser, setIsDeniedInBrowser] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Jangan tampilkan modal wajib ini di halaman publik sebelum login
  const isPublicPage =
    !pathname ||
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/privacy-policy") ||
    pathname.startsWith("/terms-of-service");

  useEffect(() => {
    // 1. Inisialisasi Device Fingerprint (100% Silent di background)
    const initFingerprint = async () => {
      try {
        const fp = await FingerprintJS.load();
        const result = await fp.get();
        const visitorId = result.visitorId;

        if (visitorId) {
          document.cookie = `jm_device_id=${encodeURIComponent(visitorId)}; path=/; max-age=31536000; SameSite=Lax`;
        }
      } catch (e) {
        console.warn("[Security] Failed to initialize device fingerprint:", e);
      }
    };

    initFingerprint();

    // 2. Evaluasi izin lokasi wajib untuk halaman aplikasi/dashboard
    if (isPublicPage) {
      setShowPrompt(false);
      return;
    }

    const verifyLocationStatus = async () => {
      if (typeof window === "undefined" || !("geolocation" in navigator)) return;

      // Cek apakah cookie lokasi sudah ada
      const hasGeoCookie = document.cookie.includes("jm_geo_lat=") && document.cookie.includes("jm_geo_lng=");

      try {
        if ("permissions" in navigator) {
          const status = await navigator.permissions.query({ name: "geolocation" as PermissionName });

          if (status.state === "granted") {
            // Sudah diizinkan, ambil koordinat langsung di background tanpa memunculkan modal
            capturePreciseLocation(false);
            setShowPrompt(false);
            return;
          } else if (status.state === "denied") {
            // Diblokir di browser
            setIsDeniedInBrowser(true);
            setShowPrompt(true);
            return;
          }
        }
      } catch {
        // Permissions query fallback
      }

      // Jika belum diizinkan atau cookie belum tersimpan
      if (!hasGeoCookie) {
        setShowPrompt(true);
      }
    };

    verifyLocationStatus();
  }, [pathname, isPublicPage]);

  const capturePreciseLocation = (isUserInitiated: boolean) => {
    if (!("geolocation" in navigator)) {
      toast.error("Browser Anda tidak mendukung layanan geolokasi.");
      return;
    }

    setIsLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        document.cookie = `jm_geo_lat=${lat}; path=/; max-age=86400; SameSite=Lax`;
        document.cookie = `jm_geo_lng=${lng}; path=/; max-age=86400; SameSite=Lax`;

        // Reverse Geocode nama wilayah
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
          // Abaikan
        }

        setIsLoading(false);
        setIsDeniedInBrowser(false);
        setShowPrompt(false);

        if (isUserInitiated) {
          toast.success("Verifikasi lokasi berhasil.", {
            description: "Sesi perangkat Anda telah diverifikasi secara aman."
          });
        }
      },
      (error) => {
        setIsLoading(false);
        // Error code 1 = PERMISSION_DENIED
        if (error.code === 1) {
          setIsDeniedInBrowser(true);
          setShowPrompt(true);
          toast.error("Izin lokasi wajib diaktifkan.", {
            description: "Silakan ubah pengaturan izin lokasi di browser Anda menjadi 'Allow'."
          });
        } else {
          toast.error("Gagal mendeteksi lokasi perangkat. Pastikan GPS/koneksi aktif.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 300000
      }
    );
  };

  if (!showPrompt || isPublicPage) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-background/80 backdrop-blur-md p-4 animate-in fade-in duration-300">
      <div className="max-w-md w-full rounded-2xl border bg-card p-6 shadow-2xl space-y-5 text-center">
        <div className="space-y-2">
          <h3 className="text-lg font-bold tracking-tight text-foreground">
            {isDeniedInBrowser
              ? "Izin Lokasi Diblokir di Browser"
              : "Verifikasi Keamanan"}
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {isDeniedInBrowser
              ? "Browser Anda memblokir akses lokasi. Demi perlindungan data sekolah, silakan klik ikon gembok / slider di samping alamat URL browser, ubah status Lokasi menjadi 'Izinkan' (Allow), lalu klik tombol Muat Ulang di bawah."
              : "Demi keamanan dan perlindungan data sekolah dari pembajakan jarak jauh, sistem mewajibkan verifikasi lokasi fisik perangkat sebelum Anda dapat mengakses panel ini."}
          </p>
        </div>

        <div className="pt-2">
          {isDeniedInBrowser ? (
            <Button
              className="w-full font-semibold gap-2"
              onClick={() => window.location.reload()}
            >
              <RefreshCw className="h-4 w-4" />
              Sudah Diizinkan, Muat Ulang Halaman
            </Button>
          ) : (
            <Button
              className="w-full font-semibold"
              onClick={() => capturePreciseLocation(true)}
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="inline-flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Memverifikasi Lokasi...
                </span>
              ) : (
                "Ya, saya setuju"
              )}
            </Button>
          )}
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground pt-1">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          <span>Enkripsi Keamanan JM-Panel</span>
        </div>
      </div>
    </div>
  );
}
