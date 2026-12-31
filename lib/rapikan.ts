// Merapikan logo di perangkat admin: membuang ruang kosong di tepi dan mengatur ukurannya.
export type Area = { x: number; y: number; w: number; h: number };

// Bagian gambar yang benar-benar berisi logo (tepi transparan atau putih polos diabaikan).
export function areaIsi(g: ImageBitmap): Area {
  const skala = Math.min(1, 1000 / Math.max(g.width, g.height));
  const w = Math.max(1, Math.round(g.width * skala)), h = Math.max(1, Math.round(g.height * skala));
  const k = document.createElement("canvas");
  k.width = w;
  k.height = h;
  const c = k.getContext("2d", { willReadFrequently: true })!;
  c.drawImage(g, 0, 0, w, h);
  const d = c.getImageData(0, 0, w, h).data;
  const putih = (i: number) => d[i] > 238 && d[i + 1] > 238 && d[i + 2] > 238;
  // Putih hanya dianggap latar kalau keempat sudut gambar putih atau transparan
  const latarPutih = [0, w - 1, (h - 1) * w, h * w - 1].every((p) => d[p * 4 + 3] < 16 || putih(p * 4));
  let x1 = w, y1 = h, x2 = -1, y2 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 16 || (latarPutih && putih(i))) continue;
      if (x < x1) x1 = x;
      if (x > x2) x2 = x;
      if (y < y1) y1 = y;
      if (y > y2) y2 = y;
    }
  }
  if (x2 < 0) return { x: 0, y: 0, w: g.width, h: g.height };
  return { x: x1 / skala, y: y1 / skala, w: (x2 - x1 + 1) / skala, h: (y2 - y1 + 1) / skala };
}

// ukuran 1 = pas dengan tepi logo, lebih dari 1 = diperbesar (tepinya bisa terpotong), kurang dari 1 = diberi jarak.
export async function susunLogo(g: ImageBitmap, area: Area, ukuran: number, putih: boolean): Promise<Blob> {
  const k = Math.min(1, 800 / (Math.max(area.w, area.h) / Math.min(ukuran, 1)));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.max(1, Math.round((area.w / ukuran) * k));
  kanvas.height = Math.max(1, Math.round((area.h / ukuran) * k));
  const c = kanvas.getContext("2d")!;
  if (putih) {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, kanvas.width, kanvas.height);
  }
  const w = area.w * k, h = area.h * k;
  c.imageSmoothingQuality = "high";
  c.drawImage(g, area.x, area.y, area.w, area.h, (kanvas.width - w) / 2, (kanvas.height - h) / 2, w, h);
  const hasil = await new Promise<Blob | null>((ok) => kanvas.toBlob(ok, putih ? "image/jpeg" : "image/png", 0.9));
  if (!hasil) throw new Error("Logo gagal diproses.");
  return hasil;
}
