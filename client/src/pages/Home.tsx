import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Zap, TrendingUp, Shield, Eye, ChevronRight, Sparkles,
  Target, BarChart3, Lock, Radio, Trophy, ArrowUpRight,
  Newspaper, Globe, ExternalLink, AlertTriangle, Crown,
  RefreshCw, Activity, Gem, CheckCircle2, XCircle
} from "lucide-react";
import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { toast } from "sonner";

const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } };

type SportTab = "football" | "nba";

export default function Home() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const isMember = user && user.membershipLevel !== "free";
  const utils = trpc.useUtils();
  const [sportTab, setSportTab] = useState<SportTab>("football");

  // 足球数据
  const { data: todayPicks, isLoading: picksLoading } = trpc.aiRecommend.todayPicks.useQuery();
  // NBA数据
  const { data: nbaPicks, isLoading: nbaPicksLoading } = trpc.aiRecommend.todayNBAPicks.useQuery();

  const { data: recentNews } = trpc.news.recent.useQuery({ limit: 8 });
  const { data: accuracy } = trpc.predictions.accuracy.useQuery();
  const { data: liveMatches } = trpc.matches.live.useQuery();
  const { data: stats } = trpc.dashboard.stats.useQuery();
  const { data: topPickRecord } = trpc.trackRecord.topPickRecord.useQuery();
  const { data: vfStats } = trpc.valueFinder.stats.useQuery();

  const discoverFootball = trpc.aiRecommend.discoverToday.useMutation({
    onSuccess: (data) => {
      if (data.isNew) toast.success(`AI 已发现 ${data.picks.length} 场高价值足球比赛`);
      else toast.info("今日足球推荐已存在");
      utils.aiRecommend.todayPicks.invalidate();
      utils.news.recent.invalidate();
    },
    onError: () => toast.error("足球推荐生成失败，请稍后重试"),
  });

  const discoverNBA = trpc.aiRecommend.discoverNBA.useMutation({
    onSuccess: (data) => {
      if (data.isNew) toast.success(`AI 已发现 ${data.picks.length} 场高价值 NBA 比赛`);
      else toast.info("今日 NBA 推荐已存在");
      utils.aiRecommend.todayNBAPicks.invalidate();
      utils.news.recent.invalidate();
    },
    onError: () => toast.error("NBA 推荐生成失败，请稍后重试"),
  });

  const [showOriginal, setShowOriginal] = useState<Record<number, boolean>>({});

  const currentPicks = sportTab === "football" ? todayPicks : nbaPicks;
  const currentLoading = sportTab === "football" ? picksLoading : nbaPicksLoading;
  const hasPicks = currentPicks && currentPicks.length > 0;
  const isDiscovering = sportTab === "football" ? discoverFootball.isPending : discoverNBA.isPending;

  const handleDiscover = () => {
    if (sportTab === "football") discoverFootball.mutate();
    else discoverNBA.mutate();
  };

  // 统计数据中合并两种运动
  const totalPicks = (todayPicks?.length || 0) + (nbaPicks?.length || 0);

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <div className="bg-orbs" />

      <div className="relative z-10 space-y-8">
        {/* ===== 顶部横幅 ===== */}
        <motion.div
          initial="hidden" animate="visible" variants={fadeUp}
          transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="relative overflow-hidden rounded-2xl"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-background to-electric/5 rounded-2xl" />
          <div className="absolute inset-0 bg-grid opacity-20 rounded-2xl" />
          <div className="relative p-6 lg:p-8">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-primary/25 to-primary/5 flex items-center justify-center border border-primary/20">
                    <Zap className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">
                      <span className="text-gold-gradient">AI 赛事智能分析</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                      深度学习驱动 · 多维数据建模 · 实时概率引擎
                    </p>
                  </div>
                </div>
              </div>
              {isMember ? (
                <span className="badge-vip text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5">
                  <Crown className="h-3 w-3" />
                  {user?.membershipLevel === "premium" ? "尊享" : "VIP"} 会员
                </span>
              ) : (
                <span className="text-xs font-medium px-3 py-1.5 rounded-full bg-muted/60 text-muted-foreground border border-border/50">
                  免费用户
                </span>
              )}
            </div>

            {/* 快速统计 */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
              {[
                { label: "今日精选", value: totalPicks, icon: Target, accent: "from-primary/15 to-primary/5", iconColor: "text-primary" },
                { label: "进行中", value: liveMatches?.length || 0, icon: Radio, accent: "from-crimson/15 to-crimson/5", iconColor: "text-crimson", pulse: (liveMatches?.length || 0) > 0 },
                { label: "累计预测", value: stats?.totalPredictions ?? 0, icon: BarChart3, accent: "from-electric/15 to-electric/5", iconColor: "text-electric" },
                { label: "命中率", value: accuracy?.rate ? `${accuracy.rate}%` : "--", icon: TrendingUp, accent: "from-emerald/15 to-emerald/5", iconColor: "text-emerald" },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  variants={fadeUp}
                  initial="hidden" animate="visible"
                  transition={{ delay: 0.08 * (i + 1), duration: 0.5 }}
                  className={`rounded-xl p-4 bg-gradient-to-br ${stat.accent} border border-border/30 backdrop-blur-sm`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`h-9 w-9 rounded-lg bg-background/60 flex items-center justify-center ${stat.iconColor}`}>
                      <stat.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="number-display text-xl font-bold leading-none">
                        {stat.value}
                        {stat.pulse && <span className="inline-block h-1.5 w-1.5 rounded-full bg-crimson ml-1.5 pulse-live align-middle" />}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-1">{stat.label}</div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* ===== 运动切换 + AI今日精选 ===== */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.25, duration: 0.6 }}>
          {/* 运动类型切换 */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center border border-primary/15">
                <Sparkles className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight">AI 今日精选分析</h2>
                <p className="text-[11px] text-muted-foreground">AI 自动筛选高价值赛事 · 深度分析预测</p>
              </div>
            </div>
            <Button
              onClick={handleDiscover}
              disabled={isDiscovering}
              size="sm"
              className="bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 text-xs h-8"
            >
              {isDiscovering ? (
                <><RefreshCw className="h-3 w-3 mr-1.5 animate-spin" />AI 分析中...</>
              ) : (
                <><Zap className="h-3 w-3 mr-1.5" />{hasPicks ? "刷新分析" : "生成今日推荐"}</>
              )}
            </Button>
          </div>

          {/* 运动切换Tab */}
          <div className="flex items-center gap-2 mb-5">
            <button
              onClick={() => setSportTab("football")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                sportTab === "football"
                  ? "bg-primary/15 text-primary border border-primary/25 shadow-sm"
                  : "bg-muted/30 text-muted-foreground border border-border/30 hover:bg-muted/50"
              }`}
            >
              <span className="text-base">⚽</span>
              <span>足球</span>
              {todayPicks && todayPicks.length > 0 && (
                <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full font-bold">{todayPicks.length}</span>
              )}
            </button>
            <button
              onClick={() => setSportTab("nba")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                sportTab === "nba"
                  ? "bg-electric/15 text-electric border border-electric/25 shadow-sm"
                  : "bg-muted/30 text-muted-foreground border border-border/30 hover:bg-muted/50"
              }`}
            >
              <span className="text-base">🏀</span>
              <span>篮球</span>
              {nbaPicks && nbaPicks.length > 0 && (
                <span className="text-[10px] bg-electric/20 text-electric px-1.5 py-0.5 rounded-full font-bold">{nbaPicks.length}</span>
              )}
            </button>
          </div>

          {currentLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="shimmer rounded-xl h-44" />)}
            </div>
          ) : !hasPicks ? (
            <div className="premium-card p-10 text-center">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center mx-auto mb-4 border border-primary/15">
                {sportTab === "football" ? (
                  <span className="text-3xl">⚽</span>
                ) : (
                  <span className="text-3xl">🏀</span>
                )}
              </div>
              <h3 className="text-lg font-semibold mb-2">
                {sportTab === "football" ? "今日尚未生成足球推荐" : "今日尚未生成篮球推荐"}
              </h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto leading-relaxed">
                {sportTab === "football"
                  ? "点击「生成今日推荐」，AI 将自动搜索今日全球足球赛事，筛选 3-5 场最具分析价值的比赛并生成深度预测报告"
                  : "点击「生成今日推荐」，AI 将自动搜索今日篮球赛程（NBA + 欧篮联），筛选 2-4 场最具分析价值的比赛并生成深度预测报告"
                }
              </p>
              <Button
                onClick={handleDiscover}
                disabled={isDiscovering}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Zap className="h-4 w-4 mr-2" />
                {isDiscovering ? "AI 正在分析赛事..." : "立即生成"}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {currentPicks!.map((pick: any, idx: number) => (
                <MatchPickCard
                  key={pick.id || idx}
                  pick={pick}
                  index={idx}
                  isMember={!!isMember}
                  sportType={sportTab}
                  onViewDetail={() => pick.matchId && setLocation(`/matches/${pick.matchId}`)}
                />
              ))}
            </div>
          )}
        </motion.div>

        {/* ===== 双栏布局：新闻 + 侧边栏 ===== */}
        <div className="grid lg:grid-cols-5 gap-6">
          {/* 新闻 */}
          <motion.div className="lg:col-span-3" variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.4, duration: 0.6 }}>
            <div className="flex items-center gap-3 mb-5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-electric/20 to-electric/5 flex items-center justify-center border border-electric/15">
                <Newspaper className="h-4 w-4 text-electric" />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight">赛事新闻资讯</h2>
                <p className="text-[11px] text-muted-foreground">仅展示 AI 推荐赛事相关新闻</p>
              </div>
            </div>

            {recentNews && recentNews.length > 0 ? (
              <div className="space-y-2.5">
                {recentNews.map((news: any, i: number) => (
                  <div key={news.id || i} className="glass-card rounded-xl p-5 group hover:border-electric/20">
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 rounded-lg bg-muted/40 flex items-center justify-center shrink-0 mt-0.5">
                        <Globe className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className="text-xs px-2 py-0.5 rounded border font-medium bg-electric/10 text-electric border-electric/15">
                            {news.source || '未知来源'}
                          </span>
                          {news.isTranslated === 1 && (
                            <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium border border-primary/15">
                              英译中
                            </span>
                          )}
                        </div>
                        <h4 className="text-base font-semibold leading-snug line-clamp-2 group-hover:text-foreground transition-colors">
                          {news.title}
                        </h4>
                        {news.isTranslated === 1 && news.titleOriginal && showOriginal[news.id] && (
                          <p className="text-sm text-muted-foreground/50 mt-1 italic line-clamp-1">{news.titleOriginal}</p>
                        )}
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-3 leading-relaxed">{news.summary}</p>
                        <div className="flex items-center gap-3 mt-3">
                          {news.isTranslated === 1 && (
                            <button
                              className="text-xs text-primary/70 hover:text-primary transition-colors"
                              onClick={() => setShowOriginal(prev => ({ ...prev, [news.id]: !prev[news.id] }))}
                            >
                              {showOriginal[news.id] ? "隐藏原文" : "查看原文"}
                            </button>
                          )}
                          {news.sourceUrl && (
                            <a href={news.sourceUrl} target="_blank" rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-muted-foreground/60 hover:text-primary transition-colors">
                              来源链接 <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass-card rounded-xl p-8 text-center">
                <Newspaper className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">暂无新闻 · 生成 AI 推荐后将自动抓取相关新闻</p>
              </div>
            )}
          </motion.div>

          {/* 右侧边栏 */}
          <motion.div className="lg:col-span-2 space-y-5" variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.5, duration: 0.6 }}>
            {/* 实时比赛 */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-8 w-8 rounded-lg bg-crimson/10 flex items-center justify-center">
                  <Radio className="h-4 w-4 text-crimson" />
                </div>
                <h3 className="text-base font-bold">实时赛事</h3>
              </div>
              {liveMatches && liveMatches.length > 0 ? (
                <div className="space-y-2.5">
                  {liveMatches.map((m: any) => (
                    <div key={m.id} className="glass-card rounded-xl p-4 cursor-pointer hover:border-crimson/25 transition-all" onClick={() => setLocation(`/matches/${m.id}`)}>
                      <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-crimson pulse-live" />
                          <span className="text-[10px] text-crimson font-semibold">直播</span>
                          <span className="text-[10px] text-muted-foreground">{m.currentMinute}'</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">{m.league}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium truncate flex-1">{m.homeTeam?.name || "主队"}</span>
                        <div className="number-display text-lg font-bold px-3">{m.homeScore ?? 0} - {m.awayScore ?? 0}</div>
                        <span className="text-sm font-medium truncate flex-1 text-right">{m.awayTeam?.name || "客队"}</span>
                      </div>
                    </div>
                  ))}
                  <Button variant="ghost" size="sm" className="w-full text-xs text-primary h-8" onClick={() => setLocation("/live")}>
                    查看实时监测面板 <ArrowUpRight className="h-3 w-3 ml-1" />
                  </Button>
                </div>
              ) : (
                <div className="glass-card rounded-xl p-5 text-center">
                  <Activity className="h-6 w-6 text-muted-foreground/25 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">暂无进行中的比赛</p>
                </div>
              )}
            </div>

            {/* AI引擎状态 */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-8 w-8 rounded-lg bg-emerald/10 flex items-center justify-center">
                  <Zap className="h-4 w-4 text-emerald" />
                </div>
                <h3 className="text-base font-bold">AI 引擎状态</h3>
              </div>
              <div className="glass-card rounded-xl p-4 space-y-3">
                {[
                  { label: "引擎版本", value: "v3.2.1", cls: "text-emerald number-display" },
                  { label: "决策模型", value: "泊松 + 贝叶斯", cls: "" },
                  { label: "预测准确率", value: accuracy?.rate ? `${accuracy.rate}%` : "--", cls: "text-emerald number-display" },
                  { label: "数据源", value: "智能搜索引擎", cls: "" },
                  { label: "覆盖赛事", value: "足球 + 篮球（20联赛）", cls: "text-electric" },
                ].map((item, i) => (
                  <div key={i}>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-muted-foreground">{item.label}</span>
                      <span className={`text-[11px] font-medium ${item.cls}`}>{item.value}</span>
                    </div>
                    {i < 4 && <Separator className="bg-border/30 mt-3" />}
                  </div>
                ))}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-muted-foreground">系统状态</span>
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
                    <span className="text-[11px] font-medium text-emerald">运行中</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 战绩摘要卡片 */}
            {topPickRecord && topPickRecord.total > 0 && (
              <div className="glass-card rounded-xl p-4 cursor-pointer hover:border-primary/25 transition-all" onClick={() => setLocation("/track-record")}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-primary" />
                    <span className="text-sm font-bold">精选战绩</span>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center p-2 rounded-lg bg-muted/30">
                    <p className="text-sm font-bold number-display">{topPickRecord.total}</p>
                    <p className="text-[10px] text-muted-foreground">总场次</p>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-muted/30">
                    <p className={`text-sm font-bold number-display ${(topPickRecord.winRate ?? 0) >= 55 ? "text-emerald-400" : "text-chart-2"}`}>{topPickRecord.winRate}%</p>
                    <p className="text-[10px] text-muted-foreground">命中率</p>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-muted/30">
                    <p className={`text-sm font-bold number-display ${(topPickRecord.roi ?? 0) >= 0 ? "text-emerald-400" : "text-crimson"}`}>{(topPickRecord.roi ?? 0) >= 0 ? "+" : ""}{topPickRecord.roi}%</p>
                    <p className="text-[10px] text-muted-foreground">ROI</p>
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground/60 mt-2 text-center">100% 公开透明 · 点击查看完整战绩</p>
              </div>
            )}

            {/* 价值发现器概览 */}
            {vfStats && vfStats.total > 0 && (
              <div className="glass-card rounded-xl p-4 border-electric/10">
                <div className="flex items-center gap-2 mb-3">
                  <Gem className="h-4 w-4 text-electric" />
                  <span className="text-sm font-bold">价值发现器</span>
                  {!isMember && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/15">VIP</span>}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="text-center p-2 rounded-lg bg-muted/30">
                    <p className="text-sm font-bold number-display text-emerald-400">{vfStats.won}</p>
                    <p className="text-[10px] text-muted-foreground">命中</p>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-muted/30">
                    <p className="text-sm font-bold number-display text-electric">{vfStats.highValueWinRate}%</p>
                    <p className="text-[10px] text-muted-foreground">高价值命中率</p>
                  </div>
                </div>
                {!isMember && (
                  <p className="text-[10px] text-electric/60 mt-2 text-center">升级 VIP 解锁市场概率偏差实时推送</p>
                )}
              </div>
            )}

            {/* VIP推广 */}
            {!isMember ? (
              <div className="premium-card p-5 glow-gold">
                <div className="flex items-center gap-2 mb-3">
                  <Shield className="h-4 w-4 text-primary" />
                  <span className="text-sm font-bold text-gold-gradient">解锁完整 AI 分析</span>
                </div>
                <ul className="space-y-2.5 text-xs text-muted-foreground">
                  {[
                    { icon: Eye, text: "信心指数与深度分析" },
                    { icon: Target, text: "滚球实时 AI 信号" },
                    { icon: Gem, text: "价值发现器（市场偏差推送）" },
                    { icon: Activity, text: "压制力指数实时图表" },
                    { icon: AlertTriangle, text: "实时预警推送" },
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-2.5">
                      <item.icon className="h-3.5 w-3.5 text-primary/50" />
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-[10px] text-muted-foreground/50 mt-4">联系管理员开通 VIP 会员</p>
              </div>
            ) : (
              <div className="glass-card rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="h-4 w-4 text-emerald" />
                  <span className="text-sm font-bold">今日盈亏</span>
                </div>
                <div className="text-center py-2">
                  <p className="text-2xl font-bold number-display text-emerald">+0.00</p>
                  <p className="text-[10px] text-muted-foreground mt-1">今日暂无结算记录</p>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {[
                    { label: "推荐", value: `${totalPicks}`, cls: "" },
                    { label: "命中", value: "0", cls: "text-emerald" },
                    { label: "未中", value: "0", cls: "text-crimson" },
                  ].map(item => (
                    <div key={item.label} className="text-center p-2 rounded-lg bg-muted/30">
                      <p className={`text-sm font-bold number-display ${item.cls}`}>{item.value}</p>
                      <p className="text-[10px] text-muted-foreground">{item.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/* ===== Match Pick Card ===== */
function MatchPickCard({ pick, index, isMember, sportType, onViewDetail }: {
  pick: any; index: number; isMember: boolean; sportType: SportTab; onViewDetail: () => void;
}) {
  const match = pick.match;
  const { data: predictions } = trpc.predictions.getForMatch.useQuery(
    { matchId: pick.matchId },
    { enabled: !!pick.matchId }
  );

  const visiblePreds = predictions?.filter((p: any) => p.type !== "live_betting_signal") || [];
  const sportIcon = sportType === "nba" ? "🏀" : "⚽";

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden" animate="visible"
      transition={{ delay: 0.08 * index, duration: 0.5 }}
      className="premium-card overflow-hidden"
    >
      <div className="p-5 lg:p-6">
        {/* 联赛和时间 */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="text-base">{sportIcon}</span>
            <span className="text-sm font-bold text-primary">{match?.league || (sportType === "nba" ? "NBA" : "联赛")}</span>
            <span className="text-xs text-muted-foreground">
              {match?.matchDate ? new Date(match.matchDate).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className={`text-[10px] ${i < Math.round((pick.valueRating || 0) / 2) ? "text-primary" : "text-muted-foreground/20"}`}>★</span>
            ))}
          </div>
        </div>

        {/* 球队对阵 */}
        <div className="flex items-center justify-between py-2">
          <div className="flex-1">
            <h3 className="text-lg lg:text-xl font-bold leading-tight">{match?.homeTeam?.name || "主队"}</h3>
            <p className="text-[11px] text-muted-foreground mt-1">主场</p>
          </div>
          <div className="px-6 text-center shrink-0">
            <div className="text-xl font-bold text-gold-gradient number-display tracking-wider">对</div>
          </div>
          <div className="flex-1 text-right">
            <h3 className="text-lg lg:text-xl font-bold leading-tight">{match?.awayTeam?.name || "客队"}</h3>
            <p className="text-[11px] text-muted-foreground mt-1">客场</p>
          </div>
        </div>

        {/* AI推荐理由 */}
        <div className="mt-4 p-3.5 rounded-xl bg-gradient-to-r from-primary/5 to-transparent border border-primary/10">
          <div className="flex items-start gap-2.5">
            <Sparkles className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
            <p className="text-xs leading-relaxed text-foreground/80">{pick.reason || "AI 精选推荐"}</p>
          </div>
        </div>

        {/* AI 精选推荐 - 只展示1-2个最可靠的 */}
        {isMember && visiblePreds.length > 0 ? (
          <div className="mt-5 space-y-2.5">
            <div className="section-title mb-2 flex items-center gap-1.5">
              <Zap className="h-3 w-3 text-primary" />
              AI 精选推荐
            </div>
            {visiblePreds.map((pred: any, i: number) => (
              <TopPickCard key={i} prediction={pred} sportType={sportType} />
            ))}
          </div>
        ) : !isMember ? (
          <div className="mt-5 p-4 rounded-xl bg-muted/20 border border-border/40 text-center">
            <Lock className="h-4 w-4 text-muted-foreground/50 mx-auto mb-1.5" />
            <p className="text-sm text-muted-foreground">升级 VIP 会员解锁 AI 精选推荐</p>
          </div>
        ) : null}

        {/* 底部 */}
        <div className="flex items-center justify-between mt-5 pt-4 border-t border-border/20">
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground/60">
            <span className="flex items-center gap-1">
              <Target className="h-3 w-3" /> 价值 {pick.valueRating || 8}/10
            </span>
          </div>
          <Button onClick={onViewDetail} size="sm" variant="ghost" className="text-xs text-primary hover:text-primary hover:bg-primary/10 h-7">
            详细分析 <ArrowUpRight className="h-3 w-3 ml-1" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

/* ===== Top Pick Card - 精选推荐卡片 ===== */
function TopPickCard({ prediction, sportType }: { prediction: any; sportType: SportTab }) {
  const typeLabels: Record<string, string> = {
    // 足球
    match_result: "胜负预测", full_handicap: "让球", half_handicap: "半场让球",
    full_over_under: "大小球", half_over_under: "半场大小球",
    full_corners: "角球", goal_distribution: "进球分布",
    // NBA
    nba_winner: "胜负预测", nba_spread: "让分", nba_total: "总分大小",
  };
  const confidence = prediction.confidence || 0;
  const isCorrect = prediction.isCorrect;

  // 根据预测结果设置边框颜色
  const borderClass = isCorrect === 1
    ? "border-emerald-500/40 bg-gradient-to-r from-emerald-500/10 to-transparent"
    : isCorrect === 0
    ? "border-red-500/30 bg-gradient-to-r from-red-500/8 to-transparent"
    : "border-primary/25 bg-gradient-to-r from-primary/8 to-transparent";

  return (
    <div className={`rounded-xl border ${borderClass} p-4 transition-all`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-primary/70">{typeLabels[prediction.type] || prediction.type}</span>
          {/* 预测结果标签 */}
          {isCorrect === 1 && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
              <CheckCircle2 className="w-3 h-3" />命中
            </span>
          )}
          {isCorrect === 0 && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/25">
              <XCircle className="w-3 h-3" />未命中
            </span>
          )}
          {isCorrect === null && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
              待结算
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="number-display text-sm font-bold text-primary">{confidence}%</span>
          <span className="text-[10px] text-muted-foreground">信心</span>
        </div>
      </div>
      <div className="text-base font-bold text-foreground">{prediction.recommendedAction || "--"}</div>
      {prediction.topPickReason && (
        <p className="text-xs text-muted-foreground/70 mt-1.5 leading-relaxed">{prediction.topPickReason}</p>
      )}
    </div>
  );
}


