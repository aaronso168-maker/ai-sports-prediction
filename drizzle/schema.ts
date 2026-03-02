import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, float } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow + membership system.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  membershipLevel: mysqlEnum("membershipLevel", ["free", "vip", "premium"]).default("free").notNull(),
  membershipExpiry: timestamp("membershipExpiry"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Teams */
export const teams = mysqlTable("teams", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  nameEn: varchar("nameEn", { length: 128 }),
  logo: varchar("logo", { length: 512 }),
  league: varchar("league", { length: 128 }),
  country: varchar("country", { length: 64 }),
  attackRating: float("attackRating").default(50),
  defenseRating: float("defenseRating").default(50),
  midfieldRating: float("midfieldRating").default(50),
  formRating: float("formRating").default(50),
  homeAdvantage: float("homeAdvantage").default(50),
  awayStrength: float("awayStrength").default(50),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Team = typeof teams.$inferSelect;
export type InsertTeam = typeof teams.$inferInsert;

/** Matches */
export const matches = mysqlTable("matches", {
  id: int("id").autoincrement().primaryKey(),
  homeTeamId: int("homeTeamId").notNull(),
  awayTeamId: int("awayTeamId").notNull(),
  league: varchar("league", { length: 128 }),
  sportType: mysqlEnum("sportType", ["football", "basketball"]).default("football").notNull(),
  matchDate: timestamp("matchDate").notNull(),
  status: mysqlEnum("status", ["upcoming", "live", "finished", "postponed"]).default("upcoming").notNull(),
  homeScore: int("homeScore").default(0),
  awayScore: int("awayScore").default(0),
  halfHomeScore: int("halfHomeScore").default(0),
  halfAwayScore: int("halfAwayScore").default(0),
  currentMinute: int("currentMinute").default(0),
  weather: varchar("weather", { length: 128 }),
  venue: varchar("venue", { length: 256 }),
  injuries: json("injuries"),
  headToHead: json("headToHead"),
  recentForm: json("recentForm"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Match = typeof matches.$inferSelect;
export type InsertMatch = typeof matches.$inferInsert;

/** Live match data (in-play stats per minute) */
export const liveMatchData = mysqlTable("liveMatchData", {
  id: int("id").autoincrement().primaryKey(),
  matchId: int("matchId").notNull(),
  minute: int("minute").notNull(),
  homePossession: float("homePossession").default(50),
  awayPossession: float("awayPossession").default(50),
  homeDangerousAttacks: int("homeDangerousAttacks").default(0),
  awayDangerousAttacks: int("awayDangerousAttacks").default(0),
  homeShotsOnTarget: int("homeShotsOnTarget").default(0),
  awayShotsOnTarget: int("awayShotsOnTarget").default(0),
  homeShotsOffTarget: int("homeShotsOffTarget").default(0),
  awayShotsOffTarget: int("awayShotsOffTarget").default(0),
  homeCorners: int("homeCorners").default(0),
  awayCorners: int("awayCorners").default(0),
  homeYellowCards: int("homeYellowCards").default(0),
  awayYellowCards: int("awayYellowCards").default(0),
  homeRedCards: int("homeRedCards").default(0),
  awayRedCards: int("awayRedCards").default(0),
  homeFouls: int("homeFouls").default(0),
  awayFouls: int("awayFouls").default(0),
  homePressureIndex: float("homePressureIndex").default(50),
  awayPressureIndex: float("awayPressureIndex").default(50),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type LiveMatchData = typeof liveMatchData.$inferSelect;
export type InsertLiveMatchData = typeof liveMatchData.$inferInsert;

/** AI Predictions */
export const predictions = mysqlTable("predictions", {
  id: int("id").autoincrement().primaryKey(),
  matchId: int("matchId").notNull(),
  type: mysqlEnum("type", [
    "full_handicap",
    "half_handicap",
    "full_over_under",
    "half_over_under",
    "full_corners",
    "match_result",
    "goal_distribution",
    "live_betting_signal",
    "nba_winner",
    "nba_spread",
    "nba_total",
  ]).notNull(),
  prediction: json("prediction").notNull(),
  confidence: float("confidence").default(0),
  analysis: text("analysis"),
  handicapLine: float("handicapLine"),
  recommendedAction: varchar("recommendedAction", { length: 64 }),
  isCorrect: int("isCorrect"),
  actualResult: json("actualResult"),
  triggerMinute: int("triggerMinute"),
  betWindow: json("betWindow"),
  isTopPick: int("isTopPick").default(0),
  topPickReason: text("topPickReason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Prediction = typeof predictions.$inferSelect;
export type InsertPrediction = typeof predictions.$inferInsert;

/** Combo analysis (multi-match parlays) */
export const comboAnalysis = mysqlTable("comboAnalysis", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 256 }).notNull(),
  matchIds: json("matchIds").notNull(),
  selections: json("selections").notNull(),
  combinedProbability: float("combinedProbability").default(0),
  analysis: text("analysis"),
  status: mysqlEnum("status", ["active", "won", "lost", "partial"]).default("active").notNull(),
  createdBy: int("createdBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ComboAnalysis = typeof comboAnalysis.$inferSelect;
export type InsertComboAnalysis = typeof comboAnalysis.$inferInsert;

/** Alerts */
export const alerts = mysqlTable("alerts", {
  id: int("id").autoincrement().primaryKey(),
  matchId: int("matchId").notNull(),
  type: mysqlEnum("type", ["goal_probability", "corner_surge", "pressure_shift", "live_bet_signal", "custom"]).notNull(),
  title: varchar("title", { length: 256 }).notNull(),
  message: text("message").notNull(),
  severity: mysqlEnum("severity", ["info", "warning", "critical"]).default("info").notNull(),
  triggerMinute: int("triggerMinute"),
  triggerData: json("triggerData"),
  isRead: int("isRead").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;

/** Strategy reports (pre-match) */
export const strategyReports = mysqlTable("strategyReports", {
  id: int("id").autoincrement().primaryKey(),
  matchId: int("matchId").notNull(),
  title: varchar("title", { length: 256 }).notNull(),
  content: text("content").notNull(),
  focusPoints: json("focusPoints"),
  highProbEvents: json("highProbEvents"),
  publishedBy: int("publishedBy"),
  isPublished: int("isPublished").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StrategyReport = typeof strategyReports.$inferSelect;
export type InsertStrategyReport = typeof strategyReports.$inferInsert;

/** Membership operation logs */
export const membershipLogs = mysqlTable("membershipLogs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  action: mysqlEnum("action", ["activate", "renew", "expire", "upgrade", "downgrade"]).notNull(),
  fromLevel: varchar("fromLevel", { length: 32 }),
  toLevel: varchar("toLevel", { length: 32 }),
  duration: int("duration"),
  operatedBy: int("operatedBy"),
  note: text("note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type MembershipLog = typeof membershipLogs.$inferSelect;
export type InsertMembershipLog = typeof membershipLogs.$inferInsert;

/** Match-related news articles */
export const matchNews = mysqlTable("matchNews", {
  id: int("id").autoincrement().primaryKey(),
  matchId: int("matchId").notNull(),
  title: varchar("title", { length: 512 }).notNull(),
  titleOriginal: varchar("titleOriginal", { length: 512 }),
  summary: text("summary").notNull(),
  summaryOriginal: text("summaryOriginal"),
  source: varchar("source", { length: 256 }),
  sourceType: mysqlEnum("sourceType", ["major_media", "self_media", "press_conference", "official", "other"]).default("other").notNull(),
  sourceUrl: varchar("sourceUrl", { length: 1024 }),
  isTranslated: int("isTranslated").default(0),
  originalLanguage: varchar("originalLanguage", { length: 16 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type MatchNewsItem = typeof matchNews.$inferSelect;
export type InsertMatchNews = typeof matchNews.$inferInsert;

/** AI daily recommendations - tracks which matches AI picked today */
export const dailyPicks = mysqlTable("dailyPicks", {
  id: int("id").autoincrement().primaryKey(),
  pickDate: varchar("pickDate", { length: 16 }).notNull(),
  matchId: int("matchId").notNull(),
  reason: text("reason"),
  valueRating: float("valueRating").default(0),
  status: mysqlEnum("status", ["pending", "generated", "completed"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DailyPick = typeof dailyPicks.$inferSelect;
export type InsertDailyPick = typeof dailyPicks.$inferInsert;

/** Value Finder - market vs AI probability comparison */
export const valueFinds = mysqlTable("valueFinds", {
  id: int("id").autoincrement().primaryKey(),
  matchId: int("matchId").notNull(),
  predictionId: int("predictionId"),
  betType: varchar("betType", { length: 64 }).notNull(), // e.g. 'match_result_home', 'over_2.5'
  marketOdds: float("marketOdds"),           // market implied probability
  marketImpliedProb: float("marketImpliedProb"), // market implied probability %
  aiProbability: float("aiProbability").notNull(),  // AI calculated probability %
  edge: float("edge").notNull(),              // AI prob - market prob (positive = value)
  isHighValue: int("isHighValue").default(0), // 1 if edge > threshold
  outcome: mysqlEnum("outcome", ["pending", "won", "lost", "void"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ValueFind = typeof valueFinds.$inferSelect;
export type InsertValueFind = typeof valueFinds.$inferInsert;

/** Momentum snapshots - pressure index over time for live matches */
export const momentumSnapshots = mysqlTable("momentumSnapshots", {
  id: int("id").autoincrement().primaryKey(),
  matchId: int("matchId").notNull(),
  minute: int("minute").notNull(),
  homeMomentum: float("homeMomentum").notNull().default(50),  // 0-100 composite
  awayMomentum: float("awayMomentum").notNull().default(50),
  dominantTeam: mysqlEnum("dominantTeam", ["home", "away", "neutral"]).default("neutral").notNull(),
  signalTriggered: int("signalTriggered").default(0), // 1 if threshold breached
  signalMessage: text("signalMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type MomentumSnapshot = typeof momentumSnapshots.$inferSelect;
export type InsertMomentumSnapshot = typeof momentumSnapshots.$inferInsert;
