import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, supabaseSiap } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Tim Saya", robots: { index: false } };
export const dynamic = "force-dynamic";

type Baris = { id: string; reg_no: string; team: string; school: string; status: string };

export default async function Page() {
  if (!supabaseSiap) redirect("/login");
  const supabase = await createClient();
  const { data: sesi } = await supabase.auth.getClaims();
  if (!sesi?.claims) redirect("/login");

  const { data, error } = await supabase
    .from("registrations")
    .select("id,reg_no,team,school,status")
    .eq("manager_user_id", String(sesi.claims.sub))
    .neq("status", "draf")
    .order("submitted_at", { ascending: false });
  const tim = (data ?? []) as unknown as Baris[];

  return (
    <section className="mx-auto min-h-[60vh] max-w-3xl px-5 py-14">
      <h1 className="font-judul text-5xl font-extrabold uppercase">Tim saya</h1>
      {error && <p className="mt-6">Data gagal dibaca.</p>}
      {!error && tim.length === 0 && (
        <p className="mt-6">Belum ada tim yang terhubung ke akun ini. Hubungi panitia.</p>
      )}
      <ul className="mt-6 space-y-3">
        {tim.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-5">
            <div>
              <p className="font-bold">{r.team} · {r.school}</p>
              <p className="text-sm text-gray-600">{r.reg_no} · {r.status}</p>
            </div>
            <Link href={`/tim/${r.id}`} className="rounded bg-merah px-6 py-3 font-bold text-white">Buka</Link>
          </li>
        ))}
      </ul>
      <Link href="/akun" className="mt-8 inline-block font-semibold text-merah underline">Akun dan kata sandi</Link>
    </section>
  );
}
