// 실행: node saju-app/tests/saju.test.js
const assert = require('assert');
const S = require('../js/saju.js');

const kst = (jd) => new Date(S.utcMsFromJd(jd) + 9 * 3600000).toISOString().replace('T', ' ').slice(0, 16);
const calc = (o) => S.calculate(Object.assign({ calendar: 'solar', gender: 'M', now: new Date('2026-12-02T00:00:00Z') }, o));
const names = (r) => ['year', 'month', 'day', 'hour'].map((k) => (r.pillars[k] ? r.pillars[k].name : '--')).join(' ');

// 1) 일주 기준점: 2000-01-01 무오일, 2024-01-01 갑자일
assert.strictEqual(calc({ y: 2000, m: 1, d: 1, hour: 12, minute: 0 }).pillars.day.name, '무오');
assert.strictEqual(calc({ y: 2024, m: 1, d: 1, hour: 12, minute: 0 }).pillars.day.name, '갑자');
assert.strictEqual(calc({ y: 2024, m: 2, d: 10, hour: 12, minute: 0 }).pillars.day.name, '갑진');

// 2) 2000-01-01 → 기묘년 병자월
let r = calc({ y: 2000, m: 1, d: 1, hour: 12, minute: 0 });
assert.strictEqual(r.pillars.year.name, '기묘');
assert.strictEqual(r.pillars.month.name, '병자');

// 3) 입춘 경계 (2024-02-04 17:27 KST 전후)
assert.strictEqual(calc({ y: 2024, m: 2, d: 4, hour: 15, minute: 0 }).pillars.year.name, '계묘');
assert.strictEqual(calc({ y: 2024, m: 2, d: 4, hour: 19, minute: 0 }).pillars.year.name, '갑진');
assert.strictEqual(calc({ y: 2024, m: 2, d: 4, hour: 19, minute: 0 }).pillars.month.name, '병인');

// 4) 절기 시각 (한국천문연구원 공표값과 20분 이내)
const ipchun2024 = S.findSolarTerm(S.jdFromUtcMs(Date.UTC(2024, 1, 4)), 315, 5);
const ipchun2023 = S.findSolarTerm(S.jdFromUtcMs(Date.UTC(2023, 1, 4)), 315, 5);
console.log('입춘 2024 계산:', kst(ipchun2024), '(공표 02-04 17:27)');
console.log('입춘 2023 계산:', kst(ipchun2023), '(공표 02-04 11:42)');
const diffMin = (jd, y, mo, d, h, mi) => Math.abs((S.utcMsFromJd(jd) + 9 * 3600000 - Date.UTC(y, mo - 1, d, h, mi)) / 60000);
assert.ok(diffMin(ipchun2024, 2024, 2, 4, 17, 27) < 20);
assert.ok(diffMin(ipchun2023, 2023, 2, 4, 11, 42) < 20);

// 5) 시주: 갑일 자시 = 갑자, 병일 오시 = 갑오 (병→무자 시작)
r = calc({ y: 2024, m: 1, d: 1, hour: 0, minute: 10 });
assert.strictEqual(r.pillars.hour.name, '갑자');
// 23시 이후는 다음 날 일주 + 자시
r = calc({ y: 2023, m: 12, d: 31, hour: 23, minute: 30 });
assert.strictEqual(r.pillars.day.name, '갑자');
assert.strictEqual(r.pillars.hour.name, '갑자');

// 6) 음력 → 양력
assert.deepStrictEqual(S.lunarToSolar(2023, 1, 1, false), { y: 2023, m: 1, d: 22 });
assert.deepStrictEqual(S.lunarToSolar(2024, 1, 1, false), { y: 2024, m: 2, d: 10 });
assert.deepStrictEqual(S.lunarToSolar(2025, 6, 1, true), { y: 2025, m: 7, d: 25 });
assert.strictEqual(S.lunarToSolar(2025, 7, 1, true), null);

// 7) 대운 방향: 갑진년(양)생 남자 = 순행, 여자 = 역행
assert.strictEqual(calc({ y: 2024, m: 6, d: 1, hour: 12, minute: 0, gender: 'M' }).luck.forward, true);
assert.strictEqual(calc({ y: 2024, m: 6, d: 1, hour: 12, minute: 0, gender: 'F' }).luck.forward, false);

// 8) 오행 총합 = 글자 수
r = calc({ y: 1975, m: 8, d: 20, hour: 7, minute: 30 });
assert.strictEqual(r.elementCounts.reduce((a, b) => a + b, 0), 8);
r = calc({ y: 1975, m: 8, d: 20, hour: null });
assert.strictEqual(r.elementCounts.reduce((a, b) => a + b, 0), 6);

// 9) 음력→양력: 한국 표준시 기준 초하루 (삭이 한국 시각 00:00~01:00에 걸리는 달은 중국력보다 하루 늦다)
{
  const S2 = require('../js/saju.js');
  // 1973-12-01(음) = 1973-12-25(삭 00:0x KST). 중국력 기준이면 12-24로 하루 어긋남
  assert.deepStrictEqual(pick(S2.lunarToSolar(1973, 12, 1, false)), { y: 1973, m: 12, d: 25 });
  assert.deepStrictEqual(pick(S2.lunarToSolar(1973, 12, 28, false)), { y: 1974, m: 1, d: 21 });
  assert.strictEqual(S2.lunarToSolar(1973, 12, 30, false), null); // 29일뿐인 달
  const r2 = calc({ y: 1973, m: 12, d: 28, calendar: 'lunar', hour: 15, minute: 30, gender: 'F' });
  assert.strictEqual(names(r2), '계축 을축 임술 무신');
  // 변하지 않아야 하는 기준일: 2024 설날 2024-02-10, 2023 윤2월 1일 2023-03-22
  assert.deepStrictEqual(pick(S2.lunarToSolar(2024, 1, 1, false)), { y: 2024, m: 2, d: 10 });
  assert.deepStrictEqual(pick(S2.lunarToSolar(2023, 2, 1, true)), { y: 2023, m: 3, d: 22 });
}
function pick(o) { return o && { y: o.y, m: o.m, d: o.d }; }

console.log('예시 1975-08-20 07:30 남:', names(calc({ y: 1975, m: 8, d: 20, hour: 7, minute: 30 })));
console.log('모든 테스트 통과');
