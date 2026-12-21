import type { CSSProperties } from "react";

/**
 * Night sky background: gradient, stars, gold sparkles (fixed to the viewport)
 * and the two hills (anchored to the bottom of the page).
 *
 * Stars are plain absolutely-positioned spans rather than one big SVG so that
 * the twinkle (opacity / transform only) runs on the compositor instead of
 * repainting a full-screen SVG every frame.
 */

// Deterministic PRNG so server HTML and client hydration agree.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Star = {
  x: number;
  y: number;
  r: number;
  base: number;
  twinkle: boolean;
  dur: number;
  delay: number;
  desktopOnly: boolean;
};

const STARS: Star[] = (() => {
  const rand = mulberry32(20261221);
  return Array.from({ length: 84 }, (_, i) => {
    const y = Math.pow(rand(), 1.35) * 62; // denser near the top
    return {
      x: rand() * 100,
      y,
      r: 0.8 + rand() * 0.9, // 0.8 – 1.7px
      base: 0.45 + rand() * 0.5,
      twinkle: i % 4 === 0,
      dur: 2.4 + rand() * 3.4,
      delay: -rand() * 6,
      desktopOnly: i % 2 === 1,
    };
  });
})();

// Kept below the header strip (y > 14%) and out to the sides, clear of the
// logo and the hero copy; the inner ones are hidden on phones.
const SPARKLES = [
  { x: 5, y: 26, s: 14, dur: 4.6, delay: -1.2, phone: true },
  { x: 17, y: 52, s: 10, dur: 3.4, delay: -2.6, phone: false },
  { x: 82, y: 18, s: 12, dur: 5.2, delay: -0.4, phone: false },
  { x: 92, y: 40, s: 16, dur: 4.1, delay: -3.1, phone: true },
  { x: 76, y: 58, s: 9, dur: 3.8, delay: -1.8, phone: false },
];

function Sparkle({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <path
        d="M10 0 C10.9 6.2 13.8 9.1 20 10 C13.8 10.9 10.9 13.8 10 20 C9.1 13.8 6.2 10.9 0 10 C6.2 9.1 9.1 6.2 10 0 Z"
        fill="#F5D98B"
      />
    </svg>
  );
}

export default function Sky() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{
        background: "linear-gradient(180deg, #010208 0%, #030820 50%, #0A1636 100%)",
      }}
    >
      {/* Stars thin out behind the hero text so none reads as stray punctuation. */}
      <div
        className="absolute inset-x-0 top-0 h-[65vh]"
        style={{
          maskImage: "radial-gradient(ellipse 50% 42% at 50% 38%, transparent 60%, #000 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 50% 42% at 50% 38%, transparent 60%, #000 100%)",
        }}
      >
        {STARS.map((s, i) => (
          <span
            key={i}
            className={`absolute rounded-full bg-white ${s.twinkle ? "star-twinkle" : ""} ${
              s.desktopOnly ? "hidden sm:block" : ""
            }`}
            style={
              {
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: s.r * 2,
                height: s.r * 2,
                opacity: s.base,
                "--lo": (s.base * 0.3).toFixed(2),
                "--hi": s.base.toFixed(2),
                "--dur": `${s.dur.toFixed(2)}s`,
                "--delay": `${s.delay.toFixed(2)}s`,
              } as CSSProperties
            }
          />
        ))}
        {SPARKLES.map((s, i) => (
          <span
            key={`g${i}`}
            className={`sparkle-twinkle absolute ${s.phone ? "block" : "hidden sm:block"}`}
            style={
              {
                left: `${s.x}%`,
                top: `${s.y}%`,
                filter: "drop-shadow(0 0 4px rgba(245,217,139,0.55))",
                "--dur": `${s.dur}s`,
                "--delay": `${s.delay}s`,
              } as CSSProperties
            }
          >
            <Sparkle size={s.s} />
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Two layered hills. Drawn in a 1440×300 box stretched to the page width;
 * the strip height is `--hills-h` in globals.css.
 */
export function Hills() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 block w-full"
      style={{ height: "var(--hills-h)" }}
      viewBox="0 0 1440 300"
      preserveAspectRatio="none"
    >
      <path
        d="M0 78 C180 34 420 36 620 92 C820 146 1010 104 1200 62 C1320 38 1400 46 1440 58 L1440 300 L0 300 Z"
        fill="#070E26"
      />
      <path
        d="M0 128 C130 118 300 116 450 140 C650 172 860 212 1080 198 C1240 188 1360 168 1440 160 L1440 300 L0 300 Z"
        fill="#02040D"
      />
    </svg>
  );
}
