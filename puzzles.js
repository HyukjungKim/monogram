// 퍼즐 데이터. 한 글자가 한 칸.
//   소문자 = 칠하는 칸 (완성했을 때의 색)
//   대문자 = 비워 두는 칸이지만 완성 그림에서는 색이 보이는 칸 (눈, 창문 등)
//   .     = 빈칸 (배경색 bg)
// mirror: 'even' 은 왼쪽 절반만 적은 좌우 대칭, 'odd' 는 가운데 열까지 적은 좌우 대칭.
// 추가/수정한 뒤에는 `node test.js` 로 정답이 하나뿐인지 확인할 것.
// 분량이 많은 나머지 퍼즐은 puzzles-more.js 에 있고, 각 난이도 뒤에 이어 붙인다.
const EXTRA = typeof module !== 'undefined' ? require('./puzzles-more.js').MORE : MORE;

const COLORS = {
  k: '#2d2438', w: '#ffffff', r: '#e5383b', p: '#ff9eb5', o: '#f5852a', y: '#ffd13b',
  g: '#3fa34d', b: '#2f6fde', s: '#8fd3f4', n: '#8a5232', t: '#e9c08f', v: '#8457d6', e: '#a9b1c0',
};

const LEVELS = [
  { id: 'easy', name: '쉬움', size: 5, puzzles: [
    { name: '하트', bg: '#ffe1e8', rows: ['.r.r.', 'rwrrr', 'rrrrr', '.rrr.', '..r..'] },
    { name: '집', bg: '#bfe6fa', rows: ['..r..', '.rrr.', 'rrrrr', '.wnw.', '.wnw.'] },
    { name: '버섯', bg: '#cdeac0', rows: ['.rrr.', 'rwrwr', 'rrrrr', '..t..', '..t..'] },
    { name: '우산', bg: '#cfe0f5', rows: ['.vvv.', 'vvvvv', '..k..', '..k..', '.kk..'] },
    { name: '오리', bg: '#aee3f5', rows: ['.yy..', 'oky..', '.yyyy', '.yyyy', '..o..'] },
    { name: '음표', bg: '#ffe89a', rows: ['.kkkk', '.k..k', '.k..k', 'kk.kk', 'kk.kk'] },
    { name: '나무', bg: '#bfe6fa', rows: ['..g..', '.ggg.', 'ggggg', '..n..', '..n..'] },
    { name: '머그컵', bg: '#ffe89a', rows: ['bbb..', 'bbbbb', 'bbb.b', 'bbbbb', 'bbb..'] },
    { name: '금붕어', bg: '#bfe6fa', rows: ['.oo..', 'oKo.o', 'ooooo', 'ooo.o', '.oo..'] },
    { name: '화살표', bg: '#ffe1e8', rows: ['..b..', '..bb.', 'bbbbb', '..bb.', '..b..'] },
    { name: '나비넥타이', bg: '#ffe89a', rows: ['r...r', 'rr.rr', 'rrkrr', 'rr.rr', 'r...r'] },
    { name: '번개', bg: '#34407c', rows: ['..yy.', '.yy..', 'yyyy.', '..yy.', '.yy..'] },
    { name: '스탠드', bg: '#d9d0f5', rows: ['.yyy.', 'yyyyy', '..k..', '..k..', '.kkk.'] },
    { name: '문', bg: '#ffdca8', rows: ['nnnnn', 'ntttn', 'nttKn', 'ntttn', 'ntttn'] },
    { name: '편지', bg: '#8fc7e8', rows: ['wwwww', 'wRwRw', 'wwRww', 'wwwww', 'wwwww'] },
    { name: '멍멍이', bg: '#bfe6fa', rows: ['n...n', 'nnnnn', 'nKnKn', 'nnknn', '.nnn.'] },
    { name: '꼬마 괴물', bg: '#ffe89a', rows: ['v...v', '.vvv.', 'vvWvv', 'vvvvv', 'v.v.v'] },
    { name: '전구', bg: '#34407c', rows: ['.yyy.', 'yywyy', 'yyyyy', '.yyy.', '..e..'] },
    { name: '작은 배', bg: '#bfe6fa', rows: ['..r..', '..rr.', '..k..', 'nnnnn', '.nnn.'] },
    { name: '양초', bg: '#5b6fb5', rows: ['..o..', '..y..', '.www.', '.www.', '.www.'] },
    { name: '깃발', bg: '#bfe6fa', rows: ['krrr.', 'krrrr', 'krrr.', 'k....', 'k....'] },
    { name: '숫자 7', bg: '#ffe89a', rows: ['bbbbb', '...bb', '..bb.', '.bb..', '.bb..'] },
    { name: '숫자 4', bg: '#cdeac0', rows: ['r..r.', 'r..r.', 'rrrrr', '...r.', '...r.'] },
    { name: '물음표', bg: '#d9d0f5', rows: ['.vvv.', 'vv.vv', '..vv.', '.....', '..v..'] },
    { name: '계단', bg: '#bfe6fa', rows: ['t....', 'tt...', 'ttt..', 'tttt.', 'ttttt'] },
    { name: '탑', bg: '#ffdca8', rows: ['e.e.e', 'eeeee', '.eKe.', '.eee.', 'eeeee'] },
    { name: '꽃', bg: '#cdeac0', rows: ['.ppp.', 'ppYpp', '.ppp.', '..g..', '.gg..'] },
    { name: '화분', bg: '#bfe6fa', rows: ['g.g.g', '.ggg.', '..g..', 'ooooo', '.ooo.'] },
    { name: '안경', bg: '#ffe1e8', rows: ['k...k', 'kkkkk', 'kSkSk', 'kkkkk', '.....'] },
    { name: '스마일', bg: '#8457d6', rows: ['.yyy.', 'yKyKy', 'yyyyy', 'yKKKy', '.yyy.'] },
  ] },
  { id: 'normal', name: '보통', size: 10, puzzles: [
    { name: '고양이', bg: '#bfe3d0', mirror: 'even', rows: [
      'o....', 'oo...', 'opooo', 'ooooo', 'ooKoo', 'ooKoo', 'oooop', 'owwwK', 'oowww', 'ooooo'] },
    { name: '유령', bg: '#7a5cc4', mirror: 'even', rows: [
      '...ww', '..www', '.wwww', '.wKKw', '.wKKw', 'wwwww', 'wpwww', 'wwwww', 'wwwww', 'w.ww.'] },
    { name: '사과', bg: '#fff0b8', rows: [
      '.....nn...', '....nn.gg.', '....n.ggg.', '.rrrnrrr..', 'rrrrrrrrr.',
      'rwrrrrrrr.', 'rwrrrrrrr.', 'rrrrrrrrr.', '.rrrrrrr..', '..rr.rr...'] },
    { name: '선인장', bg: '#ffdca8', rows: [
      '....gg....', '...gggg...', 'gg.gggg...', 'gg.gggg.gg', 'gg.gggg.gg',
      '.gggggg.gg', '...gggggg.', '...gggg...', '.nnnnnnnn.', '..nnnnnn..'] },
    { name: '로봇', bg: '#ffe07a', mirror: 'even', rows: [
      '....r', '....k', '.eeee', 'eeYYe', 'eeYYe', '.eeee', '.eKrr', '.eeee', '...kk', 'bbbbb'] },
    { name: '돛단배', bg: '#c4e9fb', rows: [
      '....w.....', '...ww.r...', '..www.rr..', '.wwww.rrr.', 'wwwww.rrrr',
      '....k.....', 'nnnnnnnnnn', '.nnnnnnnn.', '..nnnnnn..', 'bb.bbbb.bb'] },
  ] },
  { id: 'hard', name: '어려움', size: 15, puzzles: [
    { name: '나비', bg: '#d6f0c2', mirror: 'odd', rows: [
      'vvv.kk..', 'vvvv..k.', 'vppvv..k', 'vpppvv.k', 'vppppvvk', '.vpyyvvk', '.vvvvvvk', '...vvvvk',
      '..vvvvvk', '.vooovvk', '.voYovvk', '.vooov.k', '.vvvv..k', '..vv....', '..v.....'] },
    { name: '판다', bg: '#9fd68a', mirror: 'odd', rows: [
      '.kk.....', 'kkkk.www', 'kkkwwwww', 'kkwwwwww', '.wwwwwww', '.wwkkkww', 'wwkkWkww', 'wwkkkkww',
      'wwkkkwwk', 'wwwwwwkk', 'wppwwwww', '.wwwwwKw', '..wwwwwK', '...wwwww', '.....www'] },
    { name: '문어', bg: '#bfe8f2', mirror: 'odd', rows: [
      '.....rrr', '...rrrrr', '..rrrrrr', '..rwwrrr', '.rrrrrrr', '.rrWWrrr', '.rrWkrrr', '.rrrrrrr',
      '.rprrrKK', '..rrrrrr', 'r..rrrrr', 'rr.rrrrr', '.rrrr.rr', 'r.rr.rr.', 'rrr..rr.'] },
    { name: '딸기', bg: '#ffe3ea', mirror: 'odd', rows: [
      '.......g', '...g..gg', '..gggggg', '.rrggrgg', 'rrrrgrrg', 'rrYrrrrr', 'rrrrrYrr', 'rrrrrrrr',
      '.rrYrrrY', '.rrrrrrr', '..rrrYrr', '..rrrrrr', '...rrrrY', '....rrrr', '......rr'] },
    { name: '고래', bg: '#d9f3ef', rows: [
      '....s...s......', '...s.s.s.s.....', '......s........', '......s....b..b', '...bbbbb...bbbb',
      '..bbbbbbb...bb.', '.bbbbbbbbb..bb.', 'bbbbbbbbbbbbbb.', 'bbKbbbbbbbbbbb.', 'bbbbbbbbbbbbb..',
      'bwwbbbbbbbbbb..', 'wwwwwbbsbbbb...', '.wwwwwsssbb....', '..wwwwwsss.....', '........ss.....'] },
    { name: '열기구', bg: '#a8dcf7', mirror: 'odd', rows: [
      '.....rrr', '...rryyy', '..rryyrr', '.rryyrrr', '.rryyrrr', 'rrryyrrr', 'rrWyyWrr', '.rryyrrr',
      '.rrryyrr', '..rrryyr', '....rryr', '.....k..', '.....k..', '.....nnn', '.....nnn'] },
  ] },
  { id: 'expert', name: '고수', size: 20, puzzles: [
    { name: '부엉이', bg: '#5b6fb5', mirror: 'even', rows: [
      'nn........', 'nnnn......', 'nnnnnnnnnn', '.nnttttnnn', '.nttttttnn', '.ntWWWWttn', '.ntWkkWttn',
      '.ntWkkWtto', '.ntWWWWtoo', '.nnttttnoo', 'nnnnnnnnno', 'nnnttntttn', 'nnnttNttNt', 'nnntNttNtt',
      'nnnttNttNt', '.nnntNttNt', '.nn.nttttt', '..n..nnnnn', '....ooo...', 'eeeeeeeeee'] },
    { name: '성', bg: '#ffd3b8', mirror: 'even', rows: [
      '.........r', '...r.....k', '...k....vv', '..vv...vvv', '.vvvv.vvvv', 'vvvvvvvvvv', '.eeee.eeee',
      '.eKKe.eeKK', '.eKKe.eeKK', '.eeee.eeee', 'eeeeee.ee.', 'eeeeeeeeee', 'eeeeeeeeee', 'eeKeeKeeee',
      'eeKeeKeenn', 'eeeeeeennn', 'eeeeeennKn', 'eeeeeennnn', 'eeeeeennKn', 'gggggggggg'] },
    { name: '로켓', bg: '#34407c', mirror: 'even', rows: [
      '.........r', '........rr', '.......rrr', '......rrrr', '......wwww', '.....wwwww', '.....wwwbb',
      '.....wwbSS', '.....wwbSS', '.....wwwbb', '.....wwwww', '....rwwwww', '...rrwwwww', '..rrrwwKww',
      '.rrrrwwKww', '.rrr.wwwww', '.rr...eeee', '......oyyy', '.......oyy', 'y...y...oy'] },
    { name: '여우', bg: '#b9dfc4', mirror: 'even', rows: [
      'o.........', 'oo........', 'okoo......', 'okkoo.....', 'okkkoo.ooo', 'okkkoooooo', 'oookoooooo',
      '.ooooooooo', '.ooooooooo', '.oooKKoooo', 'wwooKKoooo', 'wwwooooooo', 'wwwwwooooo', '.wwwwwwooo',
      '..wwwwwwoo', '...wwwwwwo', '....wwwwkk', '.....wwwkk', '......wwwK', '.......www'] },
    { name: '크리스마스트리', bg: '#c9e4f7', mirror: 'even', rows: [
      '.........y', '........yy', '.........y', '........gg', '.......ggR', '......gggg', '.....ggYgg',
      '....gggggg', '.......ggg', '......gBgg', '.....ggggg', '....ggggRg', '...ggYgggg', '..gggggggg',
      '......gggg', '....gBgggY', '...ggggRgg', '.ggggggggg', 'rr.r...nnn', 'rr.rr..nnn'] },
    { name: '티라노사우루스', bg: '#ffe2a6', rows: [
      '...........gggggggg.', '..........gggggggggg', '..........ggKggggggg', '..........gggggggggg',
      '..........gggggggggg', '..........ggggggWgWg', '..........gggggg....', '..........gggggggg..',
      'g........ggggg......', 'g.......gggggg......', 'gg.....gggggggggg...', 'ggg...ggggggyyg.g...',
      'gggggggggggyyy......', '.ggggggggggyyy......', '..ggggggggyyy.......', '....ggggggyy........',
      '......ggg.gg........', '......gg...g........', '......g....g........', '......gg...gg.......'] },
  ] },
];

for (const level of LEVELS) level.puzzles.push(...(EXTRA[level.id] || []));

for (const level of LEVELS) level.puzzles.forEach((p, i) => {
  p.id = `${level.id}-${i + 1}`;
  p.no = i + 1;
  p.level = level;
  p.size = level.size;
  if (p.mirror) p.rows = p.rows.map(r =>
    r + [...(p.mirror === 'odd' ? r.slice(0, -1) : r)].reverse().join(''));
  const flat = p.rows.join('');
  p.solution = [...flat].map(ch => ch >= 'a' && ch <= 'z');
  p.colorAt = i => {
    const ch = flat[i].toLowerCase();
    return ch === '.' ? p.bg : p.pal ? p.pal[ch.charCodeAt(0) - 97] : COLORS[ch];
  };
});

if (typeof module !== 'undefined') module.exports = { LEVELS, COLORS };
