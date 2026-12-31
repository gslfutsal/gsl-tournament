"use server";

import { redirect } from "next/navigation";
import { createClient, supabaseSiap } from "@/lib/supabase/server";

export async function masuk(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!supabaseSiap || !email || email.length > 254 || !password || password.length > 128) {
    redirect("/login?gagal=1");
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/login?gagal=1");
  redirect("/admin");
}

export async function keluar() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
