/* eslint-disable @next/next/no-img-element */
import { kartu } from "@/components/InfoEvent";
import type { Peserta } from "@/lib/peserta";

export default function TimPeserta({ data, kuota, buka, judul }: { data: Peserta; kuota: number | null; buka: boolean; judul: string }) {
  const sisa = kuota ? Math.max(0, kuota - data.terisi) : null;
  return (
    <>
      <h2 className={judul}>Tim peserta</h2>
      {kuota && buka ? (
        <div className={`${kartu} mb-3 p-4`}>
          <p className="font-judul text-3xl font-extrabold uppercase text-merah">{sisa ? `Sisa ${sisa} slot` : "Kuota penuh"}</p>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-gray-200">
            <div className="h-full rounded-full bg-merah" style={{ width: `${Math.min(100, (data.terisi / kuota) * 100)}%` }} />
          </div>
          <p className="mt-2 text-sm text-gray-600">{data.terisi} dari {kuota} slot terisi, termasuk yang masih menunggu verifikasi.</p>
        </div>
      ) : null}
      {data.tim.length === 0 ? (
        <p className={`${kartu} p-4`}>Belum ada tim yang disetujui.</p>
      ) : (
        <>
          <p className="mb-2 font-semibold">{data.tim.length} tim sudah resmi terdaftar</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {data.tim.map((t) => (
              <li key={t.id} className={`${kartu} flex min-w-0 items-center gap-3 p-3`}>
                <img src={`/api/logo-tim/${t.id}?h=${encodeURIComponent(t.tim.charAt(0))}`} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-full border-2 border-emas bg-white object-contain p-0.5" />
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <p className="font-bold">{t.tim}</p>
                  <p className="text-sm text-gray-600">{[t.sekolah, t.kategori].filter(Boolean).join(" · ")}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
