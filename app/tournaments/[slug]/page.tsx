/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Ikon from "@/components/Ikon";
import { Angka, InfoEvent, kartu } from "@/components/InfoEvent";
import { site } from "@/lib/data";
import { biaya, namaStatus, namaTampil, tanggal, urlMedia } from "@/lib/format";
import { bagikan } from "@/lib/bagikan";
import { jadwalUmum, pesertaUmum, satuKompetisiUmum } from "@/lib/publik";
import KartuJuara from "@/components/KartuJuara";
import { daftarJuara } from "@/lib/juara";
import TimPeserta from "@/components/TimPeserta";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const hasil = await satuKompetisiUmum((await params).slug);
  if (!hasil) return { title: "Turnamen tidak ditemukan" };
  const { k } = hasil;
  const judul = namaTampil(k);
  const isi = [tanggal(k), k.venue].filter(Boolean).join(" · ");
  return { title: judul, ...bagikan(judul, isi, `/tournaments/${k.slug}`, urlMedia(k.kv_path)) };
}

export default async function Page({ params }: Props) {
  const hasil = await satuKompetisiUmum((await params).slug);
  if (!hasil) notFound();
  const { k, kategori } = hasil;
  const kv = urlMedia(k.kv_path);
  const logo = urlMedia(k.logo_path);
  const peserta = await pesertaUmum(k.id);
  const juara = daftarJuara((await jadwalUmum()) ?? []).find((j) => j.slug === k.slug);

  const info = [
    ["Penyelenggara", site.organisasi],
    ["Format pertandingan", k.match_format ?? "Belum ditentukan"],
    ["Biaya pendaftaran", biaya(k)],
    ["Status pendaftaran", k.registration_status ?? "Belum diumumkan"],
  ];
  const h2 = "mb-3 mt-8 border-l-4 border-emas pl-3 font-judul text-3xl font-extrabold uppercase";
  const poster = (kelas: string) =>
    kv && <img src={kv} alt={`Poster ${namaTampil(k)}`} className={`aspect-[4/5] w-full rounded-2xl bg-white object-contain ${kelas}`} />;

  return (
    <article className="min-h-[60vh] bg-abu pb-14">
      <header className="bg-gradient-to-br from-merah to-merah-tua px-4 py-8 text-white lg:py-12">
        <div className="mx-auto max-w-6xl">
          {logo && <img src={logo} alt={`Logo ${namaTampil(k)}`} className="mb-4 h-20 w-auto rounded-lg bg-white p-2" />}
          <p className="inline-block rounded-full border border-emas px-4 py-1 text-sm font-bold text-[#ffe3a1]">
            {[namaStatus[k.status], k.sport, k.participant_level].filter(Boolean).join(" · ")}
          </p>
          <h1 className="mt-3 max-w-3xl font-judul font-extrabold uppercase leading-none [overflow-wrap:anywhere] text-[clamp(2rem,10.5vw,3rem)] lg:text-6xl">{namaTampil(k)}</h1>
        </div>
      </header>

      <div className={`mx-auto px-4 pt-4 lg:pt-8 ${kv ? "max-w-6xl lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-10" : "max-w-3xl"}`}>
        {poster("hidden lg:block")}
        <div className="mx-auto w-full max-w-2xl lg:max-w-none">
          <InfoEvent k={k} />
          {juara && <div className="mt-3"><KartuJuara j={juara} /></div>}
          {k.registration_status === "Dibuka" && k.status !== "finished" && (
            <Link href={`/daftar/${k.slug}`} className="mt-3 block rounded-xl bg-merah p-4 text-center font-bold text-white hover:bg-merah-tua">
              Daftarkan Tim
            </Link>
          )}
          {poster("mt-4 lg:hidden")}

          <h2 className={h2}>Ringkasan</h2>
          <Angka k={k} />
          <dl className={`${kartu} mt-3 divide-y divide-gray-100 px-4`}>
            {info.map(([label, nilai]) => (
              <div key={label} className="flex flex-wrap justify-between gap-2 py-3">
                <dt className="text-gray-600">{label}</dt>
                <dd className="font-bold">{nilai}</dd>
              </div>
            ))}
          </dl>
          {k.description && <p className="mt-4 whitespace-pre-line">{k.description}</p>}

          {peserta && <TimPeserta data={peserta} kuota={k.team_quota} buka={k.registration_status === "Dibuka" && k.status !== "finished"} judul={h2} />}

          <h2 className={h2}>Dokumen &amp; jadwal</h2>
          <div className={`${kartu} divide-y divide-gray-100 px-4`}>
            {k.rules_pdf_path && (
              <a href={`${urlMedia(k.rules_pdf_path)}?download=peraturan-${k.slug}.pdf`} className="flex items-center gap-3 py-3 font-bold hover:text-merah">
                <Ikon nama="dokumen" />
                Unduh peraturan pertandingan (PDF)
              </a>
            )}
            <Link href={`/jadwal?k=${k.slug}`} className="flex items-center gap-3 py-3 font-bold hover:text-merah">
              <Ikon nama="kalender" />
              Jadwal, bagan, dan top skor
            </Link>
          </div>

          {kategori.length > 0 && (
            <>
              <h2 className={h2}>Kategori</h2>
              <ul className={`${kartu} space-y-2 p-4`}>
                {kategori.map((c) => (
                  <li key={c.id}>
                    <strong>{c.name}</strong>
                    {c.team_quota && ` · ${c.team_quota} tim`}
                  </li>
                ))}
              </ul>
            </>
          )}
          {k.rules && (
            <>
              <h2 className={h2}>Peraturan</h2>
              <p className={`${kartu} whitespace-pre-line p-4`}>{k.rules}</p>
            </>
          )}
        </div>
      </div>
      {k.registration_status === "Dibuka" && k.status !== "finished" && (
        <div className="bar-daftar tanpa-cetak fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 p-3 lg:hidden">
          <Link href={`/daftar/${k.slug}`} className="block rounded-xl bg-merah p-3.5 text-center font-bold text-white">Daftarkan Tim</Link>
        </div>
      )}
    </article>
  );
}
