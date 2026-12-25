import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("header bundle", () => {
  // The menu data reads every service and industry page's content. Importing
  // it from a client component ships all of that text as JavaScript.
  it.each(["navbar", "mega-menu", "nav-menu-types"])("%s does not import the menu data", (name) => {
    const source = readFileSync(`src/components/layout/${name}.tsx`.replace("types.tsx", "types.ts"), "utf8");
    expect(source).not.toMatch(/from "[^"]*nav-menu-data"/);
    expect(source).not.toMatch(/^import (?!type)[^;]*from "@\/lib\/(content|industries)"/m);
  });
});
