/* 궁합 공유 링크 인코딩/검증
 * 링크의 # 뒤(해시)에 데이터를 담습니다. 해시는 서버로 전송되지 않습니다.
 *  - 초대 링크:  #c=1;<person>
 *  - 답장 링크:  #r=1;<관계>;<받은 사람>;<보낸 사람>       (관계: friend|work|family|lover)
 *  person = <별명 base64url>~<연주>.<월주>.<일주>.<시주>   (각 기둥은 0~59 번호, 시주 미상은 x)
 * 생년월일·성별·얼굴 정보는 담지 않습니다. 열 때 형식과 간지 규칙을 검증합니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./saju.js'));
  else root.Share = factory(root.Saju);
})(typeof self !== 'undefined' ? self : this, function (Saju) {
  'use strict';

  const MAX_NICK = 10;
  const RELS = ['friend', 'work', 'family', 'lover'];
  const mod = (a, n) => ((a % n) + n) % n;

  function b64urlEncode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(s) {
    if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('bad');
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }

  function cleanNick(n) {
    // 제어문자·꺾쇠 제거, 공백 정리, 길이 제한. 화면에는 항상 textContent로만 넣습니다.
    const s = String(n || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
    return Array.from(s).slice(0, MAX_NICK).join('') || '친구';
  }

  const idx60 = (p) => {
    for (let i = 0; i < 60; i++) if (i % 10 === p.stem && i % 12 === p.branch) return i;
    return -1;
  };
  const fromIdx = (i) => ({ stem: i % 10, branch: i % 12 });

  function encodePerson(nick, pillars) {
    const parts = ['year', 'month', 'day', 'hour'].map((k) => (pillars[k] ? String(idx60(pillars[k])) : 'x'));
    return b64urlEncode(cleanNick(nick)) + '~' + parts.join('.');
  }

  function decodePerson(s) {
    const [n, p] = String(s).split('~');
    if (n === undefined || p === undefined) throw new Error('bad');
    const nick = cleanNick(b64urlDecode(n));
    const raw = p.split('.');
    if (raw.length !== 4) throw new Error('bad');
    const pillars = {};
    ['year', 'month', 'day', 'hour'].forEach((k, i) => {
      const v = raw[i];
      if (v === 'x') {
        if (k !== 'hour') throw new Error('bad');
        pillars.hour = null;
      } else {
        if (!/^\d{1,2}$/.test(v) || +v > 59) throw new Error('bad');
        pillars[k] = fromIdx(+v);
      }
    });
    validatePillars(pillars);
    return { nick, pillars };
  }

  // 만세력 규칙과 맞지 않는 값(임의로 조작한 링크)을 걸러냅니다.
  function validatePillars(p) {
    const monthStart = [2, 4, 6, 8, 0][p.year.stem % 5];
    const mIdx = mod(p.month.branch - 2, 12);
    if (p.month.stem !== (monthStart + mIdx) % 10) throw new Error('bad');
    if (p.hour) {
      const hb = p.hour.branch;
      if (p.hour.stem !== ((p.day.stem % 5) * 2 + hb) % 10) throw new Error('bad');
    }
  }

  const personFromResult = (nick, r) => ({ nick: cleanNick(nick), pillars: r.pillars });

  function makeInvite(nick, result) {
    return '#c=1;' + encodePerson(nick, result.pillars);
  }
  function makeReply(rel, me, other) {
    if (!RELS.includes(rel)) throw new Error('bad rel');
    return '#r=1;' + rel + ';' + encodePerson(me.nick, me.pillars) + ';' + encodePerson(other.nick, other.pillars);
  }

  // 해시를 해석. 형식이 없으면 null, 잘못된 링크면 { error: true }
  function parse(hash) {
    const h = String(hash || '');
    try {
      if (h.startsWith('#c=')) {
        const [v, person] = h.slice(3).split(';');
        if (v !== '1') throw new Error('ver');
        return { type: 'invite', from: decodePerson(person) };
      }
      if (h.startsWith('#r=')) {
        const [v, rel, a, b] = h.slice(3).split(';');
        if (v !== '1' || !RELS.includes(rel)) throw new Error('ver');
        return { type: 'reply', rel, from: decodePerson(a), to: decodePerson(b) };
      }
    } catch (e) {
      return { error: true };
    }
    return null;
  }

  return { makeInvite, makeReply, parse, personFromResult, cleanNick, RELS, MAX_NICK, encodePerson, decodePerson };
});
