// Ikon layanan laundry, bentuk padat seperti ikon aplikasi admin.
type P = { className?: string };
const dasar = (className?: string) => ({
  viewBox: "0 0 24 24",
  className: className ?? "size-6",
  fill: "currentColor",
  "aria-hidden": true as const,
});

export const IkonKaos = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M8.5 3 3 6l2 4.5 2-1V21h10V9.5l2 1L21 6l-5.5-3c-.6 1.4-2 2.3-3.5 2.3S9.1 4.4 8.5 3" />
  </svg>
);

export const IkonSetrika = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M9 6h9a2 2 0 0 1 2 2v8H3c0-5.5 2.7-9 6-9.9zM8 6V5a2 2 0 0 1 2-2h7v2h-7v1zM2 18h20v2H2z" />
  </svg>
);

export const IkonLipat = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M4 15h16a2 2 0 0 1 2 2v3H2v-3a2 2 0 0 1 2-2m1-5h14a2 2 0 0 1 2 2v1.5H3V12a2 2 0 0 1 2-2m2-5h10a2 2 0 0 1 2 2v1.5H5V7a2 2 0 0 1 2-2" />
  </svg>
);

export const IkonKasur = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M2 5h2v7h16a2 2 0 0 1 2 2v6h-2v-2H4v2H2zm4 2.5A2.5 2.5 0 0 1 8.5 5h2A2.5 2.5 0 0 1 13 7.5V11H6z" />
  </svg>
);

export const IkonSelimut = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M4 4h16a1 1 0 0 1 1 1v12c0 2-1.5 3-3 3H6c-1.7 0-3-1.3-3-3V5a1 1 0 0 1 1-1m2 3v2h12V7zm0 4v2h12v-2z" />
  </svg>
);

export const IkonJaket = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M9 2h6l1 2 4 2v15h-4v-8h-1v9H9v-9H8v8H4V6l4-2zm3 3-1.5 4L12 21l1.5-12z" />
  </svg>
);

export const IkonBoneka = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M6.5 3a2.5 2.5 0 0 1 2.3 1.6A6 6 0 0 1 12 4a6 6 0 0 1 3.2.6 2.5 2.5 0 1 1 3.2 3.2A6 6 0 0 1 12 16a6 6 0 0 1-6.4-8.2A2.5 2.5 0 0 1 6.5 3M10 9a1 1 0 1 0 0 2 1 1 0 0 0 0-2m4 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2m-2 3c-.8 0-1.5.4-1.5 1h3c0-.6-.7-1-1.5-1M7 16.5a7.5 7.5 0 0 0 10 0l1 4.5H6z" />
  </svg>
);

export const IkonKilat = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20m1 4h-2v7l5 3 1-1.7-4-2.3z" />
  </svg>
);

export const IkonMotor = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M14 5h3l2.5 6A4 4 0 1 1 15 15h-3.2A4 4 0 1 1 7 10.1L9 8h4l1.5 3h1.7l-1.8-4H14zM5 13a2 2 0 1 0 0 4 2 2 0 0 0 0-4m14 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4" />
  </svg>
);

export const IkonTetes = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M12 2s7 7.6 7 12.5A7 7 0 0 1 5 14.5C5 9.6 12 2 12 2m-3.5 12.5A3.5 3.5 0 0 0 12 18v-2a1.5 1.5 0 0 1-1.5-1.5z" />
  </svg>
);

export const IkonDompet = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M4 5h14v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2m0 2v1h12V7zm12 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3" />
  </svg>
);

export const IkonPin = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7m0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6" />
  </svg>
);

export const IkonJam = IkonKilat;

export const IkonStempel = ({ className }: P) => (
  <svg {...dasar(className)}>
    <path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20m4.3 6.3-5.8 5.8-2.8-2.8-1.4 1.4 4.2 4.2 7.2-7.2z" />
  </svg>
);

/** Pilih ikon dari nama layanan. Layanan baru tanpa kata kunci cocok memakai ikon kaos. */
export function IkonLayanan({ nama, className }: { nama: string; className?: string }) {
  const n = nama.toLowerCase();
  if (/express|kilat|cepat/.test(n)) return <IkonKilat className={className} />;
  if (/bedcover|kasur|bed/.test(n)) return <IkonKasur className={className} />;
  if (/selimut|sprei|seprai|handuk|gorden/.test(n)) return <IkonSelimut className={className} />;
  if (/jaket|jas|hoodie/.test(n)) return <IkonJaket className={className} />;
  if (/boneka/.test(n)) return <IkonBoneka className={className} />;
  if (/setrika/.test(n) && !/cuci/.test(n)) return <IkonSetrika className={className} />;
  if (/lipat/.test(n)) return <IkonLipat className={className} />;
  return <IkonKaos className={className} />;
}
