import type { NextConfig } from "next";
import { config } from "dotenv";
import createNextIntlPlugin from "next-intl/plugin";

config();

const isProduction = process.env.NODE_ENV === "production";

const getHostname = (url?: string) => {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
};

const supabaseHost = getHostname(process.env.NEXT_PUBLIC_SUPABASE_URL);
const jmSupabaseHost = getHostname(process.env.NEXT_PUBLIC_JURNALMENGAJAR_SUPABASE_URL);
const extraSupabaseHosts = Array.from(
  new Set([supabaseHost, jmSupabaseHost].filter((h): h is string => Boolean(h)))
);
const extraSupabaseHttps = extraSupabaseHosts.map((h) => `https://${h}`).join(" ");
const extraSupabaseConnect = extraSupabaseHosts
  .map((h) => `https://${h} wss://${h}`)
  .join(" ");

const cspDirectives = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${!isProduction ? "'unsafe-eval'" : ""} ${extraSupabaseHttps} https://*.supabase.co https://api.stripe.com https://app.midtrans.com https://api.xendit.co https://api-m.paypal.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  `img-src 'self' data: blob: ${extraSupabaseHttps} https://*.supabase.co https://lh3.googleusercontent.com https://avatars.githubusercontent.com https://images.unsplash.com https://*.public.blob.vercel-storage.com https://archive.org`,
  `connect-src 'self' ${extraSupabaseConnect || "https://*.supabase.co wss://*.supabase.co"} ${!isProduction ? "ws://localhost:* ws://127.0.0.1:* http://localhost:* http://127.0.0.1:*" : ""} https://api.stripe.com https://app.midtrans.com https://api.xendit.co https://api-m.paypal.com`,
  "font-src 'self' data: https://fonts.gstatic.com",
  "frame-src 'self' https://checkout.stripe.com https://app.midtrans.com https://api.xendit.co https://www.paypal.com https://*.paypal.com https://*.paddle.com https://*.lemonsqueezy.com",
  "media-src 'self' https:",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "report-uri /api/csp-report"
].filter(Boolean).join("; ");

const securityHeaders = [
  {
    key: isProduction ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only",
    value: cspDirectives
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN"
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff"
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin"
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self)"
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains; preload"
  },
  {
    key: "X-DNS-Prefetch-Control",
    value: "on"
  }
];

const nextConfig: NextConfig = {
  compress: true,
  async redirects() {
    return [
      {
        source: "/pelanggan",
        destination: "/daftarsekolah",
        permanent: true
      },
      {
        source: "/pelanggan/:path*",
        destination: "/daftarsekolah/:path*",
        permanent: true
      }
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders
      }
    ];
  },
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "@radix-ui/react-icons",
      "date-fns",
      "recharts",
      "framer-motion",
      "motion",
      "@radix-ui/react-avatar",
      "@radix-ui/react-dialog",
      "@radix-ui/react-dropdown-menu",
      "@radix-ui/react-popover",
      "@radix-ui/react-tooltip",
      "@radix-ui/react-select"
    ]
  },
  turbopack: {
    root: __dirname
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost"
      },
      ...extraSupabaseHosts.map((hostname) => ({
        protocol: "https" as const,
        hostname
      })),
      {
        protocol: "https",
        hostname: "*.supabase.co"
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com"
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com"
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com"
      },
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com"
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com"
      },
      {
        protocol: "https",
        hostname: "archive.org"
      }
    ]
  }
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
