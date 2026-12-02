// 실행: node saju-app/tests/daily.test.js
const assert = require('assert');
const S = require('../js/saju.js');
const D = require('../js/daily.js');

// 일진 기준점
assert.strictEqual(S.dayPillarOf(2024, 1, 1).name, '갑자');
assert.strictEqual(S.dayPillarOf(2000, 1, 1).name, '무오');
assert.strictEqual(S.dayPillarOf(2024, 2, 10).name, '갑진');
// calculate의 일주와 일치
const r = S.calculate({ y: 1975, m: 8, d: 20, calendar: 'solar', hour: 7, minute: 30, gender: 'M', now: new Date('2026-12-02T00:00:00Z') });
assert.strictEqual(S.dayPillarOf(1975, 8, 20).name, r.pillars.day.name);

// 결정성·범위·문구
for (let i = 0; i < 400; i++) {
  const dt = new Date(Date.UTC(2026, 0, 1 + i));
  const d = { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  const a = D.daily(r, d), b = D.daily(r, d);
  assert.deepStrictEqual(a, b);
  a.axes.forEach((x) => assert.ok(x.stars >= 1 && x.stars <= 5));
  assert.ok(a.text && a.action && a.life);
}
// 날짜마다 달라짐(7일 이상 다양한 십성)
const gods = new Set();
for (let i = 0; i < 60; i++) gods.add(D.daily(r, { y: 2026, m: 3, d: 1 + (i % 28) }).god);
assert.ok(gods.size >= 6);
console.log('오늘의 운세 테스트 통과');
