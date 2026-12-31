/* eslint-disable @next/next/no-img-element */
import type { Juara, Pemenang } from "@/lib/juara";

const Logo = ({ t, kelas }: { t: Pemenang; kelas: string }) =>
  t.id ? (
    <img src={`/api/logo-tim/${t.id}?h=${encodeURIComponent(t.nama.charAt(0))}`} alt="" loading="lazy" className={`${kelas} rounded-full border-4 border-emas bg-white object-contain p-1`} />
  ) : null;

export default function KartuJuara({ j }: { j: Juara }) {
  const lain: [string, Pemenang][] = [["Juara 2", j.dua], ...(j.tiga ? [["Juara 3", j.tiga] as [string, Pemenang]] : [])];
  return (
    <div className="overflow-hidden rounded-xl bg-gradient-to-br from-merah via-merah-tua to-[#3d050a] p-6 text-center text-white shadow-md">
      <p className="text-sm font-bold uppercase text-[#ffe3a1]">Juara 1</p>
      <div className="mt-3 flex justify-center"><Logo t={j.satu} kelas="h-28 w-28" /></div>
      <p className="mt-3 font-judul text-4xl font-extrabold uppercase [overflow-wrap:anywhere]">{j.satu.nama}</p>
      <div className={`mt-6 grid gap-3 ${lain.length > 1 ? "grid-cols-2" : ""}`}>
        {lain.map(([label, t]) => (
          <div key={label} className="flex min-w-0 flex-col items-center gap-2 rounded-lg bg-white/10 p-3">
            <p className="text-sm font-bold uppercase text-[#ffe3a1]">{label}</p>
            <Logo t={t} kelas="h-16 w-16" />
            <p className="font-bold [overflow-wrap:anywhere]">{t.nama}</p>
          </div>
        ))}
      </div>
      {j.topSkor.length > 0 && (
        <div className="mt-4 rounded-lg bg-white/10 p-3">
          <p className="text-sm font-bold uppercase text-[#ffe3a1]">Top skor</p>
          {j.topSkor.map((s) => (
            <p key={`${s.tim}-${s.nama}`} className="font-bold">{s.nama} ({s.tim}), {s.gol} gol</p>
          ))}
        </div>
      )}
    </div>
  );
}
