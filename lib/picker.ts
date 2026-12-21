/**
 * Tap-to-pick: exact pixels from a full-resolution canvas, mapping from the
 * displayed image to natural pixels, and drawing the zoomed loupe.
 */
import { makeCanvas, type LoadedImage } from "./image";
import type { RGB } from "./colors";

export type Picker = {
  width: number;
  height: number;
  /** Exact colour of one natural pixel. */
  read: (x: number, y: number) => RGB;
  /** Paint a zoomed square around (x, y) into a loupe canvas. */
  drawLoupe: (target: HTMLCanvasElement, x: number, y: number, radius?: number) => void;
};

/** Draws the image once at full size; reads come from that canvas. */
export function createPicker(img: LoadedImage): Picker {
  const { width, height } = img;
  const { canvas, ctx } = makeCanvas(width, height);
  ctx.drawImage(img.source, 0, 0);

  const clampX = (x: number) => Math.min(width - 1, Math.max(0, Math.floor(x)));
  const clampY = (y: number) => Math.min(height - 1, Math.max(0, Math.floor(y)));

  return {
    width,
    height,
    read(x, y) {
      const d = ctx.getImageData(clampX(x), clampY(y), 1, 1).data;
      return [d[0], d[1], d[2]];
    },
    drawLoupe(target, x, y, radius = 7) {
      const t = target.getContext("2d");
      if (!t) return;
      const span = radius * 2 + 1;
      t.imageSmoothingEnabled = false;
      t.fillStyle = "#030820";
      t.fillRect(0, 0, target.width, target.height);
      t.drawImage(canvas as CanvasImageSource, clampX(x) - radius, clampY(y) - radius, span, span, 0, 0, target.width, target.height);
      // Crosshair around the centre pixel.
      const cell = target.width / span;
      const c = radius * cell;
      t.lineWidth = 2;
      t.strokeStyle = "rgba(0,0,0,0.6)";
      t.strokeRect(c - 1, c - 1, cell + 2, cell + 2);
      t.strokeStyle = "#ffffff";
      t.strokeRect(c, c, cell, cell);
    },
  };
}

export type Fit = "contain" | "cover";

/** How an image of natural size sits in a box with object-fit: contain or cover. */
function layout(rect: DOMRect, naturalW: number, naturalH: number, fit: Fit) {
  const scale = (fit === "cover" ? Math.max : Math.min)(rect.width / naturalW, rect.height / naturalH);
  const shownW = naturalW * scale, shownH = naturalH * scale;
  return { scale, left: (rect.width - shownW) / 2, top: (rect.height - shownH) / 2 };
}

/**
 * Maps a point on the displayed <img> to natural pixels. Returns null when the
 * point is outside the picture (the letterbox, with contain).
 */
export function toNatural(rect: DOMRect, naturalW: number, naturalH: number, clientX: number, clientY: number, fit: Fit = "contain") {
  const { scale, left, top } = layout(rect, naturalW, naturalH, fit);
  const x = (clientX - rect.left - left) / scale, y = (clientY - rect.top - top) / scale;
  if (x < 0 || y < 0 || x >= naturalW || y >= naturalH) return null;
  return { x: Math.floor(x), y: Math.floor(y) };
}

/** The reverse: where a natural pixel sits in the element box, as percentages. */
export function toDisplayPercent(rect: DOMRect, naturalW: number, naturalH: number, x: number, y: number, fit: Fit = "contain") {
  const { scale, left, top } = layout(rect, naturalW, naturalH, fit);
  return {
    left: ((left + (x + 0.5) * scale) / rect.width) * 100,
    top: ((top + (y + 0.5) * scale) / rect.height) * 100,
  };
}

/** With cover, the part of the image that is visible (natural pixels), for keyboard limits. */
export function visibleArea(rect: DOMRect, naturalW: number, naturalH: number, fit: Fit = "contain") {
  const { scale, left, top } = layout(rect, naturalW, naturalH, fit);
  const x0 = Math.max(0, Math.ceil(-left / scale)), y0 = Math.max(0, Math.ceil(-top / scale));
  return { x0, y0, x1: Math.min(naturalW - 1, Math.floor((rect.width - left) / scale) - 1), y1: Math.min(naturalH - 1, Math.floor((rect.height - top) / scale) - 1) };
}
