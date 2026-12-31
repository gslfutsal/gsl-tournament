import { topSkor, type Laga } from "@/lib/laga";

export type Pemenang = { id: string | null; nama: string };
export type Juara = {
  slug: string; kompetisi: string; waktu: string | null;
  satu: Pemenang; dua: Pemenang; tiga: Pemenang | null;
  topSkor: { nama: string; tim: string; gol: number }[];
};

function pemenang(l: Laga): "a" | "b" | null {
  if (l.status !== "selesai" || l.skor_a === null || l.skor_b === null) return null;
  if (l.skor_a !== l.skor_b) return l.skor_a > l.skor_b ? "a" : "b";
  if (l.pen_a === null || l.pen_b === null || l.pen_a === l.pen_b) return null;
  return l.pen_a > l.pen_b ? "a" : "b";
}
const sisi = (l: Laga, s: "a" | "b"): Pemenang => ({ id: s === "a" ? l.id_a : l.id_b, nama: (s === "a" ? l.tim_a : l.tim_b) ?? "-" });

// Turnamen yang finalnya sudah selesai, terbaru lebih dulu.
export function daftarJuara(laga: Laga[]): Juara[] {
  return laga
    .filter((l) => l.babak === "Final" && pemenang(l))
    .map((final) => {
      const p = pemenang(final)!;
      const semua = laga.filter((l) => l.slug === final.slug);
      const tiga = semua.find((l) => l.babak === "Perebutan juara 3" && pemenang(l));
      const skor = topSkor(semua);
      return {
        slug: final.slug,
        kompetisi: final.kompetisi,
        waktu: final.waktu,
        satu: sisi(final, p),
        dua: sisi(final, p === "a" ? "b" : "a"),
        tiga: tiga ? sisi(tiga, pemenang(tiga)!) : null,
        topSkor: skor.filter((s) => s.gol === skor[0].gol),
      };
    })
    .sort((a, b) => (b.waktu ?? "").localeCompare(a.waktu ?? ""));
}
