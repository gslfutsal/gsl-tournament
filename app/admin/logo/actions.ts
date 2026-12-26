"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibSuperAdmin } from "@/lib/auth";
import { unggahSitus } from "@/lib/media";

export async function simpanLogo(f: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const ke = (pesan: string): never => redirect(`/admin/logo?pesan=${encodeURIComponent(pesan)}`);
  const hapus = f.get("aksi") === "hapus";

  const lama = await supabase.from("site_settings").select("logo_path").eq("id", 1).maybeSingle();
  if (!lama.data) ke("Data gagal dibaca. Jalankan 13-logo.sql lebih dulu.");
  const bekas = (lama.data as unknown as { logo_path: string | null }).logo_path;

  let baru: string | null = null;
  if (!hapus) {
    const file = f.get("file");
    if (!(file instanceof File) || file.size === 0) ke("Pilih file logo.");
    const u = await unggahSitus(supabase, "logo", file as File);
    if (!u.path) ke(u.galat!);
    baru = u.path!;
  }
  const r = await supabase.from("site_settings").update({ logo_path: baru }).eq("id", 1).select("id");
  if (r.error || !r.data?.length) {
    if (baru) await supabase.storage.from("media").remove([baru]);
    ke("Gagal menyimpan.");
  }
  if (bekas) await supabase.storage.from("media").remove([bekas]);
  revalidatePath("/", "layout");
  ke(hapus ? "Logo dihapus." : "Logo tersimpan.");
}

export async function simpanWa(f: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const ke = (pesan: string): never => redirect(`/admin/logo?pesan=${encodeURIComponent(pesan)}`);
  const angka = String(f.get("wa") ?? "").replace(/\D/g, "").replace(/^0/, "62");
  if (angka && !/^62\d{8,13}$/.test(angka)) ke("Nomor tidak valid. Contoh: 081234567890.");
  const r = await supabase.from("site_settings").update({ wa_admin: angka || null }).eq("id", 1).select("id");
  if (r.error || !r.data?.length) ke("Gagal menyimpan. Pastikan 14-tampilan.sql sudah dijalankan.");
  revalidatePath("/", "layout");
  ke(angka ? "Nomor WhatsApp tersimpan." : "Nomor dikosongkan. Tombol WhatsApp tidak tampil.");
}
