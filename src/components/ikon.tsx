// Ikon digambar sendiri dengan isi padat (bukan garis tipis), cocok dibaca di layar HP kecil.
type P = { className?: string };
const dasar = (className?: string) => ({
  viewBox: "0 0 24 24",
  className: className ?? "size-6",
  fill: "currentColor",
  "aria-hidden": true as const,
});

export const IkonRumah = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M12 3 2.5 11h2.7v9.5h5.3v-6h3v6h5.3V11h2.7z" />
  </svg>
);

export const IkonNota = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M5 2h14v20l-2.3-1.6L14.3 22 12 20.4 9.7 22l-2.4-1.6L5 22zm3 5v2h8V7zm0 4v2h8v-2zm0 4v2h5v-2z" />
  </svg>
);

export const IkonMesin = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2m1.5 2.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2m3 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2M12 8a6 6 0 1 0 0 12 6 6 0 0 0 0-12m-3.6 6.3c1.2-.9 2.4-.9 3.6 0s2.4.9 3.6 0a3.8 3.8 0 0 1-7.2 0" />
  </svg>
);

export const IkonOrang = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M9 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-7 9c0-3.6 3.1-6.5 7-6.5s7 2.9 7 6.5zm14.5-9.2a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6M18 20.5h4c0-3-2.3-5.4-5.4-5.7A8 8 0 0 1 18 20.5" />
  </svg>
);

export const IkonMenu = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M3 5h18v3H3zm0 5.5h18v3H3zM3 16h18v3H3z" />
  </svg>
);

export const IkonTambah = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M10.5 3h3v7.5H21v3h-7.5V21h-3v-7.5H3v-3h7.5z" />
  </svg>
);

export const IkonCetak = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M6 2h12v5H6zM4 8h16a2 2 0 0 1 2 2v7h-4v5H6v-5H2v-7a2 2 0 0 1 2-2m4 7v5h8v-5z" />
  </svg>
);

export const IkonWa = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M12 2a10 10 0 0 0-8.6 15l-1.4 5 5.2-1.4A10 10 0 1 0 12 2m5.4 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .3-3.4-.7-2.9-1.2-4.7-4.1-4.8-4.3s-1.2-1.5-1.2-2.9 .7-2 1-2.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.2.1-.3.3-.1.6a8 8 0 0 0 1.5 1.8 7 7 0 0 0 2.1 1.3c.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.1.1.6-.1 1.2" />
  </svg>
);

export const IkonKembali = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M10.5 4 2.5 12l8 8 2.1-2.1L8.2 13.5H21.5v-3H8.2l4.4-4.4z" />
  </svg>
);

export const IkonScan = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M3 3h7v3H6v4H3zm11 0h7v7h-3V6h-4zM3 14h3v4h4v3H3zm15 0h3v7h-7v-3h4zM7 10.5h10v3H7z" />
  </svg>
);

export const IkonGrafik = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M3 3h2v16h16v2H3zm4 9h3v6H7zm5-5h3v11h-3zm5 3h3v8h-3z" />
  </svg>
);

export const IkonTag = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M3 3h8.6l9.7 9.7a1.5 1.5 0 0 1 0 2.1l-6.5 6.5a1.5 1.5 0 0 1-2.1 0L3 11.6zm4.5 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3" />
  </svg>
);

export const IkonToko = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M4 3h16l2 6c0 1.7-1.3 3-3 3a3 3 0 0 1-2.5-1.3A3 3 0 0 1 14 12a3 3 0 0 1-2-.8 3 3 0 0 1-2 .8 3 3 0 0 1-2.5-1.3A3 3 0 0 1 5 12c-1.7 0-3-1.3-3-3zm0 10.5c.3.1.7.1 1 .1V21h6v-5h2v5h6v-7.4c.3 0 .7 0 1-.1V22H4z" />
  </svg>
);
