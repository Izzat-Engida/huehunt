/**
 * Colour names from the `color-name-list` package: the nearest named colour
 * by CIEDE2000. Name Labs are computed once per namer and cached.
 */
import { deltaE2000, hexToRgb, rgbToLab, type Lab, type PaletteColor } from "./colors";

export type NameEntry = { name: string; hex: string };

export function createNamer(list: NameEntry[]) {
  const labs: Lab[] = list.map((e) => rgbToLab(...hexToRgb(e.hex)));

  /** Nearest name to a Lab colour. */
  const nearest = (lab: Lab) => {
    let bi = 0, bd = Infinity;
    for (let i = 0; i < labs.length; i++) {
      const d = deltaE2000(lab, labs[i]);
      if (d < bd) { bd = d; bi = i; }
    }
    return list[bi].name;
  };

  /**
   * Names a palette. When two colours land on the same name, both are kept;
   * every later one is marked "(lighter)" or "(darker)" by its L* against the first.
   */
  const namePalette = <T extends Omit<PaletteColor, "name">>(colors: T[], onEach?: (done: number) => void) => {
    const firstByName = new Map<string, Lab>();
    return colors.map((c, i) => {
      let name = nearest(c.lab);
      const first = firstByName.get(name);
      if (first) name = `${name} (${c.lab[0] >= first[0] ? "lighter" : "darker"})`;
      else firstByName.set(name, c.lab);
      onEach?.(i + 1);
      return { ...c, name };
    });
  };

  return { nearest, namePalette };
}
