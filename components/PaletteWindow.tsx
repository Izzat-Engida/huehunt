"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import ImagePicker from "@/components/ImagePicker";
import type { PaletteColor } from "@/lib/colors";
import { toCssVariables, toTailwindConfig } from "@/lib/export";
import type { LoadedImage } from "@/lib/image";
import { useCopy } from "@/lib/useCopy";

export type WindowImage =
  | { kind: "static"; src: string; alt: string; width: number; height: number }
  | { kind: "live"; loaded: LoadedImage; src: string; alt: string };

type Props = {
  /** Shown in the window's header bar: the file name. */
  label: string;
  image: WindowImage;
  colors: PaletteColor[];
  dragging: boolean;
  /** Live images only: naming picked pixels and adding them to the palette. */
  nameColor?: (rgb: [number, number, number]) => Promise<PaletteColor>;
  onAddColor?: (color: PaletteColor) => void;
};

const TABS = [
  { id: "palette", label: "Palette" },
  { id: "css", label: "CSS variables" },
  { id: "tailwind", label: "Tailwind" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const fmtRgb = (c: PaletteColor) => `rgb(${c.rgb.join(", ")})`;
const fmtHsl = (c: PaletteColor) => `hsl(${c.hsl[0]}, ${c.hsl[1]}%, ${c.hsl[2]}%)`;

const valueBtn =
  "min-h-9 rounded-[8px] border border-line px-2.5 font-mono text-[13px] font-medium text-mist transition-colors duration-150 hover:border-line-strong hover:text-white pointer-coarse:min-h-11";

/**
 * The app window: the example (the dune) until the user picks an image, then
 * the user's image and palette in exactly the same layout. Swatches copy
 * their HEX and select the colour for its HEX / RGB / HSL; the tabs show the
 * palette as CSS variables or a Tailwind config.
 *
 * Remount it (key) for a new palette so selection and the reveal start fresh.
 */
export default function PaletteWindow({ label, image, colors, dragging, nameColor, onAddColor }: Props) {
  const [tab, setTab] = useState<Tab>("palette");
  const [selected, setSelected] = useState(0);
  const { copy, say, message } = useCopy();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const max = Math.max(...colors.map((c) => c.percentage), 1);
  const sel = colors[Math.min(selected, colors.length - 1)];

  // A colour added with the picker becomes the selected one.
  const count = useRef(colors.length);
  useEffect(() => {
    if (colors.length > count.current) setSelected(colors.length - 1);
    count.current = colors.length;
  }, [colors.length]);

  // Arrow keys move between tabs (WAI-ARIA tabs pattern).
  const onTabKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (i + d + TABS.length) % TABS.length;
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  const code = tab === "css" ? toCssVariables(colors) : tab === "tailwind" ? toTailwindConfig(colors) : "";
  const cols = colors.length;

  return (
    <div className="app-window flex flex-1 flex-col rounded-t-[14px] border border-b-0 border-line bg-white/5 px-2 pt-2 sm:px-3 sm:pt-3" data-over={dragging}>
      <div className="relative flex-1 overflow-hidden rounded-t-[10px] bg-panel pb-24 shadow-[0_0_0_1px_var(--color-line)]">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 border-b border-line px-4 sm:px-[18px]">
          {/* The file name gives way to copy feedback for a moment; screen readers hear it too. */}
          <span role="status" aria-live="polite" className={`min-w-0 truncate font-mono text-[13px] ${message ? "text-white" : "text-mist"}`}>
            {message ?? label}
          </span>
          <div role="tablist" aria-label="Palette output" className="-mr-2 flex">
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
                className={`min-h-11 px-2.5 text-[13px] font-medium transition-colors duration-150 ${tab === t.id ? "text-white" : "text-mist hover:text-white"}`}
              >
                <span className={`rounded-[8px] px-2.5 py-1.5 ${tab === t.id ? "bg-white/10 shadow-[inset_0_0_0_1px_var(--color-line)]" : ""}`}>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[5fr_7fr]">
          {image.kind === "live" && nameColor && onAddColor ? (
            <ImagePicker
              image={image.loaded}
              src={image.src}
              alt={image.alt}
              name={nameColor}
              onAdd={(c) => {
                onAddColor(c);
                say(`Added ${c.name} to the palette`);
              }}
              onCopy={copy}
              boxClassName="h-[200px] sm:h-[240px]"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimizer
            <img
              src={image.src}
              alt={image.alt}
              width={image.kind === "static" ? image.width : undefined}
              height={image.kind === "static" ? image.height : undefined}
              className="h-[200px] w-full rounded-[10px] object-cover sm:h-[240px]"
            />
          )}

          <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${tab}`} className="min-w-0">
            {tab === "palette" ? (
              <>
                <ul
                  className="grid grid-cols-3 gap-2 sm:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
                  style={{ "--cols": cols } as CSSProperties}
                >
                  {colors.map((c, i) => (
                    <li key={`${c.hex}-${i}`} className="palette-row min-w-0" style={{ "--i": i } as CSSProperties}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(i);
                          copy(c.hex, `${c.name}, ${c.hex}`);
                        }}
                        aria-pressed={i === selected}
                        aria-label={`${c.name}, ${c.hex}${c.picked ? ", picked" : `, ${c.percentage}% of the palette`}. Copy HEX and show values`}
                        className="group flex w-full flex-col gap-2 rounded-[10px] text-left"
                      >
                        <span
                          className={`block h-20 w-full rounded-[8px] transition-transform duration-150 group-active:scale-[0.97] sm:h-[150px] ${
                            i === selected ? "shadow-[0_0_0_2px_var(--color-panel),0_0_0_4px_#fff]" : ""
                          }`}
                          style={{ background: c.hex }}
                        />
                        <span className="text-[14px] leading-tight font-semibold text-white">{c.name}</span>
                        <span className="font-mono text-[12px] font-medium text-mist group-hover:text-white">
                          {c.hex} · {c.picked ? "picked" : `${c.percentage}%`}
                        </span>
                        {!c.picked && (
                          <span className="block h-1 w-full overflow-hidden rounded-[2px] bg-white/8" aria-hidden="true">
                            <span className="palette-bar block h-full rounded-[2px]" style={{ width: `${(c.percentage / max) * 100}%`, background: c.hex }} />
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>

                {sel && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-4">
                    <span className="mr-auto min-w-0 truncate text-[14px] font-semibold text-white">{sel.name}</span>
                    <button type="button" className={valueBtn} onClick={() => copy(sel.hex, sel.hex)} aria-label={`Copy HEX ${sel.hex}`}>
                      {sel.hex}
                    </button>
                    <button type="button" className={valueBtn} onClick={() => copy(fmtRgb(sel), fmtRgb(sel))} aria-label={`Copy ${fmtRgb(sel)}`}>
                      {fmtRgb(sel)}
                    </button>
                    <button type="button" className={valueBtn} onClick={() => copy(fmtHsl(sel), fmtHsl(sel))} aria-label={`Copy ${fmtHsl(sel)}`}>
                      {fmtHsl(sel)}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="relative">
                <pre className="max-h-[300px] overflow-auto rounded-[10px] border border-line bg-night-1 p-4 font-mono text-[13px] leading-relaxed text-mist">{code}</pre>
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
        </div>

        {/* Shown while a file is dragged over the page */}
        <div aria-hidden="true" className="drop-hint pointer-events-none absolute inset-0 flex items-start justify-center bg-[rgba(3,8,32,0.82)] pt-24">
          <span className="rounded-[10px] border border-gold/70 px-5 py-2.5 text-[15px] font-semibold text-gold">Drop to find its colors</span>
        </div>
      </div>
    </div>
  );
}
