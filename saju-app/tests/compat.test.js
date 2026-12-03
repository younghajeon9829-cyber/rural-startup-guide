// 실행: node saju-app/tests/compat.test.js
const assert = require('assert');
const S = require('../js/saju.js');
const C = require('../js/compat.js');
const Sh = require('../js/share.js');

const calc = (y, m, d, h) => S.calculate({ y, m, d, calendar: 'solar', hour: h, minute: 0, gender: 'M', now: new Date('2026-12-02T00:00:00Z') });
const people = [calc(1975, 8, 20, 7), calc(1982, 3, 5, 15), calc(1990, 11, 30, null), calc(2001, 1, 9, 22), calc(1968, 6, 1, 3)];

// 1) 대칭: 어느 쪽을 먼저 넣어도 같은 결과
for (const a of people) for (const b of people) {
  const x = C.compat(a, b), y = C.compat(b, a);
  assert.strictEqual(x.total, y.total);
  assert.deepStrictEqual(x.axes, y.axes);
}
// 2) 점수 범위 45~95
for (const a of people) for (const b of people) {
  const r = C.compat(a, b);
  [r.total, ...r.axes.map((v) => v.score)].forEach((v) => assert.ok(v >= 45 && v <= 95));
}
// 3) 규칙 단위 검사
assert.strictEqual(C.branchRel(0, 1), 'hap');   // 자축합
assert.strictEqual(C.branchRel(0, 6), 'chung'); // 자오충
assert.strictEqual(C.branchRel(8, 0), 'sam');   // 신자(진) 반합
assert.strictEqual(C.stemRel(0, 5), 'hap');     // 갑기합
assert.strictEqual(C.stemRel(0, 6), 'ke');      // 갑경 극
// 4) 문구 생성 (모든 조합·관계 유형에서 비어 있지 않음)
for (const rel of Object.keys(C.REL)) for (const a of people) for (const b of people) {
  const n = C.narrate(C.compat(a, b), rel);
  assert.ok(n.good.length && n.care.length && n.tip && n.summary);
}

// 5) 링크 왕복
const a = people[0], b = people[2];
const inv = Sh.makeInvite('영하', a);
const p = Sh.parse(inv);
assert.strictEqual(p.type, 'invite');
assert.strictEqual(p.from.nick, '영하');
assert.deepStrictEqual(p.from.pillars.day, { stem: a.pillars.day.stem, branch: a.pillars.day.branch });
assert.strictEqual(Sh.parse(Sh.makeInvite('x', b)).from.pillars.hour, null);
// 링크에 생년월일이 들어가지 않음
assert.ok(!/1975|0820/.test(decodeURIComponent(inv)));

const rep = Sh.makeReply('lover', { nick: '나', pillars: b.pillars }, { nick: '영하', pillars: a.pillars });
const rp = Sh.parse(rep);
assert.strictEqual(rp.type, 'reply'); assert.strictEqual(rp.rel, 'lover');
assert.strictEqual(C.compat({ pillars: rp.from.pillars }, { pillars: rp.to.pillars }).total, C.compat(a, b).total);

// 6) 잘못되었거나 조작된 링크 거부
const bad = ['#c=2;abc~1.2.3.4', '#c=1;', '#c=1;!!!~1.2.3.4', '#c=1;YQ~60.1.2.3', '#c=1;YQ~0.0.0.0', '#c=1;YQ~1.2.3', '#r=1;zzz;a;b'];
for (const h of bad) assert.ok(Sh.parse(h) && Sh.parse(h).error, '거부되어야 함: ' + h);
assert.strictEqual(Sh.parse(''), null);
assert.strictEqual(Sh.parse('#foo'), null);
// 월주가 연주와 맞지 않는 조작: 월주 번호를 임의로 바꿈
const t = inv.replace(/~(\d+)\.(\d+)/, (m, y, mo) => `~${y}.${(+mo + 12) % 60}`);
assert.ok(Sh.parse(t).error);

// 7) 별명 정리
assert.strictEqual(Sh.cleanNick('  <b>아주긴별명입니다열두글자넘음</b> '), 'b아주긴별명입니다열두글자'.slice(0, 10));
assert.strictEqual(Sh.cleanNick(''), '친구');

console.log('궁합·공유 테스트 통과');
