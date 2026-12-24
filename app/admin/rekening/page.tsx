import { redirect } from "next/navigation";
import { wajibStaf } from "@/lib/auth";
import { hapusRekening, tambahRekening } from "./actions";

type Rekening = { id: string; bank_name: string; account_number: string; account_holder: string };
const input = "w-full rounded border border-gray-300 px-3 py-3 font-normal";

export default async function Page({ searchParams }: { searchParams: Promise<{ gagal?: string }> }) {
  const { supabase, peran, superAdmin } = await wajibStaf();
  if (!superAdmin && !peran.includes("finance_admin")) redirect("/admin");
  const { gagal } = await searchParams;
  const { data, error } = await supabase.from("bank_accounts").select("*").order("bank_name");
  if (error) return <p>Data gagal dibaca. Pastikan 06-fase5.sql sudah dijalankan.</p>;

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Rekening pembayaran</h1>
      <p className="mt-2">Rekening di sini tampil di formulir pendaftaran publik.</p>
      {gagal && <p role="alert" className="mt-3 font-semibold text-merah">Gagal disimpan. Nomor rekening harus 5–20 angka.</p>}
      <form action={tambahRekening} className="mt-6 grid gap-3 rounded-lg border border-gray-200 bg-white p-5 sm:grid-cols-3">
        <label className="font-semibold">Bank<input name="bank_name" required maxLength={60} className={input} /></label>
        <label className="font-semibold">Nomor rekening<input name="account_number" required inputMode="numeric" maxLength={25} className={input} /></label>
        <label className="font-semibold">Atas nama<input name="account_holder" required maxLength={100} className={input} /></label>
        <button type="submit" className="rounded bg-merah px-6 py-3 font-bold text-white sm:col-span-3">Tambah rekening</button>
      </form>
      <ul className="mt-6 space-y-3">
        {((data ?? []) as Rekening[]).map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-5">
            <span>{r.bank_name} <strong>{r.account_number}</strong> a.n. {r.account_holder}</span>
            <form action={hapusRekening}>
              <input type="hidden" name="id" value={r.id} />
              <button type="submit" className="min-h-11 rounded border border-gray-300 px-4 font-semibold text-merah">Hapus</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
