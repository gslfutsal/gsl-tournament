"use client";

import Link from "next/link";
import { useState } from "react";
import { belumDiumumkan, namaTampil, tournaments, type Status } from "@/lib/data";

const pilihan: ("Semua" | Status)[] = ["Semua", "Akan datang", "Berlangsung", "Selesai"];

export default function TournamentList() {
  const [aktif, setAktif] = useState<"Semua" | Status>("Semua");
  const hasil = tournaments.filter((t) => aktif === "Semua" || t.status === aktif);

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
        hasil.map((t) => (
          <article key={t.slug} className="mt-8 rounded-lg border border-gray-200 bg-white p-6 md:p-8">
            <p className="font-bold text-[#7a5a08]">
              {t.status} · {t.olahraga} · {t.peserta}
            </p>
            <h3 className="mt-2 text-2xl font-bold">{namaTampil(t)}</h3>
            <dl className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-sm text-gray-600">Target tim</dt>
                <dd className="font-bold">{t.targetTim} tim</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Biaya pendaftaran</dt>
                <dd className="font-bold">{belumDiumumkan(t.biaya)}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Status pendaftaran</dt>
                <dd className="font-bold">{belumDiumumkan(t.statusPendaftaran)}</dd>
              </div>
            </dl>
            <Link href={`/tournaments/${t.slug}`} className="mt-6 inline-block rounded bg-merah px-6 py-3 font-bold text-white hover:bg-merah-tua">
              Lihat detail
            </Link>
          </article>
        ))
      )}
    </>
  );
}
