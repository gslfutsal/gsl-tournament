import { namaPeran, wajibSuperAdmin } from "@/lib/auth";

type Catatan = {
  id: number;
  actor: string | null;
  action: string;
  table_name: string;
  details: { role?: string; user_id?: string; name?: string } | null;
  created_at: string;
};
type Profil = { id: string; email: string | null };

const aksi: Record<string, string> = { EKSPOR: "Unduh", INSERT: "Menambah", UPDATE: "Mengubah", DELETE: "Menghapus" };
const objek: Record<string, string> = { competitions: "kompetisi", categories: "kategori", user_roles: "peran", registrations: "pendaftaran", bank_accounts: "rekening", matches: "pertandingan", sponsors: "sponsor", news: "berita", gallery: "foto dokumentasi", site_settings: "pengaturan situs", hero_slides: "foto beranda" };

export default async function Page() {
  const { supabase } = await wajibSuperAdmin();
  const [a, b] = await Promise.all([
    supabase.from("audit_logs").select("id,actor,action,table_name,details,created_at").order("id", { ascending: false }).limit(100),
    supabase.from("profiles").select("id,email"),
  ]);
  if (a.error || b.error) return <p>Data gagal dibaca. Pastikan file 03-fase3.sql sudah dijalankan.</p>;

  const catatan = (a.data ?? []) as Catatan[];
  const profil = (b.data ?? []) as Profil[];
  const email = (id?: string | null) => profil.find((p) => p.id === id)?.email;

  return (
    <>
      <h1 className="font-judul text-4xl font-extrabold uppercase">Catatan aktivitas</h1>
      <p className="mt-2 text-gray-700">100 aktivitas terbaru, waktu WIB.</p>
      {catatan.length === 0 && <p className="mt-6">Belum ada aktivitas.</p>}
      <ul className="mt-6 divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
        {catatan.map((c) => (
          <li key={c.id} className="p-4">
            <p className="font-semibold">
              {aksi[c.action] ?? c.action} {objek[c.table_name] ?? c.table_name}
              {c.details?.role && `: ${namaPeran[c.details.role] ?? c.details.role} untuk ${email(c.details.user_id) ?? "akun terhapus"}`}
              {c.details?.name && `: ${c.details.name}`}
            </p>
            <p className="text-sm text-gray-600">
              {new Date(c.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} · oleh {email(c.actor) ?? "SQL Editor atau sistem"}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
