"use client";

import { useState } from "react";
import type { TimLaga } from "@/lib/laga";
import { buatGrup } from "./actions";

const input = "mt-1 w-full rounded border border-gray-300 bg-white px-3 py-3 font-normal";
const huruf = ["A", "B", "C", "D"];

// Admin menempatkan sendiri tim ke grup (hasil undian saat Technical Meeting).
export default function FormGrup({ comp, tim, lolos }: { comp: string; tim: TimLaga[]; lolos: number }) {
  const [ukuran, setUkuran] = useState(8);
  const [pilih, setPilih] = useState<Record<string, string>>({});
  const siap = tim.filter((t) => t.status === "disetujui");
  const tempat = huruf.slice(0, ukuran / 4).flatMap((g) => [1, 2, 3, 4].map((n) => `g_${g}_${n}`));
  const terpakai = new Set(tempat.map((k) => pilih[k]).filter(Boolean));

  // Acak di browser; hasilnya masih bisa diubah sebelum disimpan
  const acak = () => {
    const ids = siap.map((t) => t.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setPilih(Object.fromEntries(tempat.map((k, i) => [k, ids[i] ?? ""])));
  };

  return (
    <form action={buatGrup} className="mt-3 space-y-4">
      <input type="hidden" name="comp" value={comp} />
      <p className="text-sm">
        4 tim per grup, {lolos} tim lolos dari tiap grup. Jumlah yang lolos diatur di menu Kompetisi.
      </p>
      <label className="block font-semibold">
        Jumlah tim
        <select name="ukuran" value={ukuran} onChange={(e: { target: { value: string } }) => setUkuran(Number(e.target.value))} className={input}>
          <option value={8}>8 tim (2 grup)</option>
          <option value={16}>16 tim (4 grup)</option>
        </select>
      </label>
      <label className="block font-semibold">
        Pertandingan tiap tim di grup
        <select name="main" defaultValue="3" className={input}>
          <option value="3">3 kali (semua saling bertemu)</option>
          <option value="2">2 kali (tim 1 tidak bertemu tim 4, tim 2 tidak bertemu tim 3)</option>
        </select>
      </label>
      <button type="button" onClick={acak} disabled={siap.length < ukuran} className="w-full rounded border-2 border-merah px-6 py-3 font-bold text-merah disabled:opacity-60">
        Acak otomatis
      </button>
      {siap.length > ukuran && <p className="text-sm">Ada {siap.length} tim disetujui. Acak otomatis hanya memilih {ukuran} di antaranya.</p>}
      {siap.length < ukuran && (
        <p className="font-semibold text-merah">Baru {siap.length} tim disetujui. Butuh {ukuran} tim.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {huruf.slice(0, ukuran / 4).map((g) => (
          <fieldset key={g} className="min-w-0 rounded border border-gray-200 p-3">
            <legend className="px-1 font-bold">Grup {g}</legend>
            {[1, 2, 3, 4].map((n) => {
              const nama = `g_${g}_${n}`;
              return (
                <select
                  key={n} name={nama} required aria-label={`Grup ${g} tim ${n}`} value={pilih[nama] ?? ""} className={input}
                  onChange={(e: { target: { value: string } }) => setPilih({ ...pilih, [nama]: e.target.value })}
                >
                  <option value="" disabled>Pilih tim {n}</option>
                  {siap.filter((t) => t.id === pilih[nama] || !terpakai.has(t.id)).map((t) => (
                    <option key={t.id} value={t.id}>{t.nama} ({t.sekolah})</option>
                  ))}
                </select>
              );
            })}
          </fieldset>
        ))}
      </div>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" name="juara3" className="h-5 w-5" /> Ada perebutan juara 3 (kalau ada semifinal)
      </label>
      <button type="submit" disabled={siap.length < ukuran} className="w-full rounded bg-merah px-6 py-3 font-bold text-white disabled:opacity-60">
        Buat grup dan jadwal pertandingan
      </button>
    </form>
  );
}
