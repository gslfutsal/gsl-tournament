"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibStaf, wajibSuperAdmin } from "@/lib/auth";
import { formatLaga, statusDaftar } from "@/lib/format";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const teks = (f: FormData, n: string, max = 200) => String(f.get(n) ?? "").trim().slice(0, max) || null;
const angka = (f: FormData, n: string, min: number) => {
  const v = String(f.get(n) ?? "").trim();
  if (!v) return null;
  const x = Number(v);
  return Number.isSafeInteger(x) && x >= min && x <= 1_000_000_000 ? x : NaN;
};
const buatSlug = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
function ke(path: string, pesan: string): never {
  revalidatePath("/", "layout"); // halaman umum langsung memakai data terbaru
  redirect(`${path}?pesan=${pesan}`);
}
const daftar = "/admin/kompetisi";

export async function tambahKompetisi(f: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const name = teks(f, "name");
  const slug = buatSlug(name ?? "");
  if (!name || !slug) ke(daftar, "tidakvalid");
  const { data, error } = await supabase.from("competitions").insert({ name, slug }).select("id").single();
  if (error) ke(daftar, error.code === "23505" ? "slugganda" : "gagal");
  ke(`${daftar}/${data!.id}`, "tersimpan");
}

export async function simpanKompetisi(f: FormData) {
  const { supabase } = await wajibStaf();
  const id = String(f.get("id") ?? "");
  if (!uuid.test(id)) ke(daftar, "tidakvalid");
  const halaman = `${daftar}/${id}`;

  const data = {
    name: teks(f, "name"),
    slug: buatSlug(String(f.get("slug") ?? "")),
    sport: teks(f, "sport"),
    description: teks(f, "description", 5000),
    participant_level: teks(f, "participant_level"),
    identity_doc: f.get("identity_doc") === "ktp" ? "ktp" : "kartu_pelajar",
    team_quota: angka(f, "team_quota", 1),
    duration_days: angka(f, "duration_days", 1),
    start_date: teks(f, "start_date", 10),
    end_date: teks(f, "end_date", 10),
    venue: teks(f, "venue"),
    registration_fee: angka(f, "registration_fee", 0),
    registration_status: teks(f, "registration_status"),
    match_format: teks(f, "match_format"),
    group_qualifiers: f.get("group_qualifiers") === "1" ? 1 : 2,
    dp_days: angka(f, "dp_days", 0),
    max_players: Number(f.get("max_players") || 15),
    max_officials: Number(f.get("max_officials") || 0),
    rules: teks(f, "rules", 20000),
    main_sponsor: teks(f, "main_sponsor", 80),
    status: String(f.get("status") ?? ""),
    is_published: f.get("is_published") === "on",
  };
  if (
    !data.name ||
    !data.slug ||
    [data.team_quota, data.duration_days, data.registration_fee, data.dp_days].some(Number.isNaN) ||
    (data.dp_days !== null && data.dp_days > 60) ||
    !Number.isInteger(data.max_players) || data.max_players < 10 || data.max_players > 30 ||
    !Number.isInteger(data.max_officials) || data.max_officials < 0 || data.max_officials > 10 ||
    !["upcoming", "ongoing", "finished"].includes(data.status) ||
    (data.registration_status && !statusDaftar.includes(data.registration_status)) ||
    (data.match_format && !formatLaga.includes(data.match_format))
  ) {
    ke(halaman, "tidakvalid");
  }

  const hasil = await supabase.from("competitions").update(data).eq("id", id).select("id");
  if (hasil.error) {
    const kode = hasil.error.code;
    ke(halaman, kode === "23505" ? "slugganda" : kode === "23514" ? "tanggal" : "gagal");
  }
  if (!hasil.data?.length) ke(halaman, "ditolak");
  ke(halaman, "tersimpan");
}

// Periksa isi file, bukan hanya namanya.
async function jenisGambar(file: File) {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ["jpg", "image/jpeg"];
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return ["png", "image/png"];
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP")
    return ["webp", "image/webp"];
  return null;
}

export async function unggahGambar(f: FormData) {
  const { supabase } = await wajibStaf();
  const id = String(f.get("id") ?? "");
  const jenis = String(f.get("jenis") ?? "");
  if (!uuid.test(id) || (jenis !== "kv" && jenis !== "logo" && jenis !== "poster")) ke(daftar, "tidakvalid");
  const halaman = `${daftar}/${id}`;
  const kolom = jenis === "kv" ? "kv_path" : jenis === "logo" ? "logo_path" : "poster_bg_path";

  const file = f.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 3 * 1024 * 1024) ke(halaman, "ukuran");
  const tipe = await jenisGambar(file as File);
  if (!tipe) ke(halaman, "jenisfile");

  const lama = await supabase.from("competitions").select("*").eq("id", id).maybeSingle();
  if (!lama.data) ke(halaman, "ditolak");
  const path = `${id}/${jenis}-${Date.now()}.${tipe![0]}`;
  const unggah = await supabase.storage.from("media").upload(path, file as File, { contentType: tipe![1] });
  if (unggah.error) ke(halaman, "gagal");

  const hasil = await supabase.from("competitions").update({ [kolom]: path }).eq("id", id).select("id");
  if (hasil.error || !hasil.data?.length) {
    await supabase.storage.from("media").remove([path]);
    ke(halaman, "ditolak");
  }
  const bekas = lama.data?.[kolom];
  if (bekas) await supabase.storage.from("media").remove([bekas]);
  ke(halaman, "tersimpan");
}

export async function simpanPoster(f: FormData) {
  const { supabase } = await wajibStaf();
  const id = String(f.get("id") ?? "");
  if (!uuid.test(id)) ke(daftar, "tidakvalid");
  const halaman = `${daftar}/${id}`;
  const data: Record<string, unknown> = {
    poster_light_text: f.get("terang") === "on",
    poster_sponsor_ids: f.getAll("sponsor").map(String).filter((x) => uuid.test(x)),
  };
  let bekas: string | null = null;
  if (f.get("standar") === "on") {
    const lama = await supabase.from("competitions").select("*").eq("id", id).maybeSingle();
    bekas = (lama.data as { poster_bg_path?: string | null } | null)?.poster_bg_path ?? null;
    data.poster_bg_path = null;
  }
  const hasil = await supabase.from("competitions").update(data).eq("id", id).select("id");
  if (hasil.error || !hasil.data?.length) ke(halaman, "gagal");
  if (bekas) await supabase.storage.from("media").remove([bekas]);
  ke(halaman, "tersimpan");
}

const dokumen = { peraturan: "rules_pdf_path", susunan: "lineup_pdf_path" } as const;

export async function kelolaDokumen(f: FormData) {
  const { supabase } = await wajibStaf();
  const id = String(f.get("id") ?? "");
  const jenis = String(f.get("jenis") ?? "");
  if (!uuid.test(id) || (jenis !== "peraturan" && jenis !== "susunan")) ke(daftar, "tidakvalid");
  const halaman = `${daftar}/${id}`;
  const kolom = dokumen[jenis as keyof typeof dokumen];
  const hapus = f.get("aksi") === "hapus";

  const lama = await supabase.from("competitions").select("rules_pdf_path,lineup_pdf_path").eq("id", id).maybeSingle();
  if (!lama.data) ke(halaman, "ditolak");

  let path: string | null = null;
  if (!hapus) {
    const file = f.get("file");
    if (!(file instanceof File) || file.size === 0 || file.size > 3 * 1024 * 1024) ke(halaman, "ukuran");
    const awal = await (file as File).slice(0, 5).text();
    if (awal !== "%PDF-") ke(halaman, "jenisfile");
    path = `${id}/${jenis}-${Date.now()}.pdf`;
    const unggah = await supabase.storage.from("media").upload(path, file as File, { contentType: "application/pdf" });
    if (unggah.error) ke(halaman, "gagal");
  }

  const hasil = await supabase.from("competitions").update({ [kolom]: path }).eq("id", id).select("id");
  if (hasil.error || !hasil.data?.length) {
    if (path) await supabase.storage.from("media").remove([path]);
    ke(halaman, "ditolak");
  }
  const bekas = lama.data?.[kolom];
  if (bekas) await supabase.storage.from("media").remove([bekas]);
  ke(halaman, hapus ? "dihapus" : "tersimpan");
}

export async function hapusKompetisi(f: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const id = String(f.get("id") ?? "");
  if (!uuid.test(id) || f.get("yakin") !== "on") ke(daftar, "tidakvalid");
  const lama = await supabase.from("competitions").select("*").eq("id", id).maybeSingle();
  const d = lama.data;
  const file = [d?.kv_path, d?.logo_path, d?.poster_bg_path, d?.rules_pdf_path, d?.lineup_pdf_path].filter(Boolean) as string[];
  const pendaftar = await supabase.from("registrations").select("id").eq("competition_id", id).neq("status", "draf").limit(1);
  if (pendaftar.data?.length) ke(`${daftar}/${id}`, "adapendaftar");
  // File dihapus dulu, karena izin hapusnya bergantung pada data kompetisi.
  if (file.length) await supabase.storage.from("media").remove(file);
  const { error } = await supabase.from("competitions").delete().eq("id", id);
  ke(daftar, error ? "gagal" : "dihapus");
}

export async function tambahKategori(f: FormData) {
  const { supabase } = await wajibStaf();
  const id = String(f.get("id") ?? "");
  if (!uuid.test(id)) ke(daftar, "tidakvalid");
  const halaman = `${daftar}/${id}`;
  const name = teks(f, "name", 100);
  const team_quota = angka(f, "team_quota", 1);
  if (!name || Number.isNaN(team_quota)) ke(halaman, "tidakvalid");
  const { error } = await supabase.from("categories").insert({ competition_id: id, name, team_quota });
  if (error) ke(halaman, error.code === "23505" ? "kategoriganda" : "gagal");
  ke(halaman, "tersimpan");
}

export async function ubahKategori(f: FormData) {
  const { supabase } = await wajibStaf();
  const id = String(f.get("id") ?? "");
  const kategori = String(f.get("kategori") ?? "");
  if (!uuid.test(id) || !uuid.test(kategori)) ke(daftar, "tidakvalid");
  const halaman = `${daftar}/${id}`;

  if (f.get("aksi") === "hapus") {
    const hasil = await supabase.from("categories").delete().eq("id", kategori).select("id");
    ke(halaman, hasil.data?.length ? "dihapus" : "gagal");
  }
  const name = teks(f, "name", 100);
  const team_quota = angka(f, "team_quota", 1);
  if (!name || Number.isNaN(team_quota)) ke(halaman, "tidakvalid");
  const hasil = await supabase.from("categories").update({ name, team_quota }).eq("id", kategori).select("id");
  if (hasil.error) ke(halaman, hasil.error.code === "23505" ? "kategoriganda" : "gagal");
  ke(halaman, hasil.data?.length ? "tersimpan" : "gagal");
}
