import { describe, expect, it } from "vitest";
import { toCssVariables, toTailwindConfig } from "../export";

const colors = [
  { hex: "#1A2B3C", name: "Midnight Blue" },
  { hex: "#FFFFFF", name: "White" },
  { hex: "#1B2C3D", name: "Midnight Blue" },
];

describe("export", () => {
  it("CSS variables are numbered with the name as a comment", () => {
    expect(toCssVariables(colors)).toBe(
      ":root {\n  --color-1: #1a2b3c; /* Midnight Blue */\n  --color-2: #ffffff; /* White */\n  --color-3: #1b2c3d; /* Midnight Blue */\n}",
    );
  });
  it("Tailwind keys are kebab-case and deduplicated", () => {
    expect(toTailwindConfig(colors)).toBe(
      "colors: {\n  'midnight-blue': '#1a2b3c',\n  'white': '#ffffff',\n  'midnight-blue-2': '#1b2c3d',\n}",
    );
  });
});
