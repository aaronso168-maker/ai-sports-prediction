import mysql from 'mysql2/promise';

async function main() {
  const conn = await mysql.createConnection(process.env.DATABASE_URL);
  const [rows] = await conn.execute(`
    SELECT p.id, p.matchId, p.type, p.recommendedAction, p.isTopPick, p.isCorrect, p.topPickReason,
           ht.name as homeTeam, at.name as awayTeam, m.status
    FROM predictions p 
    JOIN matches m ON p.matchId = m.id 
    JOIN teams ht ON m.homeTeamId = ht.id 
    JOIN teams at ON m.awayTeamId = at.id 
    ORDER BY p.matchId, p.isTopPick DESC, p.type
  `);
  
  // Group by match
  const byMatch = {};
  for (const r of rows) {
    const key = r.matchId + ' ' + r.homeTeam + ' vs ' + r.awayTeam;
    if (!byMatch[key]) byMatch[key] = [];
    byMatch[key].push(r);
  }
  
  for (const [match, preds] of Object.entries(byMatch)) {
    console.log('\n=== ' + match + ' (status: ' + preds[0].status + ') ===');
    for (const p of preds) {
      console.log('  [' + (p.isTopPick ? 'TOP' : '   ') + '] type=' + p.type + ' | action=' + p.recommendedAction + ' | correct=' + p.isCorrect);
    }
  }
  
  // Also check for duplicate types per match
  console.log('\n\n=== DUPLICATE CHECK ===');
  for (const [match, preds] of Object.entries(byMatch)) {
    const topPicks = preds.filter(p => p.isTopPick);
    const types = topPicks.map(p => p.type);
    const dupes = types.filter((t, i) => types.indexOf(t) !== i);
    if (dupes.length > 0) {
      console.log('DUPLICATE in ' + match + ': ' + dupes.join(', '));
    }
  }
  
  await conn.end();
}
main().catch(e => console.error(e));
