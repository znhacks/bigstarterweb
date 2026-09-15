// app/layout.tsx
import React from "react";
import { cookies } from "next/headers";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "next-themes";
import GoogleAnalyticsInit from "@/lib/ga";
import { fontVariables } from "@/lib/fonts";
import NextTopLoader from "nextjs-toploader";
import Script from "next/script";
import "./globals.css";
import { ActiveThemeProvider } from "@/components/active-theme";
import { DEFAULT_THEME } from "@/lib/themes";
import { Toaster } from "@/components/ui/sonner";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { constructMetadata } from "@/lib/metadata";
import { DirectionProvider } from "@/components/ui/direction";
import { SessionProvider } from "@/components/providers/session-provider";
import { SchoolProvider } from "@/components/providers/school-provider";
import { getLocaleMeta, getFontVariable } from "@/config/i18n-culture";
import { SecurityCollector } from "@/components/security/security-collector";

export const metadata = constructMetadata();

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const locale = await getLocale();
  const messages = await getMessages();

  // Ambil metadata & variabel font dinamis dari Single Source of Truth
  const meta = getLocaleMeta(locale);
  const fontVar = getFontVariable(meta.font);
  const dir = meta.dir;

  const themeSettings = {
    preset: (cookieStore.get("theme_preset")?.value ?? DEFAULT_THEME.preset) as any,
    scale: (cookieStore.get("theme_scale")?.value ?? DEFAULT_THEME.scale) as any,
    radius: (cookieStore.get("theme_radius")?.value ?? DEFAULT_THEME.radius) as any,
    contentLayout: (cookieStore.get("theme_content_layout")?.value ??
      DEFAULT_THEME.contentLayout) as any
  };

  const bodyAttributes = Object.fromEntries(
    Object.entries(themeSettings)
      .filter(([_, value]) => value)
      .map(([key, value]) => [`data-theme-${key.replace(/([A-Z])/g, "-$1").toLowerCase()}`, value])
  );

  return (
    <html lang={locale} suppressHydrationWarning dir={dir}>
      <head>
        <Script
          src="https://bigstarter.vercel.app/iframe-listener.js"
          strategy="afterInteractive"
        />
      </head>
      <body
        suppressHydrationWarning
        className={cn("bg-background group/layout font-sans", fontVariables)}
        style={
          {
            "--text-family": fontVar,
            "--display-family": fontVar
          } as React.CSSProperties
        }
        {...bodyAttributes}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange>
          <ActiveThemeProvider initialTheme={themeSettings}>
            <NextIntlClientProvider locale={locale} messages={messages}>
              <DirectionProvider dir={dir}>
                <SessionProvider>
                  <SchoolProvider>{children}</SchoolProvider>
                </SessionProvider>
              </DirectionProvider>
            </NextIntlClientProvider>
            <Toaster position="top-center" richColors />
            <NextTopLoader color="var(--primary)" showSpinner={false} height={2} shadow-sm="none" />
            <SecurityCollector />
            {process.env.NODE_ENV === "production" ? <GoogleAnalyticsInit /> : null}
          </ActiveThemeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
