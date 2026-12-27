import { waktuWib, type Laga } from "@/lib/laga";

export default function KartuLaga({ l, denganKompetisi = false }: { l: Laga; denganKompetisi?: boolean }) {
  const pencetak = (sisi: "a" | "b") =>
    l.gol.filter((g) => g.sisi === sisi).map((g) => `${g.nama}${g.jumlah > 1 ? ` (${g.jumlah})` : ""}`).join(", ");
  return (
    <li className="rounded-lg border border-gray-200 bg-white p-4">
      <p className="text-sm text-gray-600">
        {denganKompetisi && `${l.kompetisi} · `}{l.grup ? `Grup ${l.grup}` : l.babak} · {waktuWib(l.waktu)}
        {l.status === "berlangsung" && <strong className="ml-2 text-merah">Berlangsung</strong>}
      </p>
      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <p className="text-right font-bold">{l.tim_a ?? "Belum ditentukan"}</p>
        <p className="font-judul text-3xl font-extrabold text-merah">
          {l.status === "terjadwal" ? "vs" : `${l.skor_a} - ${l.skor_b}`}
        </p>
        <p className="font-bold">{l.tim_b ?? "Belum ditentukan"}</p>
      </div>
      {l.pen_a !== null && l.pen_b !== null && <p className="text-center text-sm">Adu penalti {l.pen_a} - {l.pen_b}</p>}
      {l.gol.length > 0 && (
        <div className="mt-2 grid grid-cols-2 gap-6 text-sm text-gray-700">
          <p className="text-right">{pencetak("a")}</p>
          <p>{pencetak("b")}</p>
        </div>
      )}
    </li>
  );
}
