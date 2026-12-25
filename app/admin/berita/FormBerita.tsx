import type { Berita } from "@/lib/konten";
import { simpanBerita } from "./actions";

const input = "mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2.5 font-normal";

export default function FormBerita({ b }: { b?: Berita }) {
  return (
    <form action={simpanBerita} className="mt-3 space-y-4">
      <input type="hidden" name="id" value={b?.id ?? ""} />
      <label className="block font-semibold">Judul<input name="title" required maxLength={150} defaultValue={b?.title} className={input} /></label>
      <label className="block font-semibold">Isi berita<textarea name="body" required rows={10} maxLength={20000} defaultValue={b?.body} className={input} /></label>
      <label className="block font-semibold">
        Foto sampul (boleh kosong, maksimal 3 MB){b?.cover_path && " · memilih foto baru akan mengganti yang lama"}
        <input type="file" name="file" accept="image/png,image/jpeg,image/webp" className="mt-2 block w-full font-normal" />
      </label>
      <label className="flex items-center gap-2 font-semibold">
        <input type="checkbox" name="terbit" defaultChecked={b?.is_published} className="h-5 w-5" /> Terbitkan (tampil untuk umum)
      </label>
      <button type="submit" className="rounded bg-merah px-6 py-3 font-bold text-white">Simpan</button>
    </form>
  );
}
