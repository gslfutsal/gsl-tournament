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
const kotak = "mt-4 rounded-lg border border-gray-200 bg-white p-5";

export default async function Page({ searchParams }: Props) {
  const q = await searchParams;
  const { supabase } = await wajibStaf();
  const { k, data, klasemen } = await sesiLaga(q.k);
  if (!k || !data) return <p>Kompetisi tidak ditemukan.</p>;
  const info = k as unknown as { name: string; venue?: string | null };
  const berjadwal = data.laga.filter((l) => l.waktu);
  const hari = [...new Set(berjadwal.map((l) => wib(l.waktu!).slice(0, 10)))].sort();
  const tgl = q.tgl && hari.includes(q.tgl) ? q.tgl : hari[0];
  const laga = berjadwal.filter((l) => wib(l.waktu!).slice(0, 10) === tgl).sort((a, b) => a.waktu!.localeCompare(b.waktu!));
  const bagan = data.laga.filter((l) => l.slot);
  const grup = [...new Set(klasemen.map((b) => b.grup))].sort();
  const daftar = await supabase.from("registrations").select("id,team,school").eq("competition_id", k.id).eq("status", "disetujui").order("team");
  const terdaftar = (daftar.data ?? []) as unknown as { id: string; team: string; school: string }[];
  const p = await dataPoster(supabase, [...data.laga.flatMap((l) => [l.id_a, l.id_b]), ...terdaftar.map((t) => t.id)], k as AturanPoster);
  const umum = { kompetisi: info.name, instagram: site.instagramPoster, latar: p.latar, terang: p.terang, sponsor: p.sponsor, support: p.support, media: p.media };

  return (
    <>
      <Link href={`/admin/pertandingan?k=${k.id}`} className="font-semibold text-merah">← Semua pertandingan</Link>
      <h1 className="mt-2 font-judul text-4xl font-extrabold uppercase">Poster</h1>
      <p className="mt-2">{info.name}. Poster Full Time ada di halaman masing-masing pertandingan.</p>

      <section className={kotak}>
        <h2 className="mb-3 font-bold">Daftar tim (Team List)</h2>
        {terdaftar.length === 0 ? (
          <p>Belum ada tim yang disetujui, atau akun ini tidak berhak melihat pendaftaran.</p>
        ) : (
          <>
            <p className="mb-3">{terdaftar.length} tim yang sudah disetujui.</p>
            <Poster
              {...umum}
              jenis="peserta"
              namaFile="Team List"
              data={{ tim: terdaftar.map((t) => ({ nama: t.team, sekolah: t.school, logo: p.logoTim(t.id) })) }}
            />
          </>
        )}
      </section>

      <section className={kotak}>
        <h2 className="mb-3 font-bold">Match Day</h2>
        {!tgl ? (
          <p>Belum ada pertandingan yang punya jam. Isi waktu kick off di bagian Jadwal pada setiap pertandingan.</p>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap gap-2">
              {hari.map((h) => (
                <Link key={h} href={`/admin/pertandingan/poster?k=${k.id}&tgl=${h}`} scroll={false} className={`rounded border bg-white px-4 py-2.5 font-semibold ${h === tgl ? "border-merah text-merah" : "border-gray-300"}`}>
                  {panjang(h)}
                </Link>
              ))}
            </div>
            <p className="mb-3">{laga.length} pertandingan pada hari ini.</p>
            <Poster
              key={tgl}
              {...umum}
              jenis="matchday"
              namaFile={`Match Day ${tgl}`}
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
          </>
        )}
      </section>

      <section className={kotak}>
        <h2 className="mb-3 font-bold">Klasemen grup</h2>
        {grup.length === 0 ? (
          <p>Belum ada grup di kompetisi ini.</p>
        ) : (
          <Poster
            {...umum}
            jenis="klasemen"
            namaFile="Klasemen Grup"
            data={{
              grup: grup.map((g) => {
                const isi = klasemen.filter((b) => b.grup === g);
                return {
                  nama: g,
                  lolos: isi[0].lolos,
                  baris: isi.map((b) => ({
                    tim: b.tim, logo: p.logoTim(b.id), main: b.main, menang: b.menang, seri: b.seri, kalah: b.kalah,
                    gm: b.gm, gk: b.gk, sg: b.gm - b.gk, kartu: b.kartu ?? 0, poin: b.poin, peringkat: b.peringkat,
                  })),
                };
              }),
            }}
          />
        )}
      </section>

      <section className={kotak}>
        <h2 className="mb-3 font-bold">Bagan babak gugur</h2>
        {bagan.length === 0 ? (
          <p>Belum ada bagan di kompetisi ini.</p>
        ) : (
          <Poster
            {...umum}
            jenis="bagan"
            namaFile="Bagan"
            data={{
              laga: bagan.map((l) => ({
                babak: l.babak, slot: l.slot!, status: l.status, timA: l.tim_a, timB: l.tim_b,
                logoA: p.logoTim(l.id_a), logoB: p.logoTim(l.id_b),
                skorA: l.skor_a, skorB: l.skor_b, penA: l.pen_a, penB: l.pen_b,
              })),
            }}
          />
        )}
      </section>

      <section className={kotak}>
        <h2 className="mb-3 font-bold">Sponsor, support, dan media partner</h2>
        {p.sponsor.length + p.support.length + p.media.length === 0 ? (
          <p>Belum ada logo. Tambahkan lewat menu Sponsor.</p>
        ) : (
          <Poster {...umum} jenis="sponsor" namaFile="Sponsor" data={null} />
        )}
      </section>
    </>
  );
}
