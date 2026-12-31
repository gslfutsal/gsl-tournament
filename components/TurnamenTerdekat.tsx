import Link from "next/link";
import { namaTampil, tanggal, type Kompetisi } from "@/lib/format";
import type { Peserta } from "@/lib/peserta";

// Panel di sisi kanan bagian Turnamen (khusus layar laptop). Isinya otomatis dari data admin.
export default function TurnamenTerdekat({ k, data }: { k: Kompetisi; data: Peserta | null }) {
  const buka = k.registration_status === "Dibuka" && k.status !== "finished";
  const sisa = buka && data && k.team_quota ? Math.max(0, k.team_quota - data.terisi) : null;
  const info = [
    ["Tanggal", tanggal(k)],
    ["Venue", k.venue ?? "Belum ditentukan"],
    ["Pendaftaran", k.registration_status ?? "Belum diumumkan"],
  ];
  return (
    <div className="flex h-full flex-col rounded-2xl bg-gradient-to-br from-merah to-merah-tua p-6 text-white">
      <p className="text-sm font-bold uppercase text-[#ffe3a1]">{k.status === "ongoing" ? "Sedang berlangsung" : "Turnamen terdekat"}</p>
      <h3 className="mt-2 font-judul text-3xl font-extrabold uppercase leading-none [overflow-wrap:anywhere]">{namaTampil(k)}</h3>
      <dl className="mt-5">
        {info.map(([nama, isi]) => (
          <div key={nama} className="flex flex-wrap justify-between gap-x-4 border-b border-white/25 py-3">
            <dt>{nama}</dt>
            <dd className="font-bold">{isi}</dd>
          </div>
        ))}
      </dl>
      {sisa !== null && (
        <div className="mt-5">
          <p className="font-bold">{sisa ? `Sisa ${sisa} dari ${k.team_quota} slot` : "Kuota penuh"}</p>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-[#ffe3a1]" style={{ width: `${Math.min(100, (data!.terisi / k.team_quota!) * 100)}%` }} />
          </div>
        </div>
      )}
      <div className="mt-auto pt-6">
        <Link
          href={buka && sisa !== 0 ? `/daftar/${k.slug}` : `/tournaments/${k.slug}`}
          className="block rounded-xl bg-white p-3 text-center font-bold text-merah"
        >
          {buka && sisa !== 0 ? "Daftarkan Tim" : "Lihat detail"}
        </Link>
      </div>
    </div>
  );
}
