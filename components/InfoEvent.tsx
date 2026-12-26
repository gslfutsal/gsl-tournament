import Ikon from "@/components/Ikon";
import { tanggal, type Kompetisi } from "@/lib/format";

export const kartu = "rounded-2xl bg-white shadow-[0_2px_14px_#0000000f]";

export function InfoEvent({ k }: { k: Kompetisi }) {
  return (
    <dl className={`${kartu} divide-y divide-gray-100 px-4`}>
      {([["kalender", "Tanggal", tanggal(k)], ["lokasi", "Venue", k.venue ?? "Belum ditentukan"]] as const).map(([ikon, label, nilai]) => (
        <div key={label} className="flex items-center gap-3 py-3">
          <Ikon nama={ikon} />
          <div>
            <dt className="text-sm text-gray-600">{label}</dt>
            <dd className="font-bold">{nilai}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export function Angka({ k }: { k: Kompetisi }) {
  const isi = [
    k.team_quota ? [String(k.team_quota), "Tim"] : null,
    k.duration_days ? [String(k.duration_days), "Hari"] : null,
    k.participant_level ? [k.participant_level, "Peserta"] : null,
  ].filter(Boolean) as string[][];
  if (!isi.length) return null;
  return (
    <ul className="grid grid-flow-col auto-cols-fr gap-2">
      {isi.map(([nilai, label]) => (
        <li key={label} className={`${kartu} flex flex-col items-center justify-center p-3 text-center`}>
          <strong className={`text-merah ${nilai.length > 4 ? "text-sm leading-tight" : "font-judul text-3xl"}`}>{nilai}</strong>
          <span className="text-xs text-gray-600">{label}</span>
        </li>
      ))}
    </ul>
  );
}
