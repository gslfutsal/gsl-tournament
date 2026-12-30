import Link from "next/link";
import { notFound } from "next/navigation";
import Bagan from "@/components/Bagan";
import KartuLaga from "@/components/KartuLaga";
import Klasemen from "@/components/Klasemen";
import { wajibSuperAdmin } from "@/lib/auth";
import { topSkor } from "@/lib/laga";
import { sesiLaga } from "@/lib/staf-laga";
import { acakSkor } from "../actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }> };
const h2 = "mt-8 font-judul text-3xl font-extrabold uppercase";

export default async function Page({ params, searchParams }: Props) {
  await wajibSuperAdmin();
  const { id } = await params;
  const { pesan } = await searchParams;
  const { k, data, klasemen } = await sesiLaga(id);
  if (!k || k.id !== id || !data || !(k as { is_simulation?: boolean }).is_simulation) notFound();
  const hasil = data.laga.filter((l) => l.status === "selesai");
  const skor = topSkor(data.laga);

  return (
    <>
      <Link href="/admin/simulasi" className="font-semibold text-merah">← Semua simulasi</Link>
      <h1 className="mt-2 font-judul text-4xl font-extrabold uppercase">{k.name}</h1>
      {pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{pesan.slice(0, 200)}</p>}
      <p className="mt-3">{data.laga.length} pertandingan, {hasil.length} sudah selesai.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={`/admin/pertandingan?k=${k.id}`} className="rounded border-2 border-tinta px-5 py-2.5 font-bold">Atur pertandingan</Link>
        <form action={acakSkor}>
          <input type="hidden" name="comp" value={k.id} />
          <button type="submit" className="rounded bg-merah px-6 py-3 font-bold text-white">Isi skor acak (satu babak)</button>
        </form>
      </div>

      {klasemen.length > 0 && (<><h2 className={h2}>Klasemen</h2><Klasemen baris={klasemen} /></>)}
      {data.laga.some((l) => l.slot) && (<><h2 className={h2}>Bagan</h2><Bagan laga={data.laga} /></>)}
      {hasil.length > 0 && (<><h2 className={h2}>Hasil</h2><ul className="mt-3 space-y-3">{hasil.map((l) => <KartuLaga key={l.id} l={l} />)}</ul></>)}
      {skor.length > 0 && (
        <>
          <h2 className={h2}>Top skor</h2>
          <ol className="mt-3 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
            {skor.slice(0, 10).map((s, i) => (
              <li key={i} className="flex justify-between gap-3 px-4 py-3">
                <span>{i + 1}. <strong>{s.nama}</strong> · {s.tim}</span>
                <strong>{s.gol} gol</strong>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
