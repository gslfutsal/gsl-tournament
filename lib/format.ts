export type Kompetisi = {
  id: string;
  slug: string;
  name: string;
  sport: string | null;
  description: string | null;
  participant_level: string | null;
  identity_doc?: "kartu_pelajar" | "ktp";
  group_qualifiers?: number;
  poster_bg_path?: string | null;
  poster_light_text?: boolean;
  poster_sponsor_ids?: string[] | null;
  max_players?: number;
  max_officials?: number;
  team_quota: number | null;
  duration_days: number | null;
  start_date: string | null;
  end_date: string | null;
  venue: string | null;
  registration_fee: number | null;
  registration_status: string | null;
  match_format: string | null;
  rules: string | null;
  main_sponsor: string | null;
  kv_path: string | null;
  logo_path: string | null;
  rules_pdf_path: string | null;
  lineup_pdf_path: string | null;
  edit_deadline: string | null;
  status: "upcoming" | "ongoing" | "finished";
  is_published: boolean;
};

export type Kategori = { id: string; name: string; team_quota: number | null };

export const namaStatus: Record<Kompetisi["status"], string> = {
  upcoming: "Akan datang",
  ongoing: "Berlangsung",
  finished: "Selesai",
};

export const statusDaftar = ["Belum dibuka", "Dibuka", "Ditutup"];
export const formatLaga = ["Sistem gugur", "Grup", "Grup dilanjutkan knockout", "Liga", "Custom"];

export const namaTampil = (k: Kompetisi) =>
  k.main_sponsor
    ? [k.main_sponsor, k.sport, "Competition by GSL"].filter(Boolean).join(" ")
    : k.name;

const tgl = (t: string) =>
  new Date(`${t}T00:00:00Z`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const tanggal = (k: Kompetisi) =>
  !k.start_date
    ? "Belum ditentukan"
    : !k.end_date || k.end_date === k.start_date
      ? tgl(k.start_date)
      : k.start_date.slice(0, 7) === k.end_date.slice(0, 7)
        ? `${Number(k.start_date.slice(8))} – ${tgl(k.end_date)}`
        : `${tgl(k.start_date)} – ${tgl(k.end_date)}`;

export const biaya = (k: Kompetisi) =>
  k.registration_fee === null
    ? "Belum diumumkan"
    : k.registration_fee === 0
      ? "Gratis"
      : `Rp${Number(k.registration_fee).toLocaleString("id-ID")}`;

export const urlMedia = (p: string | null) =>
  p ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${p}` : null;
