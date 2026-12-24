import Link from "next/link";
import { waktuWib } from "@/lib/laga";
import { sesiLaga } from "@/lib/staf-laga";
import FormJadwal from "./FormJadwal";

export default async function Page({ searchParams }: { searchParams: Promise<{ k?: string; pesan?: string }> }) {
  const q = await searchParams;
  const { kompetisi, k, bolehJadwal, data, galat } = await sesiLaga(q.k);

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Pertandingan</h1>
      {q.pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{q.pesan.slice(0, 200)}</p>}
      {!k && <p className="mt-6">Belum ada kompetisi yang bisa Anda kelola.</p>}
      {galat && <p className="mt-6">{galat}</p>}
      {kompetisi.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {kompetisi.map((c) => (
            <Link key={c.id} href={`/admin/pertandingan?k=${c.id}`} className={`rounded border px-4 py-2.5 font-semibold ${c.id === k?.id ? "border-merah text-merah" : "border-gray-300"} bg-white`}>
              {c.name}
            </Link>
          ))}
        </div>
      )}
      {k && data && (
        <>
          <p className="mt-4">{k.name}: {data.laga.length} pertandingan, {data.tim.filter((t) => t.status === "disetujui").length} tim disetujui.</p>
          {bolehJadwal && (
            <details className="mt-4 rounded-lg border border-gray-200 bg-white p-5" open={data.laga.length === 0}>
              <summary className="cursor-pointer font-bold">+ Tambah pertandingan</summary>
              <FormJadwal comp={k.id} tim={data.tim} />
            </details>
          )}
          <ul className="mt-6 space-y-3">
            {data.laga.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-5">
                <div>
                  <p className="font-bold">
                    {l.tim_a ?? "Belum ditentukan"} {l.status === "terjadwal" ? "vs" : `${l.skor_a} - ${l.skor_b}`} {l.tim_b ?? "Belum ditentukan"}
                  </p>
                  <p className="text-sm text-gray-600">{l.babak} · {waktuWib(l.waktu)} · {l.status}</p>
                </div>
                <Link href={`/admin/pertandingan/${l.id}?k=${k.id}`} className="rounded border-2 border-tinta px-5 py-2.5 font-bold">Buka</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
