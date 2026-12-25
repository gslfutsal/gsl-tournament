import type { Laga } from "@/lib/laga";

const urut = ["32 besar", "16 besar", "Perempat final", "Semifinal", "Final", "Perebutan juara 3"];

// Pemenang dari pertandingan yang sudah selesai
function menang(l: Laga): "a" | "b" | null {
  if (l.status !== "selesai" || l.skor_a === null || l.skor_b === null) return null;
  if (l.skor_a !== l.skor_b) return l.skor_a > l.skor_b ? "a" : "b";
  if (l.pen_a === null || l.pen_b === null) return null;
  return l.pen_a > l.pen_b ? "a" : "b";
}

export default function Bagan({ laga }: { laga: Laga[] }) {
  const isi = laga.filter((l) => l.slot);
  const final = isi.find((l) => l.babak === "Final");
  const tiga = isi.find((l) => l.babak === "Perebutan juara 3");
  const nama = (l: Laga, s: "a" | "b") => (s === "a" ? l.tim_a : l.tim_b) ?? "-";
  const juara: [string, string][] = [];
  const f = final && menang(final);
  if (final && f) juara.push(["Juara 1", nama(final, f)], ["Juara 2", nama(final, f === "a" ? "b" : "a")]);
  const t = tiga && menang(tiga);
  if (tiga && t) juara.push(["Juara 3", nama(tiga, t)]);

  const baris = (l: Laga, s: "a" | "b") => {
    const skor = s === "a" ? l.skor_a : l.skor_b;
    const pen = s === "a" ? l.pen_a : l.pen_b;
    return (
      <p className={`flex justify-between gap-2 px-3 py-1.5 ${menang(l) === s ? "font-extrabold text-merah" : ""}`}>
        <span className="truncate">{(s === "a" ? l.tim_a : l.tim_b) ?? "Menunggu"}</span>
        <span>{l.status === "terjadwal" ? "" : skor}{pen !== null ? ` (${pen})` : ""}</span>
      </p>
    );
  };

  return (
    <>
      {juara.length > 0 && (
        <dl className="mt-3 flex flex-wrap gap-3">
          {juara.map(([a, b]) => (
            <div key={a} className="rounded-lg border-2 border-emas bg-white px-5 py-3">
              <dt className="text-sm text-gray-600">{a}</dt>
              <dd className="text-xl font-extrabold">{b}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-3 text-sm text-gray-600">Geser ke samping untuk melihat babak berikutnya.</p>
      <div className="mt-2 flex gap-4 overflow-x-auto pb-3">
        {urut.map((babak) => {
          const kolom = isi.filter((l) => l.babak === babak).sort((a, b) => a.slot! - b.slot!);
          if (kolom.length === 0) return null;
          return (
            <div key={babak} className="flex w-52 shrink-0 flex-col">
              <h3 className="font-bold">{babak}</h3>
              <div className="mt-2 flex flex-1 flex-col justify-around gap-3">
                {kolom.map((l) => (
                  <div key={l.id} className="rounded border border-gray-300 bg-white text-sm">
                    {baris(l, "a")}
                    <div className="border-t border-gray-200" />
                    {baris(l, "b")}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
