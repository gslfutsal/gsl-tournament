import Link from "next/link";
import { wajibStaf } from "@/lib/auth";
import { bersihkanDraf } from "./actions";

type Baris = {
  id: string; reg_no: string; school: string; team: string; status: string; payment_status: string;
  competitions: { name: string } | null;
};

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { supabase, superAdmin, peran } = await wajibStaf();
  const bolehEkspor = peran.some((p) => ["super_admin", "registration_admin", "event_admin"].includes(p));
  const { status } = await searchParams;
  const pilihan = ["booking", "menunggu", "disetujui", "ditolak"];
  let q = supabase
    .from("registrations")
    .select("id,reg_no,school,team,status,payment_status,competitions(name)")
    .neq("status", "draf")
    .order("submitted_at", { ascending: false })
    .limit(200);
  if (status && pilihan.includes(status)) q = q.eq("status", status);
  const { data, error } = await q;
  if (error) return <p>Data gagal dibaca. Pastikan 06-fase5.sql sudah dijalankan.</p>;
  const baris = (data ?? []) as unknown as Baris[];

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Pendaftaran</h1>
      {bolehEkspor && (
        <a href="/admin/pendaftaran/ekspor" className="mt-4 inline-block rounded bg-merah px-6 py-3 font-bold text-white">
          Download Excel (semua pendaftar)
        </a>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {["", ...pilihan].map((p) => (
          <Link key={p} href={p ? `/admin/pendaftaran?status=${p}` : "/admin/pendaftaran"} className="rounded border border-gray-300 bg-white px-4 py-2.5 font-semibold capitalize">
            {p === "booking" ? "Cek DP" : p || "Semua"}
          </Link>
        ))}
      </div>
      {baris.length === 0 && <p className="mt-6">Belum ada pendaftaran.</p>}
      <ul className="mt-6 space-y-3">
        {baris.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-5">
            <div>
              <p className="font-bold">{r.team} · {r.school}</p>
              <p className="text-sm text-gray-600">{r.reg_no} · {r.competitions?.name} · {r.status === "booking" ? "cek DP" : r.status} · bayar: {r.payment_status}</p>
            </div>
            <Link href={`/admin/pendaftaran/${r.id}`} className="rounded border-2 border-tinta px-5 py-2.5 font-bold">Periksa</Link>
          </li>
        ))}
      </ul>
      {superAdmin && (
        <form action={bersihkanDraf} className="mt-8">
          <button type="submit" className="min-h-11 rounded border border-gray-300 bg-white px-4 font-semibold">
            Hapus pendaftaran tidak selesai (lebih dari 1 hari)
          </button>
        </form>
      )}
    </>
  );
}
