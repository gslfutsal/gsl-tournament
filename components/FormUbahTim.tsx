"use client";

import { useState, type FormEvent } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { kecilkan } from "@/lib/gambar";

export type PemainAwal = { id: string; name: string; birth_place: string; birth_date: string; position: string; number: number };
export type OfficialAwal = { name: string; role: string; wa: string };
type Tim = { school: string; team: string; manager_name: string; manager_wa: string };
type Props = { regId: string; tim: Tim; pemain: PemainAwal[]; official: OfficialAwal[] };

const input = "w-full rounded border border-gray-300 bg-white px-3 py-3 font-normal";
const kotak = "rounded-lg border border-gray-200 bg-white p-5";
const kecil = "min-h-11 rounded border border-gray-300 px-4 font-semibold";

export default function FormUbahTim({ regId, tim, pemain, official }: Props) {
  const [baris, setBaris] = useState<{ kunci: number; data?: PemainAwal }[]>(pemain.map((data, i) => ({ kunci: i, data })));
  const [staf, setStaf] = useState<{ kunci: number; data?: OfficialAwal }[]>(official.map((data, i) => ({ kunci: i, data })));
  const [proses, setProses] = useState("");
  const [galat, setGalat] = useState("");
  const kunciBaru = (a: { kunci: number }[]) => Math.max(0, ...a.map((x) => x.kunci)) + 1;

  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const t = (n: string) => String(f.get(n) ?? "").trim();
    setGalat("");
    const db = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);

    // Hanya file yang dipilih yang diunggah; file lama tetap dipakai.
    const unggah = async (kolom: string, awalan: string) => {
      const file = f.get(kolom) as File | null;
      if (!file || file.size === 0) return null;
      setProses(`Mengunggah ${file.name}...`);
      const path = `${regId}/${awalan}-${crypto.randomUUID()}.jpg`;
      const u = await db.storage.from("pendaftaran").upload(path, await kecilkan(file), { contentType: "image/jpeg" });
      if (u.error) throw new Error("Gagal mengunggah berkas. Coba lagi.");
      return path;
    };

    try {
      const players = [];
      for (const { kunci, data } of baris) {
        players.push({
          id: data?.id ?? null,
          name: t(`p${kunci}-name`),
          birth_place: t(`p${kunci}-birth_place`),
          birth_date: t(`p${kunci}-birth_date`),
          position: t(`p${kunci}-position`),
          number: String(Number(t(`p${kunci}-number`))),
          foto: await unggah(`p${kunci}-foto`, "foto"),
          kartu: await unggah(`p${kunci}-kartu`, "kartu"),
        });
      }
      const logo = await unggah("logo", "logo");
      setProses("Menyimpan...");
      const hasil = await db.rpc("ubah_tim", {
        reg: regId,
        data: {
          school: t("school"),
          team: t("team"),
          manager_name: t("manager_name"),
          manager_wa: t("manager_wa"),
          logo,
          players,
          officials: staf.map(({ kunci }) => ({ name: t(`o${kunci}-name`), role: t(`o${kunci}-role`), wa: t(`o${kunci}-wa`) })),
        },
      });
      if (hasil.error) throw new Error(hasil.error.message);
      window.location.assign(`/tim/${regId}?pesan=tersimpan`);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal menyimpan.");
      setProses("");
    }
  }

  const teks = (label: string, name: string, nilai: string | number | undefined, type = "text") => (
    <label className="font-semibold">
      {label}
      <input name={name} type={type} required defaultValue={nilai ?? ""} className={input} />
    </label>
  );
  const foto = (label: string, name: string, wajib: boolean) => (
    <label className="font-semibold">
      {label}
      <input name={name} type="file" accept="image/*" required={wajib} className="mt-2 block w-full font-normal" />
      {!wajib && <span className="text-sm font-normal text-gray-600">Kosongkan bila tidak diganti</span>}
    </label>
  );

  return (
    <form onSubmit={simpan} className="mt-4 space-y-4">
      <div className={`${kotak} grid gap-4 sm:grid-cols-2`}>
        {teks("Nama sekolah", "school", tim.school)}
        {teks("Nama tim", "team", tim.team)}
        {teks("Nama manajer", "manager_name", tim.manager_name)}
        {teks("WhatsApp manajer", "manager_wa", tim.manager_wa, "tel")}
        {foto("Ganti logo", "logo", false)}
      </div>

      {baris.map(({ kunci, data }, n) => (
        <fieldset key={kunci} className={`${kotak} grid gap-4 sm:grid-cols-2`}>
          <legend className="px-1 font-bold">Pemain {n + 1}</legend>
          {teks("Nama lengkap", `p${kunci}-name`, data?.name)}
          {teks("Tempat lahir", `p${kunci}-birth_place`, data?.birth_place)}
          {teks("Tanggal lahir", `p${kunci}-birth_date`, data?.birth_date, "date")}
          {teks("Nomor punggung", `p${kunci}-number`, data?.number, "number")}
          <label className="font-semibold">
            Posisi
            <select name={`p${kunci}-position`} defaultValue={data?.position ?? "Pemain"} className={input}>
              <option>Pemain</option>
              <option>Kiper</option>
            </select>
          </label>
          {foto("Foto pemain", `p${kunci}-foto`, !data)}
          {foto("Kartu pelajar", `p${kunci}-kartu`, !data)}
          {baris.length > 10 && (
            <button type="button" onClick={() => setBaris(baris.filter((x) => x.kunci !== kunci))} className={`${kecil} text-merah`}>
              Hapus pemain ini
            </button>
          )}
        </fieldset>
      ))}
      {baris.length < 15 && (
        <button type="button" onClick={() => setBaris([...baris, { kunci: kunciBaru(baris) }])} className={kecil}>+ Tambah pemain</button>
      )}

      {staf.map(({ kunci, data }) => (
        <fieldset key={kunci} className={`${kotak} grid gap-4 sm:grid-cols-3`}>
          <legend className="px-1 font-bold">Official</legend>
          {teks("Nama", `o${kunci}-name`, data?.name)}
          {teks("Jabatan", `o${kunci}-role`, data?.role)}
          {teks("WhatsApp", `o${kunci}-wa`, data?.wa, "tel")}
          <button type="button" onClick={() => setStaf(staf.filter((x) => x.kunci !== kunci))} className={`${kecil} text-merah`}>Hapus official ini</button>
        </fieldset>
      ))}
      {staf.length < 3 && (
        <button type="button" onClick={() => setStaf([...staf, { kunci: kunciBaru(staf) }])} className={kecil}>+ Tambah official</button>
      )}

      {galat && <p role="alert" className="rounded border border-merah bg-white p-3 font-semibold text-merah">{galat}</p>}
      {proses && <p role="status" className="font-semibold">{proses}</p>}
      <button type="submit" disabled={Boolean(proses)} className="w-full rounded bg-merah px-6 py-4 font-bold text-white disabled:opacity-60">
        Simpan perubahan (diverifikasi ulang)
      </button>
    </form>
  );
}
