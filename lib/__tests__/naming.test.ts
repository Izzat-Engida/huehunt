import { colornames } from "color-name-list";
import { describe, expect, it } from "vitest";
import { describe as describeColor, rgbToLab } from "../colors";
import { createNamer } from "../naming";

const namer = createNamer(colornames);

describe("naming", () => {
  it("#FF0000 gets a name containing Red", () => {
    expect(namer.nearest(rgbToLab(255, 0, 0))).toMatch(/red/i);
  });

  it("an exact list entry gets its own name", () => {
    const entry = colornames.find((c) => c.hex.toLowerCase() === "#c93f38")!;
    expect(namer.nearest(rgbToLab(0xc9, 0x3f, 0x38))).toBe(entry.name);
  });

  it("marks a repeated name as (lighter) or (darker) by L*", () => {
    // Same colour, L* nudged by ±0.05: all three are nearest to the same name.
    const base = { ...describeColor([200, 30, 30]), percentage: 60 };
    const nudge = (dL: number) => ({ ...base, lab: [base.lab[0] + dL, base.lab[1], base.lab[2]] as typeof base.lab });
    const lighter = { ...nudge(0.05), percentage: 30 };
    const darker = { ...nudge(-0.05), percentage: 10 };
    const [a, b, c] = namer.namePalette([base, lighter, darker]);
    expect(b.name).toBe(`${a.name} (lighter)`);
    expect(c.name).toBe(`${a.name} (darker)`);
  });
});
