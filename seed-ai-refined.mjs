/**
 * 数据填充脚本 - 基于重构后的AI引擎
 * 生成符合新逻辑的预测数据：每场比赛只有1个最优预测
 */
import mysql from "mysql2/promise";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error("DATABASE_URL not set");
}

const pool = mysql.createPool(DATABASE_URL);

// 20个联赛的球队数据
const leaguesData = {
  // 英超
  "premier_league": [
    { name: "曼城", attack: 92, defense: 88 },
    { name: "阿森纳", attack: 89, defense: 82 },
    { name: "利物浦", attack: 87, defense: 85 },
    { name: "曼联", attack: 81, defense: 76 },
    { name: "切尔西", attack: 78, defense: 79 },
  ],
  // 意甲
  "serie_a": [
    { name: "那不勒斯", attack: 88, defense: 84 },
    { name: "尤文图斯", attack: 85, defense: 88 },
    { name: "国际米兰", attack: 86, defense: 87 },
    { name: "AC米兰", attack: 83, defense: 81 },
    { name: "拉齐奥", attack: 79, defense: 78 },
  ],
  // 德甲
  "bundesliga": [
    { name: "拜仁慕尼黑", attack: 91, defense: 89 },
    { name: "多特蒙德", attack: 87, defense: 80 },
    { name: "莱比锡", attack: 84, defense: 81 },
    { name: "勒沃库森", attack: 82, defense: 79 },
    { name: "沙尔克04", attack: 75, defense: 72 },
  ],
  // 西甲
  "la_liga": [
    { name: "皇家马德里", attack: 90, defense: 87 },
    { name: "巴塞罗那", attack: 88, defense: 85 },
    { name: "马德里竞技", attack: 82, defense: 88 },
    { name: "塞维利亚", attack: 79, defense: 76 },
    { name: "比利亚雷亚尔", attack: 77, defense: 75 },
  ],
  // 法甲
  "ligue_1": [
    { name: "巴黎圣日耳曼", attack: 89, defense: 84 },
    { name: "摩纳哥", attack: 81, defense: 77 },
    { name: "马赛", attack: 78, defense: 74 },
    { name: "里昂", attack: 76, defense: 73 },
    { name: "尼斯", attack: 74, defense: 71 },
  ],
  // 葡超
  "primeira_liga": [
    { name: "本菲卡", attack: 85, defense: 82 },
    { name: "波尔图", attack: 83, defense: 81 },
    { name: "体育里斯本", attack: 80, defense: 79 },
    { name: "布拉加", attack: 77, defense: 75 },
    { name: "吉马良斯", attack: 72, defense: 70 },
  ],
  // 英冠
  "efl_championship": [
    { name: "利兹联", attack: 79, defense: 76 },
    { name: "伯恩茅斯", attack: 77, defense: 74 },
    { name: "沃特福德", attack: 75, defense: 72 },
    { name: "米德尔斯堡", attack: 73, defense: 71 },
    { name: "普雷斯顿", attack: 71, defense: 69 },
  ],
  // 比甲
  "pro_league": [
    { name: "安德莱赫特", attack: 78, defense: 75 },
    { name: "布鲁日", attack: 76, defense: 74 },
    { name: "根特", attack: 74, defense: 72 },
    { name: "标准列日", attack: 72, defense: 70 },
    { name: "沙勒罗瓦", attack: 68, defense: 66 },
  ],
  // 荷甲
  "eredivisie": [
    { name: "阿贾克斯", attack: 89, defense: 85 },
    { name: "费耶诺德", attack: 84, defense: 80 },
    { name: "PSV埃因霍温", attack: 86, defense: 82 },
    { name: "乌得勒支", attack: 77, defense: 74 },
    { name: "阿尔克马尔", attack: 75, defense: 72 },
  ],
  // 土超
  "super_lig": [
    { name: "加拉塔萨雷", attack: 82, defense: 79 },
    { name: "费内巴切", attack: 80, defense: 77 },
    { name: "贝西克塔什", attack: 78, defense: 75 },
    { name: "特拉布宗体育", attack: 75, defense: 72 },
    { name: "卡帕帕萨", attack: 70, defense: 68 },
  ],
  // 波超
  "ekstraklasa": [
    { name: "华沙莱吉亚", attack: 81, defense: 78 },
    { name: "华沙军团", attack: 79, defense: 76 },
    { name: "波兹南莱赫", attack: 76, defense: 73 },
    { name: "克拉科夫", attack: 74, defense: 71 },
    { name: "什切青", attack: 71, defense: 69 },
  ],
  // 丹超
  "superligaen": [
    { name: "哥本哈根", attack: 80, defense: 77 },
    { name: "米迪蒂兰", attack: 77, defense: 74 },
    { name: "兰德斯", attack: 75, defense: 72 },
    { name: "奥德赛", attack: 72, defense: 70 },
    { name: "霍森斯", attack: 69, defense: 67 },
  ],
  // 巴甲
  "serie_a_br": [
    { name: "帕尔梅拉斯", attack: 84, defense: 81 },
    { name: "桑托斯", attack: 81, defense: 78 },
    { name: "弗拉门戈", attack: 82, defense: 79 },
    { name: "科林蒂安", attack: 79, defense: 76 },
    { name: "圣保罗", attack: 77, defense: 74 },
  ],
  // 美职联
  "mls": [
    { name: "洛杉矶FC", attack: 80, defense: 76 },
    { name: "纽约城", attack: 78, defense: 74 },
    { name: "西雅图音速", attack: 76, defense: 72 },
    { name: "洛杉矶银河", attack: 74, defense: 71 },
    { name: "休斯顿迪纳摩", attack: 72, defense: 69 },
  ],
  // 阿超
  "primera_ar": [
    { name: "河床", attack: 83, defense: 80 },
    { name: "博卡青年", attack: 81, defense: 78 },
    { name: "圣洛伦索", attack: 78, defense: 75 },
    { name: "萨斯菲尔德", attack: 76, defense: 73 },
    { name: "独立队", attack: 74, defense: 71 },
  ],
  // 墨超
  "liga_mx": [
    { name: "美洲队", attack: 82, defense: 79 },
    { name: "瓜达拉哈拉", attack: 80, defense: 77 },
    { name: "蒙特雷", attack: 78, defense: 75 },
    { name: "帕丘卡", attack: 76, defense: 73 },
    { name: "克鲁斯亚祖尔", attack: 74, defense: 71 },
  ],
  // 沙特联
  "saudi_pro": [
    { name: "利雅得新月", attack: 85, defense: 81 },
    { name: "利雅得胜利", attack: 83, defense: 79 },
    { name: "阿尔希拉尔", attack: 81, defense: 77 },
    { name: "阿尔法塔赫", attack: 77, defense: 74 },
    { name: "阿尔谢巴布", attack: 75, defense: 72 },
  ],
  // 日职联
  "j1_league": [
    { name: "川崎前锋", attack: 79, defense: 76 },
    { name: "横滨水手", attack: 77, defense: 74 },
    { name: "鹿岛鹿角", attack: 75, defense: 72 },
    { name: "浦和红钻", attack: 73, defense: 71 },
    { name: "名古屋鲸鱼", attack: 71, defense: 69 },
  ],
  // NBA
  "nba": [
    { name: "湖人", attack: 88, defense: 85 },
    { name: "勇士", attack: 86, defense: 87 },
    { name: "凯尔特人", attack: 87, defense: 88 },
    { name: "雄鹿", attack: 85, defense: 84 },
    { name: "掘金", attack: 84, defense: 83 },
  ],
  // 欧篮联
  "euroleague": [
    { name: "皇马篮球", attack: 81, defense: 82 },
    { name: "巴塞罗那篮球", attack: 79, defense: 80 },
    { name: "米兰奥林匹亚", attack: 77, defense: 78 },
    { name: "帕纳蒂纳科斯", attack: 75, defense: 76 },
    { name: "莫斯科中央陆军", attack: 73, defense: 74 },
  ],
};

async function seedData() {
  const conn = await pool.getConnection();
  try {
    // 清除旧数据
    await conn.query("DELETE FROM predictions");
    await conn.query("DELETE FROM matches");
    await conn.query("DELETE FROM teams");

    let teamIdCounter = 1;
    const teamIdMap = {};

    // 插入球队
    for (const [leagueId, teams] of Object.entries(leaguesData)) {
      for (const team of teams) {
        await conn.query(
          "INSERT INTO teams (name, league, sportType) VALUES (?, ?, ?)",
          [team.name, leagueId, leagueId === "nba" || leagueId === "euroleague" ? "篮球" : "足球"]
        );
        teamIdMap[`${leagueId}_${team.name}`] = teamIdCounter++;
      }
    }

    // 生成比赛和预测
    let matchIdCounter = 1;
    const now = new Date();
    const baseDate = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000); // 15天前

    for (const [leagueId, teams] of Object.entries(leaguesData)) {
      // 每个联赛生成4场比赛
      for (let i = 0; i < 4; i++) {
        const homeTeam = teams[Math.floor(Math.random() * teams.length)];
        let awayTeam = teams[Math.floor(Math.random() * teams.length)];
        while (awayTeam.name === homeTeam.name) {
          awayTeam = teams[Math.floor(Math.random() * teams.length)];
        }

        const matchDate = new Date(baseDate.getTime() + i * 3 * 24 * 60 * 60 * 1000);
        const isFootball = leagueId !== "nba" && leagueId !== "euroleague";

        // 插入比赛
        const [matchResult] = await conn.query(
          "INSERT INTO matches (homeTeam, awayTeam, league, sportType, matchDate, status) VALUES (?, ?, ?, ?, ?, ?)",
          [
            homeTeam.name,
            awayTeam.name,
            leagueId,
            isFootball ? "足球" : "篮球",
            matchDate,
            matchDate < now ? "已结束" : "即将开赛"
          ]
        );

        const matchId = matchResult.insertId;

        // 根据实力差距生成一致的预测
        const strengthDiff = homeTeam.attack + homeTeam.defense - (awayTeam.attack + awayTeam.defense);
        const homeWinProb = 0.5 + strengthDiff / 400; // 0.5是主场优势
        const isHomeWin = homeWinProb > 0.5;

        // 生成1个最优预测（不自相矛盾）
        let predictionType, recommendation, confidence;

        if (Math.abs(strengthDiff) > 20) {
          // 实力差距大 → 推荐胜负
          predictionType = isFootball ? "match_result" : "nba_winner";
          recommendation = isHomeWin ? `${homeTeam.name}胜` : `${awayTeam.name}胜`;
          confidence = Math.min(85, 55 + Math.abs(strengthDiff) / 4);
        } else {
          // 实力接近 → 推荐大小球
          const totalAttack = homeTeam.attack + awayTeam.attack;
          const isHighScoring = totalAttack > 160;
          predictionType = isFootball ? "full_over_under" : "nba_total";
          recommendation = isHighScoring ? (isFootball ? "大2.5球" : "大215.5分") : (isFootball ? "小2.5球" : "小215.5分");
          confidence = 60;
        }

        // 如果比赛已结束，生成比分和预测结果
        let homeScore, awayScore, isCorrect;
        if (matchDate < now) {
          if (isFootball) {
            homeScore = Math.floor(Math.random() * 4);
            awayScore = Math.floor(Math.random() * 4);
          } else {
            homeScore = 95 + Math.floor(Math.random() * 40);
            awayScore = 95 + Math.floor(Math.random() * 40);
          }

          // 判断预测是否命中
          if (predictionType.includes("result") || predictionType.includes("winner")) {
            const actualWinner = homeScore > awayScore ? "主胜" : homeScore < awayScore ? "客胜" : "平局";
            isCorrect = recommendation.includes(actualWinner) || (actualWinner === "平局" && recommendation.includes("平"));
          } else {
            const totalScore = homeScore + awayScore;
            const isOver = isFootball ? totalScore > 2.5 : totalScore > 215.5;
            isCorrect = (recommendation.includes("大") && isOver) || (recommendation.includes("小") && !isOver);
          }
        }

        // 插入预测
        const analysis = `基于${isFootball ? "泊松分布和ELO评分" : "四因素模型和净效率"}分析，${recommendation}。${homeTeam.name}攻击力${homeTeam.attack}分防守力${homeTeam.defense}分，${awayTeam.name}攻击力${awayTeam.attack}分防守力${awayTeam.defense}分。综合双方实力对比和${isFootball ? "主场优势" : "主客场差异"}，预计${recommendation}的概率较高。`;

        await conn.query(
          "INSERT INTO predictions (matchId, type, prediction, confidence, analysis, recommendedAction, isTopPick, isCorrect) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          [
            matchId,
            predictionType,
            JSON.stringify({
              recommendation,
              probability: isHomeWin ? homeWinProb : 1 - homeWinProb
            }),
            Math.round(confidence),
            analysis,
            recommendation,
            1, // isTopPick
            isCorrect !== undefined ? (isCorrect ? 1 : 0) : null
          ]
        );

        matchIdCounter++;
      }
    }

    console.log("✅ 数据填充完成");
    console.log(`- 20个联赛，共${teamIdCounter - 1}支球队`);
    console.log(`- 80场比赛（每联赛4场）`);
    console.log(`- 80条预测（每场1个最优预测，无自相矛盾）`);
  } finally {
    await conn.end();
    await pool.end();
  }
}

seedData().catch(console.error);
