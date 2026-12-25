"use client";

import Link from "next/link";
import { useState } from "react";

const menu = [
  { href: "/tournaments", label: "Turnamen" },
  { href: "/jadwal", label: "Jadwal & Hasil" },
  { href: "/daftar", label: "Pendaftaran" },
  { href: "/berita", label: "Berita" },
  { href: "/dokumentasi", label: "Dokumentasi" },
  { href: "/#sponsor", label: "Sponsor" },
  { href: "/login", label: "Masuk" },
];

export default function Nav() {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setBuka(!buka)}
        aria-expanded={buka}
        aria-controls="menu-utama"
        className="min-h-11 rounded border border-gray-300 px-4 font-semibold lg:hidden"
      >
        {buka ? "Tutup" : "Menu"}
      </button>
      <nav
        id="menu-utama"
        aria-label="Menu utama"
        className={`${buka ? "flex" : "hidden"} w-full flex-col gap-1 font-semibold lg:flex lg:w-auto lg:flex-row lg:gap-8`}
      >
        {menu.map((m) => (
          <Link key={m.href} href={m.href} onClick={() => setBuka(false)} className="py-3 hover:text-merah">
            {m.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
