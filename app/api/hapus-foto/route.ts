/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Dijalankan otomatis oleh Vercel setiap hari (lihat vercel.json).
// Menghapus foto pemain DAN kartu pelajar 7 hari setelah tanggal selesai event.
// Data, logo tim, dan bukti transfer tidak dihapus.
export async function GET(req: Request) {
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia || req.headers.get("authorization") !== `Bearer ${rahasia}`) {
    return new Response("Tidak punya akses.", { status: 401 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci = process.env.SUPABASE_SECRET_KEY; // hanya di server, tidak pernah dikirim ke browser
  if (!url || !kunci) return new Response("Kunci server belum diisi.", { status: 500 });
  const db = createClient(url, kunci, { auth: { persistSession: false } });

  const batas = new Date(Date.now() + 7 * 3600_000 - 7 * 86400_000).toISOString().slice(0, 10); // hari ini (WIB) - 7
  const k = await db.from("competitions").select("id,start_date,end_date,registration_status").is("photos_deleted_at", null);
  if (k.error) return new Response(k.error.message, { status: 500 });

  let dihapus = 0;
  let gagal = 0;
  for (const c of (k.data ?? []) as any[]) {
    const selesai: string | null = c.end_date ?? c.start_date;
    // Pendaftaran yang masih dibuka menandakan tanggal salah isi, jadi dilewati.
    if (!selesai || selesai > batas || c.registration_status === "Dibuka") continue;
    let bersih = true;
    for (let i = 0; ; i += 1000) {
      const r = await db.from("registrations").select("id").eq("competition_id", c.id).order("id").range(i, i + 999);
      if (r.error) { bersih = false; break; }
      for (const reg of (r.data ?? []) as any[]) {
        const isi = await db.storage.from("pendaftaran").list(reg.id, { limit: 1000 });
        if (isi.error) { bersih = false; continue; }
        const foto = (isi.data ?? []).filter((f: any) => /^(foto|kartu)-/.test(f.name)).map((f: any) => `${reg.id}/${f.name}`);
        if (foto.length === 0) continue;
        const h = await db.storage.from("pendaftaran").remove(foto);
        if (h.error) bersih = false;
        else dihapus += foto.length;
      }
      if ((r.data ?? []).length < 1000) break;
    }
    if (bersih) await db.from("competitions").update({ photos_deleted_at: new Date().toISOString() }).eq("id", c.id);
    else gagal++;
  }
  return Response.json({ dihapus, gagal }, { status: gagal ? 500 : 200 });
}
