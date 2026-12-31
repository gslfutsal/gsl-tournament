"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { unggahSitus, wajibMedia } from "@/lib/media";

const uuid = /^[0-9a-f-]{36}$/i;
function ke(pesan: string): never {
  revalidatePath("/", "layout"); // halaman umum langsung memakai data terbaru
  redirect(`/admin/sponsor?pesan=${encodeURIComponent(pesan)}`);
}

export async function simpanSponsor(f: FormData) {
  const { supabase } = await wajibMedia();
  const id = String(f.get("id") ?? "");
  const name = String(f.get("name") ?? "").trim();
  const url = String(f.get("url") ?? "").trim();
  const sort = Number(f.get("sort") || 0);
  if (name.length < 2 || name.length > 80 || !Number.isInteger(sort) || (url && !/^https?:\/\//.test(url))) {
    ke("Periksa nama, urutan, dan tautan (harus diawali https://).");
  }
  const data = { name, url: url || null, sort, kind: ["support", "media"].includes(String(f.get("kind"))) ? String(f.get("kind")) : "sponsor" };
  if (uuid.test(id)) {
    const r = await supabase.from("sponsors").update(data).eq("id", id);
    ke(r.error ? "Gagal menyimpan. Pastikan 23-poster.sql sudah dijalankan." : "Tersimpan.");
  }
  const file = f.get("file");
  if (!(file instanceof File) || file.size === 0) ke("Pilih file logo.");
  const u = await unggahSitus(supabase, "sponsor", file as File);
  if (!u.path) ke(u.galat!);
  const r = await supabase.from("sponsors").insert({ ...data, logo_path: u.path });
  if (r.error) await supabase.storage.from("media").remove([u.path!]);
  ke(r.error ? "Gagal menyimpan. Pastikan 23-poster.sql sudah dijalankan." : "Logo ditambahkan.");
}

// Mengganti gambar logo dengan versi yang ukurannya sudah diatur.
export async function gantiLogo(f: FormData) {
  const { supabase } = await wajibMedia();
  const id = String(f.get("id") ?? "");
  const file = f.get("file");
  if (!uuid.test(id) || !(file instanceof File) || file.size === 0) ke("Atur ukuran logonya dulu.");
  const lama = await supabase.from("sponsors").select("logo_path").eq("id", id).maybeSingle();
  const bekas = (lama.data as unknown as { logo_path: string } | null)?.logo_path;
  if (!bekas) ke("Logo tidak ditemukan.");
  const u = await unggahSitus(supabase, "sponsor", file as File);
  if (!u.path) ke(u.galat!);
  const r = await supabase.from("sponsors").update({ logo_path: u.path }).eq("id", id).select("id");
  const gagal = Boolean(r.error) || !r.data?.length;
  await supabase.storage.from("media").remove([gagal ? u.path! : bekas!]);
  ke(gagal ? "Gagal menyimpan." : "Ukuran logo disimpan.");
}

export async function hapusSponsor(f: FormData) {
  const { supabase } = await wajibMedia();
  const id = String(f.get("id") ?? "");
  if (!uuid.test(id)) ke("Tidak valid.");
  const r = await supabase.from("sponsors").delete().eq("id", id).select("logo_path");
  const path = (r.data as { logo_path: string }[] | null)?.[0]?.logo_path;
  if (path) await supabase.storage.from("media").remove([path]);
  ke(path ? "Sponsor dihapus." : "Gagal menghapus.");
}
