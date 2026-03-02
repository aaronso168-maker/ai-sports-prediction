import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, AlertTriangle, CheckCircle, Clock, Zap } from "lucide-react";
import { motion } from "framer-motion";

const fadeIn = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

const severityMap: Record<string, { label: string; color: string; icon: any }> = {
  critical: { label: "紧急", color: "text-destructive border-destructive/30 bg-destructive/10", icon: AlertTriangle },
  high: { label: "高", color: "text-primary border-primary/30 bg-primary/10", icon: Zap },
  medium: { label: "中", color: "text-chart-4 border-chart-4/30 bg-chart-4/10", icon: Bell },
  low: { label: "低", color: "text-muted-foreground border-border bg-secondary/50", icon: Clock },
};

export default function Alerts() {
  const { data: alerts, isLoading } = trpc.alerts.list.useQuery();

  return (
    <div className="space-y-6">
      <motion.div initial="hidden" animate="visible" variants={fadeIn}>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Bell className="w-6 h-6 text-primary" /><span className="text-gold-gradient">预警中心</span>
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">AI 实时监测异常数据波动，第一时间推送预警信号</p>
      </motion.div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map(i => <Card key={i} className="glass-card border-border/50 animate-pulse"><CardContent className="p-6"><div className="h-16 bg-secondary/50 rounded-lg" /></CardContent></Card>)}</div>
      ) : (!alerts || alerts.length === 0) ? (
        <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.2 }}>
          <Card className="glass-card border-border/50">
            <CardContent className="p-16 text-center">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-chart-2/30" />
              <h3 className="text-lg font-semibold text-muted-foreground">一切正常</h3>
              <p className="text-sm text-muted-foreground/60 mt-2">暂无预警信息，AI 引擎持续监测中</p>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert, i) => {
            const sev = severityMap[alert.severity] || severityMap.medium;
            const Icon = sev.icon;
            return (
              <motion.div key={alert.id} initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: i * 0.05 }}>
                <Card className={`glass-card border-border/50 hover:border-primary/20 transition-all ${!alert.isRead ? "border-l-2 border-l-primary" : ""}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${sev.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-sm font-semibold truncate">{alert.title}</h4>
                          <Badge variant="outline" className={`text-[10px] shrink-0 ${sev.color}`}>{sev.label}</Badge>
                          {!alert.isRead && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{alert.message}</p>
                        <p className="text-[10px] text-muted-foreground/50 mt-2">
                          {alert.createdAt ? new Date(alert.createdAt).toLocaleString("zh-CN") : ""}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
