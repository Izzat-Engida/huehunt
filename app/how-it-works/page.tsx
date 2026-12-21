import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";

export const metadata: Metadata = { title: "How it works · Hue Hunt" };

const STEPS = [
  {
    title: "Pick a picture",
    body: "Take a photo, choose an image, or paste a screenshot. It stays on your device; nothing is uploaded.",
  },
  {
    title: "Hue Hunt finds the colors",
    body: "The image is shrunk and its pixels are grouped into six main colors (k-means in CIELAB, the color space closest to how eyes see).",
  },
  {
    title: "Every color gets a name",
    body: "Each color is matched to the nearest of thousands of named colors, and you get its HEX, RGB and HSL values, ready to copy.",
  },
];

export default function HowItWorks() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-[640px] flex-1 px-4 pt-10 pb-[calc(var(--hills-h)+24px)] sm:px-6 sm:pt-16">
        <h1 className="text-[40px] leading-[1.04] font-medium tracking-[-0.036em] text-white sm:text-[56px]">
          How it works
        </h1>
        <ol className="mt-8 space-y-6">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-line-strong font-mono text-[13px] text-mist"
              >
                {i + 1}
              </span>
              <div>
                <h2 className="text-[18px] font-semibold text-white">{s.title}</h2>
                <p className="mt-1 text-[17px] leading-[1.55] text-mist">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link
          href="/"
          className="btn-press mt-10 inline-flex min-h-12 items-center rounded-[10px] bg-gold px-[26px] text-[15px] font-semibold text-ink hover:bg-gold-hover"
        >
          Find colors in an image
        </Link>
      </main>
    </>
  );
}
