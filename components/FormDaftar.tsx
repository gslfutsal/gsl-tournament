"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";
import { jumlahDp, rupiah, tanggalPanjang, type Kategori } from "@/lib/format";
import { kecilkan } from "@/lib/gambar";
import LembarPemain, { type DataLembar } from "@/components/LembarPemain";
import TombolCetak from "@/components/TombolCetak";
import Captcha from "@/components/Captcha";
import InputFoto from "@/components/InputFoto";

type Rekening = { id: string; bank_name: string; account_number: string; account_holder: string };
type Props = { namaKompetisi: string; kompetisiId: string; biaya: number; umum: boolean; kategori: Kategori[]; rekening: Rekening[]; maksPemain: number; maksOfficial: number;
  // "penuh" = daftar lengkap; "dp" = amankan slot; "lengkap" = isi pemain setelah DP diterima
  mode?: "penuh" | "dp" | "lengkap"; batas?: string | null;
  lama?: { token: string; sekolah: string; tim: string; manajer: string; kategori?: string | null; logo?: string } };

const input = "w-full rounded border border-gray-300 bg-white px-3 py-3 font-normal";
const kotak = "min-w-0 rounded-lg border border-gray-200 bg-white p-5";
const urut = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

export default function FormDaftar({ namaKompetisi, kompetisiId, biaya, umum, kategori, rekening, maksPemain, maksOfficial, mode = "penuh", batas, lama }: Props) {
  const [pemain, setPemain] = useState(urut(10));
  const [official, setOfficial] = useState<number[]>([]);
  const [proses, setProses] = useState("");
  const [galat, setGalat] = useState("");
  const [token, setToken] = useState("");
  const [ulang, setUlang] = useState(0);
  const [lembar, setLembar] = useState<DataLembar | null>(null);
  const [nomorDp, setNomorDp] = useState("");
  const isiTim = mode !== "lengkap";
  const isiPemain = mode !== "dp";
  const bayar = mode === "dp" ? jumlahDp(biaya) : mode === "lengkap" ? biaya - jumlahDp(biaya) : biaya;
  const berkasBayar = mode === "lengkap" ? "lunas" : "bukti";
  const teksBatas = batas ? `paling lambat ${tanggalPanjang(batas)}` : "sesuai batas yang akan diumumkan panitia";

  // Formulir bertahap. Semua isian tetap ada di halaman, hanya disembunyikan.
  const tahap = [...(isiTim ? ["tim"] : []), ...(isiPemain ? ["pemain"] : []), "bayar"];
  const namaTahap: Record<string, string> = { tim: "Tim", pemain: "Pemain", bayar: bayar > 0 ? "Bayar & kirim" : "Kirim" };
  const [ke, setKe] = useState(0);
  const [terbuka, setTerbuka] = useState<number[]>([1]);
  const [ringkas, setRingkas] = useState<Record<number, { nama: string; lengkap: boolean }>>({});
  const formulir = useRef<HTMLFormElement>(null);
  const aktif = tahap[ke];

  function pindah(n: number) {
    setGalat("");
    setToken("");
    setKe(n);
    formulir.current?.scrollIntoView({ block: "start" });
  }

  // Tandai pemain yang isiannya sudah lengkap
  function periksaPemain() {
    const hasil: Record<number, { nama: string; lengkap: boolean }> = {};
    formulir.current?.querySelectorAll<HTMLElement>("[data-pemain]").forEach((kartu) => {
      const isian = Array.from(kartu.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input,select"));
      const i = Number(kartu.dataset.pemain);
      hasil[i] = {
        nama: isian.find((x) => x.name === `p${i}-name`)?.value.trim() ?? "",
        lengkap: isian.every((x) => x.validity.valid),
      };
    });
    setRingkas(hasil);
  }

  // true bila tahap ini sudah benar; kalau belum, tunjukkan isian yang kurang
  function tahapBenar(n: number) {
    const bagian = formulir.current?.querySelector<HTMLElement>(`[data-tahap="${tahap[n]}"]`);
    const salah = Array.from(bagian?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input,select") ?? []).find((x) => !x.checkValidity());
    let pesanSalah = "";
    if (!salah && tahap[n] === "pemain") {
      const f = new FormData(formulir.current!);
      if (pemain.filter((i) => f.get(`p${i}-position`) === "Kiper").length !== 2) pesanSalah = "Harus ada tepat 2 kiper.";
      else if (new Set(pemain.map((i) => Number(f.get(`p${i}-number`)))).size !== pemain.length) pesanSalah = "Nomor punggung tidak boleh sama.";
    }
    if (!salah && !pesanSalah) return true;
    setKe(n);
    const kartu = salah?.closest<HTMLElement>("[data-pemain]");
    if (kartu) setTerbuka((t) => [...new Set([...t, Number(kartu.dataset.pemain)])]);
    setGalat(pesanSalah || "Masih ada isian yang belum lengkap.");
    setTimeout(() => salah?.reportValidity(), 100); // tunggu bagiannya tampil
    return false;
  }

  const lanjut = () => { if (tahapBenar(ke)) pindah(ke + 1); };

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ke < tahap.length - 1) return lanjut();
    for (let n = 0; n < tahap.length; n++) if (!tahapBenar(n)) return;
    const f = new FormData(formulir.current!);
    const t = (n: string) => String(f.get(n) ?? "").trim();
    setGalat("");

    const players = (isiPemain ? pemain : []).map((i) => ({
      name: t(`p${i}-name`),
      birth_place: t(`p${i}-birth_place`),
      birth_date: t(`p${i}-birth_date`),
      position: t(`p${i}-position`),
      number: String(Number(t(`p${i}-number`))),
    }));
    if (isiPemain && players.filter((p) => p.position === "Kiper").length !== 2) return setGalat("Harus ada tepat 2 kiper.");
    if (new Set(players.map((p) => p.number)).size !== players.length) return setGalat("Nomor punggung tidak boleh sama.");
    if (!token) return setGalat("Selesaikan verifikasi CAPTCHA dulu.");

    try {
      setProses("Menyiapkan foto...");
      const sumber: [string, string][] = isiTim ? [["logo", "logo"]] : [];
      if (bayar > 0) sumber.push([berkasBayar, "bukti"]);
      if (isiPemain) pemain.forEach((i, n) => sumber.push([`foto-${n + 1}`, `p${i}-foto`], [`kartu-${n + 1}`, `p${i}-kartu`]));
      const berkas: [string, Blob][] = [];
      for (const [nama, kolom] of sumber) berkas.push([nama, await kecilkan(f.get(kolom) as File)]);

      const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
        auth: { persistSession: false },
      });
      // CAPTCHA diperiksa di server; token hanya sekali pakai.
      const mulai = await fetch(mode === "lengkap" ? "/api/lengkapi" : "/api/daftar", {
        method: "POST",
        body: JSON.stringify(mode === "lengkap" ? { link: lama!.token, token } : { comp: kompetisiId, token }),
      });
      const jawab = (await mulai.json().catch(() => null)) as { id?: string; galat?: string } | null;
      setToken("");
      setUlang((n) => n + 1);
      if (!mulai.ok || !jawab?.id) throw new Error(jawab?.galat ?? "Gagal memulai pendaftaran. Coba lagi.");
      const id = jawab.id;

      for (let n = 0; n < berkas.length; n++) {
        setProses(`Mengunggah berkas ${n + 1} dari ${berkas.length}...`);
        const [nama, isi] = berkas[n];
        const u = await db.storage.from("pendaftaran").upload(`${id}/${nama}.jpg`, isi, { contentType: "image/jpeg" });
        if (u.error) throw new Error("Gagal mengunggah berkas. Periksa koneksi lalu coba lagi.");
      }

      setProses("Mengirim data...");
      const data = {
        school: t("school"),
        team: t("team"),
        category: t("category"),
        manager_name: t("manager_name"),
        manager_wa: t("manager_wa"),
        manager_email: t("manager_email"),
        setuju: f.get("setuju") === "on" ? "true" : "",
        players,
        officials: official.map((i) => ({ name: t(`o${i}-name`), role: t(`o${i}-role`), wa: t(`o${i}-wa`) })),
      };
      const hasil =
        mode === "lengkap"
          ? await db.rpc("kirim_lengkap", { token: lama!.token, data })
          : await db.rpc(mode === "dp" ? "kirim_booking" : "kirim_pendaftaran", { reg: id, data });
      if (hasil.error) throw new Error(hasil.error.message);
      const gambar = new Map(berkas.map(([nama, isi]) => [nama, URL.createObjectURL(isi)]));
      if (mode === "dp") {
        setNomorDp(hasil.data as string);
        window.scrollTo(0, 0);
        return;
      }
      setLembar({
        nomor: hasil.data as string,
        kompetisi: namaKompetisi,
        kategori: lama ? lama.kategori ?? undefined : kategori.find((k) => k.id === t("category"))?.name,
        sekolah: lama?.sekolah ?? t("school"),
        tim: lama?.tim ?? t("team"),
        manajer: lama?.manajer ?? t("manager_name"),
        logo: lama?.logo || gambar.get("logo"),
        pemain: players.map((p, n) => ({
          nama: p.name, nomor: p.number, posisi: p.position, tempat: p.birth_place, lahir: p.birth_date,
          foto: gambar.get(`foto-${n + 1}`),
        })),
        official: official.map((i) => ({ nama: t(`o${i}-name`), jabatan: t(`o${i}-role`) })),
      });
      window.scrollTo(0, 0);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal mengirim. Coba lagi.");
    } finally {
      setProses("");
    }
  }

  if (nomorDp) {
    return (
      <div role="status" className={`${kotak} mt-8 text-center`}>
        <p className="font-bold">Bukti DP terkirim. Slot diamankan setelah DP diverifikasi panitia.</p>
        <p className="mt-4">Nomor registrasi Anda:</p>
        <p className="font-judul text-5xl font-extrabold text-merah">{nomorDp}</p>
        <p className="mt-4">Setelah DP diterima, panitia mengirim link ke WhatsApp manajer untuk mengisi data pemain dan mengunggah bukti pelunasan, {teksBatas}.</p>
        <Link href="/status" target="_blank" className="mt-4 inline-block rounded border-2 border-tinta px-6 py-3 font-bold">Cek status</Link>
      </div>
    );
  }

  if (lembar) {
    return (
      <>
        <div role="status" className={`${kotak} tanpa-cetak mt-8 text-center`}>
          <p className="font-bold">Pendaftaran terkirim dan menunggu verifikasi.</p>
          <p className="mt-4">Nomor registrasi Anda:</p>
          <p className="font-judul text-5xl font-extrabold text-merah">{lembar.nomor}</p>
          <p className="mt-4">Simpan nomor ini. Status bisa dicek dengan nomor ini dan nomor WhatsApp manajer.</p>
          <p className="mt-4 font-bold">Cetak atau simpan PDF daftar pemain SEKARANG, lalu serahkan saat Technical Meeting. Lembar ini hilang kalau halaman ditutup.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <TombolCetak />
            <Link href="/status" target="_blank" className="rounded border-2 border-tinta px-6 py-3 font-bold">Cek status</Link>
          </div>
        </div>
        <div className={`${kotak} mt-6`}>
          <LembarPemain d={lembar} />
        </div>
      </>
    );
  }

  const teks = (label: string, name: string, type = "text", extra: Record<string, unknown> = {}) => (
    <label className="font-semibold">
      {label}
      <input name={name} type={type} required className={input} {...extra} />
    </label>
  );
  const kecil = "min-h-11 rounded border border-gray-300 px-4 font-semibold";

  return (
    <form ref={formulir} onSubmit={kirim} onChange={periksaPemain} noValidate className="mt-8 scroll-mt-24 space-y-6">
      <ol aria-label="Tahapan pendaftaran" className="grid grid-flow-col auto-cols-fr gap-2">
        {tahap.map((t, n) => (
          <li key={t} aria-current={n === ke ? "step" : undefined} className={`border-t-4 pt-2 text-sm font-bold ${n <= ke ? "border-merah text-merah" : "border-gray-300 text-gray-500"}`}>
            {n < ke ? "✓" : n + 1}. {namaTahap[t]}
          </li>
        ))}
      </ol>
      {isiTim && <div data-tahap="tim" hidden={aktif !== "tim"} className="space-y-6">
      <fieldset className={`${kotak} grid gap-4 sm:grid-cols-2`}>
        <legend className="px-1 font-bold">Data tim</legend>
        {teks(umum ? "Asal tim atau instansi" : "Nama sekolah", "school", "text", { maxLength: 120 })}
        {teks("Nama tim", "team", "text", { maxLength: 80 })}
        {kategori.length > 0 && (
          <label className="font-semibold">
            Kategori
            <select name="category" required defaultValue="" className={input}>
              <option value="" disabled>Pilih kategori</option>
              {kategori.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
            </select>
          </label>
        )}
        <InputFoto label={umum ? "Logo tim" : "Logo sekolah atau tim"} name="logo" tombol="Tambah logo" />
      </fieldset>

      <fieldset className={`${kotak} grid gap-4 sm:grid-cols-3`}>
        <legend className="px-1 font-bold">Manajer tim</legend>
        {teks("Nama", "manager_name", "text", { maxLength: 100 })}
        {teks("Nomor WhatsApp", "manager_wa", "tel", { maxLength: 20 })}
        {teks("Email", "manager_email", "email", { maxLength: 254 })}
      </fieldset>
      </div>}

      {isiPemain && <div data-tahap="pemain" hidden={aktif !== "pemain"} className="space-y-4">

      <p className="font-semibold">Pemain: {pemain.length} dari maksimal {maksPemain} (minimal 10, termasuk tepat 2 kiper)</p>
      {pemain.map((i, n) => {
        const buka = terbuka.includes(i);
        const r = ringkas[i];
        return (
          <div key={i} data-pemain={i} className="min-w-0 rounded-lg border border-gray-200 bg-white">
            <button type="button" aria-expanded={buka} onClick={() => { setTerbuka(buka ? terbuka.filter((x) => x !== i) : [...terbuka, i]); periksaPemain(); }} className="flex min-h-14 w-full items-center justify-between gap-3 px-5 text-left">
              <span className="min-w-0 truncate font-bold">Pemain {n + 1}{r?.nama ? ` · ${r.nama}` : ""}</span>
              <span className={`shrink-0 text-sm font-semibold ${r?.lengkap ? "text-green-700" : "text-gray-500"}`}>{r?.lengkap ? "✓ Lengkap" : "Belum lengkap"} {buka ? "▲" : "▼"}</span>
            </button>
            <fieldset hidden={!buka} aria-label={`Pemain ${n + 1}`} className="border-t border-gray-200 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
          {teks("Nama lengkap", `p${i}-name`, "text", { maxLength: 100 })}
          {teks("Tempat lahir", `p${i}-birth_place`, "text", { maxLength: 80 })}
          {teks("Tanggal lahir", `p${i}-birth_date`, "date", { min: "1990-01-01" })}
          {teks("Nomor punggung", `p${i}-number`, "number", { min: 1, max: 99 })}
          <label className="font-semibold">
            Posisi
            <select name={`p${i}-position`} defaultValue="Pemain" className={input}>
              <option>Pemain</option>
              <option>Kiper</option>
            </select>
          </label>
          <InputFoto label="Foto pemain" name={`p${i}-foto`} tombol="Tambah foto pemain" />
          <InputFoto label={umum ? "KTP" : "Kartu pelajar"} name={`p${i}-kartu`} tombol={umum ? "Upload foto KTP" : "Tambah foto kartu pelajar"} />
          {pemain.length > 10 && (
            <button type="button" onClick={() => setPemain(pemain.filter((x) => x !== i))} className={`${kecil} text-merah`}>
              Hapus pemain ini
            </button>
          )}
              </div>
            </fieldset>
          </div>
        );
      })}
      {pemain.length < maksPemain && (
        <button type="button" onClick={() => { const baru = Math.max(...pemain) + 1; setPemain([...pemain, baru]); setTerbuka([...terbuka, baru]); }} className={kecil}>+ Tambah pemain</button>
      )}

      {maksOfficial > 0 && <p className="font-semibold">Official: maksimal {maksOfficial} orang</p>}
      {official.map((i) => (
        <fieldset key={i} className={`${kotak} grid gap-4 sm:grid-cols-3`}>
          <legend className="px-1 font-bold">Official</legend>
          {teks("Nama", `o${i}-name`, "text", { maxLength: 100 })}
          {teks("Jabatan", `o${i}-role`, "text", { maxLength: 60 })}
          {teks("Nomor WhatsApp", `o${i}-wa`, "tel", { maxLength: 20 })}
          <button type="button" onClick={() => setOfficial(official.filter((x) => x !== i))} className={`${kecil} text-merah`}>Hapus official ini</button>
        </fieldset>
      ))}
      {official.length < maksOfficial && (
        <button type="button" onClick={() => setOfficial([...official, Math.max(0, ...official) + 1])} className={kecil}>+ Tambah official</button>
      )}

      </div>}

      <div data-tahap="bayar" hidden={aktif !== "bayar"} className="space-y-6">
      <fieldset className={kotak}>
        <legend className="px-1 font-bold">Pembayaran</legend>
        {mode === "dp" && <p className="mb-2">Biaya pendaftaran {rupiah(biaya)}. Bayar DP sekarang, sisanya {rupiah(biaya - bayar)} dilunasi {teksBatas}.</p>}
        {biaya === 0 ? (
          <p>Pendaftaran gratis.</p>
        ) : (
          <>
            <p>Transfer <strong>{rupiah(bayar)}</strong> ke salah satu rekening:</p>
            <ul className="my-3 space-y-2">
              {rekening.map((r) => (
                <li key={r.id}>{r.bank_name} <strong>{r.account_number}</strong> a.n. {r.account_holder}</li>
              ))}
            </ul>
            <InputFoto label={`Bukti transfer ${mode === "dp" ? "DP" : mode === "lengkap" ? "pelunasan" : ""} (foto atau tangkapan layar)`} name="bukti" tombol="Tambah bukti transfer" />
          </>
        )}
      </fieldset>

      {mode === "dp" && (
        <label className="flex gap-3 rounded-lg border-2 border-merah bg-white p-4 font-semibold">
          <input type="checkbox" required className="mt-1 h-5 w-5 shrink-0" />
          <span>Saya mengerti DP <strong className="text-merah">hangus</strong> jika tim batal, atau tidak melunasi dan mengisi data pemain {teksBatas}.</span>
        </label>
      )}
      <label className="flex gap-3">
        <input type="checkbox" name="setuju" required className="mt-1 h-5 w-5 shrink-0" />
        <span>Saya menyatakan data ini benar, orang tua atau wali setiap peserta di bawah umur sudah menyetujui pendaftaran, dan data boleh dipakai panitia untuk keperluan turnamen ini sesuai <Link href="/privasi" target="_blank" className="font-semibold text-merah underline">Kebijakan Privasi</Link>.</span>
      </label>
      {aktif === "bayar" && <Captcha key={ulang} onToken={setToken} />}
      </div>
      {galat && <p role="alert" className="rounded border border-merah bg-white p-3 font-semibold text-merah">{galat}</p>}
      {proses && <p role="status" className="font-semibold">{proses}</p>}
      <div className="flex gap-3">
        {ke > 0 && (
          <button type="button" onClick={() => pindah(ke - 1)} disabled={Boolean(proses)} className="rounded border-2 border-tinta px-6 py-3.5 font-bold disabled:opacity-60">Kembali</button>
        )}
        {ke < tahap.length - 1 ? (
          <button key="lanjut" type="button" onClick={lanjut} className="flex-1 rounded bg-merah px-6 py-4 font-bold text-white">Lanjut</button>
        ) : (
          <button key="kirim" type="submit" disabled={Boolean(proses)} className="flex-1 rounded bg-merah px-6 py-4 font-bold text-white disabled:opacity-60">
            {mode === "dp" ? "Kirim bukti DP" : mode === "lengkap" ? "Kirim data pemain" : "Kirim pendaftaran"}
          </button>
        )}
      </div>
    </form>
  );
}
