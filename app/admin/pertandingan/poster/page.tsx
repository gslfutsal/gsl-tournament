import Link from "next/link";
import Poster from "@/components/Poster";
import { wajibStaf } from "@/lib/auth";
import { dataPoster, type AturanPoster } from "@/lib/data-poster";
import { site } from "@/lib/data";
import { sesiLaga } from "@/lib/staf-laga";

type Props = { searchParams: Promise<{ k?: string; tgl?: string }> };

const wib = (w: string) => new Date(new Date(w).getTime() + 7 * 3600_000).toISOString();
const panjang = (tgl: string) =>
  new Date(`${tgl}T00:00:00Z`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function Page({ searchParams }: Props) {
  const q = await searchParams;
  const { supabase } = await wajibStaf();
  const { k, data } = await sesiLaga(q.k);
  if (!k || !data) return <p>Kompetisi tidak ditemukan.</p>;
  const info = k as unknown as { name: string; venue?: string | null };
  const berjadwal = data.laga.filter((l) => l.waktu);
  const hari = [...new Set(berjadwal.map((l) => wib(l.waktu!).slice(0, 10)))].sort();
  const tgl = q.tgl && hari.includes(q.tgl) ? q.tgl : hari[0];
  const laga = berjadwal.filter((l) => wib(l.waktu!).slice(0, 10) === tgl).sort((a, b) => a.waktu!.localeCompare(b.waktu!));
  const p = await dataPoster(supabase, laga.flatMap((l) => [l.id_a, l.id_b]), k as AturanPoster);

  return (
    <>
      <Link href={`/admin/pertandingan?k=${k.id}`} className="font-semibold text-merah">← Semua pertandingan</Link>
      <h1 className="mt-2 font-judul text-4xl font-extrabold uppercase">Poster Match Day</h1>
      <p className="mt-2">{info.name}</p>
      {hari.length === 0 ? (
        <p className="mt-4 rounded-lg border border-gray-200 bg-white p-5">Belum ada pertandingan yang punya jam. Isi waktu kick off di bagian Jadwal pada setiap pertandingan.</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            {hari.map((h) => (
              <Link key={h} href={`/admin/pertandingan/poster?k=${k.id}&tgl=${h}`} className={`rounded border bg-white px-4 py-2.5 font-semibold ${h === tgl ? "border-merah text-merah" : "border-gray-300"}`}>
                {panjang(h)}
              </Link>
            ))}
          </div>
          <div className="mt-4 rounded-lg border border-gray-200 bg-white p-5">
            <p className="mb-3">{laga.length} pertandingan pada hari ini.</p>
            <Poster
              key={tgl}
              jenis="matchday"
              kompetisi={info.name}
              instagram={site.instagramPoster}
              namaFile={`Match Day ${tgl}`}
              latar={p.latar}
              terang={p.terang}
              sponsor={p.sponsor}
              support={p.support}
              data={{
                tanggal: panjang(tgl),
                venue: info.venue ?? "",
                laga: laga.map((l) => ({
                  jam: wib(l.waktu!).slice(11, 16).replace(":", "."),
                  babak: l.grup ? `Grup ${l.grup}` : l.babak,
                  timA: l.tim_a ?? "Menunggu",
                  timB: l.tim_b ?? "Menunggu",
                  logoA: p.logoTim(l.id_a),
                  logoB: p.logoTim(l.id_b),
                })),
              }}
            />
          </div>
        </>
      )}
    </>
  );
}
