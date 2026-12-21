// Dev aid: compares extraction settings on real photos (skipped unless HUEHUNT_SWEEP_DIR is set).
import { existsSync, readFileSync } from "node:fs";
import { colornames } from "color-name-list";
import { it } from "vitest";
import { deltaE2000, extractPalette, type ExtractOptions } from "../colors";
import { createNamer } from "../naming";

const dir = process.env.HUEHUNT_SWEEP_DIR;
const settings: ExtractOptions[] = JSON.parse(process.env.HUEHUNT_SWEEP ?? "[{}]");
it.skipIf(!dir || !existsSync(dir))("sweep", () => {
  const namer = createNamer(colornames);
  for (const name of ["dune", "facade", "street", "beach"]) {
    const px = new Uint8ClampedArray(readFileSync(`${dir}/${name}.rgba`));
    console.log(`\n== ${name}`);
    for (const s of settings) {
      const t = performance.now();
      const pal = namer.namePalette(extractPalette(px.slice(), s));
      let minGap = Infinity;
      for (let i = 0; i < pal.length; i++) for (let j = i + 1; j < pal.length; j++) minGap = Math.min(minGap, deltaE2000(pal[i].lab, pal[j].lab));
      console.log(`${JSON.stringify(s)} (${(performance.now() - t).toFixed(0)}ms, n=${pal.length}, minΔE=${minGap.toFixed(1)}): ` + pal.map((c) => `${c.hex} ${c.percentage}% ${c.name}`).join(" | "));
    }
  }
});
