"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ACCEPTED_TYPES, IMAGE_ERRORS } from "@/lib/image";

export type Picked = {
  file: File;
  /** Shown to the user when the input needed explaining, e.g. several files dropped. */
  note?: string;
};

type Props = {
  onFile: (picked: Picked) => void;
  /** While an image is being worked on: what to show in place of the two buttons. */
  busy?: { name: string; preview: string; message: string; note?: string; actions?: ReactNode } | null;
};

function hasFiles(e: DragEvent) {
  return Array.from(e.dataTransfer?.types ?? []).includes("Files");
}

type InputHandlers = {
  onFile: (picked: Picked) => void;
  /** True while a file is dragged anywhere over the page. */
  onDragChange?: (over: boolean) => void;
  onError?: (message: string) => void;
};

/**
 * Page-wide image input: drag and drop anywhere, and paste from the clipboard.
 * Lives with the page (not the buttons) so it keeps working on the results screen.
 */
export function usePageImageInput(handlers: InputHandlers) {
  const cb = useRef(handlers);
  useEffect(() => {
    cb.current = handlers;
  });

  useEffect(() => {
    const take = (files: File[], source: "drop" | "paste") => {
      const images = files.filter((f) => !f.type || f.type.startsWith("image/"));
      if (images.length === 0) {
        cb.current.onError?.(source === "paste" ? IMAGE_ERRORS.clipboard : IMAGE_ERRORS.notImage);
        return;
      }
      const note = files.length > 1 ? `Using the first of ${files.length} files.` : undefined;
      cb.current.onFile({ file: images[0], note });
    };

    // dragenter/leave fire for every element crossed; count them so the highlight doesn't flicker.
    let depth = 0;
    const set = (v: boolean) => cb.current.onDragChange?.(v);
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (++depth === 1) set(true);
    };
    const over = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    };
    const leave = () => {
      if (depth === 0) return;
      if (--depth === 0) set(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      set(false);
      take(Array.from(e.dataTransfer?.files ?? []), "drop");
    };
    const paste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, [contenteditable='true']")) return;
      const files = Array.from(e.clipboardData?.items ?? [])
        .filter((i) => i.kind === "file")
        .map((i) => i.getAsFile())
        .filter((f): f is File => !!f);
      if (files.length === 0) {
        // Pasting plain text on this page can only mean "I thought I had an image".
        cb.current.onError?.(IMAGE_ERRORS.clipboard);
        return;
      }
      e.preventDefault();
      take(files, "paste");
    };

    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
      window.removeEventListener("paste", paste);
    };
  }, []);
}

/**
 * Picking an image: "Choose a photo", "Take a photo" (touch devices only,
 * where the camera exists), drag and drop anywhere on the page, and paste
 * from the clipboard. A new image is always accepted, even while busy:
 * it replaces the one being worked on.
 */
export default function DropZone({ onFile, busy }: Props) {
  const pickRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const againRef = useRef<HTMLButtonElement>(null);

  // Latest callbacks for the window listeners, without re-binding them.
  const cb = useRef({ onFile });
  useEffect(() => {
    cb.current = { onFile };
  });

  // Move focus to the status's own button, so it isn't left on a control that vanished.
  const wasBusy = useRef(false);
  useEffect(() => {
    if (busy && !wasBusy.current) againRef.current?.focus();
    wasBusy.current = !!busy;
  }, [busy]);


  const fromInput = (input: HTMLInputElement) => {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files[0]) cb.current.onFile({ file: files[0] });
  };

  return (
    <div className="flex w-full flex-col items-center">
      {busy ? (
        <div className="flex w-full max-w-[720px] flex-wrap items-center gap-3 rounded-[14px] border border-line bg-white/5 p-2 pr-3 text-left">
          {busy.preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local object URL
            <img src={busy.preview} alt="" className="size-12 shrink-0 rounded-[8px] object-cover" />
          ) : (
            <span aria-hidden="true" className="size-12 shrink-0 rounded-[8px] bg-white/5" />
          )}
          <div className="min-w-0 flex-1 basis-[calc(100%-60px)] sm:basis-0" role="status" aria-live="polite">
            <p className="truncate font-mono text-[13px] font-medium text-white">{busy.name}</p>
            <p className="text-[14px] text-mist">
              {busy.message}
              {busy.note ? ` ${busy.note}` : ""}
            </p>
          </div>
          {busy.actions}
          <button
            ref={againRef}
            type="button"
            onClick={() => pickRef.current?.click()}
            className="btn-press min-h-11 flex-1 rounded-[10px] border border-line-strong px-4 text-[14px] font-semibold text-white hover:border-white hover:bg-white/5 sm:flex-none"
          >
            Choose another
          </button>
        </div>
      ) : (
        <>
          {/* DOM order matches the phone layout (camera first); from sm up the primary sits on the left. */}
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row-reverse sm:justify-center">
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="btn-press hidden min-h-12 w-full rounded-[10px] border border-line-strong px-[26px] text-[15px] font-semibold text-white hover:border-white hover:bg-white/5 pointer-coarse:block sm:w-auto"
            >
              Take a photo
            </button>
            <button
              type="button"
              onClick={() => pickRef.current?.click()}
              className="btn-press min-h-12 w-full rounded-[10px] bg-gold px-[26px] text-[15px] font-semibold text-ink hover:bg-gold-hover sm:w-auto"
            >
              Choose a photo
            </button>
          </div>
          <p className="mt-3 font-mono text-[13px] text-haze">
            <span className="pointer-coarse:hidden">or paste or drop an image anywhere</span>
            <span className="hidden pointer-coarse:inline">PNG, JPG or WEBP</span>
          </p>
        </>
      )}

      <input
        ref={pickRef}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => fromInput(e.currentTarget)}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => fromInput(e.currentTarget)}
      />
    </div>
  );
}
