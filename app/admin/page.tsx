import { wajibStaf } from "@/lib/auth";

export default async function Page() {
  const { supabase, superAdmin } = await wajibStaf();
  const hitung = async (tabel: string) => {
    const { count, error } = await supabase.from(tabel).select("*", { count: "exact", head: true });
    return error ? "Gagal dibaca" : String(count ?? 0);
  };

  const kartu = [
    { label: "Total kompetisi", nilai: await hitung("competitions") },
    { label: "Total kategori", nilai: await hitung("categories") },
    ...(superAdmin ? [{ label: "Akun terdaftar", nilai: await hitung("profiles") }] : []),
  ];

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Dashboard</h1>
      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        {kartu.map((k) => (
          <div key={k.label} className="rounded-lg border border-gray-200 bg-white p-5">
            <dt className="text-sm text-gray-600">{k.label}</dt>
            <dd className="mt-1 font-judul text-4xl font-extrabold text-merah">{k.nilai}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-gray-700">
        Ringkasan tim, pemain, pembayaran, dan pertandingan ditambahkan setelah fiturnya dibuat.
      </p>
    </>
  );
}
