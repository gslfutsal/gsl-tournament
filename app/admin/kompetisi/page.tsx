import Link from "next/link";
import { redirect } from "next/navigation";
import { wajibStaf } from "@/lib/auth";
import { namaStatus, type Kompetisi } from "@/lib/format";
import { tambahKompetisi } from "./actions";
import Pesan from "./Pesan";

export default async function Page({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { supabase, userId, peran, superAdmin } = await wajibStaf();
  if (!superAdmin && !peran.includes("event_admin")) redirect("/admin");
  const { pesan } = await searchParams;

  const [a, b] = await Promise.all([
    supabase.from("competitions").select("*").order("created_at"),
    supabase.from("user_roles").select("competition_id").eq("user_id", userId).eq("role", "event_admin"),
  ]);
  if (a.error || b.error) return <p>Data gagal dibaca. Pastikan SQL sudah dijalankan.</p>;
  const milik: string[] = (b.data ?? []).map((r: { competition_id: string }) => r.competition_id);
  const items = ((a.data ?? []) as Kompetisi[]).filter((k) => (superAdmin || milik.includes(k.id)) && !(k as { is_simulation?: boolean }).is_simulation);

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Kompetisi</h1>
      <Pesan kode={pesan} />
      {superAdmin && (
        <form action={tambahKompetisi} className="mt-6 flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-5">
          <label className="min-w-0 flex-1 font-semibold">
            Nama kompetisi baru
            <input name="name" required maxLength={200} className="w-full rounded border border-gray-300 px-3 py-3" />
          </label>
          <button type="submit" className="rounded bg-merah px-6 py-3.5 font-bold text-white">Tambah</button>
        </form>
      )}
      <ul className="mt-6 space-y-3">
        {items.map((k) => (
          <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-5">
            <div>
              <p className="font-bold">{k.name}</p>
              <p className="text-sm text-gray-600">{namaStatus[k.status]} · {k.is_published ? "Terbit" : "Draf"}</p>
            </div>
            <Link href={`/admin/kompetisi/${k.id}`} className="rounded border-2 border-tinta px-5 py-2.5 font-bold">Kelola</Link>
          </li>
        ))}
      </ul>
      {items.length === 0 && <p className="mt-6">Belum ada kompetisi yang bisa Anda kelola.</p>}
    </>
  );
}
