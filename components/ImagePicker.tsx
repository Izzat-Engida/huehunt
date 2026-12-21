"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { PaletteColor } from "@/lib/colors";
import type { LoadedImage } from "@/lib/image";
import { createPicker, toDisplayPercent, toNatural, visibleArea, type Fit } from "@/lib/picker";

type Props = {
  image: LoadedImage;
  src: string;
  alt: string;
  name: (rgb: [number, number, number]) => Promise<PaletteColor>;
  onAdd: (color: PaletteColor) => void;
  onCopy: (text: string, what: string) => void;
  /** Classes for the image box (its size). */
  boxClassName?: string;
  fit?: Fit;
};

const LOUPE = 88; // px, the zoom circle

/**
 * The user's image with tap-to-pick. Click or tap reads the exact pixel of
 * the full-size image and opens a loupe (zoomed pixels, crosshair, HEX, name).
 * Keyboard: arrows move 1px (Shift 10px), Enter adds the colour to the
 * palette, Escape closes. Tapping outside closes too.
 */
export default function ImagePicker({ image, src, alt, name, onAdd, onCopy, boxClassName = "", fit = "cover" }: Props) {
  const picker = useMemo(() => createPicker(image), [image]);
  // Natural pixel, plus where it sits on the displayed image (% of the box).
  const [at, setAtState] = useState<{ x: number; y: number; left: number; top: number } | null>(null);
  const [color, setColor] = useState<PaletteColor | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const loupe = useRef<HTMLCanvasElement>(null);
  const req = useRef(0);

  const setAt = (p: { x: number; y: number } | null) => {
    const rect = area.current?.getBoundingClientRect();
    if (!p || !rect) return setAtState(null);
    setAtState({ ...p, ...toDisplayPercent(rect, picker.width, picker.height, p.x, p.y, fit) });
  };

  // Read and name the pixel; draw the loupe.
  useEffect(() => {
    if (!at) return;
    if (loupe.current) picker.drawLoupe(loupe.current, at.x, at.y);
    const id = ++req.current;
    name(picker.read(at.x, at.y))
      .then((c) => id === req.current && setColor(c))
      .catch(() => {});
  }, [at, picker, name]);

  // Tapping outside the picker closes the loupe.
  const open = !!at;
  useEffect(() => {
    if (!open) return;
    const onDown = (e: globalThis.PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setAtState(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const p = toNatural(e.currentTarget.getBoundingClientRect(), picker.width, picker.height, e.clientX, e.clientY, fit);
    if (p) setAt(p);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const rect = area.current?.getBoundingClientRect();
    if (!rect) return;
    const v = visibleArea(rect, picker.width, picker.height, fit);
    const step = e.shiftKey ? 10 : 1;
    const cur = at ?? { x: Math.round((v.x0 + v.x1) / 2), y: Math.round((v.y0 + v.y1) / 2) };
    const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
    const move: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (move[e.key]) {
      e.preventDefault();
      setAt({ x: clamp(cur.x + move[e.key][0], v.x0, v.x1), y: clamp(cur.y + move[e.key][1], v.y0, v.y1) });
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!at) setAt(cur);
      else if (color) onAdd(color);
    } else if (e.key === "Escape" && at) {
      e.preventDefault();
      setAtState(null);
    }
  };

  const flipX = at ? at.left > 55 : false;
  const flipY = at ? at.top < 45 : false;

  return (
    <div ref={wrap} className="min-w-0">
      <div
        ref={area}
        role="application"
        tabIndex={0}
        aria-label="Color picker. Click or tap a spot, or press Enter and use the arrow keys. Enter adds the color to the palette; Escape closes."
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        className={`relative cursor-crosshair touch-manipulation ${boxClassName}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
        <img
          src={src}
          alt={alt}
          width={picker.width}
          height={picker.height}
          draggable={false}
          className={`block h-full w-full rounded-[10px] select-none ${fit === "cover" ? "object-cover" : "object-contain"}`}
        />

        {at && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
              style={{ left: `${at.left}%`, top: `${at.top}%` }}
            />
            <div
              className="pointer-events-none absolute z-10 flex items-center gap-2"
              style={{
                left: `${at.left}%`,
                top: `${at.top}%`,
                transform: `translate(${flipX ? "calc(-100% - 16px)" : "16px"}, ${flipY ? "8px" : "calc(-100% - 8px)"})`,
                flexDirection: flipX ? "row-reverse" : "row",
              }}
            >
              <canvas
                ref={loupe}
                width={LOUPE * 2}
                height={LOUPE * 2}
                aria-hidden="true"
                className="shrink-0 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
                style={{ width: LOUPE, height: LOUPE }}
              />
              {color && (
                <span className="rounded-[10px] border border-line bg-panel px-3 py-2 text-left">
                  <span className="block font-mono text-[13px] font-medium text-white">{color.hex}</span>
                  <span className="block max-w-[160px] truncate text-[13px] text-mist">{color.name}</span>
                </span>
              )}
            </div>
          </>
        )}
      </div>

      <div className="mt-3 flex min-h-11 flex-wrap items-center gap-2" aria-live="polite">
        {at && color ? (
          <>
            <span className="size-8 shrink-0 rounded-[8px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]" style={{ background: color.hex }} />
            <span className="min-w-0 flex-1 truncate text-[14px] text-white">
              {color.name} <span className="font-mono text-[13px] text-mist">{color.hex}</span>
            </span>
            <button
              type="button"
              onClick={() => onCopy(color.hex, `${color.name}, ${color.hex}`)}
              className="btn-press min-h-11 rounded-[10px] border border-line-strong px-3 text-[14px] font-semibold text-white hover:border-white hover:bg-white/5"
            >
              Copy
            </button>
            <button
              type="button"
              onClick={() => onAdd(color)}
              className="btn-press min-h-11 rounded-[10px] border border-line-strong px-3 text-[14px] font-semibold text-white hover:border-white hover:bg-white/5"
            >
              Add to palette
            </button>
          </>
        ) : (
          <p className="text-[14px] text-haze">Tap any spot in the photo to read its exact color.</p>
        )}
      </div>
    </div>
  );
}
