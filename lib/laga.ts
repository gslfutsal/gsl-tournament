import { createClient } from "@supabase/supabase-js";

export type Gol = { sisi: "a" | "b"; nomor: number; nama: string; jumlah: number };
export type Laga = {
  id: string; kompetisi: string; slug: string; babak: string; grup: string | null; slot: number | null; waktu: string | null;
  status: "terjadwal" | "berlangsung" | "selesai";
  id_a: string | null; id_b: string | null; tim_a: string | null; tim_b: string | null;
  skor_a: number | null; skor_b: number | null; pen_a: number | null; pen_b: number | null;
  kk_a?: number; km_a?: number; kk_b?: number; km_b?: number;
  gol: Gol[];
};
export type BarisKlasemen = {
  kompetisi: string; slug: string; grup: string; lolos: number; selesai: boolean; id: string; tim: string;
  main: number; menang: number; seri: number; kalah: number; gm: number; gk: number; poin: number; peringkat: number; kartu?: number;
};
export type TimLaga = { id: string; nama: string; sekolah: string; status: string; pemain: { nomor: number; nama: string }[] };

export const babak = ["32 besar", "16 besar", "Perempat final", "Semifinal", "Perebutan juara 3", "Final", "Penyisihan grup / liga"];

export const waktuWib = (w: string | null) =>
  !w ? "Jadwal belum ditentukan" : `${new Date(w).toLocaleString("id-ID", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB`;

// Nilai untuk <input type="datetime-local">, dalam WIB
export const keInput = (w: string | null) => (w ? new Date(new Date(w).getTime() + 7 * 3600_000).toISOString().slice(0, 16) : "");

export async function jadwalPublik(): Promise<Laga[] | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await db.rpc("jadwal_publik");
  return error ? null : (data as unknown as Laga[]);
}

export async function klasemenPublik(): Promise<BarisKlasemen[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await db.rpc("klasemen_publik");
  return error ? [] : (data as unknown as BarisKlasemen[]);
}

export function topSkor(laga: Laga[]) {
  const peta = new Map<string, { nama: string; tim: string; kompetisi: string; gol: number }>();
  for (const l of laga) {
    for (const g of l.gol) {
      const id = g.sisi === "a" ? l.id_a : l.id_b;
      const kunci = `${id}-${g.nama}`;
      const x = peta.get(kunci) ?? { nama: g.nama, tim: (g.sisi === "a" ? l.tim_a : l.tim_b) ?? "-", kompetisi: l.kompetisi, gol: 0 };
      x.gol += g.jumlah;
      peta.set(kunci, x);
    }
  }
  return [...peta.values()].sort((a, b) => b.gol - a.gol || a.nama.localeCompare(b.nama));
}
