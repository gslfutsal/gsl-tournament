/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import AturLogoTim from "@/components/AturLogoTim";
import { wajibStaf } from "@/lib/auth";
import { site } from "@/lib/data";
import { hapusPendaftaran, putuskan, putuskanBayar, putuskanDp } from "../actions";
import { batasDp, jumlahDp, rupiah, tanggalPanjang } from "@/lib/format";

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
    supabase.from("registrations").select("*,competitions(*)").eq("id", id).neq("status", "draf").maybeSingle(),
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
    ["lunas", `${id}/lunas.jpg`],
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

  // Tim yang membayar DP
  const booking = r.status === "booking";
  const tungguPemain = r.dp && r.dp_paid && r.status === "menunggu" && r.payment_status === "dp" && pemain.length === 0;
  const batas = r.dp && r.competitions ? batasDp(r.competitions) : null;
  const lewat = batas !== null && new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10) > batas;
  const link = `${site.alamatWeb}/lengkapi/${r.dp_token}`;
  const sisa = rupiah(Number(r.fee) - jumlahDp(Number(r.fee)));

  // Pesan WhatsApp siap kirim, mengikuti status yang tersimpan sekarang.
  const kabar = [
    `Halo ${r.manager_name}, kami dari panitia ${r.competitions?.name ?? site.nama}.`,
    "",
    tungguPemain
      ? `DP tim *${r.team}* (${r.school}) sudah kami terima, slot Anda aman.\n\nSilakan isi data pemain dan unggah bukti pelunasan ${sisa}${batas ? ` paling lambat ${tanggalPanjang(batas)}` : ""} lewat link ini (khusus tim Anda, jangan dibagikan):\n${link}\n\nDP hangus jika lewat batas atau tim batal.`
      : booking
      ? `Bukti DP tim *${r.team}* (${r.school}) sudah kami terima dan *sedang diperiksa*.`
      : r.status === "disetujui"
      ? `Pendaftaran tim *${r.team}* (${r.school}) sudah *DISETUJUI*. Tim Anda resmi terdaftar.`
      : r.status === "ditolak"
        ? `Mohon maaf, pendaftaran tim *${r.team}* (${r.school}) *belum dapat kami terima*.`
        : r.payment_status === "ditolak"
          ? `Bukti transfer tim *${r.team}* (${r.school}) belum bisa kami terima. Mohon kirim ulang bukti transfer yang benar lewat chat ini.`
          : `Pendaftaran tim *${r.team}* (${r.school}) sudah kami terima dan *menunggu verifikasi*.`,
    r.admin_note ? `Catatan panitia: ${r.admin_note}` : null,
    "",
    `Nomor registrasi: ${r.reg_no}`,
    `Cek status: ${site.alamatWeb}/status`,
    "",
    "Terima kasih.",
  ].filter((x) => x !== null).join("\n");
  const waManajer = String(r.manager_wa ?? "").replace(/\D/g, "").replace(/^0/, "62");

  return (
    <>
      <Link href="/admin/pendaftaran" className="font-semibold text-merah">← Semua pendaftaran</Link>
      <h1 className="mt-2 font-judul text-4xl font-extrabold uppercase">{r.team}</h1>
      {pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{pesan.slice(0, 200)}</p>}

      <section className={kotak}>
        {tautan.logo && <img src={tautan.logo} alt="Logo tim" className="mb-3 h-24 w-auto" />}
        {tautan.logo && pemain.length > 0 && (
          <div key={r.logo_file} className="mb-4">
            <AturLogoTim regId={id} url={tautan.logo} lama={r.logo_file ?? `${id}/logo.jpg`} />
          </div>
        )}
        <p><strong>{r.school}</strong> · {r.competitions?.name}</p>
        <p>Nomor: {r.reg_no}</p>
        <p>Manajer: {r.manager_name} · {r.manager_wa} · {r.manager_email}</p>
        <p>Status: <strong>{r.status}</strong></p>
        <p>Pembayaran: <strong>{r.payment_status}</strong>{r.fee > 0 && ` · Rp${Number(r.fee).toLocaleString("id-ID")}`} {lihat("bukti", r.dp ? "Lihat bukti DP" : "Lihat bukti transfer")} {r.dp && lihat("lunas", "Lihat bukti pelunasan")}</p>
      </section>

      {pemain.length > 0 && (
        <section className={kotak}>
          {r.changed_at && <p className="mb-3 text-sm">Data terakhir diubah: {new Date(r.changed_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB</p>}
          <Link href={`/admin/pendaftaran/${id}/ubah`} className="mb-3 mr-3 inline-block rounded bg-merah px-5 py-3 font-bold text-white">
            Ubah / tambah / hapus pemain
          </Link>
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
                  <p className="text-sm">{lihat(`foto-${p.idx}`, "Foto")} · {lihat(`kartu-${p.idx}`, r.competitions?.identity_doc === "ktp" ? "KTP" : "Kartu pelajar")}</p>
                </div>
              </li>
            ))}
          </ul>
          <h2 className="mt-4 font-bold">Official</h2>
          {official.length === 0 && <p>Tidak ada.</p>}
          {official.map((o) => <p key={o.id}>{o.name} · {o.role} · {o.wa}</p>)}
        </section>
      )}

      {booking && (
        <form action={putuskanDp} className={`${kotak} flex flex-wrap items-center gap-2`}>
          <input type="hidden" name="id" value={id} />
          <strong className="w-full">DP {rupiah(jumlahDp(Number(r.fee)))} (Finance Admin / Super Admin)</strong>
          <p className="w-full text-sm">Periksa bukti transfer dulu. Kalau diterima, slot tim ini langsung terpakai.</p>
          <button type="submit" name="keputusan" value="terima" className="rounded bg-merah px-6 py-3 font-bold text-white">DP diterima</button>
          <button type="submit" name="keputusan" value="tolak" className={tombol}>Tolak DP</button>
        </form>
      )}

      {tungguPemain && (
        <section className={kotak}>
          <p className="font-bold">Menunggu tim mengisi pemain dan pelunasan</p>
          <p className="mt-1">Batas: {batas ? tanggalPanjang(batas) : "tanggal turnamen belum diisi"}</p>
          {lewat ? (
            <p role="alert" className="mt-2 font-semibold text-merah">Sudah lewat batas, link tidak berlaku lagi. Tekan &quot;Tolak&quot; di bawah untuk melepas slot (DP hangus).</p>
          ) : (
            <p className="mt-2 text-sm [overflow-wrap:anywhere]">Link khusus tim ini: <a href={link} className="font-semibold text-merah underline">{link}</a><br />Kirim lewat tombol &quot;Kabari lewat WA&quot;.</p>
          )}
        </section>
      )}

      {!booking && !tungguPemain && r.payment_status !== "gratis" && (
        <form action={putuskanBayar} className={`${kotak} flex flex-wrap items-center gap-2`}>
          <input type="hidden" name="id" value={id} />
          <strong className="w-full">Pembayaran (Finance Admin / Super Admin)</strong>
          <button type="submit" name="keputusan" value="lunas" className={tombol}>Tandai lunas</button>
          <button type="submit" name="keputusan" value="ditolak" className={tombol}>Tolak bukti</button>
          <button type="submit" name="keputusan" value="menunggu" className={tombol}>Kembalikan ke menunggu</button>
        </form>
      )}

      {!booking && <form action={putuskan} className={kotak}>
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
      </form>}

      {waManajer && (
        <section className={kotak}>
          <p className="font-bold">Kabari manajer</p>
          <p className="mt-1 text-sm">Simpan keputusan dulu, lalu tekan tombol ini. WhatsApp terbuka dengan pesan yang sudah terisi, tinggal kirim.</p>
          <a
            href={`https://wa.me/${waManajer}?text=${encodeURIComponent(kabar)}`}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-block rounded bg-[#0c6b4f] px-6 py-3 font-bold text-white"
          >
            Kabari lewat WA
          </a>
        </section>
      )}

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
