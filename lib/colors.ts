/**
 * Colour maths for Hue Hunt: sRGB ↔ CIELAB, CIEDE2000, k-means (k-means++
 * init) in Lab, palette extraction and colour naming. Pure functions with no
 * DOM, so they run inside the Web Worker (lib/worker.ts).
 */

export type RGB = [number, number, number];
export type Lab = [number, number, number];

export type PaletteColor = {
  hex: string;
  rgb: RGB;
  /** [hue 0–360, saturation %, lightness %] */
  hsl: [number, number, number];
  /** Share of the (opaque) image, whole percent; a palette's values sum to 100. */
  pct: number;
  name: string;
};

/* ───────────── Conversions ───────────── */

const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => toLinear(i));

const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);

/** sRGB (0–255) to CIELAB, D65 white. */
export function rgbToLab(r: number, g: number, b: number): Lab {
  const R = LINEAR[r], G = LINEAR[g], B = LINEAR[b];
  const x = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047;
  const y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
  const z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883;
  const fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function toHex([r, g, b]: RGB) {
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function hexToRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
}

export function toHsl([r, g, b]: RGB): [number, number, number] {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, Math.round(l * 100)];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  return [h % 360, Math.round(s * 100), Math.round(l * 100)];
}

/* ───────────── CIEDE2000 ───────────── */

const rad = Math.PI / 180;
const POW25_7 = 25 ** 7;

/** CIEDE2000 colour difference (kL = kC = kH = 1). */
export function deltaE2000(l1: number, a1: number, b1: number, l2: number, a2: number, b2: number) {
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2);
  const Cbar7 = ((C1 + C2) / 2) ** 7;
  const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + POW25_7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h1p = C1p === 0 ? 0 : (Math.atan2(b1, a1p) / rad + 360) % 360;
  const h2p = C2p === 0 ? 0 : (Math.atan2(b2, a2p) / rad + 360) % 360;

  const dLp = l2 - l1;
  const dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad);

  const Lbp = (l1 + l2) / 2;
  const Cbp = (C1p + C2p) / 2;
  let hbp = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) > 180) hbp += h1p + h2p < 360 ? 360 : -360;
    hbp /= 2;
  }
  const T =
    1 -
    0.17 * Math.cos((hbp - 30) * rad) +
    0.24 * Math.cos(2 * hbp * rad) +
    0.32 * Math.cos((3 * hbp + 6) * rad) -
    0.2 * Math.cos((4 * hbp - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hbp - 275) / 25) ** 2));
  const Cbp7 = Cbp ** 7;
  const Rc = 2 * Math.sqrt(Cbp7 / (Cbp7 + POW25_7));
  const Sl = 1 + (0.015 * (Lbp - 50) ** 2) / Math.sqrt(20 + (Lbp - 50) ** 2);
  const Sc = 1 + 0.045 * Cbp;
  const Sh = 1 + 0.015 * Cbp * T;
  const Rt = -Math.sin(2 * dTheta * rad) * Rc;

  const L = dLp / Sl, C = dCp / Sc, H = dHp / Sh;
  return Math.sqrt(L * L + C * C + H * H + Rt * C * H);
}

/* ───────────── k-means in Lab ───────────── */

// Seeded so the same image always gives the same palette.
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class NoOpaquePixelsError extends Error {
  constructor() {
    super("transparent");
  }
}

/**
 * The image's main colours from RGBA pixels (already downscaled to ~150px wide).
 * Transparent pixels (alpha < 128) are skipped. Returns up to k colours,
 * largest share first; clusters that end up empty or nearly identical
 * (ΔE00 < 2.5) are merged, so a flat image can give fewer than k.
 */
export function extractPalette(pixels: Uint8ClampedArray, k = 6): Omit<PaletteColor, "name">[] {
  // Collect opaque pixels as Lab (for clustering) and RGB (for the reported colour).
  const n0 = pixels.length / 4;
  const lab = new Float32Array(n0 * 3);
  const rgb = new Uint8Array(n0 * 3);
  let n = 0;
  for (let i = 0; i < n0; i++) {
    if (pixels[i * 4 + 3] < 128) continue;
    const r = pixels[i * 4], g = pixels[i * 4 + 1], b = pixels[i * 4 + 2];
    const [L, A, B] = rgbToLab(r, g, b);
    lab[n * 3] = L; lab[n * 3 + 1] = A; lab[n * 3 + 2] = B;
    rgb[n * 3] = r; rgb[n * 3 + 1] = g; rgb[n * 3 + 2] = b;
    n++;
  }
  if (n === 0) throw new NoOpaquePixelsError();

  const rand = mulberry32(0x5eed);
  const dist2 = (i: number, c: Float32Array, j: number) => {
    const dl = lab[i * 3] - c[j * 3], da = lab[i * 3 + 1] - c[j * 3 + 1], db = lab[i * 3 + 2] - c[j * 3 + 2];
    return dl * dl + da * da + db * db;
  };

  // k-means++ initialisation.
  const kk = Math.min(k, n);
  const centers = new Float32Array(kk * 3);
  const first = Math.floor(rand() * n);
  centers.set(lab.subarray(first * 3, first * 3 + 3), 0);
  const best = new Float64Array(n).fill(Infinity);
  for (let c = 1; c < kk; c++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const d = dist2(i, centers, c - 1);
      if (d < best[i]) best[i] = d;
      sum += best[i];
    }
    let pick = 0;
    if (sum > 0) {
      let r = rand() * sum;
      while (pick < n - 1 && (r -= best[pick]) > 0) pick++;
    } else {
      pick = Math.floor(rand() * n);
    }
    centers.set(lab.subarray(pick * 3, pick * 3 + 3), c * 3);
  }

  // Lloyd iterations until assignments settle.
  const assign = new Int32Array(n).fill(-1);
  const sums = new Float64Array(kk * 3);
  const counts = new Int32Array(kk);
  for (let iter = 0; iter < 30; iter++) {
    let changed = 0;
    for (let i = 0; i < n; i++) {
      let bi = 0, bd = Infinity;
      for (let c = 0; c < kk; c++) {
        const d = dist2(i, centers, c);
        if (d < bd) { bd = d; bi = c; }
      }
      if (assign[i] !== bi) { assign[i] = bi; changed++; }
    }
    sums.fill(0);
    counts.fill(0);
    for (let i = 0; i < n; i++) {
      const c = assign[i];
      sums[c * 3] += lab[i * 3]; sums[c * 3 + 1] += lab[i * 3 + 1]; sums[c * 3 + 2] += lab[i * 3 + 2];
      counts[c]++;
    }
    for (let c = 0; c < kk; c++) {
      if (!counts[c]) continue;
      centers[c * 3] = sums[c * 3] / counts[c];
      centers[c * 3 + 1] = sums[c * 3 + 1] / counts[c];
      centers[c * 3 + 2] = sums[c * 3 + 2] / counts[c];
    }
    if (changed === 0) break;
  }

  // Each cluster's colour is the mean sRGB of its pixels (what the eye sees in the image).
  type Group = { r: number; g: number; b: number; count: number; lab: Lab };
  let groups: Group[] = [];
  const rs = new Float64Array(kk * 3);
  for (let i = 0; i < n; i++) {
    const c = assign[i];
    rs[c * 3] += rgb[i * 3]; rs[c * 3 + 1] += rgb[i * 3 + 1]; rs[c * 3 + 2] += rgb[i * 3 + 2];
  }
  for (let c = 0; c < kk; c++) {
    if (!counts[c]) continue;
    groups.push({
      r: rs[c * 3] / counts[c], g: rs[c * 3 + 1] / counts[c], b: rs[c * 3 + 2] / counts[c],
      count: counts[c],
      lab: [centers[c * 3], centers[c * 3 + 1], centers[c * 3 + 2]],
    });
  }

  // Merge clusters a person couldn't tell apart.
  groups.sort((a, b) => b.count - a.count);
  const merged: Group[] = [];
  for (const g of groups) {
    const twin = merged.find((m) => deltaE2000(...m.lab, ...g.lab) < 2.5);
    if (!twin) { merged.push({ ...g }); continue; }
    const t = twin.count + g.count;
    twin.r = (twin.r * twin.count + g.r * g.count) / t;
    twin.g = (twin.g * twin.count + g.g * g.count) / t;
    twin.b = (twin.b * twin.count + g.b * g.count) / t;
    twin.count = t;
  }
  groups = merged.sort((a, b) => b.count - a.count);

  // Whole percentages that add up to exactly 100 (largest remainder).
  const raw = groups.map((g) => (g.count / n) * 100);
  const pcts = raw.map(Math.floor);
  let left = 100 - pcts.reduce((s, v) => s + v, 0);
  raw
    .map((v, i) => [v - Math.floor(v), i] as const)
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => { if (left > 0) { pcts[i]++; left--; } });

  return groups.map((g, i) => {
    const c: RGB = [Math.round(g.r), Math.round(g.g), Math.round(g.b)];
    return { hex: toHex(c), rgb: c, hsl: toHsl(c), pct: pcts[i] };
  });
}

/* ───────────── Naming ───────────── */

export type NameEntry = { name: string; hex: string };

/** Builds a namer over a colour-name list: nearest entry by CIEDE2000. */
export function createNamer(list: NameEntry[]) {
  const labs = new Float32Array(list.length * 3);
  list.forEach((e, i) => {
    const [r, g, b] = hexToRgb(e.hex);
    labs.set(rgbToLab(r, g, b), i * 3);
  });
  return (rgb: RGB) => {
    const [L, A, B] = rgbToLab(...rgb);
    let bi = 0, bd = Infinity;
    for (let i = 0; i < list.length; i++) {
      const d = deltaE2000(L, A, B, labs[i * 3], labs[i * 3 + 1], labs[i * 3 + 2]);
      if (d < bd) { bd = d; bi = i; }
    }
    return list[bi].name;
  };
}
