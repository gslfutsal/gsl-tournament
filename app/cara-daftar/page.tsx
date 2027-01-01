import type { Metadata } from "next";
import Link from "next/link";
import { waAdmin } from "@/lib/logo";

export const metadata: Metadata = { title: "Cara Daftar & FAQ" };

const h2 = "mt-10 font-judul text-2xl font-extrabold uppercase";

const langkah = [
  ["Pilih turnamen", "Buka menu Turnamen, pilih turnamennya, lalu baca detail dan peraturan."],
  ["Siapkan berkas", "Lihat daftar berkas di bawah sebelum mulai mengisi."],
  ["Isi formulir", "Isi data tim, manajer, pemain, dan official sampai selesai dalam sekali duduk. Isian tidak tersimpan kalau halaman ditutup."],
  ["Bayar dan unggah bukti", "Kalau turnamennya berbayar, transfer ke rekening yang tertera di formulir lalu unggah buktinya."],
  ["Kirim dan simpan nomor registrasi", "Setelah terkirim, cetak atau simpan PDF daftar pemain saat itu juga, lalu serahkan saat Technical Meeting."],
  ["Tunggu verifikasi", "Panitia memeriksa data dan pembayaran. Pantau lewat halaman Cek Status."],
];

const berkas = [
  "Logo sekolah atau tim",
  "Nama, nomor WhatsApp, dan email manajer",
  "Data tiap pemain: nama lengkap, tempat dan tanggal lahir, nomor punggung, posisi",
  "Foto tiap pemain",
  "Kartu pelajar tiap pemain (turnamen umum: KTP)",
  "Nama, jabatan, dan nomor WhatsApp official (bila ada)",
  "Bukti transfer (bila berbayar)",
];

const faq = [
  ["Berapa jumlah pemain dan official?", "Minimal 10 pemain dengan tepat 2 kiper. Batas maksimal pemain dan official berbeda tiap turnamen dan tertulis di formulir. Nomor punggung tidak boleh sama."],
  ["Bisa bayar DP dulu?", "Bisa, pada turnamen yang membuka pilihan DP di formulirnya. DP sebesar setengah biaya pendaftaran. Slot diamankan setelah DP diverifikasi, lalu panitia mengirim link lewat WhatsApp untuk mengisi data pemain dan melunasi. DP hangus jika tim batal atau lewat batas pelunasan."],
  ["Apakah perlu membuat akun?", "Tidak. Cukup isi formulir pendaftaran."],
  ["Foto saya terlalu besar, apakah harus diperkecil dulu?", "Tidak perlu. Formulir memperkecil foto secara otomatis sebelum diunggah."],
  ["Data salah atau ada pergantian pemain, bagaimana?", "Perubahan setelah formulir terkirim hanya bisa dilakukan admin. Hubungi admin dengan menyebutkan nomor registrasi."],
  ["Bagaimana cara mengecek pendaftaran diterima?", "Buka halaman Cek Status, lalu masukkan nomor registrasi dan nomor WhatsApp manajer."],
  ["Saya lupa nomor registrasi.", "Hubungi admin dengan menyebutkan nama tim dan sekolah."],
  ["Daftar pemain belum sempat dicetak.", "Hubungi admin untuk meminta bantuan."],
  ["Kapan Technical Meeting?", "Jadwal dan tempatnya diumumkan panitia. Tanyakan kepada admin bila belum menerima informasi."],
  ["Apakah data dan foto pemain aman?", "Foto, kartu identitas, nomor telepon, dan tanggal lahir tidak ditampilkan kepada publik. Rinciannya ada di Kebijakan Privasi."],
];

export default async function Page() {
  const wa = await waAdmin();
  return (
    <article className="mx-auto max-w-3xl px-5 py-14 leading-relaxed">
      <h1 className="font-judul text-5xl font-extrabold uppercase">Cara daftar &amp; FAQ</h1>

      <h2 className={h2}>Langkah pendaftaran</h2>
      <ol className="mt-4 space-y-3">
        {langkah.map(([judul, isi], i) => (
          <li key={judul} className="flex gap-4 rounded-lg border border-gray-200 bg-white p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-merah font-judul text-xl font-extrabold text-white">{i + 1}</span>
            <div>
              <p className="font-bold">{judul}</p>
              <p className="text-gray-700">{isi}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/tournaments" className="rounded bg-merah px-6 py-3 font-bold text-white">Lihat turnamen</Link>
        <Link href="/status" className="rounded border-2 border-tinta px-6 py-2.5 font-bold">Cek status</Link>
      </div>

      <h2 className={h2}>Yang perlu disiapkan</h2>
      <ul className="mt-3 list-disc space-y-2 pl-6">
        {berkas.map((b) => <li key={b}>{b}</li>)}
      </ul>

      <h2 className={h2}>Pertanyaan umum</h2>
      <div className="mt-4 space-y-3">
        {faq.map(([tanya, jawab]) => (
          <details key={tanya} className="rounded-lg border border-gray-200 bg-white px-4">
            <summary className="cursor-pointer py-4 font-bold">{tanya}</summary>
            <p className="pb-4 text-gray-700">{jawab}</p>
          </details>
        ))}
      </div>

      <p className="mt-8">
        Masih ada pertanyaan?{" "}
        {wa ? (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="font-semibold text-merah underline">Hubungi admin lewat WhatsApp</a>
        ) : (
          "Hubungi panitia turnamen."
        )}
        {" · "}
        <Link href="/privasi" className="font-semibold text-merah underline">Kebijakan Privasi</Link>
      </p>
    </article>
  );
}
