// 실행: node saju-app/tests/reminder.test.js
const assert = require('assert');
const R = require('../js/reminder.js');

const url = 'https://example.github.io/rural-startup-guide/saju-app/index.html#daily';
const ics = R.buildIcs({ time: '07:30', url, start: { y: 2026, m: 12, d: 3 } });

assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
assert.ok(/DTSTART:20261203T073000\r\n/.test(ics));
assert.ok(/DTEND:20261203T074500\r\n/.test(ics));
assert.ok(ics.includes('RRULE:FREQ=DAILY'));
assert.ok(ics.includes('BEGIN:VALARM') && ics.includes('TRIGGER:PT0S'));
assert.ok(!ics.includes('\n') || ics.split('\n').every((l, i, a) => i === a.length - 1 || l.endsWith('\r')));
// 75바이트 이내, 접힌 줄은 공백으로 시작
const enc = new TextEncoder();
ics.split('\r\n').forEach((l) => assert.ok(enc.encode(l).length <= 75, '너무 긴 줄: ' + l));
// 접힌 줄을 풀면 링크가 온전함
const unfolded = ics.replace(/\r\n /g, '');
assert.ok(unfolded.includes('URL:' + url));
assert.ok(unfolded.includes('SUMMARY:🌅 오늘의 운세가 도착했어요'));
// 개인정보가 들어가지 않음
assert.ok(!/생년|사주 글자|1975/.test(unfolded));
// 자정 넘김
assert.ok(/DTEND:20261204T000500\r\n/.test(R.buildIcs({ time: '23:50', url, start: { y: 2026, m: 12, d: 3 } })));
// 잘못된 시간
assert.throws(() => R.buildIcs({ time: '25:00', url, start: { y: 2026, m: 12, d: 3 } }));
// 시작일 계산 (KST 기준): 2026-12-02 09:00 KST
const now = new Date('2026-12-02T00:00:00Z');
assert.deepStrictEqual(R.startDate(now, '07:30'), { y: 2026, m: 12, d: 3 }); // 이미 지남 → 내일
assert.deepStrictEqual(R.startDate(now, '10:00'), { y: 2026, m: 12, d: 2 }); // 아직 안 지남 → 오늘
assert.deepStrictEqual(R.startDate(new Date('2026-12-31T14:30:00Z'), '07:30'), { y: 2027, m: 1, d: 1 }); // 23:30 KST → 월·연 넘김
// 구글 캘린더 링크
const g = new URL(R.googleUrl({ time: '07:30', url, start: { y: 2026, m: 12, d: 3 } }));
assert.strictEqual(g.host, 'calendar.google.com');
assert.strictEqual(g.searchParams.get('recur'), 'RRULE:FREQ=DAILY');
assert.strictEqual(g.searchParams.get('dates'), '20261203T073000/20261203T074500');
assert.ok(g.searchParams.get('details').includes(url));
// DTSTAMP 형식(UTC)
assert.ok(/DTSTAMP:\d{8}T\d{6}Z\r\n/.test(ics));
// 필수 구성요소 균형
['VCALENDAR', 'VEVENT', 'VALARM'].forEach((k) => assert.strictEqual(ics.split('BEGIN:' + k).length, ics.split('END:' + k).length));
console.log('알림 테스트 통과');
