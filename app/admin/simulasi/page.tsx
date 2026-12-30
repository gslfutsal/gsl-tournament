import Link from "next/link";
import { wajibSuperAdmin } from "@/lib/auth";
import { buatSimulasi, hapusSimulasi } from "./actions";

const input = "mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2.5 font-normal";
const tombol = "rounded border-2 border-tinta px-5 py-2.5 font-bold";

export default async function Page({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { supabase } = await wajibSuperAdmin();
  const { pesan } = await searchParams;
  const { data, error } = await supabase.from("competitions").select("id,name").eq("is_simulation", true).order("created_at", { ascending: false });
  if (error) return <p>Data gagal dibaca. Pastikan 21-simulasi.sql sudah dijalankan.</p>;
  const daftar = (data ?? []) as unknown as { id: string; name: string }[];

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Simulasi</h1>
      <p className="mt-2">Coba grup, bagan, skor, kartu, dan klasemen tanpa menunggu pendaftar. Simulasi tidak terlihat oleh publik dan tidak tercampur dengan data pendaftaran asli.</p>
      {pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{pesan.slice(0, 200)}</p>}

      <form action={buatSimulasi} className="mt-4 space-y-3 rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="font-bold">Buat simulasi baru</h2>
        <label className="block font-semibold">
          Nama simulasi (boleh kosong)
          <input name="nama" maxLength={60} className={input} />
        </label>
        <label className="block font-semibold">
          Nama tim, satu baris satu tim (4 sampai 32 tim)
          <textarea name="tim" rows={10} required maxLength={4000} className={input} />
        </label>
        <p className="text-sm text-gray-600">Untuk fase grup isi 8 atau 16 tim. Setiap tim otomatis mendapat 10 pemain tiruan.</p>
        <label className="block font-semibold">
          Tim lolos per grup
          <select name="lolos" defaultValue="2" className={input}>
            <option value="2">2 tim</option>
            <option value="1">1 tim</option>
          </select>
        </label>
        <button type="submit" className="rounded bg-merah px-6 py-3 font-bold text-white">Buat simulasi</button>
      </form>

      <ul className="mt-6 space-y-3">
        {daftar.map((s) => (
          <li key={s.id} className="rounded-lg border border-gray-200 bg-white p-5">
            <p className="font-bold">{s.name}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`/admin/pertandingan?k=${s.id}`} className={tombol}>Atur pertandingan</Link>
              <Link href={`/admin/simulasi/${s.id}`} className={tombol}>Skor acak & hasil</Link>
            </div>
            <form action={hapusSimulasi} className="mt-4 flex flex-wrap items-center gap-3">
              <input type="hidden" name="comp" value={s.id} />
              <label className="flex items-center gap-2">
                <input type="checkbox" name="yakin" required className="h-5 w-5" /> Yakin hapus simulasi ini
              </label>
              <button type="submit" className="min-h-11 rounded border-2 border-merah px-4 font-bold text-merah">Hapus</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
