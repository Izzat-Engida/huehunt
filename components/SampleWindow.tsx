"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { copyText, toCssVariables, toTailwindConfig, type NamedColor } from "@/lib/format";

/**
 * The app window under the hero: a working example (a dune photo and its six
 * colors) until the user picks their own image. Swatches copy their HEX and
 * the tabs show the palette as CSS variables or a Tailwind config.
 *
 * The values are what Hue Hunt's method (k-means, k = 6, in CIELAB, names
 * from color-name-list) gives for public/sample/dune.webp.
 * Photo: Luca Zanon on Unsplash (Unsplash License).
 */
const SAMPLE: NamedColor[] = [
  { hex: "#A1C0F1", name: "Sail to the Sea", pct: 33 },
  { hex: "#B4C7E5", name: "Radar", pct: 31 },
  { hex: "#F17531", name: "Sea Nettle", pct: 18 },
  { hex: "#8A2F10", name: "Pumpkin Choco", pct: 10 },
  { hex: "#B03A0F", name: "Azshara Vein", pct: 7 },
  { hex: "#BA978C", name: "Mauve Blush", pct: 2 },
];

const TABS = [
  { id: "palette", label: "Palette" },
  { id: "css", label: "CSS variables" },
  { id: "tailwind", label: "Tailwind" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default function SampleWindow({ dragging }: { dragging: boolean }) {
  const [tab, setTab] = useState<Tab>("palette");
  const [copied, setCopied] = useState<string | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const timer = useRef<number | undefined>(undefined);
  const baseId = useId();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (text: string, what: string) => {
    const ok = await copyText(text);
    setCopied(ok ? `Copied ${what}` : "Couldn't copy. Select the text and copy it instead.");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  // Arrow keys move between tabs (WAI-ARIA tabs pattern).
  const onTabKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (i + d + TABS.length) % TABS.length;
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  const code = tab === "css" ? toCssVariables(SAMPLE) : tab === "tailwind" ? toTailwindConfig(SAMPLE) : "";

  return (
    <div
      className="app-window flex flex-1 flex-col rounded-t-[14px] border border-b-0 border-line bg-white/5 px-2 pt-2 sm:px-3 sm:pt-3"
      data-over={dragging}
    >
      <div className="relative flex-1 overflow-hidden rounded-t-[10px] bg-panel pb-24 shadow-[0_0_0_1px_var(--color-line)]">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 border-b border-line px-4 sm:px-[18px]">
          {/* The file name gives way to copy feedback for a moment; screen readers hear it too. */}
          <span role="status" aria-live="polite" className={`font-mono text-[13px] ${copied ? "text-white" : "text-mist"}`}>
            {copied ?? "Example · dune.webp"}
          </span>
          <div role="tablist" aria-label="Example output" className="-mr-2 flex">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`${baseId}-panel`}
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`min-h-11 px-2.5 text-[13px] font-medium transition-colors duration-150 ${
                  tab === t.id ? "text-white" : "text-mist hover:text-white"
                }`}
              >
                <span
                  className={`rounded-[8px] px-2.5 py-1.5 ${tab === t.id ? "bg-white/10 shadow-[inset_0_0_0_1px_var(--color-line)]" : ""}`}
                >
                  {t.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${tab}`}
          className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[5fr_7fr]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimizer */}
          <img
            src="/sample/dune.webp"
            alt="Example photo: an orange sand dune under a blue sky"
            width={800}
            height={600}
            className="h-[200px] w-full rounded-[10px] object-cover sm:h-[240px]"
          />

          {tab === "palette" ? (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {SAMPLE.map((c) => (
                <li key={c.hex} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => copy(c.hex, `${c.name}, ${c.hex}`)}
                    aria-label={`Copy ${c.name}, ${c.hex}, ${c.pct}% of the image`}
                    className="group flex w-full flex-col gap-2 rounded-[10px] text-left"
                  >
                    <span
                      className="block h-20 w-full rounded-[8px] transition-transform duration-150 group-active:scale-[0.97] sm:h-[160px]"
                      style={{ background: c.hex }}
                    />
                    <span className="text-[14px] leading-tight font-semibold text-white">{c.name}</span>
                    <span className="font-mono text-[12px] font-medium text-mist group-hover:text-white">
                      {c.hex} · {c.pct}%
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="relative min-w-0">
              <pre className="h-full max-h-[240px] overflow-auto rounded-[10px] border border-line bg-night-1 p-4 font-mono text-[13px] leading-relaxed text-mist">
                {code}
              </pre>
              <button
                type="button"
                onClick={() => copy(code, tab === "css" ? "CSS variables" : "Tailwind config")}
                className="btn-press absolute top-2 right-2 min-h-11 rounded-[10px] border border-line-strong bg-panel px-4 text-[14px] font-semibold text-white hover:border-white"
              >
                Copy
              </button>
            </div>
          )}
        </div>

        {/* Shown while a file is dragged over the page */}
        <div
          aria-hidden="true"
          className="drop-hint pointer-events-none absolute inset-0 flex items-start justify-center bg-[rgba(3,8,32,0.82)] pt-24"
        >
          <span className="rounded-[10px] border border-gold/70 px-5 py-2.5 text-[15px] font-semibold text-gold">
            Drop to find its colors
          </span>
        </div>
      </div>
    </div>
  );
}
