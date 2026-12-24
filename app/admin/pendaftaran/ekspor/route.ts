/* eslint-disable @typescript-eslint/no-explicit-any */
import { wajibStaf } from "@/lib/auth";
import { buatXlsx } from "@/lib/xlsx";

export const dynamic = "force-dynamic";

// Supabase membatasi 1000 baris per permintaan, jadi dibaca bertahap.
async function semua(ambil: (dari: number, sampai: number) => PromiseLike<{ data: any; error: unknown }>) {
  const hasil: any[] = [];
  for (let i = 0; ; i += 1000) {
    const r = await ambil(i, i + 999);
    if (r.error) throw new Error("Data gagal dibaca.");
    hasil.push(...((r.data ?? []) as any[]));
    if ((r.data ?? []).length < 1000) return hasil;
  }
}

export async function GET() {
  const { supabase, peran } = await wajibStaf();
  if (!peran.some((p) => ["super_admin", "registration_admin", "event_admin"].includes(p))) {
    return new Response("Tidak punya akses.", { status: 403 });
  }
  const [tim, pemain, official] = await Promise.all([
    semua((a, b) => supabase.from("registrations").select("*,competitions(name),categories(name)").neq("status", "draf").order("submitted_at").order("id").range(a, b)),
    semua((a, b) => supabase.from("players").select("*").order("registration_id").order("idx").range(a, b)),
    semua((a, b) => supabase.from("officials").select("*").order("registration_id").order("id").range(a, b)),
  ]);
  // Dicatat di Catatan Aktivitas; unduhan dibatalkan kalau pencatatan gagal.
  const catat = await supabase.rpc("catat_ekspor");
  if (catat.error) return new Response("Jalankan 08-tambahan.sql di Supabase lebih dulu.", { status: 500 });

  const peta = new Map<string, any>(tim.map((r: any) => [r.id, r]));
  const urut = (baris: any[]) => tim.flatMap((r: any) => baris.filter((x: any) => x.registration_id === r.id));
  const file = buatXlsx([
    {
      nama: "Tim",
      lebar: [16, 28, 16, 26, 22, 24, 18, 28, 14, 14, 12, 20],
      baris: [
        ["No. Registrasi", "Kompetisi", "Kategori", "Sekolah", "Tim", "Manajer", "WhatsApp", "Email", "Status", "Pembayaran", "Biaya", "Tanggal daftar"],
        ...tim.map((r: any) => [r.reg_no, r.competitions?.name ?? "", r.categories?.name ?? "", r.school, r.team, r.manager_name, r.manager_wa, r.manager_email, r.status, r.payment_status, Number(r.fee ?? 0),
          r.submitted_at ? new Date(r.submitted_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : ""]),
      ],
    },
    {
      nama: "Pemain",
      lebar: [16, 22, 26, 8, 8, 28, 10, 20, 14],
      baris: [
        ["No. Registrasi", "Tim", "Sekolah", "Urut", "No. Punggung", "Nama Pemain", "Posisi", "Tempat Lahir", "Tanggal Lahir"],
        ...urut(pemain).map((p: any) => {
          const r = peta.get(p.registration_id);
          return [r.reg_no, r.team, r.school, p.idx, p.number, p.name, p.position, p.birth_place, p.birth_date];
        }),
      ],
    },
    {
      nama: "Official",
      lebar: [16, 22, 26, 28, 20, 18],
      baris: [
        ["No. Registrasi", "Tim", "Sekolah", "Nama Official", "Jabatan", "WhatsApp"],
        ...urut(official).map((o: any) => {
          const r = peta.get(o.registration_id);
          return [r.reg_no, r.team, r.school, o.name, o.role, o.wa];
        }),
      ],
    },
  ]);
  const tanggal = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="pendaftar-gsl-${tanggal}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
