/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import { areaIsi, susunLogo } from "@/lib/rapikan";

type Props = {
  url?: string; // logo yang sudah tersimpan; tanpa ini admin memilih file baru
  putih?: boolean; // simpan sebagai JPG berlatar putih (logo tim)
  kotak?: boolean; // bentuk pratinjau: persegi (tim) atau melebar (sponsor)
  tombolSimpan?: string;
  onSimpan?: (hasil: Blob) => Promise<void>;
};

const tombol = "min-h-11 rounded border border-gray-300 px-4 font-semibold";

export default function AturLogo({ url, putih = false, kotak = false, tombolSimpan, onSimpan }: Props) {
  const isian = useRef<HTMLInputElement | null>(null);
  const asli = useRef<File | null>(null);
  const hasilRef = useRef<Blob | null>(null);
  const [gambar, setGambar] = useState<ImageBitmap | null>(null);
  const [ukuran, setUkuran] = useState(100);
  const [rapikan, setRapikan] = useState(true);
  const [pratinjau, setPratinjau] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");

  useEffect(() => () => { if (pratinjau) URL.revokeObjectURL(pratinjau); }, [pratinjau]);

  useEffect(() => {
    if (!gambar) return;
    let batal = false;
    setSibuk(true);
    isian.current?.setCustomValidity("Tunggu sebentar, logo sedang diproses.");
    (async () => {
      const penuh = { x: 0, y: 0, w: gambar.width, h: gambar.height };
      const tetap = !rapikan && ukuran === 100 && asli.current && !putih; // tidak ada perubahan: kirim file asli
      const hasil = tetap ? asli.current! : await susunLogo(gambar, rapikan ? areaIsi(gambar) : penuh, ukuran / 100, putih);
      if (batal) return;
      hasilRef.current = hasil;
      setPratinjau(URL.createObjectURL(hasil));
      if (!onSimpan && isian.current) {
        const tipe = hasil.type || "image/png";
        const wadah = new DataTransfer();
        wadah.items.add(new File([hasil], `logo.${tipe.split("/")[1].replace("jpeg", "jpg")}`, { type: tipe }));
        isian.current.files = wadah.files;
      }
      isian.current?.setCustomValidity("");
      setSibuk(false);
    })().catch(() => {
      if (batal) return;
      isian.current?.setCustomValidity("");
      setGalat("Logo gagal diproses. Coba file lain.");
      setSibuk(false);
    });
    return () => { batal = true; };
  }, [gambar, ukuran, rapikan, putih, onSimpan]);

  async function muat(sumber: Blob) {
    setGalat("");
    try {
      const g = await createImageBitmap(sumber);
      setUkuran(100);
      setRapikan(true);
      setGambar(g);
    } catch {
      setGalat("File ini bukan gambar yang bisa dibaca. Gunakan PNG, JPG, atau WebP.");
    }
  }

  async function ambilTersimpan() {
    setSibuk(true);
    try {
      const r = await fetch(url!);
      if (!r.ok) throw new Error();
      await muat(await r.blob());
    } catch {
      setGalat("Logo tidak bisa dibuka. Muat ulang halaman lalu coba lagi.");
      setSibuk(false);
    }
  }

  async function simpan() {
    if (!onSimpan || !hasilRef.current) return;
    setSibuk(true);
    setGalat("");
    try {
      await onSimpan(hasilRef.current);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menyimpan.");
      setSibuk(false);
    }
  }

  return (
    <div className="min-w-0 font-normal">
      {url ? (
        <>
          <input ref={isian} type="file" name="file" className="hidden" />
          {!gambar && <button type="button" onClick={ambilTersimpan} disabled={sibuk} className={tombol}>Atur ukuran logo</button>}
        </>
      ) : (
        <input
          ref={isian}
          type="file"
          name="file"
          required
          accept="image/png,image/jpeg,image/webp"
          className="mt-2 block w-full"
          onChange={(e: { target: HTMLInputElement }) => {
            const f = e.target.files?.[0];
            if (!f) return;
            asli.current = f;
            muat(f);
          }}
        />
      )}

      {gambar && (
        <div className="mt-3 rounded-lg border border-gray-200 bg-gray-100 p-3">
          <div className={`mx-auto flex items-center justify-center rounded-xl bg-white p-3 ${kotak ? "h-40 w-40" : "h-28 w-52"}`}>
            {pratinjau && <img src={pratinjau} alt="Pratinjau logo" className="h-full w-full object-contain" />}
          </div>
          <label className="mt-3 block font-semibold">
            Ukuran logo: {ukuran}%
            <input type="range" min={60} max={200} step={5} value={ukuran} onChange={(e: { target: HTMLInputElement }) => setUkuran(Number(e.target.value))} className="block h-11 w-full accent-merah" />
          </label>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={rapikan} onChange={(e: { target: HTMLInputElement }) => setRapikan(e.target.checked)} className="h-5 w-5" />
            Buang ruang kosong di sekeliling logo
          </label>
          <p className="text-sm text-gray-600">Di atas 100%, bagian tepi logo bisa terpotong. Pastikan logonya masih utuh di pratinjau.</p>
          {tombolSimpan && (
            <button type={onSimpan ? "button" : "submit"} onClick={onSimpan ? simpan : undefined} disabled={sibuk} className="mt-3 w-full rounded bg-merah px-6 py-3 font-bold text-white disabled:opacity-60">
              {sibuk ? "Memproses..." : tombolSimpan}
            </button>
          )}
        </div>
      )}
      {galat && <p role="alert" className="mt-2 font-semibold text-merah">{galat}</p>}
    </div>
  );
}
