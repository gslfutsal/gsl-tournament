import Link from "next/link";
import { notFound } from "next/navigation";
import { sesiLaga } from "@/lib/staf-laga";
import Poster from "@/components/Poster";
import { wajibStaf } from "@/lib/auth";
import { dataPoster, type AturanPoster } from "@/lib/data-poster";
import { site } from "@/lib/data";
import { hapusLaga, isiHasil } from "../actions";
import FormJadwal from "../FormJadwal";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ k?: string; pesan?: string }> };

const kotak = "mt-6 rounded-lg border border-gray-200 bg-white p-5";
const input = "mt-1 w-full rounded border border-gray-300 bg-white px-3 py-3 font-normal";

export default async function Page({ params, searchParams }: Props) {
  const { id } = await params;
  const q = await searchParams;
  const { k, bolehJadwal, data } = await sesiLaga(q.k);
  const l = data?.laga.find((x) => x.id === id);
  if (!k || !data || !l) notFound();

  const p = l.status === "selesai" ? await dataPoster((await wajibStaf()).supabase, [l.id_a, l.id_b], k as AturanPoster) : null;
  const pencetak = (s: "a" | "b") => l.gol.filter((g) => g.sisi === s).map((g) => ({ nama: g.nama, jumlah: g.jumlah }));

  const sisi = [
    { kode: "a" as const, nama: l.tim_a, tim: data.tim.find((t) => t.id === l.id_a), skor: l.skor_a, pen: l.pen_a, kuning: l.kk_a, merah: l.km_a },
    { kode: "b" as const, nama: l.tim_b, tim: data.tim.find((t) => t.id === l.id_b), skor: l.skor_b, pen: l.pen_b, kuning: l.kk_b, merah: l.km_b },
  ];
  const angka = (label: string, name: string, nilai: number | null) => (
    <label className="font-semibold">
      {label}
      <input type="number" inputMode="numeric" min={0} max={99} name={name} defaultValue={nilai ?? ""} className={input} />
    </label>
  );

  return (
    <>
      <Link href={`/admin/pertandingan?k=${k.id}`} className="font-semibold text-merah">← Semua pertandingan</Link>
      <h1 className="mt-2 font-judul text-4xl font-extrabold uppercase">{l.tim_a ?? "?"} vs {l.tim_b ?? "?"}</h1>
      {q.pesan && <p role="status" className="mt-3 rounded border border-emas bg-white p-3 font-semibold">{q.pesan.slice(0, 200)}</p>}

      {!l.id_a || !l.id_b ? (
        <p className={kotak}>Pilih kedua tim di bagian jadwal sebelum mengisi skor.</p>
      ) : (
        <form key={JSON.stringify(l)} action={isiHasil} className={kotak}>
          <input type="hidden" name="comp" value={k.id} />
          <input type="hidden" name="laga" value={l.id} />
          <h2 className="font-bold">Skor dan pencetak gol</h2>
          <label className="mt-3 block font-semibold">
            Status
            <select name="kondisi" defaultValue={l.status === "terjadwal" ? "selesai" : l.status} className={input}>
              <option value="terjadwal">Terjadwal (kosongkan skor)</option>
              <option value="berlangsung">Berlangsung</option>
              <option value="selesai">Selesai</option>
            </select>
          </label>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {sisi.map((s) => (
              <div key={s.kode}>
                {angka(`Skor ${s.nama}`, s.kode, s.skor)}
                <p className="mt-4 font-semibold">Jumlah gol per pemain</p>
                {(s.tim?.pemain ?? []).map((p) => (
                  <label key={p.nomor} className="mt-1 flex items-center justify-between gap-3">
                    <span>{p.nomor}. {p.nama}</span>
                    <input
                      type="number" inputMode="numeric" min={0} max={99} name={`g_${s.kode}_${p.nomor}`}
                      defaultValue={l.gol.find((g) => g.sisi === s.kode && g.nomor === p.nomor && g.nama === p.nama)?.jumlah ?? ""}
                      className="w-20 rounded border border-gray-300 px-2 py-2"
                    />
                  </label>
                ))}
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm">Kartu: isi jumlah kartu tiap tim (kosong = 0). Di fase grup dipakai sebagai penentu peringkat: kuning 1, merah 3.</p>
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            {sisi.map((s) => (
              <div key={s.kode} className="grid grid-cols-2 items-end gap-3">
                {angka(`Kartu kuning ${s.nama}`, `kk_${s.kode}`, s.kuning ?? 0)}
                {angka(`Kartu merah ${s.nama}`, `km_${s.kode}`, s.merah ?? 0)}
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm">Adu penalti: isi hanya kalau skor seri pada babak gugur.</p>
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            {sisi.map((s) => <div key={s.kode}>{angka(`Penalti ${s.nama}`, `p${s.kode}`, s.pen)}</div>)}
          </div>
          <button type="submit" className="mt-4 w-full rounded bg-merah px-6 py-3 font-bold text-white">Simpan hasil</button>
        </form>
      )}

      {p && l.skor_a !== null && l.skor_b !== null && (
        <section className={kotak}>
          <h2 className="mb-3 font-bold">Poster</h2>
          <Poster
            jenis="fulltime"
            kompetisi={(k as unknown as { name: string }).name}
            instagram={site.instagramPoster}
            namaFile={`Full Time ${l.tim_a} vs ${l.tim_b}`.replace(/[^\p{L}\p{N} ._-]/gu, "")}
            latar={p.latar}
            terang={p.terang}
            sponsor={p.sponsor}
            support={p.support}
            media={p.media}
            data={{
              babak: l.grup ? `Grup ${l.grup}` : l.babak,
              timA: l.tim_a ?? "?", timB: l.tim_b ?? "?",
              logoA: p.logoTim(l.id_a), logoB: p.logoTim(l.id_b),
              skorA: l.skor_a, skorB: l.skor_b, penA: l.pen_a, penB: l.pen_b,
              golA: pencetak("a"), golB: pencetak("b"),
            }}
          />
        </section>
      )}

      {bolehJadwal && (
        <>
          <section className={kotak}>
            <h2 className="font-bold">Jadwal</h2>
            <FormJadwal comp={k.id} tim={data.tim} laga={l} />
          </section>
          {!l.grup && (
            <form action={hapusLaga} className={kotak}>
              <input type="hidden" name="comp" value={k.id} />
              <input type="hidden" name="laga" value={l.id} />
              <label className="flex items-center gap-3">
                <input type="checkbox" name="yakin" required className="h-5 w-5" />
                Saya yakin ingin menghapus pertandingan ini beserta hasilnya
              </label>
              <button type="submit" className="mt-3 rounded border-2 border-merah px-6 py-3 font-bold text-merah">Hapus pertandingan</button>
            </form>
          )}
        </>
      )}
    </>
  );
}
