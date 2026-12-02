/* 매일 알림: 반복 캘린더 일정(.ics)과 구글 캘린더 링크 생성
 * 서버 없이 기기의 캘린더가 정해진 시간에 알림을 울리고, 일정에 사이트 링크가 들어 있습니다.
 * 일정에는 생년월일 등 개인 정보를 넣지 않습니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Reminder = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TITLE = '🌅 오늘의 운세가 도착했어요';
  const BODY = '오늘 하루의 흐름과 생활 팁을 확인해 보세요.';

  const pad = (n) => String(n).padStart(2, '0');
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

  // RFC 5545: 한 줄은 75바이트 이내. UTF-8 글자 경계에서만 접는다.
  function fold(line) {
    const enc = new TextEncoder();
    const out = [];
    let cur = '', bytes = 0, limit = 75;
    for (const ch of line) {
      const b = enc.encode(ch).length;
      if (bytes + b > limit) { out.push(cur); cur = ' '; bytes = 1; limit = 75; }
      cur += ch; bytes += b;
    }
    out.push(cur);
    return out.join('\r\n');
  }

  function parseTime(t) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(t));
    if (!m || +m[1] > 23 || +m[2] > 59) throw new Error('시간 형식이 올바르지 않습니다.');
    return { h: +m[1], mi: +m[2] };
  }
  const addMin = ({ y, mo, d, h, mi }, plus) => {
    const t = new Date(Date.UTC(y, mo - 1, d, h, mi + plus));
    return { y: t.getUTCFullYear(), mo: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() };
  };
  const stamp = (o) => `${o.y}${pad(o.mo)}${pad(o.d)}T${pad(o.h)}${pad(o.mi)}00`;

  /** @param {{time:'HH:MM', url:string, start:{y,m,d}}} o  start: 첫 알림 날짜(한국 기준) */
  function buildIcs(o) {
    const { h, mi } = parseTime(o.time);
    const s = { y: o.start.y, mo: o.start.m, d: o.start.d, h, mi };
    const e = addMin(s, 15);
    const host = (() => { try { return new URL(o.url).host; } catch (x) { return 'local'; } })();
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Wellness Saju Gwansang//Daily Reminder//KO',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:daily-fortune@${host}`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART:${stamp(s)}`,
      `DTEND:${stamp(e)}`,
      'RRULE:FREQ=DAILY',
      `SUMMARY:${esc(TITLE)}`,
      `DESCRIPTION:${esc(BODY + '\n' + o.url)}`,
      `URL:${o.url}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(TITLE)}`,
      'TRIGGER:PT0S',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  function googleUrl(o) {
    const { h, mi } = parseTime(o.time);
    const s = { y: o.start.y, mo: o.start.m, d: o.start.d, h, mi };
    const e = addMin(s, 15);
    const q = new URLSearchParams({
      action: 'TEMPLATE', text: TITLE, details: `${BODY}\n${o.url}`,
      dates: `${stamp(s)}/${stamp(e)}`, ctz: 'Asia/Seoul', recur: 'RRULE:FREQ=DAILY',
    });
    return 'https://calendar.google.com/calendar/render?' + q.toString();
  }

  // 오늘 해당 시각이 아직 안 지났으면 오늘부터, 지났으면 내일부터 시작
  function startDate(now, time) {
    const { h, mi } = parseTime(time);
    const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).split('-').map(Number);
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now);
    const nh = +parts.find((p) => p.type === 'hour').value % 24, nm = +parts.find((p) => p.type === 'minute').value;
    const passed = nh * 60 + nm >= h * 60 + mi;
    const t = new Date(Date.UTC(y, m - 1, d + (passed ? 1 : 0)));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }

  return { buildIcs, googleUrl, startDate, TITLE, BODY };
});
