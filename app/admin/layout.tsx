import type { Metadata } from "next";
import Link from "next/link";
import { wajibStaf } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { superAdmin, peran } = await wajibStaf();
  const menu = [
    { href: "/admin", label: "Dashboard" },
    ...(superAdmin || peran.includes("event_admin") ? [{ href: "/admin/kompetisi", label: "Kompetisi" }] : []),
    ...(peran.some((p) => ["super_admin", "registration_admin", "event_admin", "finance_admin"].includes(p))
      ? [{ href: "/admin/pendaftaran", label: "Pendaftaran" }]
      : []),
    ...(peran.some((p) => ["super_admin", "event_admin", "match_admin", "score_operator"].includes(p))
      ? [{ href: "/admin/pertandingan", label: "Pertandingan" }]
      : []),
    ...(superAdmin || peran.includes("media_admin")
      ? [
          { href: "/admin/berita", label: "Berita" },
          { href: "/admin/sponsor", label: "Sponsor" },
          { href: "/admin/foto-beranda", label: "Foto & Teks Beranda" },
          { href: "/admin/galeri", label: "Dokumentasi" },
        ]
      : []),
    ...(superAdmin || peran.includes("finance_admin") ? [{ href: "/admin/rekening", label: "Rekening" }] : []),
    ...(superAdmin
      ? [
          { href: "/admin/simulasi", label: "Simulasi" },
          { href: "/admin/logo", label: "Logo & WhatsApp" },
          { href: "/admin/pengguna", label: "Pengguna & Peran" },
          { href: "/admin/audit", label: "Catatan Aktivitas" },
        ]
      : []),
    { href: "/akun", label: "Akun Saya" },
  ];

  return (
    <div className="min-h-[70vh] bg-abu">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 md:flex-row">
        <nav aria-label="Menu dashboard" className="flex flex-wrap gap-2 md:w-56 md:flex-col">
          {menu.map((m) => (
            <Link key={m.href} href={m.href} className="rounded border border-gray-200 bg-white px-4 py-3 font-semibold hover:border-merah hover:text-merah">
              {m.label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
