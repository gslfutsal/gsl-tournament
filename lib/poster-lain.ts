// Poster Klasemen Grup, Bagan, dan Sponsor. Latar dan baris sponsor sama dengan poster lain.
import { areaSponsor, kotak, latar, logoTim, muat, tulis, warnaTulisan, type Gaya, type Huruf, type Logo, type Sponsor } from "./poster";

type C = CanvasRenderingContext2D;
type Kepala = Gaya & { kompetisi: string; instagram: string };
export type BarisGrup = { tim: string; logo: Logo | null; main: number; menang: number; seri: number; kalah: number; gm: number; gk: number; sg: number; kartu: number; poin: number; peringkat: number };
export type DataKlasemen = Kepala & { grup: { nama: string; lolos: number; baris: BarisGrup[] }[] };
export type LagaBagan = {
  babak: string; slot: number; status: string; timA: string | null; timB: string | null; logoA: Logo | null; logoB: Logo | null;
  skorA: number | null; skorB: number | null; penA: number | null; penB: number | null;
};
export type DataBagan = Kepala & { laga: LagaBagan[] };
export type Partner = { sponsor: Logo[]; support: Logo[]; media: Logo[] };

const MERAH = "#c9131f", TINTA = "#1d1d22", EMAS = "#c9a04a", KUNING = "#f0c76a";

function judul(c: C, kiri: string, kanan: string, ukuran: number, d: Kepala, h: Huruf) {
  const warna = warnaTulisan(d);
  c.save();
  c.translate(540, 215);
  c.transform(1, 0, -0.16, 1, 0, 0);
  c.font = `${ukuran}px ${h.judul}`;
  const a = c.measureText(kiri).width, b = c.measureText(kanan).width;
  tulis(c, kiri, -(a + b) / 2, 0, `${ukuran}px ${h.judul}`, MERAH, 0, "left");
  tulis(c, kanan, -(a + b) / 2 + a, 0, `${ukuran}px ${h.judul}`, warna, 0, "left");
  c.restore();
  c.fillStyle = warna;
  c.fillRect(172, 265, 150, 3);
  c.fillRect(758, 265, 150, 3);
  tulis(c, d.kompetisi.toUpperCase(), 540, 280, `italic 800 36px ${h.isi}`, warna, 410, "center", 4);
}

function bayang(c: C, nyala: boolean) {
  c.shadowColor = nyala ? "rgba(0,0,0,.13)" : "transparent";
  c.shadowBlur = nyala ? 16 : 0;
  c.shadowOffsetY = nyala ? 5 : 0;
}

export function klasemen(c: C, d: DataKlasemen, s: Sponsor, h: Huruf) {
  latar(c, d, h);
  const atas = areaSponsor(c, s, h, warnaTulisan(d));
  judul(c, "GROUP ", "STANDINGS", 104, d, h);
  const n = d.grup.length;
  const jarak = n <= 2 ? 30 : 10;
  const tinggi = Math.min(n <= 2 ? 330 : 197, (atas - 20 - 312 - jarak * (n - 1)) / n);
  const awal = n <= 2 ? 312 + Math.max(0, (atas - 20 - 312 - tinggi * n - jarak * (n - 1)) / 2) : 312;
  const kepala = tinggi * 0.19;
  const kolom: [string, number][] = [["MAIN", 575], ["M", 628], ["S", 673], ["K", 718], ["GM", 768], ["GK", 818], ["SG", 868], ["KRT", 916], ["PTS", 963]];

  d.grup.forEach((g, urut) => {
    const y = awal + urut * (tinggi + jarak);
    const baris = (tinggi - kepala) / Math.max(g.baris.length, 1);
    const f = Math.max(0.75, Math.min(1.35, baris / 40));
    bayang(c, true);
    kotak(c, 90, y, 900, tinggi, 12, "#fff");
    bayang(c, false);
    c.fillStyle = TINTA;
    c.beginPath();
    c.roundRect(90, y, 900, kepala, [12, 12, 0, 0]);
    c.fill();
    tulis(c, `GRUP ${g.nama}`, 112, y + kepala / 2 + 9, `italic 800 ${24 * Math.min(f, 1.2)}px ${h.isi}`, "#fff", 0, "left", 3);
    kolom.forEach(([t, x]) => tulis(c, t, x, y + kepala / 2 + 6, `800 17px ${h.isi}`, KUNING));
    g.baris.forEach((b, i) => {
      const yy = y + kepala + i * baris, dasar = yy + baris / 2 + 8 * f;
      if (b.main > 0 && b.peringkat <= g.lolos) {
        c.fillStyle = "#fdecee";
        c.fillRect(90, yy, 900, baris);
        c.fillStyle = MERAH;
        c.fillRect(90, yy, 8, baris);
      }
      tulis(c, String(b.peringkat), 125, dasar - f, `800 ${20 * f}px ${h.isi}`, TINTA);
      logoTim(c, b.logo, b.tim, 170, yy + baris / 2, baris - 10, h);
      tulis(c, b.tim.toUpperCase(), 202, dasar, `italic 800 ${23 * f}px ${h.isi}`, TINTA, 340, "left");
      const nilai = [b.main, b.menang, b.seri, b.kalah, b.gm, b.gk, b.sg > 0 ? `+${b.sg}` : b.sg, b.kartu];
      nilai.forEach((v, j) => tulis(c, String(v), kolom[j][1], dasar, `600 ${20 * f}px ${h.isi}`, TINTA));
      tulis(c, String(b.poin), kolom[8][1], dasar, `800 ${24 * f}px ${h.isi}`, MERAH);
      c.fillStyle = "#e8eaee";
      c.fillRect(105, yy + baris - 1, 870, 1);
    });
  });
}

const urutan = ["32 besar", "16 besar", "Perempat final", "Semifinal", "Final"];

// Bagian bagan per gambar. Mulai dari 32 besar terlalu padat untuk satu gambar, jadi dibagi tiga.
function halamanBagan(laga: LagaBagan[]): LagaBagan[][][] {
  const babak = urutan.filter((b) => laga.some((l) => l.babak === b));
  const kolom = (daftar: string[], saring: (l: LagaBagan) => boolean) =>
    daftar.map((b) => laga.filter((l) => l.babak === b && saring(l)).sort((x, y) => x.slot - y.slot)).filter((k) => k.length);
  if (!babak.includes("32 besar")) return [kolom(babak, () => true)];
  const separuh = (atas: boolean) =>
    kolom(["32 besar", "16 besar", "Perempat final"], (l) => {
      const batas = l.babak === "32 besar" ? 8 : l.babak === "16 besar" ? 4 : 2;
      return atas ? l.slot <= batas : l.slot > batas;
    });
  return [separuh(true), separuh(false), kolom(["Semifinal", "Final"], () => true)];
}

export const jumlahHalamanBagan = (laga: LagaBagan[]) => halamanBagan(laga).length;

function pemenang(l: LagaBagan): 0 | 1 | null {
  if (l.status !== "selesai" || l.skorA === null || l.skorB === null) return null;
  if (l.skorA !== l.skorB) return l.skorA > l.skorB ? 0 : 1;
  if (l.penA === null || l.penB === null) return null;
  return l.penA > l.penB ? 0 : 1;
}

function kotakLaga(c: C, l: LagaBagan, x: number, y: number, w: number, t: number, h: Huruf) {
  const baris = t / 2, f = Math.max(0.6, Math.min(1, baris / 52, w / 250)), menang = pemenang(l);
  bayang(c, true);
  kotak(c, x, y, w, t, 10, "#fff");
  bayang(c, false);
  ([[l.timA, l.logoA, l.skorA, l.penA], [l.timB, l.logoB, l.skorB, l.penB]] as const).forEach(([tim, logo, skor, pen], i) => {
    const yy = y + i * baris;
    if (menang === i) {
      c.fillStyle = "#fdecee";
      c.beginPath();
      c.roundRect(x, yy, w, baris, i ? [0, 0, 10, 10] : [10, 10, 0, 0]);
      c.fill();
      c.fillStyle = MERAH;
      c.fillRect(x, yy, 7, baris);
    }
    const lebarSkor = 48 * f, xs = x + w - lebarSkor - 8;
    const teks = l.status === "terjadwal" || skor === null ? "-" : String(skor);
    if (tim === null) tulis(c, "Menunggu", x + 16, yy + baris / 2 + 7 * f, `italic 700 ${21 * f}px ${h.isi}`, "#9aa0a8", xs - x - 24, "left");
    else {
      const r = baris - 12;
      logoTim(c, logo, tim, x + 12 + r / 2, yy + baris / 2, r, h);
      tulis(c, tim.toUpperCase(), x + r + 20, yy + baris / 2 + 8 * f, `italic 800 ${23 * f}px ${h.isi}`, TINTA, xs - x - r - 28 - (pen !== null ? 30 * f : 0), "left");
      if (pen !== null) tulis(c, `(${pen})`, xs - 6, yy + baris / 2 + 7 * f, `700 ${18 * f}px ${h.isi}`, MERAH, 0, "right");
    }
    kotak(c, xs, yy + 5, lebarSkor, baris - 10, 6, menang === i ? MERAH : TINTA);
    tulis(c, teks, xs + lebarSkor / 2, yy + baris / 2 + 11 * f, `${30 * f}px ${h.judul}`, "#fff");
  });
  c.fillStyle = "#e8eaee";
  c.fillRect(x + 10, y + baris - 1, w - 20, 2);
}

export function bagan(c: C, d: DataBagan, s: Sponsor, h: Huruf, halaman: number) {
  latar(c, d, h);
  const warna = warnaTulisan(d);
  const atas = areaSponsor(c, s, h, warna);
  judul(c, "KNOCK", "OUT", 128, d, h);
  const kolom = halamanBagan(d.laga)[halaman];
  if (!kolom?.length) return;
  const n = kolom.length;
  const sela = n <= 2 ? 100 : n === 3 ? 60 : 26;
  const w = Math.min(n <= 2 ? 320 : 270, (930 - sela * (n - 1)) / n);
  const mulaiX = 540 - (n * w + (n - 1) * sela) / 2;
  const puncak = 368, bawah = atas - 30;
  const jumlah = kolom[0].length;
  const t = Math.min(104, (bawah - puncak) / jumlah - 8);
  const tengah: Map<string, number> = new Map();
  const posisi = kolom.map((isi, k) =>
    isi.map((l, i) => {
      const asal = k ? kolom[k - 1].filter((x) => Math.ceil(x.slot / 2) === l.slot).map((x) => tengah.get(`${x.babak}-${x.slot}`)!) : [];
      const y = asal.length ? asal.reduce((a, b) => a + b, 0) / asal.length : puncak + ((bawah - puncak) / isi.length) * (i + 0.5);
      tengah.set(`${l.babak}-${l.slot}`, y);
      return { l, x: mulaiX + k * (w + sela), y };
    }),
  );
  c.strokeStyle = EMAS;
  c.lineWidth = 4;
  posisi.forEach((isi, k) => {
    if (k) {
      posisi[k - 1].forEach((a) => {
        const b = isi.find((x) => x.l.slot === Math.ceil(a.l.slot / 2));
        if (!b) return;
        const m = a.x + w + sela / 2;
        c.beginPath();
        c.moveTo(a.x + w, a.y);
        c.lineTo(m, a.y);
        c.lineTo(m, b.y);
        c.lineTo(b.x, b.y);
        c.stroke();
      });
    }
    const x = isi[0].x;
    const lebarLabel = Math.min(220, w);
    kotak(c, x + (w - lebarLabel) / 2, 308, lebarLabel, 42, 21, MERAH);
    tulis(c, isi[0].l.babak.toUpperCase(), x + w / 2, 336, `800 19px ${h.isi}`, "#fff", lebarLabel - 24, "center", 2);
  });
  posisi.flat().forEach((p) => kotakLaga(c, p.l, p.x, p.y - t / 2, w, t, h));

  const akhir = posisi[n - 1].find((p) => p.l.babak === "Final");
  if (!akhir) return;
  const juara = pemenang(akhir.l);
  const yJuara = Math.max(puncak, akhir.y - t / 2 - 170);
  const tJuara = akhir.y - t / 2 - yJuara - 20;
  if (tJuara > 90) {
    kotak(c, akhir.x, yJuara, w, tJuara, 14, TINTA);
    const cx = akhir.x + w / 2;
    tulis(c, "JUARA", cx, yJuara + 36, `800 24px ${h.isi}`, KUNING, 0, "center", 6);
    const nama = juara === null ? null : juara === 0 ? akhir.l.timA : akhir.l.timB;
    if (nama) {
      logoTim(c, juara === 0 ? akhir.l.logoA : akhir.l.logoB, nama, cx, yJuara + 46 + (tJuara - 90) / 2, Math.max(30, tJuara - 94), h);
      tulis(c, nama.toUpperCase(), cx, yJuara + tJuara - 16, `italic 800 28px ${h.isi}`, "#fff", w - 24);
    } else tulis(c, "?", cx, yJuara + tJuara - 24, `50px ${h.judul}`, "#fff");
  }
  const tiga = d.laga.find((l) => l.babak === "Perebutan juara 3");
  if (tiga) {
    const y = Math.min(akhir.y + t / 2 + 190, bawah - t);
    if (y - 40 > akhir.y + t / 2) {
      tulis(c, "PEREBUTAN JUARA 3", akhir.x + w / 2, y - 16, `800 18px ${h.isi}`, warna, w, "center", 2);
      kotakLaga(c, tiga, akhir.x, y, w, t, h);
    }
  }
}

export function posterSponsor(c: C, d: Kepala, p: Partner, h: Huruf) {
  latar(c, d, h);
  judul(c, "OUR ", "PARTNERS", 120, d, h);
  const grup = ([["SPONSOR", p.sponsor, 4, 108], ["SUPPORT", p.support, 5, 84], ["MEDIA PARTNER", p.media, 8, 70]] as const).filter((g) => g[1].length);
  bayang(c, true);
  kotak(c, 80, 310, 920, 900, 22, "#fff");
  bayang(c, false);
  // Kalau logonya banyak, jumlah per baris ditambah dan ukurannya diperkecil sampai muat
  const susun = (m: number) => grup.map(([nama, isi, per, t]) => ({ nama, isi, per: Math.round(per * m), t: t / m }));
  const tinggi = (g: ReturnType<typeof susun>) => g.reduce((a, x) => a + 86 + Math.ceil(x.isi.length / x.per) * (x.t + 14), 0);
  let m = 1;
  while (tinggi(susun(m)) > 870 && m < 4) m += 0.1;
  const akhir = susun(m);
  let y = 325 + Math.max(0, (870 - tinggi(akhir)) / 2);
  for (const g of akhir) {
    c.font = `italic 800 30px ${h.isi}`;
    c.letterSpacing = "5px";
    const lebar = c.measureText(g.nama).width + 90;
    c.letterSpacing = "0px";
    c.fillStyle = MERAH;
    c.beginPath();
    c.moveTo(540 - lebar / 2 + 18, y);
    c.lineTo(540 + lebar / 2 + 18, y);
    c.lineTo(540 + lebar / 2 - 18, y + 52);
    c.lineTo(540 - lebar / 2 - 18, y + 52);
    c.fill();
    c.fillStyle = "#e6b85a";
    c.fillRect(540 - lebar / 2 - 18, y + 55, lebar, 5);
    tulis(c, g.nama, 542, y + 37, `italic 800 30px ${h.isi}`, "#fff", 0, "center", 5);
    y += 76;
    const sela = 18, w = (860 - sela * (g.per - 1)) / g.per;
    for (let i = 0; i < g.isi.length; i += g.per) {
      const deret = g.isi.slice(i, i + g.per);
      const x = 540 - (deret.length * (w + sela) - sela) / 2;
      deret.forEach((logo, n) => muat(c, logo, x + n * (w + sela), y, w, g.t));
      y += g.t + 14;
    }
    y += 10;
  }
  const tagar = `#${d.kompetisi.replace(/[^\p{L}\p{N}]/gu, "")}`;
  c.font = `800 30px ${h.isi}`;
  const lebar = Math.min(760, c.measureText(tagar).width + 70);
  kotak(c, 540 - lebar / 2, 1225, lebar, 56, 10, TINTA);
  tulis(c, tagar, 540, 1263, `800 30px ${h.isi}`, "#fff", lebar - 50);
}

export type DataPeserta = Kepala & { tim: { nama: string; sekolah: string; logo: Logo | null }[] };

// Semua tim terdaftar dalam satu gambar: 2 kolom sampai 16 tim, 3 kolom sampai 30, lebih dari itu 4 kolom.
export function peserta(c: C, d: DataPeserta, s: Sponsor, h: Huruf) {
  latar(c, d, h);
  const warna = warnaTulisan(d);
  const atas = areaSponsor(c, s, h, warna);
  judul(c, "TEAM ", "LIST", 124, d, h);
  const n = d.tim.length;
  if (!n) return;
  const kol = n <= 16 ? 2 : n <= 30 ? 3 : 4;
  const baris = Math.ceil(n / kol);
  const sela = baris > 8 ? 8 : 14;
  const w = (920 - sela * (kol - 1)) / kol;
  const t = Math.min(96, (atas - 20 - 320 - sela * (baris - 1)) / baris);
  const mulai = 320 + Math.max(0, (atas - 20 - 320 - (baris * (t + sela) - sela)) / 2);
  const f = Math.min(1, t / 80);
  d.tim.forEach((p, i) => {
    const deret = Math.floor(i / kol);
    const isiDeret = Math.min(kol, n - deret * kol); // deret terakhir yang tidak penuh diletakkan di tengah
    const x = 540 - (isiDeret * (w + sela) - sela) / 2 + (i % kol) * (w + sela);
    const y = mulai + deret * (t + sela);
    bayang(c, true);
    kotak(c, x, y, w, t, 12, "#fff");
    bayang(c, false);
    c.fillStyle = MERAH;
    c.beginPath();
    c.roundRect(x, y, 9, t, [12, 0, 0, 12]);
    c.fill();
    const r = Math.min(t - 16, kol === 4 ? 46 : 72);
    logoTim(c, p.logo, p.nama, x + 20 + r / 2, y + t / 2, r, h);
    const xt = x + r + 32, lebar = x + w - xt - 10;
    const besar = (kol === 2 ? 28 : kol === 3 ? 22 : 18) * Math.max(f, 0.75);
    tulis(c, p.nama.toUpperCase(), xt, y + t / 2 + (p.sekolah ? -2 : besar * 0.36), `italic 800 ${besar}px ${h.isi}`, TINTA, lebar, "left");
    if (p.sekolah) tulis(c, p.sekolah, xt, y + t / 2 + besar * 0.85, `600 ${besar * 0.65}px ${h.isi}`, "#6b7079", lebar, "left");
  });
}
