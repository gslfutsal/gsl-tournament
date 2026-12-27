/* eslint-disable @next/next/no-img-element */
import { urlMedia } from "@/lib/format";
import { wajibMedia } from "@/lib/media";
import { hapusFoto } from "./actions";
import FormFoto from "./FormFoto";

export default async function Page({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { supabase } = await wajibMedia();
  const { pesan } = await searchParams;
  const { data, error } = await supabase.from("hero_slides").select("*").order("created_at", { ascending: false });
  if (error) return <p>Data gagal dibaca. Pastikan 14-tampilan.sql sudah dijalankan.</p>;
  const foto = (data ?? []) as unknown as { id: string; image_path: string }[];

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Foto Beranda</h1>
      <p className="mt-2">Foto suasana yang berganti otomatis di bagian atas beranda, baik di HP maupun laptop. Gunakan foto mendatar (1920 × 900). Maksimal 8 foto.</p>
      {pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{pesan.slice(0, 200)}</p>}
      {foto.length < 8 && <FormFoto sisa={8 - foto.length} />}
      {foto.length === 0 && <p className="mt-6">Belum ada foto. Beranda memakai latar merah.</p>}
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {foto.map((x) => (
          <li key={x.id} className="rounded-lg border border-gray-200 bg-white p-2">
            <img src={urlMedia(x.image_path)!} alt="Foto beranda" className="aspect-video w-full rounded object-cover" />
            <form action={hapusFoto} className="mt-2">
              <input type="hidden" name="id" value={x.id} />
              <button type="submit" className="min-h-11 rounded border border-gray-300 px-4 font-semibold text-merah">Hapus</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
