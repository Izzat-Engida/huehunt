/**
 * Loading a picked image: validation, decoding (EXIF orientation respected)
 * and pixel sampling for the palette worker.
 */

export const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const MAX_BYTES = 20 * 1024 * 1024; // 20 MB
/** Longest side of the image the palette is computed from. */
export const SAMPLE_SIZE = 200;

export type ImageErrorCode = "type" | "size" | "empty" | "unreadable";

export class ImageError extends Error {
  constructor(public code: ImageErrorCode) {
    super(code);
  }
}

/** One message per failure, each naming the problem and what to do next. */
export const IMAGE_ERRORS = {
  type: "That file type isn't supported. Choose a PNG, JPG or WEBP image.",
  size: "That image is over 20 MB. Choose a smaller one, or export it at a lower size.",
  empty: "That file is empty. Choose another image.",
  unreadable: "That image couldn't be opened; the file may be damaged. Try another PNG, JPG or WEBP.",
  transparent: "That image is fully transparent, so there are no colors to find. Try another one.",
  failed: "Something went wrong while finding the colors. Try the image again, or another one.",
  clipboard: "There's no image on your clipboard. Copy an image or screenshot, then paste again.",
  notImage: "That isn't an image. Choose a PNG, JPG or WEBP.",
} as const;

/** A decoded image, from createImageBitmap or (fallback) an <img>. */
export type LoadedImage = {
  source: ImageBitmap | HTMLImageElement;
  width: number;
  height: number;
  close: () => void;
};

/** Throws ImageError("type" | "size" | "empty") for files we won't try to read. */
export function validateFile(file: File) {
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) throw new ImageError("type");
  if (file.size === 0) throw new ImageError("empty");
  if (file.size > MAX_BYTES) throw new ImageError("size");
}

function loadWithImg(file: File): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      URL.revokeObjectURL(url);
      // Browsers apply EXIF orientation to <img> by default (image-orientation: from-image).
      resolve({ source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ImageError("unreadable"));
    };
    img.src = url;
  });
}

/** Validate and decode. EXIF orientation is applied, so phone photos are upright. */
export async function loadImage(file: File): Promise<LoadedImage> {
  validateFile(file);
  let loaded: LoadedImage;
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      loaded = { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      loaded = await loadWithImg(file);
    }
  } else {
    loaded = await loadWithImg(file);
  }
  if (loaded.width === 0 || loaded.height === 0) {
    loaded.close();
    throw new ImageError("empty");
  }
  return loaded;
}

/** A 2D canvas: OffscreenCanvas where available, else a detached <canvas>. */
export function makeCanvas(width: number, height: number) {
  if (typeof OffscreenCanvas !== "undefined") {
    const c = new OffscreenCanvas(width, height);
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (ctx) return { canvas: c, ctx };
  }
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new ImageError("unreadable");
  return { canvas: c, ctx };
}

/**
 * RGBA pixels of the image scaled so its longest side is SAMPLE_SIZE px
 * (never upscaled). The buffer is fresh, so it can be transferred to the worker.
 */
export function samplePixels(img: LoadedImage, size = SAMPLE_SIZE) {
  const scale = Math.min(1, size / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const { ctx } = makeCanvas(w, h);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img.source, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h).data;
}
