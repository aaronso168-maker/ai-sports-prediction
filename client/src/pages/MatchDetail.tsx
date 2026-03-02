import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft, Target, Crown, Lock, TrendingUp, Newspaper, Globe,
  BarChart3, Radio, Shield, Zap, Clock, ArrowUpRight, RefreshCw,
  Activity, Eye, Gem
} from "lucide-react";
import { motion } from "framer-motion";
import { useLocation, useParams } from "wouter";
import { useState } from "react";
import { toast } from "sonner";

const fadeIn = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

const typeLabels: Record<string, string> = {
  match_result: "胜负预测",
  full_handicap: "让球",
  half_handicap: "半场让球",
  full_over_under: "大小球",
  half_over_under: "半场大小",
  full_corners: "角球",
  goal_distribution: "进球分布",
  live_betting_signal: "滚球信号",
  nba_winner: "胜负预测",
  nba_spread: "让分",
  nba_total: "总分大小",
};

const typeIcon: Record<string, string> = {
  match_result: "🏆",
  full_handicap: "⚖️",
  half_handicap: "⏱️",
  full_over_under: "⚽",
  half_over_under: "🥅",
  full_corners: "🚩",
  goal_distribution: "📊",
  live_betting_signal: "⚡",
  nba_winner: "🏆",
  nba_spread: "⚖️",
  nba_total: "🏀",
};

const sourceTypeLabel: Record<string, string> = {
  major_media: "媒体", self_media: "媒体", press_conference: "发布会", official: "官方", other: "媒体",
};
const sourceTypeColor: Record<string, string> = {
  major_media: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  self_media: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  press_conference: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  official: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  other: "bg-gray-500/20 text-gray-400 border-gray-500/30",
};

function ConfidenceStars({ confidence }: { confidence: number | null }) {
  if (confidence === null) return <Lock className="w-4 h-4 text-muted-foreground" />;
  const stars = confidence >= 90 ? 5 : confidence >= 75 ? 4 : confidence >= 60 ? 3 : confidence >= 45 ? 2 : 1;
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={`text-sm ${i < stars ? "text-primary" : "text-muted-foreground/30"}`}>★</span>
      ))}
      <span className="text-xs font-mono ml-1 text-primary">{confidence}%</span>
    </div>
  );
}



export default function MatchDetail() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const matchId = parseInt(params.id || "0");
  const isMember = user && user.membershipLevel !== "free";
  const utils = trpc.useUtils();
  const [showOriginal, setShowOriginal] = useState<Record<number, boolean>>({});

  const { data: match, isLoading } = trpc.matches.getById.useQuery({ id: matchId });
  const { data: predictions } = trpc.predictions.getForMatch.useQuery({ matchId });
  const { data: reports } = trpc.reports.list.useQuery({ matchId });
  const { data: liveData } = trpc.liveData.getForMatch.useQuery({ matchId });
  const { data: matchNews } = trpc.news.forMatch.useQuery({ matchId });
  const { data: liveSignals } = trpc.liveSignal.history.useQuery({ matchId });
  const { data: valueFinds } = trpc.valueFinder.forMatch.useQuery({ matchId });
  const { data: momentum } = trpc.momentum.forMatch.useQuery({ matchId });

  const liveAnalyzeMutation = trpc.liveSignal.analyze.useMutation({
    onSuccess: (data) => {
      if (data.signal) {
        toast.success("发现滚球下注时机！");
      } else {
        toast.info(data.message || "暂无信号");
      }
      utils.liveSignal.history.invalidate({ matchId });
      utils.predictions.getForMatch.invalidate({ matchId });
    },
    onError: () => toast.error("分析失败"),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-secondary/50 rounded animate-pulse" />
        <div className="h-48 bg-secondary/50 rounded-xl animate-pulse" />
        <div className="h-32 bg-secondary/50 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">比赛不存在</p>
        <Button variant="ghost" className="mt-4" onClick={() => setLocation("/matches")}>
          <ArrowLeft className="w-4 h-4 mr-2" />返回赛事列表
        </Button>
      </div>
    );
  }

  const isLive = match.status === "live";
  const prePreds = predictions?.filter(p => p.type !== "live_betting_signal") || [];
  const livePreds = predictions?.filter(p => p.type === "live_betting_signal") || [];

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <motion.div initial="hidden" animate="visible" variants={fadeIn} className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/matches")} className="shrink-0">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-xl font-bold tracking-tight">{match.homeTeam?.name || "主队"} vs {match.awayTeam?.name || "客队"}</h1>
          <div className="flex items-center gap-2 mt-0.5">
            {match.league && <Badge variant="outline" className="text-sm font-bold px-3 py-1">{match.league}</Badge>}
            <Badge variant="outline" className={`text-xs ${isLive ? "text-emerald-400 border-emerald-400/30" : ""}`}>
              {isLive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-live mr-1.5" />}
              {isLive ? `${match.currentMinute || 0}'` : match.status === "finished" ? "已结束" : new Date(match.matchDate).toLocaleString("zh-CN")}
            </Badge>
          </div>
        </div>
      </motion.div>

      {/* 比分板 */}
      <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.1 }}>
        <Card className="glass-card border-border/50 overflow-hidden">
          <div className="bg-gradient-to-r from-primary/5 via-transparent to-primary/5 p-6">
            <div className="flex items-center justify-center gap-8">
              <div className="text-center flex-1">
                <div className="w-16 h-16 rounded-2xl bg-secondary/80 flex items-center justify-center mx-auto mb-3">
                  <Shield className="w-8 h-8 text-primary" />
                </div>
                <p className="font-bold text-lg">{match.homeTeam?.name || "主队"}</p>
                <p className="text-xs text-muted-foreground">主场</p>
              </div>
              <div className="text-center">
                <p className="text-4xl font-bold number-animate">
                  <span className={isLive ? "text-emerald-400" : ""}>{match.homeScore ?? 0}</span>
                  <span className="text-muted-foreground mx-3">:</span>
                  <span className={isLive ? "text-emerald-400" : ""}>{match.awayScore ?? 0}</span>
                </p>
                {isLive && <p className="text-sm text-emerald-400 mt-1 font-mono">{match.currentMinute}'</p>}
                {match.halfHomeScore !== null && (
                  <p className="text-xs text-muted-foreground mt-1">半场 {match.halfHomeScore}-{match.halfAwayScore}</p>
                )}
              </div>
              <div className="text-center flex-1">
                <div className="w-16 h-16 rounded-2xl bg-secondary/80 flex items-center justify-center mx-auto mb-3">
                  <Shield className="w-8 h-8 text-chart-3" />
                </div>
                <p className="font-bold text-lg">{match.awayTeam?.name || "客队"}</p>
                <p className="text-xs text-muted-foreground">客场</p>
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* 会员实时信号按钮 */}
      {isLive && (
        <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.15 }}>
          <Card className={`border-0 ${isMember ? "gradient-border glass-card" : "glass-card border-border/50"}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">滚球 AI 实时分析</p>
                    <p className="text-xs text-muted-foreground">AI 实时监测比赛进程，发现最佳下注时机</p>
                  </div>
                </div>
                {isMember ? (
                  <Button
                    size="sm"
                    className="bg-emerald-500 hover:bg-emerald-600 text-white"
                    onClick={() => liveAnalyzeMutation.mutate({ matchId })}
                    disabled={liveAnalyzeMutation.isPending}
                  >
                    {liveAnalyzeMutation.isPending ? (
                      <><RefreshCw className="w-3 h-3 mr-1 animate-spin" />分析中</>
                    ) : (
                      <><Zap className="w-3 h-3 mr-1" />立即分析</>
                    )}
                  </Button>
                ) : (
                  <Badge className="bg-primary/20 text-primary border-primary/30">
                    <Crown className="w-3 h-3 mr-1" />VIP 专属
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* 标签页 */}
      <Tabs defaultValue="predictions">
        <TabsList className="bg-secondary/50 flex-wrap h-auto">
          <TabsTrigger value="predictions">AI精选推荐</TabsTrigger>
          {isLive && <TabsTrigger value="livesignal">滚球信号</TabsTrigger>}
          <TabsTrigger value="live">实时数据</TabsTrigger>
          <TabsTrigger value="news">赛事新闻</TabsTrigger>
          <TabsTrigger value="valuefinder">价值发现</TabsTrigger>
          {isLive && <TabsTrigger value="momentum">压制力</TabsTrigger>}
          <TabsTrigger value="reports">策略报告</TabsTrigger>
        </TabsList>

        {/* 预测Tab */}
        <TabsContent value="predictions" className="mt-4 space-y-4">
          {prePreds.length === 0 ? (
            <Card className="glass-card border-border/50">
              <CardContent className="p-8 text-center">
                <Target className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-muted-foreground">暂无预测数据</p>
                <p className="text-xs text-muted-foreground/60 mt-1">AI 推荐生成后将自动产出预测</p>
              </CardContent>
            </Card>
          ) : (
            prePreds.map((pred: any, i: number) => (
              <motion.div key={pred.id} initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: i * 0.05 }}>
                <Card className="glass-card border-border/50 hover:border-primary/20 transition-all">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{typeIcon[pred.type] || "📋"}</span>
                        <Badge variant="outline" className="text-xs">{typeLabels[pred.type] || pred.type}</Badge>
                      </div>
                      <ConfidenceStars confidence={pred.confidence} />
                    </div>

                    {/* 推荐 - 所有人可见但非会员锁定详情 */}
                    {pred.recommendedAction ? (
                      <div className="flex items-center gap-2 mb-3">
                        <TrendingUp className="w-4 h-4 text-primary" />
                        <span className="font-semibold text-primary">{pred.recommendedAction}</span>
                      </div>
                    ) : (
                      !isMember && (
                        <div className="flex items-center gap-2 mb-3">
                          <Lock className="w-4 h-4 text-muted-foreground" />
                          <span className="text-muted-foreground text-sm">推荐方向已隐藏</span>
                        </div>
                      )
                    )}

                    {pred.topPickReason && (
                      <div className="flex items-center gap-2 mb-2 p-2 rounded-lg bg-primary/5 border border-primary/15">
                        <Zap className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="text-xs font-medium text-primary">{pred.topPickReason}</span>
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground leading-relaxed">{pred.analysis}</p>

                    {/* 会员专属：投注额度和窗口 */}
                    {isMember && pred.confidence !== null && (
                      <div className="mt-4 p-3 rounded-lg bg-secondary/50 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">信心指数</span>
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div
                                className={`h-full rounded-full ${pred.confidence >= 75 ? "bg-primary" : pred.confidence >= 60 ? "bg-chart-2" : "bg-chart-3"}`}
                                style={{ width: `${pred.confidence}%` }}
                              />
                            </div>
                            <span className="font-mono text-primary">{pred.confidence}%</span>
                          </div>
                        </div>

                        {pred.betWindow && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" />建议下注窗口</span>
                            <span className="text-chart-2 font-mono">{pred.betWindow.start}' - {pred.betWindow.end}'</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 非会员锁定 */}
                    {!isMember && pred.confidence === null && (
                      <div className="mt-4 p-3 rounded-lg bg-primary/5 border border-primary/20 flex items-center gap-3">
                        <Crown className="w-5 h-5 text-primary shrink-0" />
                        <div>
                          <p className="text-xs font-medium text-primary">VIP 会员专属内容</p>
                          <p className="text-[10px] text-muted-foreground">升级即可解锁信心指数、深度分析、下注窗口等专业内容</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </TabsContent>

        {/* 实时信号Tab */}
        {isLive && (
          <TabsContent value="livesignal" className="mt-4 space-y-4">
            {!isMember ? (
              <Card className="glass-card border-border/50">
                <CardContent className="p-8 text-center">
                  <Crown className="w-10 h-10 mx-auto mb-3 text-primary/30" />
                  <p className="text-primary font-medium">VIP 会员专属功能</p>
                  <p className="text-xs text-muted-foreground mt-1">升级 VIP 解锁滚球 AI 实时推荐信号</p>
                </CardContent>
              </Card>
            ) : (livePreds.length === 0 && (!liveSignals || liveSignals.length === 0)) ? (
              <Card className="glass-card border-border/50">
                <CardContent className="p-8 text-center">
                  <Zap className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                  <p className="text-muted-foreground">暂无滚球信号</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">点击上方「立即分析」让 AI 实时分析比赛进程</p>
                </CardContent>
              </Card>
            ) : (
              [...(liveSignals || []), ...livePreds].map((sig: any, i: number) => (
                <motion.div key={sig.id || i} initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: i * 0.05 }}>
                  <Card className="glass-card border-emerald-500/20 hover:border-emerald-500/40 transition-all">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Zap className="w-4 h-4 text-emerald-400" />
                          <Badge className="bg-emerald-400/20 text-emerald-400 border-emerald-400/30 text-xs">滚球信号</Badge>
                          {sig.triggerMinute && <span className="text-xs text-muted-foreground font-mono">{sig.triggerMinute}'</span>}
                        </div>
                        <ConfidenceStars confidence={sig.confidence} />
                      </div>
                      {sig.recommendedAction && (
                        <div className="flex items-center gap-2 mb-3">
                          <TrendingUp className="w-4 h-4 text-emerald-400" />
                          <span className="font-semibold text-emerald-400">{sig.recommendedAction}</span>
                        </div>
                      )}
                      <p className="text-sm text-muted-foreground leading-relaxed">{sig.analysis}</p>
                      {sig.confidence && (
                        <div className="mt-4 p-3 rounded-lg bg-secondary/50 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">信心指数</span>
                            <span className="font-mono text-primary">{sig.confidence}%</span>
                          </div>
                          {sig.betWindow && (
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" />最佳窗口</span>
                              <span className="text-chart-2 font-mono">{sig.betWindow.start}' - {sig.betWindow.end}'</span>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </TabsContent>
        )}

        {/* 实时数据Tab */}
        <TabsContent value="live" className="mt-4">
          <Card className="glass-card border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2"><Radio className="w-4 h-4 text-primary" />实时数据流</CardTitle>
            </CardHeader>
            <CardContent>
              {(!liveData || liveData.length === 0) ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Radio className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">暂无实时数据</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {liveData.slice(-10).reverse().map((d: any, i: number) => (
                    <div key={i} className="flex items-center gap-4 p-3 rounded-lg bg-secondary/50 text-sm">
                      <span className="font-mono text-primary w-10">{d.minute}'</span>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 flex-1 text-xs">
                        <div><span className="text-muted-foreground">控球</span> <span className="font-mono ml-1">{d.homePossession}%-{d.awayPossession}%</span></div>
                        <div><span className="text-muted-foreground">射正</span> <span className="font-mono ml-1">{d.homeShotsOnTarget}-{d.awayShotsOnTarget}</span></div>
                        <div><span className="text-muted-foreground">角球</span> <span className="font-mono ml-1">{d.homeCorners}-{d.awayCorners}</span></div>
                        <div><span className="text-muted-foreground">危险进攻</span> <span className="font-mono ml-1">{d.homeDangerousAttacks}-{d.awayDangerousAttacks}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 新闻Tab */}
        <TabsContent value="news" className="mt-4 space-y-4">
          {(!matchNews || matchNews.length === 0) ? (
            <Card className="glass-card border-border/50">
              <CardContent className="p-8 text-center">
                <Newspaper className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-muted-foreground">暂无相关新闻</p>
                <p className="text-xs text-muted-foreground/60 mt-1">AI 推荐生成后将自动抓取相关新闻</p>
              </CardContent>
            </Card>
          ) : (
            matchNews.map((news: any, idx: number) => (
              <motion.div key={news.id || idx} initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: idx * 0.05 }}>
                <Card className="glass-card border-border/50 hover:border-primary/20 transition-all">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <Badge variant="outline" className="text-xs h-5 bg-blue-500/20 text-blue-400 border-blue-500/30">
                            {news.source || '未知来源'}
                          </Badge>
                          {news.isTranslated === 1 && (
                            <Badge variant="outline" className="text-xs h-5 bg-cyan-500/20 text-cyan-400 border-cyan-500/30">
                              <Globe className="w-3 h-3 mr-1" />英译中
                            </Badge>
                          )}
                        </div>
                        <h4 className="text-base font-semibold leading-snug">{news.title}</h4>
                        {news.isTranslated === 1 && news.titleOriginal && showOriginal[news.id] && (
                          <p className="text-sm text-muted-foreground mt-1 italic">{news.titleOriginal}</p>
                        )}
                        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{news.summary}</p>
                        {news.isTranslated === 1 && showOriginal[news.id] && news.summaryOriginal && (
                          <p className="text-sm text-muted-foreground/60 mt-1 italic leading-relaxed">{news.summaryOriginal}</p>
                        )}
                        {news.isTranslated === 1 && (
                          <button
                            className="text-xs text-primary mt-2 hover:underline"
                            onClick={() => setShowOriginal(prev => ({ ...prev, [news.id]: !prev[news.id] }))}
                          >
                            {showOriginal[news.id] ? "隐藏原文" : "查看原文"}
                          </button>
                        )}
                      </div>
                      {news.sourceUrl && (
                        <a href={news.sourceUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-muted-foreground hover:text-primary transition-colors">
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </TabsContent>

        {/* 价值发现器Tab */}
        <TabsContent value="valuefinder" className="mt-4 space-y-4">
          {valueFinds?.locked ? (
            <Card className="glass-card border-primary/20">
              <CardContent className="p-8 text-center">
                <Gem className="w-12 h-12 mx-auto mb-3 text-primary/30" />
                <p className="text-primary font-semibold text-lg">AI 发现 {valueFinds.count} 个价值偏差</p>
                <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto leading-relaxed">
                  价值发现器通过对比市场赔率与 AI 计算的真实概率，找到被低估的事件。
                  升级 VIP 解锁具体内容。
                </p>
                <div className="mt-4 p-3 rounded-lg bg-primary/5 border border-primary/15 inline-flex items-center gap-2">
                  <Crown className="w-4 h-4 text-primary" />
                  <span className="text-xs text-primary font-medium">VIP 会员专属功能</span>
                </div>
              </CardContent>
            </Card>
          ) : !valueFinds || valueFinds.items.length === 0 ? (
            <Card className="glass-card border-border/50">
              <CardContent className="p-8 text-center">
                <Eye className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-muted-foreground">本场比赛暂无价值发现</p>
                <p className="text-xs text-muted-foreground/60 mt-1">AI 生成预测后将自动对比市场概率</p>
              </CardContent>
            </Card>
          ) : (
            valueFinds.items.map((vf: any, i: number) => (
              <motion.div key={vf.id} initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: i * 0.05 }}>
                <Card className={`glass-card ${vf.isHighValue ? "border-electric/30" : "border-border/50"}`}>
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {vf.isHighValue ? (
                          <Badge className="bg-electric/20 text-electric border-electric/30 text-xs">
                            <Zap className="w-3 h-3 mr-1" />高价值
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">价值偏差</Badge>
                        )}
                        <Badge variant="outline" className="text-xs">{vf.betType}</Badge>
                      </div>
                      <Badge variant="outline" className={`text-xs ${vf.outcome === "won" ? "text-emerald-400 border-emerald-400/30" : vf.outcome === "lost" ? "text-crimson border-crimson/30" : "text-muted-foreground"}`}>
                        {vf.outcome === "won" ? "✓ 命中" : vf.outcome === "lost" ? "✗ 未中" : "• 待定"}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-4 p-3 rounded-lg bg-secondary/50">
                      <div className="text-center">
                        <div className="text-[10px] text-muted-foreground mb-1">市场概率</div>
                        <div className="number-display text-lg font-bold">{vf.marketImpliedProb?.toFixed(1) ?? "--"}%</div>
                      </div>
                      <div className="text-center">
                        <div className="text-[10px] text-muted-foreground mb-1">AI 概率</div>
                        <div className="number-display text-lg font-bold text-primary">{vf.aiProbability?.toFixed(1)}%</div>
                      </div>
                      <div className="text-center">
                        <div className="text-[10px] text-muted-foreground mb-1">价值偏差</div>
                        <div className={`number-display text-lg font-bold ${vf.edge > 10 ? "text-electric" : vf.edge > 5 ? "text-emerald-400" : "text-chart-2"}`}>
                          +{vf.edge?.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </TabsContent>

        {/* 压制力指数Tab */}
        {isLive && (
          <TabsContent value="momentum" className="mt-4 space-y-4">
            {momentum?.locked ? (
              <Card className="glass-card border-primary/20">
                <CardContent className="p-8 text-center">
                  <Activity className="w-12 h-12 mx-auto mb-3 text-primary/30" />
                  <p className="text-primary font-semibold">压制力指数 - VIP 专属</p>
                  <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
                    实时展示哪支球队在过去 5 分钟内完全掌控了比赛。当折线突破特定阈值，就是 VIP 用户独享的行动信号。
                  </p>
                  <div className="mt-3 inline-flex items-center gap-2 text-xs text-primary">
                    <Crown className="w-3.5 h-3.5" />升级 VIP 解锁完整时间线
                  </div>
                </CardContent>
              </Card>
            ) : !momentum || momentum.data.length === 0 ? (
              <Card className="glass-card border-border/50">
                <CardContent className="p-8 text-center">
                  <Activity className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                  <p className="text-muted-foreground">暂无压制力数据</p>
                </CardContent>
              </Card>
            ) : (
              <Card className="glass-card border-border/50">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-primary" />
                      <span className="text-sm font-semibold">场上压制力指数</span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px]">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary" />主队</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-crimson" />客队</span>
                    </div>
                  </div>
                  {/* SVG压制力图表 */}
                  <div className="w-full overflow-hidden">
                    {(() => {
                      const data = momentum.data;
                      const w = 600, h = 160, pad = 10;
                      const maxMin = Math.max(...data.map((d: any) => d.minute), 1);
                      const homePath = data.map((d: any, i: number) => {
                        const x = pad + (d.minute / maxMin) * (w - 2 * pad);
                        const y = pad + (1 - d.homeMomentum / 100) * (h - 2 * pad);
                        return `${i === 0 ? "M" : "L"}${x},${y}`;
                      }).join(" ");
                      const awayPath = data.map((d: any, i: number) => {
                        const x = pad + (d.minute / maxMin) * (w - 2 * pad);
                        const y = pad + (1 - d.awayMomentum / 100) * (h - 2 * pad);
                        return `${i === 0 ? "M" : "L"}${x},${y}`;
                      }).join(" ");
                      const midY = pad + (h - 2 * pad) / 2;
                      return (
                        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" preserveAspectRatio="xMidYMid meet">
                          <line x1={pad} y1={midY} x2={w - pad} y2={midY} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="4 4" />
                          <text x={pad + 2} y={midY - 4} fill="currentColor" fillOpacity="0.25" fontSize="9">50</text>
                          <path d={homePath} fill="none" stroke="oklch(0.65 0.15 250)" strokeWidth="2" strokeLinecap="round" />
                          <path d={awayPath} fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                          {/* 信号标记 */}
                          {data.filter((d: any) => d.signalTriggered).map((d: any, i: number) => {
                            const x = pad + (d.minute / maxMin) * (w - 2 * pad);
                            return (
                              <g key={i}>
                                <circle cx={x} cy={pad} r="4" fill="#f59e0b" />
                                <text x={x} y={pad + 14} fill="#f59e0b" fontSize="8" textAnchor="middle">⚠</text>
                              </g>
                            );
                          })}
                        </svg>
                      );
                    })()}
                  </div>
                  {/* 信号消息 */}
                  {momentum.data.filter((d: any) => d.signalTriggered).length > 0 && (
                    <div className="mt-3 space-y-2">
                      {momentum.data.filter((d: any) => d.signalTriggered).map((d: any, i: number) => (
                        <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs">
                          <Zap className="w-3 h-3 text-amber-400 shrink-0" />
                          <span className="font-mono text-amber-400">{d.minute}'</span>
                          <span className="text-muted-foreground">{d.signalMessage || `压制力突破: ${d.dominantTeam === "home" ? "主队" : "客队"}掌控`}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        )}

        {/* 报告Tab */}
        <TabsContent value="reports" className="mt-4 space-y-4">
          {(!reports || reports.length === 0) ? (
            <Card className="glass-card border-border/50">
              <CardContent className="p-8 text-center">
                <BarChart3 className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-muted-foreground">暂无策略报告</p>
              </CardContent>
            </Card>
          ) : (
            reports.map((report: any) => (
              <Card key={report.id} className="glass-card border-border/50">
                <CardContent className="p-5">
                  <h3 className="font-semibold text-base">{report.title}</h3>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed whitespace-pre-wrap">{report.content}</p>
                  <p className="text-xs text-muted-foreground/60 mt-3">
                    {report.createdAt ? new Date(report.createdAt).toLocaleString("zh-CN") : ""}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
