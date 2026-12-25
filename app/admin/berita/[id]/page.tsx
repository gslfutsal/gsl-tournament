import Link from "next/link";
import { notFound } from "next/navigation";
import type { Berita } from "@/lib/konten";
import { wajibMedia } from "@/lib/media";
import { hapusBerita } from "../actions";
import FormBerita from "../FormBerita";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }> };

export default async function Page({ params, searchParams }: Props) {
  const { supabase } = await wajibMedia();
  const { id } = await params;
  const { pesan } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await supabase.from("news").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const b = data as unknown as Berita;

  return (
    <>
      <Link href="/admin/berita" className="font-semibold text-merah">← Semua berita</Link>
      {pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{pesan.slice(0, 200)}</p>}
      <div className="mt-4 rounded-lg border border-gray-200 bg-white p-5">
        <FormBerita b={b} />
      </div>
      <form action={hapusBerita} className="mt-6 rounded-lg border border-gray-200 bg-white p-5">
        <input type="hidden" name="id" value={b.id} />
        <label className="flex items-center gap-3"><input type="checkbox" name="yakin" required className="h-5 w-5" /> Saya yakin ingin menghapus berita ini</label>
        <button type="submit" className="mt-3 rounded border-2 border-merah px-6 py-3 font-bold text-merah">Hapus berita</button>
      </form>
    </>
  );
}
