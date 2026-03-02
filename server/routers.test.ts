import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock db module
vi.mock("./db", () => ({
  getAllTeams: vi.fn().mockResolvedValue([
    { id: 1, name: "曼城", nameEn: "Manchester City", league: "英超", attackRating: 85, defenseRating: 80, midfieldRating: 88, formRating: 90, homeAdvantage: 75, awayStrength: 80 },
    { id: 2, name: "利物浦", nameEn: "Liverpool", league: "英超", attackRating: 82, defenseRating: 78, midfieldRating: 85, formRating: 85, homeAdvantage: 80, awayStrength: 75 },
  ]),
  getTeamById: vi.fn().mockImplementation((id: number) => {
    const teams: Record<number, any> = {
      1: { id: 1, name: "曼城", nameEn: "Manchester City", league: "英超", attackRating: 85, defenseRating: 80 },
      2: { id: 2, name: "利物浦", nameEn: "Liverpool", league: "英超", attackRating: 82, defenseRating: 78 },
    };
    return Promise.resolve(teams[id] || null);
  }),
  getAllMatches: vi.fn().mockResolvedValue([
    { id: 1, homeTeamId: 1, awayTeamId: 2, league: "英超", status: "upcoming", matchDate: new Date("2026-03-02T20:00:00Z"), homeScore: null, awayScore: null },
  ]),
  getMatchById: vi.fn().mockResolvedValue({
    id: 1, homeTeamId: 1, awayTeamId: 2, league: "英超", status: "upcoming",
    matchDate: new Date("2026-03-02T20:00:00Z"), homeScore: null, awayScore: null,
    recentForm: null, headToHead: null, injuries: null, weather: null, venue: null,
  }),
  getUpcomingMatches: vi.fn().mockResolvedValue([
    { id: 1, homeTeamId: 1, awayTeamId: 2, league: "英超", status: "upcoming", matchDate: new Date("2026-03-02T20:00:00Z") },
  ]),
  getLiveMatches: vi.fn().mockResolvedValue([]),
  getLiveDataForMatch: vi.fn().mockResolvedValue([]),
  getLatestLiveData: vi.fn().mockResolvedValue(null),
  getPredictionsForMatch: vi.fn().mockResolvedValue([
    { id: 1, matchId: 1, type: "full_over_under", confidence: 78, analysis: "Test analysis", prediction: { line: 2.5, over: 0.55, under: 0.45 }, recommendedAction: "大2.5球", isCorrect: null },
  ]),
  getPredictionAccuracy: vi.fn().mockResolvedValue({ total: 100, correct: 72, rate: 72 }),
  getRecentPredictions: vi.fn().mockResolvedValue([
    { id: 1, matchId: 1, type: "full_over_under", confidence: 78, analysis: "Test", prediction: {}, recommendedAction: "大2.5球", isCorrect: null },
  ]),
  getAlerts: vi.fn().mockResolvedValue([]),
  getUnreadAlerts: vi.fn().mockResolvedValue([]),
  getStrategyReports: vi.fn().mockResolvedValue([]),
  getAllUsers: vi.fn().mockResolvedValue([
    { id: 1, openId: "test-user", name: "Test User", email: "test@test.com", role: "user", membershipLevel: "free", membershipExpiry: null },
    { id: 2, openId: "admin-user", name: "Admin", email: "admin@test.com", role: "admin", membershipLevel: "premium", membershipExpiry: new Date("2027-01-01") },
  ]),
  getDashboardStats: vi.fn().mockResolvedValue({
    totalUsers: 10, vipUsers: 3, totalMatches: 25, liveMatches: 2, upcomingMatches: 5, totalPredictions: 100, accuracy: 72,
  }),
  getComboAnalyses: vi.fn().mockResolvedValue([]),
  getDailyPicks: vi.fn().mockResolvedValue([]),
  getLatestDailyPicks: vi.fn().mockResolvedValue([]),
  getNewsForMatch: vi.fn().mockResolvedValue([]),
  getRecentNews: vi.fn().mockResolvedValue([]),
  updateUserMembership: vi.fn().mockResolvedValue(undefined),
  createMembershipLog: vi.fn().mockResolvedValue(undefined),
  getMembershipLogs: vi.fn().mockResolvedValue([]),
  insertLiveData: vi.fn().mockResolvedValue(undefined),
  createPrediction: vi.fn().mockResolvedValue(undefined),
  updatePredictionResult: vi.fn().mockResolvedValue(undefined),
  createAlert: vi.fn().mockResolvedValue(undefined),
  markAlertRead: vi.fn().mockResolvedValue(undefined),
  markAllAlertsRead: vi.fn().mockResolvedValue(undefined),
  createTeam: vi.fn().mockResolvedValue(undefined),
  updateTeam: vi.fn().mockResolvedValue(undefined),
  deleteTeam: vi.fn().mockResolvedValue(undefined),
  createMatch: vi.fn().mockResolvedValue(undefined),
  updateMatch: vi.fn().mockResolvedValue(undefined),
  deleteMatch: vi.fn().mockResolvedValue(undefined),
  createDailyPick: vi.fn().mockResolvedValue(undefined),
  updateDailyPickStatus: vi.fn().mockResolvedValue(undefined),
  createMatchNewsItem: vi.fn().mockResolvedValue(undefined),
  deleteNewsForMatch: vi.fn().mockResolvedValue(undefined),
  createStrategyReport: vi.fn().mockResolvedValue(undefined),
  updateStrategyReport: vi.fn().mockResolvedValue(undefined),
  deleteStrategyReport: vi.fn().mockResolvedValue(undefined),
  getAllStrategyReports: vi.fn().mockResolvedValue([]),
  createComboAnalysis: vi.fn().mockResolvedValue(undefined),
  updateComboStatus: vi.fn().mockResolvedValue(undefined),
  getUserById: vi.fn().mockImplementation((id: number) => {
    const users: Record<number, any> = {
      1: { id: 1, openId: "test-user", name: "Test User", email: "test@test.com", role: "user", membershipLevel: "free", membershipExpiry: null },
      2: { id: 2, openId: "admin-user", name: "Admin", email: "admin@test.com", role: "admin", membershipLevel: "premium", membershipExpiry: new Date("2027-01-01") },
    };
    return Promise.resolve(users[id] || null);
  }),
  getMembershipStats: vi.fn().mockResolvedValue({ totalUsers: 10, vipUsers: 3, premiumUsers: 2, freeUsers: 5, expiringSoon: 1 }),
}));

// Mock ai-engine
vi.mock("./ai-engine", () => ({
  generateMatchPredictions: vi.fn().mockResolvedValue([
    { type: "full_over_under", prediction: { line: 2.5, over: 0.55, under: 0.45 }, confidence: 78, analysis: "AI analysis", recommendedAction: "大2.5球", handicapLine: "2.5" },
  ]),
  analyzeLiveBettingSignal: vi.fn().mockResolvedValue(null),
  analyzeCombo: vi.fn().mockResolvedValue({ combinedProbability: 0.35, analysis: "Combo analysis" }),
  searchMatchData: vi.fn().mockResolvedValue({ data: "search results" }),
}));

// Mock auto-recommend
vi.mock("./auto-recommend", () => ({
  autoDiscoverTodayMatches: vi.fn().mockResolvedValue({ matches: [] }),
  fetchMatchNews: vi.fn().mockResolvedValue([]),
}));

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as any,
    res: { clearCookie: vi.fn() } as any,
  };
}

function createUserContext(overrides: Partial<NonNullable<TrpcContext["user"]>> = {}): TrpcContext {
  return {
    user: {
      id: 1, openId: "test-user", name: "Test User", email: "test@test.com",
      loginMethod: "manus", role: "user", membershipLevel: "free", membershipExpiry: null,
      createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date(),
      ...overrides,
    },
    req: { protocol: "https", headers: {} } as any,
    res: { clearCookie: vi.fn() } as any,
  };
}

function createAdminContext(): TrpcContext {
  return createUserContext({ id: 2, openId: "admin-user", role: "admin", membershipLevel: "premium", membershipExpiry: new Date("2027-01-01") });
}

function createVipContext(): TrpcContext {
  return createUserContext({ membershipLevel: "vip", membershipExpiry: new Date("2027-01-01") });
}

describe("Public routes", () => {
  it("teams.list returns all teams", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const teams = await caller.teams.list();
    expect(teams).toHaveLength(2);
    expect(teams[0].name).toBe("曼城");
  });

  it("matches.list returns matches with team info", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const matches = await caller.matches.list();
    expect(matches).toHaveLength(1);
    expect(matches[0].homeTeam?.name).toBe("曼城");
    expect(matches[0].awayTeam?.name).toBe("利物浦");
  });

  it("matches.upcoming returns upcoming matches", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const upcoming = await caller.matches.upcoming();
    expect(upcoming).toHaveLength(1);
  });

  it("matches.live returns live matches", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const live = await caller.matches.live();
    expect(live).toHaveLength(0);
  });

  it("predictions.accuracy returns accuracy stats", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const accuracy = await caller.predictions.accuracy();
    expect(accuracy.total).toBe(100);
    expect(accuracy.correct).toBe(72);
    expect(accuracy.rate).toBe(72);
  });

  it("news.recent returns recent news", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const news = await caller.news.recent();
    expect(Array.isArray(news)).toBe(true);
  });

  it("aiRecommend.todayPicks returns today picks", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const picks = await caller.aiRecommend.todayPicks();
    expect(Array.isArray(picks)).toBe(true);
  });
});

describe("Member-gated routes", () => {
  it("predictions.getForMatch hides confidence for free users", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const preds = await caller.predictions.getForMatch({ matchId: 1 });
    expect(preds[0].confidence).toBeNull();
    expect(preds[0].recommendedAction).toBeNull();
  });

  it("predictions.getForMatch shows full data for VIP users", async () => {
    const caller = appRouter.createCaller(createVipContext());
    const preds = await caller.predictions.getForMatch({ matchId: 1 });
    expect(preds[0].confidence).toBe(78);
    expect(preds[0].recommendedAction).toBe("大2.5球");
  });

  it("predictions.recent hides data for free users", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const preds = await caller.predictions.recent({ limit: 10 });
    expect(preds[0].confidence).toBeNull();
  });

  it("predictions.recent shows full data for VIP users", async () => {
    const caller = appRouter.createCaller(createVipContext());
    const preds = await caller.predictions.recent({ limit: 10 });
    expect(preds[0].confidence).toBe(78);
  });

  it("combo.list hides data for free users", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const combos = await caller.combo.list();
    expect(Array.isArray(combos)).toBe(true);
  });
});

describe("Admin routes", () => {
  it("membership.listUsers returns all users", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const users = await caller.membership.listUsers();
    expect(users).toHaveLength(2);
  });

  it("membership.activate activates VIP for a user", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.membership.activate({ userId: 1, level: "vip", days: 30 });
    expect(result.success).toBe(true);
    expect(result.expiry).toBeDefined();
  });

  it("membership.deactivate removes membership", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.membership.deactivate({ userId: 1 });
    expect(result.success).toBe(true);
  });

  it("dashboard.stats returns dashboard statistics", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const stats = await caller.dashboard.stats();
    expect(stats.totalUsers).toBe(10);
    expect(stats.vipUsers).toBe(3);
    expect(stats.accuracy).toBe(72);
  });

  it("predictions.generate creates AI predictions for a match", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.predictions.generate({ matchId: 1 });
    expect(result.success).toBe(true);
    expect(result.count).toBeGreaterThan(0);
  });

  it("non-admin cannot access admin routes", async () => {
    const caller = appRouter.createCaller(createUserContext());
    await expect(caller.membership.listUsers()).rejects.toThrow();
  });

  it("alerts.list returns alerts for authenticated users", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const alerts = await caller.alerts.list();
    expect(Array.isArray(alerts)).toBe(true);
  });

  it("alerts.unread returns unread alerts", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const unread = await caller.alerts.unread();
    expect(Array.isArray(unread)).toBe(true);
  });
});

describe("Enhanced membership routes", () => {
  it("membership.stats returns membership statistics", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const stats = await caller.membership.stats();
    expect(stats.totalUsers).toBe(10);
    expect(stats.vipUsers).toBe(3);
    expect(stats.premiumUsers).toBe(2);
    expect(stats.freeUsers).toBe(5);
    expect(stats.expiringSoon).toBe(1);
  });

  it("membership.getUserDetail returns user detail with logs", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const detail = await caller.membership.getUserDetail({ userId: 1 });
    expect(detail.user.name).toBe("Test User");
    expect(Array.isArray(detail.logs)).toBe(true);
  });

  it("membership.getUserDetail throws for non-existent user", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    await expect(caller.membership.getUserDetail({ userId: 999 })).rejects.toThrow();
  });

  it("membership.upgrade throws for non-VIP user", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    await expect(caller.membership.upgrade({ userId: 1 })).rejects.toThrow("Only VIP users can be upgraded to PREMIUM");
  });

  it("membership.logs returns membership operation logs", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const logs = await caller.membership.logs();
    expect(Array.isArray(logs)).toBe(true);
  });
});

describe("Auth routes", () => {
  it("auth.me returns null for unauthenticated users", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const user = await caller.auth.me();
    expect(user).toBeNull();
  });

  it("auth.me returns user for authenticated users", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const user = await caller.auth.me();
    expect(user?.name).toBe("Test User");
    expect(user?.membershipLevel).toBe("free");
  });
});
