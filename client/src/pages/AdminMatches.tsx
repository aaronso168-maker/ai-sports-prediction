import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Shield, Trophy, Plus, Brain, FileText, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { toast } from "sonner";

const fadeIn = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

export default function AdminMatches() {
  const { user } = useAuth();
  const { data: matches, isLoading, refetch } = trpc.matches.list.useQuery();
  const createMatch = trpc.matches.create.useMutation({
    onSuccess: () => { toast.success("比赛已创建"); refetch(); setShowCreate(false); resetForm(); },
    onError: (err: any) => toast.error(err.message),
  });
  const generatePrediction = trpc.predictions.generate.useMutation({
    onSuccess: () => { toast.success("AI 预测已生成"); },
    onError: (err: any) => toast.error(err.message),
  });
  const createReport = trpc.reports.create.useMutation({
    onSuccess: () => { toast.success("策略报告已发布"); setShowReport(false); },
    onError: (err: any) => toast.error(err.message),
  });
  const updateMatch = trpc.matches.update.useMutation({
    onSuccess: () => { toast.success("状态已更新"); refetch(); },
    onError: (err: any) => toast.error(err.message),
  });

  const [showCreate, setShowCreate] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportMatchId, setReportMatchId] = useState<number | null>(null);
  const [form, setForm] = useState({ homeTeam: "", awayTeam: "", league: "", venue: "", matchDate: "" });
  const [reportForm, setReportForm] = useState({ title: "", content: "" });

  const resetForm = () => setForm({ homeTeam: "", awayTeam: "", league: "", venue: "", matchDate: "" });

  if (user?.role !== "admin") {
    return (
      <div className="text-center py-20">
        <Shield className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
        <h2 className="text-xl font-bold text-muted-foreground">无权限访问</h2>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <motion.div initial="hidden" animate="visible" variants={fadeIn}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Trophy className="w-6 h-6 text-primary" /><span className="text-gold-gradient">赛事管理</span>
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">添加比赛、生成 AI 预测、发布策略报告</p>
          </div>
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground"><Plus className="w-4 h-4 mr-2" />添加比赛</Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border">
              <DialogHeader><DialogTitle>添加新比赛</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>主队</Label><Input value={form.homeTeam} onChange={e => setForm(f => ({ ...f, homeTeam: e.target.value }))} placeholder="主队名称" className="mt-1" /></div>
                  <div><Label>客队</Label><Input value={form.awayTeam} onChange={e => setForm(f => ({ ...f, awayTeam: e.target.value }))} placeholder="客队名称" className="mt-1" /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>联赛</Label><Input value={form.league} onChange={e => setForm(f => ({ ...f, league: e.target.value }))} placeholder="如: 英超" className="mt-1" /></div>
                  <div><Label>场地</Label><Input value={form.venue} onChange={e => setForm(f => ({ ...f, venue: e.target.value }))} placeholder="比赛场地" className="mt-1" /></div>
                </div>
                <div><Label>比赛时间</Label><Input type="datetime-local" value={form.matchDate} onChange={e => setForm(f => ({ ...f, matchDate: e.target.value }))} className="mt-1" /></div>
                <Button
                  className="w-full bg-primary text-primary-foreground"
                  onClick={() => createMatch.mutate({ ...form, matchDate: form.matchDate ? new Date(form.matchDate).toISOString() : new Date().toISOString() })}
                  disabled={!form.homeTeam || !form.awayTeam || createMatch.isPending}
                >
                  {createMatch.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  创建比赛
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </motion.div>

      {/* 报告对话框 */}
      <Dialog open={showReport} onOpenChange={setShowReport}>
        <DialogContent className="bg-card border-border">
          <DialogHeader><DialogTitle>发布策略报告</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>标题</Label><Input value={reportForm.title} onChange={e => setReportForm(f => ({ ...f, title: e.target.value }))} placeholder="报告标题" className="mt-1" /></div>
            <div><Label>内容</Label><Textarea value={reportForm.content} onChange={e => setReportForm(f => ({ ...f, content: e.target.value }))} placeholder="策略分析内容..." className="mt-1 min-h-[120px]" /></div>
            <Button
              className="w-full bg-primary text-primary-foreground"
              onClick={() => reportMatchId && createReport.mutate({ matchId: reportMatchId, ...reportForm })}
              disabled={!reportForm.title || !reportForm.content || createReport.isPending}
            >
              {createReport.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              发布报告
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.2 }}>
        <Card className="glass-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><Trophy className="w-4 h-4 text-primary" />比赛列表</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="h-16 bg-secondary/50 rounded-lg animate-pulse" />)}</div>
            ) : (!matches || matches.length === 0) ? (
              <div className="text-center py-8 text-muted-foreground">
                <Trophy className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">暂无比赛，点击上方按钮添加</p>
              </div>
            ) : (
              <div className="space-y-3">
                {matches.map((match: any) => (
                  <div key={match.id} className="p-4 rounded-xl bg-secondary/50 hover:bg-secondary/80 transition-all">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{match.homeTeam?.name || "主队"} 对 {match.awayTeam?.name || "客队"}</span>
                        {match.league && <Badge variant="outline" className="text-xs">{match.league}</Badge>}
                        <Badge variant="outline" className={`text-xs ${match.status === "live" ? "text-emerald-400 border-emerald-400/30" : match.status === "finished" ? "text-muted-foreground" : "text-primary border-primary/30"}`}>
                          {match.status === "live" ? "进行中" : match.status === "finished" ? "已结束" : "即将开赛"}
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {match.matchDate ? new Date(match.matchDate).toLocaleString("zh-CN") : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-3">
                      <Select value={match.status} onValueChange={(val) => updateMatch.mutate({ id: match.id, status: val })}>
                        <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="upcoming">即将开赛</SelectItem>
                          <SelectItem value="live">进行中</SelectItem>
                          <SelectItem value="finished">已结束</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline" size="sm" className="h-8 text-xs"
                        onClick={() => generatePrediction.mutate({ matchId: match.id })}
                        disabled={generatePrediction.isPending}
                      >
                        {generatePrediction.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Brain className="w-3 h-3 mr-1" />}
                        生成AI预测
                      </Button>
                      <Button
                        variant="outline" size="sm" className="h-8 text-xs"
                        onClick={() => { setReportMatchId(match.id); setShowReport(true); }}
                      >
                        <FileText className="w-3 h-3 mr-1" />发布报告
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
