import { describe, expect, it } from "vitest";

import { encodeEstimateInput, estimateProject } from "@/lib/pricing";
import { BUSINESS_KEYS, previewEstimateInput, sampleDomain } from "@/lib/project-preview";

describe("project preview", () => {
  it("prices every business through the estimator", () => {
    for (const key of BUSINESS_KEYS) {
      const plain = estimateProject(previewEstimateInput(key, []));
      const richer = estimateProject(previewEstimateInput(key, ["payments", "ai"]));
      expect(plain.low).toBeGreaterThan(0);
      expect(richer.total).toBeGreaterThan(plain.total);
      expect(richer.weeks).toBeGreaterThanOrEqual(plain.weeks);
    }
  });

  it("links to the estimator with the same choices", () => {
    const params = new URLSearchParams(encodeEstimateInput(previewEstimateInput("shop", ["payments", "i18n"])));
    expect(params.get("s")).toBe("ecommerce-stores");
    expect(params.get("f")).toBe("payments,i18n");
    expect(params.get("r")).toBe("0");
  });

  it("builds a safe sample address from any name", () => {
    expect(sampleDomain("Sharma & Sons Sweets")).toBe("sharmasonssweets.in");
    expect(sampleDomain("शर्मा")).toBe("yourbusiness.in");
    expect(sampleDomain("<script>")).toBe("script.in");
  });
});
