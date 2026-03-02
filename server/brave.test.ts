import { describe, expect, it } from "vitest";

describe("Brave Search API Keys", () => {
  it("should have BRAVE_SEARCH_API_KEY set", () => {
    const key = process.env.BRAVE_SEARCH_API_KEY;
    expect(key).toBeDefined();
    expect(key).not.toBe("");
    expect(key!.startsWith("BSA")).toBe(true);
  });

  it("should have BRAVE_PRO_API_KEY set", () => {
    const key = process.env.BRAVE_PRO_API_KEY;
    expect(key).toBeDefined();
    expect(key).not.toBe("");
    expect(key!.startsWith("BSA")).toBe(true);
  });

  it("should have two different keys", () => {
    const searchKey = process.env.BRAVE_SEARCH_API_KEY;
    const proKey = process.env.BRAVE_PRO_API_KEY;
    expect(searchKey).not.toBe(proKey);
  });
});
