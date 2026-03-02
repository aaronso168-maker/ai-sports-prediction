import { describe, expect, it } from "vitest";

describe("Together AI API Key", () => {
  it("should have TOGETHER_API_KEY environment variable set", () => {
    const key = process.env.TOGETHER_API_KEY;
    expect(key).toBeDefined();
    expect(key).not.toBe("");
    expect(key!.startsWith("tgp_")).toBe(true);
  });
});
