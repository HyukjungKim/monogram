// node test.js : 모든 퍼즐이 추측 없이 풀리고 정답이 하나뿐인지 검사
const { LEVELS } = require('./puzzles.js');
const Logic = require('./logic.js');
let bad = 0;
const names = new Map(), shapes = new Map();
for (const level of LEVELS) for (const p of level.puzzles) {
  const n = p.size, errors = [];
  if (p.rows.length !== n) errors.push(`줄 수 ${p.rows.length}`);
  p.rows.forEach((r, i) => { if (r.length !== n) errors.push(`${i}번 줄 길이 ${r.length}`); });
  p.rows.join('').split('').forEach((ch, i) => { if (!p.colorAt(i)) errors.push(`없는 색 ${ch}`); });
  const shape = p.solution.join();
  if (names.has(p.name)) errors.push(`이름이 ${names.get(p.name)} 과 같음`);
  if (shapes.has(shape)) errors.push(`칠하는 모양이 ${shapes.get(shape)} 과 같음`);
  names.set(p.name, p.id); shapes.set(shape, p.id);
  if (!errors.length) {
    const r = Logic.solve(Logic.clues(p.solution, n), n);
    if (!r.solved) {
      errors.push('추측 없이 풀 수 없음');
      for (let y = 0; y < n; y++) console.log(r.cells.slice(y * n, y * n + n).map(c => '?#.'[c]).join(''));
    } else if (r.cells.some((c, i) => (c === 1) !== p.solution[i])) errors.push('풀이가 정답과 다름');
  }
  if (errors.length) bad++;
  if (errors.length) console.log('실패', p.id, p.name, errors.join(', '));
}
for (const l of LEVELS) console.log(l.name, `${l.size}×${l.size}`, `${l.puzzles.length}개`);
// 트로피: 그림이 있고, 조건에 쓰인 퍼즐이 실제로 있고, 목표 수를 채울 수 있는지
const { TROPHIES, THEMES } = require('./trophies.js'), { TROPHY_ART } = require('./trophies-art.js');
const trophyBad = [];
for (const t of TROPHIES) if (!TROPHY_ART[t.id]) trophyBad.push(`${t.id} 그림 없음`);
if (new Set(TROPHIES.map(t => t.name)).size !== TROPHIES.length || new Set(TROPHIES.map(t => TROPHY_ART[t.id])).size !== TROPHIES.length) trophyBad.push('이름이나 그림이 겹침');
for (const [k, list] of Object.entries(THEMES)) for (const n of list) if (!names.has(n)) trophyBad.push(`${k}: ${n} 퍼즐 없음`);
console.log(`트로피 ${TROPHIES.length}개`, trophyBad.length ? trophyBad.join(', ') : '이상 없음');
bad += trophyBad.length;
console.log(`전체 ${LEVELS.reduce((s, l) => s + l.puzzles.length, 0)}개, 실패 ${bad}개`);
process.exit(bad ? 1 : 0);
