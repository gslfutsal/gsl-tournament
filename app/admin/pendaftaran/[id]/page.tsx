/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { wajibStaf } from "@/lib/auth";
import { hapusPendaftaran, hubungkan, putuskan, putuskanBayar } from "../actions";

type Pemain = { id: string; idx: number; name: string; birth_place: string; birth_date: string; position: string; number: number; foto_path: string; kartu_path: string };
type Official = { id: string; name: string; role: string; wa: string };

const kotak = "mt-6 rounded-lg border border-gray-200 bg-white p-5";
const tombol = "min-h-11 rounded border border-gray-300 px-4 font-semibold";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }> };

export default async function Page({ params, searchParams }: Props) {
  const { supabase, superAdmin } = await wajibStaf();
  const { id } = await params;
  const { pesan } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [a, b, c] = await Promise.all([
    supabase.from("registrations").select("*,competitions(name)").eq("id", id).neq("status", "draf").maybeSingle(),
    supabase.from("players").select("*").eq("registration_id", id).order("idx"),
    supabase.from("officials").select("*").eq("registration_id", id),
  ]);
  if (!a.data) notFound();
  const r: any = a.data;
  const pemain = (b.data ?? []) as Pemain[];
  const official = (c.data ?? []) as Official[];

  // Tautan sementara (10 menit). Hanya muncul bila akun ini berhak melihat berkasnya.
  const berkas: [string, string][] = [
    ["logo", r.logo_file ?? `${id}/logo.jpg`],
    ["bukti", r.bukti_file ?? `${id}/bukti.jpg`],
    ...pemain.flatMap((p): [string, string][] => [[`foto-${p.idx}`, p.foto_path], [`kartu-${p.idx}`, p.kartu_path]]),
  ];
  const tautan: Record<string, string> = {};
  await Promise.all(
    berkas.map(async ([n, path]) => {
      const s = await supabase.storage.from("pendaftaran").createSignedUrl(path, 600);
      if (s.data) tautan[n] = s.data.signedUrl;
    }),
  );
  const lihat = (n: string, label: string) =>
    tautan[n] && <a href={tautan[n]} target="_blank" rel="noreferrer" className="font-semibold text-merah underline">{label}</a>;

  return (
    <>
      <Link href="/admin/pendaftaran" className="font-semibold text-merah">← Semua pendaftaran</Link>
      <h1 className="mt-2 font-judul text-4xl font-extrabold uppercase">{r.team}</h1>
      {pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{pesan.slice(0, 200)}</p>}

      <section className={kotak}>
        {tautan.logo && <img src={tautan.logo} alt="Logo tim" className="mb-3 h-24 w-auto" />}
        <p><strong>{r.school}</strong> · {r.competitions?.name}</p>
        <p>Nomor: {r.reg_no}</p>
        <p>Manajer: {r.manager_name} · {r.manager_wa} · {r.manager_email}</p>
        <p>Status: <strong>{r.status}</strong></p>
        <p>Pembayaran: <strong>{r.payment_status}</strong>{r.fee > 0 && ` · Rp${Number(r.fee).toLocaleString("id-ID")}`} {lihat("bukti", "Lihat bukti transfer")}</p>
      </section>

      {pemain.length > 0 && (
        <section className={kotak}>
          <Link href={`/admin/pendaftaran/${id}/cetak`} className="mb-3 inline-block rounded border-2 border-tinta px-5 py-2.5 font-bold">
            Cetak susunan pemain
          </Link>
          <h2 className="font-bold">Pemain ({pemain.length})</h2>
          <ul className="mt-2 divide-y divide-gray-100">
            {pemain.map((p) => (
              <li key={p.id} className="flex gap-3 py-3">
                {tautan[`foto-${p.idx}`] && <img src={tautan[`foto-${p.idx}`]} alt={p.name} className="h-20 w-16 rounded object-cover" />}
                <div>
                  <p className="font-bold">{p.number}. {p.name} ({p.position})</p>
                  <p className="text-sm">{p.birth_place}, {p.birth_date}</p>
                  <p className="text-sm">{lihat(`foto-${p.idx}`, "Foto")} · {lihat(`kartu-${p.idx}`, "Kartu pelajar")}</p>
                </div>
              </li>
            ))}
          </ul>
          <h2 className="mt-4 font-bold">Official</h2>
          {official.length === 0 && <p>Tidak ada.</p>}
          {official.map((o) => <p key={o.id}>{o.name} · {o.role} · {o.wa}</p>)}
        </section>
      )}

      <form action={hubungkan} className={kotak}>
        <input type="hidden" name="id" value={id} />
        <strong>Akun Team Manager</strong>
        <p className="mt-1">{r.manager_user_id ? "Akun sudah terhubung." : `Buat akun dengan email ${r.manager_email} di Supabase, lalu hubungkan.`}</p>
        {r.changed_at && <p className="mt-1 text-sm">Terakhir diubah manajer: {new Date(r.changed_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB</p>}
        <button type="submit" name="aksi" value={r.manager_user_id ? "putus" : "hubung"} className={`${tombol} mt-3`}>
          {r.manager_user_id ? "Putuskan akun" : "Hubungkan akun"}
        </button>
      </form>

      {r.payment_status !== "gratis" && (
        <form action={putuskanBayar} className={`${kotak} flex flex-wrap items-center gap-2`}>
          <input type="hidden" name="id" value={id} />
          <strong className="w-full">Pembayaran (Finance Admin / Super Admin)</strong>
          <button type="submit" name="keputusan" value="lunas" className={tombol}>Tandai lunas</button>
          <button type="submit" name="keputusan" value="ditolak" className={tombol}>Tolak bukti</button>
          <button type="submit" name="keputusan" value="menunggu" className={tombol}>Kembalikan ke menunggu</button>
        </form>
      )}

      <form action={putuskan} className={kotak}>
        <input type="hidden" name="id" value={id} />
        <label className="block font-semibold">
          Catatan untuk tim (tampil di cek status)
          <textarea name="catatan" maxLength={500} defaultValue={r.admin_note ?? ""} className="mt-1 w-full rounded border border-gray-300 p-3 font-normal" />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="submit" name="keputusan" value="disetujui" className="rounded bg-merah px-6 py-3 font-bold text-white">Setujui</button>
          <button type="submit" name="keputusan" value="ditolak" className={tombol}>Tolak</button>
          <button type="submit" name="keputusan" value="menunggu" className={tombol}>Kembalikan ke menunggu</button>
        </div>
      </form>

      {superAdmin && (
        <form action={hapusPendaftaran} className={kotak}>
          <input type="hidden" name="id" value={id} />
          <label className="flex items-center gap-3">
            <input type="checkbox" name="yakin" required className="h-5 w-5" />
            Saya yakin ingin menghapus data dan semua berkas tim ini
          </label>
          <button type="submit" className="mt-3 rounded border-2 border-merah px-6 py-3 font-bold text-merah">Hapus pendaftaran</button>
        </form>
      )}
    </>
  );
}
