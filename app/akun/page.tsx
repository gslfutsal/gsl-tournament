import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, supabaseSiap } from "@/lib/supabase/server";
import { keluar } from "../login/actions";

export const metadata: Metadata = { title: "Akun Saya" };
export const dynamic = "force-dynamic";

const namaPeran: Record<string, string> = {
  super_admin: "Super Admin",
  event_admin: "Event Admin",
  registration_admin: "Registration Admin",
  finance_admin: "Finance Admin",
  match_admin: "Match Admin",
  score_operator: "Score Operator",
  media_admin: "Media Admin",
  team_manager: "Team Manager",
};

export default async function Page() {
  if (!supabaseSiap) redirect("/login");
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: peran, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", data.claims.sub);

  return (
    <section className="mx-auto min-h-[60vh] max-w-2xl px-5 py-16">
      <h1 className="font-judul text-5xl font-extrabold uppercase">Akun saya</h1>
      <p className="mt-6">Email: <strong>{String(data.claims.email ?? "")}</strong></p>
      <p className="mt-2">
        Peran:{" "}
        <strong>
          {error
            ? "Gagal dibaca. Pastikan SQL skema sudah dijalankan."
            : peran?.length
              ? peran.map((p: { role: string }) => namaPeran[String(p.role)] ?? String(p.role)).join(", ")
              : "Belum diberi peran"}
        </strong>
      </p>
      {peran?.some((p: { role: string }) => String(p.role) !== "team_manager") && (
        <Link href="/admin" className="mt-8 mr-3 inline-block rounded bg-merah px-6 py-3.5 font-bold text-white">
          Buka Dashboard
        </Link>
      )}
      <form action={keluar} className="inline-block">
        <button type="submit" className="mt-8 rounded border-2 border-tinta px-6 py-3 font-bold">
          Keluar
        </button>
      </form>
    </section>
  );
}
