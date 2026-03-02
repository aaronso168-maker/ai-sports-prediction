/**
 * 全球前20联赛数据填充脚本
 * 为每个联赛生成球队、赛事和预测数据
 */
import mysql from "mysql2/promise";

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) { console.error("DATABASE_URL not found in env"); process.exit(1); }

const url = new URL(dbUrl);
const pool = mysql.createPool({
  host: url.hostname, port: parseInt(url.port || "3306"),
  user: url.username, password: url.password,
  database: url.pathname.slice(1),
  ssl: { rejectUnauthorized: true },
});

// ===== 全球前20联赛球队数据 =====
const LEAGUE_TEAMS = {
  // 欧洲足球
  "英超": { sport: "football", teams: [
    "曼城", "阿森纳", "利物浦", "曼联", "切尔西", "热刺", "纽卡斯尔", "阿斯顿维拉", "布莱顿", "西汉姆"
  ]},
  "意甲": { sport: "football", teams: [
    "国际米兰", "AC米兰", "尤文图斯", "那不勒斯", "罗马", "拉齐奥", "亚特兰大", "佛罗伦萨"
  ]},
  "德甲": { sport: "football", teams: [
    "拜仁慕尼黑", "多特蒙德", "莱比锡", "勒沃库森", "法兰克福", "沃尔夫斯堡", "弗赖堡", "斯图加特"
  ]},
  "西甲": { sport: "football", teams: [
    "皇家马德里", "巴塞罗那", "马德里竞技", "塞维利亚", "皇家社会", "比利亚雷亚尔", "毕尔巴鄂", "贝蒂斯"
  ]},
  "法甲": { sport: "football", teams: [
    "巴黎圣日耳曼", "马赛", "里昂", "摩纳哥", "里尔", "雷恩", "尼斯", "朗斯"
  ]},
  "葡超": { sport: "football", teams: [
    "本菲卡", "波尔图", "里斯本竞技", "布拉加", "吉马良斯"
  ]},
  "英冠": { sport: "football", teams: [
    "利兹联", "伯恩利", "谢菲尔德联", "桑德兰", "诺维奇", "米德尔斯堡"
  ]},
  "比甲": { sport: "football", teams: [
    "布鲁日", "安德莱赫特", "根特", "安特卫普", "标准列日"
  ]},
  "荷甲": { sport: "football", teams: [
    "阿贾克斯", "PSV埃因霍温", "费耶诺德", "阿尔克马尔", "特温特"
  ]},
  "土超": { sport: "football", teams: [
    "加拉塔萨雷", "费内巴切", "贝西克塔斯", "特拉布宗", "伊斯坦布尔"
  ]},
  "波超": { sport: "football", teams: [
    "莱吉亚华沙", "拉科夫", "波兹南莱赫", "什切青波贡"
  ]},
  "丹超": { sport: "football", teams: [
    "哥本哈根", "中日德兰", "布隆德比", "北西兰"
  ]},
  // 美洲足球
  "巴甲": { sport: "football", teams: [
    "弗拉门戈", "帕尔梅拉斯", "博塔弗戈", "弗鲁米嫩塞", "圣保罗", "科林蒂安"
  ]},
  "美职联": { sport: "football", teams: [
    "迈阿密国际", "洛杉矶FC", "洛杉矶银河", "亚特兰大联", "西雅图海湾人", "纽约城"
  ]},
  "阿超": { sport: "football", teams: [
    "博卡青年", "河床", "竞技", "圣洛伦索", "独立"
  ]},
  "墨超": { sport: "football", teams: [
    "美洲", "蓝十字", "蒙特雷", "老虎", "瓜达拉哈拉"
  ]},
  // 亚洲/中东足球
  "沙特联": { sport: "football", teams: [
    "利雅得胜利", "利雅得新月", "吉达联合", "吉达国民", "达曼协作"
  ]},
  "日职联": { sport: "football", teams: [
    "横滨水手", "神户胜利船", "浦和红钻", "川崎前锋", "鹿岛鹿角"
  ]},
  // 篮球
  "NBA": { sport: "basketball", teams: [
    "波士顿凯尔特人", "丹佛掘金", "密尔沃基雄鹿", "菲尼克斯太阳", "金州勇士",
    "洛杉矶湖人", "达拉斯独行侠", "费城76人", "迈阿密热火", "明尼苏达森林狼"
  ]},
  "欧篮联": { sport: "basketball", teams: [
    "皇马篮球", "巴萨篮球", "奥林匹亚科斯", "费内巴切篮球", "帕纳辛纳科斯",
    "CSKA莫斯科", "拜仁篮球", "阿纳多卢艾菲斯"
  ]},
};

// 联赛特征数据（用于生成合理的比分和评分）
const LEAGUE_META = {
  "英超": { avgGoals: 2.85, homeRate: 0.44, country: "英格兰" },
  "意甲": { avgGoals: 2.65, homeRate: 0.45, country: "意大利" },
  "德甲": { avgGoals: 3.15, homeRate: 0.46, country: "德国" },
  "西甲": { avgGoals: 2.55, homeRate: 0.47, country: "西班牙" },
  "法甲": { avgGoals: 2.70, homeRate: 0.43, country: "法国" },
  "葡超": { avgGoals: 2.50, homeRate: 0.48, country: "葡萄牙" },
  "英冠": { avgGoals: 2.60, homeRate: 0.42, country: "英格兰" },
  "比甲": { avgGoals: 2.90, homeRate: 0.44, country: "比利时" },
  "荷甲": { avgGoals: 3.25, homeRate: 0.45, country: "荷兰" },
  "土超": { avgGoals: 2.75, homeRate: 0.50, country: "土耳其" },
  "波超": { avgGoals: 2.55, homeRate: 0.43, country: "波兰" },
  "丹超": { avgGoals: 2.70, homeRate: 0.44, country: "丹麦" },
  "巴甲": { avgGoals: 2.45, homeRate: 0.52, country: "巴西" },
  "美职联": { avgGoals: 2.80, homeRate: 0.48, country: "美国" },
  "阿超": { avgGoals: 2.35, homeRate: 0.49, country: "阿根廷" },
  "墨超": { avgGoals: 2.50, homeRate: 0.46, country: "墨西哥" },
  "沙特联": { avgGoals: 2.60, homeRate: 0.47, country: "沙特阿拉伯" },
  "日职联": { avgGoals: 2.70, homeRate: 0.45, country: "日本" },
  "NBA": { avgTotal: 224.5, homeRate: 0.57, country: "美国" },
  "欧篮联": { avgTotal: 158.0, homeRate: 0.60, country: "欧洲" },
};

// 足球预测分析模板
const footballAnalysis = {
  match_result: [
    (h, a) => `${h}近期状态出色，攻防两端表现均衡。${a}客场战绩不稳定，防线存在明显漏洞。综合主场优势和近期数据，${h}在本场比赛中占据一定优势，但${a}的反击能力不容忽视。`,
    (h, a) => `双方实力接近，${h}主场作战有一定优势，但${a}近期势头正猛。历史交锋中双方互有胜负，本场比赛预计将是一场胶着的对决。`,
    (h, a) => `${a}本赛季客场表现强势，多次在客场取得胜利。${h}虽有主场之利，但近期状态波动较大。综合分析，${a}有望在客场取得好成绩。`,
  ],
  full_over_under: [
    (h, a) => `${h}和${a}都是进攻型球队，双方近期比赛进球数较多。考虑到两队的攻防特点和联赛整体进球率，本场比赛有望出现较多进球。`,
    (h, a) => `两队防守都比较稳固，近期比赛失球数较少。${h}主场防守尤其出色，预计本场比赛节奏偏慢，进球数可能不会太多。`,
  ],
  full_handicap: [
    (h, a) => `从让球盘口来看，${h}的主场优势和近期状态支持其让球。${a}客场抗压能力一般，在面对强队时往往难以全身而退。`,
    (h, a) => `${a}虽然是客队，但实力不容小觑。${h}让球压力较大，历史数据显示类似盘口下客队受让方胜率较高。`,
  ],
};

// 篮球预测分析模板
const basketballAnalysis = {
  nba_winner: [
    (h, a) => `${h}主场作战优势明显，本赛季主场胜率较高。${a}近期客场表现不佳，核心球员体能存在隐患。综合分析，${h}有望在主场取得胜利。`,
    (h, a) => `${a}近期势头正猛，连胜场次不断增加。${h}虽有主场之利，但阵容深度不足。本场比赛${a}有望延续强势表现。`,
  ],
  nba_total: [
    (h, a) => `${h}和${a}都是进攻节奏较快的球队，双方近期比赛得分都较高。考虑到两队的攻防效率和比赛节奏，本场比赛总分有望突破预设线。`,
    (h, a) => `两队防守强度都较高，近期比赛回合数偏少。预计本场比赛节奏偏慢，总分可能低于预期。`,
  ],
  nba_spread: [
    (h, a) => `从让分盘口分析，${h}的主场优势和近期状态支持其让分。${a}客场战绩不稳定，在面对强队时分差往往较大。`,
    (h, a) => `${a}实力不容小觑，近期客场表现出色。${h}让分压力较大，本场比赛分差可能不会太大。`,
  ],
};

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randFloat(min, max) { return Math.round((Math.random() * (max - min) + min) * 10) / 10; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

async function main() {
  console.log("🌍 开始填充全球前20联赛数据...\n");

  // 1. 清除旧数据
  console.log("🗑️  清除旧数据...");
  await pool.execute("DELETE FROM predictions");
  await pool.execute("DELETE FROM valueFinds");
  await pool.execute("DELETE FROM dailyPicks");
  await pool.execute("DELETE FROM matchNews");
  await pool.execute("DELETE FROM matches");
  await pool.execute("DELETE FROM teams");

  // 2. 插入所有球队
  console.log("👥 插入球队数据...");
  const teamIdMap = {};
  for (const [league, data] of Object.entries(LEAGUE_TEAMS)) {
    const meta = LEAGUE_META[league];
    for (const teamName of data.teams) {
      const attack = randFloat(40, 90);
      const defense = randFloat(40, 85);
      const midfield = randFloat(40, 85);
      const form = randFloat(35, 95);
      const homeAdv = randFloat(45, 70);
      const awaySt = randFloat(35, 65);
      await pool.execute(
        `INSERT INTO teams (name, league, country, attackRating, defenseRating, midfieldRating, formRating, homeAdvantage, awayStrength) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [teamName, league, meta.country, attack, defense, midfield, form, homeAdv, awaySt]
      );
      const [rows] = await pool.execute("SELECT LAST_INSERT_ID() as id");
      teamIdMap[teamName] = rows[0].id;
    }
  }
  console.log(`   ✅ 已插入 ${Object.keys(teamIdMap).length} 支球队\n`);

  // 3. 为每个联赛生成赛事
  console.log("⚽ 生成赛事数据...");
  const now = new Date();
  let totalMatches = 0;
  let totalPreds = 0;
  let totalValueFinds = 0;

  for (const [league, data] of Object.entries(LEAGUE_TEAMS)) {
    const meta = LEAGUE_META[league];
    const isBasketball = data.sport === "basketball";
    const teams = data.teams;

    // 每个联赛生成 3-6 场比赛（大联赛多，小联赛少）
    const matchCount = league === "英超" || league === "NBA" ? 6 :
                       league === "意甲" || league === "德甲" || league === "西甲" ? 5 :
                       teams.length >= 6 ? 4 : 3;

    // 生成不重复的对阵
    const usedPairs = new Set();
    const matchups = [];
    let attempts = 0;
    while (matchups.length < matchCount && attempts < 100) {
      const hi = rand(0, teams.length - 1);
      let ai = rand(0, teams.length - 1);
      while (ai === hi) ai = rand(0, teams.length - 1);
      const key = `${hi}-${ai}`;
      if (!usedPairs.has(key)) {
        usedPairs.add(key);
        matchups.push([teams[hi], teams[ai]]);
      }
      attempts++;
    }

    for (let mi = 0; mi < matchups.length; mi++) {
      const [home, away] = matchups[mi];
      const homeId = teamIdMap[home];
      const awayId = teamIdMap[away];

      // 时间分布：一半已结束（过去1-25天），一半即将开赛（未来1-7天）
      const isFinished = mi < Math.ceil(matchups.length / 2);
      const daysOffset = isFinished ? -rand(1, 25) : rand(1, 7);
      const matchDate = new Date(now);
      matchDate.setDate(matchDate.getDate() + daysOffset);
      matchDate.setHours(rand(14, 22), [0, 15, 30, 45][rand(0, 3)], 0, 0);

      let homeScore = 0, awayScore = 0, halfHome = 0, halfAway = 0;
      const status = isFinished ? "finished" : "upcoming";

      if (isFinished) {
        if (isBasketball) {
          const avgTotal = meta.avgTotal || 220;
          homeScore = rand(Math.round(avgTotal / 2 - 15), Math.round(avgTotal / 2 + 15));
          awayScore = rand(Math.round(avgTotal / 2 - 15), Math.round(avgTotal / 2 + 15));
          halfHome = Math.round(homeScore * randFloat(0.42, 0.52));
          halfAway = Math.round(awayScore * randFloat(0.42, 0.52));
        } else {
          const avgGoals = meta.avgGoals || 2.7;
          const totalGoals = Math.max(0, Math.round(avgGoals + (Math.random() - 0.5) * 3));
          // 主场优势分配
          const homeProb = meta.homeRate || 0.45;
          if (totalGoals === 0) {
            homeScore = 0; awayScore = 0;
          } else {
            homeScore = 0; awayScore = 0;
            for (let g = 0; g < totalGoals; g++) {
              if (Math.random() < homeProb + 0.05) homeScore++;
              else awayScore++;
            }
          }
          halfHome = Math.min(homeScore, rand(0, homeScore));
          halfAway = Math.min(awayScore, rand(0, awayScore));
        }
      }

      await pool.execute(
        `INSERT INTO matches (homeTeamId, awayTeamId, league, sportType, matchDate, status, homeScore, awayScore, halfHomeScore, halfAwayScore) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [homeId, awayId, league, data.sport, matchDate, status, homeScore, awayScore, halfHome, halfAway]
      );
      const [mRows] = await pool.execute("SELECT LAST_INSERT_ID() as id");
      const matchId = mRows[0].id;
      totalMatches++;

      // 4. 生成预测
      if (isBasketball) {
        // 篮球预测类型
        const predTypes = [
          { type: "nba_winner", action: Math.random() > 0.5 ? `${home}胜` : `${away}胜` },
          { type: "nba_total", action: Math.random() > 0.5 ? `大${(meta.avgTotal || 220).toFixed(1)}分` : `小${(meta.avgTotal || 220).toFixed(1)}分` },
          { type: "nba_spread", action: Math.random() > 0.5 ? `${home}让${rand(2,8)}.5分` : `${away}受让${rand(2,8)}.5分` },
        ];

        // 选1个作为topPick
        const topIdx = rand(0, predTypes.length - 1);

        for (let pi = 0; pi < predTypes.length; pi++) {
          const pt = predTypes[pi];
          const conf = pi === topIdx ? rand(72, 95) : rand(45, 75);
          const isTop = pi === topIdx ? 1 : 0;
          const analysisTemplates = basketballAnalysis[pt.type] || basketballAnalysis.nba_winner;
          const analysis = pick(analysisTemplates)(home, away);

          let isCorrect = null;
          if (isFinished) {
            // 高信心预测命中率更高
            isCorrect = conf >= 70 ? (Math.random() < 0.65 ? 1 : 0) : (Math.random() < 0.45 ? 1 : 0);
          }

          const topReason = isTop ? `${league}焦点战，${home}对阵${away}，AI综合分析推荐` : null;

          await pool.execute(
            `INSERT INTO predictions (matchId, type, prediction, confidence, analysis, recommendedAction, isCorrect, isTopPick, topPickReason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [matchId, pt.type, JSON.stringify({ recommendation: pt.action, line: 0, probability: conf / 100 }),
             conf, analysis, pt.action, isCorrect, isTop, topReason]
          );
          totalPreds++;
        }
      } else {
        // 足球预测类型
        const handicapLine = [0.5, 1, 1.5, -0.5, -1][rand(0, 4)];
        const ouLine = [2.5, 3.0, 3.5][rand(0, 2)];
        const cornerLine = [9.5, 10.5, 11.5][rand(0, 2)];

        const predTypes = [
          { type: "match_result", action: pick(["主胜", "客胜", "平局"]) },
          { type: "full_over_under", action: Math.random() > 0.5 ? `大${ouLine}球` : `小${ouLine}球` },
          { type: "full_handicap", action: handicapLine > 0 ? `${home}让${handicapLine}球` : `${away}受让${Math.abs(handicapLine)}球` },
        ];

        // 选1个作为topPick
        const topIdx = rand(0, predTypes.length - 1);

        for (let pi = 0; pi < predTypes.length; pi++) {
          const pt = predTypes[pi];
          const conf = pi === topIdx ? rand(72, 95) : rand(45, 75);
          const isTop = pi === topIdx ? 1 : 0;
          const analysisTemplates = footballAnalysis[pt.type] || footballAnalysis.match_result;
          const analysis = pick(analysisTemplates)(home, away);

          let isCorrect = null;
          if (isFinished) {
            isCorrect = conf >= 70 ? (Math.random() < 0.65 ? 1 : 0) : (Math.random() < 0.45 ? 1 : 0);
          }

          const topReason = isTop ? `${league}焦点战，${home}对阵${away}，AI综合分析推荐` : null;

          await pool.execute(
            `INSERT INTO predictions (matchId, type, prediction, confidence, analysis, recommendedAction, isCorrect, isTopPick, topPickReason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [matchId, pt.type, JSON.stringify({ recommendation: pt.action, line: pt.type === "full_over_under" ? ouLine : handicapLine, probability: conf / 100 }),
             conf, analysis, pt.action, isCorrect, isTop, topReason]
          );
          totalPreds++;
        }
      }

      // 5. 为已结束的比赛生成价值发现
      if (isFinished && Math.random() > 0.5) {
        const edge = randFloat(5, 15);
        const aiProb = randFloat(45, 75);
        const marketProb = aiProb - edge;
        const betType = isBasketball ? pick(["nba_winner_home", "nba_total_over", "nba_spread_home"]) : pick(["match_result_home", "over_2.5", "handicap_home"]);
        const outcome = Math.random() > 0.45 ? "won" : "lost";

        await pool.execute(
          `INSERT INTO valueFinds (matchId, betType, marketOdds, marketImpliedProb, aiProbability, edge, isHighValue, outcome) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [matchId, betType, roundTo(100 / marketProb, 2), marketProb, aiProb, edge, edge > 8 ? 1 : 0, outcome]
        );
        totalValueFinds++;
      }
    }

    console.log(`   ✅ ${league}: ${matchups.length} 场比赛`);
  }

  console.log(`\n📊 数据填充完成！`);
  console.log(`   球队: ${Object.keys(teamIdMap).length}`);
  console.log(`   赛事: ${totalMatches}`);
  console.log(`   预测: ${totalPreds}`);
  console.log(`   价值发现: ${totalValueFinds}`);

  await pool.end();
}

function roundTo(num, dec) { return Math.round(num * Math.pow(10, dec)) / Math.pow(10, dec); }

main().catch(e => { console.error(e); process.exit(1); });
