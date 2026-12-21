// Prints the example palette for public/sample/dune.webp from a raw RGBA dump (dev aid; skipped without the dump).
import { existsSync, readFileSync } from "node:fs";
import { colornames } from "color-name-list";
import { it } from "vitest";
import { extractPalette } from "../colors";
import { createNamer } from "../naming";

const dump = process.env.HUEHUNT_SAMPLE_RGBA;
it.skipIf(!dump || !existsSync(dump))("prints the sample palette", () => {
  const pal = createNamer(colornames).namePalette(extractPalette(new Uint8ClampedArray(readFileSync(dump!))));
  console.log(pal.map((c) => `${c.hex} ${c.percentage}% ${c.name}`).join("\n"));
});
