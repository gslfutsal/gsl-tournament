"use client";

export default function TombolCetak() {
  return (
    <button type="button" onClick={() => window.print()} className="tanpa-cetak rounded bg-merah px-6 py-3 font-bold text-white">
      Cetak / simpan PDF
    </button>
  );
}
