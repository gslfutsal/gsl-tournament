"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibSuperAdmin } from "@/lib/auth";

const uuid = /^[0-9a-f-]{36}$/i;
const daftar = "/admin/simulasi";

function kembali(path: string, pesan: string): never {
  revalidatePath("/admin", "layout");
  redirect(`${path}?pesan=${encodeURIComponent(pesan)}`);
}

export async function buatSimulasi(f: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const tim = String(f.get("tim") ?? "").slice(0, 4000).split("\n").map((x) => x.trim()).filter(Boolean);
  const r = await supabase.rpc("buat_simulasi", { nama: String(f.get("nama") ?? ""), tim, lolos: f.get("lolos") === "1" ? 1 : 2 });
  if (r.error) kembali(daftar, r.error.message);
  kembali(daftar, `Simulasi dibuat dengan ${tim.length} tim. Lanjutkan dengan Atur pertandingan.`);
}

export async function acakSkor(f: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const comp = String(f.get("comp") ?? "");
  if (!uuid.test(comp)) redirect(daftar);
  const r = await supabase.rpc("acak_skor", { comp });
  const jumlah = Number(r.data ?? 0);
  kembali(`${daftar}/${comp}`, r.error ? r.error.message
    : jumlah ? `${jumlah} pertandingan diisi skor acak.`
    : "Tidak ada laga yang bisa diisi. Buat grup atau bagan dulu, atau selesaikan undian tim yang seri.");
}

export async function hapusSimulasi(f: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const comp = String(f.get("comp") ?? "");
  if (!uuid.test(comp) || f.get("yakin") !== "on") kembali(daftar, "Tidak ada yang dihapus.");
  const r = await supabase.rpc("hapus_simulasi", { comp });
  kembali(daftar, r.error ? r.error.message : "Simulasi dihapus.");
}
