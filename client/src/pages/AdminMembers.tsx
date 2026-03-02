import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Shield, Crown, Users, Search, Loader2, ArrowUpRight, Clock,
  UserCheck, UserX, History, AlertTriangle, ChevronRight, Star,
  CalendarDays, TrendingUp, Eye
} from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { toast } from "sonner";

const fadeIn = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

const membershipLabels: Record<string, { label: string; color: string; bg: string }> = {
  free: { label: "免费用户", color: "text-muted-foreground", bg: "bg-muted/30" },
  vip: { label: "VIP", color: "text-primary", bg: "bg-primary/15" },
  premium: { label: "尊享会员", color: "text-emerald-400", bg: "bg-emerald-400/15" },
};

const actionLabels: Record<string, { label: string; color: string }> = {
  activate: { label: "开通会员", color: "text-emerald-400" },
  renew: { label: "续期", color: "text-primary" },
  upgrade: { label: "升级", color: "text-chart-2" },
  downgrade: { label: "降级/关闭", color: "text-destructive" },
  expire: { label: "到期", color: "text-muted-foreground" },
};

export default function AdminMembers() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [filterLevel, setFilterLevel] = useState<string>("all");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [showActivateDialog, setShowActivateDialog] = useState(false);
  const [activateForm, setActivateForm] = useState({ userId: 0, level: "vip" as "vip" | "premium", days: 30, note: "" });

  const { data: users, isLoading, refetch } = trpc.membership.listUsers.useQuery();
  const { data: memberStats } = trpc.membership.stats.useQuery();
  const { data: recentLogs } = trpc.membership.logs.useQuery();
  const { data: userDetail } = trpc.membership.getUserDetail.useQuery(
    { userId: selectedUserId! },
    { enabled: !!selectedUserId }
  );

  const activate = trpc.membership.activate.useMutation({
    onSuccess: (data) => {
      const actionText = data.action === "activate" ? "已开通" : data.action === "upgrade" ? "已升级" : "已续期";
      toast.success(`会员${actionText}成功`);
      refetch();
      setShowActivateDialog(false);
      setActivateForm({ userId: 0, level: "vip", days: 30, note: "" });
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const deactivate = trpc.membership.deactivate.useMutation({
    onSuccess: () => { toast.success("会员已关闭"); refetch(); },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const upgradeMut = trpc.membership.upgrade.useMutation({
    onSuccess: () => { toast.success("已升级为尊享会员"); refetch(); },
    onError: (err: { message: string }) => toast.error(err.message),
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

  const filteredUsers = users?.filter((u: any) => {
    const matchSearch = !search || u.name?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase());
    const matchLevel = filterLevel === "all" || u.membershipLevel === filterLevel;
    return matchSearch && matchLevel;
  });

  const expiringSoonUsers = users?.filter((u: any) => {
    if (u.membershipLevel === "free") return false;
    if (!u.membershipExpiry) return false;
    const expiry = new Date(u.membershipExpiry);
    const now = new Date();
    const diff = (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return diff > 0 && diff <= 7;
  }) || [];

  const openActivateDialog = (userId: number, currentLevel: string) => {
    setActivateForm({
      userId,
      level: currentLevel === "free" ? "vip" : currentLevel as "vip" | "premium",
      days: 30,
      note: "",
    });
    setShowActivateDialog(true);
  };

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <motion.div initial="hidden" animate="visible" variants={fadeIn}>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Crown className="w-6 h-6 text-primary" />
          <span className="text-gold-gradient">会员管理中心</span>
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">管理用户会员等级、开通/续期/升级/关闭会员权限</p>
      </motion.div>

      {/* 统计卡片 */}
      <motion.div className="grid grid-cols-2 lg:grid-cols-5 gap-3" initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.08 } } }}>
        {[
          { label: "总用户", value: memberStats?.totalUsers ?? 0, icon: Users, color: "text-foreground", iconBg: "bg-muted/30" },
          { label: "VIP 会员", value: memberStats?.vipUsers ?? 0, icon: Crown, color: "text-primary", iconBg: "bg-primary/15" },
          { label: "尊享会员", value: memberStats?.premiumUsers ?? 0, icon: Star, color: "text-emerald-400", iconBg: "bg-emerald-400/15" },
          { label: "免费用户", value: memberStats?.freeUsers ?? 0, icon: UserX, color: "text-muted-foreground", iconBg: "bg-muted/30" },
          { label: "即将到期", value: memberStats?.expiringSoon ?? 0, icon: AlertTriangle, color: expiringSoonUsers.length > 0 ? "text-destructive" : "text-muted-foreground", iconBg: expiringSoonUsers.length > 0 ? "bg-destructive/15" : "bg-muted/30" },
        ].map((s, i) => (
          <motion.div key={i} variants={fadeIn}>
            <Card className="glass-card border-border/50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg ${s.iconBg} flex items-center justify-center`}>
                    <s.icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                  <div>
                    <p className={`text-xl font-bold number-animate ${s.color}`}>{s.value}</p>
                    <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* 即将到期提醒 */}
      {expiringSoonUsers.length > 0 && (
        <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.2 }}>
          <Card className="glass-card border-destructive/20 bg-destructive/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <AlertTriangle className="w-4 h-4 text-destructive" />
                <span className="text-sm font-semibold text-destructive">即将到期提醒</span>
                <Badge variant="outline" className="text-destructive border-destructive/30 text-[10px]">{expiringSoonUsers.length} 人</Badge>
              </div>
              <div className="space-y-2">
                {expiringSoonUsers.slice(0, 5).map((u: any) => {
                  const daysLeft = Math.ceil((new Date(u.membershipExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                  return (
                    <div key={u.id} className="flex items-center justify-between p-2 rounded-lg bg-background/50">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{u.name || "未命名"}</span>
                        <Badge variant="outline" className={`text-[10px] ${membershipLabels[u.membershipLevel]?.color}`}>
                          {membershipLabels[u.membershipLevel]?.label}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-destructive font-mono">{daysLeft} 天后到期</span>
                        <Button
                          variant="outline" size="sm" className="h-6 text-[10px] text-primary border-primary/30"
                          onClick={() => openActivateDialog(u.id, u.membershipLevel)}
                        >
                          续期
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <Tabs defaultValue="users">
        <TabsList className="bg-secondary/50">
          <TabsTrigger value="users">用户列表</TabsTrigger>
          <TabsTrigger value="logs">操作日志</TabsTrigger>
        </TabsList>

        {/* 用户Tab */}
        <TabsContent value="users" className="mt-4 space-y-4">
          {/* 搜索和筛选 */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="搜索用户名称或邮箱..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-secondary/50 border border-border/50 text-sm focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>
            <Select value={filterLevel} onValueChange={setFilterLevel}>
              <SelectTrigger className="w-32 h-10">
                <SelectValue placeholder="筛选等级" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="free">免费用户</SelectItem>
                <SelectItem value="vip">VIP</SelectItem>
                <SelectItem value="premium">尊享会员</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 用户列表 */}
          <Card className="glass-card border-border/50">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  用户列表
                  {filteredUsers && <span className="text-xs text-muted-foreground font-normal ml-2">共 {filteredUsers.length} 人</span>}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="h-16 bg-secondary/50 rounded-lg animate-pulse" />)}</div>
              ) : (!filteredUsers || filteredUsers.length === 0) ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">暂无用户</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredUsers.map((u: any) => {
                    const ml = membershipLabels[u.membershipLevel || "free"] || membershipLabels.free;
                    const hasExpiry = u.membershipExpiry && new Date(u.membershipExpiry) > new Date();
                    const isExpiringSoon = hasExpiry && (new Date(u.membershipExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24) <= 7;
                    const daysLeft = hasExpiry ? Math.ceil((new Date(u.membershipExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0;

                    return (
                      <div key={u.id} className="flex items-center justify-between p-3.5 rounded-xl bg-secondary/50 hover:bg-secondary/80 transition-all group">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${ml.bg}`}>
                            <span className={`text-sm font-bold ${ml.color}`}>{u.name?.charAt(0)?.toUpperCase() || "?"}</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-semibold truncate">{u.name || "未命名"}</p>
                              {u.role === "admin" && <Badge className="bg-primary/20 text-primary text-[10px] h-4">管理员</Badge>}
                              <Badge variant="outline" className={`text-[10px] h-4 ${ml.color}`}>
                                {u.membershipLevel === "free" ? "" : <Crown className="w-2.5 h-2.5 mr-0.5" />}
                                {ml.label}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-3 mt-1">
                              <p className="text-xs text-muted-foreground truncate">{u.email || "无邮箱"}</p>
                              {hasExpiry && (
                                <span className={`text-[10px] flex items-center gap-1 ${isExpiringSoon ? "text-destructive" : "text-muted-foreground/60"}`}>
                                  <Clock className="w-2.5 h-2.5" />
                                  {isExpiringSoon ? `${daysLeft}天后到期` : `${new Date(u.membershipExpiry).toLocaleDateString("zh-CN")} 到期`}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* 操作 */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {u.membershipLevel === "free" ? (
                            <>
                              <Button
                                variant="outline" size="sm" className="h-7 text-xs text-primary border-primary/30 hover:bg-primary/10"
                                onClick={() => openActivateDialog(u.id, "free")}
                              >
                                <Crown className="w-3 h-3 mr-1" />开通VIP
                              </Button>
                              <Button
                                variant="outline" size="sm" className="h-7 text-xs text-emerald-400 border-emerald-400/30 hover:bg-emerald-400/10"
                                onClick={() => {
                                  setActivateForm({ userId: u.id, level: "premium", days: 30, note: "" });
                                  setShowActivateDialog(true);
                                }}
                              >
                                <Star className="w-3 h-3 mr-1" />开通尊享
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                variant="outline" size="sm" className="h-7 text-xs text-primary border-primary/30 hover:bg-primary/10"
                                onClick={() => openActivateDialog(u.id, u.membershipLevel)}
                              >
                                <CalendarDays className="w-3 h-3 mr-1" />续期
                              </Button>
                              {u.membershipLevel === "vip" && (
                                <Button
                                  variant="outline" size="sm" className="h-7 text-xs text-emerald-400 border-emerald-400/30 hover:bg-emerald-400/10"
                                  onClick={() => upgradeMut.mutate({ userId: u.id })}
                                  disabled={upgradeMut.isPending}
                                >
                                  <TrendingUp className="w-3 h-3 mr-1" />升级
                                </Button>
                              )}
                              <Button
                                variant="outline" size="sm" className="h-7 text-xs text-destructive border-destructive/30 hover:bg-destructive/10"
                                onClick={() => {
                                  if (confirm(`确认关闭 ${u.name || "该用户"} 的会员？`)) {
                                    deactivate.mutate({ userId: u.id });
                                  }
                                }}
                                disabled={deactivate.isPending}
                              >
                                <UserX className="w-3 h-3 mr-1" />关闭
                              </Button>
                            </>
                          )}
                          <Button
                            variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                            onClick={() => setSelectedUserId(selectedUserId === u.id ? null : u.id)}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 用户详情面板 */}
          {selectedUserId && userDetail && (
            <motion.div initial="hidden" animate="visible" variants={fadeIn}>
              <Card className="glass-card border-primary/20">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Eye className="w-4 h-4 text-primary" />
                      用户详情 - {userDetail.user.name || "未命名"}
                    </CardTitle>
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setSelectedUserId(null)}>
                      关闭
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    <div className="space-y-2 p-3 rounded-lg bg-secondary/50">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">用户名</span>
                        <span className="font-medium">{userDetail.user.name || "未命名"}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">邮箱</span>
                        <span className="font-medium text-xs">{userDetail.user.email || "无"}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">角色</span>
                        <Badge variant="outline" className="text-[10px]">{userDetail.user.role}</Badge>
                      </div>
                    </div>
                    <div className="space-y-2 p-3 rounded-lg bg-secondary/50">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">会员等级</span>
                        <Badge variant="outline" className={`text-xs ${membershipLabels[userDetail.user.membershipLevel]?.color}`}>
                          {membershipLabels[userDetail.user.membershipLevel]?.label}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">到期时间</span>
                        <span className="font-medium text-xs">
                          {userDetail.user.membershipExpiry
                            ? new Date(userDetail.user.membershipExpiry).toLocaleString("zh-CN")
                            : "无"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">注册时间</span>
                        <span className="font-medium text-xs">
                          {userDetail.user.createdAt ? new Date(userDetail.user.createdAt).toLocaleString("zh-CN") : ""}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 用户操作日志 */}
                  <div className="mt-4">
                    <h4 className="text-sm font-semibold flex items-center gap-2 mb-3">
                      <History className="w-3.5 h-3.5 text-primary" />
                      操作记录
                    </h4>
                    {userDetail.logs.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-4">暂无操作记录</p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {userDetail.logs.map((log: any) => {
                          const al = actionLabels[log.action] || { label: log.action, color: "text-muted-foreground" };
                          return (
                            <div key={log.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/20 text-xs">
                              <span className={`font-semibold shrink-0 ${al.color}`}>{al.label}</span>
                              <span className="text-muted-foreground">
                                {log.fromLevel && log.toLevel ? `${log.fromLevel} → ${log.toLevel}` : ""}
                                {log.duration ? ` · ${log.duration}天` : ""}
                              </span>
                              {log.note && <span className="text-muted-foreground/60 truncate">备注: {log.note}</span>}
                              <span className="text-muted-foreground/40 ml-auto shrink-0">
                                {log.createdAt ? new Date(log.createdAt).toLocaleString("zh-CN") : ""}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </TabsContent>

        {/* 日志Tab */}
        <TabsContent value="logs" className="mt-4">
          <Card className="glass-card border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <History className="w-4 h-4 text-primary" />
                全部操作日志
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!recentLogs || recentLogs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <History className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">暂无操作日志</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentLogs.map((log: any) => {
                    const al = actionLabels[log.action] || { label: log.action, color: "text-muted-foreground" };
                    const targetUser = users?.find((u: any) => u.id === log.userId);
                    const operator = users?.find((u: any) => u.id === log.operatedBy);
                    return (
                      <div key={log.id} className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 text-sm">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${al.color === "text-emerald-400" ? "bg-emerald-400/15" : al.color === "text-primary" ? "bg-primary/15" : al.color === "text-destructive" ? "bg-destructive/15" : "bg-muted/30"}`}>
                          {log.action === "activate" ? <UserCheck className="w-4 h-4 text-emerald-400" /> :
                           log.action === "upgrade" ? <TrendingUp className="w-4 h-4 text-chart-2" /> :
                           log.action === "downgrade" ? <UserX className="w-4 h-4 text-destructive" /> :
                           <CalendarDays className="w-4 h-4 text-primary" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`font-semibold text-xs ${al.color}`}>{al.label}</span>
                            <span className="text-xs text-muted-foreground">
                              用户: <span className="font-medium text-foreground">{targetUser?.name || `ID:${log.userId}`}</span>
                            </span>
                            {log.fromLevel && log.toLevel && (
                              <span className="text-xs text-muted-foreground">
                                {log.fromLevel} <ChevronRight className="w-3 h-3 inline" /> {log.toLevel}
                              </span>
                            )}
                            {log.duration && <span className="text-xs text-muted-foreground">· {log.duration}天</span>}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            {log.note && <span className="text-[10px] text-muted-foreground/60">备注: {log.note}</span>}
                            <span className="text-[10px] text-muted-foreground/40 ml-auto">
                              操作人: {operator?.name || "系统"} · {log.createdAt ? new Date(log.createdAt).toLocaleString("zh-CN") : ""}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 开通/续期对话框 */}
      <Dialog open={showActivateDialog} onOpenChange={setShowActivateDialog}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-primary" />
              {activateForm.userId && users?.find((u: any) => u.id === activateForm.userId)?.membershipLevel !== "free"
                ? "续期/调整会员"
                : "开通会员"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>用户</Label>
              <p className="text-sm font-medium mt-1">
                {users?.find((u: any) => u.id === activateForm.userId)?.name || "未命名"}
                <span className="text-xs text-muted-foreground ml-2">
                  ({users?.find((u: any) => u.id === activateForm.userId)?.email || "无邮箱"})
                </span>
              </p>
            </div>
            <div>
              <Label>会员等级</Label>
              <Select value={activateForm.level} onValueChange={(val) => setActivateForm(f => ({ ...f, level: val as "vip" | "premium" }))}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="vip">VIP 会员</SelectItem>
                  <SelectItem value="premium">尊享会员</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>时长（天）</Label>
              <div className="flex gap-2 mt-1">
                {[7, 30, 90, 180, 365].map(d => (
                  <Button
                    key={d}
                    variant={activateForm.days === d ? "default" : "outline"}
                    size="sm"
                    className={`h-8 text-xs ${activateForm.days === d ? "bg-primary text-primary-foreground" : ""}`}
                    onClick={() => setActivateForm(f => ({ ...f, days: d }))}
                  >
                    {d}天
                  </Button>
                ))}
              </div>
              <Input
                type="number"
                value={activateForm.days}
                onChange={e => setActivateForm(f => ({ ...f, days: parseInt(e.target.value) || 0 }))}
                className="mt-2"
                placeholder="自定义天数"
                min={1}
              />
            </div>
            <div>
              <Label>备注（可选）</Label>
              <Textarea
                value={activateForm.note}
                onChange={e => setActivateForm(f => ({ ...f, note: e.target.value }))}
                placeholder="添加操作备注..."
                className="mt-1 min-h-[60px]"
              />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">取消</Button>
              </DialogClose>
              <Button
                className="bg-primary text-primary-foreground"
                onClick={() => activate.mutate(activateForm)}
                disabled={!activateForm.userId || !activateForm.days || activate.isPending}
              >
                {activate.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                确认开通
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
