/** Shared output formats for a palette (used by the sample and the results screen). */

export type NamedColor = { hex: string; name: string; pct: number };

/** "Sail to the Sea" -> "sail-to-the-sea"; keeps names usable as CSS/Tailwind keys. */
export function slugify(name: string) {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "color";
}

/** Unique slugs: a repeated name gets -2, -3… so no key overwrites another. */
function keys(colors: NamedColor[]) {
  const seen = new Map<string, number>();
  return colors.map((c) => {
    const base = slugify(c.name);
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  });
}

export function toCssVariables(colors: NamedColor[]) {
  const k = keys(colors);
  return `:root {\n${colors.map((c, i) => `  --${k[i]}: ${c.hex};`).join("\n")}\n}`;
}

export function toTailwindConfig(colors: NamedColor[]) {
  const k = keys(colors);
  return `colors: {\n${colors.map((c, i) => `  "${k[i]}": "${c.hex}",`).join("\n")}\n}`;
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
