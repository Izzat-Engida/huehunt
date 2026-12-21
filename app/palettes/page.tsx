"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import Palette from "@/components/Palette";
import { downloadPaletteCard, toCssVariables, toTailwindConfig } from "@/lib/export";
import { deletePalette, restorePalette, useSavedPalettes, type SavedPalette } from "@/lib/storage";
import { useCopy } from "@/lib/useCopy";

const secondary =
  "btn-press min-h-11 rounded-[10px] border border-line-strong px-4 text-[14px] font-semibold text-white hover:border-white hover:bg-white/5";

const dateFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function PalettesPage() {
  const palettes = useSavedPalettes();
  const { copy, say, message } = useCopy(4000);
  const [openId, setOpenId] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ palette: SavedPalette; index: number } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const open = palettes.find((p) => p.id === openId) ?? null;

  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open]);

  const remove = (p: SavedPalette) => {
    const index = palettes.findIndex((x) => x.id === p.id);
    if (!deletePalette(p.id).ok) return say("Couldn't delete it; this browser blocked storage.");
    setOpenId(null);
    setUndo({ palette: p, index });
    say(`Deleted ${p.name}`);
  };

  const download = async (p: SavedPalette) => {
    try {
      await downloadPaletteCard(p.colors, p.name);
      say("Downloaded the palette as a PNG");
    } catch {
      say("Couldn't create the PNG in this browser. Copy the values instead.");
    }
  };

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-8 pb-[calc(var(--hills-h)*0.7)] sm:px-12 sm:pt-11">
        {open ? (
          <>
            <button
              type="button"
              onClick={() => setOpenId(null)}
              className="-ml-2 inline-flex min-h-11 items-center rounded-[10px] px-2 text-[15px] font-medium text-mist hover:text-white"
            >
              ← All palettes
            </button>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
              <div className="flex min-w-0 items-center gap-4">
                {open.thumbnail && (
                  // eslint-disable-next-line @next/next/no-img-element -- stored data URL
                  <img src={open.thumbnail} alt="" className="size-16 shrink-0 rounded-[10px] object-cover" />
                )}
                <div className="min-w-0">
                  <h1 ref={heading} tabIndex={-1} className="truncate text-[32px] leading-tight font-medium tracking-[-0.03em] text-white outline-none sm:text-[40px]">
                    {open.name}
                  </h1>
                  <p className="font-mono text-[13px] text-mist">Saved {dateFmt.format(open.createdAt)}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button type="button" className={secondary} onClick={() => copy(toCssVariables(open.colors), "CSS variables")}>
                  Copy as CSS variables
                </button>
                <button type="button" className={secondary} onClick={() => copy(toTailwindConfig(open.colors), "Tailwind config")}>
                  Copy as Tailwind config
                </button>
                <button type="button" className={secondary} onClick={() => download(open)}>
                  Download PNG
                </button>
                <button type="button" className={`${secondary} text-error`} onClick={() => remove(open)}>
                  Delete
                </button>
              </div>
            </div>
            <section aria-label="Palette" className="mt-6 rounded-[14px] border border-line bg-panel px-4 py-1 sm:px-5">
              <Palette colors={open.colors} onCopy={copy} />
            </section>
          </>
        ) : (
          <>
            <h1 className="text-[40px] leading-[1.04] font-medium tracking-[-0.036em] text-white sm:text-[56px]">My palettes</h1>
            <p className="mt-3 text-[17px] text-mist sm:text-[18px]">Saved in this browser only. Clearing site data removes them.</p>

            {palettes.length === 0 ? (
              <div className="mt-10 rounded-[14px] border border-line bg-panel px-6 py-12 text-center">
                <p className="text-[18px] font-semibold text-white">No saved palettes yet</p>
                <p className="mx-auto mt-2 max-w-[30em] text-[16px] text-mist">
                  Find the colors in a photo, then choose Save palette to keep it here.
                </p>
                <Link
                  href="/"
                  className="btn-press mt-6 inline-flex min-h-12 items-center rounded-[10px] bg-gold px-[26px] text-[15px] font-semibold text-ink hover:bg-gold-hover"
                >
                  Find colors in a photo
                </Link>
              </div>
            ) : (
              <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {palettes.map((p) => (
                  <li key={p.id} className="rounded-[14px] border border-line bg-panel p-3">
                    <button
                      type="button"
                      onClick={() => setOpenId(p.id)}
                      className="group block w-full rounded-[10px] text-left"
                      aria-label={`Open ${p.name}, ${p.colors.length} colors`}
                    >
                      <span className="flex h-20 overflow-hidden rounded-[8px]" aria-hidden="true">
                        {p.colors.map((c, i) => (
                          <span key={i} style={{ background: c.hex, flexGrow: Math.max(c.percentage, 4) }} />
                        ))}
                      </span>
                      <span className="mt-3 flex items-center gap-3">
                        {p.thumbnail && (
                          // eslint-disable-next-line @next/next/no-img-element -- stored data URL
                          <img src={p.thumbnail} alt="" className="size-10 shrink-0 rounded-[8px] object-cover" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-semibold text-white group-hover:underline">{p.name}</span>
                          <span className="block font-mono text-[12px] text-mist">
                            {p.colors.length} colors · {dateFmt.format(p.createdAt)}
                          </span>
                        </span>
                      </span>
                    </button>
                    <div className="mt-3 flex gap-2">
                      <button type="button" className={`${secondary} flex-1`} onClick={() => copy(toCssVariables(p.colors), "CSS variables")}>
                        Copy CSS
                      </button>
                      <button type="button" className={secondary} onClick={() => remove(p)} aria-label={`Delete ${p.name}`}>
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[max(24px,env(safe-area-inset-bottom))] z-20 flex justify-center px-4">
          {message && (
            <p className="toast pointer-events-auto flex items-center gap-3 rounded-[10px] border border-line bg-panel px-4 py-2 text-[14px] font-medium text-white">
              {message}
              {undo && message.startsWith("Deleted") && (
                <button
                  type="button"
                  onClick={() => {
                    restorePalette(undo.palette, undo.index);
                    setUndo(null);
                    say("Restored");
                  }}
                  className="min-h-9 rounded-[8px] px-2 font-semibold text-gold hover:bg-gold/10"
                >
                  Undo
                </button>
              )}
            </p>
          )}
        </div>
      </main>
    </>
  );
}
