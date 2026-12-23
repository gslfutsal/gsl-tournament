import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto min-h-[60vh] max-w-3xl px-5 py-20 text-center">
      <h1 className="font-judul text-5xl font-extrabold uppercase">Halaman tidak ditemukan</h1>
      <Link href="/" className="mt-8 inline-block rounded bg-merah px-6 py-3 font-bold text-white">
        Kembali ke beranda
      </Link>
    </section>
  );
}
