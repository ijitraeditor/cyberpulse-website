import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
const layout = readFileSync(join(process.cwd(), "src/app/layout.tsx"), "utf8");

const colors: Record<string, string> = {
  navy: "#002856",
  "navy-deep": "#001A3A",
  "navy-700": "#2E4B76",
  blue: "#1C8AC2",
  sky: "#75ADCF",
  gold: "#E5AE3A",
  purple: "#614495",
  teal: "#0B7367",
  gray: "#5B6770",
  paper: "#F4F6FB",
  ink: "#1A2437",
};

describe("design tokens", () => {
  for (const [name, hex] of Object.entries(colors)) {
    it(`defines --color-${name} as ${hex}`, () => {
      expect(css).toMatch(new RegExp(`--color-${name}:\\s*${hex}\\s*;`, "i"));
    });
  }

  it("maps font utilities to the font CSS variables", () => {
    expect(css).toMatch(/--font-heading:\s*var\(--font-heading-face\)/);
    expect(css).toMatch(/--font-body:\s*var\(--font-body-face\)/);
    expect(css).toMatch(/--font-mono:\s*var\(--font-mono-face\)/);
  });

  it("loads the three brand fonts in layout.tsx", () => {
    for (const f of ["Space_Grotesk", "Noto_Sans", "JetBrains_Mono"]) {
      expect(layout).toContain(f);
    }
    expect(layout).toContain('display: "swap"');
    expect(layout).toMatch(/<html\s+lang="en"/);
  });
});
