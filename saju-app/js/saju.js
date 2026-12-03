/* 만세력 계산 엔진 (사주 四柱)
 * - 연주·월주: 태양 황경(입춘 315°, 이후 30°마다 12절기)으로 판정
 * - 일주: 율리우스 일수(JDN) 기준
 * - 시주: 일간 기준 시두법
 * - 대운: 성별·연간 음양으로 순/역행, 절입일까지 일수 ÷ 3 = 시작 나이
 * 브라우저와 Node 양쪽에서 쓸 수 있도록 UMD 형태로 작성했습니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Saju = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const STEMS_H = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const BRANCHES_H = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  const ELEMENTS = ['목', '화', '토', '금', '수'];
  const ELEMENTS_H = ['木', '火', '土', '金', '水'];
  // 지지 오행 (자 수, 축 토, 인 목, 묘 목, 진 토, 사 화, 오 화, 미 토, 신 금, 유 금, 술 토, 해 수)
  const BRANCH_ELEMENT = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  // 지지의 본기(대표 천간) 인덱스 — 십성 계산용
  const BRANCH_MAIN_STEM = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];

  const stemElement = (s) => Math.floor(s / 2);
  const stemYang = (s) => s % 2 === 0;

  /* ---------- 천문 계산 ---------- */
  const rad = (d) => (d * Math.PI) / 180;
  const mod = (a, n) => ((a % n) + n) % n;

  function jdFromUtcMs(ms) {
    return ms / 86400000 + 2440587.5;
  }
  function utcMsFromJd(jd) {
    return (jd - 2440587.5) * 86400000;
  }

  // 태양 겉보기 황경(도). Meeus 저정밀식, 오차 약 0.01° (≈15분)
  function sunLongitude(jd) {
    const T = (jd - 2451545.0) / 36525;
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const C =
      (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(rad(M)) +
      (0.019993 - 0.000101 * T) * Math.sin(rad(2 * M)) +
      0.000289 * Math.sin(rad(3 * M));
    const omega = 125.04 - 1934.136 * T;
    return mod(L0 + C - 0.00569 - 0.00478 * Math.sin(rad(omega)), 360);
  }

  // jd 근처에서 태양 황경이 target(도)이 되는 시각(JD)을 이분법으로 찾음
  function findSolarTerm(centerJd, target, spanDays) {
    const f = (jd) => mod(sunLongitude(jd) - target + 180, 360) - 180;
    let lo = centerJd - spanDays;
    let hi = centerJd + spanDays;
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      if (f(mid) < 0) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /* ---------- 음력 → 양력 (브라우저/Node 내장 Intl 중국력 사용) ---------- */
  let lunarFmt = null;
  function lunarToSolar(ly, lm, ld, leap) {
    if (!lunarFmt) {
      lunarFmt = new Intl.DateTimeFormat('en-u-ca-chinese', {
        timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric',
      });
    }
    const start = Date.UTC(ly, 0, 10, 3);
    const end = Date.UTC(ly + 1, 2, 10, 3);
    for (let t = start; t <= end; t += 86400000) {
      const parts = lunarFmt.formatToParts(new Date(t));
      let yy, mm, dd;
      for (const p of parts) {
        if (p.type === 'relatedYear') yy = +p.value;
        else if (p.type === 'month') mm = p.value;
        else if (p.type === 'day') dd = +p.value;
      }
      const isLeap = /bis|윤/i.test(mm);
      const mNum = parseInt(mm, 10);
      if (yy === ly && mNum === lm && dd === ld && isLeap === !!leap) {
        const d = new Date(t);
        return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
      }
    }
    return null;
  }

  /* ---------- 간지 유틸 ---------- */
  function idx60(stem, branch) {
    for (let i = 0; i < 60; i++) if (i % 10 === stem && i % 12 === branch) return i;
    return -1;
  }
  const pillar = (stem, branch) => ({
    stem, branch,
    name: STEMS[stem] + BRANCHES[branch],
    hanja: STEMS_H[stem] + BRANCHES_H[branch],
  });

  // 일간(dm) 기준 상대 천간(s)의 십성 이름
  function tenGod(dm, s) {
    const de = stemElement(dm), se = stemElement(s);
    const same = stemYang(dm) === stemYang(s);
    const rel = mod(se - de, 5); // 0 비겁, 1 식상, 2 재성, 3 관성, 4 인성
    const names = [
      ['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인'],
    ];
    return { name: names[rel][same ? 0 : 1], group: rel }; // group: 0~4
  }
  const GROUP_NAMES = ['비겁', '식상', '재성', '관성', '인성'];

  /* ---------- 메인 계산 ---------- */
  /**
   * @param {Object} o
   *  y,m,d       생년월일
   *  calendar    'solar' | 'lunar'
   *  leap        음력 윤달 여부
   *  hour,minute 출생 시각(없으면 null)
   *  gender      'M' | 'F'
   *  correct30   true면 출생 시각에서 30분을 뺌(동경 135°→127.5° 보정)
   *  now         기준 시각 Date (세운·대운 계산용)
   */
  function calculate(o) {
    let { y, m, d } = o;
    let converted = null;
    if (o.calendar === 'lunar') {
      const s = lunarToSolar(y, m, d, o.leap);
      if (!s) throw new Error('입력한 음력 날짜를 찾을 수 없습니다. 월·일·윤달 여부를 확인해 주세요.');
      converted = s;
      ({ y, m, d } = s);
    }
    const hasTime = o.hour !== null && o.hour !== undefined && !Number.isNaN(o.hour);
    let H = hasTime ? o.hour : 12;
    let Mi = hasTime ? o.minute || 0 : 0;

    // 벽시계(KST) 시각 → 보정
    let wall = Date.UTC(y, m - 1, d, H, Mi);
    if (hasTime && o.correct30) wall -= 30 * 60000;
    const utcMs = wall - 9 * 3600000; // KST → UTC
    const jd = jdFromUtcMs(utcMs);

    const wd = new Date(wall); // UTC 필드가 곧 벽시계 값
    const wH = wd.getUTCHours();

    // 일주: 23시 이후는 다음 날로 계산
    let dayNum = Math.floor(wall / 86400000);
    if (hasTime && wH >= 23) dayNum += 1;
    const jdn = dayNum + 2440588;
    const dIdx = mod(jdn + 49, 60);
    const dayP = pillar(dIdx % 10, dIdx % 12);

    // 연주·월주
    const lon = sunLongitude(jd);
    const calYear = wd.getUTCFullYear();
    const calMonth = wd.getUTCMonth() + 1;
    let sy = calYear;
    if (calMonth <= 2 && lon < 315 && lon >= 270) sy -= 1;
    const yearP = pillar(mod(sy - 4, 10), mod(sy - 4, 12));
    const mIdx = Math.floor(mod(lon - 315, 360) / 30); // 인월=0
    const monthStemStart = [2, 4, 6, 8, 0][yearP.stem % 5];
    const monthP = pillar((monthStemStart + mIdx) % 10, (2 + mIdx) % 12);

    // 절기일에 태어났는데 시각을 모르면 월주가 달라질 수 있음
    let termWarning = false;
    if (!hasTime) {
      const a = Math.floor(mod(sunLongitude(jdFromUtcMs(Date.UTC(y, m - 1, d, 0) - 9 * 3600000)) - 315, 360) / 30);
      const b = Math.floor(mod(sunLongitude(jdFromUtcMs(Date.UTC(y, m - 1, d, 24) - 9 * 3600000)) - 315, 360) / 30);
      termWarning = a !== b;
    }

    // 시주
    let hourP = null;
    if (hasTime) {
      const hb = Math.floor(((wH + 1) % 24) / 2);
      hourP = pillar(((dayP.stem % 5) * 2 + hb) % 10, hb);
    }

    const pillars = { year: yearP, month: monthP, day: dayP, hour: hourP };
    const dm = dayP.stem;

    // 오행 분포 (천간 + 지지, 시주 없으면 6글자)
    const counts = [0, 0, 0, 0, 0];
    const gods = [0, 0, 0, 0, 0];
    const godList = {};
    const addAll = (key, p) => {
      if (!p) return;
      counts[stemElement(p.stem)]++;
      counts[BRANCH_ELEMENT[p.branch]]++;
      if (key !== 'day') {
        const g1 = tenGod(dm, p.stem);
        gods[g1.group]++;
        godList[key + 'Stem'] = g1.name;
      }
      const g2 = tenGod(dm, BRANCH_MAIN_STEM[p.branch]);
      gods[g2.group]++;
      godList[key + 'Branch'] = g2.name;
    };
    for (const k of ['year', 'month', 'day', 'hour']) addAll(k, pillars[k]);

    // 대운
    const forward = stemYang(yearP.stem) === (o.gender === 'M');
    const boundaryLon = mod(315 + 30 * (forward ? mIdx + 1 : mIdx), 360);
    const termJd = findSolarTerm(jd + (forward ? 15 : -15), boundaryLon, 20);
    const daysToTerm = Math.abs(termJd - jd);
    const startAge = daysToTerm / 3; // 3일 = 1년
    const monthIdx60 = idx60(monthP.stem, monthP.branch);
    const luck = [];
    for (let i = 1; i <= 8; i++) {
      const k = mod(monthIdx60 + (forward ? i : -i), 60);
      luck.push({ age: startAge + (i - 1) * 10, pillar: pillar(k % 10, k % 12) });
    }

    // 현재 세운·대운
    const now = o.now || new Date();
    const nowJd = jdFromUtcMs(now.getTime());
    const nowLon = sunLongitude(nowJd);
    const nowYear = now.getFullYear() - (now.getMonth() < 2 && nowLon < 315 && nowLon >= 270 ? 1 : 0);
    const thisYear = pillar(mod(nowYear - 4, 10), mod(nowYear - 4, 12));
    const age = (nowJd - jd) / 365.2422;
    let curLuck = null;
    for (const l of luck) if (age >= l.age) curLuck = l;

    return {
      input: { y, m, d, hasTime, hour: hasTime ? o.hour : null, minute: hasTime ? o.minute || 0 : null, gender: o.gender, converted },
      pillars,
      dayMaster: { stem: dm, name: STEMS[dm], hanja: STEMS_H[dm], element: stemElement(dm), yang: stemYang(dm) },
      animal: ANIMALS[yearP.branch],
      elementCounts: counts,
      godGroups: gods,
      godList,
      luck: { forward, startAge, list: luck, current: curLuck },
      thisYear: { year: nowYear, pillar: thisYear, god: tenGod(dm, thisYear.stem), branchGod: tenGod(dm, BRANCH_MAIN_STEM[thisYear.branch]) },
      age,
      termWarning,
    };
  }

  // 양력 날짜(y,m,d)의 일진(日辰)
  function dayPillarOf(y, m, d) {
    const jdn = Math.floor(Date.UTC(y, m - 1, d) / 86400000) + 2440588;
    const i = mod(jdn + 49, 60);
    return pillar(i % 10, i % 12);
  }

  return {
    dayPillarOf, STEMS, STEMS_H, BRANCHES, BRANCHES_H, ANIMALS, ELEMENTS, ELEMENTS_H, GROUP_NAMES,
    BRANCH_ELEMENT, stemElement, stemYang, sunLongitude, findSolarTerm,
    jdFromUtcMs, utcMsFromJd, lunarToSolar, tenGod, calculate,
  };
});
