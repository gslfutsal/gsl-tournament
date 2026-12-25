import Link from "next/link";
import TournamentList from "@/components/TournamentList";
import MatchCenter from "@/components/MatchCenter";
import { site } from "@/lib/data";
import { namaTampil, tanggal, urlMedia } from "@/lib/format";
import { daftarKompetisi } from "@/lib/tournaments";
import { jadwalPublik } from "@/lib/laga";
import KartuBerita from "@/components/KartuBerita";
import { daftarBerita, daftarSponsor } from "@/lib/konten";

const langkah = [
  ["Isi data tim", "Data tim, manajer, dan pemain."],
  ["Unggah dokumen", "Dokumen persyaratan dan bukti bayar jika diperlukan."],
  ["Simpan nomor registrasi", "Dipakai untuk mengecek status pendaftaran."],
  ["Tunggu verifikasi", "Tim resmi terdaftar setelah diverifikasi admin."],
];

const h2 = "font-judul text-4xl font-extrabold uppercase leading-none md:text-5xl";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [items, laga, berita, sponsor] = await Promise.all([daftarKompetisi(), jadwalPublik(), daftarBerita(3), daftarSponsor()]);
  const utama = ["ongoing", "upcoming", "finished"].map((s) => items?.find((k) => k.status === s)).find(Boolean);
  return (
    <>
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 lg:grid-cols-2 lg:py-20">
        <div>
          <h1 className="font-judul text-6xl font-extrabold uppercase italic leading-[0.95] md:text-8xl">
            {site.judul} <span className="text-merah">{site.judulAksen}</span>
          </h1>
          <div className="my-7 h-1.5 w-28 bg-emas" />
          <p className="max-w-lg text-xl text-gray-700">{site.deskripsi}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/tournaments" className="rounded bg-merah px-7 py-4 font-bold text-white hover:bg-merah-tua">
              Lihat Turnamen
            </Link>
            <Link href="/#daftar" className="rounded border-2 border-tinta px-7 py-3.5 font-bold">
              Cara Mendaftar
            </Link>
          </div>
        </div>

        {utama?.kv_path ? (
          // Flyer yang diunggah admin di Kompetisi > Kelola (KV potret 4:5)
          <div className="mx-auto w-full max-w-md">
            <Link href={`/tournaments/${utama.slug}`} className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={urlMedia(utama.kv_path)!}
                alt={`Flyer ${namaTampil(utama)}. Tanggal: ${tanggal(utama)}. Venue: ${utama.venue ?? "belum ditentukan"}.`}
                className="aspect-[4/5] w-full rounded-lg bg-abu object-contain"
              />
            </Link>
            <Link href={`/tournaments/${utama.slug}`} className="mt-4 block rounded bg-merah p-4 text-center font-bold text-white hover:bg-merah-tua">
              Lihat Detail Turnamen
            </Link>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-lg bg-merah text-white">
            <svg aria-hidden="true" viewBox="0 0 560 480" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" fill="none" stroke="#fff" strokeOpacity="0.2" strokeWidth="3">
              <rect x="24" y="24" width="512" height="432" />
              <line x1="24" y1="240" x2="536" y2="240" />
              <circle cx="280" cy="240" r="78" />
              <path d="M160 24 A120 120 0 0 0 400 24" />
              <path d="M160 456 A120 120 0 0 1 400 456" />
            </svg>
            <div className="relative min-h-80 p-7 md:p-12">
              {utama ? (
                <>
                  <p className="font-bold text-[#ffe3a1]">Turnamen unggulan</p>
                  <h2 className="mt-3 font-judul text-4xl font-extrabold uppercase leading-none md:text-5xl">{namaTampil(utama)}</h2>
                  <p className="mt-7 flex flex-wrap justify-between gap-3 border-y-2 border-emas py-4 text-lg font-bold">
                    {utama.team_quota && <span>Kuota {utama.team_quota} tim</span>}
                    {utama.participant_level && <span>{utama.participant_level}</span>}
                    {utama.duration_days && <span>{utama.duration_days} hari</span>}
                  </p>
                  <p className="mt-5">Tanggal: <strong>{tanggal(utama)}</strong></p>
                  <p className="mt-1">Venue: <strong>{utama.venue ?? "Belum ditentukan"}</strong></p>
                  <Link href={`/tournaments/${utama.slug}`} className="mt-7 block rounded bg-white p-4 text-center font-bold text-merah">
                    Lihat Detail Turnamen
                  </Link>
                </>
              ) : (
                <p className="text-xl font-bold">Belum ada turnamen yang diterbitkan.</p>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="bg-abu py-16">
        <div className="mx-auto max-w-7xl px-5">
          <h2 className={`${h2} mb-6`}>Daftar turnamen</h2>
          <TournamentList items={items} />
        </div>
      </section>

      <section id="pertandingan" className="mx-auto max-w-7xl px-5 py-16">
        <h2 className={h2}>Pusat pertandingan</h2>
        <MatchCenter laga={laga ?? []} />
      </section>

      <section id="daftar" className="bg-tinta py-16 text-white">
        <div className="mx-auto max-w-7xl px-5">
          <h2 className={h2}>Cara mendaftarkan tim</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/daftar" className="rounded bg-merah px-6 py-3 font-bold text-white">Daftar Tim</Link>
            <Link href="/status" className="rounded border-2 border-white px-6 py-2.5 font-bold">Cek Status</Link>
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

      <section id="berita" className="mx-auto max-w-7xl px-5 py-16">
        <h2 className={h2}>Berita &amp; dokumentasi</h2>
        {berita.length === 0 && <p className="mt-4 text-gray-700">Belum ada berita yang diterbitkan.</p>}
        <ul className="mt-6 grid gap-5 sm:grid-cols-3">{berita.map((b) => <KartuBerita key={b.id} b={b} />)}</ul>
        <div className="mt-6 flex flex-wrap gap-5 font-semibold text-merah underline">
          <Link href="/berita">Semua berita</Link>
          <Link href="/dokumentasi">Foto dokumentasi</Link>
        </div>
      </section>

      <section id="sponsor" className="border-t border-gray-200">
        <div className="mx-auto max-w-7xl px-5 py-16 text-center">
          <h2 className={h2}>Sponsor &amp; mitra</h2>
          {sponsor.length === 0 && <p className="mt-4 text-gray-700">Belum ada sponsor yang diumumkan.</p>}
          <ul className="mt-8 flex flex-wrap items-center justify-center gap-10">
            {sponsor.map((s) => {
              // eslint-disable-next-line @next/next/no-img-element
              const logo = <img src={urlMedia(s.logo_path)!} alt={s.name} className="h-16 w-auto max-w-48 object-contain md:h-20" />;
              return <li key={s.id}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer sponsored">{logo}</a> : logo}</li>;
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
