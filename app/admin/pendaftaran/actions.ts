"use server";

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
  redirect(`${daftar}/${id}?pesan=${encodeURIComponent(error ? error.message : "Berhasil disimpan.")}`);
}

export async function putuskan(f: FormData) {
  await jalankan(f, "verifikasi");
}
export async function putuskanBayar(f: FormData) {
  await jalankan(f, "verifikasi_bayar");
}

const namaBerkas = [
  "logo", "bukti",
  ...Array.from({ length: 15 }, (_, i) => [`foto-${i + 1}`, `kartu-${i + 1}`]).flat(),
];
const berkas = (id: string) => namaBerkas.map((n) => `${id}/${n}.jpg`);

export async function hapusPendaftaran(f: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const id = String(f.get("id") ?? "");
  if (!uuid.test(id) || f.get("yakin") !== "on") redirect(daftar);
  const hapus = await supabase.storage.from("pendaftaran").remove(berkas(id));
  if (hapus.error) redirect(`${daftar}/${id}?pesan=${encodeURIComponent("Berkas gagal dihapus.")}`);
  await supabase.from("registrations").delete().eq("id", id);
  redirect(daftar);
}

// Membuang pendaftaran yang tidak pernah selesai dikirim (lebih dari 1 hari).
export async function bersihkanDraf() {
  const { supabase } = await wajibSuperAdmin();
  const batas = new Date(Date.now() - 86_400_000).toISOString();
  const { data } = await supabase.from("registrations").select("id").eq("status", "draf").lt("created_at", batas).limit(30);
  const ids: string[] = (data ?? []).map((r: { id: string }) => r.id);
  if (ids.length) {
    const hapus = await supabase.storage.from("pendaftaran").remove(ids.flatMap(berkas));
    if (!hapus.error) await supabase.from("registrations").delete().in("id", ids);
  }
  redirect(daftar);
}
