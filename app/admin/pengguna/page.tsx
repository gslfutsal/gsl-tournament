import { namaPeran, wajibSuperAdmin } from "@/lib/auth";
import { beriPeran, cabutPeran } from "./actions";

const pesanTeks: Record<string, string> = {
  tersimpan: "Peran berhasil diberikan.",
  dicabut: "Peran berhasil dicabut.",
  sudahada: "Pengguna itu sudah memiliki peran tersebut.",
  perlukompetisi: "Event Admin harus dipilihkan kompetisinya.",
  terakhir: "Super Admin terakhir tidak boleh dicabut.",
  tidakvalid: "Isian tidak valid.",
  gagal: "Gagal disimpan. Coba lagi.",
};

type Profil = { id: string; email: string | null; full_name: string | null };
type Peran = { id: string; user_id: string; role: string; competition_id: string | null };
type Kompetisi = { id: string; name: string };

export default async function Page({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { supabase } = await wajibSuperAdmin();
  const { pesan } = await searchParams;
  const [a, b, c] = await Promise.all([
    supabase.from("profiles").select("id,email,full_name").order("created_at"),
    supabase.from("user_roles").select("id,user_id,role,competition_id"),
    supabase.from("competitions").select("*").order("name"),
  ]);
  if (a.error || b.error || c.error) {
    return <p>Data gagal dibaca. Pastikan file 03-fase3.sql sudah dijalankan.</p>;
  }
  const profil = (a.data ?? []) as Profil[];
  const peran = (b.data ?? []) as Peran[];
  const kompetisi = ((c.data ?? []) as (Kompetisi & { is_simulation?: boolean })[]).filter((x) => !x.is_simulation);
  const input = "w-full rounded border border-gray-300 bg-white px-3 py-3";

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Pengguna &amp; peran</h1>
      <p className="mt-2 text-gray-700">
        Akun baru dibuat di Supabase (Authentication, Users), lalu perannya diatur di sini.
      </p>
      {pesan && pesanTeks[pesan] && (
        <p role="status" className="mt-4 rounded border border-emas bg-white p-3 font-semibold">{pesanTeks[pesan]}</p>
      )}

      <form action={beriPeran} className="mt-6 grid gap-4 rounded-lg border border-gray-200 bg-white p-5 sm:grid-cols-2">
        <label className="font-semibold">
          Pengguna
          <select name="user" required className={input}>
            {profil.map((p) => (
              <option key={p.id} value={p.id}>{p.email ?? p.id}</option>
            ))}
          </select>
        </label>
        <label className="font-semibold">
          Peran
          <select name="role" required defaultValue="" className={input}>
            <option value="" disabled>Pilih peran</option>
            {Object.entries(namaPeran).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </label>
        <label className="font-semibold">
          Kompetisi
          <select name="kompetisi" className={input}>
            <option value="">Semua kompetisi</option>
            {kompetisi.map((k) => (
              <option key={k.id} value={k.id}>{k.name}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="self-end rounded bg-merah px-6 py-3 font-bold text-white hover:bg-merah-tua">
          Beri peran
        </button>
      </form>

      <ul className="mt-6 space-y-3">
        {profil.map((p) => {
          const milik = peran.filter((r) => r.user_id === p.id);
          return (
            <li key={p.id} className="rounded-lg border border-gray-200 bg-white p-5">
              <p className="break-all font-bold">{p.email ?? p.id}</p>
              {milik.length === 0 && <p className="text-gray-600">Belum diberi peran</p>}
              {milik.map((r) => (
                <form key={r.id} action={cabutPeran} className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2">
                  <input type="hidden" name="id" value={r.id} />
                  <span>
                    {namaPeran[r.role] ?? r.role}
                    {r.competition_id && ` · ${kompetisi.find((k) => k.id === r.competition_id)?.name ?? ""}`}
                  </span>
                  <button type="submit" className="min-h-11 rounded border border-gray-300 px-4 font-semibold text-merah">
                    Cabut
                  </button>
                </form>
              ))}
            </li>
          );
        })}
      </ul>
    </>
  );
}
