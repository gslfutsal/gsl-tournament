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
