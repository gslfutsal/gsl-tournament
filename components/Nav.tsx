"use client";

import Link from "next/link";
import { useState } from "react";

const menu = [
  { href: "/", label: "Beranda" },
  { href: "/tournaments", label: "Turnamen" },
  { href: "/jadwal", label: "Jadwal & Hasil" },
  { href: "/berita", label: "Berita" },
  { href: "/dokumentasi", label: "Dokumentasi" },
  { href: "/#sponsor", label: "Sponsor" },
  { href: "/login", label: "Masuk" },
];

export default function Nav() {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <nav
        id="menu-utama"
        aria-label="Menu utama"
        className={`${buka ? "flex" : "hidden"} absolute left-0 right-0 top-full flex-col border-b border-gray-200 bg-white px-5 py-2 font-semibold shadow-lg lg:static lg:flex lg:flex-row lg:gap-5 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none xl:gap-8`}
      >
        {menu.map((m) => (
          <Link key={m.href} href={m.href} onClick={() => setBuka(false)} className="py-3 hover:text-merah lg:whitespace-nowrap lg:hover:text-emas">
            {m.label}
          </Link>
        ))}
      </nav>
      <Link href="/daftar" onClick={() => setBuka(false)} className="shrink-0 rounded-full bg-merah px-5 py-2.5 text-sm font-bold text-white hover:bg-merah-tua">
        Daftar
      </Link>
      <button
        type="button"
        onClick={() => setBuka(!buka)}
        aria-expanded={buka}
        aria-controls="menu-utama"
        aria-label={buka ? "Tutup menu" : "Buka menu"}
        className="flex h-11 w-11 shrink-0 items-center justify-center lg:hidden"
      >
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d={buka ? "M6 6l12 12M18 6L6 18" : "M4 6h16M4 12h16M4 18h16"} />
        </svg>
      </button>
    </>
  );
}
