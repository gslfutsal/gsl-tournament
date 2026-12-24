/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import FormBukti from "@/components/FormBukti";
import FormUbahTim, { type OfficialAwal, type PemainAwal } from "@/components/FormUbahTim";
import { createClient, supabaseSiap } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Data Tim", robots: { index: false } };
export const dynamic = "force-dynamic";

const namaStatus: Record<string, string> = { menunggu: "Menunggu verifikasi", disetujui: "Disetujui", ditolak: "Ditolak" };
const namaBayar: Record<string, string> = { menunggu: "Menunggu pengecekan", lunas: "Lunas", ditolak: "Ditolak", gratis: "Gratis" };
const kotak = "mt-6 rounded-lg border border-gray-200 bg-white p-5";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }> };

export default async function Page({ params, searchParams }: Props) {
  if (!supabaseSiap) redirect("/login");
  const supabase = await createClient();
  const { data: sesi } = await supabase.auth.getClaims();
  if (!sesi?.claims) redirect("/login");
  const { id } = await params;
  const { pesan } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const a: any = await supabase
    .from("registrations")
    .select("*,competitions(name,edit_deadline,status)")
    .eq("id", id)
    .eq("manager_user_id", String(sesi.claims.sub))
    .neq("status", "draf")
    .maybeSingle();
  const r: any = a.data;
  if (!r) notFound();
  const [b, c, d] = await Promise.all([
    supabase.from("players").select("*").eq("registration_id", id).order("idx"),
    supabase.from("officials").select("*").eq("registration_id", id),
    supabase.from("bank_accounts").select("*"),
  ]);
  if (b.error || c.error) return <p className="p-10">Data gagal dibaca. Coba muat ulang.</p>;

  const batas: string | null = r.competitions?.edit_deadline ?? null;
  const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const bisaUbah = Boolean(batas && hariIni <= batas && r.competitions?.status !== "finished");
  const pemain = (b.data ?? []) as unknown as PemainAwal[];
  const official = (c.data ?? []) as unknown as OfficialAwal[];
  const rekening = (d.data ?? []) as unknown as { id: string; bank_name: string; account_number: string; account_holder: string }[];

  return (
    <section className="min-h-[60vh] bg-abu py-14">
      <div className="mx-auto max-w-3xl px-5">
        <Link href="/tim" className="font-semibold text-merah">← Tim saya</Link>
        <h1 className="mt-2 font-judul text-4xl font-extrabold uppercase">{r.team}</h1>
        {pesan === "tersimpan" && <p role="status" className="mt-3 font-semibold">Perubahan tersimpan dan menunggu verifikasi ulang.</p>}
        {pesan === "bukti" && <p role="status" className="mt-3 font-semibold">Bukti transfer terkirim.</p>}

        <div className={kotak}>
          <p>{r.competitions?.name} · {r.reg_no}</p>
          <p>Status: <strong>{namaStatus[r.status] ?? r.status}</strong></p>
          <p>Pembayaran: <strong>{namaBayar[r.payment_status] ?? r.payment_status}</strong>
            {r.fee > 0 && ` · Rp${Number(r.fee).toLocaleString("id-ID")}`}</p>
          {r.admin_note && <p>Catatan panitia: {r.admin_note}</p>}
          {["menunggu", "ditolak"].includes(r.payment_status) && (
            <>
              <ul className="mt-3">
                {rekening.map((x) => (
                  <li key={x.id}>{x.bank_name} <strong>{x.account_number}</strong> a.n. {x.account_holder}</li>
                ))}
              </ul>
              <FormBukti regId={id} />
            </>
          )}
        </div>

        <Link href={`/tim/${id}/cetak`} className="mt-6 inline-block rounded border-2 border-tinta bg-white px-6 py-3 font-bold">
          Cetak susunan pemain
        </Link>

        <h2 className="mt-8 font-judul text-3xl font-extrabold uppercase">Data tim dan pemain</h2>
        {bisaUbah ? (
          <>
            <p>Bisa diubah sampai {batas} (WIB).</p>
            <FormUbahTim key={String(r.changed_at)} regId={id} tim={r} pemain={pemain} official={official} />
          </>
        ) : (
          <div className={kotak}>
            <p className="font-semibold">{batas ? "Batas perubahan data sudah lewat." : "Perubahan data belum dibuka panitia."}</p>
            <ul className="mt-3 divide-y divide-gray-100">
              {pemain.map((p) => (
                <li key={p.id} className="py-2">{p.number}. {p.name} ({p.position})</li>
              ))}
            </ul>
            {official.map((o, i) => <p key={i} className="mt-1">{o.role}: {o.name}</p>)}
          </div>
        )}
      </div>
    </section>
  );
}
