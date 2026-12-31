"use client";

import { Anton, Barlow } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { areaSponsor, fullTime, matchDay, muatPerGambar, type Huruf, type Logo, type Sponsor } from "@/lib/poster";
import { bagan, jumlahHalamanBagan, klasemen, peserta, posterSponsor } from "@/lib/poster-lain";

const anton = Anton({ weight: "400", subsets: ["latin"] });
const barlow = Barlow({ weight: ["600", "700", "800"], style: ["normal", "italic"], subsets: ["latin"] });

type Tim = { timA: string; timB: string; logoA: string | null; logoB: string | null };
type Skor = { skorA: number; skorB: number; penA: number | null; penB: number | null };
type Props = {
  sponsor: string[];
  support: string[];
  media: string[];
  namaFile: string;
  instagram: string;
  kompetisi: string;
  latar: string | null;
  terang: boolean;
} & (
  | { jenis: "fulltime"; data: Tim & Skor & { babak: string; golA: { nama: string; jumlah: number }[]; golB: { nama: string; jumlah: number }[] } }
  | { jenis: "matchday"; data: { tanggal: string; venue: string; laga: (Tim & { jam: string; babak: string })[] } }
  | {
      jenis: "klasemen";
      data: { grup: { nama: string; lolos: number; baris: { tim: string; logo: string | null; main: number; menang: number; seri: number; kalah: number; gm: number; gk: number; sg: number; kartu: number; poin: number; peringkat: number }[] }[] };
    }
  | {
      jenis: "bagan";
      data: { laga: { babak: string; slot: number; status: string; timA: string | null; timB: string | null; logoA: string | null; logoB: string | null; skorA: number | null; skorB: number | null; penA: number | null; penB: number | null }[] };
    }
  | { jenis: "sponsor"; data: null }
  | { jenis: "peserta"; data: { tim: { nama: string; sekolah: string; logo: string | null }[] } }
);

const namaTombol = { fulltime: "Full Time", matchday: "Match Day", klasemen: "Klasemen", bagan: "Bagan", sponsor: "Sponsor", peserta: "Team List" };

async function ambil(alamat: string | null): Promise<Logo | null> {
  if (!alamat) return null;
  try {
    const r = await fetch(alamat, { cache: "reload" });
    return r.ok ? await createImageBitmap(await r.blob()) : null;
  } catch {
    return null;
  }
}
const daftarLogo = async (x: string[]) => (await Promise.all(x.map(ambil))).filter((g): g is Logo => g !== null);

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
      const [sponsor, support, media] = await Promise.all([daftarLogo(props.sponsor), daftarLogo(props.support), daftarLogo(props.media)]);
      // Di baris bawah, media partner ikut kelompok support
      const bawah: Sponsor = { sponsor, support: [...support, ...media] };
      const gaya = { latar: await ambil(props.latar), terang: props.terang };
      if (props.latar && !gaya.latar) throw new Error("latar");
      const kepala = { ...gaya, kompetisi: props.kompetisi, instagram: props.instagram };
      const hasil: string[] = [];
      const gambarkan = (isi: (c: CanvasRenderingContext2D) => void) => {
        const k = document.createElement("canvas");
        k.width = 1080;
        k.height = 1350;
        isi(k.getContext("2d")!);
        hasil.push(k.toDataURL("image/png"));
      };

      if (props.jenis === "fulltime") {
        const d = props.data;
        const [logoA, logoB] = await Promise.all([ambil(d.logoA), ambil(d.logoB)]);
        gambarkan((c) => fullTime(c, { ...d, ...kepala, logoA, logoB }, bawah, h));
      } else if (props.jenis === "matchday") {
        const d = props.data;
        const laga = await Promise.all(d.laga.map(async (l) => ({ ...l, logoA: await ambil(l.logoA), logoB: await ambil(l.logoB) })));
        const per = muatPerGambar(areaSponsor(document.createElement("canvas").getContext("2d")!, bawah, h));
        for (let i = 0; i < Math.ceil(laga.length / per); i++) gambarkan((c) => void matchDay(c, { ...d, ...kepala, laga }, bawah, h, i));
      } else if (props.jenis === "klasemen") {
        const grup = await Promise.all(
          props.data.grup.map(async (g) => ({ ...g, baris: await Promise.all(g.baris.map(async (b) => ({ ...b, logo: await ambil(b.logo) }))) })),
        );
        gambarkan((c) => klasemen(c, { ...kepala, grup }, bawah, h));
      } else if (props.jenis === "bagan") {
        const laga = await Promise.all(props.data.laga.map(async (l) => ({ ...l, logoA: await ambil(l.logoA), logoB: await ambil(l.logoB) })));
        for (let i = 0; i < jumlahHalamanBagan(laga); i++) gambarkan((c) => bagan(c, { ...kepala, laga }, bawah, h, i));
      } else if (props.jenis === "peserta") {
        const tim = await Promise.all(props.data.tim.map(async (t) => ({ ...t, logo: await ambil(t.logo) })));
        gambarkan((c) => peserta(c, { ...kepala, tim }, bawah, h));
      } else {
        gambarkan((c) => posterSponsor(c, kepala, { sponsor, support, media }, h));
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
        Buat poster {namaTombol[props.jenis]}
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
