import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import FormDaftar from "@/components/FormDaftar";

export const metadata: Metadata = { title: "Lengkapi Data Tim", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

type Info = {
  tim: string; sekolah: string; manajer: string; kategori: string | null; kompetisi: string;
  biaya: number; batas: string | null; logo: string; umum: boolean; maksPemain: number; maksOfficial: number;
  rekening: { id: string; bank_name: string; account_number: string; account_holder: string }[];
  keadaan: "siap" | "sudah" | "belum" | "lewat" | "batal";
};

const pesan = {
  sudah: "Data pemain tim ini sudah terkirim. Perubahan hanya bisa lewat admin.",
  belum: "DP tim ini belum diverifikasi panitia.",
  lewat: "Batas pelunasan sudah lewat. Link ini tidak berlaku dan DP hangus.",
  batal: "Link ini sudah tidak berlaku. Hubungi panitia.",
};

// Hanya berjalan di server. Kunci rahasia tidak pernah dikirim ke browser.
async function ambil(token: string): Promise<Info | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci = process.env.SUPABASE_SECRET_KEY;
  if (!url || !kunci) return null;
  const db = createClient(url, kunci, { auth: { persistSession: false } });
  const r = await db.rpc("info_dp", { token });
  const d = r.error ? null : (r.data as unknown as Info | null);
  if (d) d.logo = (await db.storage.from("pendaftaran").createSignedUrl(d.logo, 7200)).data?.signedUrl ?? ""; // untuk lembar cetak
  return d;
}

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) notFound();
  const d = await ambil(token);
  if (!d) notFound();

  return (
    <section className="min-h-[60vh] bg-abu py-14">
      <div className="mx-auto max-w-3xl px-5">
        <h1 className="tanpa-cetak font-judul text-4xl font-extrabold uppercase">Lengkapi data: {d.tim}</h1>
        <p className="tanpa-cetak mt-1 font-semibold">{d.sekolah} · {d.kompetisi}</p>
        {d.keadaan !== "siap" ? (
          <p className="mt-6 rounded-lg bg-white p-6 font-semibold">{pesan[d.keadaan]}</p>
        ) : (
          <FormDaftar
            mode="lengkap"
            batas={d.batas}
            lama={{ token, sekolah: d.sekolah, tim: d.tim, manajer: d.manajer, kategori: d.kategori, logo: d.logo }}
            namaKompetisi={d.kompetisi}
            kompetisiId=""
            biaya={Number(d.biaya)}
            umum={d.umum}
            kategori={[]}
            maksPemain={d.maksPemain}
            maksOfficial={d.maksOfficial}
            rekening={d.rekening}
          />
        )}
      </div>
    </section>
  );
}
