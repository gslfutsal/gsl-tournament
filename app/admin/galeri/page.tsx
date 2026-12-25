/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { urlMedia } from "@/lib/format";
import type { Foto } from "@/lib/konten";
import { wajibMedia } from "@/lib/media";
import { hapusFoto } from "./actions";
import FormFoto from "./FormFoto";

export default async function Page({ searchParams }: { searchParams: Promise<{ pesan?: string; hal?: string }> }) {
  const { supabase } = await wajibMedia();
  const q = await searchParams;
  const hal = Math.max(1, Number(q.hal) || 1);
  const { data, error } = await supabase.from("gallery").select("*").order("created_at", { ascending: false }).order("id").range((hal - 1) * 24, hal * 24);
  if (error) return <p>Data gagal dibaca. Pastikan 11-fase9.sql sudah dijalankan.</p>;
  const foto = (data ?? []) as unknown as Foto[];

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Dokumentasi</h1>
      {q.pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{q.pesan.slice(0, 200)}</p>}
      <FormFoto />
      {foto.length === 0 && <p className="mt-6">Belum ada foto.</p>}
      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        {foto.slice(0, 24).map((x) => (
          <li key={x.id} className="rounded-lg border border-gray-200 bg-white p-2">
            <img src={urlMedia(x.image_path)!} alt={x.caption ?? "Dokumentasi"} className="aspect-[4/3] w-full rounded object-cover" />
            {x.caption && <p className="mt-1 text-sm">{x.caption}</p>}
            <form action={hapusFoto} className="mt-2">
              <input type="hidden" name="id" value={x.id} />
              <button type="submit" className="min-h-11 rounded border border-gray-300 px-4 font-semibold text-merah">Hapus</button>
            </form>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex gap-4 font-semibold text-merah">
        {hal > 1 && <Link href={`/admin/galeri?hal=${hal - 1}`}>← Lebih baru</Link>}
        {foto.length > 24 && <Link href={`/admin/galeri?hal=${hal + 1}`}>Lebih lama →</Link>}
      </div>
    </>
  );
}
