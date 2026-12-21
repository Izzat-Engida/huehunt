import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";

export const metadata: Metadata = { title: "Page not found · Hue Hunt" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center px-4 pt-16 pb-[calc(var(--hills-h)+24px)] text-center sm:px-6 sm:pt-24">
        <h1 className="text-[40px] leading-[1.04] font-medium tracking-[-0.036em] text-white sm:text-[56px]">
          This page isn&apos;t here
        </h1>
        <p className="mt-4 max-w-[30em] text-[17px] leading-[1.55] text-mist sm:text-[18px]">
          The link may be old, or the page hasn&apos;t been built yet. Your saved palettes are safe on this device.
        </p>
        <Link
          href="/"
          className="btn-press mt-8 inline-flex min-h-12 items-center rounded-[10px] bg-gold px-[26px] text-[15px] font-semibold text-ink hover:bg-gold-hover"
        >
          Find colors in a photo
        </Link>
      </main>
    </>
  );
}
