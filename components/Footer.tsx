import { site } from "@/lib/data";

export default function Footer() {
  const { whatsapp, email, alamat, instagram } = site.kontak;
  const kontak = [whatsapp, email, alamat, instagram].filter(Boolean);
  return (
    <footer className="bg-merah text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-8 px-5 py-12">
        <div>
          <p className="font-judul text-3xl font-extrabold uppercase">{site.nama}</p>
          <p>Diselenggarakan oleh {site.organisasi}</p>
        </div>
        {kontak.length > 0 && (
          <div>
            <p className="font-bold">Kontak</p>
            {kontak.map((k) => (
              <p key={k}>{k}</p>
            ))}
          </div>
        )}
      </div>
    </footer>
  );
}
