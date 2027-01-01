"use client";

import { usePathname } from "next/navigation";

// Tombol Instagram dan WhatsApp melayang. Tidak tampil di halaman admin dan login.
// Tulisan hanya muncul di laptop saat tombol disorot kursor (atau dipilih lewat keyboard).
const label = "pointer-events-none hidden rounded-full bg-white px-4 py-2 text-sm font-bold shadow-lg lg:group-hover:block lg:group-focus-visible:block";
const bulat = "flex h-12 w-12 items-center justify-center rounded-full shadow-lg";

export default function TombolWA({ nomor, instagram }: { nomor: string | null; instagram: string }) {
  const path = usePathname();
  if (path.startsWith("/admin") || path.startsWith("/login")) return null;
  return (
    <div className="tombol-melayang tanpa-cetak fixed bottom-5 right-4 z-50 flex flex-col items-end gap-3">
      {instagram && (
        <a href={`https://www.instagram.com/${instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram GSL" className="group flex items-center gap-3">
          <span className={`${label} text-[#b0206a]`}>Instagram</span>
          <span className={`${bulat} bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af]`}>
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.2" cy="6.8" r="0.6" fill="#fff" />
            </svg>
          </span>
        </a>
      )}
      {nomor && (
        <a href={`https://wa.me/${nomor}`} target="_blank" rel="noreferrer" aria-label="Hubungi admin lewat WhatsApp" className="group flex items-center gap-3">
          <span className={`${label} text-[#0c6b4f]`}>Hubungi Admin</span>
          <span className={`${bulat} bg-[#1fae54]`}>
            <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round">
              <path d="M3.5 20.5l1.4-4.3a8.5 8.5 0 1 1 3 3z" />
              <path d="M9 8.5c0 3.5 3 6.500 6.500 6.500" strokeLinecap="round" />
            </svg>
          </span>
        </a>
      )}
    </div>
  );
}
