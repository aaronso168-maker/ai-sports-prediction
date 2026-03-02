import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Trophy, Calendar, Radio, ArrowRight, MapPin, Zap,
  Target, TrendingUp, Clock, Activity, Dribbble,
  Shield, Crown, RefreshCw, CheckCircle2, XCircle, Minus
} from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useState, useMemo } from "react";
import { toast } from "sonner";

const fadeIn = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };
const stagger = { visible: { transition: { staggerChildren: 0.06 } } };

const statusMap: Record<string, { label: string; color: string; bg: string; dot?: boolean }> = {
  live: { label: "进行中", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/30", dot: true },
  upcoming: { label: "即将开赛", color: "text-primary", bg: "bg-primary/10 border-primary/30" },
  finished: { label: "已结束", color: "text-muted-foreground", bg: "bg-secondary/50 border-border/50" },
};

/* 预测类型中文标签 */
const typeLabels: Record<string, string> = {
  match_result: "胜负", full_handicap: "让球", half_handicap: "半场让球",
  full_over_under: "大小球", half_over_under: "半场大小球",
  full_corners: "角球", goal_distribution: "进球分布",
  nba_winner: "胜负", nba_spread: "让分", nba_total: "总分大小",
  live_betting_signal: "滚球信号",
};

/* 运动类型图标 */
function SportIcon({ type, className }: { type?: string | null; className?: string }) {
  if (type === "basketball") return <Dribbble className={className} />;
  return <Trophy className={className} />;
}

/* 预测结果标签 */
function PredictionResultBadge({ isCorrect }: { isCorrect: number | null }) {
  if (isCorrect === 1) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
        <CheckCircle2 className="w-3 h-3" />命中
      </span>
    );
  }
  if (isCorrect === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/25">
        <XCircle className="w-3 h-3" />未命中
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
      <Minus className="w-3 h-3" />待结算
    </span>
  );
}

/* 置信度指示器 */
function ConfidenceMeter({ confidence }: { confidence: number }) {
  // confidence值存储为0-100的整数
  const pct = Math.round(confidence > 1 ? confidence : confidence * 100);
  const color = pct >= 75 ? "text-emerald-400 bg-emerald-500" : pct >= 60 ? "text-amber-400 bg-amber-500" : "text-red-400 bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-secondary/50 overflow-hidden">
        <div className={`h-full rounded-full ${color}/40 transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-[11px] font-bold number-display ${color.split(" ")[0]}`}>{pct}%</span>
    </div>
  );
}

/* 预测推荐条目 */
function PredictionItem({ pred }: { pred: any }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[10px] font-medium text-primary/70 shrink-0">
          {typeLabels[pred.type] || pred.type}
        </span>
        <span className="text-xs font-bold truncate">{pred.recommendedAction || "--"}</span>
      </div>
      <PredictionResultBadge isCorrect={pred.isCorrect} />
    </div>
  );
}

/* 统计卡片 */
function StatCard({ icon: Icon, label, value, accent }: {
  icon: React.ElementType; label: string; value: number | string; accent: string;
}) {
  return (
    <div className={`rounded-xl border p-4 ${accent} backdrop-blur-sm`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-2xl font-bold number-display">{value}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
        </div>
        <Icon className="w-5 h-5 opacity-60" />
      </div>
    </div>
  );
}

/* 进行中赛事卡片 - 含滚球推荐 */
function LiveMatchCard({ match, index, onClick, isMember }: {
  match: any; index: number; onClick: () => void; isMember: boolean;
}) {
  const sportType = match.sportType || "football";
  const preds = match.predictions || [];
  const liveAnalyze = trpc.liveSignal.analyze.useMutation({
    onSuccess: (data) => {
      if (data.signal) toast.success("发现滚球下注时机！");
      else toast.info(data.message || "暂无信号");
    },
    onError: () => toast.error("分析失败"),
  });

  return (
    <motion.div variants={fadeIn} transition={{ delay: index * 0.04 }}>
      <Card
        className="group cursor-pointer transition-all duration-300 hover:scale-[1.01] border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.08)]"
        onClick={onClick}
      >
        <CardContent className="p-0">
          <div className="flex items-center justify-between px-5 py-3 border-b border-emerald-500/20 bg-emerald-500/5">
            <div className="flex items-center gap-2">
              <SportIcon type={sportType} className="w-3.5 h-3.5 text-primary/70" />
              {match.league && <span className="text-sm font-medium text-foreground/80">{match.league}</span>}
              <Badge variant="outline" className="text-[10px] px-2 py-0 h-5 bg-emerald-500/10 border-emerald-500/30 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-live mr-1" />
                进行中
              </Badge>
            </div>
            {match.currentMinute && (
              <span className="flex items-center gap-1 text-sm text-emerald-400 font-mono">
                <Activity className="w-3 h-3 animate-pulse" />{match.currentMinute}'
              </span>
            )}
          </div>
          <div className="px-5 py-5">
            <div className="flex items-center justify-between">
              <div className="flex-1 text-center">
                <div className="w-12 h-12 rounded-xl bg-secondary/80 flex items-center justify-center mx-auto mb-2">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <p className="font-bold text-lg">{match.homeTeam?.name || "主队"}</p>
                <p className="text-[11px] text-muted-foreground/70 mt-0.5">主场</p>
              </div>
              <div className="px-6 text-center min-w-[120px]">
                <div className="flex items-center justify-center gap-3">
                  <span className="text-4xl font-black number-display text-emerald-400">{match.homeScore ?? 0}</span>
                  <span className="text-xl text-muted-foreground/50 font-light">:</span>
                  <span className="text-4xl font-black number-display text-emerald-400">{match.awayScore ?? 0}</span>
                </div>
              </div>
              <div className="flex-1 text-center">
                <div className="w-12 h-12 rounded-xl bg-secondary/80 flex items-center justify-center mx-auto mb-2">
                  <Shield className="w-6 h-6 text-chart-3" />
                </div>
                <p className="font-bold text-lg">{match.awayTeam?.name || "客队"}</p>
                <p className="text-[11px] text-muted-foreground/70 mt-0.5">客场</p>
              </div>
            </div>
          </div>
          {/* AI置信度 */}
          {match.maxConfidence > 0 && (
            <div className="px-5 pb-2">
              <div className="flex items-center gap-1.5 mb-1">
                <Target className="w-3 h-3 text-primary/60" />
                <span className="text-[10px] text-muted-foreground">AI 置信度</span>
              </div>
              <ConfidenceMeter confidence={match.maxConfidence} />
            </div>
          )}
          {preds.length > 0 && (
            <div className="px-5 pb-3 border-t border-emerald-500/10 pt-3">
              <div className="flex items-center gap-1.5 mb-2">
                <Zap className="w-3 h-3 text-primary" />
                <span className="text-[11px] font-semibold text-primary/80">AI 精选推荐</span>
              </div>
              {preds.map((pred: any) => <PredictionItem key={pred.id} pred={pred} />)}
            </div>
          )}
          <div className="border-t border-emerald-500/20 px-5 py-3">
            {isMember ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-emerald-400" />
                  <span className="text-sm font-medium">滚球AI信号</span>
                </div>
                <Button
                  size="sm" variant="outline"
                  className="text-xs border-emerald-400/30 text-emerald-400 hover:bg-emerald-400/10"
                  onClick={(e) => { e.stopPropagation(); liveAnalyze.mutate({ matchId: match.id }); }}
                  disabled={liveAnalyze.isPending}
                >
                  {liveAnalyze.isPending ? <><RefreshCw className="w-3 h-3 mr-1 animate-spin" />分析中</> : <><Zap className="w-3 h-3 mr-1" />实时分析</>}
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-primary" />
                  <span className="text-sm text-muted-foreground">滚球AI信号</span>
                </div>
                <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">会员专属</Badge>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* 普通赛事卡片（即将开赛/已结束）- 带置信度排名 */
function MatchCard({ match, index, onClick, rank }: {
  match: any; index: number; onClick: () => void; rank?: number;
}) {
  const st = statusMap[match.status] || statusMap.upcoming;
  const isFinished = match.status === "finished";
  const sportType = match.sportType || "football";
  const preds = match.predictions || [];

  /* 命中统计 */
  const hitCount = preds.filter((p: any) => p.isCorrect === 1).length;
  const totalJudged = preds.filter((p: any) => p.isCorrect !== null).length;

  return (
    <motion.div variants={fadeIn} transition={{ delay: index * 0.04 }}>
      <Card
        className="group cursor-pointer transition-all duration-300 hover:scale-[1.01] glass-card border-border/50 hover:border-primary/40"
        onClick={onClick}
      >
        <CardContent className="p-0">
          {/* 顶部信息栏 */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-border/30">
            <div className="flex items-center gap-2">
              {rank && (
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  rank <= 3 ? "bg-primary/20 text-primary border border-primary/30" : "bg-secondary/50 text-muted-foreground border border-border/30"
                }`}>
                  {rank}
                </span>
              )}
              <SportIcon type={sportType} className="w-3.5 h-3.5 text-primary/70" />
              {match.league && <span className="text-sm font-medium text-foreground/80">{match.league}</span>}
              <Badge variant="outline" className={`text-[10px] px-2 py-0 h-5 ${st.bg} ${st.color}`}>
                {st.label}
              </Badge>
              {sportType === "basketball" && (
                <Badge variant="outline" className="text-[10px] h-4 px-1.5 border-orange-500/30 text-orange-400">篮球</Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              {isFinished && totalJudged > 0 && (
                <span className="text-[10px] text-muted-foreground">
                  {hitCount}/{totalJudged} 命中
                </span>
              )}
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {match.matchDate
                  ? new Date(match.matchDate).toLocaleString("zh-CN", {
                      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                    })
                  : "待定"}
              </span>
            </div>
          </div>

          {/* 比赛主体 */}
          <div className="px-5 py-5">
            <div className="flex items-center justify-between">
              <div className="flex-1 text-center">
                <div className="w-12 h-12 rounded-xl bg-secondary/80 flex items-center justify-center mx-auto mb-2">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <p className="font-bold text-lg">{match.homeTeam?.name || "主队"}</p>
                <p className="text-[11px] text-muted-foreground/70 mt-0.5">主场</p>
              </div>
              <div className="px-6 text-center min-w-[120px]">
                {isFinished ? (
                  <div className="flex items-center justify-center gap-3">
                    <span className="text-4xl font-black number-display">{match.homeScore ?? 0}</span>
                    <span className="text-xl text-muted-foreground/50 font-light">:</span>
                    <span className="text-4xl font-black number-display">{match.awayScore ?? 0}</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <Zap className="w-5 h-5 text-primary/40" />
                    <span className="text-xs text-muted-foreground/60">未开赛</span>
                  </div>
                )}
              </div>
              <div className="flex-1 text-center">
                <div className="w-12 h-12 rounded-xl bg-secondary/80 flex items-center justify-center mx-auto mb-2">
                  <Shield className="w-6 h-6 text-chart-3" />
                </div>
                <p className="font-bold text-lg">{match.awayTeam?.name || "客队"}</p>
                <p className="text-[11px] text-muted-foreground/70 mt-0.5">客场</p>
              </div>
            </div>
          </div>

          {/* AI置信度 */}
          {match.maxConfidence > 0 && (
            <div className="px-5 pb-2">
              <div className="flex items-center gap-1.5 mb-1">
                <Target className="w-3 h-3 text-primary/60" />
                <span className="text-[10px] text-muted-foreground">AI 置信度</span>
              </div>
              <ConfidenceMeter confidence={match.maxConfidence} />
            </div>
          )}

          {/* AI预测推荐 */}
          {preds.length > 0 && (
            <div className="px-5 pb-3 border-t border-border/10 pt-3">
              <div className="flex items-center gap-1.5 mb-2">
                <Zap className="w-3 h-3 text-primary" />
                <span className="text-[11px] font-semibold text-primary/80">AI 精选推荐</span>
              </div>
              {preds.map((pred: any) => <PredictionItem key={pred.id} pred={pred} />)}
            </div>
          )}

          {/* 底部操作 */}
          <div className="border-t border-border/20 px-5 py-3 flex items-center justify-end">
            <Button variant="ghost" size="sm" className="text-xs text-primary/70 hover:text-primary gap-1 p-0 h-auto">
              查看分析 <ArrowRight className="w-3 h-3" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function Matches() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState("all");
  const isMember = !!(user && user.membershipLevel !== "free");

  /* 获取AI推荐的Top赛事（按置信度排序，最多10场） */
  const { data: topMatches, isLoading } = trpc.matches.list.useQuery({ topOnly: true });

  /* 也获取全部赛事用于统计 */
  const { data: allMatches } = trpc.matches.list.useQuery();

  /* 按状态筛选 */
  const matches = useMemo(() => {
    if (!topMatches) return [];
    if (tab === "all") return topMatches;
    return topMatches.filter((m: any) => m.status === tab);
  }, [topMatches, tab]);

  /* 统计数据 */
  const stats = useMemo(() => {
    if (!allMatches) return { total: 0, live: 0, upcoming: 0, finished: 0 };
    return {
      total: allMatches.length,
      live: allMatches.filter((m: any) => m.status === "live").length,
      upcoming: allMatches.filter((m: any) => m.status === "upcoming").length,
      finished: allMatches.filter((m: any) => m.status === "finished").length,
    };
  }, [allMatches]);

  /* 预测统计 */
  const predStats = useMemo(() => {
    if (!allMatches) return { total: 0, correct: 0, wrong: 0, pending: 0 };
    let total = 0, correct = 0, wrong = 0, pending = 0;
    for (const m of allMatches as any[]) {
      for (const p of (m.predictions || [])) {
        total++;
        if (p.isCorrect === 1) correct++;
        else if (p.isCorrect === 0) wrong++;
        else pending++;
      }
    }
    return { total, correct, wrong, pending };
  }, [allMatches]);

  /* 骨架屏 */
  const Skeleton = () => (
    <div className="grid gap-4">
      {[1, 2, 3].map(i => (
        <Card key={i} className="glass-card border-border/30">
          <CardContent className="p-0">
            <div className="px-5 py-3 border-b border-border/30">
              <div className="h-4 w-32 bg-secondary/50 rounded animate-pulse" />
            </div>
            <div className="px-5 py-6 flex items-center justify-between">
              <div className="flex-1 text-center"><div className="h-6 w-20 bg-secondary/50 rounded mx-auto animate-pulse" /></div>
              <div className="px-6"><div className="h-10 w-10 bg-secondary/50 rounded-full mx-auto animate-pulse" /></div>
              <div className="flex-1 text-center"><div className="h-6 w-20 bg-secondary/50 rounded mx-auto animate-pulse" /></div>
            </div>
            <div className="px-5 py-3 border-t border-border/30"><div className="h-4 w-24 bg-secondary/50 rounded animate-pulse" /></div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  /* 空状态 */
  const EmptyState = () => (
    <Card className="glass-card border-border/50">
      <CardContent className="p-16 text-center">
        <div className="w-16 h-16 rounded-full bg-primary/5 border border-primary/20 flex items-center justify-center mx-auto mb-4">
          <Trophy className="w-7 h-7 text-primary/40" />
        </div>
        <p className="text-muted-foreground font-medium">暂无赛事数据</p>
        <p className="text-xs text-muted-foreground/60 mt-2 max-w-xs mx-auto">
          前往首页点击「生成今日推荐」，AI 将自动搜索并分析今日高价值赛事
        </p>
        <Button variant="outline" size="sm" className="mt-4 text-xs" onClick={() => setLocation("/")}>
          前往首页
        </Button>
      </CardContent>
    </Card>
  );

  /* 进行中空状态 */
  const LiveEmptyState = () => (
    <Card className="glass-card border-border/50">
      <CardContent className="p-12 text-center">
        <Activity className="w-14 h-14 mx-auto mb-4 text-muted-foreground/20" />
        <p className="text-muted-foreground font-medium">暂无进行中的比赛</p>
        <p className="text-sm text-muted-foreground/60 mt-2">比赛开始后，AI 将自动启动实时监测与滚球分析引擎</p>
        <div className="flex items-center justify-center gap-5 mt-6 flex-wrap">
          {["数据采集", "模型推理", "信号识别", "预警推送"].map((step, i) => (
            <div key={step} className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-secondary/80 flex items-center justify-center text-xs font-mono text-muted-foreground">{i + 1}</div>
              <span className="text-xs text-muted-foreground">{step}</span>
              {i < 3 && <ArrowRight className="w-3 h-3 text-muted-foreground/30" />}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <motion.div initial="hidden" animate="visible" variants={fadeIn}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Trophy className="w-6 h-6 text-primary" />
              <span className="text-gold-gradient">赛事中心</span>
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">AI 智能筛选置信度最高的赛事，精准推荐</p>
          </div>
        </div>
      </motion.div>

      {/* 统计面板 */}
      <motion.div initial="hidden" animate="visible" variants={stagger} className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <motion.div variants={fadeIn}>
          <StatCard icon={Target} label="全部赛事" value={stats.total} accent="bg-primary/5 border-primary/20" />
        </motion.div>
        <motion.div variants={fadeIn}>
          <StatCard icon={Radio} label="进行中" value={stats.live} accent="bg-emerald-500/5 border-emerald-500/20" />
        </motion.div>
        <motion.div variants={fadeIn}>
          <StatCard icon={Clock} label="即将开赛" value={stats.upcoming} accent="bg-amber-500/5 border-amber-500/20" />
        </motion.div>
        <motion.div variants={fadeIn}>
          <StatCard icon={TrendingUp} label="已结束" value={stats.finished} accent="bg-secondary/50 border-border/50" />
        </motion.div>
      </motion.div>

      {/* 预测战绩统计条 */}
      {predStats.total > 0 && (
        <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.1 }}>
          <div className="flex items-center gap-4 px-4 py-3 rounded-xl bg-secondary/30 border border-border/30">
            <div className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold">AI 预测战绩</span>
            </div>
            <div className="flex items-center gap-4 ml-auto text-xs">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-bold text-emerald-400">{predStats.correct}</span>
                <span className="text-muted-foreground">命中</span>
              </span>
              <span className="flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5 text-red-400" />
                <span className="font-bold text-red-400">{predStats.wrong}</span>
                <span className="text-muted-foreground">未命中</span>
              </span>
              <span className="flex items-center gap-1">
                <Minus className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-bold text-amber-400">{predStats.pending}</span>
                <span className="text-muted-foreground">待结算</span>
              </span>
              {(predStats.correct + predStats.wrong) > 0 && (
                <span className="text-muted-foreground">
                  命中率 <span className="font-bold text-primary">{Math.round(predStats.correct / (predStats.correct + predStats.wrong) * 100)}%</span>
                </span>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* 提示：AI精选 */}
      <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.15 }}>
        <div className="flex items-center gap-2 px-1">
          <Zap className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold">AI 精选推荐</span>
          <span className="text-xs text-muted-foreground">· 按置信度排序，展示最值得关注的赛事</span>
        </div>
      </motion.div>

      {/* 状态筛选 + 赛事列表 */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-secondary/50">
          <TabsTrigger value="all">全部</TabsTrigger>
          <TabsTrigger value="live">
            <Radio className="w-3 h-3 mr-1" />进行中
          </TabsTrigger>
          <TabsTrigger value="upcoming">即将开赛</TabsTrigger>
          <TabsTrigger value="finished">已结束</TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-4">
          {isLoading ? (
            <Skeleton />
          ) : matches.length === 0 ? (
            tab === "live" ? <LiveEmptyState /> : <EmptyState />
          ) : (
            <motion.div initial="hidden" animate="visible" variants={stagger} className="grid gap-4">
              {matches.map((match: any, i: number) => (
                match.status === "live" ? (
                  <LiveMatchCard
                    key={match.id}
                    match={match}
                    index={i}
                    onClick={() => setLocation(`/matches/${match.id}`)}
                    isMember={isMember}
                  />
                ) : (
                  <MatchCard
                    key={match.id}
                    match={match}
                    index={i}
                    rank={tab === "all" ? i + 1 : undefined}
                    onClick={() => setLocation(`/matches/${match.id}`)}
                  />
                )
              ))}
            </motion.div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
