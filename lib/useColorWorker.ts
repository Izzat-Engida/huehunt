"use client";

import { useCallback, useEffect, useRef } from "react";
import type { PaletteColor, RGB } from "./colors";
import type { WorkerRequest, WorkerResponse } from "./worker";

/** Width the image is shrunk to before clustering (the brief's ~150px). */
const SAMPLE_WIDTH = 150;

export class ExtractError extends Error {
  constructor(public code: "transparent" | "failed") {
    super(code);
  }
}

type Pending = { resolve: (r: WorkerResponse) => void };

/** Draws the image at ~150px wide and returns its RGBA pixels. */
function downscale(bitmap: ImageBitmap) {
  const w = Math.min(SAMPLE_WIDTH, bitmap.width);
  const h = Math.max(1, Math.round((bitmap.height * w) / bitmap.width));
  const canvas: OffscreenCanvas | HTMLCanvasElement =
    typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
  const ctx = canvas.getContext("2d", { willReadFrequently: true }) as
    | OffscreenCanvasRenderingContext2D
    | CanvasRenderingContext2D
    | null;
  if (!ctx) throw new ExtractError("failed");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h).data;
}

/** The exact colour of one pixel of the full-size image. */
export function pixelAt(bitmap: ImageBitmap, x: number, y: number): RGB {
  const canvas: OffscreenCanvas | HTMLCanvasElement =
    typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(1, 1) : Object.assign(document.createElement("canvas"), { width: 1, height: 1 });
  const ctx = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
  ctx.drawImage(bitmap, Math.floor(x), Math.floor(y), 1, 1, 0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

/** One long-lived worker per page; requests are matched to replies by id. */
export function useColorWorker() {
  const worker = useRef<Worker | null>(null);
  const pending = useRef(new Map<number, Pending>());
  const nextId = useRef(0);

  const get = useCallback(() => {
    if (!worker.current) {
      const w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
      w.onmessage = (e: MessageEvent<WorkerResponse>) => {
        pending.current.get(e.data.id)?.resolve(e.data);
        pending.current.delete(e.data.id);
      };
      w.onerror = () => {
        pending.current.forEach((p, id) => p.resolve({ id, type: "error", code: "failed" }));
        pending.current.clear();
      };
      worker.current = w;
    }
    return worker.current;
  }, []);

  useEffect(
    () => () => {
      worker.current?.terminate();
      worker.current = null;
    },
    [],
  );

  const send = useCallback(
    (req: WorkerRequest, transfer: Transferable[] = []) =>
      new Promise<WorkerResponse>((resolve) => {
        pending.current.set(req.id, { resolve });
        get().postMessage(req, transfer);
      }),
    [get],
  );

  /** Warm the worker (and its name list) before the user picks an image. */
  const warm = useCallback(() => void get(), [get]);

  const extract = useCallback(
    async (bitmap: ImageBitmap): Promise<PaletteColor[]> => {
      const pixels = new Uint8ClampedArray(downscale(bitmap));
      const res = await send({ id: ++nextId.current, type: "extract", pixels, k: 6 }, [pixels.buffer]);
      if (res.type === "palette") return res.colors;
      throw new ExtractError(res.type === "error" ? res.code : "failed");
    },
    [send],
  );

  const name = useCallback(
    async (rgb: RGB): Promise<PaletteColor> => {
      const res = await send({ id: ++nextId.current, type: "name", rgb });
      if (res.type === "named") return res.color;
      throw new ExtractError("failed");
    },
    [send],
  );

  return { extract, name, warm };
}
