"use client";

import { usePathname } from "next/navigation";

// Tombol WhatsApp melayang. Tidak tampil di halaman admin dan login.
export default function TombolWA({ nomor }: { nomor: string }) {
  const path = usePathname();
  if (path.startsWith("/admin") || path.startsWith("/login")) return null;
  return (
    <a
      href={`https://wa.me/${nomor}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Hubungi admin lewat WhatsApp"
      className="tanpa-cetak fixed bottom-5 right-4 z-50 flex flex-col items-end gap-2"
    >
      <span className="hidden rounded-full bg-white px-5 py-3 text-sm font-bold uppercase text-[#0c6b4f] shadow-lg lg:block">Hubungi Admin</span>
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1fae54] shadow-lg lg:h-16 lg:w-16">
        <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round">
          <path d="M3.5 20.5l1.4-4.3a8.5 8.5 0 1 1 3 3z" />
          <path d="M9 8.5c0 3.5 3 6.500 6.500 6.500" strokeLinecap="round" />
        </svg>
      </span>
    </a>
  );
}
