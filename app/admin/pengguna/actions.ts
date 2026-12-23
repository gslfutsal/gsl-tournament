"use server";

import { redirect } from "next/navigation";
import { namaPeran, wajibSuperAdmin } from "@/lib/auth";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const kembali = (pesan: string): never => redirect(`/admin/pengguna?pesan=${pesan}`);

export async function beriPeran(form: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const user = String(form.get("user") ?? "");
  const role = String(form.get("role") ?? "");
  const komp = String(form.get("kompetisi") ?? "");

  if (!uuid.test(user) || !Object.hasOwn(namaPeran, role) || (komp && !uuid.test(komp))) kembali("tidakvalid");
  if (role === "event_admin" && !komp) kembali("perlukompetisi");

  const { error } = await supabase.from("user_roles").insert({
    user_id: user,
    role,
    competition_id: role === "super_admin" ? null : komp || null,
  });
  if (error) kembali(error.code === "23505" ? "sudahada" : "gagal");
  kembali("tersimpan");
}

export async function cabutPeran(form: FormData) {
  const { supabase } = await wajibSuperAdmin();
  const id = String(form.get("id") ?? "");
  if (!uuid.test(id)) kembali("tidakvalid");

  const { data, error } = await supabase.from("user_roles").delete().eq("id", id).select("id");
  if (error) kembali(error.message.includes("terakhir") ? "terakhir" : "gagal");
  if (!data?.length) kembali("gagal");
  kembali("dicabut");
}
