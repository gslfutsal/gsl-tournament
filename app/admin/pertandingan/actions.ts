"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibStaf } from "@/lib/auth";

const uuid = /^[0-9a-f-]{36}$/i;
const teks = (f: FormData, n: string) => String(f.get(n) ?? "").trim();
const id = (f: FormData, n: string) => (uuid.test(teks(f, n)) ? teks(f, n) : null);
const angka = (f: FormData, n: string) => (/^\d{1,2}$/.test(teks(f, n)) ? Number(teks(f, n)) : null);

function kembali(path: string, pesan: string): never {
  revalidatePath("/", "layout"); // halaman umum langsung memakai data terbaru
  redirect(`${path}${path.includes("?") ? "&" : "?"}pesan=${encodeURIComponent(pesan)}`);
}

export async function simpanLaga(f: FormData) {
  const { supabase } = await wajibStaf();
  const comp = id(f, "comp");
  const laga = id(f, "laga");
  const asal = laga ? `/admin/pertandingan/${laga}?k=${comp}` : `/admin/pertandingan?k=${comp}`;
  const waktu = teks(f, "waktu");
  if (!comp || (waktu && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(waktu))) kembali(asal, "Tanggal dan jam tidak valid.");
  const r = await supabase.rpc("simpan_laga", {
    laga, comp, babak: teks(f, "babak"), waktu: waktu ? `${waktu}:00+07:00` : null, tim_a: id(f, "tim_a"), tim_b: id(f, "tim_b"),
  });
  kembali(asal, r.error ? r.error.message : "Jadwal tersimpan.");
}

export async function isiHasil(f: FormData) {
  const { supabase } = await wajibStaf();
  const laga = id(f, "laga");
  const asal = `/admin/pertandingan/${laga}?k=${id(f, "comp")}`;
  if (!laga) redirect("/admin/pertandingan");
  // Nama isian pencetak gol: g_<a|b>_<nomor punggung>
  const gol = [...f.entries()].flatMap(([n, v]) => {
    const m = /^g_(a|b)_(\d{1,2})$/.exec(n);
    const jumlah = Number(v);
    return m && Number.isInteger(jumlah) && jumlah > 0 ? [{ sisi: m[1], nomor: Number(m[2]), jumlah }] : [];
  });
  const r = await supabase.rpc("isi_hasil_kartu", {
    laga, kondisi: teks(f, "kondisi"), a: angka(f, "a"), b: angka(f, "b"), pa: angka(f, "pa"), pb: angka(f, "pb"), gol,
    kk_a: angka(f, "kk_a"), km_a: angka(f, "km_a"), kk_b: angka(f, "kk_b"), km_b: angka(f, "km_b"),
  });
  kembali(asal, r.error ? r.error.message : "Hasil tersimpan.");
}

export async function hapusLaga(f: FormData) {
  const { supabase } = await wajibStaf();
  const laga = id(f, "laga");
  const daftar = `/admin/pertandingan?k=${id(f, "comp")}`;
  if (!laga || f.get("yakin") !== "on") kembali(daftar, "Tidak ada yang dihapus.");
  const r = await supabase.rpc("hapus_laga", { laga });
  kembali(daftar, r.error ? r.error.message : "Pertandingan dihapus.");
}

export async function buatBagan(f: FormData) {
  const { supabase } = await wajibStaf();
  const comp = id(f, "comp");
  const asal = `/admin/pertandingan?k=${comp}`;
  const r = await supabase.rpc("buat_bagan", {
    comp, ukuran: Number(teks(f, "ukuran")), juara3: f.get("juara3") === "on", acak: f.get("acak") === "on",
  });
  kembali(asal, r.error ? r.error.message : "Bagan dibuat.");
}

export async function hapusBagan(f: FormData) {
  const { supabase } = await wajibStaf();
  const comp = id(f, "comp");
  const asal = `/admin/pertandingan?k=${comp}`;
  if (!comp || f.get("yakin") !== "on") kembali(asal, "Tidak ada yang dihapus.");
  const r = await supabase.rpc("hapus_bagan", { comp });
  kembali(asal, r.error ? r.error.message : "Bagan dihapus.");
}

export async function buatGrup(f: FormData) {
  const { supabase } = await wajibStaf();
  const comp = id(f, "comp");
  const asal = `/admin/pertandingan?k=${comp}`;
  const ukuran = Number(teks(f, "ukuran"));
  // Nama isian: g_<huruf grup>_<nomor tempat>
  const isi = [...f.keys()].flatMap((n) => {
    const m = /^g_([A-D])_([1-4])$/.exec(n);
    return m && id(f, n) ? [{ grup: m[1], tim: id(f, n) }] : [];
  });
  const r = await supabase.rpc("buat_grup", { comp, ukuran, juara3: f.get("juara3") === "on", isi, laga_per_tim: teks(f, "main") === "2" ? 2 : 3 });
  kembali(asal, r.error ? r.error.message : "Grup dan jadwal pertandingan dibuat.");
}

export async function hapusGrup(f: FormData) {
  const { supabase } = await wajibStaf();
  const comp = id(f, "comp");
  const asal = `/admin/pertandingan?k=${comp}`;
  if (!comp || f.get("yakin") !== "on") kembali(asal, "Tidak ada yang dihapus.");
  const r = await supabase.rpc("hapus_grup", { comp });
  kembali(asal, r.error ? r.error.message : "Grup dan bagan dihapus.");
}

export async function aturUndian(f: FormData) {
  const { supabase } = await wajibStaf();
  const comp = id(f, "comp");
  const asal = `/admin/pertandingan?k=${comp}`;
  const r = await supabase.rpc("atur_undian", { comp, tim: id(f, "tim"), urutan: angka(f, "urutan") });
  kembali(asal, r.error ? r.error.message : "Hasil undian disimpan.");
}
