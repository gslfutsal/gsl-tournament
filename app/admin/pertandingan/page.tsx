import Link from "next/link";
import { waktuWib } from "@/lib/laga";
import { sesiLaga } from "@/lib/staf-laga";
import Bagan from "@/components/Bagan";
import Klasemen from "@/components/Klasemen";
import { aturUndian, buatBagan, hapusBagan, hapusGrup } from "./actions";
import FormGrup from "./FormGrup";
import FormJadwal from "./FormJadwal";

export default async function Page({ searchParams }: { searchParams: Promise<{ k?: string; pesan?: string }> }) {
  const q = await searchParams;
  const { kompetisi, k, bolehJadwal, data, galat, klasemen } = await sesiLaga(q.k);
  // Seri total: grup sudah selesai tetapi posisi lolos belum bisa ditentukan
  const seri = klasemen.filter((b) => b.selesai && b.peringkat <= b.lolos
    && klasemen.filter((x) => x.grup === b.grup && x.peringkat === b.peringkat).length > 1);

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
          <Link href={`/admin/pertandingan/poster?k=${k.id}`} className="mt-3 inline-block rounded border-2 border-tinta px-5 py-2.5 font-bold">Poster (Team List, Match Day, Klasemen, Bagan, Sponsor)</Link>
          {bolehJadwal && (
            <details className="mt-4 rounded-lg border border-gray-200 bg-white p-5" open={data.laga.length === 0}>
              <summary className="cursor-pointer font-bold">+ Tambah pertandingan</summary>
              <FormJadwal comp={k.id} tim={data.tim} />
            </details>
          )}
          {klasemen.length > 0 && (
            <section className="mt-4 rounded-lg border border-gray-200 bg-white p-5">
              <h2 className="font-bold">Klasemen grup</h2>
              {seri.length > 0 && (
                <div className="mt-3 rounded border border-merah p-3">
                  <p className="font-semibold text-merah">Ada tim yang seri total. Undi, lalu isi urutannya (1 = teratas).</p>
                  {seri.map((b) => (
                    <form key={b.id} action={aturUndian} className="mt-2 flex flex-wrap items-center gap-2">
                      <input type="hidden" name="comp" value={k.id} />
                      <input type="hidden" name="tim" value={b.id} />
                      <span className="flex-1">Grup {b.grup} · {b.tim}</span>
                      {bolehJadwal && (
                        <>
                          <select name="urutan" aria-label={`Urutan undian ${b.tim}`} className="rounded border border-gray-300 bg-white px-3 py-2">
                            {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
                          </select>
                          <button type="submit" className="min-h-11 rounded border border-gray-300 px-4 font-semibold">Simpan</button>
                        </>
                      )}
                    </form>
                  ))}
                </div>
              )}
              <Klasemen baris={klasemen} />
              {bolehJadwal && (
                <form action={hapusGrup} className="mt-4 flex flex-wrap items-center gap-3">
                  <input type="hidden" name="comp" value={k.id} />
                  <label className="flex items-center gap-2">
                    <input type="checkbox" name="yakin" required className="h-5 w-5" />
                    Hapus grup, bagan, beserta jadwal dan hasilnya
                  </label>
                  <button type="submit" className="min-h-11 rounded border-2 border-merah px-4 font-bold text-merah">Hapus grup</button>
                </form>
              )}
            </section>
          )}
          {bolehJadwal && !data.laga.some((l) => l.slot || l.grup) && (
            <details className="mt-4 rounded-lg border border-gray-200 bg-white p-5">
              <summary className="cursor-pointer font-bold">Buat grup lalu sistem gugur (8 atau 16 tim, 2 atau 3 laga per tim)</summary>
              <FormGrup comp={k.id} tim={data.tim} lolos={k.group_qualifiers ?? 2} />
            </details>
          )}
          {data.laga.some((l) => l.slot) ? (
            <section className="mt-4 rounded-lg border border-gray-200 bg-white p-5">
              <h2 className="font-bold">Bagan</h2>
              <Bagan laga={data.laga} />
              {bolehJadwal && klasemen.length === 0 && (
                <form action={hapusBagan} className="mt-4 flex flex-wrap items-center gap-3">
                  <input type="hidden" name="comp" value={k.id} />
                  <label className="flex items-center gap-2">
                    <input type="checkbox" name="yakin" required className="h-5 w-5" />
                    Hapus seluruh bagan beserta jadwal dan hasilnya
                  </label>
                  <button type="submit" className="min-h-11 rounded border-2 border-merah px-4 font-bold text-merah">Hapus bagan</button>
                </form>
              )}
            </section>
          ) : (
            bolehJadwal && klasemen.length === 0 && (
              <form action={buatBagan} className="mt-4 flex flex-wrap items-end gap-4 rounded-lg border border-gray-200 bg-white p-5">
                <input type="hidden" name="comp" value={k.id} />
                <label className="font-semibold">
                  Buat bagan gugur
                  <select name="ukuran" defaultValue="32" className="mt-1 block rounded border border-gray-300 bg-white px-3 py-3 font-normal">
                    {[32, 16, 8, 4].map((n) => <option key={n} value={n}>{n} tim</option>)}
                  </select>
                </label>
                <label className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" name="juara3" className="h-5 w-5" /> Ada perebutan juara 3
                </label>
                <label className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" name="acak" className="h-5 w-5" /> Undi tim secara acak
                </label>
                <button type="submit" className="rounded bg-merah px-6 py-3 font-bold text-white">Buat bagan</button>
              </form>
            )
          )}
          <ul className="mt-6 space-y-3">
            {data.laga.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-5">
                <div>
                  <p className="font-bold">
                    {l.tim_a ?? "Belum ditentukan"} {l.status === "terjadwal" ? "vs" : `${l.skor_a} - ${l.skor_b}`} {l.tim_b ?? "Belum ditentukan"}
                  </p>
                  <p className="text-sm text-gray-600">{l.grup ? `Grup ${l.grup}` : l.babak} · {waktuWib(l.waktu)} · {l.status}</p>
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
