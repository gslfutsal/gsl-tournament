import Link from "next/link";
import Logo from "./Logo";
import { site } from "@/lib/data";
import { waAdmin } from "@/lib/logo";
import { sponsorUmum } from "@/lib/publik";

const jelajah = [
  { href: "/", label: "Beranda" },
  { href: "/tournaments", label: "Turnamen" },
  { href: "/jadwal", label: "Jadwal & Hasil" },
  { href: "/juara", label: "Daftar Juara" },
  { href: "/berita", label: "Berita" },
  { href: "/dokumentasi", label: "Dokumentasi" },
];
const informasi = [
  { href: "/cara-daftar", label: "Cara Daftar & FAQ" },
  { href: "/status", label: "Cek Status Pendaftaran" },
  { href: "/#sponsor", label: "Sponsor" },
  { href: "/privasi", label: "Kebijakan Privasi" },
];
const judul = "mb-3 font-judul text-xl font-extrabold uppercase text-[#ffe3a1]";
const tautan = "inline-block py-1.5 hover:underline";

export default async function Footer() {
  const [wa, sponsor] = await Promise.all([waAdmin(), sponsorUmum()]);
  const { email, alamat, instagram } = site.kontak;
  const daftar = (isi: { href: string; label: string }[]) => (
    <ul>
      {isi.map((m) => (
        <li key={m.href}>
          <Link href={m.href} className={tautan}>{m.label}</Link>
        </li>
      ))}
    </ul>
  );

  return (
    <footer className="tanpa-cetak border-t-4 border-emas bg-merah text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1.3fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-white p-1 empty:hidden"><Logo /></span>
            <p className="font-judul text-3xl font-extrabold uppercase leading-none">{site.nama}</p>
          </div>
          <p className="mt-4 font-semibold">Diselenggarakan oleh {site.organisasi}</p>
          <p className="mt-2 max-w-sm opacity-90">{site.deskripsi}</p>
        </div>
        <nav aria-label="Jelajah">
          <h2 className={judul}>Jelajah</h2>
          {daftar(jelajah)}
        </nav>
        <nav aria-label="Informasi">
          <h2 className={judul}>Informasi</h2>
          {daftar(informasi.filter((m) => sponsor.length > 0 || m.href !== "/#sponsor"))}
        </nav>
        <div>
          <h2 className={judul}>Hubungi kami</h2>
          {wa && <p><a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className={tautan}>WhatsApp: +{wa}</a></p>}
          {instagram && <p><a href={`https://www.instagram.com/${instagram}`} target="_blank" rel="noreferrer" className={tautan}>Instagram: @{instagram}</a></p>}
          {email && <p><a href={`mailto:${email}`} className={tautan}>{email}</a></p>}
          {alamat && <p className="py-1.5">{alamat}</p>}
        </div>
      </div>
      {/* ruang bawah ekstra di HP supaya tidak tertutup tombol melayang */}
      <div className="border-t border-white/25 px-5 pb-40 pt-5 text-center text-sm lg:pb-5">
        © {new Date().getFullYear()} {site.organisasi}. Hak cipta dilindungi.
      </div>
    </footer>
  );
}
