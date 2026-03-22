import { describe, expect, it } from "vitest";
import { sampleFamilies } from "../src/fixtures/sampleFamilies";

describe("sample family coverage", () => {
  it("defines between 20 and 30 career families", () => {
    expect(sampleFamilies.length).toBeGreaterThanOrEqual(20);
    expect(sampleFamilies.length).toBeLessThanOrEqual(30);
  });
});
