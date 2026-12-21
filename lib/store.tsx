"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { PaletteColor, RGB } from "./colors";
import { IMAGE_ERRORS, ImageError, loadImage, samplePixels, type LoadedImage } from "./image";
import { ExtractError, PaletteClient } from "./palette-client";

export type Status = "idle" | "dragging" | "processing" | "done" | "error";

export type HuntImage = {
  fileName: string;
  /** Object URL for showing the image; revoked when another image is picked. */
  url: string;
  loaded: LoadedImage;
};

type State = {
  /** Base status; "dragging" is layered on top while a file is over the page. */
  phase: Exclude<Status, "dragging">;
  image: HuntImage | null;
  palette: PaletteColor[];
  progress: number;
  error: string | null;
  /** Something about the input worth saying, e.g. "Using the first of 3 files." */
  note: string | null;
};

type Store = State & {
  status: Status;
  pick: (file: File, note?: string) => void;
  setDragging: (over: boolean) => void;
  setError: (message: string | null) => void;
  /** Back to the home screen (keeps nothing). */
  reset: () => void;
  /** Add a picked colour to the palette (skips exact duplicates). */
  addColor: (color: PaletteColor) => void;
  /** Name one colour (the picker), via the worker. */
  nameColor: (rgb: RGB) => Promise<PaletteColor>;
};

const INITIAL: State = { phase: "idle", image: null, palette: [], progress: 0, error: null, note: null };

const Ctx = createContext<Store | null>(null);

export function HuntProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(INITIAL);
  const [dragging, setDragging] = useState(false);
  const client = useRef<PaletteClient | null>(null);
  const current = useRef<HuntImage | null>(null);
  const pickId = useRef(0);

  const getClient = () => (client.current ??= new PaletteClient());

  const release = (img: HuntImage | null) => {
    if (!img) return;
    URL.revokeObjectURL(img.url);
    img.loaded.close();
  };

  // Start the worker while the visitor reads the page; free everything on unmount.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 600));
    idle(() => getClient().warm());
    return () => {
      client.current?.dispose();
      release(current.current);
    };
  }, []);

  const pick = useCallback(async (file: File, note?: string) => {
    const id = ++pickId.current;
    getClient().cancel(); // stop the previous image's job, if any
    release(current.current);
    current.current = null;
    setState({ ...INITIAL, phase: "processing", note: note ?? null });

    const fail = (message: string) => {
      if (id !== pickId.current) return;
      setState((s) => ({ ...s, phase: "error", image: null, error: message, progress: 0 }));
    };

    let loaded: LoadedImage;
    try {
      loaded = await loadImage(file);
    } catch (e) {
      return fail(e instanceof ImageError ? IMAGE_ERRORS[e.code] : IMAGE_ERRORS.unreadable);
    }
    if (id !== pickId.current) return loaded.close();

    const image: HuntImage = { fileName: file.name || "Pasted image", url: URL.createObjectURL(file), loaded };
    current.current = image;
    setState((s) => ({ ...s, image, progress: 5 }));

    try {
      const pixels = samplePixels(loaded);
      const palette = await getClient().extract(pixels, (v) => {
        if (id === pickId.current) setState((s) => ({ ...s, progress: Math.max(s.progress, v) }));
      });
      if (id !== pickId.current) return;
      setState((s) => ({ ...s, phase: "done", palette, progress: 100 }));
    } catch (e) {
      if (e instanceof ExtractError && e.code === "cancelled") return;
      release(image);
      current.current = null;
      fail(e instanceof ExtractError && e.code === "transparent" ? IMAGE_ERRORS.transparent : IMAGE_ERRORS.failed);
    }
  }, []);

  const reset = useCallback(() => {
    pickId.current++;
    client.current?.cancel();
    release(current.current);
    current.current = null;
    setState(INITIAL);
  }, []);

  const setError = useCallback((message: string | null) => {
    setState((s) => ({ ...s, error: message, phase: message ? (s.phase === "done" ? "done" : "error") : s.phase === "error" ? "idle" : s.phase }));
  }, []);

  const addColor = useCallback((color: PaletteColor) => {
    setState((s) =>
      s.palette.some((c) => c.hex === color.hex) ? s : { ...s, palette: [...s.palette, { ...color, picked: true, percentage: 0 }] },
    );
  }, []);

  const nameColor = useCallback((rgb: RGB) => getClient().name(rgb), []);

  const value = useMemo<Store>(
    () => ({
      ...state,
      status: dragging ? "dragging" : state.phase,
      pick,
      setDragging,
      setError,
      reset,
      addColor,
      nameColor,
    }),
    [state, dragging, pick, setError, reset, addColor, nameColor],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useHunt() {
  const store = useContext(Ctx);
  if (!store) throw new Error("useHunt must be used inside <HuntProvider>");
  return store;
}
