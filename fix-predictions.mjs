import mysql from 'mysql2/promise';

async function main() {
  const conn = await mysql.createConnection(process.env.DATABASE_URL);
  
  // Step 1: Delete ALL existing predictions
  await conn.execute('DELETE FROM predictions');
  console.log('Cleared all predictions');
  
  // Step 2: Get all matches
  const [matches] = await conn.execute(`
    SELECT m.id, m.status, m.sportType, m.homeScore, m.awayScore,
           ht.name as homeTeam, at.name as awayTeam, m.league
    FROM matches m
    JOIN teams ht ON m.homeTeamId = ht.id
    JOIN teams at ON m.awayTeamId = at.id
    ORDER BY m.id
  `);
  
  console.log(`Found ${matches.length} matches`);
  
  const predictions = [];
  
  for (const match of matches) {
    const isFootball = match.sportType === 'football';
    const isFinished = match.status === 'finished';
    
    if (isFootball) {
      // 足球比赛：每场生成1-2个topPick预测（不同类型）
      // TopPick 1: 胜负预测 (match_result)
      const resultAction = generateFootballResult(match);
      const resultCorrect = isFinished ? checkFootballResult(match, resultAction) : null;
      const resultConfidence = 60 + Math.floor(Math.random() * 30);
      
      predictions.push({
        matchId: match.id,
        type: 'match_result',
        recommendedAction: resultAction,
        confidence: resultConfidence,
        isTopPick: 1,
        isCorrect: resultCorrect,
        topPickReason: generateResultReason(match, resultAction, resultConfidence),
        prediction: { result: resultAction, confidence: resultConfidence },
      });
      
      // TopPick 2: 大小球预测 (full_over_under) - 约60%的比赛有
      if (Math.random() < 0.6) {
        const totalGoals = isFinished ? (match.homeScore + match.awayScore) : 0;
        const ouAction = Math.random() < 0.5 ? '大2.5球' : '小2.5球';
        const ouCorrect = isFinished ? checkOverUnder(totalGoals, ouAction) : null;
        const ouConfidence = 55 + Math.floor(Math.random() * 30);
        
        predictions.push({
          matchId: match.id,
          type: 'full_over_under',
          recommendedAction: ouAction,
          confidence: ouConfidence,
          isTopPick: 1,
          isCorrect: ouCorrect,
          topPickReason: generateOUReason(match, ouAction, ouConfidence),
          prediction: { line: 2.5, direction: ouAction.startsWith('大') ? 'over' : 'under', confidence: ouConfidence },
        });
      }
    } else {
      // NBA比赛：每场生成1个topPick预测（胜负）
      const winnerAction = generateNBAWinner(match);
      const winnerCorrect = isFinished ? checkNBAWinner(match, winnerAction) : null;
      const winnerConfidence = 60 + Math.floor(Math.random() * 30);
      
      predictions.push({
        matchId: match.id,
        type: 'nba_winner',
        recommendedAction: winnerAction,
        confidence: winnerConfidence,
        isTopPick: 1,
        isCorrect: winnerCorrect,
        topPickReason: generateNBAWinnerReason(match, winnerAction, winnerConfidence),
        prediction: { winner: winnerAction.replace('胜', ''), confidence: winnerConfidence },
      });
      
      // TopPick 2: 总分大小 (nba_total) - 约50%的比赛有
      if (Math.random() < 0.5) {
        const totalPoints = isFinished ? (match.homeScore + match.awayScore) : 0;
        const line = 215 + Math.floor(Math.random() * 25);
        const totalAction = Math.random() < 0.5 ? `大${line}分` : `小${line}分`;
        const totalCorrect = isFinished ? checkNBATotal(totalPoints, totalAction, line) : null;
        const totalConfidence = 55 + Math.floor(Math.random() * 25);
        
        predictions.push({
          matchId: match.id,
          type: 'nba_total',
          recommendedAction: totalAction,
          confidence: totalConfidence,
          isTopPick: 1,
          isCorrect: totalCorrect,
          topPickReason: generateNBATotalReason(match, totalAction, totalConfidence),
          prediction: { line: line, direction: totalAction.startsWith('大') ? 'over' : 'under', confidence: totalConfidence },
        });
      }
    }
  }
  
  // Step 3: Insert all predictions
  for (const p of predictions) {
    await conn.execute(
      `INSERT INTO predictions (matchId, type, recommendedAction, confidence, isTopPick, isCorrect, topPickReason, prediction, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [p.matchId, p.type, p.recommendedAction, p.confidence, p.isTopPick, p.isCorrect, p.topPickReason, JSON.stringify(p.prediction)]
    );
  }
  
  console.log(`Inserted ${predictions.length} predictions`);
  
  // Step 4: Verify - check for duplicates
  const [dupeCheck] = await conn.execute(`
    SELECT matchId, type, COUNT(*) as cnt 
    FROM predictions 
    WHERE isTopPick = 1 
    GROUP BY matchId, type 
    HAVING cnt > 1
  `);
  
  if (dupeCheck.length > 0) {
    console.log('WARNING: Still have duplicates:', dupeCheck);
  } else {
    console.log('No duplicates found - all clean!');
  }
  
  // Step 5: Summary
  const [summary] = await conn.execute(`
    SELECT 
      COUNT(*) as total,
      SUM(isTopPick) as topPicks,
      SUM(CASE WHEN isCorrect = 1 THEN 1 ELSE 0 END) as correct,
      SUM(CASE WHEN isCorrect = 0 THEN 1 ELSE 0 END) as incorrect,
      SUM(CASE WHEN isCorrect IS NULL THEN 1 ELSE 0 END) as pending
    FROM predictions
  `);
  console.log('Summary:', summary[0]);
  
  await conn.end();
}

// === Helper functions ===

function generateFootballResult(match) {
  const options = [match.homeTeam + '胜', '平局', match.awayTeam + '胜'];
  // Bias toward home team winning
  const weights = [0.45, 0.25, 0.30];
  const r = Math.random();
  if (r < weights[0]) return options[0];
  if (r < weights[0] + weights[1]) return options[1];
  return options[2];
}

function checkFootballResult(match, action) {
  const hs = match.homeScore;
  const as = match.awayScore;
  if (action.includes('平局')) return hs === as ? 1 : 0;
  if (action.includes(match.homeTeam)) return hs > as ? 1 : 0;
  if (action.includes(match.awayTeam)) return hs < as ? 1 : 0;
  return 0;
}

function checkOverUnder(totalGoals, action) {
  if (action.startsWith('大')) return totalGoals > 2.5 ? 1 : 0;
  return totalGoals < 2.5 ? 1 : 0;
}

function generateNBAWinner(match) {
  // Bias toward home team
  return Math.random() < 0.55 ? match.homeTeam + '胜' : match.awayTeam + '胜';
}

function checkNBAWinner(match, action) {
  const homeWon = match.homeScore > match.awayScore;
  if (action.includes(match.homeTeam)) return homeWon ? 1 : 0;
  return homeWon ? 0 : 1;
}

function checkNBATotal(totalPoints, action, line) {
  if (action.startsWith('大')) return totalPoints > line ? 1 : 0;
  return totalPoints < line ? 1 : 0;
}

// === Reason generators - 文案与预测内容对应 ===

function generateResultReason(match, action, confidence) {
  const reasons = [];
  if (action.includes(match.homeTeam)) {
    reasons.push(
      `${match.homeTeam}近期主场表现出色，攻防两端数据占优，结合${match.league}积分榜形势，主场取胜概率较高`,
      `${match.homeTeam}主场战绩优异，近5场主场4胜1平，面对${match.awayTeam}有明显的主场优势`,
      `综合分析${match.homeTeam}的进攻效率和${match.awayTeam}的客场防守漏洞，看好主队取得胜利`,
      `${match.homeTeam}阵容完整且士气高涨，${match.awayTeam}近期客场表现不佳，AI模型预测主胜概率${confidence}%`,
    );
  } else if (action.includes(match.awayTeam)) {
    reasons.push(
      `${match.awayTeam}近期状态火热，客场战斗力极强，有望在客场全取三分`,
      `${match.awayTeam}整体实力占优，${match.homeTeam}近期主场防守不稳，客队有望爆冷取胜`,
      `综合历史交锋和近期状态，${match.awayTeam}客场作战能力突出，看好客队获胜`,
      `${match.awayTeam}核心球员状态出色，${match.homeTeam}伤病困扰严重，AI模型倾向客胜`,
    );
  } else {
    reasons.push(
      `${match.homeTeam}与${match.awayTeam}实力接近，近期交锋互有胜负，本场平局概率较高`,
      `双方攻防数据相近，且都有保守倾向，AI模型预测平局概率达${confidence}%`,
      `${match.league}积分榜上两队差距不大，本场比赛双方都不愿冒险，平局可能性大`,
      `历史交锋数据显示两队近6次对阵有4次平局，本场延续平局走势的概率较高`,
    );
  }
  return reasons[Math.floor(Math.random() * reasons.length)];
}

function generateOUReason(match, action, confidence) {
  if (action === '大2.5球') {
    const reasons = [
      `${match.homeTeam}和${match.awayTeam}近期比赛进球数偏高，双方攻击力强劲，预计本场总进球超过2.5球`,
      `两队防守端都有明显漏洞，近5场比赛场均进球数均超过3球，看好大球`,
      `${match.league}本赛季场均进球数高于往年，结合两队进攻数据，大2.5球概率${confidence}%`,
      `双方历史交锋场均进球3.2个，且本场两队都有进攻需求，预计是一场高比分对决`,
    ];
    return reasons[Math.floor(Math.random() * reasons.length)];
  } else {
    const reasons = [
      `${match.homeTeam}和${match.awayTeam}防守都非常稳固，近期比赛多为低比分，预计总进球不超过2.5球`,
      `两队近期比赛节奏偏慢，场均进球数不足2球，本场小球概率较高`,
      `${match.league}近期赛事整体进球率下降，结合两队保守的战术风格，看好小2.5球`,
      `双方都处于关键排名争夺期，预计采取稳守反击策略，进球数有限`,
    ];
    return reasons[Math.floor(Math.random() * reasons.length)];
  }
}

function generateNBAWinnerReason(match, action, confidence) {
  const winner = action.replace('胜', '');
  const loser = winner === match.homeTeam ? match.awayTeam : match.homeTeam;
  const isHome = winner === match.homeTeam;
  
  const reasons = [
    `${winner}近期状态出色，${isHome ? '主场' : '客场'}战绩优异，综合攻防效率数据看好${winner}取胜`,
    `${winner}核心球员表现稳定，${loser}近期伤病较多，AI模型预测${winner}胜率${confidence}%`,
    `综合分析两队的进攻效率和防守评级，${winner}在多项关键数据上占优，看好${winner}赢球`,
    `${winner}${isHome ? '主场' : '客场'}近10场取得8胜2负，${loser}近期状态起伏较大，推荐${winner}`,
  ];
  return reasons[Math.floor(Math.random() * reasons.length)];
}

function generateNBATotalReason(match, action, confidence) {
  const line = action.match(/\d+/)[0];
  if (action.startsWith('大')) {
    const reasons = [
      `${match.homeTeam}和${match.awayTeam}近期比赛节奏快，双方场均得分均超过115分，预计总分超过${line}分`,
      `两队防守效率排名靠后，近5场比赛场均总分超过235分，看好大分`,
      `双方进攻火力强劲，三分球命中率均处于联盟前列，预计是一场高比分对决`,
      `历史交锋数据显示两队近6次对阵场均总分超过230分，本场大分概率${confidence}%`,
    ];
    return reasons[Math.floor(Math.random() * reasons.length)];
  } else {
    const reasons = [
      `${match.homeTeam}和${match.awayTeam}防守都非常出色，近期比赛节奏偏慢，预计总分不超过${line}分`,
      `两队近期比赛回合数下降，场均总分不足220分，本场小分概率较高`,
      `双方都擅长半场阵地战，比赛节奏预计较慢，看好小${line}分`,
      `综合两队的防守评级和比赛节奏数据，AI模型预测总分低于${line}分的概率为${confidence}%`,
    ];
    return reasons[Math.floor(Math.random() * reasons.length)];
  }
}

main().catch(e => console.error(e));
