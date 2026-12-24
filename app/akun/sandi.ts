"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function gantiSandi(f: FormData) {
  const baru = String(f.get("baru") ?? "");
  if (baru.length < 8 || baru.length > 72 || baru !== String(f.get("ulang") ?? "")) redirect("/akun?sandi=salah");
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  const { error } = await supabase.auth.updateUser({ password: baru });
  redirect(error ? "/akun?sandi=gagal" : "/akun?sandi=ok");
}
