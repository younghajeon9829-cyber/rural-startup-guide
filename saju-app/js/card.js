/* 결과 이미지 카드 (1080×1350 PNG)
 * 기기 안에서 캔버스로 그립니다. 카드에는 별명·점수·일간 이미지 같은 요약만 들어가고
 * 사주 글자(간지), 생년월일, 얼굴 정보는 넣지 않습니다.
 */
(function (root) {
  'use strict';
  const W = 1080, H = 1350, PAD = 84;
  const SANS = '"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  const SERIF = '"Noto Serif KR","Nanum Myeongjo","Batang",serif';
  const C = { bg: '#f6f0e4', paper: '#fffaf0', ink: '#2b2620', muted: '#6d6458', line: '#e2d8c4', accent: '#a8372c', soft: '#efe6d2' };
  const SITE = '전영하 선생의 웰니스 사주관상';

  function wrap(ctx, text, maxW) {
    const lines = [];
    let line = '';
    for (const ch of String(text)) {
      if (ctx.measureText(line + ch).width > maxW && line) { lines.push(line.trimEnd()); line = ch === ' ' ? '' : ch; }
      else line += ch;
    }
    if (line) lines.push(line);
    return lines;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function frame(caption) {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.paper; roundRect(ctx, 40, 40, W - 80, H - 80, 36); ctx.fill();
    ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke();
    // 헤더
    ctx.fillStyle = C.accent; roundRect(ctx, PAD, 96, 56, 56, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `34px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('命', PAD + 28, 126);
    ctx.fillStyle = C.ink; ctx.font = `700 32px ${SANS}`; ctx.textAlign = 'left';
    ctx.fillText(SITE, PAD + 76, 124);
    ctx.fillStyle = C.muted; ctx.font = `28px ${SANS}`; ctx.textAlign = 'right';
    ctx.fillText(caption, W - PAD, 124);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    return { canvas, ctx };
  }
  function footer(ctx, note) {
    ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(PAD, H - 170); ctx.lineTo(W - PAD, H - 170); ctx.stroke();
    ctx.fillStyle = C.muted; ctx.font = `26px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText(note, W / 2, H - 120);
    ctx.fillText(SITE, W / 2, H - 80);
    ctx.textAlign = 'left';
  }
  function bars(ctx, items, x, y, w, rowH) {
    items.forEach((it, i) => {
      const cy = y + i * rowH;
      ctx.fillStyle = C.ink; ctx.font = `600 32px ${SANS}`; ctx.textAlign = 'left'; ctx.fillText(it.name, x, cy + 12);
      const bx = x + 190, bw = w - 190 - 90;
      ctx.fillStyle = C.soft; roundRect(ctx, bx, cy - 12, bw, 24, 12); ctx.fill();
      const fw = Math.max(24, bw * it.pct / 100);
      ctx.fillStyle = it.color || C.accent; roundRect(ctx, bx, cy - 12, fw, 24, 12); ctx.fill();
      ctx.fillStyle = C.muted; ctx.font = `30px ${SANS}`; ctx.textAlign = 'right'; ctx.fillText(it.label, x + w, cy + 12);
    });
    ctx.textAlign = 'left';
  }
  function person(ctx, cx, y, small, big) {
    ctx.fillStyle = C.bg; roundRect(ctx, cx - 190, y, 380, 150, 22); ctx.fill();
    ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = C.muted; ctx.font = `28px ${SANS}`; ctx.fillText(Array.from(small).slice(0, 10).join(''), cx, y + 52);
    ctx.fillStyle = C.ink; ctx.font = `700 44px ${SERIF}`; ctx.fillText(big, cx, y + 112);
    ctx.textAlign = 'left';
  }

  // d: { meImg, otherNick, otherImg, total, relName, label, axes:[{name,score}], note }
  function compatCard(d) {
    const { canvas, ctx } = frame('관계 매칭도');
    person(ctx, W / 2 - 250, 220, '나', d.meImg);
    person(ctx, W / 2 + 250, 220, d.otherNick, d.otherImg);
    ctx.fillStyle = C.accent; ctx.font = `700 48px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText('×', W / 2, 310);
    ctx.font = `700 230px ${SERIF}`;
    const sw = ctx.measureText(String(d.total)).width, sx = (W - (sw + 70)) / 2;
    ctx.textAlign = 'left'; ctx.fillStyle = C.accent; ctx.fillText(String(d.total), sx, 560);
    ctx.fillStyle = C.muted; ctx.font = `44px ${SANS}`; ctx.fillText('점', sx + sw + 14, 560);
    ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.font = `700 46px ${SANS}`;
    ctx.fillText(`${d.relName} · ${d.label}`, W / 2, 650);
    ctx.textAlign = 'left';
    bars(ctx, d.axes.map((a) => ({ name: a.name, pct: a.score, label: String(a.score) })), PAD, 740, W - PAD * 2, 76);
    ctx.fillStyle = C.ink; ctx.font = `32px ${SANS}`;
    wrap(ctx, d.note, W - PAD * 2).slice(0, 4).forEach((l, i) => ctx.fillText(l, PAD, 1085 + i * 50));
    footer(ctx, '재미로 보는 사주·궁합 · 의학적 진단이나 예측이 아닙니다');
    return canvas;
  }

  // d: { title, text, elements:[{name,count,color}] }
  function sajuCard(d) {
    const { canvas, ctx } = frame('나의 사주 요약');
    ctx.fillStyle = C.accent; ctx.font = `600 34px ${SANS}`; ctx.fillText('타고난 성향', PAD, 250);
    ctx.fillStyle = C.ink; ctx.font = `700 64px ${SERIF}`;
    const tl = wrap(ctx, d.title, W - PAD * 2).slice(0, 2);
    tl.forEach((l, i) => ctx.fillText(l, PAD, 340 + i * 80));
    let y = 340 + (tl.length - 1) * 80 + 90;
    ctx.font = `34px ${SANS}`; ctx.fillStyle = C.ink;
    const bl = wrap(ctx, d.text, W - PAD * 2).slice(0, 5);
    bl.forEach((l, i) => ctx.fillText(l, PAD, y + i * 54));
    y += (bl.length - 1) * 54 + 100;
    const total = d.elements.reduce((a, e) => a + e.count, 0) || 1;
    ctx.fillStyle = C.accent; ctx.font = `600 34px ${SANS}`; ctx.fillText('오행 균형', PAD, y);
    bars(ctx, d.elements.map((e) => ({ name: e.name, pct: Math.round((e.count / total) * 100), label: String(e.count), color: e.color })), PAD, y + 60, W - PAD * 2, 64);
    footer(ctx, '재미로 보는 사주 · 의학적 진단이나 예측이 아닙니다');
    return canvas;
  }

  // 신년운세 카드: 간지·생년월일 없이 키워드와 분야별 흐름만 담는다
  function yearCard(d) {
    const { canvas, ctx } = frame(d.year + '년 나의 신년운세');
    ctx.fillStyle = C.accent; ctx.font = `600 34px ${SANS}`; ctx.fillText(d.year + '년 · ' + d.name + '년', PAD, 250);
    ctx.fillStyle = C.ink; ctx.font = `700 72px ${SERIF}`;
    const tl = wrap(ctx, '올해의 키워드 · ' + d.keyword, W - PAD * 2).slice(0, 2);
    tl.forEach((l, i) => ctx.fillText(l, PAD, 350 + i * 90));
    let y = 350 + (tl.length - 1) * 90 + 100;
    ctx.font = `34px ${SANS}`; ctx.fillStyle = C.ink;
    const bl = wrap(ctx, d.text, W - PAD * 2).slice(0, 5);
    bl.forEach((l, i) => ctx.fillText(l, PAD, y + i * 54));
    y += (bl.length - 1) * 54 + 100;
    ctx.fillStyle = C.accent; ctx.font = `600 34px ${SANS}`; ctx.fillText('분야별 흐름', PAD, y);
    bars(ctx, d.axes.map((a) => ({ name: a.name, pct: a.stars * 20, label: a.stars + '/5', color: C.accent })), PAD, y + 70, W - PAD * 2, 74);
    footer(ctx, '재미로 보는 사주 · 의학적 진단이나 예측이 아닙니다');
    return canvas;
  }

  async function save(canvas, filename) {
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    const file = new File([blob], filename, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: SITE }); return 'shared'; }
      catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return 'downloaded';
  }

  root.Card = { compatCard, sajuCard, yearCard, save };
})(typeof self !== 'undefined' ? self : this);
