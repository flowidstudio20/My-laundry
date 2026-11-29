// Ilustrasi laundry digambar sendiri (SVG), warnanya dari palet biru toko.
// Dipakai sebagai gambar pendukung, jadi diberi aria-hidden; teks di sebelahnya yang membawa informasi.

type P = { className?: string };

const B = {
  putih: "#ffffff",
  muda: "#dbe8fb",
  sedang: "#7aabf0",
  biru: "#0b4da2",
  tua: "#083a7a",
  kuning: "#f2b233",
  abu: "#c9d6e8",
};

/** Mesin cuci dengan gelembung, tumpukan baju terlipat, dan gantungan. Untuk bagian atas beranda. */
export function IlustrasiHero({ className }: P) {
  return (
    <svg viewBox="0 0 360 320" className={className} aria-hidden fill="none">
      {/* lantai */}
      <ellipse cx="180" cy="296" rx="150" ry="14" fill={B.tua} opacity=".45" />
      {/* gantungan dan kemeja */}
      <path d="M262 20v14" stroke={B.muda} strokeWidth="4" strokeLinecap="round" />
      <path d="M262 34c-6 0-9 4-9 8" stroke={B.muda} strokeWidth="4" strokeLinecap="round" />
      <path d="M262 42 226 62h72z" stroke={B.muda} strokeWidth="4" strokeLinejoin="round" />
      <path d="M232 62h60l10 24-14 6v62h-52V92l-14-6z" fill={B.kuning} />
      <path d="M252 62l10 16 10-16" stroke={B.tua} strokeWidth="3" strokeLinejoin="round" opacity=".5" />
      <path d="M262 80v70" stroke={B.tua} strokeWidth="2" opacity=".35" />
      <circle cx="262" cy="96" r="2.5" fill={B.tua} opacity=".5" />
      <circle cx="262" cy="114" r="2.5" fill={B.tua} opacity=".5" />
      <circle cx="262" cy="132" r="2.5" fill={B.tua} opacity=".5" />
      {/* mesin cuci */}
      <rect x="40" y="96" width="170" height="196" rx="18" fill={B.putih} />
      <rect x="40" y="96" width="170" height="40" rx="18" fill={B.muda} />
      <rect x="40" y="118" width="170" height="18" fill={B.muda} />
      <circle cx="66" cy="116" r="7" fill={B.biru} />
      <circle cx="88" cy="116" r="7" fill={B.sedang} />
      <rect x="140" y="110" width="52" height="12" rx="6" fill={B.putih} />
      <rect x="144" y="113" width="22" height="6" rx="3" fill={B.kuning} />
      <circle cx="125" cy="210" r="62" fill={B.abu} />
      <circle cx="125" cy="210" r="52" fill={B.tua} />
      <clipPath id="pintu">
        <circle cx="125" cy="210" r="50" />
      </clipPath>
      <g clipPath="url(#pintu)">
        <path d="M70 214c18-10 34 6 55-2s36-10 55 2v50H70z" fill={B.sedang} />
        <path d="M70 226c20-8 38 8 58 0s34-8 52 2v40H70z" fill={B.biru} />
        <path d="M96 196c10-14 30-16 44-6" stroke={B.kuning} strokeWidth="10" strokeLinecap="round" />
        <path d="M112 232c12 6 28 4 36-6" stroke={B.putih} strokeWidth="9" strokeLinecap="round" opacity=".85" />
      </g>
      <path d="M92 184a44 44 0 0 1 30-22" stroke={B.putih} strokeWidth="6" strokeLinecap="round" opacity=".55" />
      {/* gelembung sabun */}
      <circle cx="30" cy="70" r="16" stroke={B.muda} strokeWidth="3" />
      <circle cx="25" cy="64" r="4" fill={B.putih} opacity=".8" />
      <circle cx="70" cy="44" r="10" stroke={B.muda} strokeWidth="3" />
      <circle cx="112" cy="66" r="7" stroke={B.muda} strokeWidth="3" />
      <circle cx="160" cy="34" r="12" stroke={B.muda} strokeWidth="3" />
      <circle cx="156" cy="30" r="3" fill={B.putih} opacity=".8" />
      <circle cx="200" cy="72" r="6" stroke={B.muda} strokeWidth="3" />
      {/* tumpukan baju terlipat */}
      <rect x="222" y="252" width="110" height="38" rx="8" fill={B.putih} />
      <rect x="222" y="268" width="110" height="6" fill={B.muda} />
      <rect x="230" y="218" width="96" height="34" rx="8" fill={B.sedang} />
      <rect x="230" y="232" width="96" height="6" fill={B.biru} opacity=".5" />
      <rect x="240" y="188" width="78" height="30" rx="8" fill={B.muda} />
      <rect x="240" y="200" width="78" height="5" fill={B.sedang} />
      <path d="M252 182c8-8 22-8 30 0" stroke={B.putih} strokeWidth="3" strokeLinecap="round" opacity=".7" />
      <path d="M296 176c4-6 12-6 16 0" stroke={B.putih} strokeWidth="3" strokeLinecap="round" opacity=".7" />
    </svg>
  );
}

/** Motor kurir dengan keranjang cucian, untuk bagian antar-jemput. */
export function IlustrasiAntar({ className }: P) {
  return (
    <svg viewBox="0 0 240 160" className={className} aria-hidden fill="none">
      <ellipse cx="120" cy="146" rx="100" ry="8" fill={B.sedang} opacity=".35" />
      <path d="M6 70h40M14 86h30M22 102h22" stroke={B.sedang} strokeWidth="4" strokeLinecap="round" />
      <circle cx="70" cy="122" r="22" fill={B.tua} />
      <circle cx="70" cy="122" r="9" fill={B.muda} />
      <circle cx="184" cy="122" r="22" fill={B.tua} />
      <circle cx="184" cy="122" r="9" fill={B.muda} />
      <path d="M58 116h40l22-30h40l18 30h12" stroke={B.biru} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M96 92h66c6 0 10 4 10 10v8H90v-12c0-3 3-6 6-6" fill={B.biru} />
      <path d="M170 86l16-26h14" stroke={B.tua} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="110" y="70" width="36" height="12" rx="6" fill={B.tua} />
      {/* keranjang cucian */}
      <path d="M44 56h56l-6 44H50z" fill={B.kuning} />
      <path d="M50 66h44M52 78h40M54 90h36" stroke={B.tua} strokeWidth="2.5" opacity=".35" />
      <path d="M52 56c4-14 16-18 22-10 6-10 20-6 22 10" fill={B.putih} />
      <path d="M60 56c2-6 8-8 12-4" stroke={B.sedang} strokeWidth="3" strokeLinecap="round" />
      <circle cx="104" cy="28" r="8" stroke={B.sedang} strokeWidth="3" />
      <circle cx="124" cy="14" r="5" stroke={B.sedang} strokeWidth="3" />
    </svg>
  );
}

/** Ilustrasi per tahap cucian untuk halaman status. */
export function IlustrasiTahap({ tahap, className }: P & { tahap: "diterima" | "dicuci" | "disetrika" | "siap" | "selesai" | "batal" }) {
  if (tahap === "dicuci") {
    return (
      <svg viewBox="0 0 120 120" className={className} aria-hidden fill="none">
        <rect x="22" y="18" width="76" height="92" rx="12" fill={B.putih} />
        <rect x="22" y="18" width="76" height="20" rx="10" fill={B.muda} />
        <circle cx="36" cy="28" r="4" fill={B.biru} />
        <circle cx="60" cy="72" r="28" fill={B.tua} />
        <path d="M34 76c8-6 16 4 26-1s18-6 26 1v20H34z" fill={B.sedang} />
        <path d="M48 64c6-6 16-6 22 0" stroke={B.kuning} strokeWidth="6" strokeLinecap="round" />
        <circle cx="104" cy="22" r="7" stroke={B.putih} strokeWidth="2.5" />
        <circle cx="12" cy="44" r="5" stroke={B.putih} strokeWidth="2.5" />
      </svg>
    );
  }
  if (tahap === "disetrika") {
    return (
      <svg viewBox="0 0 120 120" className={className} aria-hidden fill="none">
        <rect x="10" y="84" width="100" height="18" rx="6" fill={B.muda} />
        <path d="M30 78c0-22 16-38 44-38h22v38z" fill={B.putih} />
        <path d="M30 78h66v8H30z" fill={B.sedang} />
        <path d="M58 40c0-10 8-16 18-16h14" stroke={B.putih} strokeWidth="7" strokeLinecap="round" />
        <circle cx="80" cy="60" r="5" fill={B.kuning} />
        <path d="M18 34c4-6 0-10 4-16M32 28c4-6 0-10 4-16" stroke={B.putih} strokeWidth="3" strokeLinecap="round" opacity=".8" />
      </svg>
    );
  }
  if (tahap === "siap" || tahap === "selesai") {
    return (
      <svg viewBox="0 0 120 120" className={className} aria-hidden fill="none">
        <rect x="16" y="78" width="88" height="26" rx="7" fill={tahap === "siap" ? B.tua : B.putih} opacity={tahap === "siap" ? 0.25 : 1} />
        <rect x="22" y="54" width="76" height="26" rx="7" fill={B.putih} />
        <rect x="22" y="64" width="76" height="5" fill={B.muda} />
        <rect x="28" y="32" width="64" height="24" rx="7" fill={tahap === "siap" ? B.putih : B.sedang} />
        <circle cx="94" cy="28" r="16" fill={B.putih} />
        <path d="m86 28 6 6 10-12" stroke={tahap === "siap" ? B.tua : B.biru} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (tahap === "batal") {
    return (
      <svg viewBox="0 0 120 120" className={className} aria-hidden fill="none">
        <circle cx="60" cy="60" r="38" fill={B.putih} opacity=".9" />
        <path d="M46 46l28 28M74 46 46 74" stroke={B.tua} strokeWidth="8" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden fill="none">
      <path d="M24 46h72l-8 60H32z" fill={B.kuning} />
      <path d="M30 60h60M32 74h56M34 88h52" stroke={B.tua} strokeWidth="3" opacity=".3" />
      <path d="M30 46c4-18 18-22 26-12 8-12 26-8 30 12" fill={B.putih} />
      <path d="M44 44c2-8 10-10 14-4" stroke={B.sedang} strokeWidth="4" strokeLinecap="round" />
      <circle cx="98" cy="22" r="8" stroke={B.putih} strokeWidth="3" />
      <circle cx="16" cy="30" r="5" stroke={B.putih} strokeWidth="3" />
    </svg>
  );
}

/** Kaca pembesar di atas struk, untuk halaman cek status. */
export function IlustrasiCek({ className }: P) {
  return (
    <svg viewBox="0 0 160 140" className={className} aria-hidden fill="none">
      <path d="M28 10h76v112l-9-6-10 6-9-6-10 6-9-6-10 6-9-6-10 6z" fill={B.putih} stroke={B.abu} strokeWidth="2" />
      <path d="M40 30h52M40 44h40M40 58h48M40 72h30" stroke={B.sedang} strokeWidth="5" strokeLinecap="round" />
      <path d="M40 92h24" stroke={B.biru} strokeWidth="6" strokeLinecap="round" />
      <circle cx="108" cy="78" r="26" fill={B.muda} fillOpacity=".7" stroke={B.biru} strokeWidth="8" />
      <path d="m127 97 20 20" stroke={B.tua} strokeWidth="11" strokeLinecap="round" />
      <path d="M96 68a14 14 0 0 1 10-6" stroke={B.putih} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
