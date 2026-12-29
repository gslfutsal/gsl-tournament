"use client";

import type { ChangeEvent } from "react";
import { kecilkan } from "@/lib/gambar";

// Isian gambar yang otomatis memperkecil foto di perangkat admin sebelum diunggah.
export default function InputGambar({ required, maks = 1600 }: { required?: boolean; maks?: number }) {
  async function pilih(e: ChangeEvent<HTMLInputElement>) {
    const isian = e.currentTarget;
    const asli = isian.files?.[0];
    if (!asli) return;
    isian.setCustomValidity("Tunggu sebentar, gambar sedang diperkecil.");
    try {
      const kecil = await kecilkan(asli, maks);
      if (kecil.size < asli.size) {
        const wadah = new DataTransfer();
        wadah.items.add(new File([kecil], `${asli.name.replace(/\.\w+$/, "")}.jpg`, { type: "image/jpeg" }));
        isian.files = wadah.files;
      }
    } catch {
      // Gagal diperkecil: file asli tetap dikirim dan diperiksa server seperti biasa.
    }
    isian.setCustomValidity("");
  }

  return (
    <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required={required} onChange={pilih} className="mt-2 block w-full font-normal" />
  );
}
