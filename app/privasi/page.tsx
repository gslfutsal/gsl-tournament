import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/data";
import { waAdmin } from "@/lib/logo";

export const metadata: Metadata = { title: "Kebijakan Privasi" };

const h2 = "mt-10 font-judul text-2xl font-extrabold uppercase";
const ul = "mt-3 list-disc space-y-2 pl-6";

export default async function Page() {
  const wa = await waAdmin();
  return (
    <article className="mx-auto max-w-3xl px-5 py-14 leading-relaxed">
      <h1 className="font-judul text-5xl font-extrabold uppercase">Kebijakan Privasi</h1>
      <p className="mt-3 text-sm text-gray-600">Berlaku sejak 31 Desember 2026</p>
      <p className="mt-6">
        {site.nama} diselenggarakan oleh {site.organisasi}. Halaman ini menjelaskan data apa yang dikumpulkan saat tim mendaftar, untuk apa
        dipakai, siapa yang bisa melihatnya, dan kapan dihapus.
      </p>

      <h2 className={h2}>Data yang dikumpulkan</h2>
      <ul className={ul}>
        <li><strong>Tim:</strong> nama sekolah atau instansi, nama tim, kategori, dan logo.</li>
        <li><strong>Manajer:</strong> nama, nomor WhatsApp, dan email.</li>
        <li><strong>Pemain:</strong> nama, tempat dan tanggal lahir, posisi, nomor punggung, foto, serta kartu pelajar atau KTP.</li>
        <li><strong>Official:</strong> nama, jabatan, dan nomor WhatsApp.</li>
        <li><strong>Pembayaran:</strong> bukti transfer, bila pendaftaran berbayar.</li>
        <li><strong>Teknis:</strong> alamat IP, untuk membatasi percobaan berulang dan mencegah penyalahgunaan.</li>
      </ul>

      <h2 className={h2}>Untuk apa data dipakai</h2>
      <p className="mt-3">
        Hanya untuk keperluan turnamen: memeriksa pendaftaran dan pembayaran, memastikan identitas pemain, menyusun daftar pemain, jadwal, dan
        hasil pertandingan, serta menghubungi manajer tim. Data tidak dijual.
      </p>

      <h2 className={h2}>Yang tampil untuk umum</h2>
      <ul className={ul}>
        <li>Nama tim, sekolah atau instansi, dan logo tim yang sudah disetujui, di web dan materi publikasi turnamen.</li>
        <li>Jadwal, hasil, klasemen, dan bagan pertandingan.</li>
        <li>Nama dan nomor punggung pemain yang mencetak gol, termasuk di daftar top skor.</li>
        <li>Foto dokumentasi kegiatan yang diunggah panitia.</li>
      </ul>
      <p className="mt-3">
        Nomor telepon, email, alamat, tanggal lahir, foto pendaftaran, kartu identitas, dan bukti transfer <strong>tidak ditampilkan kepada
        publik</strong>.
      </p>

      <h2 className={h2}>Siapa yang bisa melihat data</h2>
      <p className="mt-3">
        Hanya pengurus panitia yang diberi akun, sesuai tugasnya. Web ini memakai layanan pihak lain untuk berjalan: Supabase (penyimpanan data),
        Vercel (penayangan web), dan Cloudflare Turnstile (verifikasi anti-robot). Server layanan tersebut dapat berada di luar Indonesia.
      </p>

      <h2 className={h2}>Berapa lama disimpan</h2>
      <ul className={ul}>
        <li><strong>Foto pemain dan kartu pelajar atau KTP</strong> dihapus otomatis sekitar 7 hari setelah tanggal selesai turnamen.</li>
        <li>Data pendaftaran, logo tim, dan bukti transfer disimpan sebagai arsip turnamen. Penghapusan bisa diminta kepada panitia.</li>
      </ul>

      <h2 className={h2}>Peserta di bawah umur</h2>
      <p className="mt-3">
        Manajer tim wajib memastikan orang tua atau wali setiap peserta di bawah umur sudah menyetujui pendaftaran sebelum mengirim data.
      </p>

      <h2 className={h2}>Hak peserta dan orang tua</h2>
      <p className="mt-3">
        Peserta, orang tua, atau wali boleh meminta melihat, memperbaiki, atau menghapus data, dan menarik persetujuan. Menarik persetujuan bisa
        membuat peserta tidak dapat mengikuti turnamen.
      </p>

      <h2 className={h2}>Kontak</h2>
      <p className="mt-3">
        {wa ? (
          <>Hubungi admin lewat WhatsApp <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="font-semibold text-merah underline">+{wa}</a>.</>
        ) : (
          "Hubungi panitia turnamen."
        )}
      </p>
      <p className="mt-8"><Link href="/cara-daftar" className="font-semibold text-merah underline">Cara daftar &amp; pertanyaan umum</Link></p>
    </article>
  );
}
