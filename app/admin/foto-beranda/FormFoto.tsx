"use client";

import { useState, type FormEvent } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { kecilkan } from "@/lib/gambar";
import { segarkanHalamanUmum } from "@/lib/segarkan";

export default function FormFoto({ sisa }: { sisa: number }) {
  const [proses, setProses] = useState("");

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const files = new FormData(e.currentTarget).getAll("foto") as File[];
    if (files.length > sisa) return setProses(`Hanya bisa menambah ${sisa} foto lagi.`);
    try {
      const db = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
      for (let n = 0; n < files.length; n++) {
        setProses(`Mengunggah foto ${n + 1} dari ${files.length}...`);
        const path = `situs/beranda/${crypto.randomUUID()}.jpg`;
        const u = await db.storage.from("media").upload(path, await kecilkan(files[n], 1920), { contentType: "image/jpeg" });
        if (u.error) throw new Error("Gagal mengunggah foto.");
        const r = await db.from("hero_slides").insert({ image_path: path });
        if (r.error) {
          await db.storage.from("media").remove([path]);
          throw new Error("Gagal menyimpan foto.");
        }
      }
      await segarkanHalamanUmum().catch(() => {});
      window.location.assign("/admin/foto-beranda?pesan=Foto%20terunggah.");
    } catch (err) {
      setProses(err instanceof Error ? err.message : "Gagal.");
    }
  }

  return (
    <form onSubmit={kirim} className="mt-4 space-y-4 rounded-lg border border-gray-200 bg-white p-5">
      <label className="block font-semibold">
        Pilih foto mendatar (tersisa {sisa})
        <input type="file" name="foto" accept="image/*" multiple required className="mt-2 block w-full font-normal" />
      </label>
      <p className="text-sm text-merah">Foto ini tampil paling depan untuk umum. Pastikan orang di foto atau walinya sudah mengizinkan.</p>
      <button type="submit" className="rounded bg-merah px-6 py-3 font-bold text-white">Unggah</button>
      {proses && <p role="status" className="font-semibold">{proses}</p>}
    </form>
  );
}
