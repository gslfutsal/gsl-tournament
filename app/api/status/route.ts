import { periksaCaptcha } from "@/lib/captcha";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const isi = (await req.json().catch(() => null)) as { nomor?: unknown; wa?: unknown; token?: unknown } | null;
  const nomor = String(isi?.nomor ?? "").slice(0, 20);
  const wa = String(isi?.wa ?? "").slice(0, 20);
  if (!nomor || !wa) return Response.json({ galat: "Isi nomor registrasi dan WhatsApp." }, { status: 400 });
  const c = await periksaCaptcha(req, isi?.token);
  if (!c.db) return Response.json({ galat: c.galat }, { status: c.status });
  const r = await c.db.rpc("cek_status_server", { nomor, wa, ip: c.ip });
  if (r.error) return Response.json({ galat: r.error.message }, { status: 400 });
  return Response.json({ hasil: r.data }, { headers: { "Cache-Control": "no-store" } });
}
