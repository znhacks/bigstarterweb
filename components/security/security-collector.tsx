"use client";

import { useEffect } from "react";
import FingerprintJS from "@fingerprintjs/fingerprintjs";

/**
 * SecurityCollector: Komponen silent background.
 * 1. Menginisialisasi Device Fingerprint secara senyap ke cookie jm_device_id.
 * 2. Menyinkronkan koordinat GPS di background jika izin sudah diberikan di browser.
 * Verifikasi & pencegatan akses ditangani secara otoritatif oleh Middleware & /verify-security.
 */
export function SecurityCollector() {
  useEffect(() => {
    // 1. Silent Device Fingerprint Initialization
    const initFingerprint = async () => {
      try {
        const fp = await FingerprintJS.load();
        const result = await fp.get();
        const visitorId = result.visitorId;

        if (visitorId) {
          document.cookie = `jm_device_id=${encodeURIComponent(visitorId)}; path=/; max-age=31536000; SameSite=Lax`;
        }
      } catch (e) {
        console.warn("[SecurityCollector] Failed to initialize device fingerprint:", e);
      }
    };

    initFingerprint();

    // 2. Silent Location Keepalive (hanya jika izin browser sudah GRANTED)
    const refreshLocationIfGranted = async () => {
      if (typeof window === "undefined" || !("geolocation" in navigator)) return;

      try {
        if ("permissions" in navigator) {
          const status = await navigator.permissions.query({ name: "geolocation" as PermissionName });
          if (status.state === "granted") {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;
                document.cookie = `jm_geo_lat=${lat}; path=/; max-age=86400; SameSite=Lax`;
                document.cookie = `jm_geo_lng=${lng}; path=/; max-age=86400; SameSite=Lax`;
              },
              () => {},
              { maximumAge: 300000, timeout: 5000 }
            );
          }
        }
      } catch {
        // Permissions query fallback
      }
    };

    refreshLocationIfGranted();
  }, []);

  // Tidak merender UI apapun agar tidak ada modal yang menimpa dashboard
  return null;
}
