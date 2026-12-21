import { describe, expect, it } from "vitest";
import { deltaE2000, extractPalette, NoOpaquePixelsError, rgbToLab, type Lab } from "../colors";

const near = (a: number, b: number, tol = 0.01) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

/** RGBA buffer of `n` pixels of one colour. */
function solid(n: number, [r, g, b]: [number, number, number], a = 255) {
  const px = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) px.set([r, g, b, a], i * 4);
  return px;
}
function concat(...parts: Uint8ClampedArray[]) {
  const out = new Uint8ClampedArray(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

describe("sRGB → CIELAB", () => {
  it("white is L* 100, a* 0, b* 0", () => {
    const [L, a, b] = rgbToLab(255, 255, 255);
    near(L, 100);
    near(a, 0);
    near(b, 0);
  });
  it("black is L* 0", () => {
    const [L, a, b] = rgbToLab(0, 0, 0);
    near(L, 0);
    near(a, 0);
    near(b, 0);
  });
  it("#FF0000 is L* 53.24, a* 80.09, b* 67.20", () => {
    const [L, a, b] = rgbToLab(255, 0, 0);
    near(L, 53.24);
    near(a, 80.09);
    near(b, 67.2);
  });
});

// Sharma, Wu & Dalal (2005), "The CIEDE2000 color-difference formula", Table 1.
const SHARMA: [Lab, Lab, number][] = [
  [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
  [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615],
  [[50, 2.8361, -74.02], [50, 0, -82.7485], 3.4412],
  [[50, -1.3802, -84.2814], [50, 0, -82.7485], 1.0],
  [[50, -1.1848, -84.8006], [50, 0, -82.7485], 1.0],
  [[50, -0.9009, -85.5211], [50, 0, -82.7485], 1.0],
  [[50, 0, 0], [50, -1, 2], 2.3669],
  [[50, -1, 2], [50, 0, 0], 2.3669],
  [[50, 2.49, -0.001], [50, -2.49, 0.0009], 7.1792],
  [[50, 2.49, -0.001], [50, -2.49, 0.001], 7.1792],
  [[50, 2.49, -0.001], [50, -2.49, 0.0011], 7.2195],
  [[50, 2.49, -0.001], [50, -2.49, 0.0012], 7.2195],
  [[50, -0.001, 2.49], [50, 0.0009, -2.49], 4.8045],
  [[50, -0.001, 2.49], [50, 0.001, -2.49], 4.8045],
  [[50, -0.001, 2.49], [50, 0.0011, -2.49], 4.7461],
  [[50, 2.5, 0], [50, 0, -2.5], 4.3065],
  [[50, 2.5, 0], [73, 25, -18], 27.1492],
  [[50, 2.5, 0], [61, -5, 29], 22.8977],
  [[50, 2.5, 0], [56, -27, -3], 31.903],
  [[50, 2.5, 0], [58, 24, 15], 19.4535],
  [[50, 2.5, 0], [50, 3.1736, 0.5854], 1.0],
  [[50, 2.5, 0], [50, 3.2972, 0], 1.0],
  [[50, 2.5, 0], [50, 1.8634, 0.5757], 1.0],
  [[50, 2.5, 0], [50, 3.2592, 0.335], 1.0],
  [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
  [[63.0109, -31.0961, -5.8663], [62.8187, -29.7946, -4.0864], 1.263],
  [[61.2901, 3.7196, -5.3901], [61.4292, 2.248, -4.962], 1.8731],
  [[35.0831, -44.1164, 3.7933], [35.0232, -40.0716, 1.5901], 1.8645],
  [[22.7233, 20.0904, -46.694], [23.0331, 14.973, -42.5619], 2.0373],
  [[36.4612, 47.858, 18.3852], [36.2715, 50.5065, 21.2231], 1.4146],
  [[90.8027, -2.0831, 1.441], [91.1528, -1.6435, 0.0447], 1.4441],
  [[90.9257, -0.5406, -0.9208], [88.6381, -0.8985, -0.7239], 1.5381],
  [[6.7747, -0.2908, -2.4247], [5.8714, -0.0985, -2.2286], 0.6377],
  [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
];

describe("CIEDE2000", () => {
  it.each(SHARMA.map(([a, b, e], i) => [i + 1, a, b, e] as const))("Sharma pair %i", (_, a, b, expected) => {
    near(deltaE2000(a, b), expected, 0.0001);
  });
  it("is symmetric", () => {
    for (const [a, b] of SHARMA) near(deltaE2000(a, b), deltaE2000(b, a), 1e-9);
  });
});

describe("extractPalette", () => {
  it("a 50/50 red/blue image gives two colours at ~50% each", () => {
    const pal = extractPalette(concat(solid(5000, [255, 0, 0]), solid(5000, [0, 0, 255])));
    expect(pal).toHaveLength(2);
    expect(pal.map((c) => c.hex).sort()).toEqual(["#0000FF", "#FF0000"]);
    for (const c of pal) near(c.percentage, 50, 1);
  });

  it("a solid colour gives one colour at 100%", () => {
    const pal = extractPalette(solid(4000, [18, 120, 90]));
    expect(pal).toHaveLength(1);
    expect(pal[0].hex).toBe("#12785A");
    expect(pal[0].percentage).toBe(100);
  });

  it("the same image twice gives an identical palette (seeded)", () => {
    const px = new Uint8ClampedArray(200 * 150 * 4);
    let s = 7;
    for (let i = 0; i < px.length; i += 4) {
      s = (s * 1103515245 + 12345) >>> 0;
      px.set([s & 255, (s >> 8) & 255, (s >> 16) & 255, 255], i);
    }
    expect(extractPalette(px.slice())).toEqual(extractPalette(px.slice()));
  });

  it("skips pixels with alpha < 125", () => {
    const pal = extractPalette(concat(solid(3000, [255, 0, 0], 124), solid(1000, [0, 128, 0])));
    expect(pal).toHaveLength(1);
    expect(pal[0].hex).toBe("#008000");
  });

  it("throws for a fully transparent image", () => {
    expect(() => extractPalette(solid(100, [10, 10, 10], 0))).toThrow(NoOpaquePixelsError);
  });

  it("keeps at most 6, sorted by share, summing to 100", () => {
    const blocks = [
      [255, 0, 0], [0, 160, 0], [0, 0, 255], [255, 220, 0], [255, 0, 200], [0, 220, 220], [120, 60, 0], [255, 255, 255],
    ] as const;
    const pal = extractPalette(concat(...blocks.map((c, i) => solid(400 + i * 50, [...c]))));
    expect(pal.length).toBeLessThanOrEqual(6);
    expect(pal.reduce((s, c) => s + c.percentage, 0)).toBe(100);
    for (let i = 1; i < pal.length; i++) expect(pal[i - 1].percentage).toBeGreaterThanOrEqual(pal[i].percentage);
  });

  it("keeps a small but distinct accent (a red spot in a green field)", () => {
    const pal = extractPalette(concat(solid(9800, [40, 130, 50]), solid(200, [220, 20, 30])));
    expect(pal.map((c) => c.hex)).toEqual(["#288232", "#DC141E"]);
    expect(pal.map((c) => c.percentage)).toEqual([98, 2]);
  });

  it("folds small in-between blends into their nearest colour", () => {
    // Red and white halves with a 2% band of pink where they meet (anti-aliasing).
    const pal = extractPalette(concat(solid(4900, [237, 51, 52]), solid(4900, [235, 235, 238]), solid(200, [236, 150, 152])));
    expect(pal).toHaveLength(2);
    expect(pal.reduce((s, c) => s + c.percentage, 0)).toBe(100);
  });

  it("reports isLight from relative luminance", () => {
    expect(extractPalette(solid(100, [255, 255, 255]))[0].isLight).toBe(true);
    expect(extractPalette(solid(100, [20, 20, 60]))[0].isLight).toBe(false);
  });
});
