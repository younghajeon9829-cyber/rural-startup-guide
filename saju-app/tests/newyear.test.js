const assert = require('assert');
const S = require('../js/saju.js');
const N = require('../js/newyear.js');

const calc = (o) => S.calculate(Object.assign({ calendar: 'solar', gender: 'M', now: new Date('2026-12-27T00:00:00+09:00') }, o));

// 1) 2027년 = 정미년, 월건은 임인월부터(정·임년의 오호둔)
assert.strictEqual(N.TARGET_YEAR, 2027);
const yp = N.yearPillar(2027);
assert.strictEqual(S.STEMS[yp.stem] + S.BRANCHES[yp.branch], '정미');
const r = calc({ y: 1990, m: 5, d: 5, hour: null });
const n = N.newYear(r, 2027);
assert.strictEqual(n.name, '정미');
assert.deepStrictEqual(n.months.map((m) => m.name), ['임인', '계묘', '갑진', '을사', '병오', '정미', '무신', '기유', '경술', '신해', '임자', '계축']);

// 2) 월 구간: 입춘(2/3~2/5)에서 시작해 빈틈·겹침 없이 12개월, 마지막은 다음 해 입춘 전날
const b = N.monthRanges(2027);
assert.strictEqual(b.length, 13);
assert.strictEqual(b[0].y, 2027); assert.strictEqual(b[0].m, 2); assert.ok(b[0].d >= 3 && b[0].d <= 5);
for (let i = 1; i < 13; i++) {
  const prev = Date.UTC(b[i - 1].y, b[i - 1].m - 1, b[i - 1].d), cur = Date.UTC(b[i].y, b[i].m - 1, b[i].d);
  const days = (cur - prev) / 86400000;
  assert.ok(days >= 29 && days <= 32, `월 길이 ${i}: ${days}`);
}
assert.strictEqual(b[12].y, 2028);

// 3) 같은 입력 → 같은 결과, 별점 범위
assert.deepStrictEqual(N.newYear(r, 2027), N.newYear(r, 2027));
n.axes.forEach((a) => assert.ok(a.stars >= 2 && a.stars <= 5));
n.months.forEach((m) => assert.ok(['go', 'care', 'mid'].includes(m.tone)));

// 4) 접속 날짜와 무관: 입춘 전(2027-01-05)·후(2027-03-01)에 계산한 사주여도 풀이 연도는 그대로
const early = S.calculate({ y: 1990, m: 5, d: 5, hour: null, gender: 'M', calendar: 'solar', now: new Date('2027-01-05T00:00:00+09:00') });
assert.strictEqual(early.thisYear.year, 2026); // 기존 '올해'는 입춘 전이라 2026
assert.strictEqual(N.newYear(early, 2027).name, '정미');

// 4-2) year 옵션: 입춘 전에 계산해도 풀이 연도를 2027로 지정하면 2027 정미
const forced = S.calculate({ y: 1990, m: 5, d: 5, hour: null, gender: 'M', calendar: 'solar', year: 2027, now: new Date('2026-12-27T00:00:00+09:00') });
assert.strictEqual(forced.thisYear.year, 2027);
assert.strictEqual(forced.thisYear.pillar.name, '정미');

// 5) 띠별: 정미(양)년과의 관계
const rel = (animal) => N.zodiac(S.ANIMALS.indexOf(animal), 2027).rel;
assert.strictEqual(rel('양'), 'same');
assert.strictEqual(rel('말'), 'hap');
assert.strictEqual(rel('소'), 'chung');
assert.strictEqual(rel('토끼'), 'sam');
assert.strictEqual(rel('돼지'), 'sam');
assert.strictEqual(rel('용'), 'none');
const sheep = N.zodiac(7, 2027);
['1967', '1979', '1991', '2003', '2015'].forEach((y) => assert.ok(sheep.years.includes(Number(y)), y));
for (let i = 0; i < 12; i++) { const z = N.zodiac(i, 2027); assert.ok(z.text && z.tip && z.relName); }

// 6) 금지 표현: 질병·사고 예측 문구가 없어야 함
const all = JSON.stringify([n, ...Array.from({ length: 12 }, (_, i) => N.zodiac(i, 2027))]);
['사망', '암', '수술', '교통사고', '이혼', '파산', '재앙', '액운'].forEach((w) => assert.ok(!all.includes(w), '금지어 ' + w));

console.log('신년운세 테스트 통과');
