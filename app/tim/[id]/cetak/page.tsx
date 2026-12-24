import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import LembarPemain from "@/components/LembarPemain";
import TombolCetak from "@/components/TombolCetak";
import { bacaLembar } from "@/lib/lembar";
import { createClient, supabaseSiap } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Cetak Susunan Pemain", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (!supabaseSiap) redirect("/login");
  const supabase = await createClient();
  const { data: sesi } = await supabase.auth.getClaims();
  if (!sesi?.claims) redirect("/login");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await bacaLembar(supabase, id, String(sesi.claims.sub));
  if (!data) notFound();
  return (
    <section className="mx-auto max-w-3xl px-5 py-8">
      <div className="tanpa-cetak mb-4 flex flex-wrap items-center gap-4">
        <Link href={`/tim/${id}`} className="font-semibold text-merah">← Kembali</Link>
        <TombolCetak />
      </div>
      <LembarPemain d={data} />
    </section>
  );
}
