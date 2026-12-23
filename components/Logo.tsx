import fs from "node:fs";
import path from "node:path";

// Logo resmi tampil otomatis bila file public/logo-gsl.png ada.
// Gambar hanya diperkecil secara proporsional, tidak diubah.
export default function Logo() {
  const ada = fs.existsSync(path.join(process.cwd(), "public", "logo-gsl.png"));
  if (!ada) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-gsl.png" alt="Logo Galeri Sepakbola Lampung" className="h-14 w-auto" />;
}
