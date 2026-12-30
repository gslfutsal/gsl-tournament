// Menggambar poster Full Time dan Match Day (1080 x 1350) di browser admin.

export type Logo = CanvasImageSource & { width: number; height: number };
export type Huruf = { judul: string; isi: string };
export type Sponsor = { sponsor: Logo[]; support: Logo[] };
// Latar buatan sendiri per kompetisi; kosong berarti desain standar
export type Gaya = { latar?: Logo | null; terang?: boolean };
export type Gol = { nama: string; jumlah: number };
export type DataFullTime = Gaya & {
  kompetisi: string; babak: string; timA: string; timB: string; logoA: Logo | null; logoB: Logo | null;
  skorA: number; skorB: number; penA: number | null; penB: number | null; golA: Gol[]; golB: Gol[]; instagram: string;
};
export type LagaPoster = { jam: string; babak: string; timA: string; timB: string; logoA: Logo | null; logoB: Logo | null };
export type DataMatchDay = Gaya & { kompetisi: string; tanggal: string; venue: string; laga: LagaPoster[]; instagram: string };

type C = CanvasRenderingContext2D;
export const L = 1080, T = 1350, MERAH = "#c9131f", TINTA = "#1d1d22", EMAS = "#c9a04a";

export function tulis(c: C, teks: string, x: number, y: number, font: string, warna: string, maks = 0, rata: CanvasTextAlign = "center", jarak = 0) {
  c.font = font;
  c.fillStyle = warna;
  c.textAlign = rata;
  c.textBaseline = "alphabetic";
  c.letterSpacing = `${jarak}px`;
  const lebar = c.measureText(teks).width;
  if (maks && lebar > maks) {
    // Nama panjang diperkecil supaya muat
    c.save();
    c.translate(x, y);
    const k = maks / lebar;
    c.scale(k, k);
    c.fillText(teks, 0, 0);
    c.restore();
  } else c.fillText(teks, x, y);
  c.letterSpacing = "0px";
}

export function kotak(c: C, x: number, y: number, w: number, h: number, r: number, warna: string) {
  c.fillStyle = warna;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

export function muat(c: C, g: Logo, x: number, y: number, w: number, h: number) {
  const k = Math.min(w / g.width, h / g.height);
  c.drawImage(g, x + (w - g.width * k) / 2, y + (h - g.height * k) / 2, g.width * k, g.height * k);
}

// Logo tim, atau huruf awal nama kalau logonya tidak ada
export function logoTim(c: C, g: Logo | null, nama: string, x: number, y: number, ukuran: number, h: Huruf) {
  if (g) return muat(c, g, x - ukuran / 2, y - ukuran / 2, ukuran, ukuran);
  c.beginPath();
  c.arc(x, y, ukuran / 2 - 2, 0, Math.PI * 2);
  c.fillStyle = MERAH;
  c.fill();
  c.lineWidth = Math.max(3, ukuran / 40);
  c.strokeStyle = "#e6b85a";
  c.stroke();
  tulis(c, (nama.trim()[0] ?? "?").toUpperCase(), x, y + ukuran * 0.2, `${ukuran * 0.55}px ${h.judul}`, "#fff");
}

// Warna tulisan yang langsung berada di atas latar
export const warnaTulisan = (d: Gaya) => (d.latar && d.terang ? "#ffffff" : TINTA);

function instagramAtas(c: C, instagram: string, warna: string, h: Huruf) {
  if (!instagram) return;
  tulis(c, instagram, 988, 77, `700 27px ${h.isi}`, warna, 0, "right");
  const x = 988 - c.measureText(instagram).width - 42;
  c.strokeStyle = warna;
  c.lineWidth = 3;
  c.beginPath();
  c.roundRect(x, 53, 28, 28, 7);
  c.stroke();
  c.beginPath();
  c.arc(x + 14, 67, 6, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = warna;
  c.fillRect(x + 19, 57, 4, 4);
}

export function latar(c: C, d: Gaya & { instagram: string }, h: Huruf) {
  if (d.latar) {
    // Gambar menutupi seluruh poster, kelebihannya terpotong di tepi
    const k = Math.max(L / d.latar.width, T / d.latar.height);
    c.drawImage(d.latar, (L - d.latar.width * k) / 2, (T - d.latar.height * k) / 2, d.latar.width * k, d.latar.height * k);
    instagramAtas(c, d.instagram, warnaTulisan(d), h);
    return;
  }
  const dasar = c.createLinearGradient(0, 0, 0, T);
  [[0, "#e9ebee"], [0.23, "#bcc3cd"], [0.36, "#f7f8f9"], [0.7, "#e6e8ec"], [1, "#d9dce1"]].forEach(([p, w]) => dasar.addColorStop(p as number, w as string));
  c.fillStyle = dasar;
  c.fillRect(0, 0, L, T);
  const terang = c.createRadialGradient(540, 350, 0, 540, 350, 620);
  terang.addColorStop(0, "#ffffff");
  terang.addColorStop(0.35, "#ffffffcc");
  terang.addColorStop(0.75, "#ffffff00");
  c.fillStyle = terang;
  c.fillRect(0, 0, L, T);
  // Lengkung tribun
  c.strokeStyle = "rgba(150,160,172,0.22)";
  c.lineWidth = 2;
  for (let r = 1; r <= 20; r++) {
    c.beginPath();
    c.ellipse(540, 1240, r * 90, r * 62, 0, 0, Math.PI * 2);
    c.stroke();
  }
  // Lampu stadion
  for (const [x, y, sudut] of [[70, 285, 17], [875, 285, -17]]) {
    c.save();
    c.translate(x + 68, y + 25);
    c.rotate((sudut * Math.PI) / 180);
    c.fillStyle = "#fff";
    c.shadowColor = "#fff";
    c.shadowBlur = 24;
    for (let i = 0; i < 24; i++) {
      c.beginPath();
      c.arc(-63 + (i % 8) * 18, -18 + Math.floor(i / 8) * 18, 6.5, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  const merah = c.createLinearGradient(0, 0, L, T);
  merah.addColorStop(0, "#e0141f");
  merah.addColorStop(1, "#a50d17");
  const emas = c.createLinearGradient(0, T, L, 0);
  emas.addColorStop(0, "#b57f1c");
  emas.addColorStop(0.5, "#f0c76a");
  emas.addColorStop(1, "#b98422");
  c.fillStyle = merah;
  c.fill(new Path2D("M0 0H190L0 190Z M0 235L235 0H305L0 305Z"));
  c.fillStyle = emas;
  c.fill(new Path2D("M325 0H362L0 362V325Z M200 0H222L0 222V200Z"));
  c.save();
  c.translate(125, 125);
  c.fillStyle = merah;
  c.fill(new Path2D("M1080 1350H890L1080 1160Z M1080 1115L845 1350H775L1080 1045Z"));
  c.fillStyle = emas;
  c.fill(new Path2D("M755 1350H718L1080 988V1025Z M880 1350H858L1080 1128V1150Z"));
  c.restore();
  c.strokeStyle = emas;
  c.lineWidth = 3;
  c.stroke(new Path2D("M262 68H770 M1022 82H1030V1085 M58 290V1292H1022V1150"));
  instagramAtas(c, d.instagram, TINTA, h);
}

// Sponsor dan support di paling bawah. Sampai 10 logo satu baris, lebih dari itu dipecah per 10.
// Mengembalikan tepi atas area ini.
export function areaSponsor(c: C, s: Sponsor, h: Huruf, warna = TINTA): number {
  const grup = [["SPONSOR :", s.sponsor], ["SUPPORT :", s.support]].filter((g) => (g[1] as Logo[]).length) as [string, Logo[]][];
  const total = s.sponsor.length + s.support.length;
  const bawah = 1272;
  if (!total) return bawah;
  const fontLabel = `800 18px ${h.isi}`;
  const sel = (g: Logo, x: number, y: number, w: number, t: number) => {
    kotak(c, x, y, w, t, 10, "#fff");
    muat(c, g, x + 7, y + 7, w - 14, t - 14);
  };
  if (total <= 10) {
    const pemisah = grup.length > 1 ? 44 : 0;
    const w = Math.min(98, (888 - pemisah - 10 * (total - grup.length)) / total);
    c.font = fontLabel;
    c.letterSpacing = "3px";
    const lebar = grup.map(([nama, isi]) => Math.max(c.measureText(nama).width, isi.length * (w + 10) - 10));
    c.letterSpacing = "0px";
    const atas = bawah - 110;
    let x = 540 - (lebar.reduce((a, b) => a + b, 0) + pemisah) / 2;
    grup.forEach(([nama, isi], i) => {
      if (i) {
        c.fillStyle = EMAS;
        c.fillRect(x + 21, atas, 2, 110);
        x += pemisah;
      }
      tulis(c, nama, x, atas + 16, fontLabel, warna, 0, "left", 3);
      isi.forEach((g, n) => sel(g, x + n * (w + 10), atas + 28, w, 82));
      x += lebar[i];
    });
    return atas;
  }
  const baris = grup.reduce((n, g) => n + Math.ceil(g[1].length / 10), 0);
  const tinggi = baris <= 2 ? 82 : baris === 3 ? 66 : Math.min(54, Math.floor(270 / baris));
  const w = 79.8;
  const atas = bawah - (grup.length * 28 + baris * tinggi + (baris - grup.length) * 8 + (grup.length - 1) * 12);
  let y = atas;
  for (const [nama, isi] of grup) {
    tulis(c, nama, 540, y + 18, fontLabel, warna, 0, "center", 3);
    y += 28;
    for (let i = 0; i < isi.length; i += 10) {
      const deret = isi.slice(i, i + 10);
      const mulai = 540 - (deret.length * (w + 10) - 10) / 2;
      deret.forEach((g, n) => sel(g, mulai + n * (w + 10), y, w, tinggi));
      y += tinggi + 8;
    }
    y += 4;
  }
  return atas;
}

export function fullTime(c: C, d: DataFullTime, s: Sponsor, h: Huruf) {
  latar(c, d, h);
  const warna = warnaTulisan(d);
  const atas = areaSponsor(c, s, h, warna);
  const rapikan = (g: Gol[]) => (g.length <= 5 ? g : [...g.slice(0, 4), { nama: `+${g.length - 4} pemain lain`, jumlah: g.slice(4).reduce((a, x) => a + x.jumlah, 0) }]);
  const golA = rapikan(d.golA), golB = rapikan(d.golB);
  const baris = Math.max(golA.length, golB.length, 1);
  const dasar = 1075 + (baris - 1) * 50;
  const k = Math.min(1, (atas - 25 - 195) / (dasar - 195));
  c.save();
  c.translate(540, 195);
  c.scale(k, k);
  c.translate(-540, -195);

  // Judul miring dua warna
  c.save();
  c.translate(540, 348);
  c.transform(1, 0, -0.16, 1, 0, 0);
  c.font = `178px ${h.judul}`;
  const a = c.measureText("FULL ").width, b = c.measureText("TIME").width;
  tulis(c, "FULL ", -(a + b) / 2, 0, `178px ${h.judul}`, MERAH, 0, "left");
  c.font = `178px ${h.judul}`;
  tulis(c, "TIME", -(a + b) / 2 + a, 0, `178px ${h.judul}`, warna, 0, "left");
  c.restore();

  c.fillStyle = warna;
  c.fillRect(172, 416, 150, 3);
  c.fillRect(758, 416, 150, 3);
  tulis(c, d.kompetisi.toUpperCase(), 540, 431, `italic 800 38px ${h.isi}`, warna, 410, "center", 4);

  logoTim(c, d.logoA, d.timA, 220, 635, 280, h);
  logoTim(c, d.logoB, d.timB, 860, 635, 280, h);
  tulis(c, String(d.skorA), 440, 738, `250px ${h.judul}`, warna, 170);
  tulis(c, String(d.skorB), 640, 738, `250px ${h.judul}`, warna, 170);
  kotak(c, 519, 640, 42, 20, 2, warna);
  if (d.penA !== null && d.penB !== null) tulis(c, `PENALTI ${d.penA} - ${d.penB}`, 540, 784, `800 28px ${h.isi}`, MERAH, 0, "center", 2);
  tulis(c, d.timA.toUpperCase(), 260, 833, `italic 800 34px ${h.isi}`, warna, 380);
  tulis(c, d.timB.toUpperCase(), 820, 833, `italic 800 34px ${h.isi}`, warna, 380);

  ([[golA, 105], [golB, 635]] as const).forEach(([gol, x]) => {
    gol.forEach((g, i) => {
      const y = 932 + i * 50;
      tulis(c, g.nama, x, y, `600 29px ${h.isi}`, warna, 250, "left");
      tulis(c, `${g.jumlah} gol`, x + 340, y, `800 29px ${h.isi}`, MERAH, 0, "right");
      c.fillStyle = "rgba(201,160,74,0.35)";
      c.fillRect(x, y + 14, 340, 2);
    });
  });
  if (d.golA.length + d.golB.length > 0) {
    c.beginPath();
    c.arc(540, 922, 29, 0, Math.PI * 2);
    c.fillStyle = TINTA;
    c.fill();
    tulis(c, "⚽", 540, 933, `30px ${h.isi}`, "#fff");
  }
  tulis(c, d.babak.toUpperCase(), 540, dasar - 10, `700 26px ${h.isi}`, warna, 800, "center", 4);
  c.restore();
}

// Berapa pertandingan yang muat dalam satu gambar (maksimal 8)
export const muatPerGambar = (atasSponsor: number) => Math.max(1, Math.min(8, Math.floor((atasSponsor - 65 - 395 + 8) / 74)));

export function matchDay(c: C, d: DataMatchDay, s: Sponsor, h: Huruf, halaman: number): number {
  latar(c, d, h);
  const warna = warnaTulisan(d);
  const atas = areaSponsor(c, s, h, warna);
  const per = muatPerGambar(atas);

  c.save();
  c.translate(540, 215);
  c.transform(1, 0, -0.16, 1, 0, 0);
  c.font = `138px ${h.judul}`;
  const a = c.measureText("MATCH ").width, b = c.measureText("DAY").width;
  tulis(c, "MATCH ", -(a + b) / 2, 0, `138px ${h.judul}`, MERAH, 0, "left");
  c.font = `138px ${h.judul}`;
  tulis(c, "DAY", -(a + b) / 2 + a, 0, `138px ${h.judul}`, warna, 0, "left");
  c.restore();

  c.fillStyle = warna;
  c.fillRect(172, 268, 150, 3);
  c.fillRect(758, 268, 150, 3);
  tulis(c, d.kompetisi.toUpperCase(), 540, 283, `italic 800 38px ${h.isi}`, warna, 410, "center", 4);
  const tanggal = `${d.tanggal.toUpperCase()} · KICK OFF WIB`;
  c.font = `800 28px ${h.isi}`;
  c.letterSpacing = "2px";
  const lebar = Math.min(860, c.measureText(tanggal).width + 70);
  c.letterSpacing = "0px";
  kotak(c, 540 - lebar / 2, 308, lebar, 58, 29, MERAH);
  tulis(c, tanggal, 540, 347, `800 28px ${h.isi}`, "#fff", lebar - 60, "center", 2);

  const isi = d.laga.slice(halaman * per, (halaman + 1) * per);
  const tinggi = Math.min(73, (atas - 65 - 395 - 8 * (per - 1)) / per);
  isi.forEach((l, i) => {
    const y = 395 + i * (tinggi + 8), tengah = y + tinggi / 2;
    kotak(c, 90, y, 900, tinggi, 12, MERAH);
    kotak(c, 98, y, 884, tinggi, 4, "#fff");
    c.fillStyle = TINTA;
    c.fillRect(445, y, 190, tinggi);
    tulis(c, l.jam, 540, tengah + 7, `34px ${h.judul}`, "#fff");
    tulis(c, l.babak.toUpperCase(), 540, tengah + 27, `700 14px ${h.isi}`, "#f0c76a", 175, "center", 2);
    logoTim(c, l.logoA, l.timA, 398, tengah, tinggi - 18, h);
    logoTim(c, l.logoB, l.timB, 682, tengah, tinggi - 18, h);
    tulis(c, l.timA.toUpperCase(), 355, tengah + 11, `italic 800 30px ${h.isi}`, TINTA, 240, "right");
    tulis(c, l.timB.toUpperCase(), 725, tengah + 11, `italic 800 30px ${h.isi}`, TINTA, 240, "left");
  });
  if (d.venue) tulis(c, d.venue.toUpperCase(), 540, atas - 28, `800 23px ${h.isi}`, warna, 820, "center", 3);
  return Math.ceil(d.laga.length / per);
}
