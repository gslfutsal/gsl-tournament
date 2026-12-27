import type { Metadata } from "next";
import Link from "next/link";
import Bagan from "@/components/Bagan";
import KartuLaga from "@/components/KartuLaga";
import Klasemen from "@/components/Klasemen";
import { jadwalPublik, klasemenPublik, topSkor } from "@/lib/laga";

export const metadata: Metadata = { title: "Jadwal & Hasil" };
export const dynamic = "force-dynamic";

const h2 = "mt-10 font-judul text-3xl font-extrabold uppercase";

export default async function Page({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const { k } = await searchParams;
  const [semua, klasemen] = await Promise.all([jadwalPublik(), klasemenPublik()]);
  const tabel = [...new Set(klasemen.filter((b) => !k || b.slug === k).map((b) => b.slug))].map((slug) => klasemen.filter((b) => b.slug === slug));
  const laga = (semua ?? []).filter((l) => !k || l.slug === k);
  const nanti = laga.filter((l) => l.status !== "selesai" && l.waktu);
  const hasil = laga.filter((l) => l.status === "selesai").reverse();
  const skor = topSkor(laga);
  const kompetisi = [...new Map((semua ?? []).map((l) => [l.slug, l.kompetisi]))];
  const bagan = [...new Set(laga.filter((l) => l.slot).map((l) => l.slug))].map((slug) => laga.filter((l) => l.slug === slug));
  const chip = "rounded border border-gray-300 bg-white px-4 py-2.5 font-semibold";

  return (
    <section className="min-h-[60vh] bg-abu py-14">
      <div className="mx-auto max-w-3xl px-5">
        <h1 className="font-judul text-5xl font-extrabold uppercase">Jadwal &amp; hasil</h1>
        {semua === null && <p className="mt-6">Data jadwal gagal dibaca. Coba muat ulang.</p>}
        {kompetisi.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/jadwal" className={chip}>Semua</Link>
            {kompetisi.map(([slug, nama]) => <Link key={slug} href={`/jadwal?k=${slug}`} className={chip}>{nama}</Link>)}
          </div>
        )}

        {tabel.map((t) => (
          <div key={t[0].slug}>
            <h2 className={h2}>Klasemen{tabel.length > 1 ? ` · ${t[0].kompetisi}` : ""}</h2>
            <Klasemen baris={t} />
          </div>
        ))}

        {bagan.map((b) => (
          <div key={b[0].slug}>
            <h2 className={h2}>Bagan{bagan.length > 1 ? ` · ${b[0].kompetisi}` : ""}</h2>
            <Bagan laga={b} />
          </div>
        ))}

        <h2 className={h2}>Jadwal</h2>
        {nanti.length === 0 && <p className="mt-3">Belum ada jadwal pertandingan.</p>}
        <ul className="mt-3 space-y-3">{nanti.map((l) => <KartuLaga key={l.id} l={l} denganKompetisi={!k} />)}</ul>

        <h2 className={h2}>Hasil</h2>
        {hasil.length === 0 && <p className="mt-3">Belum ada hasil pertandingan.</p>}
        <ul className="mt-3 space-y-3">{hasil.map((l) => <KartuLaga key={l.id} l={l} denganKompetisi={!k} />)}</ul>

        <h2 className={h2}>Top skor</h2>
        {skor.length === 0 && <p className="mt-3">Belum ada pencetak gol.</p>}
        {skor.length > 0 && (
          <ol className="mt-3 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
            {skor.slice(0, 20).map((s, i) => (
              <li key={i} className="flex justify-between gap-3 px-4 py-3">
                <span>{i + 1}. <strong>{s.nama}</strong> · {s.tim}{!k && kompetisi.length > 1 ? ` · ${s.kompetisi}` : ""}</span>
                <strong>{s.gol} gol</strong>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
