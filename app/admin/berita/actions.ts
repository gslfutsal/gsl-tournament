"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { unggahSitus, wajibMedia } from "@/lib/media";

const uuid = /^[0-9a-f-]{36}$/i;
function ke(path: string, pesan: string): never {
  revalidatePath("/", "layout"); // halaman umum langsung memakai data terbaru
  redirect(`${path}?pesan=${encodeURIComponent(pesan)}`);
}

export async function simpanBerita(f: FormData) {
  const { supabase } = await wajibMedia();
  const id = String(f.get("id") ?? "");
  const lamaId = uuid.test(id) ? id : null;
  const halaman = lamaId ? `/admin/berita/${lamaId}` : "/admin/berita";
  const title = String(f.get("title") ?? "").trim();
  const body = String(f.get("body") ?? "").replace(/\r\n/g, "\n").trim();
  const terbit = f.get("terbit") === "on";
  if (title.length < 3 || title.length > 150 || !body || body.length > 20000) ke(halaman, "Isi judul (3-150 huruf) dan isi berita.");

  type Lama = { cover_path: string | null; published_at: string | null };
  let lama = null as Lama | null;
  if (lamaId) {
    const r = await supabase.from("news").select("cover_path,published_at").eq("id", lamaId).maybeSingle();
    lama = r.data as unknown as Lama | null;
    if (!lama) ke("/admin/berita", "Berita tidak ditemukan.");
  }
  let cover = lama?.cover_path ?? null;
  const file = f.get("file");
  if (file instanceof File && file.size > 0) {
    const u = await unggahSitus(supabase, "berita", file);
    if (!u.path) ke(halaman, u.galat!);
    cover = u.path!;
  }
  const data = {
    title, body, cover_path: cover, is_published: terbit,
    published_at: terbit ? (lama?.published_at ?? new Date().toISOString()) : (lama?.published_at ?? null),
  };
  const r = lamaId
    ? await supabase.from("news").update(data).eq("id", lamaId).select("id")
    : await supabase.from("news").insert(data).select("id");
  if (r.error || !r.data?.length) {
    if (cover && cover !== lama?.cover_path) await supabase.storage.from("media").remove([cover]);
    ke(halaman, "Gagal menyimpan.");
  }
  if (lama?.cover_path && cover !== lama.cover_path) await supabase.storage.from("media").remove([lama.cover_path]);
  ke("/admin/berita", terbit ? "Berita tersimpan dan terbit." : "Berita tersimpan sebagai draf.");
}

export async function hapusBerita(f: FormData) {
  const { supabase } = await wajibMedia();
  const id = String(f.get("id") ?? "");
  if (!uuid.test(id) || f.get("yakin") !== "on") ke("/admin/berita", "Tidak ada yang dihapus.");
  const r = await supabase.from("news").delete().eq("id", id).select("cover_path");
  const path = (r.data as { cover_path: string | null }[] | null)?.[0]?.cover_path;
  if (path) await supabase.storage.from("media").remove([path]);
  ke("/admin/berita", r.data?.length ? "Berita dihapus." : "Gagal menghapus.");
}
