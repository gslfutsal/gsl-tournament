import { createClient } from "@supabase/supabase-js";

// Menyajikan logo tim untuk halaman publik. Hak akses dijaga database (26-logo-publik.sql):
// hanya logo tim yang disetujui pada kompetisi yang dipublikasikan.
// Tim tanpa logo mendapat gambar huruf awal, supaya tidak muncul ikon gambar rusak.
const huruf = (teks: string | null) => {
  const h = /^[\p{L}\p{N}]/u.exec(teks ?? "")?.[0].toUpperCase() ?? "?";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#fff"/><text x="48" y="62" text-anchor="middle" font-family="Arial Narrow, Arial, sans-serif" font-weight="800" font-size="42" fill="#b3121f">${h}</text></svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=60" } });
};

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const awal = new URL(req.url).searchParams.get("h");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !/^[0-9a-f-]{36}$/i.test(id)) return huruf(awal);
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data: path } = await db.rpc("logo_tim", { reg: id });
  if (!path) return huruf(awal);
  const berkas = await db.storage.from("pendaftaran").download(String(path));
  if (berkas.error || !berkas.data) return huruf(awal);
  return new Response(berkas.data, {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
