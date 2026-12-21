"use client";

import type { PaletteColor, RGB } from "./colors";
import type { WorkerRequest, WorkerResponse } from "./palette.worker";

export class ExtractError extends Error {
  constructor(public code: "transparent" | "failed" | "cancelled") {
    super(code);
  }
}

type Outcome = WorkerResponse | { type: "cancelled" };
type Job = {
  onProgress?: (v: number) => void;
  resolve: (r: Outcome) => void;
};

/**
 * Talks to lib/palette.worker.ts. `cancel()` terminates the worker, so a
 * running extraction really stops; the next request starts a fresh worker.
 */
export class PaletteClient {
  private worker: Worker | null = null;
  private jobs = new Map<number, Job>();
  private nextId = 0;

  private get() {
    if (this.worker) return this.worker;
    const w = new Worker(new URL("./palette.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const job = this.jobs.get(e.data.id);
      if (!job) return;
      if (e.data.type === "progress") return job.onProgress?.(e.data.value);
      this.jobs.delete(e.data.id);
      job.resolve(e.data);
    };
    w.onerror = () => this.settleAll((id) => ({ id, type: "error", code: "failed" }));
    this.worker = w;
    return w;
  }

  private settleAll(outcome: (id: number) => Outcome) {
    const jobs = [...this.jobs];
    this.jobs.clear();
    jobs.forEach(([id, j]) => j.resolve(outcome(id)));
  }

  private send(req: WorkerRequest, transfer: Transferable[] = [], onProgress?: (v: number) => void) {
    return new Promise<Outcome>((resolve) => {
      this.jobs.set(req.id, { resolve, onProgress });
      this.get().postMessage(req, transfer);
    });
  }

  /** Start the worker early so the first image doesn't wait for it. */
  warm() {
    this.get();
  }

  /** Stop whatever is running. Pending promises reject with ExtractError("cancelled"). */
  cancel() {
    if (!this.worker) return;
    this.worker.terminate();
    this.worker = null;
    this.settleAll(() => ({ type: "cancelled" }));
  }

  /** Extract a palette; `pixels` is transferred to the worker (not copied). */
  async extract(pixels: Uint8ClampedArray, onProgress?: (v: number) => void): Promise<PaletteColor[]> {
    const res = await this.send({ id: ++this.nextId, type: "extract", pixels }, [pixels.buffer], onProgress);
    if (res.type === "palette") return res.colors;
    if (res.type === "cancelled") throw new ExtractError("cancelled");
    throw new ExtractError(res.type === "error" ? res.code : "failed");
  }

  async name(rgb: RGB): Promise<PaletteColor> {
    const res = await this.send({ id: ++this.nextId, type: "name", rgb });
    if (res.type === "named") return res.color;
    throw new ExtractError(res.type === "cancelled" ? "cancelled" : "failed");
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
    this.jobs.clear();
  }
}
