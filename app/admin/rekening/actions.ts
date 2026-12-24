"use server";

import { redirect } from "next/navigation";
import { wajibStaf } from "@/lib/auth";

export async function tambahRekening(f: FormData) {
  const { supabase } = await wajibStaf();
  const teks = (n: string, max: number) => String(f.get(n) ?? "").trim().slice(0, max);
  const data = {
    bank_name: teks("bank_name", 60),
    account_number: teks("account_number", 25).replace(/[\s.-]/g, ""),
    account_holder: teks("account_holder", 100),
  };
  if (!data.bank_name || !data.account_holder) redirect("/admin/rekening?gagal=1");
  const { error } = await supabase.from("bank_accounts").insert(data);
  redirect(error ? "/admin/rekening?gagal=1" : "/admin/rekening");
}

export async function hapusRekening(f: FormData) {
  const { supabase } = await wajibStaf();
  await supabase.from("bank_accounts").delete().eq("id", String(f.get("id") ?? ""));
  redirect("/admin/rekening");
}
