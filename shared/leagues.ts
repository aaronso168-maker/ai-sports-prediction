/**
 * 全球前20联赛配置
 * 涵盖18个足球联赛 + 2个篮球联赛
 * 基于竞技水平、财务价值和数据丰富度综合排名
 */

export interface LeagueConfig {
  id: string;           // 唯一标识
  name: string;         // 中文名称
  nameEn: string;       // 英文名称
  shortName: string;    // 简称
  country: string;      // 所属国家/地区
  sportType: "football" | "basketball";
  rank: number;         // 全球排名
  region: "europe" | "americas" | "asia" | "global";
  icon: string;         // emoji图标
  features: string[];   // 联赛特征（用于AI引擎提示词）
  avgGoals?: number;    // 场均进球（足球）
  avgTotal?: number;    // 场均总分（篮球）
  homeWinRate?: number; // 主场胜率
}

export const LEAGUES: LeagueConfig[] = [
  // ===== 欧洲足球 =====
  {
    id: "epl", name: "英超", nameEn: "Premier League", shortName: "英超",
    country: "英格兰", sportType: "football", rank: 1, region: "europe", icon: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    features: ["全球第一联赛", "球员追踪数据最深", "身体对抗激烈", "节奏快速"],
    avgGoals: 2.85, homeWinRate: 0.44,
  },
  {
    id: "serie_a", name: "意甲", nameEn: "Serie A", shortName: "意甲",
    country: "意大利", sportType: "football", rank: 3, region: "europe", icon: "🇮🇹",
    features: ["战术严谨", "防守端数据稳定", "低进球率", "战术纪律性强"],
    avgGoals: 2.65, homeWinRate: 0.45,
  },
  {
    id: "bundesliga", name: "德甲", nameEn: "Bundesliga", shortName: "德甲",
    country: "德国", sportType: "football", rank: 4, region: "europe", icon: "🇩🇪",
    features: ["进球频率高", "总分预测核心样本", "攻势足球", "年轻球员多"],
    avgGoals: 3.15, homeWinRate: 0.46,
  },
  {
    id: "la_liga", name: "西甲", nameEn: "La Liga", shortName: "西甲",
    country: "西班牙", sportType: "football", rank: 5, region: "europe", icon: "🇪🇸",
    features: ["控球与传导数据领先", "技术流建模", "双雄格局", "中下游竞争激烈"],
    avgGoals: 2.55, homeWinRate: 0.47,
  },
  {
    id: "ligue_1", name: "法甲", nameEn: "Ligue 1", shortName: "法甲",
    country: "法国", sportType: "football", rank: 6, region: "europe", icon: "🇫🇷",
    features: ["身体素质突出", "反击数据突出", "爆冷概率较高", "一超多强格局"],
    avgGoals: 2.70, homeWinRate: 0.43,
  },
  {
    id: "primeira_liga", name: "葡超", nameEn: "Primeira Liga", shortName: "葡超",
    country: "葡萄牙", sportType: "football", rank: 8, region: "europe", icon: "🇵🇹",
    features: ["三强胜率极稳", "适合低风险预测", "青训输出联赛", "技术型球员多"],
    avgGoals: 2.50, homeWinRate: 0.48,
  },
  {
    id: "championship", name: "英冠", nameEn: "EFL Championship", shortName: "英冠",
    country: "英格兰", sportType: "football", rank: 10, region: "europe", icon: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    features: ["全球最强次级联赛", "赛程密集", "适合轮换预测", "竞争极为激烈"],
    avgGoals: 2.60, homeWinRate: 0.42,
  },
  {
    id: "pro_league", name: "比甲", nameEn: "Pro League", shortName: "比甲",
    country: "比利时", sportType: "football", rank: 11, region: "europe", icon: "🇧🇪",
    features: ["进攻数据活跃", "适合双方进球模型", "联赛规模小", "强队明确"],
    avgGoals: 2.90, homeWinRate: 0.44,
  },
  {
    id: "eredivisie", name: "荷甲", nameEn: "Eredivisie", shortName: "荷甲",
    country: "荷兰", sportType: "football", rank: 13, region: "europe", icon: "🇳🇱",
    features: ["典型大球联赛", "场均进球数居高不下", "攻势足球传统", "青训质量高"],
    avgGoals: 3.25, homeWinRate: 0.45,
  },
  {
    id: "super_lig", name: "土超", nameEn: "Süper Lig", shortName: "土超",
    country: "土耳其", sportType: "football", rank: 15, region: "europe", icon: "🇹🇷",
    features: ["舆情和主场氛围干扰度最高", "情绪化比赛多", "外援依赖度高", "德比战激烈"],
    avgGoals: 2.75, homeWinRate: 0.50,
  },
  {
    id: "ekstraklasa", name: "波超", nameEn: "Ekstraklasa", shortName: "波超",
    country: "波兰", sportType: "football", rank: 18, region: "europe", icon: "🇵🇱",
    features: ["2026年上升势头最快", "竞争力提升", "数据逐渐完善", "冬歇期影响大"],
    avgGoals: 2.55, homeWinRate: 0.43,
  },
  {
    id: "superliga_dk", name: "丹超", nameEn: "Superliga", shortName: "丹超",
    country: "丹麦", sportType: "football", rank: 19, region: "europe", icon: "🇩🇰",
    features: ["数字化程度高", "中游球队战力接近", "冬歇期影响", "哥本哈根一家独大"],
    avgGoals: 2.70, homeWinRate: 0.44,
  },

  // ===== 美洲足球 =====
  {
    id: "serie_a_br", name: "巴甲", nameEn: "Série A", shortName: "巴甲",
    country: "巴西", sportType: "football", rank: 7, region: "americas", icon: "🇧🇷",
    features: ["南美第一联赛", "主场优势数据极其显著", "赛程跨度长", "球队数量多"],
    avgGoals: 2.45, homeWinRate: 0.52,
  },
  {
    id: "mls", name: "美职联", nameEn: "MLS", shortName: "美职联",
    country: "美国", sportType: "football", rank: 9, region: "americas", icon: "🇺🇸",
    features: ["数据开放度极高", "受客场旅行距离影响大", "工资帽制度", "季后赛制"],
    avgGoals: 2.80, homeWinRate: 0.48,
  },
  {
    id: "primera_ar", name: "阿超", nameEn: "Argentine Primera", shortName: "阿超",
    country: "阿根廷", sportType: "football", rank: 12, region: "americas", icon: "🇦🇷",
    features: ["对抗激烈", "红黄牌数据预测重点", "德比战频繁", "情绪化比赛多"],
    avgGoals: 2.35, homeWinRate: 0.49,
  },
  {
    id: "liga_mx", name: "墨超", nameEn: "Liga MX", shortName: "墨超",
    country: "墨西哥", sportType: "football", rank: 17, region: "americas", icon: "🇲🇽",
    features: ["赛制特殊", "附加赛阶段数据波动剧烈", "海拔因素影响", "双赛季制"],
    avgGoals: 2.50, homeWinRate: 0.46,
  },

  // ===== 亚洲/中东足球 =====
  {
    id: "saudi_pro", name: "沙特联", nameEn: "Saudi Pro League", shortName: "沙特联",
    country: "沙特阿拉伯", sportType: "football", rank: 14, region: "asia", icon: "🇸🇦",
    features: ["明星效应明显", "需加重权给顶级外援", "高温影响", "投资力度大"],
    avgGoals: 2.60, homeWinRate: 0.47,
  },
  {
    id: "j1_league", name: "日职联", nameEn: "J1 League", shortName: "日职联",
    country: "日本", sportType: "football", rank: 16, region: "asia", icon: "🇯🇵",
    features: ["亚洲数据最完整", "规律性极强", "技术细腻", "主客场差异明显"],
    avgGoals: 2.70, homeWinRate: 0.45,
  },

  // ===== 篮球 =====
  {
    id: "nba", name: "NBA", nameEn: "NBA", shortName: "NBA",
    country: "美国", sportType: "basketball", rank: 2, region: "americas", icon: "🏀",
    features: ["AI预测黄金标准", "每场比赛数万条统计", "回合数影响总分", "背靠背影响大"],
    avgTotal: 224.5, homeWinRate: 0.57,
  },
  {
    id: "euroleague", name: "欧篮联", nameEn: "EuroLeague", shortName: "欧篮联",
    country: "欧洲", sportType: "basketball", rank: 20, region: "europe", icon: "🏀",
    features: ["欧洲最高水平篮球", "防守对抗远超NBA", "节奏慢", "低分比赛多"],
    avgTotal: 158.0, homeWinRate: 0.60,
  },
];

/** 按运动类型分组 */
export const FOOTBALL_LEAGUES = LEAGUES.filter(l => l.sportType === "football");
export const BASKETBALL_LEAGUES = LEAGUES.filter(l => l.sportType === "basketball");

/** 按地区分组 */
export const EUROPE_LEAGUES = LEAGUES.filter(l => l.region === "europe");
export const AMERICAS_LEAGUES = LEAGUES.filter(l => l.region === "americas");
export const ASIA_LEAGUES = LEAGUES.filter(l => l.region === "asia");

/** 通过ID获取联赛配置 */
export function getLeagueById(id: string): LeagueConfig | undefined {
  return LEAGUES.find(l => l.id === id);
}

/** 通过中文名获取联赛配置 */
export function getLeagueByName(name: string): LeagueConfig | undefined {
  return LEAGUES.find(l => l.name === name || l.shortName === name);
}

/** 获取联赛的预测类型列表 */
export function getPredictionTypesForLeague(leagueId: string): string[] {
  const league = getLeagueById(leagueId);
  if (!league) return [];
  if (league.sportType === "basketball") {
    return ["nba_winner", "nba_spread", "nba_total"];
  }
  return ["match_result", "full_handicap", "full_over_under", "full_corners", "half_handicap", "half_over_under", "goal_distribution"];
}
