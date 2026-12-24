"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";

type Hasil = { tim: string; sekolah: string; kompetisi: string; status: string; pembayaran: string; catatan: string | null };

const status: Record<string, string> = { menunggu: "Menunggu verifikasi", disetujui: "Disetujui (resmi terdaftar)", ditolak: "Ditolak" };
const bayar: Record<string, string> = { menunggu: "Menunggu pengecekan", lunas: "Lunas", ditolak: "Ditolak", gratis: "Gratis" };
const input = "w-full rounded border border-gray-300 px-3 py-3 font-normal";

export default function Page() {
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [pesan, setPesan] = useState("");

  async function cek(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setHasil(null);
    setPesan("Memeriksa...");
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return setPesan("Layanan belum aktif.");
    const db = createClient(url, key, { auth: { persistSession: false } });
    const r = await db.rpc("cek_status", { nomor: String(f.get("nomor")), wa: String(f.get("wa")) });
    if (r.error) return setPesan(r.error.message);
    setHasil(r.data as Hasil | null);
    setPesan(r.data ? "" : "Data tidak ditemukan. Periksa nomor registrasi dan nomor WhatsApp manajer.");
  }

  return (
    <section className="mx-auto min-h-[60vh] max-w-md px-5 py-14">
      <h1 className="font-judul text-4xl font-extrabold uppercase">Cek status pendaftaran</h1>
      <form onSubmit={cek} className="mt-6 space-y-4">
        <label className="block font-semibold">Nomor registrasi<input name="nomor" required maxLength={20} placeholder="GSL-XXXXXXXX" className={input} /></label>
        <label className="block font-semibold">Nomor WhatsApp manajer<input name="wa" type="tel" required maxLength={20} className={input} /></label>
        <button type="submit" className="w-full rounded bg-merah px-6 py-3 font-bold text-white">Cek status</button>
      </form>
      {pesan && <p role="status" className="mt-5 font-semibold">{pesan}</p>}
      {hasil && (
        <dl className="mt-6 space-y-2 rounded-lg border border-gray-200 p-5">
          {[
            ["Tim", `${hasil.tim} (${hasil.sekolah})`],
            ["Kompetisi", hasil.kompetisi],
            ["Status", status[hasil.status] ?? hasil.status],
            ["Pembayaran", bayar[hasil.pembayaran] ?? hasil.pembayaran],
            ["Catatan panitia", hasil.catatan ?? "-"],
          ].map(([a, b]) => (
            <div key={a}><dt className="text-sm text-gray-600">{a}</dt><dd className="font-bold">{b}</dd></div>
          ))}
        </dl>
      )}
    </section>
  );
}
