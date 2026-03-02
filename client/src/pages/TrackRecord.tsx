import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Trophy, TrendingUp, TrendingDown, Target, BarChart3,
  CheckCircle2, XCircle, Clock, Eye, Crown, Zap, Shield,
  ChevronRight, AlertTriangle
} from "lucide-react";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";

const fadeUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

const typeLabels: Record<string, string> = {
  match_result: "胜负平", full_handicap: "全场让球", half_handicap: "半场让球",
  full_over_under: "全场大小球", half_over_under: "半场大小球",
  full_corners: "角球大小", goal_distribution: "进球分布",
};

export default function TrackRecord() {
  const { user } = useAuth();
  const isMember = user && user.membershipLevel !== "free";
  const [days, setDays] = useState(30);

  const { data: record, isLoading } = trpc.trackRecord.summary.useQuery({ days });
  const { data: topPickRecord } = trpc.trackRecord.topPickRecord.useQuery();
  const { data: vfStats } = trpc.valueFinder.stats.useQuery();

  const summary = record?.summary;
  const dailyStats = record?.dailyStats || [];
  const predictions = record?.predictions || [];

  // 计算累计ROI曲线数据
  const roiCurve = useMemo(() => {
    const settled = predictions
      .filter((p: any) => p.isCorrect !== null)
      .sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    let cumProfit = 0;
    return settled.map((p: any, i: number) => {
      cumProfit += p.isCorrect === 1 ? 0.85 : -1; // 假设平均赔率1.85
      return {
        index: i + 1,
        profit: Math.round(cumProfit * 100) / 100,
        date: new Date(p.createdAt).toLocaleDateString("zh-CN", { month: "short", day: "numeric" }),
      };
    });
  }, [predictions]);

  // 计算最大回撤
  const maxDrawdown = useMemo(() => {
    if (roiCurve.length === 0) return 0;
    let peak = -Infinity;
    let maxDd = 0;
    for (const pt of roiCurve) {
      if (pt.profit > peak) peak = pt.profit;
      const dd = peak - pt.profit;
      if (dd > maxDd) maxDd = dd;
    }
    return Math.round(maxDd * 100) / 100;
  }, [roiCurve]);

  // 连胜/连败
  const streaks = useMemo(() => {
    const settled = predictions.filter((p: any) => p.isCorrect !== null);
    let maxWin = 0, maxLose = 0, curWin = 0, curLose = 0;
    for (const p of settled) {
      if (p.isCorrect === 1) { curWin++; curLose = 0; maxWin = Math.max(maxWin, curWin); }
      else { curLose++; curWin = 0; maxLose = Math.max(maxLose, curLose); }
    }
    return { maxWin, maxLose, currentWin: curWin, currentLose: curLose };
  }, [predictions]);

  // 简易SVG折线图
  const chartWidth = 600;
  const chartHeight = 160;
  const roiPath = useMemo(() => {
    if (roiCurve.length < 2) return "";
    const minY = Math.min(0, ...roiCurve.map(p => p.profit));
    const maxY = Math.max(0, ...roiCurve.map(p => p.profit));
    const range = maxY - minY || 1;
    const pad = 10;
    return roiCurve.map((pt, i) => {
      const x = pad + (i / (roiCurve.length - 1)) * (chartWidth - 2 * pad);
      const y = pad + (1 - (pt.profit - minY) / range) * (chartHeight - 2 * pad);
      return `${i === 0 ? "M" : "L"}${x},${y}`;
    }).join(" ");
  }, [roiCurve]);

  const zeroLineY = useMemo(() => {
    if (roiCurve.length < 2) return chartHeight / 2;
    const minY = Math.min(0, ...roiCurve.map(p => p.profit));
    const maxY = Math.max(0, ...roiCurve.map(p => p.profit));
    const range = maxY - minY || 1;
    return 10 + (1 - (0 - minY) / range) * (chartHeight - 20);
  }, [roiCurve]);

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <div className="bg-orbs" />
      <div className="relative z-10 space-y-6">

        {/* 头部 */}
        <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ duration: 0.5 }}>
          <div className="flex items-center gap-3 mb-1">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center border border-primary/15">
              <Eye className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                <span className="text-gold-gradient">AI 战绩账本</span>
              </h1>
              <p className="text-xs text-muted-foreground">100% 公开透明 · 不可篡改 · 真实记录每一笔预测</p>
            </div>
          </div>
        </motion.div>

        {/* 透明承诺 */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.05 }}>
          <div className="rounded-xl border border-primary/15 bg-primary/5 p-4 flex items-start gap-3">
            <Shield className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-primary">透明承诺</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                本页面展示 AI 所有历史预测的真实结果，包括正确和错误的预测。我们不会隐藏任何失败记录。
                长期稳定的正期望值比短期高胜率更有意义。
              </p>
            </div>
          </div>
        </motion.div>

        {/* 时间筛选 */}
        <div className="flex gap-2">
          {[7, 14, 30, 90].map(d => (
            <Button
              key={d}
              size="sm"
              variant={days === d ? "default" : "outline"}
              onClick={() => setDays(d)}
              className={`text-xs h-7 ${days === d ? "bg-primary text-primary-foreground" : "bg-transparent"}`}
            >
              {d}天
            </Button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <div key={i} className="shimmer rounded-xl h-28" />)}
          </div>
        ) : (
          <>
            {/* 概览卡片 */}
            <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.1 }}
              className="grid grid-cols-2 lg:grid-cols-4 gap-3"
            >
              <Card className="glass-card border-border/30">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="h-4 w-4 text-primary" />
                    <span className="text-xs text-muted-foreground">总预测</span>
                  </div>
                  <div className="number-display text-2xl font-bold">{summary?.total ?? 0}</div>
                  <div className="flex items-center gap-3 mt-1 text-[11px]">
                    <span className="text-emerald-400">✓ {summary?.correct ?? 0}</span>
                    <span className="text-crimson">✗ {summary?.wrong ?? 0}</span>
                    <span className="text-muted-foreground">⏳ {summary?.pending ?? 0}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-card border-border/30">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                    <span className="text-xs text-muted-foreground">命中率</span>
                  </div>
                  <div className={`number-display text-2xl font-bold ${(summary?.winRate ?? 0) >= 55 ? "text-emerald-400" : (summary?.winRate ?? 0) >= 45 ? "text-chart-2" : "text-crimson"}`}>
                    {summary?.winRate ?? 0}%
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-muted/30 mt-2 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${summary?.winRate ?? 0}%` }} />
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-card border-border/30">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <BarChart3 className="h-4 w-4 text-electric" />
                    <span className="text-xs text-muted-foreground">ROI</span>
                  </div>
                  <div className={`number-display text-2xl font-bold ${(summary?.roi ?? 0) >= 0 ? "text-emerald-400" : "text-crimson"}`}>
                    {(summary?.roi ?? 0) >= 0 ? "+" : ""}{summary?.roi ?? 0}%
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">投资回报率（基于预测结果）</p>
                </CardContent>
              </Card>

              <Card className="glass-card border-border/30">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-chart-2" />
                    <span className="text-xs text-muted-foreground">最大回撤</span>
                  </div>
                  <div className="number-display text-2xl font-bold text-chart-2">
                    {maxDrawdown} 单位
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">峰值到谷底的最大亏损</p>
                </CardContent>
              </Card>
            </motion.div>

            {/* 精选 vs 全部记录 */}
            <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.15 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-4"
            >
              <Card className="glass-card border-primary/15">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Zap className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold text-primary">精选推荐战绩</span>
                    <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">核心指标</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <div className="text-[11px] text-muted-foreground mb-1">总场次</div>
                      <div className="number-display text-xl font-bold">{topPickRecord?.total ?? 0}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground mb-1">命中率</div>
                      <div className={`number-display text-xl font-bold ${(topPickRecord?.winRate ?? 0) >= 55 ? "text-emerald-400" : "text-chart-2"}`}>
                        {topPickRecord?.winRate ?? 0}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground mb-1">ROI</div>
                      <div className={`number-display text-xl font-bold ${(topPickRecord?.roi ?? 0) >= 0 ? "text-emerald-400" : "text-crimson"}`}>
                        {(topPickRecord?.roi ?? 0) >= 0 ? "+" : ""}{topPickRecord?.roi ?? 0}%
                      </div>
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-3">仅统计 AI 精选推荐（置信度最高的1-2个盘口）</p>
                </CardContent>
              </Card>

              <Card className="glass-card border-border/30">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Trophy className="h-4 w-4 text-chart-2" />
                    <span className="text-sm font-semibold">连胜/连败记录</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[11px] text-muted-foreground mb-1">最长连胜</div>
                      <div className="number-display text-xl font-bold text-emerald-400">{streaks.maxWin} 连胜</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground mb-1">最长连败</div>
                      <div className="number-display text-xl font-bold text-crimson">{streaks.maxLose} 连败</div>
                    </div>
                  </div>
                  <div className="mt-3 text-[11px] text-muted-foreground">
                    当前状态：{streaks.currentWin > 0
                      ? <span className="text-emerald-400 font-medium">{streaks.currentWin} 连胜中</span>
                      : streaks.currentLose > 0
                        ? <span className="text-crimson font-medium">{streaks.currentLose} 连败中</span>
                        : <span>--</span>
                    }
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* ROI曲线图 */}
            <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.2 }}>
              <Card className="glass-card border-border/30">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-primary" />
                      <span className="text-sm font-semibold">累计盈亏曲线</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">单位：累计收益</span>
                  </div>
                  {roiCurve.length < 2 ? (
                    <div className="h-40 flex items-center justify-center text-sm text-muted-foreground">
                      暂无足够数据绘制曲线
                    </div>
                  ) : (
                    <div className="w-full overflow-hidden">
                      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto" preserveAspectRatio="xMidYMid meet">
                        {/* 零线 */}
                        <line x1="10" y1={zeroLineY} x2={chartWidth - 10} y2={zeroLineY}
                          stroke="currentColor" strokeOpacity="0.15" strokeDasharray="4 4" />
                        <text x="14" y={zeroLineY - 4} fill="currentColor" fillOpacity="0.3" fontSize="10">0</text>
                        {/* ROI曲线 */}
                        <path d={roiPath} fill="none"
                          stroke={roiCurve[roiCurve.length - 1]?.profit >= 0 ? "#34d399" : "#ef4444"}
                          strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        {/* 终点 */}
                        {roiCurve.length > 0 && (() => {
                          const last = roiCurve[roiCurve.length - 1];
                          const minY = Math.min(0, ...roiCurve.map(p => p.profit));
                          const maxY = Math.max(0, ...roiCurve.map(p => p.profit));
                          const range = maxY - minY || 1;
                          const cx = 10 + ((roiCurve.length - 1) / (roiCurve.length - 1)) * (chartWidth - 20);
                          const cy = 10 + (1 - (last.profit - minY) / range) * (chartHeight - 20);
                          return (
                            <>
                              <circle cx={cx} cy={cy} r="4" fill={last.profit >= 0 ? "#34d399" : "#ef4444"} />
                              <text x={cx - 30} y={cy - 8} fill={last.profit >= 0 ? "#34d399" : "#ef4444"} fontSize="11" fontWeight="bold">
                                {last.profit >= 0 ? "+" : ""}{last.profit}
                              </text>
                            </>
                          );
                        })()}
                      </svg>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* 价值发现器统计（公开） */}
            {vfStats && vfStats.total > 0 && (
              <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.25 }}>
                <Card className="glass-card border-electric/15">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Zap className="h-4 w-4 text-electric" />
                      <span className="text-sm font-semibold text-electric">价值发现器战绩</span>
                      <Badge variant="outline" className="text-[10px] bg-electric/10 text-electric border-electric/20">VIP 专属工具</Badge>
                    </div>
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <div className="text-[11px] text-muted-foreground mb-1">总发现</div>
                        <div className="number-display text-lg font-bold">{vfStats.total}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-muted-foreground mb-1">命中</div>
                        <div className="number-display text-lg font-bold text-emerald-400">{vfStats.won}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-muted-foreground mb-1">未命中</div>
                        <div className="number-display text-lg font-bold text-crimson">{vfStats.lost}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-muted-foreground mb-1">高价值命中率</div>
                        <div className="number-display text-lg font-bold text-electric">{vfStats.highValueWinRate}%</div>
                      </div>
                    </div>
                    {!isMember && (
                      <div className="mt-3 p-2.5 rounded-lg bg-electric/5 border border-electric/15 flex items-center gap-2">
                        <Crown className="h-4 w-4 text-electric shrink-0" />
                        <span className="text-xs text-electric">升级 VIP 解锁价值发现器，获取市场概率偏差的实时推送</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* 预测历史列表 */}
            <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.3 }}>
              <div className="flex items-center gap-2 mb-3">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold">历史预测明细</span>
                <span className="text-[10px] text-muted-foreground">（最近 {days} 天）</span>
              </div>
              <div className="space-y-2">
                {predictions.length === 0 ? (
                  <Card className="glass-card border-border/30">
                    <CardContent className="p-8 text-center">
                      <Target className="h-10 w-10 mx-auto mb-3 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">暂无预测记录</p>
                    </CardContent>
                  </Card>
                ) : (
                  predictions.slice(0, 50).map((pred: any, i: number) => (
                    <motion.div key={pred.id} variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.02 * i }}>
                      <Card className={`glass-card border-border/30 ${pred.isCorrect === 1 ? "border-l-2 border-l-emerald-400/50" : pred.isCorrect === 0 ? "border-l-2 border-l-crimson/50" : ""}`}>
                        <CardContent className="p-3.5 flex items-center gap-3">
                          <div className="shrink-0">
                            {pred.isCorrect === 1 ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                            ) : pred.isCorrect === 0 ? (
                              <XCircle className="h-5 w-5 text-crimson" />
                            ) : (
                              <Clock className="h-5 w-5 text-muted-foreground/40" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="outline" className="text-[10px] h-5">{typeLabels[pred.type] || pred.type}</Badge>
                              {pred.isTopPick === 1 && (
                                <Badge variant="outline" className="text-[10px] h-5 bg-primary/10 text-primary border-primary/20">
                                  <Zap className="h-2.5 w-2.5 mr-0.5" />精选
                                </Badge>
                              )}
                              {pred.confidence !== null && (
                                <span className={`text-[10px] font-mono ${pred.confidence >= 75 ? "text-emerald-400" : pred.confidence >= 60 ? "text-chart-2" : "text-muted-foreground"}`}>
                                  {pred.confidence}%
                                </span>
                              )}
                            </div>
                            {pred.recommendedAction && (
                              <p className="text-xs font-medium mt-1">{pred.recommendedAction}</p>
                            )}
                          </div>
                          <div className="text-[10px] text-muted-foreground shrink-0">
                            {new Date(pred.createdAt).toLocaleDateString("zh-CN", { month: "short", day: "numeric" })}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
}
