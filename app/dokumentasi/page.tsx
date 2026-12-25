/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { urlMedia } from "@/lib/format";
import { daftarFoto } from "@/lib/konten";

export const metadata: Metadata = { title: "Dokumentasi" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ hal?: string }> }) {
  const hal = Math.max(1, Math.floor(Number((await searchParams).hal)) || 1);
  const foto = await daftarFoto(hal);
  return (
    <section className="mx-auto min-h-[60vh] max-w-7xl px-5 py-14">
      <h1 className="font-judul text-5xl font-extrabold uppercase">Dokumentasi</h1>
      {foto.length === 0 && <p className="mt-6">Belum ada foto dokumentasi.</p>}
      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        {foto.slice(0, 24).map((x) => (
          <li key={x.id}>
            <a href={urlMedia(x.image_path)!} target="_blank" rel="noreferrer">
              <img src={urlMedia(x.image_path)!} alt={x.caption ?? "Dokumentasi turnamen"} loading="lazy" className="aspect-[4/3] w-full rounded-lg object-cover" />
            </a>
            {x.caption && <p className="mt-1 text-sm text-gray-700">{x.caption}</p>}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex gap-4 font-semibold text-merah">
        {hal > 1 && <Link href={`/dokumentasi?hal=${hal - 1}`}>← Lebih baru</Link>}
        {foto.length > 24 && <Link href={`/dokumentasi?hal=${hal + 1}`}>Lebih lama →</Link>}
      </div>
    </section>
  );
}
