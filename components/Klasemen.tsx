/* eslint-disable @next/next/no-img-element */
import type { BarisKlasemen } from "@/lib/laga";

// Tabel klasemen per grup. Baris yang berwarna adalah posisi lolos.
export default function Klasemen({ baris }: { baris: BarisKlasemen[] }) {
  const grup = [...new Set(baris.map((b) => b.grup))].sort();
  return (
    <div className="mt-3 grid gap-4">
      {grup.map((g) => {
        const isi = baris.filter((b) => b.grup === g);
        return (
          <div key={g} className="min-w-0 overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <caption className="px-3 pt-3 text-left text-base font-bold">Grup {g}</caption>
              <thead>
                <tr className="border-b border-gray-200 text-gray-600">
                  <th className="px-3 py-2 text-left">Tim</th>
                  {["Main", "M", "S", "K", "GM", "GK", "SG", "Kartu", "Poin"].map((h) => <th key={h} className="px-1.5 py-2 text-center">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {isi.map((b) => (
                  <tr key={b.id} className={`border-b border-gray-100 ${b.main > 0 && b.peringkat <= b.lolos ? "bg-green-50" : ""}`}>
                    <td className={`border-l-4 px-3 py-2 font-semibold ${b.main > 0 && b.peringkat <= b.lolos ? "border-green-600" : "border-transparent"}`}>
                      <span className="flex items-center gap-2">
                        <span className="w-4 shrink-0 text-gray-500">{b.peringkat}</span>
                        <img src={`/api/logo-tim/${b.id}?h=${encodeURIComponent(b.tim.charAt(0))}`} alt="" loading="lazy" className="h-8 w-8 shrink-0 rounded-full border border-gray-200 bg-white object-contain p-0.5" />
                        <span className="min-w-[7rem]">{b.tim}</span>
                      </span>
                    </td>
                    {[b.main, b.menang, b.seri, b.kalah, b.gm, b.gk, b.gm - b.gk, b.kartu ?? 0].map((n, i) => <td key={i} className="px-1.5 py-2 text-center">{n}</td>)}
                    <td className="px-1.5 py-2 text-center font-extrabold text-merah">{b.poin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="px-3 py-2 text-xs text-gray-600"><span className="mr-1 inline-block h-3 w-3 rounded-sm bg-green-600 align-middle" />{isi[0].lolos} tim teratas lolos ke sistem gugur. Kalau poin sama, urutan ditentukan oleh: selisih gol (SG), gol memasukkan (GM), head to head, kartu (kuning 1, merah 3, makin sedikit makin baik), lalu undian. GK: gol kemasukan.</p>
          </div>
        );
      })}
    </div>
  );
}
