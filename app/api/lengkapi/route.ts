import { periksaCaptcha } from "@/lib/captcha";

export const dynamic = "force-dynamic";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const isi = (await req.json().catch(() => null)) as { link?: unknown; token?: unknown } | null;
  const link = String(isi?.link ?? "");
  if (!uuid.test(link)) return Response.json({ galat: "Permintaan tidak valid." }, { status: 400 });
  const c = await periksaCaptcha(req, isi?.token);
  if (!c.db) return Response.json({ galat: c.galat }, { status: c.status });
  const r = await c.db.rpc("buka_lengkap", { token: link, ip: c.ip });
  if (r.error) return Response.json({ galat: r.error.message }, { status: 400 });
  const id = String(r.data);
  // Buang sisa unggahan dari percobaan yang gagal, supaya bisa diunggah ulang.
  const ada = await c.db.storage.from("pendaftaran").list(id, { limit: 1000 });
  const sisa = (ada.data ?? []).map((x: { name: string }) => x.name).filter((n: string) => /^(lunas|foto-|kartu-)/.test(n));
  if (sisa.length) await c.db.storage.from("pendaftaran").remove(sisa.map((n: string) => `${id}/${n}`));
  return Response.json({ id });
}
