/* eslint-disable @next/next/no-img-element */
import AturLogo from "@/components/AturLogo";
import { urlMedia } from "@/lib/format";
import type { Sponsor } from "@/lib/konten";
import { wajibMedia } from "@/lib/media";
import { gantiLogo, hapusSponsor, simpanSponsor } from "./actions";

const kotak = "mt-4 rounded-lg border border-gray-200 bg-white p-5";
const input = "mt-1 w-full rounded border border-gray-300 px-3 py-2.5 font-normal";

export default async function Page({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { supabase } = await wajibMedia();
  const { pesan } = await searchParams;
  const { data, error } = await supabase.from("sponsors").select("*").order("sort").order("created_at");
  if (error) return <p>Data gagal dibaca. Pastikan 11-fase9.sql sudah dijalankan.</p>;
  const daftar = (data ?? []) as unknown as Sponsor[];

  const isian = (s?: Sponsor) => (
    <>
      <label className="font-semibold">Nama sponsor<input name="name" required maxLength={80} defaultValue={s?.name} className={input} /></label>
      <label className="font-semibold">Tautan (boleh kosong)<input name="url" type="url" maxLength={300} placeholder="https://" defaultValue={s?.url ?? ""} className={input} /></label>
      <label className="font-semibold">
        Jenis (untuk poster)
        <select name="kind" defaultValue={s?.kind ?? "sponsor"} className={`${input} bg-white`}>
          <option value="sponsor">Sponsor</option>
          <option value="support">Support</option>
          <option value="media">Media Partner</option>
        </select>
      </label>
      <label className="font-semibold">Urutan tampil (angka kecil di depan)<input name="sort" type="number" defaultValue={s?.sort ?? 0} className={input} /></label>
    </>
  );

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Sponsor</h1>
      {pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{pesan.slice(0, 200)}</p>}
      <form action={simpanSponsor} className={`${kotak} grid gap-4 sm:grid-cols-2`}>
        {isian()}
        <div className="font-semibold sm:col-span-2">Logo (PNG, JPG, WebP)<AturLogo /></div>
        <button type="submit" className="rounded bg-merah px-6 py-3 font-bold text-white sm:col-span-2">Tambah sponsor</button>
      </form>
      {daftar.length === 0 && <p className="mt-6">Belum ada sponsor.</p>}
      {daftar.map((s) => (
        <div key={s.id} className={kotak}>
          <img src={urlMedia(s.logo_path)!} alt={s.name} className="h-16 w-auto" />
          <form key={s.logo_path} action={gantiLogo} className="mt-3">
            <input type="hidden" name="id" value={s.id} />
            <AturLogo url={urlMedia(s.logo_path)!} tombolSimpan="Simpan ukuran logo" />
          </form>
          <form action={simpanSponsor} className="mt-3 grid gap-3 sm:grid-cols-3">
            <input type="hidden" name="id" value={s.id} />
            {isian(s)}
            <button type="submit" className="min-h-11 rounded border border-gray-300 px-4 font-semibold sm:col-span-3">Simpan perubahan</button>
          </form>
          <form action={hapusSponsor} className="mt-3">
            <input type="hidden" name="id" value={s.id} />
            <button type="submit" className="min-h-11 rounded border border-gray-300 px-4 font-semibold text-merah">Hapus {s.name}</button>
          </form>
        </div>
      ))}
    </>
  );
}
