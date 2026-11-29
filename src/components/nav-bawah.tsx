"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IkonMenu, IkonMesin, IkonNota, IkonOrang, IkonRumah } from "./ikon";

const MENU = [
  { href: "/admin", label: "Beranda", Ikon: IkonRumah, persis: true },
  { href: "/admin/nota", label: "Nota", Ikon: IkonNota },
  { href: "/admin/cucian", label: "Cucian", Ikon: IkonMesin },
  { href: "/admin/pelanggan", label: "Pelanggan", Ikon: IkonOrang },
  { href: "/admin/lainnya", label: "Lainnya", Ikon: IkonMenu },
];

export function NavBawah() {
  const path = usePathname();
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {MENU.map(({ href, label, Ikon, persis }) => {
          const aktif = persis ? path === href : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={aktif ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-[clamp(12px,0.8rem,14px)] font-bold transition-colors ${
                  aktif ? "text-brand" : "text-muted hover:text-ink"
                }`}
              >
                <span
                  className={`grid h-8 w-14 place-items-center rounded-full ${aktif ? "bg-brand-soft" : ""}`}
                >
                  <Ikon className="size-6" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
