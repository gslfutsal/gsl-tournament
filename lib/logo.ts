import { urlMedia } from "@/lib/format";

// Alamat logo GSL yang diunggah admin, atau null kalau belum ada.
export async function logoAdmin(): Promise<string | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try {
    const r = await fetch(`${url}/rest/v1/site_settings?select=logo_path&id=eq.1`, {
      headers: { apikey: key },
      next: { revalidate: 60 },
    });
    if (!r.ok) return null;
    const data = (await r.json()) as { logo_path: string | null }[];
    return urlMedia(data[0]?.logo_path ?? null);
  } catch {
    return null;
  }
}

async function baca<T>(query: string): Promise<T[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  try {
    const r = await fetch(`${url}/rest/v1/${query}`, { headers: { apikey: key }, next: { revalidate: 60 } });
    return r.ok ? ((await r.json()) as T[]) : [];
  } catch {
    return [];
  }
}

// Nomor WhatsApp admin (format 62...), diatur Super Admin.
export const waAdmin = async () => (await baca<{ wa_admin: string | null }>("site_settings?select=wa_admin&id=eq.1"))[0]?.wa_admin ?? null;

export const fotoBeranda = async () =>
  (await baca<{ image_path: string }>("hero_slides?select=image_path&order=created_at.desc&limit=8")).map((x) => urlMedia(x.image_path)!);

// Judul dan teks beranda dari admin. Kosong berarti memakai teks otomatis.
export const teksBeranda = async () =>
  (await baca<{ hero_title: string | null; hero_subtitle: string | null }>("site_settings?select=hero_title,hero_subtitle&id=eq.1"))[0] ?? null;
