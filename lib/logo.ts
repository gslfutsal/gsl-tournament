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
