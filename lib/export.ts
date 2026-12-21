/** Copy and export formats for a palette. */

export type ExportColor = { hex: string; name: string; percentage?: number; isLight?: boolean };

/** "Sail to the Sea (lighter)" -> "sail-to-the-sea-lighter". */
export function kebab(name: string) {
  const s = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || "color";
}

/** Kebab-case keys, deduplicated with -2, -3… so no key overwrites another. */
export function uniqueKeys(colors: ExportColor[]) {
  const seen = new Map<string, number>();
  return colors.map((c) => {
    const base = kebab(c.name);
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  });
}

/** Names may contain anything; keep them from closing the CSS comment. */
const commentSafe = (s: string) => s.replace(/\*\//g, "* /");

export function toCssVariables(colors: ExportColor[]) {
  const lines = colors.map((c, i) => `  --color-${i + 1}: ${c.hex.toLowerCase()}; /* ${commentSafe(c.name)} */`);
  return `:root {\n${lines.join("\n")}\n}`;
}

export function toTailwindConfig(colors: ExportColor[]) {
  const keys = uniqueKeys(colors);
  const lines = colors.map((c, i) => `  '${keys[i]}': '${c.hex.toLowerCase()}',`);
  return `colors: {\n${lines.join("\n")}\n}`;
}

/** Copy text; resolves false when the browser refuses (no permission, insecure context). */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/* ───────────── PNG palette card ───────────── */

const W = 1200;
const H = 630;

function cssVar(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** Shortens text with an ellipsis until it fits maxWidth. */
function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxWidth) t = t.slice(0, -1);
  return t + "…";
}

/** Draws the 1200×630 palette card in the app's style. */
export async function drawPaletteCard(colors: ExportColor[], title: string) {
  await document.fonts?.ready;
  const sans = cssVar("--font-instrument", "system-ui, sans-serif");
  const mono = cssVar("--font-dm-mono", "ui-monospace, monospace");
  const logo = cssVar("--font-funnel", sans);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");

  // Night sky ground.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#010208");
  sky.addColorStop(0.5, "#030820");
  sky.addColorStop(1, "#0A1636");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Header: logo mark, wordmark, image name.
  const PAD = 64;
  const cells = ["#DAFA9C", "#FFFFFF", "#5C5C5C", "#5C5C5C", "#DAFA9C", "#FFFFFF"];
  cells.forEach((c, i) => {
    ctx.fillStyle = c;
    rounded(ctx, PAD + (i % 3) * 13, 54 + Math.floor(i / 3) * 13, 10, 10, 2);
    ctx.fill();
  });
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `500 30px ${logo}`;
  ctx.textBaseline = "middle";
  ctx.fillText("Hue Hunt", PAD + 52, 66);
  ctx.fillStyle = "#B9C4E6";
  ctx.font = `500 18px ${mono}`;
  ctx.textAlign = "right";
  ctx.fillText(fit(ctx, title, 520), W - PAD, 66);
  ctx.textAlign = "left";

  // Swatch columns.
  const n = Math.max(1, colors.length);
  const gap = 16;
  const top = 120;
  const colW = (W - PAD * 2 - gap * (n - 1)) / n;
  const swatchH = 360;
  colors.forEach((c, i) => {
    const x = PAD + i * (colW + gap);
    ctx.fillStyle = c.hex;
    rounded(ctx, x, top, colW, swatchH, 10);
    ctx.fill();
    // HEX on the swatch, in a colour that reads on it.
    ctx.fillStyle = c.isLight ? "#0A1435" : "#FFFFFF";
    ctx.font = `500 18px ${mono}`;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(c.hex.toUpperCase(), x + 16, top + swatchH - 20);
    // Name and share under it.
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `600 22px ${sans}`;
    ctx.fillText(fit(ctx, c.name, colW), x, top + swatchH + 44);
    if (c.percentage) {
      ctx.fillStyle = "#B9C4E6";
      ctx.font = `500 16px ${mono}`;
      ctx.fillText(`${c.percentage}%`, x, top + swatchH + 74);
    }
  });

  return canvas;
}

/** Saves the palette card as a PNG file. */
export async function downloadPaletteCard(colors: ExportColor[], title: string) {
  const canvas = await drawPaletteCard(colors, title);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  if (!blob) throw new Error("png");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${kebab(title.replace(/\.[a-z0-9]+$/i, "")) || "palette"}-palette.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
