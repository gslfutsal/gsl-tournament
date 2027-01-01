import type { MetadataRoute } from "next";
import { site } from "@/lib/data";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/akun", "/tim/", "/lengkapi/", "/login", "/status", "/api"] },
    sitemap: `${site.alamatWeb}/sitemap.xml`,
  };
}
