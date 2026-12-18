import { describe, expect, it } from "vitest";

import { creditsForDuration } from "./credits";

describe("creditsForDuration", () => {
  it.each([
    [1, 1],
    [60, 1],
    [61, 2],
    [250, 5], // 4 min 10 s → 5 crédits, comme dans le document d'architecture
    [10_800, 180],
  ])("%s s → %s crédit(s)", (seconds, credits) => {
    expect(creditsForDuration(seconds)).toBe(credits);
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])("refuse %s", (seconds) => {
    expect(() => creditsForDuration(seconds)).toThrow(RangeError);
  });
});
