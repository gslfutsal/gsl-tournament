import { createClient } from "@supabase/supabase-js";

// Menyajikan logo tim untuk halaman publik. Hak akses dijaga database (26-logo-publik.sql):
// hanya logo tim yang disetujui pada kompetisi yang dipublikasikan.
const kosong = () => new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=60" } });

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !/^[0-9a-f-]{36}$/i.test(id)) return kosong();
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data: path } = await db.rpc("logo_tim", { reg: id });
  if (!path) return kosong();
  const berkas = await db.storage.from("pendaftaran").download(String(path));
  if (berkas.error || !berkas.data) return kosong();
  return new Response(berkas.data, {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
