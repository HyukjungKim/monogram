{
const $ = id => document.getElementById(id);
const all = LEVELS.flatMap(l => l.puzzles);
const KEY = 'nonogram-v1';

// 한 퍼즐에서 한 행동 (트로피 조건용). old: 이 기록이 생기기 전에 시작한 퍼즐
const newRun = () => ({ hint: 0, hintX: 0, check: 0, wrong: 0, undo: 0, reset: 0, stroke: 0, x: 0, nap: 0, random: 0 });

// ---------- 저장: done[id]=최고 기록(초), play[id]={c:칸 상태, t:초} ----------
let save = { done: {}, play: {}, auto: true, last: null, level: 'easy', todo: false, sound: true, trophies: {}, stats: { wins: {}, random: 0, day: '', today: 0, streak: 0, best: 0 } };
try {
  const raw = JSON.parse(localStorage.getItem(KEY)) || {};
  const num = v => Number.isFinite(v) ? v : 0, S = raw.stats || {};
  save = { ...save, ...raw, done: {}, play: {}, trophies: {}, stats: { wins: {}, random: num(S.random), day: String(S.day || ''), today: num(S.today), streak: num(S.streak), best: num(S.best) } };
  for (const t of TROPHIES) if (typeof raw.trophies?.[t.id] === 'string') save.trophies[t.id] = raw.trophies[t.id];
  delete save.big; delete save.zoom; // 확대 여부를 저장하던 예전 설정
  // 형식이 맞는 기록만 받아들임. 일부가 깨져도 게임은 열려야 함
  for (const p of all) {
    const d = raw.done?.[p.id], s = raw.play?.[p.id];
    if (Number.isFinite(d)) save.done[p.id] = d;
    if (Number.isFinite(S.wins?.[p.id])) save.stats.wins[p.id] = S.wins[p.id];
    if (s && typeof s.c === 'string' && s.c.length === p.size ** 2 && /^[012]+$/.test(s.c)) save.play[p.id] = { c: s.c, t: num(s.t), r: s.r && typeof s.r === 'object' ? { ...newRun(), ...s.r } : { ...newRun(), old: 1 } };
  }
} catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

// ---------- 소리 ----------
const Sound = {
  ctx: null, buf: {}, last: 0,
  init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    for (const [k, b64] of Object.entries(SOUNDS)) {
      const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      this.ctx.decodeAudioData(bytes.buffer, b => { this.buf[k] = b; }, () => {});
    }
    // 브라우저는 사용자가 누르기 전에는 소리를 막으므로 누를 때마다 깨움
    for (const ev of ['pointerdown', 'pointerup', 'keydown']) addEventListener(ev, () => {
      if (save.sound && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    }, true);
  },
  play(name, { rate = 1, vol = 1, at = 0 } = {}) {
    if (!save.sound || !this.buf[name]) return;
    const src = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    src.buffer = this.buf[name];
    src.playbackRate.value = rate;
    gain.gain.value = vol;
    src.connect(gain).connect(this.ctx.destination);
    src.start(this.ctx.currentTime + at);
  },
  // 음높이 323Hz 인 나무 소리를 빠르게 재생해 실로폰 음처럼 씀
  tune(notes, gap, vol) { notes.forEach((hz, i) => this.play('note', { rate: hz / 323, vol, at: i * gap })); },
  // 칸을 칠하거나(1) 표시하거나(2) 지울 때(0). 끌수록 음이 조금씩 올라감
  cell(value, step = 0) {
    const now = performance.now();
    if (now - this.last < 35) return;
    this.last = now;
    if (value === 2) this.play('scratch', { rate: .95 + Math.random() * .15, vol: .7 });
    else if (value === 1) this.play('tap', { rate: 1 + Math.min(step, 14) * .05, vol: .7 });
    else this.play('tap', { rate: .7, vol: .45 });
  },
  line() { this.tune([784, 1047], .08, .35); },
  hint() { this.tune([659], 0, .5); },
  good() { this.tune([659, 784], .1, .4); },
  wrong() { this.play('wrong', { vol: .5 }); },
  win() { this.tune([523, 659, 784, 1047, 784, 1047], .13, .6); },
  // 트로피 분위기마다 다른 소리
  prize(mood) {
    if (mood === 'cute') this.tune([1047, 1319, 1047, 1568], .1, .45);
    else if (mood === 'scary') { this.tune([165, 156, 165, 117], .28, .9); this.tune([233, 220, 233, 165], .28, .5); }
    else if (mood === 'funny') { this.play('wrong', { rate: 1.6, vol: .3 }); this.tune([392, 784, 330, 988], .13, .5); }
    else if (mood === 'grand') for (const k of [1, 1.26, 1.5]) this.tune([392 * k, 392 * k, 523 * k, 659 * k], .2, .35);
    else this.tune([523, 740, 523, 740, 1047], .12, .45);
  },
};
Sound.init();
document.addEventListener('click', e => {
  if (e.target.closest('button:not(#hint):not(#check), a, input')) Sound.play('click', { vol: .6 });
});

const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// ---------- 목록: 퍼즐이 많아서 고른 난이도만 그림 ----------
const solved = p => p.id in save.done;
const levelOf = id => LEVELS.find(l => l.id === id) || LEVELS[0];

function paintPicture(cv, p) {
  cv.width = cv.height = p.size;
  const g = cv.getContext('2d');
  for (let i = 0; i < p.size * p.size; i++) {
    g.fillStyle = p.colorAt(i);
    g.fillRect(i % p.size, Math.floor(i / p.size), 1, 1);
  }
}

function drawHome() {
  const last = all.find(p => p.id === save.last && save.play[p.id]);
  const level = levelOf(save.level);
  const target = last || level.puzzles.find(p => !solved(p)) || level.puzzles[0];
  $('resume').textContent = last ? `이어서 풀기: ${last.level.name} ${last.no}번` : `${target.level.name} ${target.no}번 풀기`;
  $('resume').onclick = () => { location.hash = target.id; };
  const latest = TROPHIES.filter(t => save.trophies[t.id]).sort((a, b) => save.trophies[a.id] < save.trophies[b.id] ? 1 : -1)[0];
  $('to-room').innerHTML = `<img src="${art(latest || TROPHIES[0])}" alt="">트로피 방 ${Object.keys(save.trophies).length}/${TROPHIES.length}`;
  $('tabs').innerHTML = LEVELS.map(l => `<button id="tab-${l.id}" aria-pressed="${l === level}">${l.name}<small>${l.size}×${l.size}</small></button>`).join('');
  for (const l of LEVELS) $('tab-' + l.id).onclick = () => { save.level = l.id; store(); drawHome(); $('tab-' + l.id).focus({ preventScroll: true }); };
  $('count').textContent = `${level.name} ${level.puzzles.filter(solved).length}/${level.puzzles.length} 완성, 전체 ${all.filter(solved).length}/${all.length}`;
  $('todo').checked = save.todo;
  const shown = level.puzzles.filter(p => !save.todo || !solved(p));
  $('list').innerHTML = shown.map(p => {
    const done = solved(p), playing = p.id in save.play;
    const note = playing ? `${p.no}번 푸는 중` : done ? clock(save.done[p.id]) : `${p.no}번`;
    return `<a href="#${p.id}" id="p-${p.id}" aria-label="${level.name} ${p.no}번${done ? ` ${p.name} 완성` : playing ? ' 푸는 중' : ''}"><div class="pic">${
      done ? '<canvas></canvas>' : '?'}</div>${done ? p.name + '<br>' : ''}${note}</a>`;
  }).join('') || '<p>이 난이도는 모두 풀었어요.</p>';
  for (const p of shown) if (solved(p)) paintPicture($('p-' + p.id).querySelector('canvas'), p);
}
$('todo').onchange = e => { save.todo = e.target.checked; store(); drawHome(); };
$('random').onclick = () => {
  const level = levelOf(save.level), left = level.puzzles.filter(p => !solved(p));
  const from = left.length ? left : level.puzzles;
  fromRandom = true;
  location.hash = from[Math.floor(Math.random() * from.length)].id;
};

{ // 첫 화면의 예시 퍼즐
  const rows = ['y.y.y', 'y.y.y', 'yyyyy', 'yryby', 'yyyyy'];
  const clues = Logic.clues([...rows.join('')].map(c => c !== '.'), 5);
  $('demo').innerHTML = '<div class="c"></div>' +
    clues.slice(5).map(c => `<div class="c">${c.join('\n')}</div>`).join('') +
    rows.map((r, y) => `<div class="c r">${clues[y].join(' ')}</div>` +
      [...r].map(c => `<div${c === '.' ? '' : ` style="background:${COLORS[c]}"`}></div>`).join('')).join('');
}

// ---------- 게임 ----------
const WIDE = matchMedia('(orientation:landscape) and (min-width:640px)'), TOUCH = matchMedia('(pointer:coarse)');
// autoX: 완성한 줄의 빈칸에 보여 줄 ✕. cells 에 저장하지 않으므로 칠을 지우면 함께 사라짐
let P = null, n = 0, clues = [], cells = [], autoX = [], els = [], clueEls = [];
let run = newRun(), lastInput = 0, fromRandom = false;
let undo = [], redo = [], secs = 0, won = false, tool = 1, big = false, cur = -1, stroke = null;

// 이미 푼 퍼즐은 완성 그림을 보여 주고, replay 면 빈 판에서 다시 시작
function open(p, replay = false) {
  P = p; n = p.size; won = false; big = false; cur = -1; stroke = null; undo = []; redo = [];
  clues = Logic.clues(p.solution, n);
  const s = save.play[p.id];
  cells = s ? [...s.c].map(Number) : Array(n * n).fill(0);
  secs = s ? s.t : 0;
  run = s ? { ...s.r } : newRun();
  if (fromRandom && !s) run.random = 1;
  fromRandom = false;
  lastInput = Date.now();
  save.last = p.id;
  save.level = p.level.id;
  $('title').textContent = `${p.level.name} ${p.no}번`;
  $('time').textContent = clock(secs);
  won = !s && !replay && solved(p);
  say('');
  build(); setTool(1); showWon(); markAuto(); layout(); paintAll(); moveTip();
  if (won) {
    $('won-text').textContent = `최고 기록 ${clock(save.done[p.id])}`;
    $('time').textContent = '';
  } else $('board').focus({ preventScroll: true });
}

function build() {
  const clue = (l, cls) => `<div class="clue ${cls}">${(clues[l].length ? clues[l] : [0]).map(x => `<span>${x}</span>`).join('')}</div>`;
  let h = '<div class="clue corner"></div>';
  for (let x = 0; x < n; x++) h += clue(n + x, 'col');
  for (let y = 0; y < n; y++) {
    h += clue(y, 'row');
    for (let x = 0; x < n; x++) h += `<div class="cell${x % 5 === 4 && x < n - 1 ? ' r5' : ''}${
      y % 5 === 4 && y < n - 1 ? ' b5' : ''}" id="c${y * n + x}" data-i="${y * n + x}" role="gridcell" style="--d:${x + y};--c:${P.colorAt(y * n + x)}"></div>`;
  }
  $('board').innerHTML = h;
  $('board').className = '';
  els = [...$('board').querySelectorAll('.cell')];
  clueEls = [...$('board').querySelectorAll('.clue.row'), ...$('board').querySelectorAll('.clue.col')];
}

// 화면 너비와 높이에 맞춰 칸 크기 계산. 판과 도구가 한 화면에 들어오게 함
const pen = document.createElement('canvas').getContext('2d');
function layout() {
  if (!P) return;
  // 가로 숫자 줄의 실제 폭 (글자 크기 1 기준). 숫자 사이 간격 .65em 은 style.css 의 .clue 와 같은 값
  pen.font = '100px Jua, sans-serif';
  const rowLen = Math.max(...clues.slice(0, n).map(c => (c.length ? c : [0]).reduce((a, x) => a + pen.measureText(x).width / 100, 0) + Math.max(0, c.length - 1) * .65));
  const colLen = Math.max(...clues.slice(n).map(c => c.length));
  const pad = parseFloat(getComputedStyle($('play')).paddingLeft), wide = WIDE.matches;
  const room = $('play').clientWidth - 2 * pad;
  const w = wide ? room - Math.min(300, room * .42) - 24 : room;
  // 숫자가 긴 퍼즐은 글자를 줄여서 칸이 보일 자리를 남김
  const font = s => Math.max(s < 30 ? 10 : 13, Math.min(20, s * .58, (w * .26 - 12) / rowLen));
  const side = s => Math.ceil(rowLen * font(s) + 12), top = s => Math.ceil(colLen * font(s) * 1.08 + 10);
  const head = $('wrap').getBoundingClientRect().top + scrollY;
  const height = () => innerHeight - head - (wide ? 12 : $('info').offsetHeight + $('tools').offsetHeight + (won ? 180 : 38));
  const biggest = () => {
    let s = 72;
    while (s > 10 && (side(s) + s * n > w || top(s) + s * n > height())) s--;
    return s;
  };
  $('t-move').hidden = $('map').hidden = true;
  let s = biggest();
  const small = s < (TOUCH.matches ? 40 : 26) && !won;
  $('zoom').hidden = !small;
  const on = big && small;
  if (on) s = 44; // 손가락으로 누르기 편한 크기
  $('zoom').textContent = on ? '전체 보기' : '확대 보기';
  $('t-move').hidden = $('map').hidden = !on;
  if (!on && tool === 0) setTool(1);
  const b = $('board').style;
  b.setProperty('--s', s + 'px');
  b.setProperty('--cf', font(s) + 'px');
  b.gridTemplateColumns = `${side(s)}px repeat(${n},${s}px)`;
  b.gridTemplateRows = `${top(s)}px repeat(${n},${s}px)`;
  $('wrap').style.maxWidth = w + 'px';
  $('wrap').style.maxHeight = on ? Math.max(200, height()) + 'px' : '';
}

// 완성 화면과 푸는 화면 전환
function showWon() {
  $('tools').hidden = $('opts').hidden = $('info').hidden = won;
  $('won').hidden = !won;
  $('board').classList.toggle('done', won);
  if (!won) return;
  $('won-name').textContent = P.name;
  const next = all[all.indexOf(P) + 1];
  $('next').textContent = next ? '다음 퍼즐' : '목록으로';
  $('next').onclick = () => { location.hash = next ? next.id : 'home'; };
}

const lineOk = (l, state = cells) => Logic.runs(Logic.lineCells(n, l).map(i => state[i])).join() === clues[l].join();

function markAuto() {
  autoX = Array(n * n).fill(false);
  for (let l = 0; l < 2 * n; l++) if ((save.auto || !clues[l].length) && lineOk(l))
    for (const i of Logic.lineCells(n, l)) autoX[i] = true;
}
// 화면에 보이는 상태: 직접 표시한 것 + 자동 ✕
const view = () => cells.map((c, i) => c || (autoX[i] ? 2 : 0));

// 확대했을 때 전체 모습과 지금 보는 위치를 알려 주는 작은 지도
function drawMap() {
  const cv = $('map');
  if (cv.hidden) return;
  const k = 8, g = cv.getContext('2d'), css = getComputedStyle(cv), w = $('wrap'), c = $('board').firstElementChild;
  cv.width = cv.height = n * k;
  g.fillStyle = css.color;
  cells.forEach((v, i) => { if (v === 1) g.fillRect(i % n * k, Math.floor(i / n) * k, k, k); });
  const s = els[0].offsetWidth;
  g.strokeStyle = css.borderTopColor; g.lineWidth = 5;
  g.strokeRect(w.scrollLeft / s * k + 2.5, w.scrollTop / s * k + 2.5,
    Math.min(n, (w.clientWidth - c.offsetWidth) / s) * k - 5, Math.min(n, (w.clientHeight - c.offsetHeight) / s) * k - 5);
}

function paintAll() {
  const v = view();
  drawMap();
  els.forEach((e, i) => {
    e.dataset.v = v[i];
    e.classList.toggle('cur', i === cur && !won);
    e.setAttribute('aria-label', `${Math.floor(i / n) + 1}행 ${i % n + 1}열 ${['모름', '칠함', '비움'][v[i]]}`);
  });
  clueEls.forEach((e, l) => {
    e.classList.toggle('ok', lineOk(l));
    e.classList.toggle('at', !won && cur >= 0 && (l === Math.floor(cur / n) || l === n + cur % n));
  });
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
  if (cur >= 0) $('board').setAttribute('aria-activedescendant', 'c' + cur);
  else $('board').removeAttribute('aria-activedescendant');
}

function say(t) { $('msg').textContent = t; }
const moveTip = () => say($('map').hidden ? '' : '두 손가락이나 지도로 옮겨요');
function clearMarks() { els.forEach(e => e.classList.remove('bad', 'tip')); }
function setTool(t) {
  tool = t;
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.tool === t));
  $('board').classList.toggle('move', t === 0);
}

function persist() {
  if (!P || won) return;
  if (cells.some(Boolean)) save.play[P.id] = { c: cells.join(''), t: secs, r: run };
  else delete save.play[P.id];
  store();
}

// 한 번의 조작을 확정: 되돌리기 기록, 완성 확인
function commit(before, touched) {
  if (before.every((c, i) => c === cells[i])) return;
  const lines = new Set([...touched].flatMap(i => [Math.floor(i / n), n + i % n]));
  const finished = [...lines].some(l => lineOk(l) && !lineOk(l, before));
  undo.push(before); redo = [];
  after();
  if (finished && !won) Sound.line();
}
function after() {
  markAuto();
  if (clues.every((_, l) => lineOk(l))) return win();
  paintAll(); persist();
}

function win() {
  won = true; stroke = null; cur = -1;
  const best = save.done[P.id], first = best === undefined;
  save.done[P.id] = first ? secs : Math.min(best, secs);
  delete save.play[P.id];
  store(); clearMarks(); paintAll(); setTool(1);
  showWon();
  layout();
  Sound.win();
  say('');
  const date = new Date();
  run.x = cells.filter(c => c === 2).length - run.hintX;
  Trophy.record(save.stats, P, date, run.random, !first);
  giveTrophies({ p: P, secs, run, date, muted: !save.sound }, 1300);
  store();
  $('won-text').textContent = `${clock(secs)} 만에 완성했어요.` + (first ? '' : secs < best ? ' 최고 기록이에요!' : ` 최고 기록 ${clock(best)}`);
  $('won').scrollIntoView({ block: 'nearest' });
}

// ---------- 마우스와 터치: 끌면 가로나 세로 한 방향으로 이어서 칠함 ----------
const cellAt = e => {
  const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cell');
  return t ? +t.dataset.i : -1;
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// 판 밖으로 나가도 가장 가까운 칸으로 계산해서, 빠르게 끌어도 끊기지 않게 함
function nearest(e) {
  const w = $('wrap').getBoundingClientRect(), c = $('board').firstElementChild, z = els[0].getBoundingClientRect();
  const x = clamp(e.clientX, w.left + c.offsetWidth + 1, w.right - 1), y = clamp(e.clientY, w.top + c.offsetHeight + 1, w.bottom - 1);
  return [clamp(Math.floor((x - z.left) / z.width), 0, n - 1), clamp(Math.floor((y - z.top) / z.height), 0, n - 1)];
}
const fingers = new Map();
let pan = false;

$('board').addEventListener('pointerdown', e => {
  $('board').classList.remove('kb');
  if (won) return;
  if (e.pointerType === 'touch' && tool !== 0) {
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    // 두 번째 손가락이 닿으면 칠하던 것을 취소하고 화면을 옮김
    if (fingers.size > 1) {
      if (stroke) { cells = stroke.before; stroke = null; paintAll(); }
      pan = true;
      return;
    }
  }
  if (stroke || pan || tool === 0 || e.button === 1) return;
  const i = cellAt(e);
  if (i < 0) return;
  e.preventDefault();
  $('board').focus({ preventScroll: true });
  const want = e.button === 2 || e.ctrlKey ? 2 : tool, seen = view();
  clearMarks(); say('');
  stroke = { id: e.pointerId, from: i, last: -1, axis: 0, value: seen[i] === want ? 0 : want, base: seen[i], seen, before: [...cells], touched: new Set(), count: 0 };
  try { $('board').setPointerCapture(e.pointerId); } catch {}
  extend(i);
});
// 시작 칸부터 i 까지 칠함. 매번 처음 상태에서 다시 계산하므로 되돌아오면 줄어듦
function extend(i) {
  if (i === stroke.last) return;
  stroke.last = i;
  cells = [...stroke.before];
  stroke.touched.clear();
  const step = Math.sign(i - stroke.from) * (stroke.axis || 1);
  let count = 0;
  for (let j = stroke.from; ; j += step) {
    // 시작 칸과 같은 상태인 칸만 바꿔서, 이미 표시한 칸을 실수로 덮지 않게 함
    if (stroke.seen[j] === stroke.base && cells[j] !== stroke.value) { cells[j] = stroke.value; stroke.touched.add(j); count++; }
    if (j === i) break;
  }
  if (count > stroke.count) Sound.cell(stroke.value, count - 1);
  stroke.count = count;
  cur = i;
  paintAll();
}
$('board').addEventListener('pointermove', e => {
  if (pan && fingers.has(e.pointerId)) {
    const [x, y] = fingers.get(e.pointerId);
    $('wrap').scrollBy((x - e.clientX) / fingers.size, (y - e.clientY) / fingers.size);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    return;
  }
  if (!stroke || e.pointerId !== stroke.id) {
    if (!stroke && e.pointerType === 'mouse' && !won) { const i = cellAt(e); if (i !== cur && i >= 0) { cur = i; paintAll(); } }
    return;
  }
  stroke.at = { clientX: e.clientX, clientY: e.clientY };
  follow();
  if (!stroke.timer && !$('map').hidden) stroke.timer = requestAnimationFrame(t => edge(stroke, t, t));
});
function follow() {
  const [x, y] = nearest(stroke.at), x0 = stroke.from % n, y0 = Math.floor(stroke.from / n);
  if (x === x0 && y === y0) stroke.axis = 0;
  else if (!stroke.axis) stroke.axis = Math.abs(x - x0) >= Math.abs(y - y0) ? 1 : n;
  extend(stroke.axis === n ? y * n + x0 : y0 * n + (stroke.axis ? x : x0));
}
// 확대한 판에서 칠하다가 가장자리에 닿으면 그쪽으로 판을 밀어, 긴 줄도 한 번에 칠하게 함
function edge(s, now, last) {
  if (stroke !== s) return;
  const w = $('wrap'), r = w.getBoundingClientRect(), c = $('board').firstElementChild, down = s.axis === n;
  const at = down ? s.at.clientY : s.at.clientX, lo = down ? r.top + c.offsetHeight : r.left + c.offsetWidth, hi = down ? r.bottom : r.right;
  const go = s.axis ? clamp((at - hi + 30) / 30, 0, 1) - clamp((lo + 30 - at) / 30, 0, 1) : 0;
  // 시작한 쪽에서 멀어지는 방향으로만
  if (go && Math.sign(go) === Math.sign(s.last - s.from)) {
    s.rest = (s.rest || 0) + Math.sign(go) * (110 + 200 * Math.abs(go)) * Math.min(now - last, 50) / 1000;
    const px = Math.trunc(s.rest);
    s.rest -= px;
    if (px) { w.scrollBy(down ? 0 : px, down ? px : 0); follow(); }
  }
  requestAnimationFrame(t => edge(s, t, now));
}
function endStroke(e) {
  fingers.delete(e.pointerId);
  if (!fingers.size) pan = false;
  if (!stroke || e.pointerId !== stroke.id) return;
  const s = stroke;
  stroke = null;
  if (s.value === 1) run.stroke = Math.max(run.stroke, s.count);
  commit(s.before, s.touched);
}
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, endStroke);

// 작은 지도를 누르거나 끌면 그 위치로 이동
for (const ev of ['pointerdown', 'pointermove']) $('map').addEventListener(ev, e => {
  if (ev === 'pointerdown') $('map').setPointerCapture(e.pointerId);
  else if (!$('map').hasPointerCapture(e.pointerId)) return;
  const r = $('map').getBoundingClientRect(), w = $('wrap'), c = $('board').firstElementChild, s = els[0].offsetWidth * n;
  w.scrollTo((e.clientX - r.left) / r.width * s - (w.clientWidth - c.offsetWidth) / 2, (e.clientY - r.top) / r.height * s - (w.clientHeight - c.offsetHeight) / 2);
});
// 확대한 판에서 칸 i 가 가운데 오게 함. 페이지는 그대로 두고 판만 움직임
function showCell(i) {
  const w = $('wrap'), c = $('board').firstElementChild, s = els[0].offsetWidth;
  w.scrollTo((i % n + .5) * s - (w.clientWidth - c.offsetWidth) / 2, (Math.floor(i / n) + .5) * s - (w.clientHeight - c.offsetHeight) / 2);
}
$('wrap').addEventListener('scroll', drawMap);
$('board').addEventListener('contextmenu', e => e.preventDefault());

// ---------- 키보드 ----------
$('board').addEventListener('keydown', e => {
  if (won || stroke || e.ctrlKey || e.metaKey) return;
  $('board').classList.add('kb');
  const k = e.key.toLowerCase();
  const move = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (move) {
    if (cur < 0) cur = 0;
    else cur = Math.max(0, Math.min(n - 1, Math.floor(cur / n) + move[1])) * n + Math.max(0, Math.min(n - 1, cur % n + move[0]));
    paintAll();
    if (big) showCell(cur);
  } else if ((k === ' ' || k === 'enter' || k === 'x' || e.code === 'KeyX') && cur >= 0) {
    const want = k === ' ' || k === 'enter' ? 1 : 2, before = [...cells];
    clearMarks(); say('');
    cells[cur] = view()[cur] === want ? 0 : want;
    Sound.cell(cells[cur]);
    commit(before, new Set([cur]));
  } else return;
  e.preventDefault();
});
document.addEventListener('keydown', e => {
  if (!P || won || stroke || !(e.ctrlKey || e.metaKey)) return;
  if (e.code === 'KeyZ') { e.preventDefault(); travel(e.shiftKey); }
  else if (e.code === 'KeyY') { e.preventDefault(); travel(true); }
});

// ---------- 버튼 ----------
function travel(forward) {
  const from = forward ? redo : undo, to = forward ? undo : redo;
  if (!from.length) return;
  if (!forward) run.undo++;
  to.push(cells); cells = from.pop();
  clearMarks(); say(''); after();
}
const wrong = () => cells.flatMap((c, i) => c && (c === 1) !== P.solution[i] ? [i] : []);

// 틀린 칸이 있으면 그것부터, 없으면 지금 논리적으로 알 수 있는 칸 하나를 알려 줌
function hint() {
  clearMarks();
  run.hint++;
  const before = [...cells], bad = wrong();
  let i, text;
  if (bad.length) {
    i = bad[0];
    text = '이 칸은 틀렸어요. 바로잡았습니다.';
  } else {
    const seen = view();
    let best = null;
    for (let l = 0; l < 2 * n; l++) {
      const ids = Logic.lineCells(n, l), now = ids.map(j => seen[j]);
      const next = Logic.solveLine(now, clues[l]);
      const fresh = ids.filter((_, k) => !now[k] && next[k]);
      const fill = fresh.filter(j => P.solution[j]);
      const score = fresh.length + fill.length * 10;
      if (fresh.length && (!best || score > best.score)) best = { l, score, i: (fill.length ? fill : fresh)[0] };
    }
    if (!best) return;
    i = best.i;
    text = `${best.l < n ? `가로 ${best.l + 1}번째` : `세로 ${best.l - n + 1}번째`} 줄 숫자를 보면 이 칸은 ${P.solution[i] ? '칠하는 칸' : '빈칸'}이에요.`;
  }
  if (bad.length) Sound.wrong(); else Sound.hint();
  cells[i] = P.solution[i] ? 1 : 2;
  if (cells[i] === 2) run.hintX++;
  cur = i;
  say(text);
  els[i].classList.add('tip');
  if (big) showCell(i);
  commit(before, new Set([i]));
}

$('undo').onclick = () => travel(false);
$('redo').onclick = () => travel(true);
$('hint').onclick = hint;
$('check').onclick = () => {
  clearMarks();
  const bad = wrong();
  run.check++;
  run.wrong = Math.max(run.wrong, bad.length);
  giveTrophies(null, 700);
  persist();
  bad.forEach(i => els[i].classList.add('bad'));
  if (bad.length) Sound.wrong(); else Sound.good();
  say(bad.length ? `틀린 칸이 ${bad.length}개 있어요.` : '지금까지 틀린 칸이 없어요.');
};
$('zoom').onclick = () => { big = !big; layout(); moveTip(); if (big && cur >= 0) showCell(cur); };
$('reset').onclick = () => {
  if (!cells.some(Boolean)) return;
  clearMarks(); undo.push(cells); redo = [];
  cells = Array(n * n).fill(0);
  run.reset++;
  after();
  say('모두 지웠어요. 되돌리기로 복구할 수 있어요.');
};
$('again').onclick = () => open(P, true);
for (const box of [$('sound'), $('sound-home')]) {
  box.checked = save.sound;
  box.onchange = () => { save.sound = $('sound').checked = $('sound-home').checked = box.checked; store(); };
}
$('auto').checked = save.auto;
$('auto').onchange = e => { save.auto = e.target.checked; store(); markAuto(); paintAll(); };
document.querySelectorAll('[data-tool]').forEach(b => { b.onclick = () => setTool(+b.dataset.tool); });

// ---------- 트로피 ----------
const art = t => 'data:image/png;base64,' + TROPHY_ART[t.id];
function situation(w) {
  return {
    done: name => all.some(p => p.name === name && solved(p)),
    total: all.filter(solved).length, all: all.length,
    level: id => { const l = levelOf(id); return [l.puzzles.filter(solved).length, l.puzzles.length]; },
    thirteen: LEVELS.filter(l => solved(l.puzzles[12])).length,
    stats: save.stats, trophies: save.trophies, win: w, run: P && !won ? run : null,
  };
}
const queue = [];
function giveTrophies(w, wait) {
  const fresh = Trophy.award(situation(w), Trophy.day(new Date()));
  if (!fresh.length) return;
  store();
  queue.push(...fresh);
  setTimeout(nextPrize, wait);
}
function nextPrize() {
  if ($('prize').open || !queue.length) return;
  if (stroke) return setTimeout(nextPrize, 300); // 칠하는 중에는 끼어들지 않기
  const t = queue.shift();
  showPrize(t, true);
  Sound.prize(t.mood);
}
function showPrize(t, fresh) {
  const day = save.trophies[t.id], d = $('prize');
  d.className = `${t.mood}${day ? '' : ' no'}${fresh ? ' new' : ''}`;
  $('prize-top').textContent = fresh ? '새 트로피를 받았어요!' : day ? `${MOODS[t.mood]} 트로피` : '아직 못 받은 트로피';
  $('prize-art').src = art(t);
  $('prize-name').textContent = t.name;
  $('prize-text').textContent = day ? t.why : t.hint;
  const [now, goal] = !day && t.count ? t.count(situation(null)) : [0, 0];
  $('prize-bar').hidden = goal < 2;
  $('prize-bar').max = goal || 1; $('prize-bar').value = now;
  $('prize-sub').textContent = day ? day.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1년 $2월 $3일에 받음') : goal > 1 ? `${Math.min(now, goal)} / ${goal}` : '';
  $('prize-ok').textContent = fresh && queue.length ? `다음 트로피 (${queue.length})` : '닫기';
  $('prize-room').hidden = !fresh;
  d.showModal();
}
$('prize-ok').onclick = () => $('prize').close();
$('prize-room').onclick = () => { queue.length = 0; $('prize').close(); location.hash = 'trophies'; };
$('prize').addEventListener('close', () => setTimeout(nextPrize, 150));
$('prize').addEventListener('click', e => { if (e.target === $('prize')) $('prize').close(); });

function drawRoom() {
  $('room-count').textContent = `${Object.keys(save.trophies).length}/${TROPHIES.length}`;
  $('shelf').innerHTML = TROPHIES.map(t => `<button id="tr-${t.id}" class="${save.trophies[t.id] ? '' : 'no'}"><img src="${art(t)}" alt=""><i></i><span>${t.name}</span></button>`).join('');
  for (const t of TROPHIES) {
    $('tr-' + t.id).setAttribute('aria-label', `${t.name}, ${save.trophies[t.id] ? '받음' : '아직 못 받음'}`);
    $('tr-' + t.id).onclick = () => showPrize(t, false);
  }
}
// 5분 넘게 손을 놓았다가 돌아왔는지
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => {
  const now = Date.now();
  if (P && !won && now - lastInput >= 300000) run.nap = 1;
  lastInput = now;
}, true);

// ---------- 시간과 화면 전환 ----------
setInterval(() => {
  if (!P || won || document.hidden || $('prize').open) return;
  $('time').textContent = clock(++secs);
  if (secs % 5 === 0 && !stroke) persist();
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden && !stroke) persist(); });

function route() {
  if (!stroke) persist();
  const p = all.find(p => p.id === location.hash.slice(1));
  const room = location.hash === '#trophies';
  $('home').hidden = !!p || room; $('play').hidden = !p; $('room').hidden = !room;
  const from = P;
  P = null;
  if (p) open(p); else if (room) drawRoom(); else drawHome();
  scrollTo(0, 0);
  // 풀던 퍼즐에서 돌아오면 목록의 그 자리로
  if (!p && !room && from) $('p-' + from.id)?.scrollIntoView({ block: 'center' });
}
addEventListener('hashchange', route);
// 트로피가 생기기 전에 쌓은 기록도 인정
giveTrophies(null, 600);
addEventListener('resize', () => { layout(); drawMap(); });
// 글꼴이 늦게 오면 숫자 폭이 달라지므로 다시 맞춤
document.fonts?.addEventListener?.('loadingdone', () => { layout(); drawMap(); });
route();
}
