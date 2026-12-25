import Link from "next/link";
import { tanggalBerita, type Berita } from "@/lib/konten";
import { wajibMedia } from "@/lib/media";
import FormBerita from "./FormBerita";

export default async function Page({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { supabase } = await wajibMedia();
  const { pesan } = await searchParams;
  const { data, error } = await supabase.from("news").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) return <p>Data gagal dibaca. Pastikan 11-fase9.sql sudah dijalankan.</p>;
  const daftar = (data ?? []) as unknown as Berita[];

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Berita</h1>
      {pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{pesan.slice(0, 200)}</p>}
      <details className="mt-4 rounded-lg border border-gray-200 bg-white p-5">
        <summary className="cursor-pointer font-bold">+ Tulis berita</summary>
        <FormBerita />
      </details>
      {daftar.length === 0 && <p className="mt-6">Belum ada berita.</p>}
      <ul className="mt-6 space-y-3">
        {daftar.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-5">
            <div>
              <p className="font-bold">{b.title}</p>
              <p className="text-sm text-gray-600">{b.is_published ? "Terbit" : "Draf"} · {tanggalBerita(b.created_at)}</p>
            </div>
            <Link href={`/admin/berita/${b.id}`} className="rounded border-2 border-tinta px-5 py-2.5 font-bold">Ubah</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
