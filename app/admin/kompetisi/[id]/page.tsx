/* eslint-disable @next/next/no-img-element */
import InputGambar from "@/components/InputGambar";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { wajibStaf } from "@/lib/auth";
import { formatLaga, statusDaftar, urlMedia, type Kategori, type Kompetisi } from "@/lib/format";
import { hapusKompetisi, kelolaDokumen, simpanKompetisi, simpanPoster, tambahKategori, ubahKategori, unggahGambar } from "../actions";
import Pesan from "../Pesan";

const input = "w-full rounded border border-gray-300 bg-white px-3 py-3 font-normal";
const kotak = "mt-6 rounded-lg border border-gray-200 bg-white p-5";
const tombol = "rounded bg-merah px-6 py-3 font-bold text-white";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }> };

export default async function Page({ params, searchParams }: Props) {
  const { supabase, userId, superAdmin } = await wajibStaf();
  const { id } = await params;
  const { pesan } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  if (!superAdmin) {
    const izin = await supabase
      .from("user_roles").select("id")
      .eq("user_id", userId).eq("role", "event_admin").eq("competition_id", id);
    if (!izin.data?.length) redirect("/admin");
  }
  const [a, b] = await Promise.all([
    supabase.from("competitions").select("*").eq("id", id).maybeSingle(),
    supabase.from("categories").select("id,name,team_quota").eq("competition_id", id).order("name"),
  ]);
  if (!a.data) notFound();
  const sp = await supabase.from("sponsors").select("*").order("sort").order("created_at");
  const sponsor = (sp.data ?? []) as unknown as { id: string; name: string; kind?: string }[];
  const k = a.data as Kompetisi;
  const kategori = (b.data ?? []) as Kategori[];

  const isian = (label: string, name: keyof Kompetisi, type = "text", min?: number) => (
    <label className="font-semibold">
      {label}
      <input name={name} type={type} min={min} defaultValue={String(k[name] ?? "")} className={input} />
    </label>
  );
  const pilih = (label: string, name: keyof Kompetisi, opsi: string[]) => (
    <label className="font-semibold">
      {label}
      <select name={name} defaultValue={String(k[name] ?? "")} className={input}>
        <option value="">Belum ditentukan</option>
        {opsi.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <Link href="/admin/kompetisi" className="font-semibold text-merah">← Semua kompetisi</Link>
      <h1 className="mt-2 font-judul text-4xl font-extrabold uppercase">{k.name}</h1>
      <Pesan kode={pesan} />
      {k.is_published && (
        <Link href={`/tournaments/${k.slug}`} className="mt-3 inline-block font-semibold text-merah underline">
          Lihat halaman publik
        </Link>
      )}

      <form key={JSON.stringify(k)} action={simpanKompetisi} className={`${kotak} grid gap-4 sm:grid-cols-2`}>
        <input type="hidden" name="id" value={k.id} />
        {isian("Nama kompetisi", "name")}
        {isian("Alamat halaman (slug)", "slug")}
        {isian("Cabang olahraga", "sport")}
        {isian("Tingkat peserta", "participant_level")}
        <label className="font-semibold">
          Jenis turnamen (dokumen pemain)
          <select name="identity_doc" defaultValue={k.identity_doc ?? "kartu_pelajar"} className={input}>
            <option value="kartu_pelajar">Pelajar: unggah foto kartu pelajar</option>
            <option value="ktp">Umum: unggah foto KTP</option>
          </select>
        </label>
        {isian("Kuota tim", "team_quota", "number", 1)}
        <label className="font-semibold">
          Maksimal pemain per tim (10 sampai 30)
          <input name="max_players" type="number" required min={10} max={30} defaultValue={k.max_players ?? 15} className={input} />
        </label>
        <label className="font-semibold">
          Maksimal official per tim (0 sampai 10)
          <input name="max_officials" type="number" required min={0} max={10} defaultValue={k.max_officials ?? 3} className={input} />
        </label>
        {isian("Durasi (hari)", "duration_days", "number", 1)}
        {isian("Tanggal mulai", "start_date", "date")}
        {isian("Tanggal selesai", "end_date", "date")}
        <p className="text-sm text-gray-600 sm:col-span-2">
          Foto pemain dan foto kartu pelajar atau KTP dihapus permanen otomatis 7 hari setelah tanggal selesai. Pastikan tanggalnya benar.
        </p>
        {isian("Lokasi / venue", "venue")}
        {isian("Biaya pendaftaran (Rp, angka saja)", "registration_fee", "number", 0)}
        <label className="font-semibold">
          DP setengah biaya: pelunasan H- berapa hari?
          <input name="dp_days" type="number" min={0} max={60} defaultValue={k.dp_days ?? ""} placeholder="Kosongkan = tanpa DP" className={input} />
          <span className="block text-sm font-normal text-gray-600">Contoh: 7 artinya paling lambat 7 hari sebelum tanggal mulai. Isi juga tanggal mulai.</span>
        </label>
        {pilih("Status pendaftaran", "registration_status", statusDaftar)}
        {pilih("Format pertandingan", "match_format", formatLaga)}
        <label className="font-semibold">
          Tim lolos per grup (untuk grup lalu gugur)
          <select name="group_qualifiers" defaultValue={String(k.group_qualifiers ?? 2)} className={input}>
            <option value="2">2 tim lolos</option>
            <option value="1">1 tim lolos (juara grup saja)</option>
          </select>
        </label>
        {isian("Sponsor utama (naming rights)", "main_sponsor")}
        <label className="font-semibold">
          Status kompetisi
          <select name="status" defaultValue={k.status} className={input}>
            <option value="upcoming">Akan datang</option>
            <option value="ongoing">Berlangsung</option>
            <option value="finished">Selesai</option>
          </select>
        </label>
        <label className="font-semibold sm:col-span-2">
          Deskripsi
          <textarea name="description" rows={4} defaultValue={k.description ?? ""} className={input} />
        </label>
        <label className="font-semibold sm:col-span-2">
          Peraturan
          <textarea name="rules" rows={8} defaultValue={k.rules ?? ""} className={input} />
        </label>
        <label className="flex items-center gap-3 font-semibold sm:col-span-2">
          <input type="checkbox" name="is_published" defaultChecked={k.is_published} className="h-5 w-5" />
          Terbitkan (tampil untuk publik)
        </label>
        <button type="submit" className={`${tombol} sm:col-span-2`}>Simpan</button>
      </form>

      <div className="grid gap-x-6 sm:grid-cols-2">
        {([["kv", "KV potret 4:5", k.kv_path], ["logo", "Logo kompetisi", k.logo_path]] as const).map(([jenis, label, path]) => (
          <form key={jenis} action={unggahGambar} className={kotak}>
            <input type="hidden" name="id" value={k.id} />
            <input type="hidden" name="jenis" value={jenis} />
            <h2 className="font-bold">{label}</h2>
            {path && <img src={urlMedia(path)!} alt={label} className="mt-3 max-h-60 w-auto" />}
            <label className="mt-3 block text-sm">
              {jenis === "kv" ? "JPG, PNG, atau WebP. Otomatis diperkecil." : "JPG, PNG, atau WebP, maksimal 3 MB"}
              {jenis === "kv" ? <InputGambar required /> : <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required className="mt-2 block w-full" />}
            </label>
            <button type="submit" className={`${tombol} mt-4`}>Unggah</button>
          </form>
        ))}
      </div>

      <section className={kotak}>
        <h2 className="font-bold">Poster event ini</h2>
        <form action={unggahGambar} className="mt-3">
          <input type="hidden" name="id" value={k.id} />
          <input type="hidden" name="jenis" value="poster" />
          {k.poster_bg_path ? (
            <img src={urlMedia(k.poster_bg_path)!} alt="Latar poster" className="max-h-60 w-auto" />
          ) : (
            <p className="text-sm">Sekarang memakai desain standar.</p>
          )}
          <label className="mt-3 block text-sm">
            Latar poster sendiri, ukuran 1080 x 1350, tanpa tulisan, skor, dan logo tim
            <InputGambar required />
          </label>
          <button type="submit" className={`${tombol} mt-3`}>Unggah latar</button>
        </form>
        <form key={JSON.stringify([k.poster_light_text, k.poster_sponsor_ids, k.poster_bg_path])} action={simpanPoster} className="mt-5 space-y-3 border-t border-gray-200 pt-4">
          <input type="hidden" name="id" value={k.id} />
          <label className="flex items-center gap-3">
            <input type="checkbox" name="terang" defaultChecked={k.poster_light_text} className="h-5 w-5" />
            Latar saya gelap, pakai tulisan putih
          </label>
          {k.poster_bg_path && (
            <label className="flex items-center gap-3">
              <input type="checkbox" name="standar" className="h-5 w-5" /> Kembali ke desain standar (latar saya dihapus)
            </label>
          )}
          <fieldset>
            <legend className="font-semibold">Sponsor dan support di poster event ini</legend>
            <p className="text-sm text-gray-600">Tidak ada yang dicentang berarti semua logo tampil.</p>
            {sponsor.length === 0 && <p className="text-sm">Belum ada logo. Tambahkan lewat menu Sponsor.</p>}
            {sponsor.map((s) => (
              <label key={s.id} className="mt-1 flex items-center gap-3">
                <input type="checkbox" name="sponsor" value={s.id} defaultChecked={k.poster_sponsor_ids?.includes(s.id)} className="h-5 w-5" />
                {s.name} ({s.kind === "media" ? "media partner" : s.kind === "support" ? "support" : "sponsor"})
              </label>
            ))}
          </fieldset>
          <button type="submit" className={tombol}>Simpan pengaturan poster</button>
        </form>
      </section>

      <div className="grid gap-x-6 sm:grid-cols-2">
        {([
          ["peraturan", "Peraturan pertandingan (PDF)", k.rules_pdf_path],
          ["susunan", "File susunan pemain lama (sudah tidak dipakai)", k.lineup_pdf_path],
        ] as const).filter(([jenis, , path]) => jenis === "peraturan" || path).map(([jenis, label, path]) => (
          <div key={jenis} className={kotak}>
            <h2 className="font-bold">{label}</h2>
            {jenis === "susunan" ? (
              <p className="mt-2 text-sm">Sudah tidak tampil di halaman publik. Hapus file ini.</p>
            ) : (
              <form action={kelolaDokumen} className="mt-3">
                <input type="hidden" name="id" value={k.id} />
                <input type="hidden" name="jenis" value={jenis} />
                <label className="block text-sm">
                  PDF, maksimal 3 MB
                  <input type="file" name="file" accept="application/pdf" required className="mt-2 block w-full" />
                </label>
                <button type="submit" className={`${tombol} mt-4`}>Unggah</button>
              </form>
            )}
            {path && (
              <form action={kelolaDokumen} className="mt-3 flex flex-wrap items-center gap-3">
                <input type="hidden" name="id" value={k.id} />
                <input type="hidden" name="jenis" value={jenis} />
                <a href={urlMedia(path)!} target="_blank" rel="noreferrer" className="font-semibold underline">Lihat file</a>
                <button type="submit" name="aksi" value="hapus" className="min-h-11 rounded border border-gray-300 px-4 font-semibold text-merah">Hapus file</button>
              </form>
            )}
          </div>
        ))}
      </div>

      <section className={kotak}>
        <h2 className="font-bold">Kategori</h2>
        {kategori.map((c) => (
          <form key={`${c.id}-${c.name}-${c.team_quota}`} action={ubahKategori} className="mt-3 flex flex-wrap gap-2 border-b border-gray-100 pb-3">
            <input type="hidden" name="id" value={k.id} />
            <input type="hidden" name="kategori" value={c.id} />
            <input name="name" aria-label="Nama kategori" defaultValue={c.name} required className="min-w-0 flex-1 rounded border border-gray-300 px-3 py-2" />
            <input name="team_quota" aria-label="Kuota tim" type="number" min={1} defaultValue={c.team_quota ?? ""} placeholder="Kuota" className="w-24 rounded border border-gray-300 px-3 py-2" />
            <button type="submit" name="aksi" value="simpan" className="min-h-11 rounded border border-gray-300 px-4 font-semibold">Simpan</button>
            <button type="submit" name="aksi" value="hapus" className="min-h-11 rounded border border-gray-300 px-4 font-semibold text-merah">Hapus</button>
          </form>
        ))}
        <form action={tambahKategori} className="mt-4 flex flex-wrap gap-2">
          <input type="hidden" name="id" value={k.id} />
          <input name="name" aria-label="Kategori baru" placeholder="Kategori baru" required className="min-w-0 flex-1 rounded border border-gray-300 px-3 py-2" />
          <input name="team_quota" aria-label="Kuota tim kategori baru" type="number" min={1} placeholder="Kuota" className="w-24 rounded border border-gray-300 px-3 py-2" />
          <button type="submit" className={tombol}>Tambah</button>
        </form>
      </section>

      {superAdmin && (
        <form action={hapusKompetisi} className={kotak}>
          <input type="hidden" name="id" value={k.id} />
          <label className="flex items-center gap-3">
            <input type="checkbox" name="yakin" required className="h-5 w-5" />
            Saya yakin ingin menghapus kompetisi ini beserta kategorinya
          </label>
          <button type="submit" className="mt-4 rounded border-2 border-merah px-6 py-3 font-bold text-merah">Hapus kompetisi</button>
        </form>
      )}
    </>
  );
}
