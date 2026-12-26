const gambar = {
  kalender: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  lokasi: <><path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.800 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
  dokumen: <path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7" />,
};

export default function Ikon({ nama }: { nama: keyof typeof gambar }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fbeaea]">
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#b3121f" strokeWidth="2">
        {gambar[nama]}
      </svg>
    </span>
  );
}
