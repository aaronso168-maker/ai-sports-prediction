import { eq, desc, and, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser, users,
  teams, InsertTeam,
  matches, InsertMatch,
  liveMatchData, InsertLiveMatchData,
  predictions, InsertPrediction,
  comboAnalysis, InsertComboAnalysis,
  alerts, InsertAlert,
  strategyReports, InsertStrategyReport,
  membershipLogs, InsertMembershipLog,
  matchNews, InsertMatchNews,
  dailyPicks, InsertDailyPick,
  valueFinds, InsertValueFind,
  momentumSnapshots, InsertMomentumSnapshot,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ========== User ==========
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field]; if (value === undefined) return;
      const normalized = value ?? null; values[field] = normalized; updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = 'admin'; updateSet.role = 'admin'; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) { console.error("[Database] Failed to upsert user:", error); throw error; }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllUsers() {
  const db = await getDb(); if (!db) return [];
  return db.select().from(users).orderBy(desc(users.createdAt));
}

export async function updateUserMembership(userId: number, level: "free" | "vip" | "premium", expiryDate: Date | null) {
  const db = await getDb(); if (!db) return;
  await db.update(users).set({ membershipLevel: level, membershipExpiry: expiryDate }).where(eq(users.id, userId));
}

// ========== Team ==========
export async function getAllTeams() {
  const db = await getDb(); if (!db) return [];
  return db.select().from(teams).orderBy(teams.name);
}

export async function getTeamById(id: number) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(teams).where(eq(teams.id, id)).limit(1);
  return result[0];
}

export async function createTeam(team: InsertTeam) {
  const db = await getDb(); if (!db) return;
  await db.insert(teams).values(team);
}

export async function updateTeam(id: number, data: Partial<InsertTeam>) {
  const db = await getDb(); if (!db) return;
  await db.update(teams).set(data).where(eq(teams.id, id));
}

export async function deleteTeam(id: number) {
  const db = await getDb(); if (!db) return;
  await db.delete(teams).where(eq(teams.id, id));
}

// ========== Match ==========
export async function getAllMatches(statusFilter?: string) {
  const db = await getDb(); if (!db) return [];
  if (statusFilter) {
    return db.select().from(matches).where(eq(matches.status, statusFilter as any)).orderBy(desc(matches.matchDate));
  }
  return db.select().from(matches).orderBy(desc(matches.matchDate));
}

export async function getMatchById(id: number) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(matches).where(eq(matches.id, id)).limit(1);
  return result[0];
}

export async function createMatch(match: InsertMatch) {
  const db = await getDb(); if (!db) return;
  await db.insert(matches).values(match);
}

export async function updateMatch(id: number, data: Partial<InsertMatch>) {
  const db = await getDb(); if (!db) return;
  await db.update(matches).set(data).where(eq(matches.id, id));
}

export async function deleteMatch(id: number) {
  const db = await getDb(); if (!db) return;
  await db.delete(matches).where(eq(matches.id, id));
}

export async function getUpcomingMatches() {
  const db = await getDb(); if (!db) return [];
  return db.select().from(matches).where(eq(matches.status, "upcoming")).orderBy(matches.matchDate);
}

export async function getLiveMatches() {
  const db = await getDb(); if (!db) return [];
  return db.select().from(matches).where(eq(matches.status, "live")).orderBy(matches.matchDate);
}

// ========== Live Match Data ==========
export async function getLiveDataForMatch(matchId: number) {
  const db = await getDb(); if (!db) return [];
  return db.select().from(liveMatchData).where(eq(liveMatchData.matchId, matchId)).orderBy(liveMatchData.minute);
}

export async function getLatestLiveData(matchId: number) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(liveMatchData).where(eq(liveMatchData.matchId, matchId)).orderBy(desc(liveMatchData.minute)).limit(1);
  return result[0];
}

export async function insertLiveData(data: InsertLiveMatchData) {
  const db = await getDb(); if (!db) return;
  await db.insert(liveMatchData).values(data);
}

// ========== Prediction ==========
export async function getPredictionsForMatch(matchId: number) {
  const db = await getDb(); if (!db) return [];
  return db.select().from(predictions).where(eq(predictions.matchId, matchId)).orderBy(desc(predictions.createdAt));
}

export async function createPrediction(pred: InsertPrediction) {
  const db = await getDb(); if (!db) return;
  await db.insert(predictions).values(pred);
}

export async function updatePredictionResult(id: number, isCorrect: number, actualResult: any) {
  const db = await getDb(); if (!db) return;
  await db.update(predictions).set({ isCorrect, actualResult }).where(eq(predictions.id, id));
}

export async function getPredictionAccuracy() {
  const db = await getDb();
  if (!db) return { total: 0, correct: 0, rate: 0 };
  const result = await db.select({
    total: sql<number>`COUNT(*)`,
    correct: sql<number>`SUM(CASE WHEN ${predictions.isCorrect} = 1 THEN 1 ELSE 0 END)`,
  }).from(predictions).where(sql`${predictions.isCorrect} IS NOT NULL`);
  const total = Number(result[0]?.total ?? 0);
  const correct = Number(result[0]?.correct ?? 0);
  return { total, correct, rate: total > 0 ? Math.round(correct / total * 1000) / 10 : 0 };
}

export async function getRecentPredictions(limit: number = 50) {
  const db = await getDb(); if (!db) return [];
  return db.select().from(predictions).orderBy(desc(predictions.createdAt)).limit(limit);
}

// ========== Combo Analysis ==========
export async function getComboAnalyses() {
  const db = await getDb(); if (!db) return [];
  return db.select().from(comboAnalysis).orderBy(desc(comboAnalysis.createdAt));
}

export async function createComboAnalysis(combo: InsertComboAnalysis) {
  const db = await getDb(); if (!db) return;
  await db.insert(comboAnalysis).values(combo);
}

export async function updateComboStatus(id: number, status: "active" | "won" | "lost" | "partial") {
  const db = await getDb(); if (!db) return;
  await db.update(comboAnalysis).set({ status }).where(eq(comboAnalysis.id, id));
}

// ========== Alert ==========
export async function getAlerts(matchId?: number) {
  const db = await getDb(); if (!db) return [];
  if (matchId) return db.select().from(alerts).where(eq(alerts.matchId, matchId)).orderBy(desc(alerts.createdAt));
  return db.select().from(alerts).orderBy(desc(alerts.createdAt)).limit(100);
}

export async function getUnreadAlerts() {
  const db = await getDb(); if (!db) return [];
  return db.select().from(alerts).where(eq(alerts.isRead, 0)).orderBy(desc(alerts.createdAt));
}

export async function createAlert(alert: InsertAlert) {
  const db = await getDb(); if (!db) return;
  await db.insert(alerts).values(alert);
}

export async function markAlertRead(id: number) {
  const db = await getDb(); if (!db) return;
  await db.update(alerts).set({ isRead: 1 }).where(eq(alerts.id, id));
}

export async function markAllAlertsRead() {
  const db = await getDb(); if (!db) return;
  await db.update(alerts).set({ isRead: 1 }).where(eq(alerts.isRead, 0));
}

// ========== Strategy Report ==========
export async function getStrategyReports(matchId?: number) {
  const db = await getDb(); if (!db) return [];
  if (matchId) return db.select().from(strategyReports).where(eq(strategyReports.matchId, matchId)).orderBy(desc(strategyReports.createdAt));
  return db.select().from(strategyReports).where(eq(strategyReports.isPublished, 1)).orderBy(desc(strategyReports.createdAt));
}

export async function getAllStrategyReports() {
  const db = await getDb(); if (!db) return [];
  return db.select().from(strategyReports).orderBy(desc(strategyReports.createdAt));
}

export async function createStrategyReport(report: InsertStrategyReport) {
  const db = await getDb(); if (!db) return;
  await db.insert(strategyReports).values(report);
}

export async function updateStrategyReport(id: number, data: Partial<InsertStrategyReport>) {
  const db = await getDb(); if (!db) return;
  await db.update(strategyReports).set(data).where(eq(strategyReports.id, id));
}

export async function deleteStrategyReport(id: number) {
  const db = await getDb(); if (!db) return;
  await db.delete(strategyReports).where(eq(strategyReports.id, id));
}

// ========== Membership Log ==========
export async function createMembershipLog(log: InsertMembershipLog) {
  const db = await getDb(); if (!db) return;
  await db.insert(membershipLogs).values(log);
}

export async function getMembershipLogs(userId?: number) {
  const db = await getDb(); if (!db) return [];
  if (userId) return db.select().from(membershipLogs).where(eq(membershipLogs.userId, userId)).orderBy(desc(membershipLogs.createdAt));
  return db.select().from(membershipLogs).orderBy(desc(membershipLogs.createdAt)).limit(100);
}

// ========== Match News ==========
export async function getNewsForMatch(matchId: number) {
  const db = await getDb(); if (!db) return [];
  return db.select().from(matchNews).where(eq(matchNews.matchId, matchId)).orderBy(desc(matchNews.createdAt));
}

export async function getRecentNews(limit: number = 20) {
  const db = await getDb(); if (!db) return [];
  return db.select().from(matchNews).orderBy(desc(matchNews.createdAt)).limit(limit);
}

export async function createMatchNewsItem(news: InsertMatchNews) {
  const db = await getDb(); if (!db) return;
  await db.insert(matchNews).values(news);
}

export async function deleteNewsForMatch(matchId: number) {
  const db = await getDb(); if (!db) return;
  await db.delete(matchNews).where(eq(matchNews.matchId, matchId));
}

// ========== Daily Picks ==========
export async function getDailyPicks(pickDate: string) {
  const db = await getDb(); if (!db) return [];
  return db.select().from(dailyPicks).where(eq(dailyPicks.pickDate, pickDate)).orderBy(desc(dailyPicks.valueRating));
}

export async function createDailyPick(pick: InsertDailyPick) {
  const db = await getDb(); if (!db) return;
  await db.insert(dailyPicks).values(pick);
}

export async function updateDailyPickStatus(id: number, status: "pending" | "generated" | "completed") {
  const db = await getDb(); if (!db) return;
  await db.update(dailyPicks).set({ status }).where(eq(dailyPicks.id, id));
}

export async function getLatestDailyPicks(limit: number = 10) {
  const db = await getDb(); if (!db) return [];
  return db.select().from(dailyPicks).orderBy(desc(dailyPicks.createdAt)).limit(limit);
}

// ========== Membership Enhanced ==========
export async function getUserById(userId: number) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result[0];
}

export async function getMembershipStats() {
  const db = await getDb();
  if (!db) return { totalUsers: 0, vipUsers: 0, premiumUsers: 0, freeUsers: 0, expiringSoon: 0 };
  const [stats] = await db.select({
    totalUsers: sql<number>`COUNT(*)`,
    vipUsers: sql<number>`SUM(CASE WHEN ${users.membershipLevel} = 'vip' THEN 1 ELSE 0 END)`,
    premiumUsers: sql<number>`SUM(CASE WHEN ${users.membershipLevel} = 'premium' THEN 1 ELSE 0 END)`,
    freeUsers: sql<number>`SUM(CASE WHEN ${users.membershipLevel} = 'free' THEN 1 ELSE 0 END)`,
    expiringSoon: sql<number>`SUM(CASE WHEN ${users.membershipLevel} != 'free' AND ${users.membershipExpiry} IS NOT NULL AND ${users.membershipExpiry} <= DATE_ADD(NOW(), INTERVAL 7 DAY) AND ${users.membershipExpiry} > NOW() THEN 1 ELSE 0 END)`,
  }).from(users);
  return {
    totalUsers: Number(stats?.totalUsers ?? 0),
    vipUsers: Number(stats?.vipUsers ?? 0),
    premiumUsers: Number(stats?.premiumUsers ?? 0),
    freeUsers: Number(stats?.freeUsers ?? 0),
    expiringSoon: Number(stats?.expiringSoon ?? 0),
  };
}

export async function updateUserNote(userId: number, note: string) {
  // We'll store notes in the membership log with action 'note'
  const db = await getDb(); if (!db) return;
  // This is handled via membershipLogs with action type
}

// ========== Value Finder ==========
export async function createValueFind(vf: InsertValueFind) {
  const db = await getDb(); if (!db) return;
  await db.insert(valueFinds).values(vf);
}

export async function getValueFindsForMatch(matchId: number) {
  const db = await getDb(); if (!db) return [];
  return db.select().from(valueFinds).where(eq(valueFinds.matchId, matchId)).orderBy(desc(valueFinds.edge));
}

export async function getHighValueFinds(limit: number = 20) {
  const db = await getDb(); if (!db) return [];
  return db.select().from(valueFinds).where(eq(valueFinds.isHighValue, 1)).orderBy(desc(valueFinds.createdAt)).limit(limit);
}

export async function updateValueFindOutcome(id: number, outcome: "won" | "lost" | "void") {
  const db = await getDb(); if (!db) return;
  await db.update(valueFinds).set({ outcome }).where(eq(valueFinds.id, id));
}

export async function getValueFinderStats() {
  const db = await getDb();
  if (!db) return { total: 0, won: 0, lost: 0, pending: 0, roi: 0, highValueWinRate: 0 };
  const [stats] = await db.select({
    total: sql<number>`COUNT(*)`,
    won: sql<number>`SUM(CASE WHEN ${valueFinds.outcome} = 'won' THEN 1 ELSE 0 END)`,
    lost: sql<number>`SUM(CASE WHEN ${valueFinds.outcome} = 'lost' THEN 1 ELSE 0 END)`,
    pending: sql<number>`SUM(CASE WHEN ${valueFinds.outcome} = 'pending' THEN 1 ELSE 0 END)`,
    highValueTotal: sql<number>`SUM(CASE WHEN ${valueFinds.isHighValue} = 1 AND ${valueFinds.outcome} != 'pending' THEN 1 ELSE 0 END)`,
    highValueWon: sql<number>`SUM(CASE WHEN ${valueFinds.isHighValue} = 1 AND ${valueFinds.outcome} = 'won' THEN 1 ELSE 0 END)`,
  }).from(valueFinds);
  const total = Number(stats?.total ?? 0);
  const won = Number(stats?.won ?? 0);
  const lost = Number(stats?.lost ?? 0);
  const hvTotal = Number(stats?.highValueTotal ?? 0);
  const hvWon = Number(stats?.highValueWon ?? 0);
  return {
    total, won, lost,
    pending: Number(stats?.pending ?? 0),
    roi: (won + lost) > 0 ? Math.round((won / (won + lost) * 100 - 100) * 10) / 10 : 0,
    highValueWinRate: hvTotal > 0 ? Math.round(hvWon / hvTotal * 1000) / 10 : 0,
  };
}

// ========== Momentum Snapshots ==========
export async function insertMomentumSnapshot(snap: InsertMomentumSnapshot) {
  const db = await getDb(); if (!db) return;
  await db.insert(momentumSnapshots).values(snap);
}

export async function getMomentumForMatch(matchId: number) {
  const db = await getDb(); if (!db) return [];
  return db.select().from(momentumSnapshots).where(eq(momentumSnapshots.matchId, matchId)).orderBy(momentumSnapshots.minute);
}

export async function getLatestMomentum(matchId: number) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(momentumSnapshots).where(eq(momentumSnapshots.matchId, matchId)).orderBy(desc(momentumSnapshots.minute)).limit(1);
  return result[0];
}

// ========== Track Record (战绩账本) ==========
export async function getTrackRecord(days: number = 30) {
  const db = await getDb();
  if (!db) return { predictions: [], dailyStats: [], summary: { total: 0, correct: 0, wrong: 0, pending: 0, winRate: 0, roi: 0 } };
  
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  
  // Get all predictions with results in the period
  const preds = await db.select({
    id: predictions.id,
    matchId: predictions.matchId,
    type: predictions.type,
    confidence: predictions.confidence,
    recommendedAction: predictions.recommendedAction,
    isCorrect: predictions.isCorrect,
    isTopPick: predictions.isTopPick,
    topPickReason: predictions.topPickReason,
    createdAt: predictions.createdAt,
  }).from(predictions)
    .where(sql`${predictions.createdAt} >= ${cutoff} AND ${predictions.type} != 'live_betting_signal'`)
    .orderBy(desc(predictions.createdAt));
  
  const total = preds.filter(p => p.isCorrect !== null).length;
  const correct = preds.filter(p => p.isCorrect === 1).length;
  const wrong = preds.filter(p => p.isCorrect === 0).length;
  const pending = preds.filter(p => p.isCorrect === null).length;
  
  // Daily breakdown for chart
  const dailyMap = new Map<string, { date: string; total: number; correct: number; wrong: number }>();
  for (const p of preds) {
    if (p.isCorrect === null) continue;
    const dateKey = new Date(p.createdAt).toISOString().slice(0, 10);
    if (!dailyMap.has(dateKey)) dailyMap.set(dateKey, { date: dateKey, total: 0, correct: 0, wrong: 0 });
    const d = dailyMap.get(dateKey)!;
    d.total++;
    if (p.isCorrect === 1) d.correct++;
    else d.wrong++;
  }
  
  return {
    predictions: preds,
    dailyStats: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    summary: {
      total, correct, wrong, pending,
      winRate: total > 0 ? Math.round(correct / total * 1000) / 10 : 0,
      roi: total > 0 ? Math.round((correct * 0.85 - wrong) / total * 1000) / 10 : 0, // simplified ROI with avg odds ~1.85
    },
  };
}

export async function getTopPickTrackRecord() {
  const db = await getDb();
  if (!db) return { total: 0, correct: 0, winRate: 0, roi: 0 };
  const [stats] = await db.select({
    total: sql<number>`COUNT(*)`,
    correct: sql<number>`SUM(CASE WHEN ${predictions.isCorrect} = 1 THEN 1 ELSE 0 END)`,
  }).from(predictions)
    .where(and(eq(predictions.isTopPick, 1), sql`${predictions.isCorrect} IS NOT NULL`));
  const total = Number(stats?.total ?? 0);
  const correct = Number(stats?.correct ?? 0);
  return {
    total, correct,
    winRate: total > 0 ? Math.round(correct / total * 1000) / 10 : 0,
    roi: total > 0 ? Math.round((correct * 0.85 - (total - correct)) / total * 1000) / 10 : 0,
  };
}

// ========== Dashboard Stats ==========
export async function getDashboardStats() {
  const db = await getDb();
  if (!db) return { totalUsers: 0, vipUsers: 0, totalMatches: 0, liveMatches: 0, upcomingMatches: 0, totalPredictions: 0, accuracy: 0 };
  const [userStats] = await db.select({
    total: sql<number>`COUNT(*)`,
    vip: sql<number>`SUM(CASE WHEN ${users.membershipLevel} != 'free' THEN 1 ELSE 0 END)`,
  }).from(users);
  const [matchStats] = await db.select({
    total: sql<number>`COUNT(*)`,
    live: sql<number>`SUM(CASE WHEN ${matches.status} = 'live' THEN 1 ELSE 0 END)`,
    upcoming: sql<number>`SUM(CASE WHEN ${matches.status} = 'upcoming' THEN 1 ELSE 0 END)`,
  }).from(matches);
  const accuracy = await getPredictionAccuracy();
  return {
    totalUsers: Number(userStats?.total ?? 0),
    vipUsers: Number(userStats?.vip ?? 0),
    totalMatches: Number(matchStats?.total ?? 0),
    liveMatches: Number(matchStats?.live ?? 0),
    upcomingMatches: Number(matchStats?.upcoming ?? 0),
    totalPredictions: accuracy.total,
    accuracy: accuracy.rate,
  };
}
