"use client";

import { useState, type FormEvent } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { kecilkan } from "@/lib/gambar";
import { segarkanHalamanUmum } from "@/lib/segarkan";

export default function FormFoto() {
  const [proses, setProses] = useState("");

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const files = f.getAll("foto") as File[];
    const caption = String(f.get("caption") ?? "").trim() || null;
    if (files.length > 20) return setProses("Maksimal 20 foto sekali unggah.");
    try {
      const db = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
      for (let n = 0; n < files.length; n++) {
        setProses(`Mengunggah foto ${n + 1} dari ${files.length}...`);
        const path = `situs/galeri/${crypto.randomUUID()}.jpg`;
        const u = await db.storage.from("media").upload(path, await kecilkan(files[n]), { contentType: "image/jpeg" });
        if (u.error) throw new Error("Gagal mengunggah foto.");
        const r = await db.from("gallery").insert({ image_path: path, caption });
        if (r.error) {
          await db.storage.from("media").remove([path]);
          throw new Error("Gagal menyimpan foto.");
        }
      }
      await segarkanHalamanUmum().catch(() => {});
      window.location.assign("/admin/galeri?pesan=Foto%20terunggah.");
    } catch (err) {
      setProses(err instanceof Error ? err.message : "Gagal.");
    }
  }

  return (
    <form onSubmit={kirim} className="mt-4 space-y-4 rounded-lg border border-gray-200 bg-white p-5">
      <label className="block font-semibold">
        Pilih foto (bisa beberapa, maksimal 20)
        <input type="file" name="foto" accept="image/*" multiple required className="mt-2 block w-full font-normal" />
      </label>
      <label className="block font-semibold">
        Keterangan (boleh kosong)
        <input name="caption" maxLength={150} className="mt-1 w-full rounded border border-gray-300 px-3 py-2.5 font-normal" />
      </label>
      <p className="text-sm text-merah">Foto ini tampil untuk umum. Pastikan peserta atau walinya sudah mengizinkan, dan jangan unggah foto kartu pelajar atau dokumen.</p>
      <button type="submit" className="rounded bg-merah px-6 py-3 font-bold text-white">Unggah</button>
      {proses && <p role="status" className="font-semibold">{proses}</p>}
    </form>
  );
}
