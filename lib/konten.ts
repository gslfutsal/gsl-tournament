import { createClient } from "@supabase/supabase-js";

export type Sponsor = { id: string; name: string; url: string | null; logo_path: string; sort: number; kind?: string };
export type Berita = { id: string; title: string; body: string; cover_path: string | null; is_published: boolean; published_at: string | null; created_at: string };
export type Foto = { id: string; image_path: string; caption: string | null };

// Klien publik tanpa login: draf berita tidak pernah diberikan database.
function publik() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

export async function daftarSponsor(): Promise<Sponsor[]> {
  const r = await publik()?.from("sponsors").select("*").order("sort").order("created_at");
  return (r?.data ?? []) as unknown as Sponsor[];
}

export async function daftarBerita(jumlah = 30): Promise<Berita[]> {
  const r = await publik()?.from("news").select("*").eq("is_published", true).order("published_at", { ascending: false }).limit(jumlah);
  return (r?.data ?? []) as unknown as Berita[];
}

export async function satuBerita(id: string): Promise<Berita | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await publik()?.from("news").select("*").eq("id", id).eq("is_published", true).maybeSingle();
  return (r?.data ?? null) as unknown as Berita | null;
}

export async function daftarFoto(hal: number, per = 24): Promise<Foto[]> {
  const r = await publik()?.from("gallery").select("*").order("created_at", { ascending: false }).order("id").range((hal - 1) * per, hal * per);
  return (r?.data ?? []) as unknown as Foto[];
}

export const tanggalBerita = (t: string) =>
  new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
