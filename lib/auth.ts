import { redirect } from "next/navigation";
import { createClient, supabaseSiap } from "@/lib/supabase/server";

export const namaPeran: Record<string, string> = {
  super_admin: "Super Admin",
  event_admin: "Event Admin",
  registration_admin: "Registration Admin",
  finance_admin: "Finance Admin",
  match_admin: "Match Admin",
  score_operator: "Score Operator",
  media_admin: "Media Admin",
  team_manager: "Team Manager",
};

// Hanya pengurus (bukan Team Manager) yang boleh masuk dashboard.
export async function wajibStaf() {
  if (!supabaseSiap) redirect("/login");
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const userId = String(data.claims.sub);
  const hasil = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const peran: string[] = (hasil.data ?? []).map((p: { role: string }) => p.role);
  if (!peran.some((p) => p !== "team_manager")) redirect("/akun");

  return { supabase, userId, peran, superAdmin: peran.includes("super_admin") };
}

export async function wajibSuperAdmin() {
  const sesi = await wajibStaf();
  if (!sesi.superAdmin) redirect("/admin");
  return sesi;
}
