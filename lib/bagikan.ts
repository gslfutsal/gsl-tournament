import type { Metadata } from "next";
import { site } from "./data";

// Judul, keterangan, dan gambar yang muncul saat link dibagikan di WhatsApp atau media sosial.
export function bagikan(judul: string, deskripsi: string, alamat: string | undefined, gambar: string | null): Metadata {
  return {
    description: deskripsi,
    openGraph: {
      title: judul,
      description: deskripsi,
      url: alamat,
      siteName: site.nama,
      locale: "id_ID",
      type: "website",
      images: gambar ? [{ url: gambar }] : undefined,
    },
  };
}
