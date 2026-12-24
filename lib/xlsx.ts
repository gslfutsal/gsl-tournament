// Pembuat file Excel (.xlsx) sederhana tanpa paket tambahan.
export type Lembar = { nama: string; lebar: number[]; baris: (string | number)[][] };

const tabel = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (b: Uint8Array) => {
  let c = 0xffffffff;
  for (const x of b) c = tabel[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

function zip(file: [string, string][]) {
  const lokal: Buffer[] = [];
  const pusat: Buffer[] = [];
  let posisi = 0;
  for (const [nama, teks] of file) {
    const n = Buffer.from(nama);
    const isi = Buffer.from(teks, "utf8");
    const crc = crc32(isi);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(0x21, 12);
    h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(isi.length, 18);
    h.writeUInt32LE(isi.length, 22);
    h.writeUInt16LE(n.length, 26);
    const p = Buffer.alloc(46);
    p.writeUInt32LE(0x02014b50, 0);
    p.writeUInt16LE(20, 4);
    p.writeUInt16LE(20, 6);
    p.writeUInt16LE(0x21, 14);
    p.writeUInt32LE(crc, 16);
    p.writeUInt32LE(isi.length, 20);
    p.writeUInt32LE(isi.length, 24);
    p.writeUInt16LE(n.length, 28);
    p.writeUInt32LE(posisi, 42);
    lokal.push(h, n, isi);
    pusat.push(p, n);
    posisi += 30 + n.length + isi.length;
  }
  const daftar = Buffer.concat(pusat);
  const akhir = Buffer.alloc(22);
  akhir.writeUInt32LE(0x06054b50, 0);
  akhir.writeUInt16LE(file.length, 8);
  akhir.writeUInt16LE(file.length, 10);
  akhir.writeUInt32LE(daftar.length, 12);
  akhir.writeUInt32LE(posisi, 16);
  return Buffer.concat([...lokal, daftar, akhir]);
}

const aman = (t: string) =>
  t.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const kolom = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : kolom(Math.floor(i / 26) - 1) + kolom(i % 26));

// Teks selalu disimpan sebagai teks (bukan rumus), jadi isian peserta tidak bisa menjalankan rumus Excel.
function sheet(l: Lembar) {
  const cols = l.lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("");
  const rows = l.baris
    .map((b, r) => {
      const sel = b
        .map((v, c) => {
          const ref = `${kolom(c)}${r + 1}`;
          const gaya = r === 0 ? ' s="1"' : "";
          return typeof v === "number"
            ? `<c r="${ref}"${gaya}><v>${v}</v></c>`
            : `<c r="${ref}"${gaya} t="inlineStr"><is><t xml:space="preserve">${aman(v)}</t></is></c>`;
        })
        .join("");
      return `<row r="${r + 1}">${sel}</row>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${rows}</sheetData></worksheet>`;
}

export function buatXlsx(lembar: Lembar[]) {
  const x = '<?xml version="1.0" encoding="UTF-8"?>';
  const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const tipe = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  return zip([
    ["[Content_Types].xml", `${x}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${tipe}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${tipe}.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${tipe}.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${x}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${x}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${rel}"><sheets>${lembar.map((l, i) => `<sheet name="${aman(l.nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${x}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${lembar.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `${x}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...lembar.map((l, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheet(l)]),
  ]);
}
