/* 오늘의 운세 · 생활 팁
 * 오늘의 일진(간지)과 내 일간·일지의 관계(십성, 합·충)로 하루 흐름을 읽는 오락·자기 이해용 콘텐츠입니다.
 * 같은 날짜·같은 사주에는 항상 같은 결과가 나옵니다. 건강·질병·사고 등을 예측하지 않습니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./saju.js'), require('./compat.js'));
  else root.Daily = factory(root.Saju, root.Compat);
})(typeof self !== 'undefined' ? self : this, function (Saju, Compat) {
  'use strict';

  const GOD_TEXT = {
    '비견': '나와 비슷한 사람들과 호흡이 맞는 날입니다. 동료와 함께하면 힘이 나지만, 내 방식만 고집하지 않도록 한 번 더 귀를 열어 보세요.',
    '겁재': '주변의 요청이나 지출이 늘기 쉬운 날입니다. 즉흥적인 약속과 소비는 한 박자 쉬고 결정하면 편합니다.',
    '식신': '말과 아이디어가 자연스럽게 흘러나오는 날입니다. 미뤄 둔 글, 기획, 요리처럼 손으로 만드는 일에 잘 맞습니다.',
    '상관': '기존 방식이 답답하게 느껴지는 날입니다. 새 아이디어를 시도하기 좋지만, 말이 앞서 마찰이 생기지 않도록 표현의 온도를 조절하세요.',
    '편재': '기회와 만남이 움직이는 날입니다. 새로운 제안이 들어올 수 있으니 열어 두되, 큰 결정은 하루 묵혀 보세요.',
    '정재': '차분히 정리하고 챙기기에 좋은 날입니다. 가계, 일정, 서류처럼 꾸준함이 필요한 일을 마무리하기 알맞습니다.',
    '편관': '해야 할 일과 책임이 몰리는 날입니다. 우선순위를 세 가지로 줄이고, 쉬는 시간을 일정에 먼저 넣어 두세요.',
    '정관': '약속과 절차가 잘 지켜지는 날입니다. 공식적인 자리나 보고, 정리된 소통에서 신뢰를 얻기 좋습니다.',
    '편인': '생각이 깊어지고 혼자 있고 싶은 날입니다. 공부, 독서, 계획 점검처럼 조용한 일에 집중하면 효율이 납니다.',
    '정인': '도움과 배움이 따르는 날입니다. 조언을 구하거나 필요한 정보를 찾으면 좋은 답을 얻기 쉽습니다.',
  };
  const BRANCH_TEXT = {
    hap: '오늘의 기운이 내 마음의 자리와 합을 이룹니다. 사람 사이가 부드럽고 협조를 얻기 쉽습니다.',
    sam: '오늘의 기운이 내 흐름과 같은 방향으로 이어집니다. 하던 일을 이어가기에 좋습니다.',
    chung: '오늘의 기운이 내 마음의 자리와 부딪힙니다. 변동이나 이동이 생길 수 있으니 일정에 여유를 두고 서두르지 마세요.',
    same: '오늘의 기운이 나와 같아 익숙하고 편안합니다.',
    none: '',
  };
  // 십성 그룹별 흐름(별 1~5): 일, 관계, 재물, 컨디션
  const STARS = [[3, 4, 2, 3], [4, 3, 3, 4], [3, 3, 5, 3], [5, 3, 3, 2], [3, 4, 2, 4]];
  const AXES = ['일·성과', '사람·관계', '재물·소비', '컨디션'];
  const ACTION = [
    '오늘의 한마디: 혼자 끌고 가기보다 한 사람에게 도움을 청해 보세요.',
    '오늘의 한마디: 떠오른 생각을 메모로 남겨 두세요. 쓸모 있는 씨앗이 됩니다.',
    '오늘의 한마디: 돈과 시간의 사용처를 한 줄로 적어 보세요.',
    '오늘의 한마디: 해야 할 일을 세 가지로 줄이고, 끝낸 일에 표시하세요.',
    '오늘의 한마디: 읽거나 배운 것 한 가지를 오늘 안에 써먹어 보세요.',
  ];
  // 생활 습관 팁 (의학적 조언이 아닌 일반 생활 팁)
  const LIFE = [
    '물 한 컵을 지금 마시고, 한 시간마다 자리에서 일어나 1분 스트레칭을 해 보세요.',
    '점심 후 10분만 햇볕을 쬐며 걸어 보세요. 오후 집중이 한결 수월해집니다.',
    '오늘 밤은 잠들기 1시간 전부터 화면 밝기를 낮춰 보세요.',
    '4초 들이마시고 6초 내쉬는 호흡을 1분만 해 보세요. 긴장이 풀리는 데 도움이 됩니다.',
    '커피는 오후 2시 이전에 마무리하고, 오후에는 따뜻한 차나 물로 바꿔 보세요.',
    '퇴근길에 한 정거장 먼저 내려 걸어 보세요. 가볍게 몸을 풀기 좋습니다.',
    '오늘 고마웠던 일 한 가지를 떠올리거나 적어 보세요. 마음이 한결 가벼워집니다.',
  ];

  const mod = (a, n) => ((a % n) + n) % n;

  /** @param {Object} r  Saju.calculate 결과  @param {{y,m,d}} date 양력 기준일(한국 시각) */
  function daily(r, date) {
    const today = Saju.dayPillarOf(date.y, date.m, date.d);
    const god = Saju.tenGod(r.dayMaster.stem, today.stem);
    const rel = Compat.branchRel(r.pillars.day.branch, today.branch);
    const base = STARS[god.group].slice();
    if (rel === 'hap' || rel === 'sam') { base[1] += 1; }
    if (rel === 'chung') { base[1] -= 1; base[3] -= 1; }
    const stars = base.map((v) => Math.max(1, Math.min(5, v)));

    // 부족한 오행 → 오늘의 색 (가장 약한 오행)
    const counts = r.elementCounts;
    const min = Math.min(...counts);
    const weak = counts.indexOf(min);
    const dayIdx = Math.floor(Date.UTC(date.y, date.m - 1, date.d) / 86400000);

    return {
      date, today, god: god.name, group: god.group,
      text: GOD_TEXT[god.name],
      branchText: BRANCH_TEXT[rel],
      axes: AXES.map((name, i) => ({ name, stars: stars[i] })),
      action: ACTION[god.group],
      life: LIFE[mod(dayIdx + r.dayMaster.stem, LIFE.length)],
      weakElement: weak,
      rel,
    };
  }

  return { daily, AXES };
});
