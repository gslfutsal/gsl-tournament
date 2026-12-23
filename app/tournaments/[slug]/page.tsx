import type { Metadata } from "next";
import fs from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { belumDitentukan, belumDiumumkan, namaTampil, site, tournaments } from "@/lib/data";

// KV potret 4:5 dibaca dari public/kv-<slug>.jpg (atau .jpeg, .png, .webp).
function cariKv(slug: string) {
  const nama = ["jpg", "jpeg", "png", "webp"].map((x) => `kv-${slug}.${x}`);
  const ada = nama.find((n) => fs.existsSync(path.join(process.cwd(), "public", n)));
  return ada ? `/${ada}` : null;
}

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return tournaments.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = tournaments.find((x) => x.slug === slug);
  return { title: t ? namaTampil(t) : "Turnamen tidak ditemukan" };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const t = tournaments.find((x) => x.slug === slug);
  if (!t) notFound();
  const kv = cariKv(t.slug);

  const info = [
    ["Penyelenggara", site.organisasi],
    ["Peserta", t.peserta],
    ["Target tim", `${t.targetTim} tim`],
    ["Durasi", t.durasi],
    ["Tanggal", belumDitentukan(t.tanggal)],
    ["Venue", belumDitentukan(t.venue)],
    ["Biaya pendaftaran", belumDiumumkan(t.biaya)],
    ["Status pendaftaran", belumDiumumkan(t.statusPendaftaran)],
  ];

  return (
    <article
      className={`mx-auto min-h-[60vh] px-5 py-14 ${kv ? "grid max-w-6xl items-start gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : "max-w-4xl"}`}
    >
      {kv && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={kv} alt={`Poster ${namaTampil(t)}`} className="mx-auto aspect-[4/5] w-full max-w-md rounded-lg bg-abu object-contain" />
      )}
      <div>
      <p className="font-bold text-[#7a5a08]">{t.status} · {t.olahraga}</p>
      <h1 className="mt-2 font-judul text-5xl font-extrabold uppercase leading-none md:text-6xl">{namaTampil(t)}</h1>
      <div className="my-6 h-1.5 w-28 bg-emas" />
      <dl className="divide-y divide-gray-200 border-y border-gray-200">
        {info.map(([k, v]) => (
          <div key={k} className="flex flex-wrap justify-between gap-2 py-4">
            <dt className="text-gray-600">{k}</dt>
            <dd className="font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      </div>
    </article>
  );
}
