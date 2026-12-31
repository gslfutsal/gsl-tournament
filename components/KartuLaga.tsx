/* eslint-disable @next/next/no-img-element */
import { waktuWib, type Laga } from "@/lib/laga";

// Garis lapangan tipis di dalam kotak pertandingan
const lapangan = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='white' stroke-width='2' stroke-opacity='0.14'><rect width='100%' height='100%'/><line x1='50%' y1='0' x2='50%' y2='100%'/><circle cx='50%' cy='50%' r='38'/><rect y='14%' width='13%' height='72%'/><rect x='87%' y='14%' width='13%' height='72%'/><rect y='32%' width='5%' height='36%'/><rect x='95%' y='32%' width='5%' height='36%'/></svg>",
)}")`;

// Kalau tim belum punya logo, server mengirim gambar huruf awalnya.
function LogoTim({ id, nama }: { id: string | null; nama: string | null }) {
  return (
    <span aria-hidden="true" className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-emas bg-white font-judul text-2xl font-extrabold text-merah">
      {id ? (
        <img src={`/api/logo-tim/${id}?h=${encodeURIComponent((nama ?? "?").charAt(0))}`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-contain p-1" />
      ) : (
        "?"
      )}
    </span>
  );
}

export default function KartuLaga({ l, denganKompetisi = false }: { l: Laga; denganKompetisi?: boolean }) {
  const pencetak = (sisi: "a" | "b") =>
    l.gol.filter((g) => g.sisi === sisi).map((g) => `${g.nama}${g.jumlah > 1 ? ` (${g.jumlah})` : ""}`).join(", ");
  return (
    <li className="relative overflow-hidden rounded-xl bg-gradient-to-br from-merah via-merah-tua to-[#3d050a] p-4 text-white shadow-md">
      <span aria-hidden="true" className="absolute inset-2" style={{ backgroundImage: lapangan }} />
      <div className="relative">
        <p className="text-center text-sm text-white/85">
          {denganKompetisi && `${l.kompetisi} · `}{l.grup ? `Grup ${l.grup}` : l.babak} · {waktuWib(l.waktu)}
          {l.status === "berlangsung" && <strong className="ml-2 text-[#ffe3a1]">Berlangsung</strong>}
        </p>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
          <div className="flex min-w-0 flex-col items-center gap-2 text-center sm:flex-row sm:justify-end sm:text-right">
            <LogoTim id={l.id_a} nama={l.tim_a} />
            <p className="min-w-0 font-bold [overflow-wrap:anywhere]">{l.tim_a ?? "Belum ditentukan"}</p>
          </div>
          <p className="font-judul text-3xl font-extrabold text-[#ffe3a1]">
            {l.status === "terjadwal" ? "vs" : `${l.skor_a} - ${l.skor_b}`}
          </p>
          <div className="flex min-w-0 flex-col items-center gap-2 text-center sm:flex-row-reverse sm:justify-end sm:text-left">
            <LogoTim id={l.id_b} nama={l.tim_b} />
            <p className="min-w-0 font-bold [overflow-wrap:anywhere]">{l.tim_b ?? "Belum ditentukan"}</p>
          </div>
        </div>
        {l.pen_a !== null && l.pen_b !== null && <p className="mt-1 text-center text-sm">Adu penalti {l.pen_a} - {l.pen_b}</p>}
        {l.gol.length > 0 && (
          <div className="mt-2 grid grid-cols-2 gap-6 text-sm text-white/90">
            <p className="text-right">{pencetak("a")}</p>
            <p>{pencetak("b")}</p>
          </div>
        )}
      </div>
    </li>
  );
}
