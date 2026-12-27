/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";

type Props = { label: string; name: string; wajib?: boolean; keterangan?: string; tombol?: string };

// Kotak unggah foto: seluruh kotak bisa diketuk, lalu menampilkan pratinjau.
export default function InputFoto({ label, name, wajib = true, keterangan, tombol = "Tambah foto" }: Props) {
  const [url, setUrl] = useState("");
  const [nama, setNama] = useState("");
  const [kurang, setKurang] = useState(false);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const warna = nama ? "border-green-700 bg-green-50" : kurang ? "border-merah bg-red-50" : "border-gray-400 bg-gray-50";

  return (
    <div className="min-w-0">
      <p className="font-semibold">{label}</p>
      <label className={`relative mt-1 flex min-h-24 cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed p-3 focus-within:ring-2 focus-within:ring-merah ${warna}`}>
        {url ? (
          <img src={url} alt="" className="h-20 w-16 shrink-0 rounded bg-white object-contain" />
        ) : (
          <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-merah text-3xl font-bold leading-none text-white">+</span>
        )}
        <span className="min-w-0">
          <span className="block font-bold text-merah">{nama ? "Ganti foto" : tombol}</span>
          <span className="block truncate text-sm font-normal text-gray-600">
            {nama ? `✓ Sudah dipilih: ${nama}` : keterangan ?? "Ketuk di sini, pilih dari galeri atau kamera"}
          </span>
        </span>
        <input
          name={name}
          type="file"
          accept="image/*"
          required={wajib}
          aria-label={label}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          onInvalid={() => setKurang(true)}
          onChange={(e: { target: HTMLInputElement }) => {
            const file = e.target.files?.[0];
            setNama(file?.name ?? "");
            setUrl(file ? URL.createObjectURL(file) : "");
            setKurang(false);
          }}
        />
      </label>
    </div>
  );
}
