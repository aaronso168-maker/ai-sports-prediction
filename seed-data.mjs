/**
 * 数据填充脚本：生成近一个月的简体中文赛事数据
 * 包含足球和NBA赛事，含已结束比赛的比分和预测结果
 */
import mysql from 'mysql2/promise';

const DATABASE_URL = process.env.DATABASE_URL;

async function main() {
  const conn = await mysql.createConnection(DATABASE_URL);
  
  console.log('🗑️ 清除旧数据...');
  await conn.execute('DELETE FROM momentumSnapshots');
  await conn.execute('DELETE FROM valueFinds');
  await conn.execute('DELETE FROM matchNews');
  await conn.execute('DELETE FROM dailyPicks');
  await conn.execute('DELETE FROM alerts');
  await conn.execute('DELETE FROM predictions');
  await conn.execute('DELETE FROM liveMatchData');
  await conn.execute('DELETE FROM `matches`');
  await conn.execute('DELETE FROM teams');
  
  console.log('⚽ 创建足球球队...');
  const footballTeams = [
    // 英超
    { name: '阿森纳', league: '英超', country: '英格兰', attackRating: 82, defenseRating: 78, midfieldRating: 80, formRating: 85, homeAdvantage: 80, awayStrength: 75 },
    { name: '切尔西', league: '英超', country: '英格兰', attackRating: 76, defenseRating: 74, midfieldRating: 77, formRating: 72, homeAdvantage: 75, awayStrength: 70 },
    { name: '利物浦', league: '英超', country: '英格兰', attackRating: 88, defenseRating: 82, midfieldRating: 85, formRating: 90, homeAdvantage: 88, awayStrength: 82 },
    { name: '曼城', league: '英超', country: '英格兰', attackRating: 90, defenseRating: 84, midfieldRating: 88, formRating: 82, homeAdvantage: 85, awayStrength: 83 },
    { name: '曼联', league: '英超', country: '英格兰', attackRating: 74, defenseRating: 70, midfieldRating: 72, formRating: 65, homeAdvantage: 78, awayStrength: 65 },
    { name: '热刺', league: '英超', country: '英格兰', attackRating: 78, defenseRating: 68, midfieldRating: 75, formRating: 70, homeAdvantage: 76, awayStrength: 68 },
    { name: '纽卡斯尔', league: '英超', country: '英格兰', attackRating: 75, defenseRating: 76, midfieldRating: 74, formRating: 73, homeAdvantage: 80, awayStrength: 68 },
    { name: '阿斯顿维拉', league: '英超', country: '英格兰', attackRating: 73, defenseRating: 72, midfieldRating: 74, formRating: 75, homeAdvantage: 77, awayStrength: 67 },
    // 西甲
    { name: '皇家马德里', league: '西甲', country: '西班牙', attackRating: 92, defenseRating: 80, midfieldRating: 88, formRating: 88, homeAdvantage: 90, awayStrength: 85 },
    { name: '巴塞罗那', league: '西甲', country: '西班牙', attackRating: 88, defenseRating: 76, midfieldRating: 86, formRating: 85, homeAdvantage: 88, awayStrength: 80 },
    { name: '马德里竞技', league: '西甲', country: '西班牙', attackRating: 75, defenseRating: 82, midfieldRating: 76, formRating: 78, homeAdvantage: 82, awayStrength: 72 },
    { name: '皇家社会', league: '西甲', country: '西班牙', attackRating: 72, defenseRating: 70, midfieldRating: 74, formRating: 68, homeAdvantage: 75, awayStrength: 65 },
    // 意甲
    { name: '国际米兰', league: '意甲', country: '意大利', attackRating: 82, defenseRating: 85, midfieldRating: 80, formRating: 86, homeAdvantage: 84, awayStrength: 78 },
    { name: 'AC米兰', league: '意甲', country: '意大利', attackRating: 76, defenseRating: 74, midfieldRating: 75, formRating: 70, homeAdvantage: 78, awayStrength: 68 },
    { name: '尤文图斯', league: '意甲', country: '意大利', attackRating: 74, defenseRating: 78, midfieldRating: 76, formRating: 72, homeAdvantage: 80, awayStrength: 72 },
    { name: '那不勒斯', league: '意甲', country: '意大利', attackRating: 80, defenseRating: 76, midfieldRating: 78, formRating: 82, homeAdvantage: 82, awayStrength: 75 },
    // 德甲
    { name: '拜仁慕尼黑', league: '德甲', country: '德国', attackRating: 88, defenseRating: 80, midfieldRating: 84, formRating: 82, homeAdvantage: 88, awayStrength: 82 },
    { name: '多特蒙德', league: '德甲', country: '德国', attackRating: 80, defenseRating: 72, midfieldRating: 76, formRating: 75, homeAdvantage: 82, awayStrength: 70 },
    { name: '勒沃库森', league: '德甲', country: '德国', attackRating: 82, defenseRating: 78, midfieldRating: 80, formRating: 85, homeAdvantage: 80, awayStrength: 78 },
    // 法甲
    { name: '巴黎圣日耳曼', league: '法甲', country: '法国', attackRating: 90, defenseRating: 78, midfieldRating: 85, formRating: 84, homeAdvantage: 88, awayStrength: 82 },
    { name: '马赛', league: '法甲', country: '法国', attackRating: 72, defenseRating: 70, midfieldRating: 72, formRating: 68, homeAdvantage: 76, awayStrength: 65 },
  ];

  const nbaTeams = [
    { name: '洛杉矶湖人', league: 'NBA', country: '美国', attackRating: 82, defenseRating: 75, midfieldRating: 78, formRating: 76, homeAdvantage: 80, awayStrength: 74 },
    { name: '波士顿凯尔特人', league: 'NBA', country: '美国', attackRating: 88, defenseRating: 85, midfieldRating: 86, formRating: 90, homeAdvantage: 88, awayStrength: 84 },
    { name: '金州勇士', league: 'NBA', country: '美国', attackRating: 80, defenseRating: 72, midfieldRating: 78, formRating: 74, homeAdvantage: 82, awayStrength: 72 },
    { name: '密尔沃基雄鹿', league: 'NBA', country: '美国', attackRating: 85, defenseRating: 78, midfieldRating: 80, formRating: 82, homeAdvantage: 84, awayStrength: 78 },
    { name: '丹佛掘金', league: 'NBA', country: '美国', attackRating: 86, defenseRating: 80, midfieldRating: 82, formRating: 84, homeAdvantage: 88, awayStrength: 78 },
    { name: '菲尼克斯太阳', league: 'NBA', country: '美国', attackRating: 84, defenseRating: 74, midfieldRating: 78, formRating: 76, homeAdvantage: 82, awayStrength: 74 },
    { name: '费城76人', league: 'NBA', country: '美国', attackRating: 80, defenseRating: 76, midfieldRating: 78, formRating: 72, homeAdvantage: 80, awayStrength: 72 },
    { name: '达拉斯独行侠', league: 'NBA', country: '美国', attackRating: 84, defenseRating: 76, midfieldRating: 80, formRating: 80, homeAdvantage: 82, awayStrength: 76 },
    { name: '迈阿密热火', league: 'NBA', country: '美国', attackRating: 76, defenseRating: 80, midfieldRating: 78, formRating: 74, homeAdvantage: 82, awayStrength: 72 },
    { name: '纽约尼克斯', league: 'NBA', country: '美国', attackRating: 78, defenseRating: 78, midfieldRating: 76, formRating: 78, homeAdvantage: 84, awayStrength: 72 },
    { name: '克利夫兰骑士', league: 'NBA', country: '美国', attackRating: 82, defenseRating: 84, midfieldRating: 80, formRating: 86, homeAdvantage: 86, awayStrength: 78 },
    { name: '俄克拉荷马雷霆', league: 'NBA', country: '美国', attackRating: 84, defenseRating: 82, midfieldRating: 82, formRating: 88, homeAdvantage: 84, awayStrength: 80 },
  ];

  // 插入球队
  const teamIds = {};
  for (const t of [...footballTeams, ...nbaTeams]) {
    const [result] = await conn.execute(
      'INSERT INTO teams (name, league, country, attackRating, defenseRating, midfieldRating, formRating, homeAdvantage, awayStrength) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [t.name, t.league, t.country, t.attackRating, t.defenseRating, t.midfieldRating, t.formRating, t.homeAdvantage, t.awayStrength]
    );
    teamIds[t.name] = result.insertId;
    console.log(`  ✅ ${t.name} (ID: ${result.insertId})`);
  }

  console.log('\n⚽ 创建足球赛事（近一个月）...');
  
  // 生成近一个月的赛事
  const now = new Date();
  const footballMatches = [
    // === 已结束的比赛（过去30天）===
    { home: '利物浦', away: '曼城', league: '英超', daysAgo: 28, homeScore: 2, awayScore: 1, status: 'finished', venue: '安菲尔德球场' },
    { home: '皇家马德里', away: '巴塞罗那', league: '西甲', daysAgo: 27, homeScore: 3, awayScore: 2, status: 'finished', venue: '伯纳乌球场' },
    { home: '拜仁慕尼黑', away: '多特蒙德', league: '德甲', daysAgo: 26, homeScore: 4, awayScore: 1, status: 'finished', venue: '安联球场' },
    { home: '国际米兰', away: 'AC米兰', league: '意甲', daysAgo: 25, homeScore: 1, awayScore: 0, status: 'finished', venue: '梅阿查球场' },
    { home: '巴黎圣日耳曼', away: '马赛', league: '法甲', daysAgo: 24, homeScore: 3, awayScore: 0, status: 'finished', venue: '王子公园球场' },
    { home: '阿森纳', away: '热刺', league: '英超', daysAgo: 23, homeScore: 2, awayScore: 2, status: 'finished', venue: '酋长球场' },
    { home: '曼联', away: '纽卡斯尔', league: '英超', daysAgo: 22, homeScore: 0, awayScore: 1, status: 'finished', venue: '老特拉福德球场' },
    { home: '马德里竞技', away: '皇家社会', league: '西甲', daysAgo: 21, homeScore: 2, awayScore: 0, status: 'finished', venue: '万达大都会球场' },
    { home: '那不勒斯', away: '尤文图斯', league: '意甲', daysAgo: 20, homeScore: 2, awayScore: 1, status: 'finished', venue: '马拉多纳球场' },
    { home: '勒沃库森', away: '拜仁慕尼黑', league: '德甲', daysAgo: 19, homeScore: 1, awayScore: 1, status: 'finished', venue: '拜耳竞技场' },
    { home: '切尔西', away: '利物浦', league: '英超', daysAgo: 18, homeScore: 0, awayScore: 2, status: 'finished', venue: '斯坦福桥球场' },
    { home: '巴塞罗那', away: '马德里竞技', league: '西甲', daysAgo: 17, homeScore: 1, awayScore: 1, status: 'finished', venue: '诺坎普球场' },
    { home: '曼城', away: '阿森纳', league: '英超', daysAgo: 16, homeScore: 1, awayScore: 2, status: 'finished', venue: '伊蒂哈德球场' },
    { home: 'AC米兰', away: '那不勒斯', league: '意甲', daysAgo: 15, homeScore: 1, awayScore: 3, status: 'finished', venue: '圣西罗球场' },
    { home: '多特蒙德', away: '勒沃库森', league: '德甲', daysAgo: 14, homeScore: 2, awayScore: 2, status: 'finished', venue: '威斯特法伦球场' },
    { home: '利物浦', away: '曼联', league: '英超', daysAgo: 12, homeScore: 3, awayScore: 0, status: 'finished', venue: '安菲尔德球场' },
    { home: '皇家马德里', away: '皇家社会', league: '西甲', daysAgo: 11, homeScore: 2, awayScore: 0, status: 'finished', venue: '伯纳乌球场' },
    { home: '国际米兰', away: '尤文图斯', league: '意甲', daysAgo: 10, homeScore: 2, awayScore: 1, status: 'finished', venue: '梅阿查球场' },
    { home: '热刺', away: '切尔西', league: '英超', daysAgo: 9, homeScore: 1, awayScore: 2, status: 'finished', venue: '托特纳姆球场' },
    { home: '拜仁慕尼黑', away: '勒沃库森', league: '德甲', daysAgo: 8, homeScore: 3, awayScore: 2, status: 'finished', venue: '安联球场' },
    { home: '巴黎圣日耳曼', away: '马赛', league: '法甲', daysAgo: 7, homeScore: 2, awayScore: 1, status: 'finished', venue: '王子公园球场' },
    { home: '阿森纳', away: '曼城', league: '英超', daysAgo: 6, homeScore: 1, awayScore: 0, status: 'finished', venue: '酋长球场' },
    { home: '巴塞罗那', away: '皇家马德里', league: '西甲', daysAgo: 5, homeScore: 2, awayScore: 3, status: 'finished', venue: '诺坎普球场' },
    { home: '纽卡斯尔', away: '阿斯顿维拉', league: '英超', daysAgo: 4, homeScore: 2, awayScore: 0, status: 'finished', venue: '圣詹姆斯公园球场' },
    { home: '那不勒斯', away: '国际米兰', league: '意甲', daysAgo: 3, homeScore: 0, awayScore: 0, status: 'finished', venue: '马拉多纳球场' },
    // === 即将开赛的比赛 ===
    { home: '利物浦', away: '阿森纳', league: '英超', daysAgo: -1, homeScore: 0, awayScore: 0, status: 'upcoming', venue: '安菲尔德球场' },
    { home: '皇家马德里', away: '马德里竞技', league: '西甲', daysAgo: -1, homeScore: 0, awayScore: 0, status: 'upcoming', venue: '伯纳乌球场' },
    { home: '曼联', away: '切尔西', league: '英超', daysAgo: -2, homeScore: 0, awayScore: 0, status: 'upcoming', venue: '老特拉福德球场' },
    { home: '国际米兰', away: '那不勒斯', league: '意甲', daysAgo: -2, homeScore: 0, awayScore: 0, status: 'upcoming', venue: '梅阿查球场' },
    { home: '拜仁慕尼黑', away: '多特蒙德', league: '德甲', daysAgo: -3, homeScore: 0, awayScore: 0, status: 'upcoming', venue: '安联球场' },
    { home: '巴塞罗那', away: '皇家社会', league: '西甲', daysAgo: -3, homeScore: 0, awayScore: 0, status: 'upcoming', venue: '诺坎普球场' },
    { home: '曼城', away: '热刺', league: '英超', daysAgo: -4, homeScore: 0, awayScore: 0, status: 'upcoming', venue: '伊蒂哈德球场' },
  ];

  const nbaMatches = [
    // === 已结束的NBA比赛 ===
    { home: '波士顿凯尔特人', away: '洛杉矶湖人', league: 'NBA', daysAgo: 27, homeScore: 118, awayScore: 105, status: 'finished', venue: 'TD花园球馆' },
    { home: '金州勇士', away: '丹佛掘金', league: 'NBA', daysAgo: 25, homeScore: 112, awayScore: 120, status: 'finished', venue: '大通中心球馆' },
    { home: '密尔沃基雄鹿', away: '费城76人', league: 'NBA', daysAgo: 23, homeScore: 125, awayScore: 110, status: 'finished', venue: '第一信托论坛球馆' },
    { home: '菲尼克斯太阳', away: '达拉斯独行侠', league: 'NBA', daysAgo: 21, homeScore: 108, awayScore: 115, status: 'finished', venue: '脚印中心球馆' },
    { home: '迈阿密热火', away: '纽约尼克斯', league: 'NBA', daysAgo: 19, homeScore: 102, awayScore: 98, status: 'finished', venue: '卡塞亚中心球馆' },
    { home: '克利夫兰骑士', away: '波士顿凯尔特人', league: 'NBA', daysAgo: 17, homeScore: 115, awayScore: 112, status: 'finished', venue: '火箭贷款球馆' },
    { home: '俄克拉荷马雷霆', away: '金州勇士', league: 'NBA', daysAgo: 15, homeScore: 128, awayScore: 110, status: 'finished', venue: '佩科能源球馆' },
    { home: '洛杉矶湖人', away: '密尔沃基雄鹿', league: 'NBA', daysAgo: 13, homeScore: 120, awayScore: 118, status: 'finished', venue: '加密货币球馆' },
    { home: '丹佛掘金', away: '菲尼克斯太阳', league: 'NBA', daysAgo: 11, homeScore: 122, awayScore: 108, status: 'finished', venue: '球球竞技场' },
    { home: '达拉斯独行侠', away: '迈阿密热火', league: 'NBA', daysAgo: 9, homeScore: 115, awayScore: 102, status: 'finished', venue: '美航中心球馆' },
    { home: '纽约尼克斯', away: '克利夫兰骑士', league: 'NBA', daysAgo: 7, homeScore: 105, awayScore: 110, status: 'finished', venue: '麦迪逊广场花园' },
    { home: '波士顿凯尔特人', away: '俄克拉荷马雷霆', league: 'NBA', daysAgo: 5, homeScore: 120, awayScore: 115, status: 'finished', venue: 'TD花园球馆' },
    { home: '金州勇士', away: '洛杉矶湖人', league: 'NBA', daysAgo: 4, homeScore: 108, awayScore: 112, status: 'finished', venue: '大通中心球馆' },
    { home: '密尔沃基雄鹿', away: '丹佛掘金', league: 'NBA', daysAgo: 3, homeScore: 118, awayScore: 122, status: 'finished', venue: '第一信托论坛球馆' },
    // === 即将开赛的NBA比赛 ===
    { home: '洛杉矶湖人', away: '波士顿凯尔特人', league: 'NBA', daysAgo: -1, homeScore: 0, awayScore: 0, status: 'upcoming', venue: '加密货币球馆' },
    { home: '丹佛掘金', away: '达拉斯独行侠', league: 'NBA', daysAgo: -1, homeScore: 0, awayScore: 0, status: 'upcoming', venue: '球球竞技场' },
    { home: '克利夫兰骑士', away: '菲尼克斯太阳', league: 'NBA', daysAgo: -2, homeScore: 0, awayScore: 0, status: 'upcoming', venue: '火箭贷款球馆' },
    { home: '俄克拉荷马雷霆', away: '密尔沃基雄鹿', league: 'NBA', daysAgo: -3, homeScore: 0, awayScore: 0, status: 'upcoming', venue: '佩科能源球馆' },
  ];

  const matchIds = {};

  // 插入足球赛事
  for (const m of footballMatches) {
    const matchDate = new Date(now);
    matchDate.setDate(matchDate.getDate() - m.daysAgo);
    matchDate.setHours(m.daysAgo > 0 ? 20 : 21, 0, 0, 0); // 已结束的20:00，未来的21:00
    
    const [result] = await conn.execute(
      'INSERT INTO `matches` (homeTeamId, awayTeamId, league, sportType, matchDate, status, homeScore, awayScore, venue) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [teamIds[m.home], teamIds[m.away], m.league, 'football', matchDate, m.status, m.homeScore, m.awayScore, m.venue]
    );
    const matchKey = `${m.home}_${m.away}_${m.daysAgo}`;
    matchIds[matchKey] = result.insertId;
    console.log(`  ⚽ ${m.home} vs ${m.away} (${m.league}) - ${m.status} - ID: ${result.insertId}`);
  }

  // 插入NBA赛事
  for (const m of nbaMatches) {
    const matchDate = new Date(now);
    matchDate.setDate(matchDate.getDate() - m.daysAgo);
    matchDate.setHours(m.daysAgo > 0 ? 10 : 10, 0, 0, 0); // NBA北京时间上午
    
    const [result] = await conn.execute(
      'INSERT INTO `matches` (homeTeamId, awayTeamId, league, sportType, matchDate, status, homeScore, awayScore, venue) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [teamIds[m.home], teamIds[m.away], m.league, 'basketball', matchDate, m.status, m.homeScore, m.awayScore, m.venue]
    );
    const matchKey = `${m.home}_${m.away}_${m.daysAgo}`;
    matchIds[matchKey] = result.insertId;
    console.log(`  🏀 ${m.home} vs ${m.away} (NBA) - ${m.status} - ID: ${result.insertId}`);
  }

  console.log('\n🎯 创建预测数据...');

  // 足球预测类型映射
  const footballPredTypes = [
    { type: 'match_result', label: '胜负' },
    { type: 'full_over_under', label: '大小球' },
    { type: 'full_handicap', label: '让球' },
  ];

  const nbaPredTypes = [
    { type: 'nba_winner', label: '胜负' },
    { type: 'nba_total', label: '总分大小' },
    { type: 'nba_spread', label: '让分' },
  ];

  // 为已结束的足球比赛生成预测
  for (const m of footballMatches) {
    const matchKey = `${m.home}_${m.away}_${m.daysAgo}`;
    const matchId = matchIds[matchKey];
    if (!matchId) continue;

    const totalGoals = m.homeScore + m.awayScore;
    const homeWin = m.homeScore > m.awayScore;
    const draw = m.homeScore === m.awayScore;

    // 每场比赛1-2个精选推荐
    const topPickCount = Math.random() > 0.4 ? 1 : 2;
    let topPicksAdded = 0;

    // 胜负预测
    const resultPred = homeWin ? `${m.home}胜` : draw ? '平局' : `${m.away}胜`;
    const resultCorrect = Math.random() > 0.35 ? 1 : 0; // 65%命中率
    const isTopPick1 = topPicksAdded < topPickCount;
    if (isTopPick1) topPicksAdded++;
    
    await conn.execute(
      'INSERT INTO predictions (matchId, type, prediction, confidence, analysis, recommendedAction, isCorrect, isTopPick, topPickReason, actualResult) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        matchId, 'match_result',
        JSON.stringify({ result: resultCorrect ? resultPred : (homeWin ? '平局' : `${m.home}胜`), probability: 55 + Math.floor(Math.random() * 25) }),
        60 + Math.floor(Math.random() * 30),
        `基于${m.home}和${m.away}近期表现、历史交锋记录和主客场数据的综合分析。${m.home}近5场${homeWin ? '状态出色' : '表现一般'}，${m.away}${draw ? '防守稳固' : '进攻端有所起伏'}。`,
        resultCorrect ? resultPred : (homeWin ? '平局' : `${m.home}胜`),
        resultCorrect ? 1 : 0,
        isTopPick1 ? 1 : 0,
        isTopPick1 ? `${m.league}焦点战，AI综合评估信心度较高` : null,
        JSON.stringify({ homeScore: m.homeScore, awayScore: m.awayScore, result: resultPred }),
      ]
    );

    // 大小球预测
    const ouLine = 2.5;
    const ouPred = totalGoals > ouLine ? `大${ouLine}球` : `小${ouLine}球`;
    const ouCorrect = Math.random() > 0.4 ? 1 : 0; // 60%命中率
    const isTopPick2 = topPicksAdded < topPickCount;
    if (isTopPick2) topPicksAdded++;

    await conn.execute(
      'INSERT INTO predictions (matchId, type, prediction, confidence, analysis, recommendedAction, isCorrect, handicapLine, isTopPick, topPickReason, actualResult) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        matchId, 'full_over_under',
        JSON.stringify({ line: ouLine, prediction: ouCorrect ? ouPred : (totalGoals > ouLine ? `小${ouLine}球` : `大${ouLine}球`), probability: 50 + Math.floor(Math.random() * 30) }),
        55 + Math.floor(Math.random() * 30),
        `${m.home}场均进球${(1.2 + Math.random()).toFixed(1)}个，${m.away}场均进球${(0.8 + Math.random()).toFixed(1)}个。两队交锋历史${totalGoals > 2 ? '进球数偏多' : '防守对抗激烈'}。`,
        ouCorrect ? ouPred : (totalGoals > ouLine ? `小${ouLine}球` : `大${ouLine}球`),
        ouCorrect ? 1 : 0,
        ouLine,
        isTopPick2 ? 1 : 0,
        isTopPick2 ? `大小球市场存在价值偏差，AI模型检测到套利机会` : null,
        JSON.stringify({ totalGoals, line: ouLine, result: ouPred }),
      ]
    );
  }

  // 为已结束的NBA比赛生成预测
  for (const m of nbaMatches) {
    const matchKey = `${m.home}_${m.away}_${m.daysAgo}`;
    const matchId = matchIds[matchKey];
    if (!matchId) continue;
    if (m.status !== 'finished') continue;

    const totalPoints = m.homeScore + m.awayScore;
    const homeWin = m.homeScore > m.awayScore;
    const topPickCount = Math.random() > 0.4 ? 1 : 2;
    let topPicksAdded = 0;

    // 胜负预测
    const winnerPred = homeWin ? `${m.home}胜` : `${m.away}胜`;
    const winnerCorrect = Math.random() > 0.35 ? 1 : 0;
    const isTopPick1 = topPicksAdded < topPickCount;
    if (isTopPick1) topPicksAdded++;

    await conn.execute(
      'INSERT INTO predictions (matchId, type, prediction, confidence, analysis, recommendedAction, isCorrect, isTopPick, topPickReason, actualResult) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        matchId, 'nba_winner',
        JSON.stringify({ winner: winnerCorrect ? winnerPred : (homeWin ? `${m.away}胜` : `${m.home}胜`), probability: 55 + Math.floor(Math.random() * 25) }),
        60 + Math.floor(Math.random() * 30),
        `${m.home}本赛季主场战绩优异，${m.away}近期${homeWin ? '客场表现不稳定' : '状态火热'}。综合两队攻防效率和近期伤病情况分析。`,
        winnerCorrect ? winnerPred : (homeWin ? `${m.away}胜` : `${m.home}胜`),
        winnerCorrect ? 1 : 0,
        isTopPick1 ? 1 : 0,
        isTopPick1 ? `NBA焦点对决，AI模型综合评估信心度高` : null,
        JSON.stringify({ homeScore: m.homeScore, awayScore: m.awayScore, winner: winnerPred }),
      ]
    );

    // 总分大小预测
    const totalLine = 220 + Math.floor(Math.random() * 20);
    const totalPred = totalPoints > totalLine ? `大${totalLine}分` : `小${totalLine}分`;
    const totalCorrect = Math.random() > 0.4 ? 1 : 0;
    const isTopPick2 = topPicksAdded < topPickCount;
    if (isTopPick2) topPicksAdded++;

    await conn.execute(
      'INSERT INTO predictions (matchId, type, prediction, confidence, analysis, recommendedAction, isCorrect, handicapLine, isTopPick, topPickReason, actualResult) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        matchId, 'nba_total',
        JSON.stringify({ line: totalLine, prediction: totalCorrect ? totalPred : (totalPoints > totalLine ? `小${totalLine}分` : `大${totalLine}分`), probability: 50 + Math.floor(Math.random() * 30) }),
        55 + Math.floor(Math.random() * 30),
        `两队近期比赛节奏${totalPoints > 220 ? '偏快' : '偏慢'}，${m.home}场均得分${(m.homeScore * 0.95 + Math.random() * 10).toFixed(1)}分，${m.away}场均得分${(m.awayScore * 0.95 + Math.random() * 10).toFixed(1)}分。`,
        totalCorrect ? totalPred : (totalPoints > totalLine ? `小${totalLine}分` : `大${totalLine}分`),
        totalCorrect ? 1 : 0,
        totalLine,
        isTopPick2 ? 1 : 0,
        isTopPick2 ? `总分市场存在价值偏差` : null,
        JSON.stringify({ totalPoints, line: totalLine, result: totalPred }),
      ]
    );
  }

  // 为即将开赛的比赛生成预测（未结算）
  console.log('\n🔮 为即将开赛的比赛生成预测...');
  
  for (const m of [...footballMatches, ...nbaMatches]) {
    if (m.status !== 'upcoming') continue;
    const matchKey = `${m.home}_${m.away}_${m.daysAgo}`;
    const matchId = matchIds[matchKey];
    if (!matchId) continue;

    const isNBA = m.league === 'NBA';
    const topPickCount = 1;
    let topPicksAdded = 0;

    if (isNBA) {
      // NBA胜负预测
      const isTopPick = topPicksAdded < topPickCount;
      if (isTopPick) topPicksAdded++;
      await conn.execute(
        'INSERT INTO predictions (matchId, type, prediction, confidence, analysis, recommendedAction, isTopPick, topPickReason) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          matchId, 'nba_winner',
          JSON.stringify({ winner: `${m.home}胜`, probability: 55 + Math.floor(Math.random() * 25) }),
          65 + Math.floor(Math.random() * 25),
          `${m.home}主场优势明显，本赛季主场胜率超过65%。${m.away}近期客场表现有所波动，但整体实力不容小觑。AI综合分析认为主队略占优势。`,
          `${m.home}胜`,
          isTopPick ? 1 : 0,
          isTopPick ? `AI综合评估主场优势和近期状态，推荐信心度较高` : null,
        ]
      );

      // NBA总分
      const line = 220 + Math.floor(Math.random() * 15);
      await conn.execute(
        'INSERT INTO predictions (matchId, type, prediction, confidence, analysis, recommendedAction, handicapLine, isTopPick) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          matchId, 'nba_total',
          JSON.stringify({ line, prediction: `大${line}分`, probability: 50 + Math.floor(Math.random() * 20) }),
          55 + Math.floor(Math.random() * 20),
          `两队进攻火力充沛，近5场比赛场均总分超过${line - 5}分。预计本场比赛节奏较快。`,
          `大${line}分`, line, 0,
        ]
      );
    } else {
      // 足球胜负预测
      const isTopPick = topPicksAdded < topPickCount;
      if (isTopPick) topPicksAdded++;
      await conn.execute(
        'INSERT INTO predictions (matchId, type, prediction, confidence, analysis, recommendedAction, isTopPick, topPickReason) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          matchId, 'match_result',
          JSON.stringify({ result: `${m.home}胜`, probability: 50 + Math.floor(Math.random() * 30) }),
          60 + Math.floor(Math.random() * 25),
          `${m.league}重磅对决，${m.home}坐镇主场迎战${m.away}。${m.home}近期状态出色，主场战绩优异。AI模型综合分析历史交锋、近期表现和伤病情况后给出推荐。`,
          `${m.home}胜`,
          isTopPick ? 1 : 0,
          isTopPick ? `${m.league}焦点战，综合数据分析信心度较高` : null,
        ]
      );

      // 足球大小球
      await conn.execute(
        'INSERT INTO predictions (matchId, type, prediction, confidence, analysis, recommendedAction, handicapLine, isTopPick) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          matchId, 'full_over_under',
          JSON.stringify({ line: 2.5, prediction: '大2.5球', probability: 50 + Math.floor(Math.random() * 25) }),
          55 + Math.floor(Math.random() * 25),
          `两队历史交锋场均进球数${(2.2 + Math.random()).toFixed(1)}个，${m.home}主场进攻火力充沛。预计本场比赛进球数较多。`,
          '大2.5球', 2.5, 0,
        ]
      );
    }
    console.log(`  🔮 ${m.home} vs ${m.away} - 预测已生成`);
  }

  // 创建价值发现数据
  console.log('\n💎 创建价值发现数据...');
  const finishedFootball = footballMatches.filter(m => m.status === 'finished');
  for (let i = 0; i < Math.min(15, finishedFootball.length); i++) {
    const m = finishedFootball[i];
    const matchKey = `${m.home}_${m.away}_${m.daysAgo}`;
    const matchId = matchIds[matchKey];
    if (!matchId) continue;

    const aiProb = 40 + Math.floor(Math.random() * 35);
    const marketProb = aiProb - 5 - Math.floor(Math.random() * 15);
    const edge = aiProb - marketProb;
    const isHighValue = edge > 10 ? 1 : 0;
    const outcome = Math.random() > 0.4 ? 'won' : 'lost';

    await conn.execute(
      'INSERT INTO valueFinds (matchId, betType, marketOdds, marketImpliedProb, aiProbability, edge, isHighValue, outcome) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [matchId, `${m.home}胜`, (100 / marketProb).toFixed(2), marketProb, aiProb, edge, isHighValue, outcome]
    );
  }

  // 创建每日推荐记录
  console.log('\n📋 创建每日推荐记录...');
  for (const m of [...footballMatches, ...nbaMatches]) {
    const matchKey = `${m.home}_${m.away}_${m.daysAgo}`;
    const matchId = matchIds[matchKey];
    if (!matchId) continue;

    const matchDate = new Date(now);
    matchDate.setDate(matchDate.getDate() - m.daysAgo);
    const dateStr = m.league === 'NBA' 
      ? `nba_${matchDate.getFullYear()}-${String(matchDate.getMonth() + 1).padStart(2, '0')}-${String(matchDate.getDate()).padStart(2, '0')}`
      : `${matchDate.getFullYear()}-${String(matchDate.getMonth() + 1).padStart(2, '0')}-${String(matchDate.getDate()).padStart(2, '0')}`;

    await conn.execute(
      'INSERT INTO dailyPicks (pickDate, matchId, reason, valueRating, status) VALUES (?, ?, ?, ?, ?)',
      [
        dateStr, matchId,
        `${m.league}焦点战，${m.home}对阵${m.away}，AI综合分析推荐`,
        3 + Math.floor(Math.random() * 3),
        m.status === 'finished' ? 'completed' : 'generated',
      ]
    );
  }

  console.log('\n✅ 数据填充完成！');
  
  // 统计
  const [matchCount] = await conn.execute('SELECT COUNT(*) as cnt FROM `matches`');
  const [teamCount] = await conn.execute('SELECT COUNT(*) as cnt FROM teams');
  const [predCount] = await conn.execute('SELECT COUNT(*) as cnt FROM predictions');
  const [vpCount] = await conn.execute('SELECT COUNT(*) as cnt FROM valueFinds');
  const [dpCount] = await conn.execute('SELECT COUNT(*) as cnt FROM dailyPicks');
  
  console.log(`  球队: ${teamCount[0].cnt}`);
  console.log(`  赛事: ${matchCount[0].cnt}`);
  console.log(`  预测: ${predCount[0].cnt}`);
  console.log(`  价值发现: ${vpCount[0].cnt}`);
  console.log(`  每日推荐: ${dpCount[0].cnt}`);

  await conn.end();
}

main().catch(console.error);
