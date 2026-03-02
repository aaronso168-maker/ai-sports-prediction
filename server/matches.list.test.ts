import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("matches.list", () => {
  it("returns matches with predictions array", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.matches.list();

    expect(Array.isArray(result)).toBe(true);
    // Each match should have predictions array
    for (const match of result) {
      expect(match).toHaveProperty("predictions");
      expect(Array.isArray(match.predictions)).toBe(true);
      expect(match).toHaveProperty("homeTeam");
      expect(match).toHaveProperty("awayTeam");
      expect(match).toHaveProperty("league");
      expect(match).toHaveProperty("status");
    }
  });

  it("returns matches with team objects", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.matches.list();

    // All matches should have homeTeamId and awayTeamId
    for (const match of result) {
      expect(match.homeTeamId).toBeDefined();
      expect(match.awayTeamId).toBeDefined();
    }
  });


  it("returns matches with league names", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.matches.list();

    // All leagues should have a name
    for (const match of result) {
      expect(match.league).toBeDefined();
      expect(typeof match.league).toBe('string');
      expect(match.league.length).toBeGreaterThan(0);
    }
  });

  it("upcoming matches have null isCorrect in predictions", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.matches.list({ status: "upcoming" });

    for (const match of result) {
      expect(match.status).toBe("upcoming");
      for (const pred of (match as any).predictions) {
        // Upcoming matches should not show prediction results
        expect(pred.isCorrect).toBeNull();
      }
    }
  });

  it("finished matches are returned with predictions", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.matches.list({ status: "finished" });

    // Finished matches should be returned
    if (result.length > 0) {
      for (const match of result) {
        expect(match.status).toBe("finished");
        // Predictions should be present
        expect(Array.isArray(match.predictions)).toBe(true);
      }
    }
  });

  it("filters matches by status", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const upcoming = await caller.matches.list({ status: "upcoming" });
    const finished = await caller.matches.list({ status: "finished" });

    // All upcoming matches should have upcoming status
    for (const match of upcoming) {
      expect(match.status).toBe("upcoming");
    }

    // All finished matches should have finished status
    for (const match of finished) {
      expect(match.status).toBe("finished");
    }
  });
});
