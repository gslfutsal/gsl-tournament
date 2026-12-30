import { urlMedia } from "@/lib/format";
import type { wajibStaf } from "@/lib/auth";

type Db = Awaited<ReturnType<typeof wajibStaf>>["supabase"];

export type AturanPoster = { poster_bg_path?: string | null; poster_light_text?: boolean; poster_sponsor_ids?: string[] | null };

// Latar dan logo sesuai pengaturan kompetisi, serta tautan sementara logo tim (hanya bisa dibuat petugas yang berhak).
export async function dataPoster(supabase: Db, idTim: (string | null)[], aturan: AturanPoster) {
  const ids = [...new Set(idTim.filter((x): x is string => Boolean(x)))];
  const s = await supabase.from("sponsors").select("*").order("sort").order("created_at");
  const semua = (s.data ?? []) as unknown as { id: string; logo_path: string; kind?: string }[];
  const pilihan = aturan.poster_sponsor_ids ?? [];
  const dipilih = semua.filter((x) => pilihan.includes(x.id));
  const logo = dipilih.length ? dipilih : semua;
  const tim = new Map<string, string>();
  if (ids.length) {
    const r = await supabase.from("registrations").select("id,logo_file").in("id", ids);
    const file = new Map(((r.data ?? []) as unknown as { id: string; logo_file: string | null }[]).map((x) => [x.id, x.logo_file]));
    const jalur = ids.map((id) => file.get(id) ?? `${id}/logo.jpg`);
    const t = await supabase.storage.from("pendaftaran").createSignedUrls(jalur, 3600);
    ((t.data ?? []) as { signedUrl: string | null; error: string | null }[]).forEach((x, i) => {
      if (!x.error && x.signedUrl) tim.set(ids[i], x.signedUrl);
    });
  }
  return {
    latar: urlMedia(aturan.poster_bg_path ?? null),
    terang: Boolean(aturan.poster_light_text),
    sponsor: logo.filter((x) => x.kind !== "support" && x.kind !== "media").map((x) => urlMedia(x.logo_path)!),
    support: logo.filter((x) => x.kind === "support").map((x) => urlMedia(x.logo_path)!),
    media: logo.filter((x) => x.kind === "media").map((x) => urlMedia(x.logo_path)!),
    logoTim: (id: string | null) => (id ? (tim.get(id) ?? null) : null),
  };
}
