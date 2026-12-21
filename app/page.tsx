"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import Header from "@/components/Header";
import DropZone, { usePageImageInput, type Picked } from "@/components/DropZone";
import PaletteWindow from "@/components/PaletteWindow";
import { describe, hexToRgb, type PaletteColor } from "@/lib/colors";
import { downloadPaletteCard } from "@/lib/export";
import { deleteOldest, makeThumbnail, newId, readPalettes, savePalette, type SavedPalette } from "@/lib/storage";
import { HuntProvider, useHunt } from "@/lib/store";

/**
 * The example shown before the user picks an image: Hue Hunt's own output for
 * public/sample/dune.webp (Luca Zanon on Unsplash, Unsplash License).
 */
const SAMPLE: PaletteColor[] = (
  [
    ["#AAC7F1", "Sky High", 41],
    ["#F17531", "Sea Nettle", 19],
    ["#B9C6DE", "Purpletini", 15],
    ["#94B2E3", "Blue Skies Today", 9],
    ["#AA380E", "Burnt Sienna", 9],
    ["#842B0E", "Caponata", 7],
  ] as const
).map(([hex, name, percentage]) => ({ ...describe(hexToRgb(hex)), name, percentage }));

export default function Page() {
  return (
    <HuntProvider>
      <Hunt />
    </HuntProvider>
  );
}

const secondary =
  "btn-press min-h-11 flex-1 sm:flex-none rounded-[10px] border border-line-strong px-4 text-[14px] font-semibold text-white hover:border-white hover:bg-white/5";

function Hunt() {
  const { status, phase, image, palette, error, note, progress, pick, setDragging, setError, addColor, nameColor } = useHunt();
  const onFile = ({ file, note }: Picked) => pick(file, note);

  // Drag, drop and paste work on the whole page; a new image replaces the current one.
  usePageImageInput({ onFile, onDragChange: setDragging, onError: setError });

  // Saving: "Saved" belongs to the palette that was saved (adding a picked colour makes it savable again).
  const [savedFor, setSavedFor] = useState<unknown>(null);
  const [problem, setProblem] = useState<"full" | "unavailable" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pending = useRef<SavedPalette | null>(null);

  const done = phase === "done" && image;

  const trySave = (entry: SavedPalette) => {
    const res = savePalette(entry);
    if (res.ok) {
      pending.current = null;
      setProblem(null);
      setSavedFor(palette);
    } else {
      pending.current = entry;
      setProblem(res.reason);
    }
  };

  const save = () => {
    if (!image) return;
    trySave({ id: newId(), createdAt: Date.now(), thumbnail: makeThumbnail(image.loaded), colors: palette, name: image.fileName });
  };

  // Storage full: remove the oldest palettes, a few at a time, until this one fits.
  const freeRoomAndSave = () => {
    const entry = pending.current;
    if (!entry) return;
    for (let left = readPalettes().length; left > 0; left = readPalettes().length) {
      deleteOldest(Math.min(3, left));
      if (savePalette(entry).ok) {
        pending.current = null;
        setProblem(null);
        setSavedFor(palette);
        return;
      }
    }
    setProblem("unavailable");
  };

  const download = async () => {
    if (!image) return;
    try {
      await downloadPaletteCard(palette, image.fileName);
      setNotice(null);
    } catch {
      setNotice("Couldn't create the PNG in this browser. Copy the values instead.");
    }
  };

  const found = palette.filter((c) => !c.picked).length;
  const busy =
    phase === "processing"
      ? {
          name: image?.fileName ?? "Opening image…",
          preview: image?.url ?? "",
          message: image ? `Finding colors… ${Math.round(progress)}%` : "Opening the image…",
          note: note ?? undefined,
        }
      : done
        ? {
            name: image.fileName,
            preview: image.url,
            message: `${found} ${found === 1 ? "color" : "colors"} found`,
            note: note ?? undefined,
            actions: (
              <>
                {savedFor === palette ? (
                  <Link
                    href="/palettes/"
                    className="btn-press inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center rounded-[10px] border border-gold/70 px-4 text-[14px] font-semibold text-gold hover:border-gold hover:bg-gold/10"
                  >
                    Saved · My palettes
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={save}
                    className="btn-press min-h-11 flex-1 sm:flex-none rounded-[10px] bg-gold px-4 text-[14px] font-semibold text-ink hover:bg-gold-hover"
                  >
                    Save palette
                  </button>
                )}
                <button type="button" onClick={download} className={secondary}>
                  Download PNG
                </button>
              </>
            ),
          }
        : null;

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
          <DropZone onFile={onFile} busy={busy} />
          {problem ? (
            <div role="alert" className="mx-auto mt-2 flex max-w-[720px] flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[14px] text-error">
              <span>
                {problem === "full"
                  ? "Your saved palettes have filled this browser's storage."
                  : "This browser isn't letting Hue Hunt save (private browsing can block it). Copy the values instead."}
              </span>
              {problem === "full" && (
                <>
                  <button type="button" onClick={freeRoomAndSave} className="min-h-11 font-semibold text-white underline underline-offset-4">
                    Delete oldest and save
                  </button>
                  <Link href="/palettes/" className="inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-4">
                    Manage palettes
                  </Link>
                </>
              )}
            </div>
          ) : (
            <p role="alert" className="mt-2 min-h-6 text-[14px] text-error">
              {error ?? notice}
            </p>
          )}
        </div>

        {/* The window rises to the bottom of the screen; only its empty tail fades into the hills. */}
        <div className="mt-4 flex w-full flex-1 flex-col text-left [mask-image:linear-gradient(#000_calc(100%_-_88px),transparent)]">
          {done ? (
            <PaletteWindow
              key={image.url}
              label={image.fileName}
              image={{ kind: "live", loaded: image.loaded, src: image.url, alt: `Your image, ${image.fileName}` }}
              colors={palette}
              dragging={status === "dragging"}
              nameColor={nameColor}
              onAddColor={addColor}
            />
          ) : (
            <PaletteWindow
              key="example"
              label="Example · dune.webp"
              image={{ kind: "static", src: "/sample/dune.webp", alt: "Example photo: an orange sand dune under a blue sky", width: 800, height: 600 }}
              colors={SAMPLE}
              dragging={status === "dragging"}
            />
          )}
        </div>
      </main>
    </>
  );
}
