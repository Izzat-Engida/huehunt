/** Checking a picked image before colour extraction, with user-facing errors. */

export type ImageErrorCode = "not-image" | "unreadable" | "empty";

export class ImageError extends Error {
  constructor(public code: ImageErrorCode) {
    super(code);
  }
}

/** One message per failure, each naming the problem and what to do next. */
export const IMAGE_ERRORS: Record<ImageErrorCode | "transparent" | "clipboard", string> = {
  "not-image": "That file isn't an image. Choose a PNG, JPG or WEBP.",
  unreadable: "This browser couldn't open that image. HEIC and some RAW photos don't open here; try a PNG, JPG or WEBP.",
  empty: "That image has no pixels to read. Try another one.",
  transparent: "That image is fully transparent, so there are no colors to find. Try another one.",
  clipboard: "There's no image on your clipboard. Copy an image or screenshot, then paste again.",
};

/**
 * Decode the file to make sure this browser can read it. Validating by
 * decoding (not by MIME type) lets AVIF, GIF and camera formats through
 * wherever the browser supports them.
 */
export async function readImage(file: File) {
  if (file.type && !file.type.startsWith("image/")) throw new ImageError("not-image");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageError("unreadable");
  }
  if (bitmap.width === 0 || bitmap.height === 0) {
    bitmap.close();
    throw new ImageError("empty");
  }
  return bitmap;
}
