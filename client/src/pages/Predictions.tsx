import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Target, Crown, TrendingUp, TrendingDown, BarChart3, CheckCircle, XCircle, Clock, DollarSign, Lock } from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";

const fadeIn = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

const typeLabels: Record<string, string> = {
  match_result: "胜负平", full_handicap: "全场让球", half_handicap: "半场让球",
  full_over_under: "全场大小球", half_over_under: "半场大小球",
  full_corners: "角球大小", goal_distribution: "进球分布", live_betting_signal: "滚球信号",
};

export default function Predictions() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const isMember = user && user.membershipLevel !== "free";

  const { data: predictions, isLoading } = trpc.predictions.recent.useQuery({ limit: 50 });
  const { data: accuracy } = trpc.predictions.accuracy.useQuery();
  // dailyPnl will be computed from predictions data
  const dailyPnl: any[] = [];

  return (
    <div className="space-y-6">
      <motion.div initial="hidden" animate="visible" variants={fadeIn}>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Target className="w-6 h-6 text-primary" />
          <span className="text-gold-gradient">预测分析中心</span>
        </h1>
        <p className="text-muted-foreground text-sm mt-1">AI 预测历史记录与准确率回测分析</p>
      </motion.div>

      {/* 统计卡片 */}
      <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.1 }} className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="glass-card border-border/50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-primary number-animate">{accuracy?.total ?? 0}</p>
            <p className="text-xs text-muted-foreground mt-1">累计预测</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-border/50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400 number-animate">{accuracy?.rate ?? "--"}%</p>
            <p className="text-xs text-muted-foreground mt-1">命中率</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-border/50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-chart-2 number-animate">{accuracy?.correct ?? 0}</p>
            <p className="text-xs text-muted-foreground mt-1">命中次数</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-border/50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-chart-3 number-animate">
              {accuracy ? (accuracy.total - accuracy.correct - (accuracy.total > accuracy.correct ? 0 : 0)) : 0}
            </p>
            <p className="text-xs text-muted-foreground mt-1">待验证</p>
          </CardContent>
        </Card>
      </motion.div>

      <Tabs defaultValue="history">
        <TabsList className="bg-secondary/50">
          <TabsTrigger value="history">预测历史</TabsTrigger>
          <TabsTrigger value="pnl">
            {isMember ? "每日盈亏" : (
              <span className="flex items-center gap-1">每日盈亏 <Lock className="w-3 h-3" /></span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="mt-4">
          <Card className="glass-card border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2"><TrendingUp className="w-4 h-4 text-primary" />近期预测记录</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="h-16 bg-secondary/50 rounded-lg animate-pulse" />)}</div>
              ) : (!predictions || predictions.length === 0) ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Target className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">暂无预测记录</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {predictions.map((pred: any, i: number) => (
                    <div
                      key={pred.id}
                      className="flex items-center gap-4 p-3 rounded-xl bg-secondary/50 hover:bg-secondary/80 transition-all cursor-pointer"
                      onClick={() => pred.matchId && setLocation(`/matches/${pred.matchId}`)}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        pred.isCorrect === 1 ? "bg-emerald-500/20" :
                        pred.isCorrect === 0 ? "bg-red-500/20" : "bg-secondary/80"
                      }`}>
                        {pred.isCorrect === 1 ? <CheckCircle className="w-4 h-4 text-emerald-400" /> :
                         pred.isCorrect === 0 ? <XCircle className="w-4 h-4 text-red-400" /> :
                         <Clock className="w-4 h-4 text-muted-foreground" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px] shrink-0">{typeLabels[pred.type] || pred.type}</Badge>
                        </div>
                        <p className="text-sm mt-1 truncate">{pred.recommendedAction || pred.analysis?.slice(0, 50)}</p>
                      </div>
                      <div className="text-right shrink-0">
                        {isMember && pred.confidence !== null ? (
                          <div>
                            <span className="text-sm font-mono text-primary">{pred.confidence}%</span>
                            <p className="text-[10px] text-muted-foreground">信心指数</p>
                          </div>
                        ) : !isMember ? (
                          <Lock className="w-4 h-4 text-muted-foreground" />
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pnl" className="mt-4">
          {!isMember ? (
            <Card className="glass-card border-border/50">
              <CardContent className="p-12 text-center">
                <Crown className="w-12 h-12 mx-auto mb-4 text-primary/30" />
                <h3 className="text-lg font-semibold text-primary">VIP 会员专属功能</h3>
                <p className="text-sm text-muted-foreground mt-2">升级 VIP 即可查看每日盈亏统计、预测命中率等深度数据</p>
                <div className="mt-6 p-4 rounded-xl bg-secondary/50 max-w-sm mx-auto">
                  <div className="space-y-3 text-left">
                    <div className="flex items-center gap-2 text-sm"><DollarSign className="w-4 h-4 text-primary" /><span className="text-muted-foreground">每日盈亏追踪</span></div>
                    <div className="flex items-center gap-2 text-sm"><TrendingUp className="w-4 h-4 text-emerald-400" /><span className="text-muted-foreground">累计收益曲线</span></div>
                    <div className="flex items-center gap-2 text-sm"><BarChart3 className="w-4 h-4 text-chart-2" /><span className="text-muted-foreground">预测命中率分析</span></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {(!dailyPnl || dailyPnl.length === 0) ? (
                <Card className="glass-card border-border/50">
                  <CardContent className="p-8 text-center">
                    <DollarSign className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                    <p className="text-muted-foreground">暂无盈亏数据</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">当有比赛结果验证后将自动生成盈亏记录</p>
                  </CardContent>
                </Card>
              ) : (
                dailyPnl.map((day: any, i: number) => (
                  <motion.div key={day.date || i} initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: i * 0.05 }}>
                    <Card className="glass-card border-border/50">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">{day.date}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{day.totalPicks} 场推荐 · {day.correctPicks} 命中</p>
                          </div>
                          <div className="text-right">
                            <p className={`text-lg font-bold number-animate ${day.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                              {day.pnl >= 0 ? "+" : ""}{day.pnl?.toFixed(1)}%
                            </p>
                            <div className="flex items-center gap-1 justify-end">
                              {day.pnl >= 0 ? (
                                <TrendingUp className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <TrendingDown className="w-3 h-3 text-red-400" />
                              )}
                              <span className="text-[10px] text-muted-foreground">ROI</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {!isMember && (
        <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.4 }}>
          <Card className="gradient-border glass-card glow-gold border-0">
            <CardContent className="p-6 flex items-center gap-4">
              <Crown className="w-10 h-10 text-primary shrink-0" />
              <div>
                <h3 className="font-bold text-gold-gradient">解锁完整预测数据</h3>
                <p className="text-sm text-muted-foreground mt-1">升级 VIP 会员查看信心指数、深度分析、每日盈亏和详细分析报告</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
