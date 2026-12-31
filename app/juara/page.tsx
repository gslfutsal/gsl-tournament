import type { Metadata } from "next";
import Link from "next/link";
import KartuJuara from "@/components/KartuJuara";
import { daftarJuara } from "@/lib/juara";
import { jadwalUmum } from "@/lib/publik";

export const metadata: Metadata = { title: "Daftar Juara", description: "Juara turnamen Galeri Sepakbola Lampung." };
export const revalidate = 60;

export default async function Page() {
  const semua = await jadwalUmum();
  const juara = daftarJuara(semua ?? []);
  return (
    <section className="min-h-[60vh] bg-abu py-14">
      <div className="mx-auto max-w-3xl px-5">
        <h1 className="font-judul text-5xl font-extrabold uppercase">Daftar juara</h1>
        {semua === null && <p className="mt-6">Data gagal dibaca. Coba muat ulang.</p>}
        {semua !== null && juara.length === 0 && <p className="mt-6">Belum ada turnamen yang selesai. Juara tampil di sini setelah laga final dimainkan.</p>}
        {juara.map((j) => (
          <div key={j.slug} className="mt-8">
            <h2 className="mb-3 font-judul text-3xl font-extrabold uppercase">{j.kompetisi}</h2>
            <KartuJuara j={j} />
            <div className="mt-3 flex flex-wrap gap-4 font-semibold text-merah underline">
              <Link href={`/jadwal?k=${j.slug}`}>Semua hasil &amp; bagan</Link>
              <Link href="/dokumentasi">Foto dokumentasi</Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
