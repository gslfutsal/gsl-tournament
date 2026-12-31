// SEMUA ISI WEBSITE FASE 1 ADA DI FILE INI.
// Mulai Fase 4, data turnamen diubah lewat dashboard admin, bukan lewat file ini.
// Teks kosong ("") berarti data belum ada. Jangan diisi data perkiraan.

export const site = {
  nama: "GSL Competition",
  organisasi: "Galeri Sepakbola Lampung",
  alamatWeb: "https://www.gslcompetition.my.id",
  instagramPoster: "gslcompetition",
  judul: "Satu arena untuk semua",
  judulAksen: "turnamen GSL",
  deskripsi:
    "Informasi turnamen, jadwal, dan hasil pertandingan kompetisi Galeri Sepakbola Lampung di satu tempat.",
  // Isi bila sudah resmi. Yang kosong tidak ditampilkan.
  kontak: { whatsapp: "", email: "", alamat: "", instagram: "gslcompetition" },
};

export type Status = "Akan datang" | "Berlangsung" | "Selesai";

export type Tournament = {
  slug: string;
  nama: string;
  status: Status;
  olahraga: string;
  peserta: string;
  targetTim: number;
  durasi: string;
  tanggal: string;
  venue: string;
  biaya: string;
  statusPendaftaran: string;
  sponsorUtama: string; // isi nama sponsor untuk judul naming rights
};

export const tournaments: Tournament[] = [
  {
    slug: "gsl-student-futsal-championship",
    nama: "GSL Student Futsal Championship",
    status: "Akan datang",
    olahraga: "Futsal",
    peserta: "SMA/SMK sederajat",
    targetTim: 32,
    durasi: "2 hari",
    tanggal: "",
    venue: "",
    biaya: "",
    statusPendaftaran: "",
    sponsorUtama: "",
  },
];

export const belumDitentukan = (v: string) => v || "Belum ditentukan";
export const belumDiumumkan = (v: string) => v || "Belum diumumkan";
export const namaTampil = (t: Tournament) =>
  t.sponsorUtama ? `${t.sponsorUtama} ${t.olahraga} Competition by GSL` : t.nama;
