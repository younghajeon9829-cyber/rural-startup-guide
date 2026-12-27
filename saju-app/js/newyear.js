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
    '비견': '협업과 자립', '겁재': '지출 점검과 균형', '식신': '표현과 결과물', '상관': '새로운 시도',
    '편재': '기회와 확장', '정재': '정리와 내실', '편관': '책임과 단련', '정관': '신뢰와 정돈',
    '편인': '전환과 탐색', '정인': '배움과 도움',
  };
  const YEAR_TEXT = {
    '비견': '나와 비슷한 사람, 동료와 경쟁자가 늘어나는 해입니다. 함께하면 힘이 나지만 비교의 압박도 따라오니, 내 역할과 몫을 먼저 분명히 하세요.',
    '겁재': '지출과 인간관계에서 에너지가 새기 쉬운 해입니다. 보증, 동업, 충동적인 지출은 한 번 더 확인하고 움직이면 안정적입니다.',
    '식신': '표현과 결과물이 자연스럽게 나오는 해입니다. 미뤄 둔 작품·강의·콘텐츠를 세상에 내놓기 좋고, 먹고 즐기는 여유도 챙길 수 있습니다.',
    '상관': '기존 틀을 벗어나 새로운 시도를 하고 싶어지는 해입니다. 아이디어는 좋지만 말이 앞서 마찰이 생길 수 있으니 표현의 온도를 조절하세요.',
    '편재': '기회와 움직이는 돈이 커지는 해입니다. 새로운 거래와 인맥이 열리는 만큼, 크게 벌리기 전에 작게 검증하는 단계를 두세요.',
    '정재': '꾸준한 수입과 관리의 해입니다. 화려한 도약보다 가계와 일의 구조를 다지고 저축·정리를 하기에 알맞습니다.',
    '편관': '책임과 압박이 늘어나는 해입니다. 맡은 일이 무거워지지만 인정받을 기회이기도 합니다. 휴식을 일정에 먼저 넣어 두세요.',
    '정관': '역할과 평판이 정돈되는 해입니다. 승진·자격·공식 절차처럼 제도 안에서 결실을 보기 좋고, 약속과 신뢰가 중요해집니다.',
    '편인': '생각이 깊어지고 방향을 다시 잡는 해입니다. 새 공부나 전환을 준비하기 좋지만 고민만 길어지기 쉬우니 기한을 정해 두세요.',
    '정인': '배움과 도움이 따르는 해입니다. 자격 취득, 학습, 귀인의 조언이 힘이 되며 마음이 안정되는 시기입니다.',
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
    '비견': '비슷한 사람과 호흡이 맞는 달. 협업에 좋고 내 방식만 고집하지 않으면 순조롭습니다.',
    '겁재': '약속과 지출이 늘기 쉬운 달. 즉흥적인 소비와 빌려주는 일은 한 박자 쉬세요.',
    '식신': '말과 아이디어가 잘 풀리는 달. 미뤄 둔 기획이나 만들기를 시작하기 좋습니다.',
    '상관': '답답함을 깨고 싶은 달. 새 시도는 좋지만 말투와 약속은 부드럽게 다듬으세요.',
    '편재': '제안과 만남이 움직이는 달. 열어 두되 큰 결정은 확인 후에 하세요.',
    '정재': '차분히 챙기고 정리하기 좋은 달. 가계, 서류, 일정을 마무리하세요.',
    '편관': '할 일과 책임이 몰리는 달. 우선순위를 줄이고 쉬는 시간을 먼저 정해 두세요.',
    '정관': '절차와 신뢰가 힘이 되는 달. 공식적인 자리와 정돈된 소통에 유리합니다.',
    '편인': '혼자 생각하고 공부하기 좋은 달. 계획 점검이나 방향 전환을 준비하세요.',
    '정인': '도움과 배움이 따르는 달. 조언을 구하면 좋은 답을 얻기 쉽습니다.',
  };
  const MONTH_BASE = { '정재': 4, '정관': 4, '정인': 4, '식신': 4, '편재': 3, '비견': 3, '상관': 3, '편인': 3, '겁재': 2, '편관': 2 };
  const REL_MONTH = {
    hap: '이 달은 내 일지와 합을 이루어 사람 사이가 부드럽습니다.',
    sam: '이 달은 내 흐름과 같은 방향이라 이어 가던 일에 힘이 붙습니다.',
    chung: '이 달은 내 일지와 부딪혀 일정과 마음이 흔들리기 쉬우니 여유를 두세요.',
  };

  // 사주 네 자리와 그해 지지의 관계
  const POS = {
    year: ['연지', '바깥 환경·가족 배경'], month: ['월지', '직장·사회생활'],
    day: ['일지', '가까운 관계·가정'], hour: ['시지', '계획·미래 준비'],
  };
  const REL_TEXT = {
    hap: (t) => `${t}에서 도움과 인연이 붙기 쉬운 합(合)이 들어옵니다.`,
    sam: (t) => `${t}에서 협력의 기운이 모이는 삼합(三合)의 흐름이 있습니다.`,
    chung: (t) => `${t}에서 변화나 이동이 생기기 쉬운 충(沖)이 있습니다. 미리 일정과 마음의 여유를 두면 좋습니다.`,
    same: (t) => `${t}에서 같은 기운이 겹쳐 그 영역의 이야기가 진하게 드러납니다.`,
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
      if (rel !== 'none') rels.push({ pos: POS[k][0], topic: POS[k][1], rel, text: REL_TEXT[rel](`${POS[k][0]}(${POS[k][1]})`) });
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

    const lead = `${Y}년은 ${pname(yp)}(${Saju.STEMS_H[yp.stem]}${Saju.BRANCHES_H[yp.branch]})년, 나에게는 <b>${god.name}</b>의 흐름입니다. `;
    return {
      year: Y, name: pname(yp), hanja: Saju.STEMS_H[yp.stem] + Saju.BRANCHES_H[yp.branch], animal: Saju.ANIMALS[yp.branch],
      god: god.name, branchGod: branchGod.name, keyword: KEYWORD[god.name], summary: lead + YEAR_TEXT[god.name],
      axes, rels, months, luck,
    };
  }

  /* ---------- 띠별 ---------- */
  const GROUP_TEXT = [
    '같은 기운이 겹쳐 주변과 비교하고 경쟁하는 장면이 늘 수 있어요. 내 속도를 지키는 것이 중요합니다.',
    '내가 가진 것을 쏟아 내는 흐름이에요. 표현과 결과물에 힘이 나지만 체력과 시간 배분을 챙기세요.',
    '기회를 잡고 움직이는 흐름이에요. 새 제안이 오면 작게 시험해 본 뒤 키우세요.',
    '책임과 기준이 높아지는 흐름이에요. 부담은 크지만 단련되고 인정받는 시기입니다.',
    '배우고 도움받는 흐름이에요. 공부와 조언이 힘이 되며 마음이 안정됩니다.',
  ];
  const REL_ZODIAC = {
    same: ['본띠의 해', '같은 띠의 해라 나를 돌아보고 새로 정비하는 일이 많아집니다. 큰 변화는 서두르지 말고 한 해 계획을 천천히 세우세요.'],
    hap: ['합이 드는 해', '올해의 기운과 합을 이뤄 사람 사이가 부드럽고 협조를 얻기 쉽습니다. 만남과 제안을 열어 두세요.'],
    sam: ['삼합의 해', '올해의 기운과 같은 방향으로 이어져 하던 일에 힘이 붙습니다. 연합과 협업에 유리합니다.'],
    chung: ['부딪히는 해', '올해의 기운과 맞부딪혀 이동·변화가 생기기 쉽습니다. 일정에 여유를 두고 무리한 약속은 줄이세요.'],
    none: ['무난한 해', '크게 부딪히거나 합하지 않아 내 의지로 흐름을 만들어 가기 좋은 해입니다.'],
  };
  const TIPS = {
    same: '한 해의 목표를 세 가지로 줄여 보세요.',
    hap: '새로운 모임이나 협업 제안에 한 번은 응해 보세요.',
    sam: '혼자보다 팀으로 시작하는 일을 골라 보세요.',
    chung: '이동·이직·이사 같은 큰 결정은 두 번 확인하고 일정에 완충 시간을 두세요.',
    none: '작은 습관 하나를 정해 꾸준히 이어 가 보세요.',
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
