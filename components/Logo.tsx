import fs from "node:fs";
import path from "node:path";
import { logoAdmin } from "@/lib/logo";

// Logo yang diunggah admin dipakai lebih dulu; kalau belum ada, file public/logo-gsl.png.
// Gambar hanya diperkecil secara proporsional, tidak diubah.
export default async function Logo({ kelas = "h-14 w-auto" }: { kelas?: string }) {
  const src = (await logoAdmin()) ?? (fs.existsSync(path.join(process.cwd(), "public", "logo-gsl.png")) ? "/logo-gsl.png" : null);
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="Logo Galeri Sepakbola Lampung" className={kelas} />;
}
