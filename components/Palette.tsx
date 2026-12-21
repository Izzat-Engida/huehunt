"use client";

import type { CSSProperties } from "react";
import type { PaletteColor } from "@/lib/colors";

const fmtRgb = (c: PaletteColor) => `rgb(${c.rgb.join(", ")})`;
const fmtHsl = (c: PaletteColor) => `hsl(${c.hsl[0]}, ${c.hsl[1]}%, ${c.hsl[2]}%)`;

const valueBtn =
  "min-h-9 rounded-[8px] border border-line px-2.5 text-left font-mono text-[13px] font-medium text-mist transition-colors duration-150 hover:border-line-strong hover:text-white pointer-coarse:min-h-11";

/**
 * The palette list: one row per colour with its swatch, name, share of the
 * image and tap-to-copy HEX / RGB / HSL. Rows enter once, staggered.
 */
export default function Palette({
  colors,
  onCopy,
}: {
  colors: PaletteColor[];
  onCopy: (text: string, what: string) => void;
}) {
  const max = Math.max(...colors.map((c) => c.percentage), 1);
  return (
    <ol className="flex flex-col" aria-label={`${colors.length} colors, largest share first`}>
      {colors.map((c, i) => (
        <li
          key={`${c.hex}-${i}`}
          className="palette-row grid grid-cols-[56px_minmax(0,1fr)] items-start gap-x-4 gap-y-3 border-b border-line py-4 last:border-b-0 sm:grid-cols-[64px_minmax(0,1fr)] sm:grid-rows-[auto_auto]"
          style={{ "--i": i } as CSSProperties}
        >
          <button
            type="button"
            onClick={() => onCopy(c.hex, `${c.name}, ${c.hex}`)}
            aria-label={`Copy ${c.name}, ${c.hex}`}
            className="btn-press size-14 rounded-[8px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] sm:row-span-2 sm:size-16"
            style={{ background: c.hex }}
          />

          <div className="min-w-0">
            <p className="truncate text-[18px] leading-tight font-semibold text-white">{c.name}</p>
            {c.picked ? (
              <p className="mt-2 font-mono text-[13px] text-mist">Picked from the image</p>
            ) : (
              <div className="mt-2 flex items-center gap-3">
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-[2px] bg-white/8" aria-hidden="true">
                  <span
                    className="palette-bar absolute inset-y-0 left-0 rounded-[2px]"
                    style={{ width: `${(c.percentage / max) * 100}%`, background: c.hex }}
                  />
                </span>
                <span className="w-10 text-right font-mono text-[13px] font-medium text-mist">
                  <span className="sr-only">Covers </span>
                  {c.percentage}%<span className="sr-only"> of the palette</span>
                </span>
              </div>
            )}
          </div>

          <div className="col-span-2 flex flex-wrap gap-1.5 sm:col-span-1 sm:col-start-2">
            <button type="button" className={valueBtn} onClick={() => onCopy(c.hex, c.hex)} aria-label={`Copy HEX ${c.hex}`}>
              {c.hex}
            </button>
            <button type="button" className={valueBtn} onClick={() => onCopy(fmtRgb(c), fmtRgb(c))} aria-label={`Copy ${fmtRgb(c)}`}>
              {fmtRgb(c)}
            </button>
            <button type="button" className={valueBtn} onClick={() => onCopy(fmtHsl(c), fmtHsl(c))} aria-label={`Copy ${fmtHsl(c)}`}>
              {fmtHsl(c)}
            </button>
          </div>
        </li>
      ))}
    </ol>
  );
}
