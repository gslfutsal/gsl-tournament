/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DataLembar } from "@/components/LembarPemain";
import type { createClient } from "@/lib/supabase/server";

// Membaca data lembar dari database. Hak akses tetap dijaga RLS.
export async function bacaLembar(supabase: Awaited<ReturnType<typeof createClient>>, id: string, manajer?: string): Promise<DataLembar | null> {
  let q = supabase.from("registrations").select("*,competitions(name),categories(name)").eq("id", id).neq("status", "draf");
  if (manajer) q = q.eq("manager_user_id", manajer);
  const a: any = await q.maybeSingle();
  const r: any = a.data;
  if (!r) return null;
  const [b, c] = await Promise.all([
    supabase.from("players").select("*").eq("registration_id", id).order("idx"),
    supabase.from("officials").select("*").eq("registration_id", id),
  ]);
  if (b.error || c.error) return null;
  const tautan = async (path: string) =>
    (await supabase.storage.from("pendaftaran").createSignedUrl(path, 600)).data?.signedUrl;
  return {
    nomor: r.reg_no,
    kompetisi: r.competitions?.name ?? "",
    kategori: r.categories?.name,
    sekolah: r.school,
    tim: r.team,
    manajer: r.manager_name,
    logo: await tautan(r.logo_file ?? `${id}/logo.jpg`),
    pemain: await Promise.all(
      ((b.data ?? []) as any[]).map(async (p: any) => ({
        nama: p.name, nomor: p.number, posisi: p.position, tempat: p.birth_place, lahir: p.birth_date,
        foto: await tautan(p.foto_path),
      })),
    ),
    official: ((c.data ?? []) as any[]).map((o: any) => ({ nama: o.name, jabatan: o.role })),
  };
}
