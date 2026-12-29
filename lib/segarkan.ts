"use server";

import { revalidatePath } from "next/cache";
import { wajibMedia } from "@/lib/media";

// Dipanggil setelah unggah foto dari browser, supaya halaman umum langsung memakai data terbaru.
export async function segarkanHalamanUmum() {
  await wajibMedia();
  revalidatePath("/", "layout");
}
