/* 신년운세 · 띠별 운세
 * 풀이할 해(기본 2027년)를 직접 지정해, 접속한 날짜와 상관없이 같은 결과를 냅니다.
 * (사주의 해는 1월 1일이 아니라 입춘에 바뀌므로, 입춘 전에 보는 사람에게도 새해 풀이를 보여 주기 위함입니다.)
 * 내 일간·일지·연지·월지·시지와 그해(세운)·그달(월운)의 십성, 합·충을 계산해 문구를 조합하는
 * 오락·자기 이해용 콘텐츠입니다. 건강·사고·재산 같은 실제 일을 예측하지 않습니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./saju.js'), require('./compat.js'));
  else root.NewYear = factory(root.Saju, root.Compat);
})(typeof self !== 'undefined' ? self : this, function (Saju, Compat) {
  'use strict';

  const TARGET_YEAR = 2027;
  const mod = (a, n) => ((a % n) + n) % n;
  const BRANCH_MAIN_STEM = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];

  const yearPillar = (y) => ({ stem: mod(y - 4, 10), branch: mod(y - 4, 12) });
  const pname = (p) => Saju.STEMS[p.stem] + Saju.BRANCHES[p.branch];

  const KEYWORD = {
    '비견': '함께하며 내 길 지키기', '겁재': '쓰임새 챙기기', '식신': '내 솜씨 보여 주기', '상관': '새로운 시도',
    '편재': '기회 잡기', '정재': '차곡차곡 쌓기', '편관': '책임지며 단단해지기', '정관': '믿음 쌓기',
    '편인': '방향 다시 잡기', '정인': '배우고 도움받기',
  };
  const YEAR_TEXT = {
    '비견': '나와 비슷한 사람들을 많이 만나는 해예요. 함께하면 든든하지만 서로 비교하게 될 수도 있어요. 내 역할과 몫을 먼저 분명히 해 두세요.',
    '겁재': '돈이나 사람 때문에 힘이 새기 쉬운 해예요. 보증을 서거나 동업을 하거나 충동적으로 쓰기 전에는 한 번 더 확인하세요.',
    '식신': '내 생각과 솜씨를 밖으로 내놓기 좋은 해예요. 미뤄 둔 글, 강의, 만들기를 시작해 보세요. 맛있는 것 먹고 쉬는 여유도 챙기세요.',
    '상관': '지금까지의 방식이 답답하고 새로운 걸 해 보고 싶어지는 해예요. 아이디어는 좋지만 말이 앞서 다툴 수 있으니 말투를 부드럽게 하세요.',
    '편재': '새로운 기회와 만남이 늘어나는 해예요. 크게 벌이기 전에 작게 먼저 해 보고 확인하는 게 좋아요.',
    '정재': '꾸준히 모으고 정리하기 좋은 해예요. 큰 도약보다 살림과 일의 틀을 튼튼히 다지는 데 알맞아요.',
    '편관': '맡은 일과 부담이 커지는 해예요. 힘들지만 인정받을 기회이기도 해요. 쉬는 시간을 먼저 일정에 넣어 두세요.',
    '정관': '내 자리와 평판이 반듯하게 자리 잡는 해예요. 승진, 자격, 공식적인 일에서 결과를 얻기 좋고 약속을 지키는 게 중요해요.',
    '편인': '생각이 깊어지고 갈 길을 다시 잡는 해예요. 새 공부나 방향 전환을 준비하기 좋아요. 고민만 길어지지 않게 기한을 정하세요.',
    '정인': '배움과 도움이 따르는 해예요. 공부, 자격증, 좋은 분의 조언이 힘이 되고 마음도 편안해져요.',
  };
  // 분야별 흐름(2~5): [일·성취, 재물, 관계, 마음·컨디션]
  const AXES = ['일·성취', '재물', '관계', '마음 컨디션'];
  const GOD_AXES = {
    '비견': [3, 3, 4, 4], '겁재': [3, 2, 3, 3], '식신': [4, 4, 4, 5], '상관': [4, 3, 3, 3],
    '편재': [4, 5, 4, 3], '정재': [4, 5, 3, 4], '편관': [4, 3, 3, 2], '정관': [5, 4, 4, 4],
    '편인': [3, 3, 3, 3], '정인': [4, 3, 4, 5],
  };
  const clamp = (n) => Math.max(2, Math.min(5, n));

  // 월운: 월별 한 줄(십성 기준)
  const MONTH_TEXT = {
    '비견': '비슷한 사람과 잘 맞는 달이에요. 함께 일하기 좋고, 내 방식만 고집하지 않으면 순조로워요.',
    '겁재': '약속과 쓰는 돈이 늘기 쉬운 달이에요. 충동적으로 쓰거나 빌려주기 전에 잠깐 멈추세요.',
    '식신': '말과 아이디어가 술술 나오는 달이에요. 미뤄 둔 계획을 시작하기 좋아요.',
    '상관': '답답함을 깨고 싶은 달이에요. 새로 해 보기는 좋지만 말투와 약속은 부드럽게 하세요.',
    '편재': '제안과 만남이 많아지는 달이에요. 열어 두되 큰 결정은 확인한 뒤에 하세요.',
    '정재': '차분히 챙기고 정리하기 좋은 달이에요. 살림, 서류, 일정을 마무리하세요.',
    '편관': '할 일과 책임이 몰리는 달이에요. 급한 일 세 가지만 고르고, 쉬는 시간을 먼저 정해 두세요.',
    '정관': '약속과 절차가 힘이 되는 달이에요. 공식적인 자리나 정리된 대화에 유리해요.',
    '편인': '혼자 생각하고 공부하기 좋은 달이에요. 계획을 점검하고 방향을 준비해 보세요.',
    '정인': '도움과 배움이 따르는 달이에요. 조언을 구하면 좋은 답을 얻기 쉬워요.',
  };
  const MONTH_BASE = { '정재': 4, '정관': 4, '정인': 4, '식신': 4, '편재': 3, '비견': 3, '상관': 3, '편인': 3, '겁재': 2, '편관': 2 };
  const REL_MONTH = {
    hap: '이 달은 가까운 사람과 사이가 부드러워요.',
    sam: '이 달은 내 흐름과 같은 방향이라 하던 일에 힘이 붙어요.',
    chung: '이 달은 일정과 마음이 흔들리기 쉬우니 여유를 두세요.',
  };

  // 사주 네 자리와 그해 지지의 관계
  const POS = {
    year: ['연지', '가족·바깥 환경'], month: ['월지', '일터·사회생활'],
    day: ['일지', '가까운 사람·가정'], hour: ['시지', '앞날 계획'],
  };
  const REL_TEXT = {
    hap: (t) => `${t} 쪽에서 도움과 좋은 인연이 붙기 쉬워요.`,
    sam: (t) => `${t} 쪽에서 사람들과 힘을 모으기 좋아요.`,
    chung: (t) => `${t} 쪽에서 변화나 이동이 생기기 쉬워요. 미리 일정에 여유를 두면 좋아요.`,
    same: (t) => `${t} 쪽 이야기가 올해 특히 진하게 나타나요.`,
  };

  // 절기(월의 시작) 날짜: 입춘(315°)부터 12절. 한국 날짜 {m,d}
  function termDate(Y, lon) {
    const jd0 = Saju.jdFromUtcMs(Date.UTC(Y, 2, 20, 12));
    let center = jd0 + (lon / 360) * 365.2422;
    if (lon >= 315) center -= 365.2422; // 입춘(315°)·경칩(345°)은 같은 해 2~3월
    const jd = Saju.findSolarTerm(center, lon, 12);
    const ms = Saju.utcMsFromJd(jd) + 9 * 3600000;
    const d = new Date(ms);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  }
  // 12개 달의 시작 날짜(인월=입춘 … 축월=소한). 마지막 요소는 다음 해 입춘(축월의 끝)
  function monthRanges(Y) {
    const lons = [315, 345, 15, 45, 75, 105, 135, 165, 195, 225, 255, 285];
    const starts = lons.map((L) => termDate(Y, L)); // 소한(285°)은 다음 해 1월로 계산됨
    starts.push(termDate(Y + 1, 315));
    return starts;
  }

  function newYear(r, Y) {
    Y = Y || TARGET_YEAR;
    const dm = r.pillars.day.stem;
    const yp = yearPillar(Y);
    const god = Saju.tenGod(dm, yp.stem);
    const branchGod = Saju.tenGod(dm, BRANCH_MAIN_STEM[yp.branch]);
    const dayBranch = r.pillars.day.branch;

    // 사주 네 자리와의 관계
    const rels = [];
    for (const k of ['year', 'month', 'day', 'hour']) {
      const p = r.pillars[k];
      if (!p) continue;
      const rel = Compat.branchRel(yp.branch, p.branch);
      if (rel !== 'none') rels.push({ pos: POS[k][0], topic: POS[k][1], rel, text: REL_TEXT[rel](POS[k][1]) });
    }
    const rDay = Compat.branchRel(yp.branch, dayBranch);

    // 분야별 별점
    const base = GOD_AXES[god.name].slice();
    if (rDay === 'chung') { base[2] -= 1; base[3] -= 1; }
    if (rDay === 'hap') base[2] += 1;
    if (rDay === 'sam') base[0] += 1;
    const axes = AXES.map((name, i) => ({ name, stars: clamp(base[i]) }));

    // 월별 흐름
    const ms0 = mod(yp.stem, 5) * 2 + 2; // 인월의 천간: 갑기→병, 을경→무, 병신→경, 정임→임, 무계→갑
    const bounds = monthRanges(Y);
    const starts = bounds; // 13개(마지막은 다음 해 입춘)
    const months = starts.slice(0, 12).map((s, i) => {
      const stem = mod(ms0 + i, 10), branch = mod(2 + i, 12);
      const g = Saju.tenGod(dm, stem).name;
      const rel = Compat.branchRel(branch, dayBranch);
      const end = starts[i + 1];
      let score = MONTH_BASE[g] + (rel === 'hap' || rel === 'sam' ? 1 : rel === 'chung' ? -1 : 0);
      const ed = new Date(Date.UTC(end.y, end.m - 1, end.d - 1));
      return {
        no: i + 1, name: Saju.STEMS[stem] + Saju.BRANCHES[branch], god: g,
        from: s, to: { m: ed.getUTCMonth() + 1, d: ed.getUTCDate() },
        text: MONTH_TEXT[g] + (REL_MONTH[rel] ? ' ' + REL_MONTH[rel] : ''), rel, score,
      };
    });
    months.forEach((m) => { m.tone = m.score >= 4 ? 'go' : m.score <= 2 ? 'care' : 'mid'; });

    // 대운과의 겹침
    const lc = r.luck && r.luck.current;
    const luck = lc ? { name: lc.pillar.name, god: Saju.tenGod(dm, lc.pillar.stem).name, from: Math.floor(lc.age) } : null;
    if (luck) luck.keyword = KEYWORD[luck.god];

    const lead = `${Y}년은 ${pname(yp)}(${Saju.STEMS_H[yp.stem]}${Saju.BRANCHES_H[yp.branch]})년이에요. 나의 올해 흐름은 ‘<b>${KEYWORD[god.name]}</b>’입니다. `;
    return {
      year: Y, name: pname(yp), hanja: Saju.STEMS_H[yp.stem] + Saju.BRANCHES_H[yp.branch], animal: Saju.ANIMALS[yp.branch],
      god: god.name, branchGod: branchGod.name, keyword: KEYWORD[god.name], summary: lead + YEAR_TEXT[god.name],
      axes, rels, months, luck,
    };
  }

  /* ---------- 띠별 ---------- */
  const GROUP_TEXT = [
    '올해는 나와 비슷한 사람들과 비교하고 겨루는 일이 늘 수 있어요. 내 속도를 지키는 게 중요해요.',
    '내가 가진 것을 밖으로 내놓는 해예요. 표현하고 만드는 데 힘이 나지만 체력과 시간 배분을 챙기세요.',
    '기회를 잡고 움직이는 해예요. 새 제안이 오면 작게 먼저 해 본 뒤 키우세요.',
    '책임과 기준이 높아지는 해예요. 부담은 크지만 단단해지고 인정받는 시기예요.',
    '배우고 도움받는 해예요. 공부와 조언이 힘이 되고 마음이 편안해져요.',
  ];
  const REL_ZODIAC = {
    same: ['나와 같은 띠의 해', '내 띠의 해라 나를 돌아보고 새로 정비할 일이 많아져요. 큰 변화는 서두르지 말고 한 해 계획을 천천히 세우세요.'],
    hap: ['좋은 짝을 만나는 해', '올해 기운과 짝이 잘 맞아 사람 사이가 부드럽고 도움을 받기 쉬워요. 만남과 제안에 마음을 열어 두세요.'],
    sam: ['힘이 모이는 해', '올해 기운과 같은 방향이라 하던 일에 힘이 붙어요. 여럿이 함께하는 일에 유리해요.'],
    chung: ['변화가 있는 해', '올해 기운과 서로 엇갈려 이동이나 변화가 생기기 쉬워요. 일정에 여유를 두고 무리한 약속은 줄이세요.'],
    none: ['무난한 해', '올해 기운과 크게 부딪히거나 맞물리지 않아서, 내 뜻대로 흐름을 만들어 가기 좋아요.'],
  };
  const TIPS = {
    same: '올해 목표를 세 가지로 줄여 보세요.',
    hap: '새로운 모임이나 함께하자는 제안에 한 번은 응해 보세요.',
    sam: '혼자보다 여럿이 시작하는 일을 골라 보세요.',
    chung: '이사·이직 같은 큰 결정은 두 번 확인하고 일정에 여유를 두세요.',
    none: '작은 습관 하나를 정해 꾸준히 해 보세요.',
  };
  function zodiac(branch, Y) {
    Y = Y || TARGET_YEAR;
    const yp = yearPillar(Y);
    const rel = Compat.branchRel(branch, yp.branch);
    const aEl = Saju.BRANCH_ELEMENT[branch];
    const grp = mod(Saju.stemElement(yp.stem) - aEl, 5); // 0 비겁 1 식상 2 재성 3 관성 4 인성
    const years = [];
    for (let y = 1950; y <= 2020; y++) if (mod(y - 4, 12) === branch) years.push(y);
    return {
      animal: Saju.ANIMALS[branch], branch, rel, relName: REL_ZODIAC[rel][0],
      text: REL_ZODIAC[rel][1] + ' ' + GROUP_TEXT[grp], tip: TIPS[rel], years,
    };
  }

  return { TARGET_YEAR, yearPillar, newYear, zodiac, monthRanges };
});
