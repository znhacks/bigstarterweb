"use client";

import React, { useEffect, useRef } from "react";

interface TurnstileWidgetProps {
  onSuccess: (token: string) => void;
  onError?: (error: string) => void;
  onExpire?: () => void;
  className?: string;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        params: {
          sitekey: string;
          callback: (token: string) => void;
          "error-callback"?: (error: string) => void;
          "expired-callback"?: () => void;
          theme?: "light" | "dark" | "auto";
        }
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
    onloadTurnstileCallback?: () => void;
  }
}

/**
 * Cloudflare Turnstile Client Widget
 * Me-render widget perlindungan bot deterministik secara otomatis.
 * Jika `NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY` tidak dikonfigurasi,
 * komponen tidak memblokir antarmuka dan secara aman memberikan dummy token untuk development.
 */
export function TurnstileWidget({
  onSuccess,
  onError,
  onExpire,
  className = ""
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const siteKey = process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY;

  useEffect(() => {
    // Mode Development / Tanpa Turnstile Site Key
    if (!siteKey) {
      onSuccess("XXXX.DUMMY.TOKEN.PASSED");
      return;
    }

    const scriptId = "cf-turnstile-script";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;

    const renderWidget = () => {
      if (window.turnstile && containerRef.current && !widgetIdRef.current) {
        try {
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: siteKey,
            callback: (token: string) => {
              onSuccess(token);
            },
            "error-callback": (err: string) => {
              onError?.(err);
            },
            "expired-callback": () => {
              onExpire?.();
            },
            theme: "auto"
          });
        } catch (e) {
          console.warn("[Turnstile] Render warning:", e);
        }
      }
    };

    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = () => {
        renderWidget();
      };
      document.head.appendChild(script);
    } else if (window.turnstile) {
      renderWidget();
    }

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore cleanup errors
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, onSuccess, onError, onExpire]);

  if (!siteKey) {
    return null;
  }

  return <div ref={containerRef} className={`my-2 flex justify-center ${className}`} />;
}
