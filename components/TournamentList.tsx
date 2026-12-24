"use client";

import Link from "next/link";
import { useState } from "react";
import { biaya, namaStatus, namaTampil, type Kompetisi } from "@/lib/format";

const pilihan = ["Semua", "Akan datang", "Berlangsung", "Selesai"];

export default function TournamentList({ items }: { items: Kompetisi[] | null }) {
  const [aktif, setAktif] = useState("Semua");
  if (!items) return <p className="rounded-lg bg-white p-8">Data turnamen sedang tidak bisa dimuat. Coba lagi nanti.</p>;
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
            className={`min-h-11 rounded border px-4 font-semibold ${aktif === p ? "border-tinta bg-tinta text-white" : "border-gray-300 bg-white"}`}
          >
            {p}
          </button>
        ))}
      </div>

      {hasil.length === 0 ? (
        <p className="mt-8 rounded-lg border border-dashed border-gray-400 bg-white p-12 text-center">
          Belum ada turnamen di kategori ini.
        </p>
      ) : (
        hasil.map((k) => (
          <article key={k.id} className="mt-8 rounded-lg border border-gray-200 bg-white p-6 md:p-8">
            <p className="font-bold text-[#7a5a08]">
              {[namaStatus[k.status], k.sport, k.participant_level].filter(Boolean).join(" · ")}
            </p>
            <h3 className="mt-2 text-2xl font-bold">{namaTampil(k)}</h3>
            <dl className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-sm text-gray-600">Kuota</dt>
                <dd className="font-bold">{k.team_quota ? `${k.team_quota} tim` : "Belum ditentukan"}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Biaya pendaftaran</dt>
                <dd className="font-bold">{biaya(k)}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Status pendaftaran</dt>
                <dd className="font-bold">{k.registration_status ?? "Belum diumumkan"}</dd>
              </div>
            </dl>
            <Link href={`/tournaments/${k.slug}`} className="mt-6 inline-block rounded bg-merah px-6 py-3 font-bold text-white hover:bg-merah-tua">
              Lihat detail
            </Link>
          </article>
        ))
      )}
    </>
  );
}
