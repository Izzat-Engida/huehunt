"use client";

import { useSyncExternalStore } from "react";
import type { PaletteColor } from "./colors";
import type { LoadedImage } from "./image";

/** A saved palette, kept in this browser's localStorage only. */
export type SavedPalette = {
  id: string;
  createdAt: number;
  /** Small JPEG data URL (about 20 KB at most). */
  thumbnail: string;
  colors: PaletteColor[];
  /** The image's file name, as a label. */
  name: string;
};

export type SaveResult = { ok: true } | { ok: false; reason: "full" | "unavailable" };

const KEY = "huehunt:palettes";
const EVENT = "huehunt:palettes-changed";
const MAX_THUMB_BYTES = 20 * 1024;

let cacheRaw: string | null | undefined;
let cache: SavedPalette[] = [];

function isPalette(x: unknown): x is SavedPalette {
  const p = x as SavedPalette;
  return !!p && typeof p.id === "string" && typeof p.createdAt === "number" && Array.isArray(p.colors);
}

/** Never throws: private mode, a blocked store or corrupt JSON all read as "no palettes". */
export function readPalettes(): SavedPalette[] {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cache;
  }
  if (raw === cacheRaw) return cache;
  cacheRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cache = Array.isArray(parsed) ? parsed.filter(isPalette).map((p) => ({ ...p, name: p.name ?? "Palette" })) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function isQuotaError(e: unknown) {
  return e instanceof DOMException && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22);
}

function write(list: SavedPalette[]): SaveResult {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch (e) {
    return { ok: false, reason: isQuotaError(e) ? "full" : "unavailable" };
  }
  window.dispatchEvent(new Event(EVENT));
  return { ok: true };
}

/** Newest first. */
export function savePalette(p: SavedPalette): SaveResult {
  return write([p, ...readPalettes().filter((x) => x.id !== p.id)]);
}

export function deletePalette(id: string): SaveResult {
  return write(readPalettes().filter((x) => x.id !== id));
}

/** Frees room by removing the `count` oldest palettes. */
export function deleteOldest(count: number): SaveResult {
  const list = [...readPalettes()].sort((a, b) => b.createdAt - a.createdAt);
  return write(list.slice(0, Math.max(0, list.length - count)));
}

/** Puts a deleted palette back where it was (undo). */
export function restorePalette(p: SavedPalette, index: number): SaveResult {
  const list = readPalettes().filter((x) => x.id !== p.id);
  list.splice(Math.min(index, list.length), 0, p);
  return write(list);
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb); // other tabs
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

const EMPTY: SavedPalette[] = [];

/** Saved palettes, in sync across components and tabs. Empty while prerendering. */
export function useSavedPalettes() {
  return useSyncExternalStore(subscribe, readPalettes, () => EMPTY);
}

/** A JPEG thumbnail under ~20 KB: shrinks size and quality until it fits. */
export function makeThumbnail(img: LoadedImage) {
  try {
    for (const [size, quality] of [[160, 0.72], [128, 0.65], [96, 0.6], [72, 0.55]] as const) {
      const scale = Math.min(1, size / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext("2d")?.drawImage(img.source, 0, 0, c.width, c.height);
      const url = c.toDataURL("image/jpeg", quality);
      // Base64 is 4/3 of the bytes it encodes.
      if ((url.length - url.indexOf(",") - 1) * 0.75 <= MAX_THUMB_BYTES) return url;
    }
  } catch {
    /* fall through */
  }
  return "";
}

export function newId() {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
