// 화면과 무관한 노노그램 규칙. 칸 상태: 0 모름, 1 칠함, 2 ✕(비움)
const Logic = {
  // 한 줄에서 연속으로 칠한 칸들의 길이
  runs(line) {
    const out = [];
    let n = 0;
    for (const c of line) {
      if (c === 1 || c === true) n++;
      else if (n) { out.push(n); n = 0; }
    }
    if (n) out.push(n);
    return out;
  },

  // 줄 번호: 0..n-1 은 가로줄, n..2n-1 은 세로줄. 그 줄에 속한 칸 번호들
  lineCells(n, l) {
    return Array.from({ length: n }, (_, k) => l < n ? l * n + k : k * n + l - n);
  },

  clues(solution, n) {
    return Array.from({ length: 2 * n }, (_, l) =>
      Logic.runs(Logic.lineCells(n, l).map(i => solution[i])));
  },

  // 현재 상태와 맞는 모든 배치에서 공통으로 정해지는 칸을 채운 줄. 모순이면 null
  solveLine(line, clue) {
    const n = line.length, memo = new Map();
    const can1 = Array(n).fill(false), can2 = Array(n).fill(false);
    const go = (pos, k) => {
      if (pos >= n) return k === clue.length;
      const key = pos * 32 + k;
      if (memo.has(key)) return memo.get(key);
      let ok = false;
      if (line[pos] !== 1 && go(pos + 1, k)) { can2[pos] = true; ok = true; }
      if (k < clue.length) {
        const end = pos + clue[k];
        if (end <= n && line.slice(pos, end).every(c => c !== 2) && line[end] !== 1 && go(end + 1, k + 1)) {
          for (let i = pos; i < end; i++) can1[i] = true;
          if (end < n) can2[end] = true;
          ok = true;
        }
      }
      memo.set(key, ok);
      return ok;
    };
    if (!go(0, 0)) return null;
    return line.map((_, i) => can1[i] && can2[i] ? 0 : can1[i] ? 1 : 2);
  },

  // 추측 없이 한 줄씩만 보고 풀기. 전부 채워지면 정답이 하나뿐이라는 뜻
  solve(clues, n) {
    const cells = Array(n * n).fill(0);
    let passes = 0;
    for (let changed = true; changed; passes++) {
      changed = false;
      for (let l = 0; l < 2 * n; l++) {
        const ids = Logic.lineCells(n, l);
        const next = Logic.solveLine(ids.map(i => cells[i]), clues[l]);
        if (!next) return { cells, solved: false, passes };
        ids.forEach((i, k) => { if (cells[i] !== next[k]) { cells[i] = next[k]; changed = true; } });
      }
    }
    return { cells, solved: !cells.includes(0), passes };
  },
};

if (typeof module !== 'undefined') module.exports = Logic;
