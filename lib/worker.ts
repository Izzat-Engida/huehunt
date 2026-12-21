/// <reference lib="webworker" />
/**
 * Hue Hunt's colour worker: clustering and naming run here so the page never
 * freezes. The 32,004-entry name list is bundled into this worker only.
 */
import { colornames } from "color-name-list";
import { createNamer, extractPalette, NoOpaquePixelsError, toHex, toHsl, type RGB } from "./colors";

export type WorkerRequest =
  | { id: number; type: "extract"; pixels: Uint8ClampedArray; k: number }
  | { id: number; type: "name"; rgb: RGB };

export type WorkerResponse =
  | { id: number; type: "palette"; colors: import("./colors").PaletteColor[] }
  | { id: number; type: "named"; color: import("./colors").PaletteColor }
  | { id: number; type: "error"; code: "transparent" | "failed" };

let namer: ReturnType<typeof createNamer> | null = null;
const name = (rgb: RGB) => (namer ??= createNamer(colornames))(rgb);

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  const reply = (r: WorkerResponse) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(r);
  try {
    if (msg.type === "extract") {
      const colors = extractPalette(msg.pixels, msg.k).map((c) => ({ ...c, name: name(c.rgb) }));
      reply({ id: msg.id, type: "palette", colors });
    } else {
      const rgb = msg.rgb;
      reply({ id: msg.id, type: "named", color: { hex: toHex(rgb), rgb, hsl: toHsl(rgb), pct: 0, name: name(rgb) } });
    }
  } catch (err) {
    reply({ id: msg.id, type: "error", code: err instanceof NoOpaquePixelsError ? "transparent" : "failed" });
  }
};
