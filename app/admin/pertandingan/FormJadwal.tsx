import { babak, keInput, type Laga, type TimLaga } from "@/lib/laga";
import { simpanLaga } from "./actions";

const input = "mt-1 w-full rounded border border-gray-300 bg-white px-3 py-3 font-normal";

export default function FormJadwal({ comp, tim, laga }: { comp: string; tim: TimLaga[]; laga?: Laga }) {
  const pilihTim = (label: string, name: string, nilai: string | null | undefined) => (
    <label className="font-semibold">
      {label}
      <select name={name} defaultValue={nilai ?? ""} className={input}>
        <option value="">Belum ditentukan</option>
        {tim.filter((t) => t.status === "disetujui" || t.id === nilai).map((t) => (
          <option key={t.id} value={t.id}>{t.nama} ({t.sekolah})</option>
        ))}
      </select>
    </label>
  );
  return (
    <form key={JSON.stringify(laga ?? null)} action={simpanLaga} className="mt-3 grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="comp" value={comp} />
      <input type="hidden" name="laga" value={laga?.id ?? ""} />
      <label className="font-semibold">
        Babak
        <select name="babak" defaultValue={laga?.babak ?? babak[0]} className={input}>
          {(laga?.slot || laga?.grup ? [laga.babak] : babak).map((b) => <option key={b}>{b}</option>)}
        </select>
      </label>
      <label className="font-semibold">
        Tanggal dan jam (WIB)
        <input type="datetime-local" name="waktu" required={!laga?.slot} defaultValue={laga ? keInput(laga.waktu) : ""} className={input} />
      </label>
      {laga?.grup ? (
        <>
          <input type="hidden" name="tim_a" value={laga.id_a ?? ""} />
          <input type="hidden" name="tim_b" value={laga.id_b ?? ""} />
          <p className="text-sm sm:col-span-2">Tim pada pertandingan Grup {laga.grup} sudah ditetapkan.</p>
        </>
      ) : (
        <>
          {pilihTim("Tim pertama", "tim_a", laga?.id_a)}
          {pilihTim("Tim kedua", "tim_b", laga?.id_b)}
        </>
      )}
      <button type="submit" className="rounded bg-merah px-6 py-3 font-bold text-white sm:col-span-2">
        {laga ? "Simpan jadwal" : "Tambah pertandingan"}
      </button>
    </form>
  );
}
