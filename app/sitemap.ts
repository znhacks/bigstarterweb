// app/sitemap.ts
import { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getAllSchools } from "@/lib/schools";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date().toISOString().split("T")[0];

  const staticRoutes = ["", "/about", "/contact", "/pricing", "/daftarsekolah"].map((route) => ({
    url: `${siteConfig.url}${route}`,
    lastModified
  }));

  const schoolRoutes = getAllSchools().map((school) => ({
    url: `${siteConfig.url}/daftarsekolah/${school.slug}`,
    lastModified
  }));

  return [...staticRoutes, ...schoolRoutes];
}
