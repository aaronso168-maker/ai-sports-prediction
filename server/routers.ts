import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, adminProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { generateMatchPredictions, generateNBAPredictions, analyzeLiveBettingSignal, analyzeCombo, searchMatchData } from "./ai-engine";
import { autoDiscoverTodayMatches, autoDiscoverTodayNBAMatches, fetchMatchNews } from "./auto-recommend";
import { LEAGUES, FOOTBALL_LEAGUES, BASKETBALL_LEAGUES, getLeagueByName, getLeagueById } from "../shared/leagues";

const memberProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  const user = ctx.user;
  const isMember = user.membershipLevel !== "free" &&
    (!user.membershipExpiry || new Date(user.membershipExpiry) > new Date());
  return next({ ctx: { ...ctx, isMember } });
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  leagues: router({
    list: publicProcedure.query(() => LEAGUES),
    football: publicProcedure.query(() => FOOTBALL_LEAGUES),
    basketball: publicProcedure.query(() => BASKETBALL_LEAGUES),
  }),

  teams: router({
    list: publicProcedure.query(() => db.getAllTeams()),
    getById: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) => db.getTeamById(input.id)),
    create: adminProcedure.input(z.object({
      name: z.string(), nameEn: z.string().optional(), logo: z.string().optional(),
      league: z.string().optional(), country: z.string().optional(),
      attackRating: z.number().optional(), defenseRating: z.number().optional(),
      midfieldRating: z.number().optional(), formRating: z.number().optional(),
      homeAdvantage: z.number().optional(), awayStrength: z.number().optional(),
    })).mutation(async ({ input }) => { await db.createTeam(input); return { success: true }; }),
    update: adminProcedure.input(z.object({
      id: z.number(), name: z.string().optional(), nameEn: z.string().optional(),
      logo: z.string().optional(), league: z.string().optional(), country: z.string().optional(),
      attackRating: z.number().optional(), defenseRating: z.number().optional(),
      midfieldRating: z.number().optional(), formRating: z.number().optional(),
      homeAdvantage: z.number().optional(), awayStrength: z.number().optional(),
    })).mutation(async ({ input }) => { const { id, ...d } = input; await db.updateTeam(id, d); return { success: true }; }),
    delete: adminProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => { await db.deleteTeam(input.id); return { success: true }; }),
  }),

  matches: router({
    list: publicProcedure.input(z.object({ status: z.string().optional(), topOnly: z.boolean().optional() }).optional()).query(async ({ input }) => {
      const ml = await db.getAllMatches(input?.status);
      const tl = await db.getAllTeams();
      const tm = new Map(tl.map(t => [t.id, t]));
      // 获取所有精选预测用于赛事列表展示
      const allPreds = await db.getRecentPredictions(500);
      const predMap = new Map<number, typeof allPreds>();
      for (const p of allPreds) {
        if (!predMap.has(p.matchId)) predMap.set(p.matchId, []);
        predMap.get(p.matchId)!.push(p);
      }
      const enriched = ml.map(m => {
        const matchPreds = predMap.get(m.id) || [];
        const isFinished = m.status === 'finished';
        const topPicks = matchPreds.filter(p => p.isTopPick === 1);
        const rawPreds = topPicks.length > 0 ? topPicks : matchPreds.slice(0, 2);
        const displayPreds = rawPreds.map(p => ({
          id: p.id, type: p.type, recommendedAction: p.recommendedAction,
          isCorrect: isFinished ? p.isCorrect : null,
          confidence: p.confidence, isTopPick: p.isTopPick,
        }));
        // 计算该赛事的最高置信度
        const maxConfidence = displayPreds.reduce((max, p) => Math.max(max, p.confidence || 0), 0);
        // 获取中文联赛名称
        const leagueConfig = getLeagueById(m.league || '');
        const leagueName = leagueConfig?.name || m.league || '未知联赛';
        return { ...m, league: leagueName, homeTeam: tm.get(m.homeTeamId), awayTeam: tm.get(m.awayTeamId), predictions: displayPreds, maxConfidence };
      });
      // topOnly 模式：按置信度排序，只返回前10场
      if (input?.topOnly) {
        return enriched
          .filter(m => m.predictions.length > 0)
          .sort((a, b) => b.maxConfidence - a.maxConfidence)
          .slice(0, 10);
      }
      return enriched;
    }),
    getById: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      const m = await db.getMatchById(input.id); if (!m) return null;
      const ht = await db.getTeamById(m.homeTeamId); const at = await db.getTeamById(m.awayTeamId);
      return { ...m, homeTeam: ht, awayTeam: at };
    }),
    upcoming: publicProcedure.query(async () => {
      const ml = await db.getUpcomingMatches(); const tl = await db.getAllTeams();
      const tm = new Map(tl.map(t => [t.id, t]));
      return ml.map(m => ({ ...m, homeTeam: tm.get(m.homeTeamId), awayTeam: tm.get(m.awayTeamId) }));
    }),
    live: publicProcedure.query(async () => {
      const ml = await db.getLiveMatches(); const tl = await db.getAllTeams();
      const tm = new Map(tl.map(t => [t.id, t]));
      return ml.map(m => ({ ...m, homeTeam: tm.get(m.homeTeamId), awayTeam: tm.get(m.awayTeamId) }));
    }),
    create: adminProcedure.input(z.object({
      homeTeam: z.string(), awayTeam: z.string(), league: z.string().optional(),
      matchDate: z.string(), venue: z.string().optional(), weather: z.string().optional(),
    })).mutation(async ({ input }) => {
      let teams = await db.getAllTeams();
      let ht = teams.find(t => t.name === input.homeTeam);
      if (!ht) { await db.createTeam({ name: input.homeTeam, league: input.league || undefined }); teams = await db.getAllTeams(); ht = teams.find(t => t.name === input.homeTeam)!; }
      let at = teams.find(t => t.name === input.awayTeam);
      if (!at) { await db.createTeam({ name: input.awayTeam, league: input.league || undefined }); teams = await db.getAllTeams(); at = teams.find(t => t.name === input.awayTeam)!; }
      await db.createMatch({ homeTeamId: ht!.id, awayTeamId: at!.id, league: input.league, matchDate: new Date(input.matchDate), venue: input.venue, weather: input.weather });
      return { success: true };
    }),
    update: adminProcedure.input(z.object({
      id: z.number(), status: z.string().optional(), homeScore: z.number().optional(),
      awayScore: z.number().optional(), currentMinute: z.number().optional(),
      weather: z.string().optional(), venue: z.string().optional(),
      halfHomeScore: z.number().optional(), halfAwayScore: z.number().optional(),
    })).mutation(async ({ input }) => { const { id, ...d } = input; await db.updateMatch(id, d as any); return { success: true }; }),
    delete: adminProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => { await db.deleteMatch(input.id); return { success: true }; }),
  }),

  liveData: router({
    getForMatch: publicProcedure.input(z.object({ matchId: z.number() })).query(({ input }) => db.getLiveDataForMatch(input.matchId)),
    getLatest: publicProcedure.input(z.object({ matchId: z.number() })).query(({ input }) => db.getLatestLiveData(input.matchId)),
    insert: adminProcedure.input(z.object({
      matchId: z.number(), minute: z.number(),
      homePossession: z.number().optional(), awayPossession: z.number().optional(),
      homeDangerousAttacks: z.number().optional(), awayDangerousAttacks: z.number().optional(),
      homeShotsOnTarget: z.number().optional(), awayShotsOnTarget: z.number().optional(),
      homeShotsOffTarget: z.number().optional(), awayShotsOffTarget: z.number().optional(),
      homeCorners: z.number().optional(), awayCorners: z.number().optional(),
      homeYellowCards: z.number().optional(), awayYellowCards: z.number().optional(),
      homeRedCards: z.number().optional(), awayRedCards: z.number().optional(),
      homeFouls: z.number().optional(), awayFouls: z.number().optional(),
      homePressureIndex: z.number().optional(), awayPressureIndex: z.number().optional(),
    })).mutation(async ({ input }) => { await db.insertLiveData(input); return { success: true }; }),
  }),

  predictions: router({
    getForMatch: memberProcedure.input(z.object({ matchId: z.number() })).query(async ({ input, ctx }) => {
      const preds = await db.getPredictionsForMatch(input.matchId);
      if (!ctx.isMember) {
        return preds.map(p => ({
          ...p,
          confidence: null,
          analysis: "升级VIP会员解锁完整AI分析报告",
          prediction: { ...((p.prediction as any) || {}), probability: null },
          recommendedAction: null,
        }));
      }
      return preds;
    }),
    generate: adminProcedure.input(z.object({ matchId: z.number() })).mutation(async ({ input }) => {
      const match = await db.getMatchById(input.matchId);
      if (!match) throw new Error("Match not found");
      const ht = await db.getTeamById(match.homeTeamId);
      const at = await db.getTeamById(match.awayTeamId);
      if (!ht || !at) throw new Error("Teams not found");
      const ld = match.status === "live" ? await db.getLatestLiveData(match.id) : undefined;
      const ctx = {
        homeTeam: ht.name, awayTeam: at.name, league: match.league || "",
        homeForm: (match.recentForm as any)?.home, awayForm: (match.recentForm as any)?.away,
        headToHead: match.headToHead, injuries: match.injuries, weather: match.weather || undefined, venue: match.venue || undefined,
        homeAttack: ht.attackRating ?? 50, homeDefense: ht.defenseRating ?? 50,
        awayAttack: at.attackRating ?? 50, awayDefense: at.defenseRating ?? 50,
        currentMinute: ld?.minute, homeScore: match.homeScore ?? 0, awayScore: match.awayScore ?? 0,
        homePossession: ld?.homePossession ?? undefined, homeDangerousAttacks: ld?.homeDangerousAttacks ?? undefined,
        awayDangerousAttacks: ld?.awayDangerousAttacks ?? undefined, homeShotsOnTarget: ld?.homeShotsOnTarget ?? undefined,
        awayShotsOnTarget: ld?.awayShotsOnTarget ?? undefined, homeCorners: ld?.homeCorners ?? undefined, awayCorners: ld?.awayCorners ?? undefined,
      };
      const results = await generateMatchPredictions(ctx);
      for (const r of results) {
        await db.createPrediction({
          matchId: input.matchId, type: r.type as any, prediction: r.prediction, confidence: r.confidence,
          analysis: r.analysis, handicapLine: r.handicapLine || r.prediction?.line, recommendedAction: r.recommendedAction,
          triggerMinute: r.betWindow?.start, betWindow: r.betWindow,
          isTopPick: r.isTopPick ? 1 : 0, topPickReason: r.topPickReason || null,
        });
      }
      return { success: true, count: results.length };
    }),
    accuracy: publicProcedure.query(() => db.getPredictionAccuracy()),
    recent: memberProcedure.input(z.object({ limit: z.number().optional() }).optional()).query(async ({ input, ctx }) => {
      const preds = await db.getRecentPredictions(input?.limit || 50);
      if (!ctx.isMember) {
        return preds.map(p => ({
          ...p,
          confidence: null,
          analysis: "升级VIP会员解锁完整分析",
          prediction: { ...((p.prediction as any) || {}), probability: null },
          recommendedAction: null,
        }));
      }
      return preds;
    }),
    updateResult: adminProcedure.input(z.object({ id: z.number(), isCorrect: z.number(), actualResult: z.any() })).mutation(async ({ input }) => {
      await db.updatePredictionResult(input.id, input.isCorrect, input.actualResult); return { success: true };
    }),
  }),

  // ========== 滚球自动AI实时推荐 ==========
  liveSignal: router({
    // 会员可触发实时滚球分析
    analyze: memberProcedure.input(z.object({ matchId: z.number() })).mutation(async ({ input, ctx }) => {
      if (!ctx.isMember) return { signal: null, message: "升级VIP会员解锁滚球AI信号" };
      const match = await db.getMatchById(input.matchId);
      if (!match || match.status !== "live") return { signal: null, message: "比赛未在进行中" };
      const ht = await db.getTeamById(match.homeTeamId); const at = await db.getTeamById(match.awayTeamId);
      const ld = await db.getLatestLiveData(match.id);
      if (!ht || !at || !ld) return { signal: null, message: "数据不足" };
      const signal = await analyzeLiveBettingSignal({
        homeTeam: ht.name, awayTeam: at.name, league: match.league || "",
        currentMinute: ld.minute, homeScore: match.homeScore ?? 0, awayScore: match.awayScore ?? 0,
        homePossession: ld.homePossession ?? 50, homeDangerousAttacks: ld.homeDangerousAttacks ?? 0,
        awayDangerousAttacks: ld.awayDangerousAttacks ?? 0, homeShotsOnTarget: ld.homeShotsOnTarget ?? 0,
        awayShotsOnTarget: ld.awayShotsOnTarget ?? 0, homeCorners: ld.homeCorners ?? 0, awayCorners: ld.awayCorners ?? 0,
      });
      if (signal) {
        await db.createPrediction({ matchId: input.matchId, type: "live_betting_signal", prediction: signal.prediction, confidence: signal.confidence, analysis: signal.analysis, recommendedAction: signal.recommendedAction, triggerMinute: signal.betWindow?.start, betWindow: signal.betWindow });
        await db.createAlert({ matchId: input.matchId, type: "live_bet_signal", title: `滚球信号: ${signal.recommendedAction}`, message: signal.analysis, severity: signal.confidence >= 75 ? "critical" : "warning", triggerMinute: ld.minute, triggerData: signal.prediction });
      }
      return { signal, message: signal ? "发现下注时机" : "暂无信号" };
    }),
    // 获取某场比赛的所有滚球信号历史
    history: memberProcedure.input(z.object({ matchId: z.number() })).query(async ({ input, ctx }) => {
      const preds = await db.getPredictionsForMatch(input.matchId);
      const signals = preds.filter(p => p.type === "live_betting_signal");
      if (!ctx.isMember) {
        return signals.map(s => ({
          ...s,
          confidence: null,
          analysis: "升级VIP会员解锁滚球分析详情",
          recommendedAction: null,
        }));
      }
      return signals;
    }),
  }),

  combo: router({
    list: memberProcedure.query(async ({ ctx }) => {
      const combos = await db.getComboAnalyses();
      if (!ctx.isMember) return combos.map(c => ({ ...c, analysis: "升级VIP会员解锁组合分析", combinedProbability: null }));
      return combos;
    }),
    create: adminProcedure.input(z.object({ name: z.string(), matchIds: z.array(z.number()), selections: z.any() })).mutation(async ({ input, ctx }) => {
      const matchPreds: any[] = [];
      for (const matchId of input.matchIds) {
        const preds = await db.getPredictionsForMatch(matchId);
        const match = await db.getMatchById(matchId);
        const ht = match ? await db.getTeamById(match.homeTeamId) : null;
        const at = match ? await db.getTeamById(match.awayTeamId) : null;
        if (preds.length > 0 && ht && at) matchPreds.push({ matchName: `${ht.name} vs ${at.name}`, prediction: preds[0] });
      }
      const result = await analyzeCombo(matchPreds);
      await db.createComboAnalysis({ name: input.name, matchIds: input.matchIds, selections: input.selections, combinedProbability: result.combinedProbability, analysis: result.analysis, createdBy: ctx.user.id });
      return { success: true, ...result };
    }),
    updateStatus: adminProcedure.input(z.object({ id: z.number(), status: z.enum(["active", "won", "lost", "partial"]) })).mutation(async ({ input }) => { await db.updateComboStatus(input.id, input.status); return { success: true }; }),
  }),

  alerts: router({
    list: protectedProcedure.input(z.object({ matchId: z.number().optional() }).optional()).query(({ input }) => db.getAlerts(input?.matchId)),
    unread: protectedProcedure.query(() => db.getUnreadAlerts()),
    markRead: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => { await db.markAlertRead(input.id); return { success: true }; }),
    markAllRead: protectedProcedure.mutation(async () => { await db.markAllAlertsRead(); return { success: true }; }),
  }),

  reports: router({
    list: publicProcedure.input(z.object({ matchId: z.number().optional() }).optional()).query(({ input }) => db.getStrategyReports(input?.matchId)),
    listAll: adminProcedure.query(() => db.getAllStrategyReports()),
    create: adminProcedure.input(z.object({ matchId: z.number(), title: z.string(), content: z.string(), focusPoints: z.any().optional(), highProbEvents: z.any().optional() })).mutation(async ({ input, ctx }) => { await db.createStrategyReport({ ...input, publishedBy: ctx.user.id }); return { success: true }; }),
    update: adminProcedure.input(z.object({ id: z.number(), title: z.string().optional(), content: z.string().optional(), focusPoints: z.any().optional(), highProbEvents: z.any().optional(), isPublished: z.number().optional() })).mutation(async ({ input }) => { const { id, ...d } = input; await db.updateStrategyReport(id, d); return { success: true }; }),
    delete: adminProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => { await db.deleteStrategyReport(input.id); return { success: true }; }),
  }),

  membership: router({
    listUsers: adminProcedure.query(() => db.getAllUsers()),
    stats: adminProcedure.query(() => db.getMembershipStats()),
    getUserDetail: adminProcedure.input(z.object({ userId: z.number() })).query(async ({ input }) => {
      const user = await db.getUserById(input.userId);
      if (!user) throw new Error("User not found");
      const logs = await db.getMembershipLogs(input.userId);
      return { user, logs };
    }),
    activate: adminProcedure.input(z.object({ userId: z.number(), level: z.enum(["vip", "premium"]), days: z.number(), note: z.string().optional() })).mutation(async ({ input, ctx }) => {
      const user = await db.getUserById(input.userId);
      if (!user) throw new Error("User not found");
      const expiry = new Date();
      if (user.membershipExpiry && new Date(user.membershipExpiry) > new Date()) expiry.setTime(new Date(user.membershipExpiry).getTime());
      expiry.setDate(expiry.getDate() + input.days);
      await db.updateUserMembership(input.userId, input.level, expiry);
      const isUpgrade = user.membershipLevel === "free" ? "activate" : (user.membershipLevel === "vip" && input.level === "premium" ? "upgrade" : "renew");
      await db.createMembershipLog({ userId: input.userId, action: isUpgrade as any, fromLevel: user.membershipLevel, toLevel: input.level, duration: input.days, operatedBy: ctx.user.id, note: input.note || null });
      return { success: true, expiry, action: isUpgrade };
    }),
    deactivate: adminProcedure.input(z.object({ userId: z.number(), note: z.string().optional() })).mutation(async ({ input, ctx }) => {
      const user = await db.getUserById(input.userId);
      if (!user) throw new Error("User not found");
      await db.updateUserMembership(input.userId, "free", null);
      await db.createMembershipLog({ userId: input.userId, action: "downgrade", fromLevel: user.membershipLevel, toLevel: "free", operatedBy: ctx.user.id, note: input.note || null });
      return { success: true };
    }),
    upgrade: adminProcedure.input(z.object({ userId: z.number(), note: z.string().optional() })).mutation(async ({ input, ctx }) => {
      const user = await db.getUserById(input.userId);
      if (!user) throw new Error("User not found");
      if (user.membershipLevel !== "vip") throw new Error("Only VIP users can be upgraded to PREMIUM");
      await db.updateUserMembership(input.userId, "premium", user.membershipExpiry);
      await db.createMembershipLog({ userId: input.userId, action: "upgrade", fromLevel: "vip", toLevel: "premium", operatedBy: ctx.user.id, note: input.note || null });
      return { success: true };
    }),
    addNote: adminProcedure.input(z.object({ userId: z.number(), note: z.string() })).mutation(async ({ input, ctx }) => {
      await db.createMembershipLog({ userId: input.userId, action: "renew" as any, fromLevel: null, toLevel: null, operatedBy: ctx.user.id, note: input.note });
      return { success: true };
    }),
    logs: adminProcedure.input(z.object({ userId: z.number().optional() }).optional()).query(({ input }) => db.getMembershipLogs(input?.userId)),
  }),

  dashboard: router({
    stats: protectedProcedure.query(() => db.getDashboardStats()),
  }),

  // ========== 公开战绩账本 ==========
  trackRecord: router({
    // 公开接口：任何人都能看到AI的真实战绩
    summary: publicProcedure.input(z.object({ days: z.number().optional() }).optional()).query(({ input }) =>
      db.getTrackRecord(input?.days || 30)
    ),
    topPickRecord: publicProcedure.query(() => db.getTopPickTrackRecord()),
    accuracy: publicProcedure.query(() => db.getPredictionAccuracy()),
  }),

  // ========== 价值发现器 ==========
  valueFinder: router({
    // 某场比赛的价值发现
    forMatch: memberProcedure.input(z.object({ matchId: z.number() })).query(async ({ input, ctx }) => {
      const vfs = await db.getValueFindsForMatch(input.matchId);
      if (!ctx.isMember) {
        // 免费用户只能看到有多少个价值发现，不能看具体内容
        return { count: vfs.length, items: [], locked: true };
      }
      return { count: vfs.length, items: vfs, locked: false };
    }),
    // 最新高价值发现（VIP专属）
    highValue: memberProcedure.input(z.object({ limit: z.number().optional() }).optional()).query(async ({ input, ctx }) => {
      if (!ctx.isMember) return { items: [], locked: true };
      const items = await db.getHighValueFinds(input?.limit || 20);
      return { items, locked: false };
    }),
    // 公开统计
    stats: publicProcedure.query(() => db.getValueFinderStats()),
    // 管理员更新结果
    updateOutcome: adminProcedure.input(z.object({ id: z.number(), outcome: z.enum(["won", "lost", "void"]) })).mutation(async ({ input }) => {
      await db.updateValueFindOutcome(input.id, input.outcome);
      return { success: true };
    }),
  }),

  // ========== 压制力指数 ==========
  momentum: router({
    // 获取某场比赛的压制力时间线
    forMatch: memberProcedure.input(z.object({ matchId: z.number() })).query(async ({ input, ctx }) => {
      if (!ctx.isMember) {
        // 免费用户只能看到最新一个点
        const latest = await db.getLatestMomentum(input.matchId);
        return { data: latest ? [latest] : [], locked: true };
      }
      const data = await db.getMomentumForMatch(input.matchId);
      return { data, locked: false };
    }),
    // 插入压制力快照（管理员/系统）
    insert: adminProcedure.input(z.object({
      matchId: z.number(), minute: z.number(),
      homeMomentum: z.number(), awayMomentum: z.number(),
      dominantTeam: z.enum(["home", "away", "neutral"]),
      signalTriggered: z.number().optional(),
      signalMessage: z.string().optional(),
    })).mutation(async ({ input }) => {
      await db.insertMomentumSnapshot(input);
      // 如果触发信号，创建预警
      if (input.signalTriggered) {
        await db.createAlert({
          matchId: input.matchId,
          type: "pressure_shift",
          title: `压制力突破: ${input.dominantTeam === "home" ? "主队" : "客队"}完全掌控`,
          message: input.signalMessage || `${input.minute}'分钟压制力指数突破阈值`,
          severity: "critical",
          triggerMinute: input.minute,
          triggerData: { homeMomentum: input.homeMomentum, awayMomentum: input.awayMomentum },
        });
      }
      return { success: true };
    }),
  }),

  search: router({
    matchData: adminProcedure.input(z.object({ homeTeam: z.string(), awayTeam: z.string() })).mutation(({ input }) => searchMatchData(input.homeTeam, input.awayTeam)),
  }),

  // ========== 全自动AI推荐系统 ==========
  aiRecommend: router({
    // 触发AI自动发现今日赛事并生成推荐（公开触发，但内部自动执行）
    discoverToday: publicProcedure.mutation(async () => {
      const today = new Date();
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

      // 检查今天是否已有推荐
      const existing = await db.getDailyPicks(dateStr);
      if (existing.length > 0) {
        // 已有推荐，返回现有的
        const tl = await db.getAllTeams();
        const ml = await db.getAllMatches();
        const tm = new Map(tl.map(t => [t.id, t]));
        return {
          picks: existing.map(p => {
            const match = ml.find(m => m.id === p.matchId);
            return {
              ...p,
              match: match ? { ...match, homeTeam: tm.get(match.homeTeamId), awayTeam: tm.get(match.awayTeamId) } : null,
            };
          }),
          isNew: false,
        };
      }

      // AI自动发现今日赛事
      const discovered = await autoDiscoverTodayMatches();
      if (!discovered.matches || discovered.matches.length === 0) {
        return { picks: [], isNew: false };
      }

      // 自动创建比赛和球队
      for (const m of discovered.matches) {
        let teams = await db.getAllTeams();
        let ht = teams.find(t => t.name === m.homeTeam);
        if (!ht) { await db.createTeam({ name: m.homeTeam, league: m.league }); teams = await db.getAllTeams(); ht = teams.find(t => t.name === m.homeTeam)!; }
        let at = teams.find(t => t.name === m.awayTeam);
        if (!at) { await db.createTeam({ name: m.awayTeam, league: m.league }); teams = await db.getAllTeams(); at = teams.find(t => t.name === m.awayTeam)!; }

        // 创建比赛
        const matchDate = new Date(`${dateStr}T${m.matchTime || "20:00"}:00`);
        await db.createMatch({
          homeTeamId: ht!.id, awayTeamId: at!.id, league: m.league,
          matchDate, venue: m.venue || undefined,
        });

        // 获取新创建的比赛ID
        const allMatches = await db.getAllMatches();
        const newMatch = allMatches.find(
          mm => mm.homeTeamId === ht!.id && mm.awayTeamId === at!.id &&
            new Date(mm.matchDate).toDateString() === matchDate.toDateString()
        );

        if (newMatch) {
          // 创建每日推荐记录
          await db.createDailyPick({
            pickDate: dateStr, matchId: newMatch.id,
            reason: m.reason, valueRating: m.valueRating,
          });

          // 自动生成AI预测
          const ctx = {
            homeTeam: ht!.name, awayTeam: at!.name, league: m.league,
            homeAttack: ht!.attackRating ?? 50, homeDefense: ht!.defenseRating ?? 50,
            awayAttack: at!.attackRating ?? 50, awayDefense: at!.defenseRating ?? 50,
          };
          try {
            const results = await generateMatchPredictions(ctx);
            for (const r of results) {
              await db.createPrediction({
                matchId: newMatch.id, type: r.type as any, prediction: r.prediction,
                confidence: r.confidence, analysis: r.analysis,
                handicapLine: r.handicapLine || r.prediction?.line,
                recommendedAction: r.recommendedAction,
                triggerMinute: r.betWindow?.start, betWindow: r.betWindow,
                isTopPick: r.isTopPick ? 1 : 0, topPickReason: r.topPickReason || null,
              });
            }
            await db.updateDailyPickStatus(newMatch.id, "generated");
          } catch (e) {
            console.error("[AI Recommend] Failed to generate predictions for", m.homeTeam, "vs", m.awayTeam, e);
          }

          // 自动抓取相关新闻
          try {
            const news = await fetchMatchNews(m.homeTeam, m.awayTeam, m.league);
            for (const article of news) {
              await db.createMatchNewsItem({
                matchId: newMatch.id,
                title: article.title,
                titleOriginal: article.titleOriginal || null,
                summary: article.summary,
                summaryOriginal: article.summaryOriginal || null,
                source: article.source,
                sourceType: article.sourceType as any,
                sourceUrl: article.sourceUrl,
                isTranslated: article.isTranslated ? 1 : 0,
                originalLanguage: article.originalLanguage || null,
              });
            }
          } catch (e) {
            console.error("[AI Recommend] Failed to fetch news for", m.homeTeam, "vs", m.awayTeam, e);
          }
        }
      }

      // 返回今日推荐
      const picks = await db.getDailyPicks(dateStr);
      const tl = await db.getAllTeams();
      const ml = await db.getAllMatches();
      const tm = new Map(tl.map(t => [t.id, t]));
      return {
        picks: picks.map(p => {
          const match = ml.find(m => m.id === p.matchId);
          return {
            ...p,
            match: match ? { ...match, homeTeam: tm.get(match.homeTeamId), awayTeam: tm.get(match.awayTeamId) } : null,
          };
        }),
        isNew: true,
      };
    }),

    // 获取今日推荐（不触发新发现）
    todayPicks: publicProcedure.query(async () => {
      const today = new Date();
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      const picks = await db.getDailyPicks(dateStr);
      const tl = await db.getAllTeams();
      const ml = await db.getAllMatches();
      const tm = new Map(tl.map(t => [t.id, t]));
      return picks.map(p => {
        const match = ml.find(m => m.id === p.matchId);
        return {
          ...p,
          match: match ? { ...match, homeTeam: tm.get(match.homeTeamId), awayTeam: tm.get(match.awayTeamId) } : null,
        };
      });
    }),

    // 获取最近的推荐历史
    recentPicks: publicProcedure.input(z.object({ limit: z.number().optional() }).optional()).query(({ input }) =>
      db.getLatestDailyPicks(input?.limit || 20)
    ),

    // 触发NBA自动发现今日赛事并生成推荐
    discoverNBA: publicProcedure.mutation(async () => {
      const today = new Date();
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      const nbaDateStr = `nba_${dateStr}`;

      // 检查今天是否已有NBA推荐
      const existing = await db.getDailyPicks(nbaDateStr);
      if (existing.length > 0) {
        const tl = await db.getAllTeams();
        const ml = await db.getAllMatches();
        const tm = new Map(tl.map(t => [t.id, t]));
        return {
          picks: existing.map(p => {
            const match = ml.find(m => m.id === p.matchId);
            return {
              ...p,
              match: match ? { ...match, homeTeam: tm.get(match.homeTeamId), awayTeam: tm.get(match.awayTeamId) } : null,
            };
          }),
          isNew: false,
        };
      }

      // AI自动发现今日NBA赛事
      const discovered = await autoDiscoverTodayNBAMatches();
      if (!discovered.matches || discovered.matches.length === 0) {
        return { picks: [], isNew: false };
      }

      // 自动创建比赛和球队
      for (const m of discovered.matches) {
        let teams = await db.getAllTeams();
        let ht = teams.find(t => t.name === m.homeTeam);
        if (!ht) { await db.createTeam({ name: m.homeTeam, league: "NBA" }); teams = await db.getAllTeams(); ht = teams.find(t => t.name === m.homeTeam)!; }
        let at = teams.find(t => t.name === m.awayTeam);
        if (!at) { await db.createTeam({ name: m.awayTeam, league: "NBA" }); teams = await db.getAllTeams(); at = teams.find(t => t.name === m.awayTeam)!; }

        const matchDate = new Date(`${dateStr}T${m.matchTime || "10:00"}:00`);
        await db.createMatch({
          homeTeamId: ht!.id, awayTeamId: at!.id, league: "NBA",
          matchDate, venue: m.venue || undefined, sportType: "basketball",
        });

        const allMatches = await db.getAllMatches();
        const newMatch = allMatches.find(
          mm => mm.homeTeamId === ht!.id && mm.awayTeamId === at!.id &&
            new Date(mm.matchDate).toDateString() === matchDate.toDateString()
        );

        if (newMatch) {
          await db.createDailyPick({
            pickDate: nbaDateStr, matchId: newMatch.id,
            reason: m.reason, valueRating: m.valueRating,
          });

          // 自动生成NBA预测
          const ctx = {
            homeTeam: ht!.name, awayTeam: at!.name, league: "NBA",
            homeAttack: ht!.attackRating ?? 50, homeDefense: ht!.defenseRating ?? 50,
            awayAttack: at!.attackRating ?? 50, awayDefense: at!.defenseRating ?? 50,
          };
          try {
            const results = await generateNBAPredictions(ctx);
            for (const r of results) {
              await db.createPrediction({
                matchId: newMatch.id, type: r.type as any, prediction: r.prediction,
                confidence: r.confidence, analysis: r.analysis,
                handicapLine: r.handicapLine || r.prediction?.line,
                recommendedAction: r.recommendedAction,
                triggerMinute: r.betWindow?.start, betWindow: r.betWindow,
                isTopPick: r.isTopPick ? 1 : 0, topPickReason: r.topPickReason || null,
              });
            }
            await db.updateDailyPickStatus(newMatch.id, "generated");
          } catch (e) {
            console.error("[AI Recommend] NBA预测生成失败:", ht!.name, "vs", at!.name, e);
          }

          // 自动抓取NBA相关新闻
          try {
            const news = await fetchMatchNews(m.homeTeam, m.awayTeam, "NBA");
            for (const article of news) {
              await db.createMatchNewsItem({
                matchId: newMatch.id,
                title: article.title,
                titleOriginal: article.titleOriginal || null,
                summary: article.summary,
                summaryOriginal: article.summaryOriginal || null,
                source: article.source,
                sourceType: article.sourceType as any,
                sourceUrl: article.sourceUrl,
                isTranslated: article.isTranslated ? 1 : 0,
                originalLanguage: article.originalLanguage || null,
              });
            }
          } catch (e) {
            console.error("[AI Recommend] NBA新闻抓取失败:", m.homeTeam, "vs", m.awayTeam, e);
          }
        }
      }

      const picks = await db.getDailyPicks(nbaDateStr);
      const tl = await db.getAllTeams();
      const ml = await db.getAllMatches();
      const tm = new Map(tl.map(t => [t.id, t]));
      return {
        picks: picks.map(p => {
          const match = ml.find(m => m.id === p.matchId);
          return {
            ...p,
            match: match ? { ...match, homeTeam: tm.get(match.homeTeamId), awayTeam: tm.get(match.awayTeamId) } : null,
          };
        }),
        isNew: true,
      };
    }),

    // 获取今日NBA推荐（不触发新发现）
    todayNBAPicks: publicProcedure.query(async () => {
      const today = new Date();
      const dateStr = `nba_${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      const picks = await db.getDailyPicks(dateStr);
      const tl = await db.getAllTeams();
      const ml = await db.getAllMatches();
      const tm = new Map(tl.map(t => [t.id, t]));
      return picks.map(p => {
        const match = ml.find(m => m.id === p.matchId);
        return {
          ...p,
          match: match ? { ...match, homeTeam: tm.get(match.homeTeamId), awayTeam: tm.get(match.awayTeamId) } : null,
        };
      });
    }),
  }),

  // ========== 新闻模块 ==========
  news: router({
    // 获取某场比赛的新闻
    forMatch: publicProcedure.input(z.object({ matchId: z.number() })).query(({ input }) =>
      db.getNewsForMatch(input.matchId)
    ),
    // 获取最新新闻
    recent: publicProcedure.input(z.object({ limit: z.number().optional() }).optional()).query(({ input }) =>
      db.getRecentNews(input?.limit || 20)
    ),
    // 手动为某场比赛刷新新闻
    refresh: adminProcedure.input(z.object({ matchId: z.number() })).mutation(async ({ input }) => {
      const match = await db.getMatchById(input.matchId);
      if (!match) throw new Error("Match not found");
      const ht = await db.getTeamById(match.homeTeamId);
      const at = await db.getTeamById(match.awayTeamId);
      if (!ht || !at) throw new Error("Teams not found");

      // 清除旧新闻
      await db.deleteNewsForMatch(input.matchId);

      // 重新抓取
      const articles = await fetchMatchNews(ht.name, at.name, match.league || "");
      for (const article of articles) {
        await db.createMatchNewsItem({
          matchId: input.matchId,
          title: article.title,
          titleOriginal: article.titleOriginal || null,
          summary: article.summary,
          summaryOriginal: article.summaryOriginal || null,
          source: article.source,
          sourceType: article.sourceType as any,
          sourceUrl: article.sourceUrl,
          isTranslated: article.isTranslated ? 1 : 0,
          originalLanguage: article.originalLanguage || null,
        });
      }
      return { success: true, count: articles.length };
    }),
  }),
});

export type AppRouter = typeof appRouter;
