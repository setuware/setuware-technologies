import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { brandIconSvg } from "@/lib/brand-icon";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("brand icon files", () => {
  it("src/app/icon.svg matches the art in src/lib/brand-icon.ts", () => {
    // If this fails, run `npm run icons:render` and commit the files it writes.
    expect(read("src/app/icon.svg")).toBe(brandIconSvg("rounded"));
  });

  it("the full-bleed source matches too", () => {
    expect(read("public/images/brand-icon-square.svg")).toBe(brandIconSvg("square"));
  });

  it("keeps the rounded tile only on the rounded variant", () => {
    expect(brandIconSvg("rounded")).toContain('rx="22"');
    expect(brandIconSvg("square")).toContain('rx="0"');
    expect(brandIconSvg("maskable")).toContain("scale(0.8)");
  });
});
