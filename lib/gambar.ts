// Foto diperkecil di perangkat pengguna sebelum dikirim (sekaligus membuang data lokasi foto).
export async function kecilkan(file: File, maks = 1280): Promise<Blob> {
  const gambar = await createImageBitmap(file).catch(() => null);
  if (!gambar) throw new Error(`File "${file.name}" bukan gambar yang bisa dibaca. Gunakan JPG atau PNG.`);
  const skala = Math.min(1, maks / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.round(gambar.width * skala);
  kanvas.height = Math.round(gambar.height * skala);
  const ctx = kanvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, kanvas.width, kanvas.height);
  ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  const hasil = await new Promise<Blob | null>((ok) => kanvas.toBlob(ok, "image/jpeg", 0.8));
  if (!hasil || hasil.size > 1024 * 1024) throw new Error(`File "${file.name}" terlalu besar.`);
  return hasil;
}
