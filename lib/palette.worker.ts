/// <reference lib="webworker" />
/**
 * Hue Hunt's palette worker: extraction and naming run here so the page never
 * freezes. The 32,004-entry name list is bundled into this worker only, and
 * its Lab values are computed once, on first use, and kept.
 */
import { colornames } from "color-name-list";
import { describe, extractPalette, NoOpaquePixelsError, type PaletteColor, type RGB } from "./colors";
import { createNamer } from "./naming";

export type WorkerRequest =
  | { id: number; type: "extract"; pixels: Uint8ClampedArray }
  | { id: number; type: "name"; rgb: RGB };

export type WorkerResponse =
  | { id: number; type: "progress"; value: number }
  | { id: number; type: "palette"; colors: PaletteColor[] }
  | { id: number; type: "named"; color: PaletteColor }
  | { id: number; type: "error"; code: "transparent" | "failed" };

const scope = self as unknown as DedicatedWorkerGlobalScope;
let namer: ReturnType<typeof createNamer> | null = null;
const getNamer = () => (namer ??= createNamer(colornames));

scope.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  const reply = (r: WorkerResponse) => scope.postMessage(r);
  try {
    if (msg.type === "extract") {
      // 0–80: clustering; 80–100: naming (building the name cache the first time).
      const progress = (v: number) => reply({ id: msg.id, type: "progress", value: Math.round(v) });
      progress(0);
      const colors = extractPalette(msg.pixels, { onProgress: (v) => progress(v * 0.8) });
      const n = getNamer();
      progress(85);
      const named = n.namePalette(colors, (done) => progress(85 + (done / colors.length) * 15));
      reply({ id: msg.id, type: "palette", colors: named });
    } else {
      const c = describe(msg.rgb);
      reply({ id: msg.id, type: "named", color: { ...c, percentage: 0, name: getNamer().nearest(c.lab) } });
    }
  } catch (err) {
    reply({ id: msg.id, type: "error", code: err instanceof NoOpaquePixelsError ? "transparent" : "failed" });
  }
};
