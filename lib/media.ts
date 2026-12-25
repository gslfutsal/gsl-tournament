import { redirect } from "next/navigation";
import { wajibStaf } from "@/lib/auth";

export async function wajibMedia() {
  const sesi = await wajibStaf();
  if (!sesi.peran.some((p) => p === "super_admin" || p === "media_admin")) redirect("/admin");
  return sesi;
}

// Periksa isi file, bukan hanya namanya. File diunggah apa adanya (logo tidak diubah).
export async function unggahSitus(supabase: Awaited<ReturnType<typeof wajibStaf>>["supabase"], folder: string, file: File) {
  if (file.size > 3 * 1024 * 1024) return { galat: "Gambar maksimal 3 MB." };
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const tipe =
    b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? ["jpg", "image/jpeg"]
    : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? ["png", "image/png"]
    : String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP" ? ["webp", "image/webp"]
    : null;
  if (!tipe) return { galat: "Gambar harus JPG, PNG, atau WebP." };
  const path = `situs/${folder}/${crypto.randomUUID()}.${tipe[0]}`;
  const r = await supabase.storage.from("media").upload(path, file, { contentType: tipe[1] });
  return r.error ? { galat: "Gagal mengunggah gambar." } : { path };
}
