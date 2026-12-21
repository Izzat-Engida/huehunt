"use client";

import { useSyncExternalStore } from "react";
import type { PaletteColor } from "./colors";

/** Saved palettes, kept in this browser's localStorage only. */
export type SavedPalette = {
  id: string;
  /** The image's file name, as a label. */
  name: string;
  createdAt: number;
  colors: PaletteColor[];
  /** Small JPEG data URL of the image, so the list is recognisable. */
  thumb: string;
};

const KEY = "huehunt:palettes";
const EVENT = "huehunt:palettes-changed";

let cacheRaw: string | null = null;
let cache: SavedPalette[] = [];

function isPalette(x: unknown): x is SavedPalette {
  const p = x as SavedPalette;
  return !!p && typeof p.id === "string" && typeof p.name === "string" && Array.isArray(p.colors);
}

/** Never throws: private mode, a full quota or corrupt JSON all read as "no palettes". */
export function readPalettes(): SavedPalette[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cache;
  }
  if (raw === cacheRaw) return cache;
  cacheRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cache = Array.isArray(parsed) ? parsed.filter(isPalette) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(list: SavedPalette[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

/** Returns false when the browser refuses to store it (private mode, storage full). */
export function savePalette(p: SavedPalette) {
  return write([p, ...readPalettes().filter((x) => x.id !== p.id)]);
}

export function deletePalette(id: string) {
  return write(readPalettes().filter((x) => x.id !== id));
}

/** Put a palette back where it was (undo a delete). */
export function restorePalette(p: SavedPalette, index: number) {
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

/** Saved palettes, kept in sync across components and tabs. Empty during prerender. */
export function useSavedPalettes() {
  return useSyncExternalStore(subscribe, readPalettes, () => EMPTY);
}

/** A small thumbnail for the saved list. */
export function makeThumb(bitmap: ImageBitmap, size = 160) {
  try {
    const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bitmap.width * scale));
    c.height = Math.max(1, Math.round(bitmap.height * scale));
    c.getContext("2d")?.drawImage(bitmap, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.72);
  } catch {
    return "";
  }
}
