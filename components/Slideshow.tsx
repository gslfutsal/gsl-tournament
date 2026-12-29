/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";

// Foto suasana yang berganti otomatis. Tanpa foto, tampil latar merah bergaris lapangan.
export default function Slideshow({ foto, polos = false }: { foto: string[]; polos?: boolean }) {
  const [i, setI] = useState(0);
  // Hanya foto yang sedang dan akan tampil yang diunduh
  const [terjauh, setTerjauh] = useState(0);
  if (i > terjauh) setTerjauh(i);
  useEffect(() => {
    if (foto.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((i + 1) % foto.length), 5000);
    return () => clearTimeout(t);
  }, [i, foto.length]);

  return (
    <>
      <div className="absolute inset-0 bg-[#3a1c20]">
        {foto.length === 0 && (
          <svg aria-hidden="true" viewBox="0 0 560 480" preserveAspectRatio="xMaxYMid meet" className="absolute inset-y-0 right-0 h-full" fill="none" stroke="#fff" strokeOpacity="0.15" strokeWidth="3">
            <rect x="24" y="24" width="512" height="432" />
            <line x1="24" y1="240" x2="536" y2="240" />
            <circle cx="280" cy="240" r="78" />
          </svg>
        )}
        {foto.map((src, n) => (n <= terjauh + 1 || n === i) && (
          <img key={src} src={src} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${n === i ? "opacity-100" : "opacity-0"}`} />
        ))}
        <div className={`absolute inset-0 ${polos ? "bg-gradient-to-t from-black/50 via-transparent to-transparent" : "bg-gradient-to-r from-[#1b0c0e]/90 to-[#1b0c0e]/20"}`} />
      </div>
      {foto.length > 1 && (
        <div className={`absolute left-0 right-0 z-10 mx-auto flex max-w-7xl px-5 ${polos ? "bottom-0 justify-center gap-2" : "bottom-4 gap-3"}`}>
          {foto.map((src, n) => (
            <button key={src} type="button" onClick={() => setI(n)} aria-label={`Foto ${n + 1}`} aria-current={n === i} className="py-3">
              <span className={`block rounded-full ${polos ? "h-2 w-5" : "h-2.5 w-14"} ${n === i ? "bg-white" : "bg-white/40"}`} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
