/* eslint-disable @next/next/no-img-element */
// Lembar susunan pemain dan official untuk dicetak (A4) dan diserahkan saat Technical Meeting.
export type DataLembar = {
  nomor: string;
  kompetisi: string;
  kategori?: string;
  sekolah: string;
  tim: string;
  manajer: string;
  logo?: string;
  pemain: { nama: string; nomor: number | string; posisi: string; tempat: string; lahir: string; foto?: string }[];
  official: { nama: string; jabatan: string }[];
};

const tgl = (t: string) =>
  new Date(`${t}T00:00:00Z`).toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

export default function LembarPemain({ d }: { d: DataLembar }) {
  return (
    <div className="lembar">
      <div className="lembar-kepala">
        {d.logo && <img src={d.logo} alt="Logo tim" />}
        <div>
          <h2>Daftar susunan pemain dan official</h2>
          <p>{d.kompetisi}{d.kategori ? ` · ${d.kategori}` : ""}</p>
          <p><strong>{d.tim}</strong> · {d.sekolah}</p>
          <p>No. registrasi: <strong>{d.nomor}</strong> · Manajer: {d.manajer}</p>
        </div>
      </div>
      <table>
        <thead>
          <tr><th>No</th><th>Foto</th><th>Punggung</th><th>Nama pemain</th><th>Posisi</th><th>Tempat, tanggal lahir</th></tr>
        </thead>
        <tbody>
          {d.pemain.map((p, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{p.foto && <img src={p.foto} alt="" className="lembar-foto" />}</td>
              <td>{p.nomor}</td>
              <td>{p.nama}</td>
              <td>{p.posisi}</td>
              <td>{p.tempat}, {tgl(p.lahir)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table>
        <thead><tr><th>No</th><th>Nama official</th><th>Jabatan</th></tr></thead>
        <tbody>
          {d.official.length === 0 && <tr><td colSpan={3}>Tidak ada official.</td></tr>}
          {d.official.map((o, i) => <tr key={i}><td>{i + 1}</td><td>{o.nama}</td><td>{o.jabatan}</td></tr>)}
        </tbody>
      </table>
      <div className="lembar-ttd">
        <p>Manajer tim<br /><br /><br />({d.manajer})</p>
        <p>Panitia<br /><br /><br />(..............................)</p>
      </div>
      <p className="lembar-catatan">Pendaftaran sah setelah diverifikasi panitia.</p>
    </div>
  );
}
