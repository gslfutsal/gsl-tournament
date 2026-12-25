"use client";

import Link from "next/link";
import { useState } from "react";
import KartuLaga from "@/components/KartuLaga";
import type { Laga } from "@/lib/laga";

const tab = ["Jadwal", "Hasil"] as const;

export default function MatchCenter({ laga }: { laga: Laga[] }) {
  const [i, setI] = useState<(typeof tab)[number]>("Jadwal");
  const daftar =
    i === "Jadwal"
      ? laga.filter((l) => l.status !== "selesai" && l.waktu).slice(0, 5)
      : laga.filter((l) => l.status === "selesai").reverse().slice(0, 5);
  return (
    <>
      <div className="mt-6 flex flex-wrap border-b-2 border-gray-200">
        {tab.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setI(t)}
            aria-pressed={i === t}
            className={`min-h-11 border-b-4 px-5 py-3 font-bold ${i === t ? "border-merah text-merah" : "border-transparent text-gray-600"}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="py-8">
        {daftar.length === 0 && <p className="text-gray-700">{i === "Jadwal" ? "Belum ada jadwal pertandingan." : "Belum ada hasil pertandingan."}</p>}
        <ul className="space-y-3">{daftar.map((l) => <KartuLaga key={l.id} l={l} denganKompetisi />)}</ul>
        <Link href="/jadwal" className="mt-5 inline-block font-semibold text-merah underline">Semua jadwal, hasil, dan top skor</Link>
      </div>
    </>
  );
}
