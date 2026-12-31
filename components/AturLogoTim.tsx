"use client";

import { useCallback } from "react";
import { createBrowserClient } from "@supabase/ssr";
import AturLogo from "@/components/AturLogo";

export default function AturLogoTim({ regId, url, lama }: { regId: string; url: string; lama: string }) {
  const simpan = useCallback(
    async (hasil: Blob) => {
      const db = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
      const path = `${regId}/logo-${crypto.randomUUID()}.jpg`;
      const u = await db.storage.from("pendaftaran").upload(path, hasil, { contentType: "image/jpeg" });
      if (u.error) throw new Error("Gagal mengunggah logo. Coba lagi.");
      const r = await db.rpc("ganti_logo_tim", { reg: regId, path });
      if (r.error) {
        await db.storage.from("pendaftaran").remove([path]);
        throw new Error("Gagal menyimpan. Pastikan 24-logo-tim.sql sudah dijalankan.");
      }
      await db.storage.from("pendaftaran").remove([lama]);
      window.location.assign(`/admin/pendaftaran/${regId}?pesan=${encodeURIComponent("Ukuran logo tim disimpan.")}`);
    },
    [regId, lama],
  );
  return <AturLogo url={url} putih kotak tombolSimpan="Simpan logo tim" onSimpan={simpan} />;
}
