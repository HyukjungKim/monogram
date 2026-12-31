// 트로피 목록과 받는 조건. 그림은 trophies-art.js (tools/trophy-art.js 로 만듦)
// mood: cute 귀여움, scary 무서움, funny 웃김, grand 장엄, odd 수상함
// hint: 받기 전에 보이는 말, why: 받은 뒤에 보이는 사유
// test(s): s 는 아래 상황. 참이면 받음. count(s) 는 [지금, 목표] 진행도
//   s.done(이름) 풀었나, s.total 푼 수, s.level(id) 난이도별 [푼 수, 전체], s.stats 누적 기록, s.trophies 받은 것
//   s.win 방금 완성한 퍼즐 { p, secs, run, date, muted } (완성한 순간이 아니면 null), s.run 지금 퍼즐에서 한 행동
const FOOD = ['버섯', '사과', '레몬', '타코', '복숭아', '귤', '가지', '생일 케이크', '치즈 조각', '키위', '망고', '컵케이크', '소프트아이스크림', '과일 배', '빙수', '도넛', '토마토', '고추', '월병', '감자튀김', '삼각김밥', '쿠키', '팝콘', '수박', '달걀 프라이', '체리', '스파게티', '샌드위치', '딸기', '옥수수', '빵', '햄버거', '피자', '국수', '버블티', '경단 꼬치', '조각 케이크', '포도', '크루아상', '막대 사탕', '닭다리', '프레첼', '그릇 아이스크림', '뼈다귀 고기', '팬케이크', '바게트', '베이컨', '초콜릿', '사탕', '베이글', '와플', '바나나', '퐁듀', '도시락', '샐러드', '부리또', '핫도그'];
const SEA = ['금붕어', '꽃게', '돌고래', '해파리', '문어', '고래', '열대어', '산호초', '바닷가재', '물개', '헤엄치는 고래', '오징어', '새우', '굴', '상어'];
const SPACE = ['로켓', '외계인', '비행접시', '지구', '고리 있는 행성', '혜성', '인공위성', '오락실 외계인'];
const EXTINCT = ['티라노사우루스', '목 긴 공룡', '매머드', '도도새'];
const HORROR = ['유령', '해골', '도깨비'];
const CATS = ['고양이', '줄무늬 고양이'];

const some = (names, goal = names.length) => s => [names.filter(s.done).length, goal];
const whole = id => s => s.level(id);
const clean = r => !r.hint && !r.check && !r.undo && !r.reset && !r.old;

const TROPHIES = [
  { id: 'chick', mood: 'cute', name: '첫 삐약 컵', hint: '퍼즐을 하나만 완성해 보세요. 뭔가 깨어날지도?', why: '첫 퍼즐을 완성한 순간 알이 깨졌습니다. 당신을 엄마로 압니다.', count: s => [s.total, 1] },
  { id: 'cater', mood: 'cute', name: '꼬물꼬물 애벌레 폐하', hint: '퍼즐 10개 완성', why: '퍼즐 10개. 한 칸 한 칸 기어서 왕위에 올랐습니다.', count: s => [s.total, 10] },
  { id: 'turtle', mood: 'grand', name: '백 살 거북 어르신', hint: '퍼즐 100개 완성', why: '퍼즐 100개. 어르신이 수염을 쓰다듬으며 고개를 끄덕이십니다.', count: s => [s.total, 100] },
  { id: 'whale', mood: 'grand', name: '우주를 삼킨 고래', hint: '퍼즐 500개 전부 완성', why: '500개의 그림이 모두 고래 배 속에서 별이 되었습니다. 더는 칠할 우주가 없습니다.', count: s => [s.total, s.all] },
  { id: 'sprout', mood: 'cute', name: '화분 대왕 새싹', hint: '쉬움 퍼즐 전부 완성', why: '쉬움을 모두 정복했습니다. 키는 작아도 왕은 왕입니다.', count: whole('easy') },
  { id: 'lion', mood: 'grand', name: '황금 갈기의 사자', hint: '보통 퍼즐 전부 완성', why: '보통을 모두 정복한, 전혀 보통이 아닌 자에게.', count: whole('normal') },
  { id: 'golem', mood: 'grand', name: '마음씨 고운 돌거인', hint: '어려움 퍼즐 전부 완성', why: '천 년 동안 이 잔을 품고 당신을 기다렸습니다. 머리에 꽃도 피었어요.', count: whole('hard') },
  { id: 'dragon', mood: 'grand', name: '별을 문 용', hint: '고수 퍼즐 전부 완성', why: '고수를 모두 정복했습니다. 용이 하늘에서 별을 하나 물어 왔습니다.', count: whole('expert') },
  { id: 'eye', mood: 'scary', name: '새벽을 지켜보는 눈알', hint: '모두 잠든 새벽 0시와 4시 사이에…', why: '새벽에 퍼즐을 완성했습니다. 당신만 깨어 있던 게 아닙니다.', test: s => s.win && s.win.date.getHours() < 4 },
  { id: 'clock', mood: 'scary', name: '4시 44분에 멈춘 시계', hint: '시계가 불길한 숫자에 멈출 때', why: '정확히 44초, 또는 4분 44초에 완성했습니다. 시계는 그 뒤로 움직이지 않습니다.', test: s => s.win && (s.win.secs === 44 || s.win.secs === 284) },
  { id: 'black', mood: 'scary', name: '열세 번째 검은 고양이', hint: '네 난이도의 불길한 번호를 모두 찾아오라옹', why: '모든 난이도의 13번을 완성했습니다. 이제 늘 당신 앞을 지나갑니다.', count: s => [s.thirteen, 4] },
  { id: 'skull', mood: 'scary', name: '촛불 켠 해골 이야기꾼', hint: '유령, 해골, 도깨비가 한자리에 모이는 밤', why: '무서운 그림 셋을 모두 완성했습니다. 촛불이 꺼지기 전에 이야기를 시작하죠.', count: some(HORROR) },
  { id: 'squid', mood: 'funny', name: '먹물 대참사 상', hint: '틀린 칸 확인을 눌렀는데 10칸 넘게 틀렸다면?', why: '한 번에 10칸 넘게 틀렸습니다. 오징어도 당황했습니다.', test: s => s.run && s.run.wrong >= 10 },
  { id: 'sloth', mood: 'funny', name: '업혀서 결승선 상', hint: '한 퍼즐에서 힌트를 아주아주 많이', why: '힌트를 20번 넘게 쓰고 완성했습니다. 나무늘보가 자기보다 게으르대요.', test: s => s.win && s.win.run.hint >= 20 },
  { id: 'mountain', mood: 'grand', name: '흔들리지 않는 산', hint: '어려움 이상을 힌트, 확인, 되돌리기 없이 단숨에', why: '힌트도, 확인도, 되돌리기도 없이 어려운 퍼즐을 완성했습니다. 산은 뒤를 돌아보지 않습니다.', test: s => s.win && s.win.p.size >= 15 && clean(s.win.run) },
  { id: 'roly', mood: 'funny', name: '벌떡 오뚝이', hint: '세 번 엎어져도 다시', why: '처음부터를 3번 누르고도 끝내 완성했습니다. 넘어뜨리면 더 세게 일어납니다.', test: s => s.win && s.win.run.reset >= 3 },
  { id: 'crab', mood: 'funny', name: '뒤로만 걷는 게', hint: '한 퍼즐에서 되돌리기 30번', why: '되돌리기를 30번 하고 완성했습니다. 옆으로 걷는 줄 알았는데 뒤로 걷네요.', test: s => s.win && s.win.run.undo >= 30 },
  { id: 'rabbit', mood: 'funny', name: '번개 맞은 토끼', hint: '쉬움을 눈 깜짝할 사이에 (힌트 없이 10초)', why: '힌트 없이 10초 안에 완성했습니다. 너무 빨라서 번개에 맞은 줄 몰랐대요.', test: s => s.win && s.win.secs <= 10 && !s.win.run.hint && !s.win.run.old },
  { id: 'web', mood: 'scary', name: '거미가 이사 온 잔', hint: '한 퍼즐을 30분 넘게 붙들고 있으면 누군가 집을 짓습니다', why: '30분 넘게 걸려 완성했습니다. 그사이 거미가 전입신고를 마쳤습니다.', test: s => s.win && s.win.secs >= 1800 },
  { id: 'hippo', mood: 'funny', name: '배 터진 하마', hint: '먹을 것 그림 15개 완성', why: '음식 15가지를 완성했습니다. 후식 배는 따로 있답니다.', count: some(FOOD, 15) },
  { id: 'dino', mood: 'cute', name: '멸종 반대 위원회', hint: '지금은 만날 수 없는 동물 넷을 찾아 주세요', why: '티라노사우루스, 목 긴 공룡, 매머드, 도도새를 되살렸습니다. 위원장이 피켓을 들고 울먹입니다.', count: some(EXTINCT) },
  { id: 'paw', mood: 'cute', name: '말랑 발바닥 임명장', hint: '고양이 두 마리의 허락이 필요합니다', why: '고양이 둘을 모두 완성했습니다. 오늘부로 정식 집사입니다.', count: some(CATS) },
  { id: 'poop', mood: 'funny', name: '황금 똥', hint: '보통 어딘가에 숨은 냄새나는 그림', why: '똥을 정성껏 한 칸씩 칠했습니다. 정성이 갸륵해 금으로 바꿔 드립니다.', count: some(['똥']) },
  { id: 'flame', mood: 'grand', name: '꺼지지 않는 불꽃', hint: '7일 연속으로 하루 한 퍼즐 완성', why: '7일 동안 하루도 빠짐없이 불씨를 지켰습니다.', count: s => [s.stats.best, 7] },
  { id: 'robot', mood: 'funny', name: '손에 불난 로봇', hint: '하루에 10번 완성', why: '하루에 10번 완성했습니다. 소화기는 왼쪽에 있습니다.', count: s => [s.stats.today, 10] },
  { id: 'fish', mood: 'funny', name: '기억력 3초 금붕어', hint: '같은 퍼즐을 3번 완성. 어? 이거 풀었던가?', why: '같은 퍼즐을 3번 완성했습니다. 어? 이 트로피 받았던가?', count: s => [Math.max(0, ...Object.values(s.stats.wins)), 3] },
  { id: 'brush', mood: 'grand', name: '하늘을 가른 붓', hint: '단 한 번의 획으로 20칸을', why: '손을 떼지 않고 20칸을 한 번에 칠했습니다. 구름이 둘로 갈라졌습니다.', test: s => s.win && s.win.run.stroke >= 20 },
  { id: 'pirate', mood: 'funny', name: '엑스가 좋은 해적', hint: '한 퍼즐에 ✕를 직접 100개', why: '✕를 100개나 그려 넣었습니다. 해적이 전부 보물 자리인 줄 알고 땅을 팠어요.', test: s => s.win && s.win.run.x >= 100 },
  { id: 'ninja', mood: 'cute', name: '소리 없는 달팽이 닌자', hint: '소리를 끄고 보통 이상을 조용히…', why: '소리를 끄고 완성했습니다. 아무도 못 들었습니다. 느려서 다 봤지만요.', test: s => s.win && s.win.muted && s.win.p.size >= 10 },
  { id: 'crystal', mood: 'odd', name: '당신을 고른 수정 구슬', hint: '아무거나 풀기로 만난 퍼즐 5번 완성', why: '당신이 퍼즐을 고른 게 아닙니다. 다섯 번 모두, 구슬이 골랐습니다.', count: s => [s.stats.random, 5] },
  { id: 'bear', mood: 'cute', name: '깜빡 잠든 곰', hint: '풀다가 5분 동안 꼼짝도 안 하면…', why: '5분이나 멈춰 있다가 돌아와 완성했습니다. 침 닦으세요.', test: s => s.win && s.win.run.nap },
  { id: 'kraken', mood: 'scary', name: '왕관 쓴 크라켄', hint: '바다에 사는 것 10마리 완성', why: '바다 생물 10마리를 불러냈더니, 그들의 왕도 함께 올라왔습니다.', count: some(SEA, 10) },
  { id: 'ufo', mood: 'odd', name: '납치당한 트로피', hint: '우주와 관련된 그림 6개 완성', why: '우주 그림 6개를 완성했습니다. 외계인이 상을 주려다 도로 가져가는 중입니다.', count: some(SPACE, 6) },
  { id: 'pumpkin', mood: 'scary', name: '호박 대왕의 초대', hint: '10월의 마지막 날에만 열리는 무도회', why: '핼러윈에 퍼즐을 완성했습니다. 초대장은 이미 당신의 침대 밑에 있습니다.', test: s => s.win && s.win.date.getMonth() === 9 && s.win.date.getDate() === 31 },
  { id: 'crane', mood: 'grand', name: '첫 해를 문 학', hint: '새해 첫날에 완성', why: '1월 1일에 퍼즐을 완성했습니다. 학이 새해 복을 등에 싣고 왔습니다.', test: s => s.win && s.win.date.getMonth() === 0 && s.win.date.getDate() === 1 },
  { id: 'mimic', mood: 'odd', name: '트로피를 먹는 트로피', hint: '다른 트로피를 모두 모으면 배고픈 녀석이 찾아옵니다', why: '나머지 트로피를 모두 모았습니다. 진열장 문을 꼭 잠그세요. 얘가 먹습니다.', count: s => [Object.keys(s.trophies).filter(id => id !== 'mimic').length, TROPHIES.length - 1] },
];
const MOODS = { cute: '귀여움', scary: '무서움', funny: '웃김', grand: '장엄', odd: '수상함' };

const Trophy = {
  earned(t, s) {
    if (t.test) return !!t.test(s);
    const [now, goal] = t.count(s);
    return now >= goal;
  },
  // 새로 받은 트로피들. 마지막 트로피는 나머지에 달려 있으므로 순서대로 넣으며 검사
  award(s, today) {
    const fresh = [];
    for (const t of TROPHIES) if (!s.trophies[t.id] && Trophy.earned(t, s)) { s.trophies[t.id] = today; fresh.push(t); }
    return fresh;
  },
  day: d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
  // 완성할 때마다 누적 기록 갱신
  record(stats, p, date, random, before) {
    const today = Trophy.day(date), yest = Trophy.day(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1));
    if (stats.day !== today) {
      stats.streak = stats.day === yest ? stats.streak + 1 : 1;
      stats.day = today;
      stats.today = 0;
    }
    stats.today++;
    stats.best = Math.max(stats.best, stats.streak);
    stats.wins[p.id] = (stats.wins[p.id] ?? (before ? 1 : 0)) + 1;
    if (random) stats.random++;
  },
};

if (typeof module !== 'undefined') module.exports = { TROPHIES, Trophy, MOODS, THEMES: { FOOD, SEA, SPACE, EXTINCT, HORROR, CATS } };
