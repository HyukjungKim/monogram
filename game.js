{
const $ = id => document.getElementById(id);
const all = LEVELS.flatMap(l => l.puzzles);
const KEY = 'nonogram-v1';

// ---------- 저장: done[id]=최고 기록(초), play[id]={c:칸 상태, t:초} ----------
let save = { done: {}, play: {}, auto: true, last: null, level: 'easy', todo: false, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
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
let P = null, n = 0, clues = [], cells = [], els = [], clueEls = [];
let undo = [], redo = [], secs = 0, won = false, tool = 1, big = false, cur = -1, stroke = null;

function open(p) {
  P = p; n = p.size; won = false; big = false; cur = -1; stroke = null; undo = []; redo = [];
  clues = Logic.clues(p.solution, n);
  const s = save.play[p.id];
  cells = s ? [...s.c].map(Number) : Array(n * n).fill(0);
  secs = s ? s.t : 0;
  save.last = p.id;
  save.level = p.level.id;
  $('title').textContent = `${p.level.name} ${p.no}번`;
  $('time').textContent = clock(secs);
  $('won').hidden = true; $('tools').hidden = false;
  say('');
  build(); setTool(1); layout(); paintAll();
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

// 화면 너비와 높이에 맞춰 칸 크기 계산
function layout() {
  if (!P) return;
  const rowLen = Math.max(...clues.slice(0, n).map(c => c.join(' ').length));
  const colLen = Math.max(...clues.slice(n).map(c => c.length));
  const w = $('play').clientWidth - 2 * parseFloat(getComputedStyle($('play')).paddingLeft);
  const font = s => Math.max(10, Math.min(20, s * .58));
  const side = s => Math.ceil(rowLen * font(s) * .55 + 16), top = s => Math.ceil(colLen * font(s) * 1.08 + 10);
  let s = 56;
  while (s > 11 && (side(s) + s * n > w || top(s) + s * n > Math.max(330, innerHeight * .74))) s--;
  const small = s < 26;
  $('zoom').hidden = !small;
  if (!small) big = false;
  if (big) s = 34;
  $('zoom').setAttribute('aria-pressed', big);
  $('t-move').hidden = !big;
  if (!big && tool === 0) setTool(1);
  const b = $('board').style;
  b.setProperty('--s', s + 'px');
  b.setProperty('--cf', font(s) + 'px');
  b.gridTemplateColumns = `${side(s)}px repeat(${n},${s}px)`;
  b.gridTemplateRows = `${top(s)}px repeat(${n},${s}px)`;
}

const lineOk = (l, state = cells) => Logic.runs(Logic.lineCells(n, l).map(i => state[i])).join() === clues[l].join();

function paintAll() {
  els.forEach((e, i) => {
    e.dataset.v = cells[i];
    e.classList.toggle('cur', i === cur && !won);
    e.setAttribute('aria-label', `${Math.floor(i / n) + 1}행 ${i % n + 1}열 ${['모름', '칠함', '비움'][cells[i]]}`);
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
function clearMarks() { els.forEach(e => e.classList.remove('bad', 'tip')); }
function setTool(t) {
  tool = t;
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.tool === t));
  $('board').classList.toggle('move', t === 0);
}

function persist() {
  if (!P || won) return;
  if (cells.some(Boolean)) save.play[P.id] = { c: cells.join(''), t: secs };
  else delete save.play[P.id];
  store();
}

// 한 번의 조작을 확정: 자동 ✕, 되돌리기 기록, 완성 확인
function commit(before, touched) {
  if (before.every((c, i) => c === cells[i])) return;
  const lines = new Set([...touched].flatMap(i => [Math.floor(i / n), n + i % n]));
  const finished = [...lines].some(l => lineOk(l) && !lineOk(l, before));
  if (save.auto) {
    for (const l of lines) if (lineOk(l)) for (const i of Logic.lineCells(n, l)) if (!cells[i]) cells[i] = 2;
  }
  undo.push(before); redo = [];
  after();
  if (finished && !won) Sound.line();
}
function after() {
  if (clues.every((_, l) => lineOk(l))) return win();
  paintAll(); persist();
}

function win() {
  won = true; stroke = null; cur = -1;
  const best = save.done[P.id], first = best === undefined;
  save.done[P.id] = first ? secs : Math.min(best, secs);
  delete save.play[P.id];
  store(); clearMarks(); paintAll(); setTool(1);
  if (big) { big = false; layout(); }
  $('board').classList.add('done');
  Sound.win();
  $('tools').hidden = true; $('won').hidden = false; say('');
  $('won-name').textContent = P.name;
  $('won-text').textContent = `${clock(secs)} 만에 완성했어요.` + (first ? '' : secs < best ? ' 최고 기록이에요!' : ` 최고 기록 ${clock(best)}`);
  $('won').scrollIntoView({ block: 'nearest' });
  const next = all[all.indexOf(P) + 1];
  $('next').textContent = next ? '다음 퍼즐' : '목록으로';
  $('next').onclick = () => { location.hash = next ? next.id : 'home'; };
}

// ---------- 마우스와 터치: 끌면 가로나 세로 한 방향으로 이어서 칠함 ----------
const cellAt = e => {
  const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cell');
  return t ? +t.dataset.i : -1;
};
$('board').addEventListener('pointerdown', e => {
  if (won || stroke || tool === 0 || e.button === 1) return;
  const i = cellAt(e);
  if (i < 0) return;
  e.preventDefault();
  $('board').focus({ preventScroll: true });
  const want = e.button === 2 || e.ctrlKey ? 2 : tool;
  clearMarks(); say('');
  stroke = { id: e.pointerId, from: i, last: i, axis: 0, value: cells[i] === want ? 0 : want, base: cells[i], before: [...cells], touched: new Set() };
  try { $('board').setPointerCapture(e.pointerId); } catch {}
  apply(i);
});
function apply(i) {
  // 시작 칸과 같은 상태인 칸만 바꿔서, 이미 표시한 칸을 실수로 덮지 않게 함
  if (stroke.before[i] === stroke.base) {
    if (cells[i] !== stroke.value) Sound.cell(stroke.value, stroke.touched.size);
    cells[i] = stroke.value; stroke.touched.add(i);
  }
  cur = i;
  paintAll();
}
$('board').addEventListener('pointermove', e => {
  if (!stroke || e.pointerId !== stroke.id) {
    if (!stroke && e.pointerType === 'mouse' && !won) { const i = cellAt(e); if (i !== cur && i >= 0) { cur = i; paintAll(); } }
    return;
  }
  let i = cellAt(e);
  if (i < 0 || i === stroke.last) return;
  const x0 = stroke.from % n, y0 = Math.floor(stroke.from / n), x = i % n, y = Math.floor(i / n);
  if (!stroke.axis) stroke.axis = Math.abs(x - x0) >= Math.abs(y - y0) ? 1 : n;
  i = stroke.axis === 1 ? y0 * n + x : y * n + x0;
  const step = Math.sign(i - stroke.last) * stroke.axis;
  while (stroke.last !== i) { stroke.last += step; apply(stroke.last); }
});
function endStroke(e) {
  if (!stroke || e.pointerId !== stroke.id) return;
  const s = stroke;
  stroke = null;
  commit(s.before, s.touched);
}
$('board').addEventListener('pointerup', endStroke);
$('board').addEventListener('pointercancel', endStroke);
$('board').addEventListener('contextmenu', e => e.preventDefault());

// ---------- 키보드 ----------
$('board').addEventListener('keydown', e => {
  if (won || stroke || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  const move = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (move) {
    if (cur < 0) cur = 0;
    else cur = Math.max(0, Math.min(n - 1, Math.floor(cur / n) + move[1])) * n + Math.max(0, Math.min(n - 1, cur % n + move[0]));
    paintAll();
    if (big) els[cur].scrollIntoView({ block: 'center', inline: 'center' });
  } else if ((k === ' ' || k === 'enter' || k === 'x' || e.code === 'KeyX') && cur >= 0) {
    const want = k === ' ' || k === 'enter' ? 1 : 2, before = [...cells];
    clearMarks(); say('');
    cells[cur] = cells[cur] === want ? 0 : want;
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
  to.push(cells); cells = from.pop();
  clearMarks(); say(''); after();
}
const wrong = () => cells.flatMap((c, i) => c && (c === 1) !== P.solution[i] ? [i] : []);

// 틀린 칸이 있으면 그것부터, 없으면 지금 논리적으로 알 수 있는 칸 하나를 알려 줌
function hint() {
  clearMarks();
  const before = [...cells], bad = wrong();
  let i, text;
  if (bad.length) {
    i = bad[0];
    text = '이 칸은 틀렸어요. 바로잡았습니다.';
  } else {
    let best = null;
    for (let l = 0; l < 2 * n; l++) {
      const ids = Logic.lineCells(n, l), now = ids.map(j => cells[j]);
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
  cur = i;
  say(text);
  els[i].classList.add('tip');
  if (big) els[i].scrollIntoView({ block: 'center', inline: 'center' });
  commit(before, new Set([i]));
}

$('undo').onclick = () => travel(false);
$('redo').onclick = () => travel(true);
$('hint').onclick = hint;
$('check').onclick = () => {
  clearMarks();
  const bad = wrong();
  bad.forEach(i => els[i].classList.add('bad'));
  if (bad.length) Sound.wrong(); else Sound.good();
  say(bad.length ? `틀린 칸이 ${bad.length}개 있어요.` : '지금까지 틀린 칸이 없어요.');
};
$('zoom').onclick = () => { big = !big; layout(); if (big && cur >= 0) els[cur].scrollIntoView({ block: 'center', inline: 'center' }); };
$('reset').onclick = () => {
  if (!cells.some(Boolean)) return;
  clearMarks(); undo.push(cells); redo = [];
  cells = Array(n * n).fill(0);
  after();
  say('모두 지웠어요. 되돌리기로 복구할 수 있어요.');
};
$('again').onclick = () => open(P);
for (const box of [$('sound'), $('sound-home')]) {
  box.checked = save.sound;
  box.onchange = () => { save.sound = $('sound').checked = $('sound-home').checked = box.checked; store(); };
}
$('auto').checked = save.auto;
$('auto').onchange = e => { save.auto = e.target.checked; store(); };
document.querySelectorAll('[data-tool]').forEach(b => { b.onclick = () => setTool(+b.dataset.tool); });

// ---------- 시간과 화면 전환 ----------
setInterval(() => {
  if (!P || won || document.hidden) return;
  $('time').textContent = clock(++secs);
  if (secs % 5 === 0 && !stroke) persist();
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden && !stroke) persist(); });

function route() {
  if (!stroke) persist();
  const p = all.find(p => p.id === location.hash.slice(1));
  $('home').hidden = !!p; $('play').hidden = !p;
  const from = P;
  P = null;
  if (p) open(p); else drawHome();
  scrollTo(0, 0);
  // 풀던 퍼즐에서 돌아오면 목록의 그 자리로
  if (!p && from) $('p-' + from.id)?.scrollIntoView({ block: 'center' });
}
addEventListener('hashchange', route);
addEventListener('resize', layout);
route();
}
