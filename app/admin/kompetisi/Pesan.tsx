const teks: Record<string, string> = {
  tersimpan: "Berhasil disimpan.",
  dihapus: "Berhasil dihapus.",
  tidakvalid: "Isian tidak valid. Periksa nama dan angka.",
  tanggal: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
  slugganda: "Alamat (slug) itu sudah dipakai kompetisi lain.",
  kategoriganda: "Nama kategori itu sudah ada.",
  ukuran: "Pilih file berukuran maksimal 3 MB.",
  jenisfile: "Format file tidak sesuai. Gambar: JPG, PNG, atau WebP. Dokumen: PDF.",
  ditolak: "Anda tidak punya akses untuk mengubah kompetisi ini.",
  gagal: "Gagal. Coba lagi.",
  adapendaftar: "Kompetisi ini sudah punya pendaftar, jadi tidak bisa dihapus.",
};

export default function Pesan({ kode }: { kode?: string }) {
  if (!kode || !teks[kode]) return null;
  return <p role="status" className="mt-4 rounded border border-emas bg-white p-3 font-semibold">{teks[kode]}</p>;
}
