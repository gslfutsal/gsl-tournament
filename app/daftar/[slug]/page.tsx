import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import FormDaftar from "@/components/FormDaftar";
import { batasDp, dpTersedia, namaTampil } from "@/lib/format";
import { infoDaftar, satuKompetisi } from "@/lib/tournaments";

export const metadata: Metadata = { title: "Formulir Pendaftaran", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ cara?: string }> };

export default async function Page({ params, searchParams }: Props) {
  const hasil = await satuKompetisi((await params).slug);
  if (!hasil) notFound();
  const { k, kategori } = hasil;
  const { alasan, rekening } = await infoDaftar(k.id);
  const bisaDp = dpTersedia(k);
  const dp = bisaDp && (await searchParams).cara === "dp";
  const pilih = (aktif: boolean) => `rounded-xl border-2 p-4 ${aktif ? "border-merah bg-white" : "border-gray-300 bg-white/60"}`;

  return (
    <section className="min-h-[60vh] bg-abu py-14">
      <div className="mx-auto max-w-3xl px-5">
        <h1 className="tanpa-cetak font-judul text-4xl font-extrabold uppercase">Daftar: {namaTampil(k)}</h1>
        {alasan ? (
          <p className="mt-6 rounded-lg bg-white p-6 font-semibold">{alasan}</p>
        ) : (
          <>
            {bisaDp && (
              <nav aria-label="Cara daftar" className="mt-6 grid gap-3 sm:grid-cols-2">
                <Link href={`/daftar/${k.slug}`} aria-current={dp ? undefined : "page"} className={pilih(!dp)}>
                  <strong className="block">Daftar lengkap</strong>
                  <span className="text-sm">Data pemain sudah siap. Bayar penuh.</span>
                </Link>
                <Link href={`/daftar/${k.slug}?cara=dp`} aria-current={dp ? "page" : undefined} className={pilih(dp)}>
                  <strong className="block">Bayar DP dulu</strong>
                  <span className="text-sm">Amankan slot, pemain menyusul.</span>
                </Link>
              </nav>
            )}
            <FormDaftar key={dp ? "dp" : "penuh"} mode={dp ? "dp" : "penuh"} batas={batasDp(k)} namaKompetisi={namaTampil(k)} kompetisiId={k.id} biaya={Number(k.registration_fee)} umum={k.identity_doc === "ktp"} kategori={kategori} maksPemain={k.max_players ?? 15} maksOfficial={k.max_officials ?? 3} rekening={rekening} />
          </>
        )}
      </div>
    </section>
  );
}
