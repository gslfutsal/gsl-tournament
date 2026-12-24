/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site } from "@/lib/data";
import { biaya, namaStatus, namaTampil, tanggal, urlMedia } from "@/lib/format";
import { satuKompetisi } from "@/lib/tournaments";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const hasil = await satuKompetisi((await params).slug);
  return { title: hasil ? namaTampil(hasil.k) : "Turnamen tidak ditemukan" };
}

export default async function Page({ params }: Props) {
  const hasil = await satuKompetisi((await params).slug);
  if (!hasil) notFound();
  const { k, kategori } = hasil;
  const kv = urlMedia(k.kv_path);
  const logo = urlMedia(k.logo_path);

  const info = [
    ["Penyelenggara", site.organisasi],
    ["Peserta", k.participant_level ?? "Belum ditentukan"],
    ["Kuota", k.team_quota ? `${k.team_quota} tim` : "Belum ditentukan"],
    ["Durasi", k.duration_days ? `${k.duration_days} hari` : "Belum ditentukan"],
    ["Tanggal", tanggal(k)],
    ["Venue", k.venue ?? "Belum ditentukan"],
    ["Format pertandingan", k.match_format ?? "Belum ditentukan"],
    ["Biaya pendaftaran", biaya(k)],
    ["Status pendaftaran", k.registration_status ?? "Belum diumumkan"],
  ];
  const unduhan = [
    ["Unduh Peraturan Pertandingan", k.rules_pdf_path, `peraturan-${k.slug}.pdf`],
  ].filter(([, path]) => path);
  const h2 = "mt-10 font-judul text-3xl font-extrabold uppercase";

  return (
    <article
      className={`mx-auto min-h-[60vh] px-5 py-14 ${kv ? "grid max-w-6xl items-start gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : "max-w-4xl"}`}
    >
      {kv && (
        <img src={kv} alt={`Poster ${namaTampil(k)}`} className="mx-auto aspect-[4/5] w-full max-w-md rounded-lg bg-abu object-contain" />
      )}
      <div>
        {logo && <img src={logo} alt={`Logo ${namaTampil(k)}`} className="mb-4 h-24 w-auto" />}
        <p className="font-bold text-[#7a5a08]">{[namaStatus[k.status], k.sport].filter(Boolean).join(" · ")}</p>
        <h1 className="mt-2 font-judul text-5xl font-extrabold uppercase leading-none md:text-6xl">{namaTampil(k)}</h1>
        <div className="my-6 h-1.5 w-28 bg-emas" />
        {k.description && <p className="mb-6 whitespace-pre-line">{k.description}</p>}
        <dl className="divide-y divide-gray-200 border-y border-gray-200">
          {info.map(([label, nilai]) => (
            <div key={label} className="flex flex-wrap justify-between gap-2 py-4">
              <dt className="text-gray-600">{label}</dt>
              <dd className="font-bold">{nilai}</dd>
            </div>
          ))}
        </dl>
        {k.registration_status === "Dibuka" && k.status !== "finished" && (
          <Link href={`/daftar/${k.slug}`} className="mt-6 inline-block rounded bg-merah px-8 py-4 font-bold text-white hover:bg-merah-tua">
            Daftar Tim
          </Link>
        )}
        <div className="mt-4">
          <Link href={`/jadwal?k=${k.slug}`} className="font-semibold text-merah underline">Jadwal, hasil, dan top skor</Link>
        </div>
        {unduhan.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-3">
            {unduhan.map(([label, path, namaFile]) => (
              <a key={label} href={`${urlMedia(path)}?download=${namaFile}`} className="rounded bg-merah px-6 py-3 font-bold text-white hover:bg-merah-tua">
                {label} (PDF)
              </a>
            ))}
          </div>
        )}
        {kategori.length > 0 && (
          <>
            <h2 className={h2}>Kategori</h2>
            <ul className="mt-3 space-y-2">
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
            <p className="mt-3 whitespace-pre-line">{k.rules}</p>
          </>
        )}
      </div>
    </article>
  );
}
