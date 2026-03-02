import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Radio, Zap, Shield, Crown, Activity, RefreshCw, ArrowUpRight, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { toast } from "sonner";

const fadeIn = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

export default function LiveMonitor() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const isMember = user && user.membershipLevel !== "free";
  const { data: liveMatches, isLoading } = trpc.matches.live.useQuery(undefined, { refetchInterval: 15000 });

  const liveAnalyze = trpc.liveSignal.analyze.useMutation({
    onSuccess: (data) => {
      if (data.signal) toast.success("发现滚球下注时机！");
      else toast.info(data.message || "暂无信号");
    },
    onError: () => toast.error("分析失败"),
  });

  return (
    <div className="space-y-6">
      <motion.div initial="hidden" animate="visible" variants={fadeIn}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Radio className="w-6 h-6 text-emerald-400" />
              <span className="text-gold-gradient">实时监测中心</span>
            </h1>
            <p className="text-muted-foreground text-sm mt-1">AI 实时监测进行中比赛，自动发现滚球下注时机</p>
          </div>
          <Badge variant="outline" className="text-emerald-400 border-emerald-400/30">
            <span className="w-2 h-2 rounded-full bg-emerald-400 pulse-live mr-1.5" />
            {liveMatches?.length || 0} 场进行中
          </Badge>
        </div>
      </motion.div>

      {isLoading ? (
        <div className="grid gap-4">
          {[1, 2].map(i => <div key={i} className="h-48 bg-secondary/50 rounded-xl animate-pulse" />)}
        </div>
      ) : (!liveMatches || liveMatches.length === 0) ? (
        <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.2 }}>
          <Card className="glass-card border-border/50">
            <CardContent className="p-16 text-center">
              <Activity className="w-16 h-16 mx-auto mb-4 text-muted-foreground/20" />
              <h3 className="text-lg font-semibold text-muted-foreground">暂无进行中的比赛</h3>
              <p className="text-sm text-muted-foreground/60 mt-2">比赛开始后，AI 将自动启动实时监测与滚球分析引擎</p>
              <div className="flex items-center justify-center gap-6 mt-8 flex-wrap">
                {["数据采集", "模型推理", "信号识别", "预警推送"].map((step, i) => (
                  <div key={step} className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-secondary/80 flex items-center justify-center text-xs font-mono text-muted-foreground">{i + 1}</div>
                    <span className="text-xs text-muted-foreground">{step}</span>
                    {i < 3 && <ArrowRight className="w-3 h-3 text-muted-foreground/30" />}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <div className="grid gap-4">
          {liveMatches.map((match: any, i: number) => (
            <motion.div key={match.id} initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: i * 0.1 }}>
              <Card className="glass-card border-emerald-500/20 hover:border-emerald-500/40 transition-all">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 text-sm text-emerald-400 font-mono">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 pulse-live" />
                        {match.currentMinute ? `${match.currentMinute}'` : "LIVE"}
                      </span>
                      {match.league && <Badge variant="outline" className="text-xs">{match.league}</Badge>}
                    </div>
                    <Button variant="ghost" size="sm" className="text-xs text-primary" onClick={() => setLocation(`/matches/${match.id}`)}>
                      详情 <ArrowUpRight className="w-3 h-3 ml-1" />
                    </Button>
                  </div>

                  <div className="flex items-center justify-center gap-6 mb-4">
                    <div className="text-center flex-1">
                      <div className="w-12 h-12 rounded-xl bg-secondary/80 flex items-center justify-center mx-auto mb-2">
                        <Shield className="w-6 h-6 text-primary" />
                      </div>
                      <p className="font-semibold text-sm">{match.homeTeam?.name || "主队"}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-3xl font-bold number-animate text-emerald-400">
                        {match.homeScore ?? 0} <span className="text-muted-foreground">:</span> {match.awayScore ?? 0}
                      </p>
                    </div>
                    <div className="text-center flex-1">
                      <div className="w-12 h-12 rounded-xl bg-secondary/80 flex items-center justify-center mx-auto mb-2">
                        <Shield className="w-6 h-6 text-chart-3" />
                      </div>
                      <p className="font-semibold text-sm">{match.awayTeam?.name || "客队"}</p>
                    </div>
                  </div>

                  <div className="border-t border-border/30 pt-4">
                    {isMember ? (
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Zap className="w-4 h-4 text-emerald-400" />
                          <span className="text-sm font-medium">滚球 AI 信号</span>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs border-emerald-400/30 text-emerald-400 hover:bg-emerald-400/10"
                          onClick={(e) => { e.stopPropagation(); liveAnalyze.mutate({ matchId: match.id }); }}
                          disabled={liveAnalyze.isPending}
                        >
                          {liveAnalyze.isPending ? (
                            <><RefreshCw className="w-3 h-3 mr-1 animate-spin" />分析中</>
                          ) : (
                            <><Zap className="w-3 h-3 mr-1" />实时分析</>
                          )}
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Crown className="w-4 h-4 text-primary" />
                          <span className="text-sm text-muted-foreground">滚球 AI 信号</span>
                        </div>
                        <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">VIP 专属</Badge>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
