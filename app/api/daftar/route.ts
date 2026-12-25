import { periksaCaptcha } from "@/lib/captcha";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const isi = (await req.json().catch(() => null)) as { comp?: unknown; token?: unknown } | null;
  const comp = String(isi?.comp ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(comp)) return Response.json({ galat: "Permintaan tidak valid." }, { status: 400 });
  const c = await periksaCaptcha(req, isi?.token);
  if (!c.db) return Response.json({ galat: c.galat }, { status: c.status });
  const r = await c.db.rpc("mulai_pendaftaran_server", { comp, ip: c.ip });
  if (r.error) return Response.json({ galat: r.error.message }, { status: 400 });
  return Response.json({ id: r.data });
}
