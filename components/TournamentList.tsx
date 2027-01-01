/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { lapangan } from "@/lib/lapangan";
import { biaya, namaStatus, namaTampil, tanggal, urlMedia, type Kompetisi } from "@/lib/format";

const pilihan = ["Semua", "Akan datang", "Berlangsung", "Selesai"];

// Lebar panel samping mengikuti sisa kolom. Kalau kartu sudah 4 atau lebih, panel tidak tampil.
const lebar = ["", "lg:col-span-3", "lg:col-span-2", "lg:col-span-1"];

export default function TournamentList({ items, samping, idSamping }: { items: Kompetisi[] | null; samping?: ReactNode; idSamping?: string }) {
  const [aktif, setAktif] = useState("Semua");
  if (!items) return <p className="rounded-2xl bg-white p-8">Data turnamen sedang tidak bisa dimuat. Coba lagi nanti.</p>;
  const hasil = items.filter((k) => aktif === "Semua" || namaStatus[k.status] === aktif);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {pilihan.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setAktif(p)}
            aria-pressed={aktif === p}
            className={`min-h-11 rounded-full border px-5 font-semibold ${aktif === p ? "border-tinta bg-tinta text-white" : "border-gray-300 bg-white"}`}
          >
            {p}
          </button>
        ))}
      </div>

      {hasil.length === 0 && (
        <p className="mt-8 rounded-2xl border border-dashed border-gray-400 bg-white p-12 text-center">Belum ada turnamen di kategori ini.</p>
      )}
      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {hasil.map((k) => (
          <li key={k.id} className="angkat flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_4px_18px_#00000012]">
            <Link href={`/tournaments/${k.slug}`} tabIndex={-1} aria-hidden="true">
              {k.kv_path ? (
                <img src={urlMedia(k.kv_path)!} alt="" loading="lazy" className="aspect-[4/5] w-full bg-abu object-contain" />
              ) : (
                <span className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-merah via-merah-tua to-[#3d050a] p-6 text-center font-judul text-3xl font-extrabold uppercase text-white">
                  <span className="absolute inset-3" style={{ backgroundImage: lapangan }} />
                  <span className="relative rounded-lg bg-[#3d050a]/70 px-3 py-2 [overflow-wrap:anywhere]">{namaTampil(k)}</span>
                </span>
              )}
            </Link>
            <div className="flex flex-1 flex-col p-4">
              <p className="text-sm font-bold text-[#7a5a08]">{[namaStatus[k.status], k.sport].filter(Boolean).join(" · ")}</p>
              <h3 className="mt-1 text-xl font-bold leading-tight">{namaTampil(k)}</h3>
              <div className="mt-2 space-y-0.5 text-sm text-gray-600">
                <p>{tanggal(k)}</p>
                <p>{[k.team_quota && `${k.team_quota} tim`, k.participant_level].filter(Boolean).join(" · ")}</p>
                <p>Biaya: {biaya(k)}</p>
                <p>Pendaftaran: {k.registration_status ?? "Belum diumumkan"}</p>
              </div>
              <div className="mt-auto pt-4">
                <Link href={`/tournaments/${k.slug}`} className="block rounded-xl bg-merah p-3 text-center font-bold text-white hover:bg-merah-tua">
                  Lihat detail
                </Link>
              </div>
            </div>
          </li>
        ))}
        {samping && hasil.length < 4 && hasil.some((k) => k.id === idSamping) && (
          <li className={`hidden lg:block ${lebar[hasil.length]}`}>{samping}</li>
        )}
      </ul>
    </>
  );
}
