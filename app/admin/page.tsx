import { wajibStaf } from "@/lib/auth";

export default async function Page() {
  const { supabase, superAdmin, peran } = await wajibStaf();
  const lihatDaftar = peran.some((p) => ["super_admin", "registration_admin", "event_admin", "finance_admin"].includes(p));
  const lihatPemain = peran.some((p) => ["super_admin", "registration_admin", "event_admin"].includes(p));
  const angka = (r: { count: number | null; error: unknown }) => (r.error ? "Gagal dibaca" : String(r.count ?? 0));
  const tim = () => supabase.from("registrations").select("*", { count: "exact", head: true });
  const hitung = async (tabel: string) => {
    const { count, error } = await supabase.from(tabel).select("*", { count: "exact", head: true });
    return error ? "Gagal dibaca" : String(count ?? 0);
  };

  const kartu = [
    { label: "Total kompetisi", nilai: await hitung("competitions") },
    { label: "Total kategori", nilai: await hitung("categories") },
    ...(superAdmin ? [{ label: "Akun terdaftar", nilai: await hitung("profiles") }] : []),
  ];
  if (lihatDaftar) {
    kartu.push(
      { label: "Tim terdaftar (disetujui)", nilai: angka(await tim().eq("status", "disetujui")) },
      { label: "Menunggu verifikasi", nilai: angka(await tim().eq("status", "menunggu")) },
      { label: "Pembayaran belum lunas", nilai: angka(await tim().in("status", ["menunggu", "disetujui"]).in("payment_status", ["menunggu", "ditolak"])) },
    );
  }
  if (lihatPemain) {
    kartu.push({
      label: "Peserta (tim disetujui)",
      nilai: angka(await supabase.from("players").select("id,registrations!inner(status)", { count: "exact", head: true }).eq("registrations.status", "disetujui")),
    });
  }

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
        Ringkasan pertandingan ditambahkan setelah fiturnya dibuat.
      </p>
    </>
  );
}
