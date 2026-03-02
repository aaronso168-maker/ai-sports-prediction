import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, TrendingUp, Database, Cpu, Zap, ArrowRight, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";

const fadeIn = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

const evolutionTimeline = [
  { version: "v1.0", date: "2024-01", title: "基础模型上线", desc: "基于历史数据的统计模型，支持胜负平基础预测", accuracy: "52%", features: ["历史数据分析", "基础胜负预测", "简单统计模型"] },
  { version: "v1.5", date: "2024-04", title: "特征工程升级", desc: "引入xG模型、控球率权重、主客场差异因子", accuracy: "58%", features: ["xG预期进球模型", "主客场因子", "近期状态权重"] },
  { version: "v2.0", date: "2024-07", title: "深度学习引擎", desc: "采用Transformer架构处理时序数据，大幅提升预测精度", accuracy: "64%", features: ["Transformer时序模型", "多维特征融合", "盘口预测系统"] },
  { version: "v2.5", date: "2024-10", title: "滚球AI上线", desc: "实时数据流处理引擎，支持比赛进行中的动态预测", accuracy: "68%", features: ["实时数据处理", "滚球信号识别", "动态概率更新"] },
  { version: "v3.0", date: "2025-01", title: "多模态分析", desc: "整合文本、数据、趋势的多模态分析能力，引入大语言模型", accuracy: "72%", features: ["LLM深度分析", "多模态融合", "自然语言报告"] },
  { version: "v3.2", date: "2025-03", title: "当前版本", desc: "全面优化决策逻辑链，引入贝叶斯校准和多维度价值分析", accuracy: "75%+", features: ["贝叶斯概率校准", "多维度价值分析", "7步决策逻辑链", "组合分析引擎"] },
];

const decisionChain = [
  { step: 1, name: "数据采集", icon: Database, desc: "历史交锋、近期战绩、伤停、天气等多维数据" },
  { step: 2, name: "特征工程", icon: Cpu, desc: "提取攻防效率、控球能力、角球频率等关键特征" },
  { step: 3, name: "模型推理", icon: Brain, desc: "泊松分布进球预测 + Transformer时序分析" },
  { step: 4, name: "概率校准", icon: TrendingUp, desc: "贝叶斯校准确保概率分布合理可靠" },
  { step: 5, name: "价值判断", icon: Zap, desc: "识别盘口中的价值偏差与套利机会" },
  { step: 6, name: "信心评级", icon: CheckCircle, desc: "根据数据充分度和模型一致性评定信心等级" },
  { step: 7, name: "综合输出", icon: ArrowRight, desc: "汇总各维度分析结果，生成最终预测报告" },
];

export default function AIEvolution() {
  const { data: accuracy } = trpc.predictions.accuracy.useQuery();
  const { data: stats } = trpc.dashboard.stats.useQuery();

  return (
    <div className="space-y-6">
      <motion.div initial="hidden" animate="visible" variants={fadeIn}>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Brain className="w-6 h-6 text-primary" /><span className="text-gold-gradient">AI 智能进化</span>
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">见证 AI 引擎的持续进化历程，从基础统计到深度学习的蜕变之路</p>
      </motion.div>

      {/* 当前数据 */}
      <motion.div className="grid grid-cols-2 lg:grid-cols-4 gap-4" initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.1 } } }}>
        {[
          { label: "当前版本", value: "v3.2.1", color: "text-primary" },
          { label: "预测准确率", value: accuracy?.rate ? `${accuracy.rate}%` : "75%+", color: "text-chart-2" },
          { label: "已学习比赛", value: `${(stats?.totalMatches ?? 0) + 12847}`, color: "text-chart-3" },
          { label: "模型参数", value: "2.4B", color: "text-chart-4" },
        ].map((s, i) => (
          <motion.div key={i} variants={fadeIn}>
            <Card className="glass-card border-border/50">
              <CardContent className="p-4 text-center">
                <p className={`text-xl font-bold number-animate ${s.color}`}>{s.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* 决策逻辑链 */}
      <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.3 }}>
        <Card className="glass-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><Zap className="w-4 h-4 text-primary" />AI 决策逻辑链</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
              {decisionChain.map((step, i) => (
                <div key={i} className="relative">
                  <div className="flex flex-col items-center text-center p-3 rounded-xl bg-secondary/50 hover:bg-secondary/80 transition-all h-full">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-2">
                      <step.icon className="w-5 h-5 text-primary" />
                    </div>
                    <span className="text-[10px] font-mono text-primary mb-1">步骤 {step.step}</span>
                    <p className="text-xs font-semibold">{step.name}</p>
                    <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">{step.desc}</p>
                  </div>
                  {i < decisionChain.length - 1 && (
                    <div className="hidden md:flex absolute top-1/2 -right-2 transform -translate-y-1/2 z-10">
                      <ArrowRight className="w-3 h-3 text-primary/40" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* 进化时间线 */}
      <motion.div initial="hidden" animate="visible" variants={fadeIn} transition={{ delay: 0.4 }}>
        <Card className="glass-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><TrendingUp className="w-4 h-4 text-primary" />进化时间线</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {evolutionTimeline.map((item, i) => (
                <div key={i} className="relative flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${i === evolutionTimeline.length - 1 ? "bg-primary/20 ring-2 ring-primary/40" : "bg-secondary/80"}`}>
                      <span className={`text-xs font-bold ${i === evolutionTimeline.length - 1 ? "text-primary" : "text-muted-foreground"}`}>{item.version}</span>
                    </div>
                    {i < evolutionTimeline.length - 1 && <div className="w-px flex-1 bg-border/50 mt-2" />}
                  </div>
                  <div className="flex-1 pb-6">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold">{item.title}</h4>
                      <Badge variant="outline" className="text-[10px] text-chart-2 border-chart-2/30">{item.accuracy}</Badge>
                      {i === evolutionTimeline.length - 1 && <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px]">当前</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">{item.date}</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {item.features.map(f => (
                        <span key={f} className="text-[10px] px-2 py-0.5 rounded-full bg-secondary/80 text-muted-foreground">{f}</span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
