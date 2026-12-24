import { createClient } from "@supabase/supabase-js";
import type { Kategori, Kompetisi } from "./format";

// Klien publik tanpa login: database hanya memberikan kompetisi yang sudah diterbitkan.
function publik() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

export async function daftarKompetisi(): Promise<Kompetisi[] | null> {
  const db = publik();
  if (!db) return null;
  const { data, error } = await db
    .from("competitions")
    .select("*")
    .order("start_date", { ascending: true, nullsFirst: false });
  return error ? null : (data as Kompetisi[]);
}

export async function satuKompetisi(slug: string) {
  const db = publik();
  if (!db) throw new Error("Pengaturan Supabase belum lengkap");
  const { data, error } = await db.from("competitions").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new Error("Data kompetisi gagal dibaca");
  if (!data) return null;
  const hasil = await db.from("categories").select("id,name,team_quota").eq("competition_id", data.id).order("name");
  return { k: data as Kompetisi, kategori: (hasil.data ?? []) as Kategori[] };
}

export async function infoDaftar(id: string) {
  const db = publik();
  if (!db) return { alasan: "Pendaftaran belum aktif.", rekening: [] };
  const [a, r] = await Promise.all([db.rpc("alasan_tutup", { comp: id }), db.from("bank_accounts").select("*").order("bank_name")]);
  return {
    alasan: a.error ? "Pendaftaran belum aktif." : (a.data as string | null),
    rekening: (r.data ?? []) as { id: string; bank_name: string; account_number: string; account_holder: string }[],
  };
}
