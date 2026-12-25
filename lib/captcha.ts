import { createClient } from "@supabase/supabase-js";

// Hanya dipakai di server. Kunci rahasia tidak pernah dikirim ke browser.
export async function periksaCaptcha(req: Request, token: unknown) {
  const rahasia = process.env.TURNSTILE_SECRET_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci = process.env.SUPABASE_SECRET_KEY;
  if (!rahasia || !url || !kunci) return { galat: "Layanan belum dikonfigurasi. Hubungi panitia.", status: 503 };
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "tidak-diketahui";
  if (typeof token !== "string" || !token || token.length > 2048) return { galat: "Selesaikan verifikasi CAPTCHA dulu.", status: 400 };
  const cek = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: rahasia, response: token, remoteip: ip }),
  })
    .then((r) => r.json() as Promise<{ success?: boolean }>)
    .catch(() => null);
  if (!cek?.success) return { galat: "Verifikasi CAPTCHA gagal. Coba lagi.", status: 400 };
  return { ip, db: createClient(url, kunci, { auth: { persistSession: false } }) };
}
