import Link from "next/link";
import { notFound } from "next/navigation";
import LembarPemain from "@/components/LembarPemain";
import TombolCetak from "@/components/TombolCetak";
import { wajibStaf } from "@/lib/auth";
import { bacaLembar } from "@/lib/lembar";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, peran } = await wajibStaf();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !peran.some((p) => ["super_admin", "registration_admin", "event_admin"].includes(p))) notFound();
  const data = await bacaLembar(supabase, id);
  if (!data) notFound();
  return (
    <>
      <div className="tanpa-cetak mb-4 flex flex-wrap items-center gap-4">
        <Link href={`/admin/pendaftaran/${id}`} className="font-semibold text-merah">← Kembali</Link>
        <TombolCetak />
      </div>
      <LembarPemain d={data} />
    </>
  );
}
