const assert = require('assert');
const S = require('../js/saju.js');
const C = require('../js/career.js');

// 문항 구성: 12문항, 유형마다 2개
assert.strictEqual(C.QUESTIONS.length, 12);
C.ORDER.forEach((t) => assert.strictEqual(C.QUESTIONS.filter((q) => q.t === t).length, 2, t));

// 점수 계산: 표현형(A)·돌봄형(S)에 몰아 주면 그 둘이 상위
const ans = C.QUESTIONS.map((q) => (q.t === 'A' ? 3 : q.t === 'S' ? 2 : q.t === 'E' ? 1 : 0));
const r = C.score(ans);
assert.deepStrictEqual(r.top, ['A', 'S', 'E']); // E는 1+1=2점
assert.strictEqual(r.scores.A, 6); assert.strictEqual(r.scores.S, 4); assert.strictEqual(r.scores.R, 0);

// 동점은 정해진 순서(R I A S E C)로 — 같은 입력은 항상 같은 결과
const flat = C.score(C.QUESTIONS.map(() => 2));
assert.deepStrictEqual(flat.ranked, C.ORDER); assert.ok(flat.flat);
assert.deepStrictEqual(C.score(ans), C.score(ans));

// 전부 0점이면 상위 유형이 없음(0점 유형을 끌리는 유형으로 보여 주지 않음)
assert.deepStrictEqual(C.score(C.QUESTIONS.map(() => 0)).top, []);

// 잘못된 입력은 거부
assert.throws(() => C.score([1, 2]));
assert.throws(() => C.score(C.QUESTIONS.map(() => 4)));
assert.throws(() => C.score(C.QUESTIONS.map(() => -1)));

// 사주 힌트: 십성 묶음 최대값 기준
const saju = S.calculate({ y: 1990, m: 5, d: 5, hour: null, gender: 'M', calendar: 'solar' });
const st = C.sajuStyle(saju);
assert.ok(st.length >= 1 && st.length <= 2);
st.forEach((x) => assert.ok(x.text && x.types.length === 2));
assert.deepStrictEqual(C.sajuStyle(null), []);

// 겹침: 흥미 상위 유형 중 사주 성향 유형과 같은 것만
const a = C.analyze(ans, saju);
a.overlap.forEach((t) => assert.ok(a.top.includes(t)));

// 문구 안전성: 판정·예측 표현이 없어야 함
const all = JSON.stringify([C.TYPES, C.QUESTIONS]);
['합격', '불합격', '반드시', '적합 판정', '실패'].forEach((w) => assert.ok(!all.includes(w), w));

console.log('진로·적성 테스트 통과');
