"use client";

import { useState } from "react";

const tab = [
  { nama: "Jadwal", judul: "Jadwal belum tersedia", teks: "Jadwal tampil di sini setelah diterbitkan panitia." },
  { nama: "Hasil", judul: "Belum ada hasil", teks: "Skor tampil setelah pertandingan selesai dicatat." },
  { nama: "Klasemen", judul: "Klasemen belum tersedia", teks: "Tampil untuk turnamen dengan format grup atau liga." },
  { nama: "Bagan", judul: "Bagan belum tersedia", teks: "Tampil untuk turnamen dengan babak gugur." },
];

export default function MatchCenter() {
  const [i, setI] = useState(0);
  return (
    <>
      <div className="mt-6 flex flex-wrap border-b-2 border-gray-200">
        {tab.map((t, n) => (
          <button
            key={t.nama}
            type="button"
            onClick={() => setI(n)}
            aria-pressed={i === n}
            className={`min-h-11 border-b-4 px-5 py-3 font-bold ${i === n ? "border-merah text-merah" : "border-transparent text-gray-600"}`}
          >
            {t.nama}
          </button>
        ))}
      </div>
      <div className="py-10">
        <h3 className="text-2xl font-bold">{tab[i].judul}</h3>
        <p className="mt-2 text-gray-700">{tab[i].teks}</p>
      </div>
    </>
  );
}
