import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Shield, Users, Crown, Trophy, BarChart3, Activity, Star,
  TrendingUp, AlertTriangle, Clock, ArrowUpRight, UserCheck, Zap
} from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";

const fadeIn = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

export default function AdminDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { data: stats } = trpc.dashboard.stats.useQuery();
  const { data: memberStats } = trpc.membership.stats.useQuery(undefined, {
    enabled: user?.role === "admin",
  });
  const { data: recentLogs } = trpc.membership.logs.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  if (user?.role !== "admin") {
    return (
      <div className="text-center py-20">
        <Shield className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
        <h2 className="text-xl font-bold text-muted-foreground">无权限访问</h2>
        <p className="text-sm text-muted-foreground/60 mt-2">此页面仅限管理员使用</p>
      </div>
    );
  }

  const actionLabels: Record<string, { label: string; color: string }> = {
    activate: { label: "开通", color: "text-emerald-400" },
    renew: { label: "续期", color: "text-primary" },
    upgrade: { label: "升级", color: "text-chart-2" },
    downgrade: { label: "关闭", color: "text-destructive" },
  };

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <motion.div initial="hidden" animate="visible" variants={fadeIn}>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Shield className="w-6 h-6 text-primary" />
          <span className="text-gold-gradient">管理后台</span>
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">系统管理与运营控制中心</p>
      </motion.div>

      {/* 系统统计 */}
      <motion.div className="grid grid-cols-2 lg:grid-cols-4 gap-3" initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.08 } } }}>
        {[
          { label: "总用户", value: stats?.totalUsers ?? 0, icon: Users, color: "text-foreground", iconBg: "bg-muted/30" },
          { label: "VIP 会员", value: memberStats?.vipUsers ?? 0, icon: Crown, color: "text-primary", iconBg: "bg-primary/15" },
          { label: "尊享会员", value: memberStats?.premiumUsers ?? 0, icon: Star, color: "text-emerald-400", iconBg: "bg-emerald-400/15" },
          { label: "AI 预测", value: stats?.totalPredictions ?? 0, icon: BarChart3, color: "text-chart-4", iconBg: "bg-chart-4/15" },
        ].map((s, i) => (
          <motion.div key={i} variants={fadeIn}>
            <Card className="glass-card border-border/50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg ${s.iconBg} flex items-center justify-center`}>
                    <s.icon className={`w-4.5 h-4.5 ${s.color}`} />
                  </div>
                  <div>
                    <p className={`text-2xl font-bold number-animate ${s.color}`}>{s.value}</p>
                    <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* 额外统计 */}
      <motion.div className="grid grid-cols-3 lg:grid-cols-6 gap-3" initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.05, delayChildren: 0.2 } } }}>
        {[
          { label: "总比赛", value: stats?.totalMatches ?? 0, icon: Trophy },
          { label: "进行中", value: stats?.liveMatches ?? 0, icon: Activity },
          { label: "即将开始", value: stats?.upcomingMatches ?? 0, icon: Clock },
          { label: "免费用户", value: memberStats?.freeUsers ?? 0, icon: Users },
          { label: "即将到期", value: memberStats?.expiringSoon ?? 0, icon: AlertTriangle, alert: (memberStats?.expiringSoon ?? 0) > 0 },
          { label: "准确率", value: `${stats?.accuracy ?? 0}%`, icon: TrendingUp },
        ].map((s, i) => (
          <motion.div key={i} variants={fadeIn}>
            <div className={`p-3 rounded-xl ${s.alert ? "bg-destructive/10 border border-destructive/20" : "bg-secondary/50 border border-border/30"} text-center`}>
              <s.icon className={`w-3.5 h-3.5 mx-auto mb-1.5 ${s.alert ? "text-destructive" : "text-muted-foreground"}`} />
              <p className={`text-lg font-bold number-animate ${s.alert ? "text-destructive" : ""}`}>{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* 快捷操作 + 最近日志 */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* 快捷操作 */}
        <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.3 }}>
          <Card className="glass-card border-border/50 h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" />
                快捷操作
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full justify-between h-14 text-left border-primary/20 hover:bg-primary/5 hover:border-primary/40"
                onClick={() => setLocation("/admin/members")}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Crown className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">会员管理</p>
                    <p className="text-[10px] text-muted-foreground">开通/续期/升级/关闭会员</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
              </Button>

              <Button
                variant="outline"
                className="w-full justify-between h-14 text-left border-border/50 hover:bg-secondary/80"
                onClick={() => setLocation("/matches")}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-chart-2/15 flex items-center justify-center">
                    <Trophy className="w-4 h-4 text-chart-2" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">赛事中心</p>
                    <p className="text-[10px] text-muted-foreground">查看所有赛事和AI分析</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
              </Button>

              <Button
                variant="outline"
                className="w-full justify-between h-14 text-left border-border/50 hover:bg-secondary/80"
                onClick={() => setLocation("/track-record")}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-chart-4/15 flex items-center justify-center">
                    <BarChart3 className="w-4 h-4 text-chart-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">战绩账本</p>
                    <p className="text-[10px] text-muted-foreground">查看AI预测历史和真实ROI</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* 最近会员日志 */}
        <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.4 }}>
          <Card className="glass-card border-border/50 h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  最近会员操作
                </CardTitle>
                <Button variant="ghost" size="sm" className="text-xs text-primary h-7" onClick={() => setLocation("/admin/members")}>
                  查看全部 <ArrowUpRight className="w-3 h-3 ml-1" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {!recentLogs || recentLogs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Activity className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">暂无操作记录</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">开通会员后将在此显示操作日志</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentLogs.slice(0, 8).map((log: any) => {
                    const al = actionLabels[log.action] || { label: log.action, color: "text-muted-foreground" };
                    return (
                      <div key={log.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-secondary/50 text-xs">
                        <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${al.color === "text-emerald-400" ? "bg-emerald-400/15" : al.color === "text-primary" ? "bg-primary/15" : al.color === "text-destructive" ? "bg-destructive/15" : "bg-chart-2/15"}`}>
                          {log.action === "activate" ? <UserCheck className="w-3.5 h-3.5 text-emerald-400" /> :
                           log.action === "upgrade" ? <TrendingUp className="w-3.5 h-3.5 text-chart-2" /> :
                           log.action === "downgrade" ? <AlertTriangle className="w-3.5 h-3.5 text-destructive" /> :
                           <Clock className="w-3.5 h-3.5 text-primary" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className={`font-semibold ${al.color}`}>{al.label}</span>
                          {log.fromLevel && log.toLevel && (
                            <span className="text-muted-foreground ml-1">{log.fromLevel} → {log.toLevel}</span>
                          )}
                          {log.duration && <span className="text-muted-foreground"> · {log.duration}天</span>}
                        </div>
                        <span className="text-[10px] text-muted-foreground/40 shrink-0">
                          {log.createdAt ? new Date(log.createdAt).toLocaleDateString("zh-CN") : ""}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
