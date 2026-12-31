// Data halaman umum disimpan sementara supaya web cepat dibuka.
// Hanya dipakai di server. Simpan dari dashboard admin langsung menghapus simpanan ini.
import { unstable_cache } from "next/cache";
import { daftarBerita, daftarFoto, daftarSponsor } from "./konten";
import { jadwalPublik, klasemenPublik } from "./laga";
import { timPeserta } from "./peserta";
import { daftarKompetisi, satuKompetisi } from "./tournaments";

const semenit = { revalidate: 60 };
const skor = { revalidate: 30 };

export const kompetisiUmum = unstable_cache(daftarKompetisi, ["kompetisi"], semenit);
export const satuKompetisiUmum = unstable_cache(satuKompetisi, ["satu-kompetisi"], semenit);
export const beritaUmum = unstable_cache(daftarBerita, ["berita"], semenit);
export const sponsorUmum = unstable_cache(daftarSponsor, ["sponsor"], semenit);
export const fotoUmum = unstable_cache(daftarFoto, ["dokumentasi"], semenit);
export const jadwalUmum = unstable_cache(jadwalPublik, ["jadwal"], skor);
export const klasemenUmum = unstable_cache(klasemenPublik, ["klasemen"], skor);
export const pesertaUmum = unstable_cache(timPeserta, ["tim-peserta"], semenit);
