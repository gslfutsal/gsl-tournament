"use client";

import { Anton, Barlow } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { areaSponsor, fullTime, matchDay, muatPerGambar, type Huruf, type Logo, type Sponsor } from "@/lib/poster";

const anton = Anton({ weight: "400", subsets: ["latin"] });
const barlow = Barlow({ weight: ["600", "700", "800"], style: ["normal", "italic"], subsets: ["latin"] });

type Tim = { timA: string; timB: string; logoA: string | null; logoB: string | null };
type Props = {
  sponsor: string[];
  support: string[];
  namaFile: string;
  instagram: string;
  kompetisi: string;
  latar: string | null;
  terang: boolean;
} & (
  | { jenis: "fulltime"; data: Tim & { babak: string; skorA: number; skorB: number; penA: number | null; penB: number | null; golA: { nama: string; jumlah: number }[]; golB: { nama: string; jumlah: number }[] } }
  | { jenis: "matchday"; data: { tanggal: string; venue: string; laga: (Tim & { jam: string; babak: string })[] } }
);

async function ambil(alamat: string | null): Promise<Logo | null> {
  if (!alamat) return null;
  try {
    const r = await fetch(alamat, { cache: "reload" });
    return r.ok ? await createImageBitmap(await r.blob()) : null;
  } catch {
    return null;
  }
}

export default function Poster(props: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("");
  const [gambar, setGambar] = useState<string[]>([]);

  // Data berubah (misalnya skor dikoreksi): poster lama dibuang
  const kunci = JSON.stringify([props.kompetisi, props.data]);
  useEffect(() => setGambar([]), [kunci]);

  async function buat() {
    setStatus("Membuat poster...");
    try {
      const h: Huruf = { judul: anton.style.fontFamily, isi: barlow.style.fontFamily };
      await Promise.all([
        document.fonts.load(`100px ${h.judul}`),
        ...["600", "700", "800", "italic 800"].map((w) => document.fonts.load(`${w} 30px ${h.isi}`)),
      ]);
      const daftar = async (x: string[]) => (await Promise.all(x.map(ambil))).filter((g): g is Logo => g !== null);
      const s: Sponsor = { sponsor: await daftar(props.sponsor), support: await daftar(props.support) };
      const kanvas = () => {
        const k = document.createElement("canvas");
        k.width = 1080;
        k.height = 1350;
        return k;
      };
      const gaya = { latar: await ambil(props.latar), terang: props.terang };
      if (props.latar && !gaya.latar) throw new Error("latar");
      const hasil: string[] = [];
      if (props.jenis === "fulltime") {
        const d = props.data;
        const [logoA, logoB] = await Promise.all([ambil(d.logoA), ambil(d.logoB)]);
        const k = kanvas();
        fullTime(k.getContext("2d")!, { ...d, ...gaya, logoA, logoB, kompetisi: props.kompetisi, instagram: props.instagram }, s, h);
        hasil.push(k.toDataURL("image/png"));
      } else {
        const d = props.data;
        const laga = await Promise.all(d.laga.map(async (l) => ({ ...l, logoA: await ambil(l.logoA), logoB: await ambil(l.logoB) })));
        const per = muatPerGambar(areaSponsor(kanvas().getContext("2d")!, s, h));
        for (let i = 0; i < Math.ceil(laga.length / per); i++) {
          const k = kanvas();
          matchDay(k.getContext("2d")!, { ...d, ...gaya, laga, kompetisi: props.kompetisi, instagram: props.instagram }, s, h, i);
          hasil.push(k.toDataURL("image/png"));
        }
      }
      setGambar(hasil);
      setStatus("");
      setTimeout(() => wadah.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch {
      setStatus("Poster gagal dibuat. Muat ulang halaman lalu coba lagi, sebaiknya dengan Chrome terbaru.");
    }
  }

  return (
    <div ref={wadah}>
      <button type="button" onClick={buat} className="rounded bg-merah px-6 py-3 font-bold text-white">
        {props.jenis === "fulltime" ? "Buat poster Full Time" : "Buat poster Match Day"}
      </button>
      {status && <p role="status" className="mt-2">{status}</p>}
      {gambar.map((src, i) => {
        const nama = `${props.namaFile}${gambar.length > 1 ? ` ${i + 1}` : ""}.png`;
        return (
          <div key={i} className="mt-4 max-w-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={nama} className="w-full rounded border border-gray-300" />
            <a href={src} download={nama} className="mt-2 inline-block rounded border-2 border-tinta px-5 py-2.5 font-bold">Unduh gambar</a>
          </div>
        );
      })}
    </div>
  );
}
