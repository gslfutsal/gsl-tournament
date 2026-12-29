"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibMedia } from "@/lib/media";

export async function hapusFoto(f: FormData) {
  const { supabase } = await wajibMedia();
  const id = String(f.get("id") ?? "");
  let pesan = "Gagal menghapus.";
  if (/^[0-9a-f-]{36}$/i.test(id)) {
    const r = await supabase.from("gallery").delete().eq("id", id).select("image_path");
    const path = (r.data as { image_path: string }[] | null)?.[0]?.image_path;
    if (path) {
      await supabase.storage.from("media").remove([path]);
      pesan = "Foto dihapus.";
    }
  }
  revalidatePath("/", "layout"); // halaman umum langsung memakai data terbaru
  redirect(`/admin/galeri?pesan=${encodeURIComponent(pesan)}`);
}
