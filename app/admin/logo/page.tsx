/* eslint-disable @next/next/no-img-element */
import { wajibSuperAdmin } from "@/lib/auth";
import { urlMedia } from "@/lib/format";
import { simpanLogo } from "./actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { supabase } = await wajibSuperAdmin();
  const { pesan } = await searchParams;
  const { data, error } = await supabase.from("site_settings").select("logo_path").eq("id", 1).maybeSingle();
  if (error) return <p>Data gagal dibaca. Pastikan 13-logo.sql sudah dijalankan.</p>;
  const logo = urlMedia((data as unknown as { logo_path: string | null } | null)?.logo_path ?? null);

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Logo GSL</h1>
      {pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{pesan.slice(0, 200)}</p>}
      <div className="mt-4 rounded-lg border border-gray-200 bg-white p-5">
        {logo ? <img src={logo} alt="Logo GSL saat ini" className="h-24 w-auto" /> : <p>Belum ada logo yang diunggah.</p>}
        <form action={simpanLogo} className="mt-4">
          <label className="block font-semibold">
            Logo resmi (PNG transparan paling baik, maksimal 3 MB)
            <input type="file" name="file" required accept="image/png,image/jpeg,image/webp" className="mt-2 block w-full font-normal" />
          </label>
          <button type="submit" className="mt-4 rounded bg-merah px-6 py-3 font-bold text-white">Unggah logo</button>
        </form>
        {logo && (
          <form action={simpanLogo} className="mt-3">
            <button type="submit" name="aksi" value="hapus" className="min-h-11 rounded border border-gray-300 px-4 font-semibold text-merah">Hapus logo</button>
          </form>
        )}
      </div>
    </>
  );
}
