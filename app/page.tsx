"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import DropZone, { type Picked } from "@/components/DropZone";
import SampleWindow from "@/components/SampleWindow";
import { IMAGE_ERRORS, ImageError, readImage } from "@/lib/image";

type Busy = { name: string; preview: string; message: string; note?: string };

export default function Home() {
  const [busy, setBusy] = useState<Busy | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Each pick gets a number, so a slow earlier image can't overwrite a newer one.
  const pickId = useRef(0);
  const preview = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (preview.current) URL.revokeObjectURL(preview.current);
    },
    [],
  );

  const onFile = useCallback(async ({ file, note }: Picked) => {
    const id = ++pickId.current;
    setError(null);
    if (preview.current) URL.revokeObjectURL(preview.current);
    preview.current = URL.createObjectURL(file);
    const name = file.name || "Pasted image";
    setBusy({ name, preview: preview.current, message: "Opening the image…", note });

    try {
      const bitmap = await readImage(file);
      if (id !== pickId.current) return bitmap.close();
      setBusy({ name, preview: preview.current, message: "Finding colors…", note });
      // Colour extraction (lib/colors.ts in a Web Worker) takes over from here in the next step.
      bitmap.close();
    } catch (e) {
      if (id !== pickId.current) return;
      setBusy(null);
      setError(e instanceof ImageError ? IMAGE_ERRORS[e.code] : IMAGE_ERRORS.unreadable);
    }
  }, []);

  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col items-center px-4 pt-8 text-center sm:px-12 sm:pt-11">
        <h1 className="max-w-[880px] text-[44px] leading-[1.04] font-medium tracking-[-0.036em] text-balance text-white sm:text-[72px] sm:leading-[1.02]">
          Color palette finder for your photos
        </h1>
        <p className="mt-5 max-w-[52em] text-[17px] leading-[1.55] text-pretty text-mist sm:text-[18px]">
          Six main colors from any picture, ready to copy as HEX, RGB or HSL. Nothing leaves your device.
        </p>

        <div className="mt-7 w-full">
          <DropZone onFile={onFile} onDragChange={setDragging} onError={setError} busy={busy} />
          <p role="alert" className="mt-2 min-h-6 text-[14px] text-error">
            {error}
          </p>
        </div>

        {/* The window rises to the bottom of the screen; only its empty tail fades into the hills. */}
        <div className="mt-4 flex w-full flex-1 flex-col text-left [mask-image:linear-gradient(#000_calc(100%_-_88px),transparent)]">
          <SampleWindow dragging={dragging} />
        </div>
      </main>
    </>
  );
}
