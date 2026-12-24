"use client";

import { useState, type FormEvent } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { kecilkan } from "@/lib/gambar";

export default function FormBukti({ regId }: { regId: string }) {
  const [proses, setProses] = useState("");

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = new FormData(e.currentTarget).get("bukti") as File;
    setProses("Mengunggah...");
    try {
      const db = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
      const path = `${regId}/bukti-${crypto.randomUUID()}.jpg`;
      const u = await db.storage.from("pendaftaran").upload(path, await kecilkan(file), { contentType: "image/jpeg" });
      if (u.error) throw new Error("Gagal mengunggah bukti.");
      const hasil = await db.rpc("kirim_bukti", { reg: regId, path });
      if (hasil.error) throw new Error(hasil.error.message);
      window.location.assign(`/tim/${regId}?pesan=bukti`);
    } catch (err) {
      setProses(err instanceof Error ? err.message : "Gagal.");
    }
  }

  return (
    <form onSubmit={kirim} className="mt-4">
      <label className="block font-semibold">
        Kirim bukti transfer baru
        <input name="bukti" type="file" accept="image/*" required className="mt-2 block w-full font-normal" />
      </label>
      <button type="submit" className="mt-3 rounded bg-merah px-6 py-3 font-bold text-white">Kirim bukti</button>
      {proses && <p role="status" className="mt-2 font-semibold">{proses}</p>}
    </form>
  );
}
