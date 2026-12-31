// node test.js : 모든 퍼즐이 추측 없이 풀리고 정답이 하나뿐인지 검사
const { LEVELS, COLORS } = require('./puzzles.js');
const Logic = require('./logic.js');
let bad = 0;
for (const level of LEVELS) for (const p of level.puzzles) {
  const n = p.size, errors = [];
  if (p.rows.length !== n) errors.push(`줄 수 ${p.rows.length}`);
  p.rows.forEach((r, i) => { if (r.length !== n) errors.push(`${i}번 줄 길이 ${r.length}`); });
  for (const ch of p.rows.join('')) if (ch !== '.' && !COLORS[ch.toLowerCase()]) errors.push(`없는 색 ${ch}`);
  let passes = 0;
  if (!errors.length) {
    const r = Logic.solve(Logic.clues(p.solution, n), n);
    passes = r.passes;
    if (!r.solved) {
      errors.push('추측 없이 풀 수 없음');
      for (let y = 0; y < n; y++) console.log(r.cells.slice(y * n, y * n + n).map(c => '?#.'[c]).join(''));
    } else if (r.cells.some((c, i) => (c === 1) !== p.solution[i])) errors.push('풀이가 정답과 다름');
  }
  if (errors.length) bad++;
  console.log(errors.length ? '실패' : '통과', p.id, p.name, errors.join(', ') || `${passes}회전`);
}
process.exit(bad ? 1 : 0);
