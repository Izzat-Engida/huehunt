"use client";

import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { PaletteColor } from "@/lib/colors";
import { pixelAt } from "@/lib/useColorWorker";

type Props = {
  bitmap: ImageBitmap;
  src: string;
  alt: string;
  /** Names a picked pixel (via the worker). */
  name: (rgb: [number, number, number]) => Promise<PaletteColor>;
  onCopy: (text: string, what: string) => void;
};

/**
 * The user's image. Tapping (or clicking) any point shows the exact colour of
 * that pixel of the full-size image. Keyboard: arrow keys move the crosshair
 * (Shift for bigger steps), Enter or Space reads the colour under it.
 */
export default function ImagePicker({ bitmap, src, alt, name, onCopy }: Props) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null); // 0–1 of the image
  const [picked, setPicked] = useState<PaletteColor | null>(null);
  const reqId = useRef(0);

  const read = useCallback(
    async (x: number, y: number) => {
      setPos({ x, y });
      const id = ++reqId.current;
      const px = Math.min(bitmap.width - 1, Math.max(0, x * bitmap.width));
      const py = Math.min(bitmap.height - 1, Math.max(0, y * bitmap.height));
      try {
        const color = await name(pixelAt(bitmap, px, py));
        if (id === reqId.current) setPicked(color);
      } catch {
        /* a failed read leaves the last colour in place */
      }
    },
    [bitmap, name],
  );

  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    read((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const cur = pos ?? { x: 0.5, y: 0.5 };
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      read(Math.min(1, Math.max(0, cur.x + dx)), Math.min(1, Math.max(0, cur.y + dy)));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      read(cur.x, cur.y);
    }
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Read the color at a point in your image. Click or tap a spot, or use the arrow keys."
        onPointerDown={onPointer}
        onKeyDown={onKey}
        className="relative cursor-crosshair touch-manipulation overflow-hidden rounded-[10px] bg-night-1"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
        <img
          src={src}
          alt={alt}
          width={bitmap.width}
          height={bitmap.height}
          draggable={false}
          className="block max-h-[62vh] w-full object-contain select-none"
        />
        {pos && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
            style={{ left: `${pos.x * 100}%`, top: `${pos.y * 100}%`, background: picked?.hex }}
          />
        )}
      </div>

      <div className="mt-3 flex min-h-14 items-center gap-3" aria-live="polite">
        {picked ? (
          <>
            <span className="size-10 shrink-0 rounded-[8px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]" style={{ background: picked.hex }} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-white">{picked.name}</p>
              <p className="font-mono text-[13px] text-mist">
                {picked.hex} · rgb({picked.rgb.join(", ")})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onCopy(picked.hex, `${picked.name}, ${picked.hex}`)}
              className="btn-press min-h-11 shrink-0 rounded-[10px] border border-line-strong px-4 text-[14px] font-semibold text-white hover:border-white hover:bg-white/5"
            >
              Copy HEX
            </button>
          </>
        ) : (
          <p className="text-[14px] text-haze">Tap any spot in the photo to read its exact color.</p>
        )}
      </div>
    </div>
  );
}
