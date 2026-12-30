import { redirect } from "next/navigation";
import { wajibStaf } from "@/lib/auth";
import type { BarisKlasemen, Laga, TimLaga } from "@/lib/laga";

const bolehLaga = ["super_admin", "event_admin", "match_admin", "score_operator"];

// Kompetisi yang boleh dikelola akun ini. Hak akses tetap diperiksa lagi oleh database.
export async function sesiLaga(dipilih?: string) {
  const { supabase, userId, peran } = await wajibStaf();
  if (!peran.some((p) => bolehLaga.includes(p))) redirect("/admin");
  const [a, b] = await Promise.all([
    supabase.from("user_roles").select("role,competition_id").eq("user_id", userId),
    supabase.from("competitions").select("*").order("name"),
  ]);
  const hak = ((a.data ?? []) as unknown as { role: string; competition_id: string | null }[]).filter((x) => bolehLaga.includes(x.role));
  const kompetisi = ((b.data ?? []) as unknown as { id: string; name: string; group_qualifiers?: number; is_simulation?: boolean }[]).filter((c) =>
    hak.some((h) => h.competition_id === null || h.competition_id === c.id),
  );
  const k = kompetisi.find((c) => c.id === dipilih) ?? kompetisi.find((c) => !c.is_simulation) ?? kompetisi[0];
  const bolehJadwal = hak.some((h) => h.role !== "score_operator" && (h.competition_id === null || h.competition_id === k?.id));
  let data: { laga: Laga[]; tim: TimLaga[] } | null = null;
  let galat = "";
  if (k) {
    const r = await supabase.rpc("data_laga", { comp: k.id });
    if (r.error) galat = "Data gagal dibaca. Pastikan 09-fase7.sql sudah dijalankan.";
    else data = r.data as unknown as { laga: Laga[]; tim: TimLaga[] };
  }
  // Kosong kalau 17-grup.sql belum dijalankan
  const tabel = k ? await supabase.rpc("data_klasemen", { comp: k.id }) : null;
  const klasemen = ((tabel && !tabel.error ? tabel.data : []) ?? []) as unknown as BarisKlasemen[];
  return { kompetisi, k, bolehJadwal, data, galat, klasemen };
}
