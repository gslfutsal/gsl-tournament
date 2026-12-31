import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import FormUbahTim, { type OfficialAwal, type PemainAwal } from "@/components/FormUbahTim";
import { wajibStaf } from "@/lib/auth";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await wajibStaf();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [a, b, c] = await Promise.all([
    supabase.from("registrations").select("*,competitions(*)").eq("id", id).neq("status", "draf").maybeSingle(),
    supabase.from("players").select("*").eq("registration_id", id).order("idx"),
    supabase.from("officials").select("*").eq("registration_id", id),
  ]);
  if (!a.data) notFound();
  const pemain = (b.data ?? []) as unknown as PemainAwal[];
  // Peran yang tidak boleh melihat data pemain juga tidak boleh mengubahnya
  if (!pemain.length) redirect(`/admin/pendaftaran/${id}`);
  const r: any = a.data;

  return (
    <>
      <Link href={`/admin/pendaftaran/${id}`} className="font-semibold text-merah">← Kembali</Link>
      <h1 className="mt-2 font-judul text-4xl font-extrabold uppercase">Ubah data {r.team}</h1>
      <p className="mt-2">Pemain 10 sampai {r.competitions?.max_players ?? 15} orang, tepat 2 kiper, nomor punggung tidak boleh sama. Official maksimal {r.competitions?.max_officials ?? 3}.</p>
      <p className="mt-1">Kalau jumlah pemain sudah 10, tambahkan pemain pengganti dulu, baru tombol hapus muncul.</p>
      <FormUbahTim maksPemain={r.competitions?.max_players ?? 15} maksOfficial={r.competitions?.max_officials ?? 3} umum={r.competitions?.identity_doc === "ktp"} regId={id} tim={r} pemain={pemain} official={(c.data ?? []) as unknown as OfficialAwal[]} />
    </>
  );
}
