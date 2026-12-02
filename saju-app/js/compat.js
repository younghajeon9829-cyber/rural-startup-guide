/* 궁합(관계 매칭도) 계산
 * - 두 사람의 사주 기둥만으로 계산하며, 어느 쪽을 먼저 넣어도 결과가 같습니다(대칭).
 * - 규칙: 일간 관계(천간합·상생·상극), 지지 관계(육합·삼합·충), 오행 보완
 * - 점수는 45~95로 제한하고 문구는 단정하지 않습니다. 오락·자기 이해용 참고 콘텐츠입니다.
 * 입력 person: { pillars: { year, month, day, hour|null } }  (각 기둥은 { stem, branch })
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./saju.js'));
  else root.Compat = factory(root.Saju);
})(typeof self !== 'undefined' ? self : this, function (Saju) {
  'use strict';

  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (v) => Math.max(45, Math.min(95, Math.round(v)));
  const EL = Saju.ELEMENTS;

  // 지지 관계: 육합 > 삼합(반합) > 같음 > 충 > 보통
  const SIX_HAP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  const SAM_GROUPS = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
  function branchRel(a, b) {
    if (a === b) return 'same';
    if (SIX_HAP.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return 'hap';
    if (mod(a - b, 12) === 6) return 'chung';
    if (SAM_GROUPS.some((g) => g.includes(a) && g.includes(b))) return 'sam';
    return 'none';
  }
  const BRANCH_SCORE = { hap: 92, sam: 84, same: 70, none: 68, chung: 48 };

  // 천간 관계
  function stemRel(a, b) {
    if (mod(a - b, 10) === 5) return 'hap'; // 갑기·을경·병신·정임·무계
    const d = mod(Saju.stemElement(b) - Saju.stemElement(a), 5);
    if (d === 0) return 'same';
    if (d === 1 || d === 4) return 'sheng';
    return 'ke';
  }
  const STEM_SCORE = { hap: 90, sheng: 80, same: 72, ke: 58 };

  function elementCounts(p) {
    const c = [0, 0, 0, 0, 0];
    for (const k of ['year', 'month', 'day', 'hour']) {
      const x = p[k];
      if (!x) continue;
      c[Saju.stemElement(x.stem)]++;
      c[Saju.BRANCH_ELEMENT[x.branch]]++;
    }
    return c;
  }

  function compat(A, B) {
    const pa = A.pillars, pb = B.pillars;
    const hits = []; // { key, good, w, extra }

    // 소통: 일간 관계 + 월간 관계
    const dayStem = stemRel(pa.day.stem, pb.day.stem);
    const monStem = stemRel(pa.month.stem, pb.month.stem);
    const talk = 0.75 * STEM_SCORE[dayStem] + 0.25 * STEM_SCORE[monStem];
    hits.push({ key: 'stem_' + dayStem, good: dayStem !== 'ke', w: 3 });

    // 감정: 일지 관계 (+ 일간합 보너스)
    const dayBr = branchRel(pa.day.branch, pb.day.branch);
    const heart = BRANCH_SCORE[dayBr] + (dayStem === 'hap' ? 3 : 0);
    if (dayBr !== 'none') hits.push({ key: 'day_' + dayBr, good: dayBr !== 'chung', w: 3 });

    // 일: 월지 관계 + 월간 관계
    const monBr = branchRel(pa.month.branch, pb.month.branch);
    const work = 0.7 * BRANCH_SCORE[monBr] + 0.3 * STEM_SCORE[monStem];
    if (monBr !== 'none') hits.push({ key: 'month_' + monBr, good: monBr !== 'chung', w: 2 });

    // 생활 리듬: 오행 보완 + 연지(+시지) 관계
    const ca = elementCounts(pa), cb = elementCounts(pb);
    let fill = 0, bothLack = [];
    for (let i = 0; i < 5; i++) {
      if (ca[i] === 0 && cb[i] > 0) fill++;
      else if (cb[i] === 0 && ca[i] > 0) fill++;
      else if (ca[i] === 0 && cb[i] === 0) bothLack.push(i);
    }
    const fillScore = 62 + 8 * Math.min(fill, 4) - 4 * bothLack.length;
    const yearBr = branchRel(pa.year.branch, pb.year.branch);
    const brs = [BRANCH_SCORE[yearBr]];
    if (pa.hour && pb.hour) brs.push(BRANCH_SCORE[branchRel(pa.hour.branch, pb.hour.branch)]);
    const brAvg = brs.reduce((x, y) => x + y, 0) / brs.length;
    const rhythm = 0.6 * fillScore + 0.4 * brAvg;
    if (fill >= 2) hits.push({ key: 'fill', good: true, w: 2, extra: { fill } });
    if (bothLack.length) hits.push({ key: 'both_lack', good: false, w: 2, extra: { el: bothLack[0] } });
    if (yearBr === 'chung') hits.push({ key: 'year_chung', good: false, w: 2 });
    if (yearBr === 'hap' || yearBr === 'sam') hits.push({ key: 'year_hap', good: true, w: 1 });

    const axes = [
      { key: 'talk', name: '소통', score: clamp(talk) },
      { key: 'heart', name: '감정', score: clamp(heart) },
      { key: 'work', name: '일', score: clamp(work) },
      { key: 'rhythm', name: '생활 리듬', score: clamp(rhythm) },
    ];
    const total = clamp(0.3 * axes[0].score + 0.3 * axes[1].score + 0.2 * axes[2].score + 0.2 * axes[3].score);
    const weakest = axes.slice().sort((x, y) => x.score - y.score)[0];

    return {
      total, axes, weakest: weakest.key,
      good: hits.filter((h) => h.good).sort((x, y) => y.w - x.w),
      care: hits.filter((h) => !h.good).sort((x, y) => y.w - x.w),
      detail: { dayStem, monStem, dayBr, monBr, yearBr, fill, bothLack },
    };
  }

  /* ---------- 문구 (단정하지 않고 풀이법을 함께 제시) ---------- */
  const GOOD = {
    stem_hap: '일간끼리 서로 끌어당기는 합(合)이 있습니다. 처음 만났을 때부터 낯설지 않고, 말이 잘 통하는 편입니다.',
    stem_sheng: '한쪽이 다른 쪽을 북돋는 상생의 관계입니다. 곁에 있으면 힘이 나고 서로 성장에 도움이 됩니다.',
    stem_same: '결이 비슷해서 서로를 빠르게 이해합니다. 다만 같은 약점도 닮기 쉬워 일부러 다른 관점을 구하는 것이 좋습니다.',
    day_hap: '마음의 자리(일지)가 합을 이룹니다. 감정을 나누고 서로를 편안하게 하는 힘이 큽니다.',
    day_sam: '마음의 자리가 같은 흐름으로 이어집니다. 같은 방향을 바라볼 때 마음이 잘 맞습니다.',
    day_same: '마음의 자리가 같아 기본 정서가 닮았습니다. 말하지 않아도 통하는 순간이 있습니다.',
    month_hap: '사회생활과 일의 자리(월지)가 합을 이룹니다. 함께 일하거나 계획을 세울 때 호흡이 좋습니다.',
    month_sam: '일하는 방향이 같은 흐름이라 협업에서 시너지가 납니다.',
    month_same: '일을 대하는 기본 태도가 비슷해서 역할 분담이 수월합니다.',
    fill: '서로 부족한 기운을 채워 주는 사이입니다. 한 사람이 약한 부분을 다른 사람이 자연스럽게 메워 줍니다.',
    year_hap: '큰 가치관과 삶의 방향이 어긋나지 않습니다. 오래 이어갈수록 안정감이 생기는 편입니다.',
  };
  const CARE = {
    stem_ke: '말하는 방식과 사고방식이 달라 부딪힐 수 있습니다. 한쪽은 직설적이고 다른 쪽은 신중하다면 오해가 생기기 쉽습니다.',
    day_chung: '마음의 자리가 서로 반대 방향에 있습니다. 감정 표현의 속도와 방식이 달라 서운함이 쌓일 수 있습니다.',
    month_chung: '일하는 방식과 우선순위가 달라 의견이 갈릴 수 있습니다.',
    year_chung: '삶의 큰 방향이나 가치관에서 차이가 있을 수 있습니다. 이야기를 충분히 나눌수록 차이가 강점이 됩니다.',
  };
  function bothLackText(el) {
    return `두 사람 모두 ${EL[el]}의 기운이 약합니다. ${['성장과 계획이', '표현과 열정이', '안정과 중심이', '결단과 마무리가', '휴식과 유연함이'][el]} 둘 다 부족해지기 쉬우니, 생활 속에서 의식적으로 챙기면 좋습니다.`;
  }

  const REL = {
    friend: { name: '친구', intro: '친구로서 보면', tip: { talk: '솔직하게 말하되 상대의 속도를 기다려 주세요.', heart: '서운한 일은 쌓아 두지 말고 가볍게 먼저 꺼내 보세요.', work: '함께 계획할 땐 역할을 먼저 나누면 편합니다.', rhythm: '만나는 시간대와 횟수의 기준을 서로 맞춰 보세요.' } },
    work: { name: '동료·동업', intro: '함께 일하는 사이로 보면', tip: { talk: '회의에서는 결론과 근거를 분리해 말하면 오해가 줄어듭니다.', heart: '감정이 상한 날은 업무 이야기를 하루 미루는 규칙이 도움이 됩니다.', work: '역할과 결정권을 문서로 정해 두세요.', rhythm: '일정과 마감 기준을 처음에 합의해 두세요.' } },
    family: { name: '가족', intro: '가족으로 보면', tip: { talk: '가까운 사이일수록 말의 온도를 한 번 낮춰 보세요.', heart: '고맙다는 표현을 일부러 소리 내어 해 보세요.', work: '집안일과 책임은 서로 눈치 대신 목록으로 나누세요.', rhythm: '식사·휴식 시간을 함께 맞추는 습관이 좋습니다.' } },
    lover: { name: '연인', intro: '연인으로 보면', tip: { talk: '서운함은 "나는 ~해서 속상했어"로 시작해 보세요.', heart: '감정 표현의 속도가 다르다는 것을 서로 인정해 주세요.', work: '미래 계획은 큰 방향부터 천천히 이야기해 보세요.', rhythm: '데이트의 시간대와 휴식 시간을 서로 존중해 주세요.' } },
  };

  function label(total) {
    if (total >= 82) return '결이 잘 맞는 사이';
    if (total >= 70) return '서로 보완하는 사이';
    if (total >= 58) return '맞추어 가는 사이';
    return '차이가 큰 만큼 배울 점이 많은 사이';
  }

  function narrate(res, rel) {
    const r = REL[rel] || REL.friend;
    const good = res.good.slice(0, 2).map((h) => GOOD[h.key]).filter(Boolean);
    let care = res.care.slice(0, 1).map((h) => (h.key === 'both_lack' ? bothLackText(h.extra.el) : CARE[h.key])).filter(Boolean);
    if (!care.length) care = ['큰 충돌 요소는 보이지 않습니다. 다만 닮은 점이 많을수록 같이 지칠 때 같이 지치기 쉬우니, 쉬는 시간을 서로 챙겨 주세요.'];
    return {
      label: label(res.total),
      summary: `${r.intro} ${label(res.total)}입니다. 전체 매칭도는 ${res.total}점이며, 점수보다 아래의 풀이를 대화의 소재로 활용해 보세요.`,
      good: good.length ? good : ['서로 다른 점이 많아 처음엔 낯설 수 있지만, 그만큼 서로에게 새로운 관점을 줍니다.'],
      care,
      tip: r.tip[res.weakest],
      relName: r.name,
    };
  }

  return { compat, narrate, branchRel, stemRel, REL, label };
});
