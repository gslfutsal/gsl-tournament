"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibStaf, wajibSuperAdmin } from "@/lib/auth";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const daftar = "/admin/pendaftaran";

async function jalankan(f: FormData, fungsi: "verifikasi" | "verifikasi_bayar") {
  const { supabase } = await wajibStaf();
  const id = String(f.get("id") ?? "");
  if (!uuid.test(id)) redirect(daftar);
  const keputusan = String(f.get("keputusan") ?? "");
  const args = fungsi === "verifikasi" ? { reg: id, keputusan, catatan: String(f.get("catatan") ?? "") } : { reg: id, keputusan };
  const { error } = await supabase.rpc(fungsi, args);
  revalidatePath("/", "layout"); // halaman umum langsung memakai data terbaru
  redirect(`${daftar}/${id}?pesan=${encodeURIComponent(error ? error.message : "Berhasil disimpan.")}`);
}

export async function putuskan(f: FormData) {
  await jalankan(f, "verifikasi");
}
export async function putuskanBayar(f: FormData) {
  await jalankan(f, "verifikasi_bayar");
}

export async function putuskanDp(f: FormData) {
  const { supabase } = await wajibStaf();
  const id = String(f.get("id") ?? "");
  if (!uuid.test(id)) redirect(daftar);
  const { error } = await supabase.rpc("verifikasi_dp", { reg: id, terima: f.get("keputusan") === "terima" });
  revalidatePath("/", "layout");
  redirect(`${daftar}/${id}?pesan=${encodeURIComponent(error ? error.message : "Berhasil disimpan.")}`);
}

// Menghapus seluruh isi folder berkas satu tim.
async function hapusBerkas(supabase: Awaited<ReturnType<typeof wajibSuperAdmin>>["supabase"], id: string) {
  const isi = await supabase.storage.from("pendaftaran").list(id, { limit: 1000 });
  if (isi.error) return false;
  const file: string[] = (isi.data ?? []).map((x: { name: string }) => `${id}/${x.name}`);
  if (!file.length) return true;
  const hapus = await supabase.storage.from("pendaftaran").remove(file);
  return !hapus.error;
}

export async function hapusPendaftaran(f: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const id = String(f.get("id") ?? "");
  if (!uuid.test(id) || f.get("yakin") !== "on") redirect(daftar);
  if (!(await hapusBerkas(supabase, id))) redirect(`${daftar}/${id}?pesan=${encodeURIComponent("Berkas gagal dihapus.")}`);
  await supabase.from("registrations").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect(daftar);
}

// Membuang pendaftaran yang tidak pernah selesai dikirim (lebih dari 1 hari).
export async function bersihkanDraf() {
  const { supabase } = await wajibSuperAdmin();
  const batas = new Date(Date.now() - 86_400_000).toISOString();
  const { data } = await supabase.from("registrations").select("id").eq("status", "draf").lt("created_at", batas).limit(30);
  const ids: string[] = (data ?? []).map((r: { id: string }) => r.id);
  for (const id of ids) {
    if (await hapusBerkas(supabase, id)) await supabase.from("registrations").delete().eq("id", id);
  }
  redirect(daftar);
}
