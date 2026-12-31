import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FormDaftar from "@/components/FormDaftar";
import { namaTampil } from "@/lib/format";
import { infoDaftar, satuKompetisi } from "@/lib/tournaments";

export const metadata: Metadata = { title: "Formulir Pendaftaran", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const hasil = await satuKompetisi((await params).slug);
  if (!hasil) notFound();
  const { k, kategori } = hasil;
  const { alasan, rekening } = await infoDaftar(k.id);

  return (
    <section className="min-h-[60vh] bg-abu py-14">
      <div className="mx-auto max-w-3xl px-5">
        <h1 className="tanpa-cetak font-judul text-4xl font-extrabold uppercase">Daftar: {namaTampil(k)}</h1>
        {alasan ? (
          <p className="mt-6 rounded-lg bg-white p-6 font-semibold">{alasan}</p>
        ) : (
          <FormDaftar namaKompetisi={namaTampil(k)} kompetisiId={k.id} biaya={Number(k.registration_fee)} umum={k.identity_doc === "ktp"} kategori={kategori} maksPemain={k.max_players ?? 15} maksOfficial={k.max_officials ?? 3} rekening={rekening} />
        )}
      </div>
    </section>
  );
}
