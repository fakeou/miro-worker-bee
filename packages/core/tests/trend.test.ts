import { describe, expect, it } from "vitest";
import { computeTrendChange } from "../src/trend";

describe("computeTrendChange", () => {
  it("uses the documented v1 weights for job and salary deltas", () => {
    expect(
      computeTrendChange({
        jobDeltaPct: 10,
        salaryDeltaPct: 5,
      }),
    ).toBe(8.5);
  });

  it("supports negative movement with the same deterministic formula", () => {
    expect(
      computeTrendChange({
        jobDeltaPct: -20,
        salaryDeltaPct: 10,
      }),
    ).toBe(-11);
  });
});
