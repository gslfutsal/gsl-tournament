/* eslint-disable @next/next/no-img-element */
import { urlMedia } from "@/lib/format";
import type { Sponsor } from "@/lib/konten";

// Setiap logo berada di kotak putih berukuran sama. Logo tidak diubah, hanya diperkecil proporsional.
export default function SponsorBerjalan({ sponsor }: { sponsor: Sponsor[] }) {
  const jalan = sponsor.length >= 4;
  // Daftar digandakan supaya putarannya menyambung tanpa putus.
  const satuSet = jalan ? Array.from({ length: Math.ceil(8 / sponsor.length) }, () => sponsor).flat() : sponsor;
  const kotak = (s: Sponsor, salinan: boolean, n: number) => {
    const logo = <img src={urlMedia(s.logo_path)!} alt={salinan ? "" : s.name} className="max-h-full max-w-full object-contain" />;
    return (
      <li key={`${s.id}-${n}-${salinan}`} aria-hidden={salinan || undefined} className={`h-24 w-40 shrink-0 rounded-xl bg-white p-3 lg:h-28 lg:w-52 ${salinan ? "sponsor-salinan" : ""}`}>
        {s.url ? (
          <a href={s.url} target="_blank" rel="noreferrer sponsored" tabIndex={salinan ? -1 : undefined} className="flex h-full items-center justify-center">{logo}</a>
        ) : (
          <span className="flex h-full items-center justify-center">{logo}</span>
        )}
      </li>
    );
  };

  if (!jalan) return <ul className="mt-8 flex flex-wrap justify-center gap-4">{satuSet.map((s, n) => kotak(s, false, n))}</ul>;
  return (
    <div className="sponsor-jendela mt-8 overflow-hidden">
      <ul className="sponsor-jalan flex w-max" style={{ animationDuration: `${satuSet.length * 4}s` }}>
        {/* dua set identik; tiap set diberi jarak sama di kanan */}
        <li className="contents">
          <ul className="flex gap-4 pr-4">{satuSet.map((s, n) => kotak(s, n >= sponsor.length, n))}</ul>
          <ul className="sponsor-salinan flex gap-4 pr-4">{satuSet.map((s, n) => kotak(s, true, n))}</ul>
        </li>
      </ul>
    </div>
  );
}
