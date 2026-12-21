"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useInstallPrompt } from "@/lib/useInstallPrompt";

const LOGO_CELLS = ["#dafa9c", "#ffffff", "#5c5c5c", "#5c5c5c", "#dafa9c", "#ffffff"];

export function Logo() {
  return (
    <Link href="/" className="flex min-h-11 items-center gap-2.5 rounded-lg" aria-label="Hue Hunt home">
      <span aria-hidden="true" className="grid grid-cols-[repeat(3,8px)] gap-[3px]">
        {LOGO_CELLS.map((c, i) => (
          <span key={i} className="size-2 rounded-[2px]" style={{ background: c }} />
        ))}
      </span>
      <span className="font-logo text-[22px] font-medium tracking-[-0.02em] text-white">Hue Hunt</span>
    </Link>
  );
}

const HelpIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[20px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M9.6 9.4a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2-2.4 3.6" />
    <circle cx="12" cy="17.2" r="0.6" fill="currentColor" />
  </svg>
);

const SavedIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[20px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
    <path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z" />
  </svg>
);

const LINKS = [
  { href: "/how-it-works/", label: "How it works", short: "Help", Icon: HelpIcon },
  { href: "/palettes/", label: "My palettes", short: "Palettes", Icon: SavedIcon },
];

const trim = (p: string) => (p.length > 1 ? p.replace(/\/$/, "") : p);

export default function Header() {
  const { canInstall, install } = useInstallPrompt();
  const pathname = usePathname();

  return (
    <header className="mx-auto flex h-[calc(76px+env(safe-area-inset-top))] w-full max-w-[1280px] items-center justify-between gap-2 px-4 pt-[env(safe-area-inset-top)] sm:px-12">
      <Logo />
      <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
        {LINKS.map(({ href, label, short, Icon }) => {
          const current = trim(pathname ?? "") === trim(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? "page" : undefined}
              className={`flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-[10px] px-2 transition-colors duration-150 hover:text-white sm:flex-row sm:px-3 ${
                current ? "text-white" : "text-mist"
              }`}
            >
              {/* Phones: icon with a short visible label. From sm up: the full text. */}
              <span className="sm:hidden">
                <Icon />
              </span>
              <span className="text-[11px] font-medium sm:hidden">{short}</span>
              <span
                className={`hidden text-[15px] font-medium underline-offset-[6px] sm:inline ${
                  current ? "underline decoration-gold decoration-1" : ""
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
        {canInstall && (
          <button
            type="button"
            onClick={install}
            className="btn-press ml-1 min-h-11 rounded-[10px] border border-gold/70 px-4 text-[14px] font-semibold text-gold hover:border-gold hover:bg-gold/10 sm:ml-2 sm:px-[18px]"
          >
            Install app
          </button>
        )}
      </nav>
    </header>
  );
}
