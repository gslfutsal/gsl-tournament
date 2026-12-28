"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibSuperAdmin } from "@/lib/auth";
import { wajibMedia } from "@/lib/media";

export async function hapusFoto(f: FormData) {
  const { supabase } = await wajibMedia();
  const id = String(f.get("id") ?? "");
  let pesan = "Gagal menghapus.";
  if (/^[0-9a-f-]{36}$/i.test(id)) {
    const r = await supabase.from("hero_slides").delete().eq("id", id).select("image_path");
    const path = (r.data as { image_path: string }[] | null)?.[0]?.image_path;
    if (path) {
      await supabase.storage.from("media").remove([path]);
      revalidatePath("/");
      pesan = "Foto dihapus.";
    }
  }
  redirect(`/admin/foto-beranda?pesan=${encodeURIComponent(pesan)}`);
}

export async function simpanTeks(f: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const teks = (n: string, max: number) => String(f.get(n) ?? "").trim().slice(0, max) || null;
  const r = await supabase.from("site_settings")
    .update({ hero_title: teks("judul", 80), hero_subtitle: teks("subjudul", 160) }).eq("id", 1).select("id");
  const pesan = r.error || !r.data?.length ? "Gagal menyimpan. Pastikan 18-teks-beranda.sql sudah dijalankan." : "Teks beranda tersimpan.";
  revalidatePath("/");
  redirect(`/admin/foto-beranda?pesan=${encodeURIComponent(pesan)}`);
}
