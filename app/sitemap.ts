import type { MetadataRoute } from "next";
import { site } from "@/lib/data";
import { beritaUmum, kompetisiUmum } from "@/lib/publik";

export const revalidate = 3600;

// Daftar halaman publik untuk mesin pencari: /sitemap.xml
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [kompetisi, berita] = await Promise.all([kompetisiUmum(), beritaUmum()]);
  const halaman = [
    "", "/tournaments", "/jadwal", "/juara", "/berita", "/dokumentasi", "/cara-daftar", "/privasi",
    ...(kompetisi ?? []).map((k) => `/tournaments/${k.slug}`),
    ...berita.map((b) => `/berita/${b.id}`),
  ];
  return halaman.map((h) => ({ url: `${site.alamatWeb}${h}` }));
}
