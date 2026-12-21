/**
 * Colour maths for Hue Hunt: sRGB → linear RGB → XYZ (D65) → CIELAB,
 * CIEDE2000, and palette extraction (seeded k-means++ in Lab). Pure functions
 * with no DOM, so they run in the Web Worker (lib/palette.worker.ts) and in tests.
 */

export type RGB = [number, number, number];
export type Lab = [number, number, number];

export type PaletteColor = {
  hex: string;
  rgb: RGB;
  /** [hue 0–360, saturation %, lightness %] */
  hsl: [number, number, number];
  lab: Lab;
  /** Whole percent of the palette's pixels; a palette's values sum to 100. Picked colours are 0. */
  percentage: number;
  name: string;
  /** Relative luminance > 0.5: use dark text on this swatch. */
  isLight: boolean;
  /** Added by the user with the picker, not found by extraction. */
  picked?: boolean;
};

/* ───────────── Conversions ───────────── */

/** sRGB channel (0–255) to linear light (0–1). */
export function srgbToLinear(c: number) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}
const LINEAR = Float64Array.from({ length: 256 }, (_, i) => srgbToLinear(i));

/** Linear RGB to CIE XYZ, D65 (sRGB primaries). */
export function linearToXyz(r: number, g: number, b: number): [number, number, number] {
  return [
    0.4124564 * r + 0.3575761 * g + 0.1804375 * b,
    0.2126729 * r + 0.7151522 * g + 0.072175 * b,
    0.0193339 * r + 0.119192 * g + 0.9503041 * b,
  ];
}

const WHITE = [0.95047, 1, 1.08883] as const; // D65
const EPS = 216 / 24389;
const KAPPA = 24389 / 27;
const f = (t: number) => (t > EPS ? Math.cbrt(t) : (KAPPA * t + 16) / 116);

export function xyzToLab(x: number, y: number, z: number): Lab {
  const fx = f(x / WHITE[0]), fy = f(y / WHITE[1]), fz = f(z / WHITE[2]);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** sRGB (0–255) to CIELAB (D65). */
export function rgbToLab(r: number, g: number, b: number): Lab {
  return xyzToLab(...linearToXyz(LINEAR[r], LINEAR[g], LINEAR[b]));
}

/** WCAG relative luminance (0–1). */
export function relativeLuminance([r, g, b]: RGB) {
  return 0.2126 * LINEAR[r] + 0.7152 * LINEAR[g] + 0.0722 * LINEAR[b];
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

/** Everything about one colour except its name and share. */
export function describe(rgb: RGB): Omit<PaletteColor, "name" | "percentage"> {
  return {
    hex: toHex(rgb),
    rgb,
    hsl: toHsl(rgb),
    lab: rgbToLab(...rgb),
    isLight: relativeLuminance(rgb) > 0.5,
  };
}

/* ───────────── CIEDE2000 ───────────── */

const RAD = Math.PI / 180;
const POW25_7 = 25 ** 7;

/** CIEDE2000 colour difference (kL = kC = kH = 1), per Sharma, Wu & Dalal (2005). */
export function deltaE2000([l1, a1, b1]: Lab, [l2, a2, b2]: Lab) {
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2);
  const Cbar7 = ((C1 + C2) / 2) ** 7;
  const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + POW25_7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h1p = C1p === 0 ? 0 : (Math.atan2(b1, a1p) / RAD + 360) % 360;
  const h2p = C2p === 0 ? 0 : (Math.atan2(b2, a2p) / RAD + 360) % 360;

  const dLp = l2 - l1;
  const dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * RAD);

  const Lbp = (l1 + l2) / 2;
  const Cbp = (C1p + C2p) / 2;
  let hbp = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) > 180) hbp += h1p + h2p < 360 ? 360 : -360;
    hbp /= 2;
  }
  const T =
    1 -
    0.17 * Math.cos((hbp - 30) * RAD) +
    0.24 * Math.cos(2 * hbp * RAD) +
    0.32 * Math.cos((3 * hbp + 6) * RAD) -
    0.2 * Math.cos((4 * hbp - 63) * RAD);
  const dTheta = 30 * Math.exp(-(((hbp - 275) / 25) ** 2));
  const Cbp7 = Cbp ** 7;
  const Rc = 2 * Math.sqrt(Cbp7 / (Cbp7 + POW25_7));
  const Sl = 1 + (0.015 * (Lbp - 50) ** 2) / Math.sqrt(20 + (Lbp - 50) ** 2);
  const Sc = 1 + 0.045 * Cbp;
  const Sh = 1 + 0.015 * Cbp * T;
  const Rt = -Math.sin(2 * dTheta * RAD) * Rc;

  const L = dLp / Sl, C = dCp / Sc, H = dHp / Sh;
  return Math.sqrt(L * L + C * C + H * H + Rt * C * H);
}

/* ───────────── Palette extraction ───────────── */

/** Small, fast, seedable PRNG: the same seed gives the same sequence. */
export function mulberry32(seed: number) {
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

export type ExtractOptions = {
  k?: number;
  maxIterations?: number;
  /** Stop when no centroid moves more than this (ΔE, Euclidean in Lab). */
  tolerance?: number;
  /** Merge clusters closer than this (CIEDE2000). */
  mergeBelow?: number;
  /** Clusters with at least this share of pixels (0–1) are always kept. */
  minShare?: number;
  /** A smaller cluster is kept as an accent only if it is at least this far (ΔE00) from every larger one. */
  accentDistance?: number;
  /** Below this share (0–1) a cluster is never kept. */
  floorShare?: number;
  /** How many colours to keep at most. */
  keep?: number;
  /** Pixels with alpha below this are skipped. */
  minAlpha?: number;
  seed?: number;
  /** Progress 0–100 through the extraction (naming is reported by the worker). */
  onProgress?: (value: number) => void;
};

/**
 * The main colours of an image from RGBA pixels:
 * 1. k-means++ (seeded, k = 10) in Lab;
 * 2. merge clusters closer than ΔE00 5 (people can't tell them apart at a glance);
 * 3. keep every cluster of 3%+, plus smaller ones that are true accents (ΔE00 ≥ 20
 *    from every larger colour and not a blend between two of them);
 * 4. fold the rest into their nearest kept colour, keep at most 6.
 * Percentages are shares of the whole (opaque) image and sum to 100.
 * Returns colours without names, largest share first.
 */
export function extractPalette(pixels: Uint8ClampedArray, opts: ExtractOptions = {}): Omit<PaletteColor, "name">[] {
  const {
    k = 10,
    maxIterations = 20,
    tolerance = 0.5,
    mergeBelow = 5,
    minShare = 0.03,
    accentDistance = 20,
    floorShare = 0.005,
    keep = 6,
    minAlpha = 125,
    seed = 0x5eed,
    onProgress,
  } = opts;

  // Opaque pixels as Lab (for clustering) and sRGB (for the reported colour).
  const total = pixels.length / 4;
  const lab = new Float64Array(total * 3);
  const rgb = new Uint8Array(total * 3);
  let n = 0;
  for (let i = 0; i < total; i++) {
    if (pixels[i * 4 + 3] < minAlpha) continue;
    const r = pixels[i * 4], g = pixels[i * 4 + 1], b = pixels[i * 4 + 2];
    const L = rgbToLab(r, g, b);
    lab[n * 3] = L[0]; lab[n * 3 + 1] = L[1]; lab[n * 3 + 2] = L[2];
    rgb[n * 3] = r; rgb[n * 3 + 1] = g; rgb[n * 3 + 2] = b;
    n++;
  }
  if (n === 0) throw new NoOpaquePixelsError();
  onProgress?.(10);

  const rand = mulberry32(seed);
  const kk = Math.min(k, n);
  const centers = new Float64Array(kk * 3);
  const d2 = (i: number, c: number) => {
    const dl = lab[i * 3] - centers[c * 3], da = lab[i * 3 + 1] - centers[c * 3 + 1], db = lab[i * 3 + 2] - centers[c * 3 + 2];
    return dl * dl + da * da + db * db;
  };

  // k-means++ initialisation: each new centre is drawn with probability ∝ D².
  const first = Math.floor(rand() * n);
  centers.set(lab.subarray(first * 3, first * 3 + 3), 0);
  const nearest = new Float64Array(n).fill(Infinity);
  let used = 1;
  for (let c = 1; c < kk; c++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const d = d2(i, c - 1);
      if (d < nearest[i]) nearest[i] = d;
      sum += nearest[i];
    }
    if (sum === 0) break; // fewer distinct colours than k
    let r = rand() * sum;
    let pick = 0;
    while (pick < n - 1 && (r -= nearest[pick]) > 0) pick++;
    centers.set(lab.subarray(pick * 3, pick * 3 + 3), c * 3);
    used++;
  }
  onProgress?.(20);

  // Lloyd iterations.
  const assign = new Int32Array(n);
  const counts = new Int32Array(used);
  const sums = new Float64Array(used * 3);
  for (let iter = 0; iter < maxIterations; iter++) {
    for (let i = 0; i < n; i++) {
      let bi = 0, bd = Infinity;
      for (let c = 0; c < used; c++) {
        const d = d2(i, c);
        if (d < bd) { bd = d; bi = c; }
      }
      assign[i] = bi;
    }
    counts.fill(0);
    sums.fill(0);
    for (let i = 0; i < n; i++) {
      const c = assign[i];
      counts[c]++;
      sums[c * 3] += lab[i * 3]; sums[c * 3 + 1] += lab[i * 3 + 1]; sums[c * 3 + 2] += lab[i * 3 + 2];
    }
    let moved = 0;
    for (let c = 0; c < used; c++) {
      if (!counts[c]) continue;
      const L = sums[c * 3] / counts[c], A = sums[c * 3 + 1] / counts[c], B = sums[c * 3 + 2] / counts[c];
      moved = Math.max(moved, Math.hypot(L - centers[c * 3], A - centers[c * 3 + 1], B - centers[c * 3 + 2]));
      centers[c * 3] = L; centers[c * 3 + 1] = A; centers[c * 3 + 2] = B;
    }
    onProgress?.(20 + Math.round(((iter + 1) / maxIterations) * 60));
    if (moved < tolerance) break;
  }

  // One group per cluster: its centroid (Lab) and mean sRGB (the colour the eye sees).
  type Group = { lab: Lab; r: number; g: number; b: number; count: number };
  const rs = new Float64Array(used * 3);
  for (let i = 0; i < n; i++) {
    const c = assign[i];
    rs[c * 3] += rgb[i * 3]; rs[c * 3 + 1] += rgb[i * 3 + 1]; rs[c * 3 + 2] += rgb[i * 3 + 2];
  }
  let groups: Group[] = [];
  for (let c = 0; c < used; c++) {
    if (!counts[c]) continue;
    groups.push({
      lab: [centers[c * 3], centers[c * 3 + 1], centers[c * 3 + 2]],
      r: rs[c * 3] / counts[c], g: rs[c * 3 + 1] / counts[c], b: rs[c * 3 + 2] / counts[c],
      count: counts[c],
    });
  }

  // Merge the closest pair while it is under the threshold (weighted by pixel count).
  for (;;) {
    let bi = -1, bj = -1, bd = mergeBelow;
    for (let i = 0; i < groups.length; i++)
      for (let j = i + 1; j < groups.length; j++) {
        const d = deltaE2000(groups[i].lab, groups[j].lab);
        if (d < bd) { bd = d; bi = i; bj = j; }
      }
    if (bi < 0) break;
    const a = groups[bi], b = groups[bj], t = a.count + b.count;
    const mix = (x: number, y: number) => (x * a.count + y * b.count) / t;
    groups[bi] = {
      lab: [mix(a.lab[0], b.lab[0]), mix(a.lab[1], b.lab[1]), mix(a.lab[2], b.lab[2])],
      r: mix(a.r, b.r), g: mix(a.g, b.g), b: mix(a.b, b.b),
      count: t,
    };
    groups.splice(bj, 1);
  }
  onProgress?.(90);

  // Choose what to keep: every cluster of minShare or more, plus small clusters
  // that are true accents (far from every larger colour). Small clusters that
  // are not (blends at edges, noise) are folded into their nearest kept colour,
  // so percentages stay shares of the whole image.
  groups.sort((x, y) => y.count - x.count);
  const major = groups.filter((g) => g.count / n >= minShare);
  // A blend: the colour sits on the straight sRGB line between two larger colours
  // (that's what anti-aliased edges and soft transitions produce).
  const isBlend = (g: Group) => {
    const larger = groups.filter((o) => o.count > g.count);
    for (let i = 0; i < larger.length; i++)
      for (let j = i + 1; j < larger.length; j++) {
        const a = larger[i], b = larger[j];
        const ab = [b.r - a.r, b.g - a.g, b.b - a.b], ag = [g.r - a.r, g.g - a.g, g.b - a.b];
        const len2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
        if (len2 === 0) continue;
        const t = (ab[0] * ag[0] + ab[1] * ag[1] + ab[2] * ag[2]) / len2;
        if (t <= 0.05 || t >= 0.95) continue;
        const off = Math.hypot(ag[0] - t * ab[0], ag[1] - t * ab[1], ag[2] - t * ab[2]);
        if (off < 14) return true;
      }
    return false;
  };
  const accents = groups.filter(
    (g) =>
      g.count / n < minShare &&
      g.count / n >= floorShare &&
      groups.every((o) => o.count <= g.count || deltaE2000(o.lab, g.lab) >= accentDistance) &&
      !isBlend(g),
  );
  const kept = [...major, ...accents].slice(0, keep);
  if (kept.length === 0) kept.push(groups[0]);
  const counts2 = kept.map((g) => g.count);
  for (const g of groups) {
    if (kept.includes(g)) continue;
    let bi = 0, bd = Infinity;
    kept.forEach((k2, i) => {
      const d = deltaE2000(k2.lab, g.lab);
      if (d < bd) { bd = d; bi = i; }
    });
    counts2[bi] += g.count;
  }
  const order = kept.map((g, i) => ({ g, count: counts2[i] })).sort((x, y) => y.count - x.count);
  groups = order.map((o) => ({ ...o.g, count: o.count }));

  // Whole percentages of the image that sum to exactly 100 (largest remainder).
  const raw = groups.map((g) => (g.count / n) * 100);
  const pcts = raw.map(Math.floor);
  let left = 100 - pcts.reduce((s, v) => s + v, 0);
  raw
    .map((v, i) => [v - Math.floor(v), i] as const)
    .sort((x, y) => y[0] - x[0])
    .forEach(([, i]) => {
      if (left > 0) { pcts[i]++; left--; }
    });

  onProgress?.(100);
  return groups.map((g, i) => ({
    ...describe([Math.round(g.r), Math.round(g.g), Math.round(g.b)]),
    percentage: pcts[i],
  }));
}
