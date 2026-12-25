import type { Metadata } from "next";
import KartuBerita from "@/components/KartuBerita";
import { daftarBerita } from "@/lib/konten";

export const metadata: Metadata = { title: "Berita" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const berita = await daftarBerita();
  return (
    <section className="mx-auto min-h-[60vh] max-w-7xl px-5 py-14">
      <h1 className="font-judul text-5xl font-extrabold uppercase">Berita</h1>
      {berita.length === 0 && <p className="mt-6">Belum ada berita yang diterbitkan.</p>}
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{berita.map((b) => <KartuBerita key={b.id} b={b} />)}</ul>
    </section>
  );
}
