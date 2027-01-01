import Link from "next/link";
import TournamentList from "@/components/TournamentList";
import TurnamenTerdekat from "@/components/TurnamenTerdekat";
import MatchCenter from "@/components/MatchCenter";
import { site } from "@/lib/data";
import { namaTampil, tanggal, urlMedia } from "@/lib/format";
import Slideshow from "@/components/Slideshow";
import SponsorBerjalan from "@/components/SponsorBerjalan";
import { Angka, InfoEvent } from "@/components/InfoEvent";
import { fotoBeranda, teksBeranda } from "@/lib/logo";
import KartuBerita from "@/components/KartuBerita";
import { beritaUmum, jadwalUmum, kompetisiUmum, pesertaUmum, sponsorUmum } from "@/lib/publik";
import { bagikan } from "@/lib/bagikan";
import { logoAdmin } from "@/lib/logo";
import type { Kompetisi } from "@/lib/format";
import type { Metadata } from "next";

const langkah = [
  ["Isi data tim", "Data tim, manajer, dan pemain."],
  ["Unggah dokumen", "Dokumen persyaratan dan bukti bayar jika diperlukan."],
  ["Simpan nomor registrasi", "Dipakai untuk mengecek status pendaftaran."],
  ["Tunggu verifikasi", "Tim resmi terdaftar setelah diverifikasi admin."],
];

const h2 = "font-judul text-4xl font-extrabold uppercase leading-none md:text-5xl";

const pilihUtama = (items: Kompetisi[] | null) =>
  ["ongoing", "upcoming", "finished"].map((s) => items?.find((k) => k.status === s)).find(Boolean);

// Yang sedang berlangsung lebih dulu, lalu yang tanggal mulainya paling dekat.
const terdekat = (items: Kompetisi[] | null) =>
  items?.find((k) => k.status === "ongoing") ??
  items?.filter((k) => k.status === "upcoming").sort((a, b) => (a.start_date ?? "9999").localeCompare(b.start_date ?? "9999"))[0];

// Selisih hari dari hari ini (WIB) ke tanggal mulai
const selisihHari = (t: string) =>
  Math.round((Date.parse(`${t}T00:00:00Z`) - Date.parse(`${new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)}T00:00:00Z`)) / 86_400_000);

export async function generateMetadata(): Promise<Metadata> {
  const utama = pilihUtama(await kompetisiUmum());
  const judul = utama ? namaTampil(utama) : site.nama;
  const isi = utama ? [tanggal(utama), utama.venue].filter(Boolean).join(" · ") : site.deskripsi;
  return bagikan(judul, isi, "/", urlMedia(utama?.kv_path ?? null) ?? (await logoAdmin()));
}

export default async function Home() {
  const [items, laga, berita, sponsor] = await Promise.all([kompetisiUmum(), jadwalUmum(), beritaUmum(3), sponsorUmum()]);
  const [foto, teks] = await Promise.all([fotoBeranda(), teksBeranda()]);
  const utama = pilihUtama(items);
  const buka = utama?.registration_status === "Dibuka" && utama.status !== "finished";
  const judul = teks?.hero_title || (utama ? namaTampil(utama) : `${site.judul} ${site.judulAksen}`);
  const subjudul = teks?.hero_subtitle || (utama ? [tanggal(utama), utama.venue].filter(Boolean).join(" · ") : site.deskripsi);
  const teksKhusus = Boolean(teks?.hero_title || teks?.hero_subtitle);
  const hari = utama?.status === "upcoming" && utama.start_date ? selisihHari(utama.start_date) : 0;
  const mundur = hari > 0 && <p className="mb-4 inline-block rounded-full bg-[#ffe3a1] px-4 py-1.5 text-sm font-extrabold text-tinta">{hari} hari menuju kick-off</p>;
  const adaLaga = Boolean(laga?.some((l) => l.status === "selesai" || l.waktu));
  const dekat = terdekat(items);
  const pesertaDekat = dekat ? await pesertaUmum(dekat.id) : null;
  return (
    <>
      {/* Web: foto suasana */}
      <section className="relative hidden h-[34rem] text-white lg:block xl:h-[38rem]">
        <Slideshow foto={foto} />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-center px-5">
          {mundur && <div>{mundur}</div>}
          <h1 className="max-w-3xl font-judul text-7xl font-extrabold uppercase leading-[0.98]">{judul}</h1>
          <p className="mt-5 max-w-2xl text-xl">{subjudul}</p>
          <div className="mt-8 flex gap-3">
            {buka && (
              <Link href={`/daftar/${utama.slug}`} className="rounded-xl bg-merah px-8 py-4 font-bold hover:bg-merah-tua">Daftarkan Tim</Link>
            )}
            <Link href="/tournaments" className="rounded-xl border-2 border-white px-8 py-3.5 font-bold">
              Lihat Turnamen
            </Link>
          </div>
        </div>
      </section>

      {/* HP: foto suasana, lalu flyer */}
      <div className="bg-abu lg:hidden">
        {foto.length > 0 && (
          <section aria-label="Foto suasana" className="relative aspect-[16/9] w-full">
            <Slideshow foto={foto} polos />
          </section>
        )}
        <section className="bg-gradient-to-br from-merah to-merah-tua px-4 pb-6 pt-5 text-center text-white">
          {mundur && <div>{mundur}</div>}
          <p className="inline-block rounded-full border border-emas px-4 py-1 text-sm font-bold text-[#ffe3a1]">
            {utama ? "Turnamen unggulan" : site.organisasi}
          </p>
          {utama?.kv_path ? (
            <>
              <h1 className={teksKhusus ? "mt-4 font-judul text-[clamp(1.75rem,9vw,2.5rem)] font-extrabold uppercase leading-none [overflow-wrap:anywhere]" : "sr-only"}>{judul}</h1>
              {teks?.hero_subtitle && <p className="mt-2">{teks.hero_subtitle}</p>}
              <Link href={`/tournaments/${utama.slug}`} className="mx-auto mt-4 block max-w-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={urlMedia(utama.kv_path)!}
                  alt={`Flyer ${judul}. Tanggal: ${tanggal(utama)}. Venue: ${utama.venue ?? "belum ditentukan"}.`}
                  loading="lazy"
                  className="aspect-[4/5] w-full rounded-2xl object-contain"
                />
              </Link>
            </>
          ) : (
            <h1 className="mt-4 font-judul text-[clamp(2rem,10.5vw,3rem)] font-extrabold uppercase leading-none [overflow-wrap:anywhere]">{judul}</h1>
          )}
          {!utama?.kv_path && teks?.hero_subtitle && <p className="mt-3">{teks.hero_subtitle}</p>}
        </section>
        <div className="mx-auto max-w-lg space-y-3 px-4 py-4">
          {utama && <Angka k={utama} />}
          {utama && <InfoEvent k={utama} />}
          {buka && (
            <Link href={`/daftar/${utama.slug}`} className="block rounded-xl bg-merah p-4 text-center font-bold text-white">Daftarkan Tim</Link>
          )}
          <Link href="/tournaments" className="block rounded-xl border border-gray-300 bg-white p-4 text-center font-bold">
            Lihat Turnamen
          </Link>
        </div>
      </div>

      {sponsor.length > 0 && <section id="sponsor" className="bg-[#221a1d] py-12 text-white">
        <div className="mx-auto max-w-7xl px-5">
          <h2 className={h2}>Sponsor &amp; mitra</h2>
          <div className="mt-3 h-1 w-40 bg-gradient-to-r from-emas to-transparent" />
        </div>
        <SponsorBerjalan sponsor={sponsor} />
      </section>}

      <section className="muncul bg-abu py-14">
        <div className="mx-auto max-w-7xl px-5">
          <h2 className={`${h2} mb-6`}>Turnamen GSL</h2>
          <TournamentList items={items} samping={dekat && <TurnamenTerdekat k={dekat} data={pesertaDekat} />} idSamping={dekat?.id} />
        </div>
      </section>

      {adaLaga && <section id="pertandingan" className="muncul mx-auto max-w-7xl px-5 py-16">
        <h2 className={h2}>Pusat pertandingan</h2>
        <MatchCenter laga={laga ?? []} />
      </section>}

      <section id="daftar" className="muncul bg-tinta py-16 text-white">
        <div className="mx-auto max-w-7xl px-5">
          <h2 className={h2}>Cara mendaftarkan tim</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/daftar" className="rounded bg-merah px-6 py-3 font-bold text-white">Daftar Tim</Link>
            <Link href="/status" className="rounded border-2 border-white px-6 py-2.5 font-bold">Cek Status</Link>
            <Link href="/cara-daftar" className="rounded border-2 border-white px-6 py-2.5 font-bold">Cara Daftar &amp; FAQ</Link>
          </div>
          <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {langkah.map(([judul, teks], i) => (
              <li key={judul} className="border-t-4 border-emas pt-4">
                <strong className="text-xl">{i + 1}. {judul}</strong>
                <p className="mt-2 text-gray-300">{teks}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {berita.length > 0 && <section id="berita" className="muncul mx-auto max-w-7xl px-5 py-16">
        <h2 className={h2}>Berita &amp; dokumentasi</h2>
        <ul className="mt-6 grid gap-5 sm:grid-cols-3">{berita.map((b) => <KartuBerita key={b.id} b={b} />)}</ul>
        <div className="mt-6 flex flex-wrap gap-5 font-semibold text-merah underline">
          <Link href="/berita">Semua berita</Link>
          <Link href="/dokumentasi">Foto dokumentasi</Link>
        </div>
      </section>}

    </>
  );
}
