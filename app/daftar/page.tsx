import type { Metadata } from "next";
import Link from "next/link";
import { namaTampil } from "@/lib/format";
import { daftarKompetisi } from "@/lib/tournaments";

export const metadata: Metadata = { title: "Pendaftaran Tim" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const buka = (await daftarKompetisi())?.filter((k) => k.registration_status === "Dibuka" && k.status !== "finished") ?? [];
  return (
    <section className="mx-auto min-h-[60vh] max-w-3xl px-5 py-14">
      <h1 className="font-judul text-5xl font-extrabold uppercase">Pendaftaran tim</h1>
      {buka.length === 0 && <p className="mt-6">Belum ada pendaftaran yang dibuka.</p>}
      <ul className="mt-6 space-y-3">
        {buka.map((k) => (
          <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-5">
            <strong>{namaTampil(k)}</strong>
            <Link href={`/daftar/${k.slug}`} className="rounded bg-merah px-6 py-3 font-bold text-white">Daftar Tim</Link>
          </li>
        ))}
      </ul>
      <Link href="/status" className="mt-8 inline-block font-semibold text-merah underline">Cek status pendaftaran</Link>
    </section>
  );
}
