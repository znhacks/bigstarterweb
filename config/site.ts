const rawUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const formattedUrl =
  rawUrl.startsWith("http://") || rawUrl.startsWith("https://")
    ? rawUrl
    : `https://${rawUrl}`;

export const siteConfig = {
  name: "Jurnal Mengajar",
  description: "Dashboard Manajemen & Monitoring Jurnal Mengajar Sekolah.",
  url: formattedUrl,
  ogImage: "/logo.png",
  logo: "/logo.png",
  links: {
    portal: "https://aplikasi.jurnalmengajar.com"
  }
};

export type SiteConfig = typeof siteConfig;
