import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, supabaseSiap } from "@/lib/supabase/server";
import { keluar } from "../login/actions";
import { gantiSandi } from "./sandi";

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

export default async function Page({ searchParams }: { searchParams: Promise<{ sandi?: string }> }) {
  const { sandi } = await searchParams;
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
      <Link href="/tim" className="mt-8 mr-3 inline-block rounded border-2 border-merah px-6 py-3 font-bold text-merah">
        Tim Saya
      </Link>
      <form action={keluar} className="inline-block">
        <button type="submit" className="mt-8 rounded border-2 border-tinta px-6 py-3 font-bold">
          Keluar
        </button>
      </form>

      <form action={gantiSandi} className="mt-10 max-w-sm space-y-3 border-t border-gray-200 pt-6">
        <h2 className="text-xl font-bold">Ganti kata sandi</h2>
        {sandi && (
          <p role="status" className="font-semibold text-merah">
            {sandi === "ok" ? "Kata sandi diganti." : sandi === "salah" ? "Minimal 8 karakter dan kedua isian harus sama." : "Gagal mengganti. Keluar, masuk lagi, lalu coba."}
          </p>
        )}
        <label className="block">Kata sandi baru<input name="baru" type="password" autoComplete="new-password" required minLength={8} className="w-full rounded border border-gray-300 px-3 py-3" /></label>
        <label className="block">Ulangi<input name="ulang" type="password" autoComplete="new-password" required minLength={8} className="w-full rounded border border-gray-300 px-3 py-3" /></label>
        <button type="submit" className="rounded bg-merah px-6 py-3 font-bold text-white">Simpan kata sandi</button>
      </form>
    </section>
  );
}
