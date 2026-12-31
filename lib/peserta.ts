import { createClient } from "@supabase/supabase-js";

export type Peserta = { terisi: number; tim: { id: string; tim: string; sekolah: string; kategori: string | null }[] };

export async function timPeserta(comp: string): Promise<Peserta | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await db.rpc("tim_peserta", { comp });
  return error ? null : (data as unknown as Peserta | null);
}
