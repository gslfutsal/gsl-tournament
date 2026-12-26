import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TombolWA from "@/components/TombolWA";
import { waAdmin } from "@/lib/logo";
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

export const metadata: Metadata = {
  title: { default: site.nama, template: `%s | ${site.nama}` },
  description: site.deskripsi,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const wa = await waAdmin();
  return (
    <html lang="id" className={`${barlow.variable} ${condensed.variable}`}>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
        {wa && <TombolWA nomor={wa} />}
      </body>
    </html>
  );
}
