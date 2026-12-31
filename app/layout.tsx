import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TombolWA from "@/components/TombolWA";
import { logoAdmin, waAdmin } from "@/lib/logo";
import { bagikan } from "@/lib/bagikan";
import { site } from "@/lib/data";
import "./globals.css";

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-barlow",
});
const condensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700", "800"],
  style: ["normal", "italic"],
  variable: "--font-barlow-condensed",
});

export async function generateMetadata(): Promise<Metadata> {
  // Ikon tab memakai logo resmi yang diunggah admin, tanpa diubah.
  const logo = await logoAdmin();
  return {
    metadataBase: new URL(site.alamatWeb),
    title: { default: site.nama, template: `%s | ${site.nama}` },
    ...bagikan(site.nama, site.deskripsi, undefined, logo),
    icons: logo ? { icon: logo, apple: logo } : undefined,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const wa = await waAdmin();
  return (
    <html lang="id" className={`${barlow.variable} ${condensed.variable}`}>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
        <TombolWA nomor={wa} instagram={site.kontak.instagram} />
      </body>
    </html>
  );
}
