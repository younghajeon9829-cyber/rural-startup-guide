(function () {
  'use strict';
  const BOOT_HASH = location.hash; // 부팅 중 해시가 지워지기 전에 보관
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const S = window.Saju, I = window.Interpret, F = window.Face, C = window.Compat, Sh = window.Share, Cd = window.Card, Dy = window.Daily, Rm = window.Reminder, Ny = window.NewYear, Cr = window.Career;

  const state = { saju: null, face: null, well: null, after: 'wizard', invite: null, rel: null, input: null, reportShown: false };
  const sections = { start: $('#s-start'), zodiac: $('#s-zodiac'), newyear: $('#step-newyear'), share: $('#s-share'), saju: $('#step-saju'), face: $('#step-face'), well: $('#step-well'), career: $('#step-career'), result: $('#result'), invite: $('#step-invite'), compat: $('#step-compat'), daily: $('#step-daily') };

  function go(step) {
    Object.keys(sections).forEach((k) => (sections[k].hidden = k !== step));
    if (step !== 'face') {
      clearCountdown();
      F.stopCamera($('#video'));
      $('#camera').hidden = true;
      $('#cam-shot').hidden = true;
      $('#cam-start').hidden = false;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ===== 1. 사주 ===== */
  $$('input[name=calendar]').forEach((r) =>
    r.addEventListener('change', () => ($('#leap-wrap').hidden = $('input[name=calendar]:checked').value !== 'lunar'))
  );
  $('#no-time').addEventListener('change', (e) => {
    $('#bh').disabled = $('#bmin').disabled = e.target.checked;
    $('#correct30').disabled = e.target.checked;
  });

  $('#saju-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const err = $('#saju-err');
    err.hidden = true;
    const num = (id) => ($(id).value === '' ? NaN : Number($(id).value));
    const y = num('#by'), m = num('#bm'), d = num('#bd');
    const noTime = $('#no-time').checked;
    const h = noTime ? null : num('#bh');
    const mi = noTime ? null : $('#bmin').value === '' ? 0 : num('#bmin');
    const fail = (msg) => { err.textContent = msg; err.hidden = false; };

    if (![y, m, d].every(Number.isInteger)) return fail('생년월일을 모두 입력해 주세요.');
    if (y < 1900 || y > 2100) return fail('연도는 1900~2100 사이로 입력해 주세요.');
    if (m < 1 || m > 12 || d < 1 || d > 31) return fail('월·일 범위를 확인해 주세요.');
    const calendar = $('input[name=calendar]:checked').value;
    if (calendar === 'solar') {
      const t = new Date(Date.UTC(y, m - 1, d));
      if (t.getUTCMonth() !== m - 1) return fail('존재하지 않는 양력 날짜입니다.');
    }
    if (!noTime) {
      if (!Number.isInteger(h) || h < 0 || h > 23) return fail('태어난 시(0~23)를 입력하거나 “시각을 몰라요”를 체크해 주세요.');
      if (!Number.isInteger(mi) || mi < 0 || mi > 59) return fail('분은 0~59 사이로 입력해 주세요.');
    }
    const inp = {
      y, m, d, calendar, leap: $('#leap').checked,
      hour: h, minute: mi, gender: $('input[name=gender]:checked').value,
      correct30: $('#correct30').checked && !noTime,
    };
    try {
      state.saju = S.calculate(Object.assign({ year: Ny.TARGET_YEAR }, inp));
      state.input = inp;
    } catch (ex) {
      return fail(ex.message);
    }
    if ($('#save-profile').checked) {
      if (!saveProfile(inp)) alert('이 브라우저에서는 저장할 수 없어요. (사생활 보호 모드일 수 있습니다)');
    }
    if (state.after === 'compat' && state.invite) showCompat();
    else if (state.after === 'daily') showDaily();
    else showNewYear();
  });

  /* ===== 2. 관상 ===== */
  const video = $('#video'), work = $('#work');
  const status = (msg, cls) => { const el = $('#face-status'); el.textContent = msg; el.className = 'status ' + (cls || ''); };
  let countdownTimer = null;

  function clearCountdown() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    const cd = $('#cam-countdown');
    if (cd) { cd.hidden = true; cd.innerHTML = ''; }
  }

  function takeShot() {
    clearCountdown();
    F.drawToCanvas(video, work);
    F.stopCamera(video);
    $('#camera').hidden = true;
    $('#cam-shot').hidden = true;
    $('#cam-start').hidden = false;
    runAnalysis();
  }

  function startCountdown() {
    clearCountdown();
    let left = 5;
    const cd = $('#cam-countdown');
    const render = () => {
      cd.hidden = false;
      cd.innerHTML = `<span class="cnt-num">${left}</span><span class="cnt-msg">화면 중앙을 바라봐 주세요</span>`;
      status(`화면 중앙을 바라봐 주세요. ${left}초 후 자동으로 촬영합니다.`);
    };
    render();
    countdownTimer = setInterval(() => {
      left -= 1;
      if (left > 0) {
        render();
      } else {
        clearCountdown();
        status('찰칵! 촬영되었습니다.');
        takeShot();
      }
    }, 1000);
  }

  $('#face-consent').addEventListener('change', (e) => {
    const on = e.target.checked;
    $('#cam-start').setAttribute('aria-disabled', String(!on));
    $('#file-btn').setAttribute('aria-disabled', String(!on));
    $('#consent-hint').hidden = on;
    $('#face-consent-box').classList.remove('need');
    if (on) status('');
  });
  // 동의 전에 버튼을 눌렀을 때: 아무 반응이 없지 않게 이유를 알려 주고 동의 칸으로 안내
  function needConsent() {
    if ($('#face-consent').checked) return false;
    status('먼저 위의 “(필수) 동의” 칸을 체크해 주세요. 체크하면 버튼이 켜집니다.', 'bad');
    const box = $('#face-consent-box');
    box.classList.add('need');
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  }
  $('#file-btn').addEventListener('click', (e) => { if (needConsent()) e.preventDefault(); });

  $('#cam-start').addEventListener('click', async () => {
    if (needConsent()) return;
    try {
      clearCountdown();
      status('카메라를 여는 중…');
      await F.startCamera(video);
      $('#camera').hidden = false;
      $('#face-tips').hidden = false;
      $('#cam-shot').hidden = false;
      $('#cam-start').hidden = true;
      startCountdown();
    } catch (ex) {
      clearCountdown();
      const denied = ex && (ex.name === 'NotAllowedError' || ex.name === 'SecurityError');
      status(denied ? '카메라 권한이 거부되었어요. 브라우저 설정에서 허용하거나 “사진 선택”을 이용해 주세요.' : ex.message || '카메라를 열 수 없어요.', 'bad');
    }
  });

  $('#cam-shot').addEventListener('click', takeShot);

  $('#file').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      F.drawToCanvas(bmp, work);
      if (bmp.close) bmp.close();
    } catch (ex) {
      status('사진을 읽지 못했어요. 다른 사진을 선택해 주세요.', 'bad');
      return;
    } finally {
      e.target.value = ''; // 선택한 파일 참조를 비움
    }
    runAnalysis();
  });

  async function runAnalysis() {
    status('얼굴 특징을 분석하는 중… (처음에는 모델을 내려받느라 10초 정도 걸릴 수 있어요)');
    try {
      const res = await F.analyze(work);
      if (res.warnings.length) {
        status(res.warnings.join(' '), 'bad');
        discardPhoto();
        return;
      }
      state.face = { buckets: res.buckets, source: 'photo' };
      status('분석이 끝났어요.', 'good');
      showFaceDone(true);
    } catch (ex) {
      console.warn(ex);
      const isNoFace = /찾지 못/.test(ex.message || '');
      status(isNoFace ? ex.message : '얼굴 인식 모델을 불러오지 못했어요. 아래 “사진 없이 직접 고르기”로 이어갈 수 있어요.', 'bad');
      if (!isNoFace) $('#manual').open = true;
    } finally {
      discardPhoto();
    }
  }

  function discardPhoto() {
    // 분석이 끝난 사진은 기본적으로 즉시 지운다. 캔버스 외에는 사진을 보관하는 곳이 없다.
    if ($('#face-delete').checked) F.clearCanvas(work);
  }

  function showFaceDone(fromPhoto) {
    const box = $('#face-done');
    box.hidden = false;
    box.textContent = fromPhoto
      ? '얼굴 특징 분석을 마쳤어요.' + ($('#face-delete').checked ? ' 촬영한 사진은 삭제되었습니다.' : '')
      : '직접 고른 항목으로 풀이합니다.';
    $('#face-next').hidden = false;
    $('#face-skip').hidden = true;
  }

  // 직접 선택 UI
  (function buildManual() {
    const grid = $('#manual-grid');
    const keys = Object.keys(I.FACE);
    grid.innerHTML = keys.map((k) => {
      const opts = Object.entries(I.FACE[k]).filter(([kk]) => kk !== 'label').map(([kk, v]) => `<option value="${kk}">${v[0]}</option>`).join('');
      return `<label>${I.FACE[k].label}<select data-k="${k}">${opts}</select></label>`;
    }).join('');
  })();
  $('#manual-apply').addEventListener('click', () => {
    const buckets = {};
    $$('#manual-grid select').forEach((s) => (buckets[s.dataset.k] = s.value));
    state.face = { buckets, source: 'manual' };
    status('');
    showFaceDone(false);
  });

  $('#face-skip').addEventListener('click', () => { state.face = null; go('well'); });
  $('#face-next').addEventListener('click', () => go('well'));

  /* ===== 3. 웰빙 ===== */
  $('#well-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.well = {
      sleep: Number($('#q-sleep').value), fatigue: Number($('#q-fatigue').value), tension: Number($('#q-tension').value),
      water: Number($('#q-water').value), caffeine: Number($('#q-caff').value), move: Number($('#q-move').value),
    };
    showCareer();
  });
  $('#well-skip').addEventListener('click', () => { state.well = null; showCareer(); });

  /* ===== 상담 신청 안내 (결제는 상담이 확정된 분께 개별 안내) ===== */
  const CONSULT_PHONE = '070-8989-7512';
  const CONSULT_URL = ''; // 온라인 신청서(구글폼 등) 주소를 넣으면 "온라인으로 신청" 버튼이 나타납니다
  function consultCard(src) {
    const online = CONSULT_URL ? `<a class="btn primary" href="${CONSULT_URL}${CONSULT_URL.includes('?') ? '&' : '?'}src=${src}" target="_blank" rel="noopener">✍ 온라인으로 신청</a>` : '';
    return `<div class="card consult">
      <h3>1:1 상담이 필요하신가요?</h3>
      <p>창업·진로·인생 2막이 고민이라면 직접 이야기 나눠 보세요. 사주는 참고로만 두고, 공직과 창업 현장에서 쌓은 경험으로 현실적인 방향을 함께 찾아 드립니다.</p>
      <p class="muted">상담 방식과 비용은 신청해 주시면 개별로 안내드려요. 전화는 09:00~20:00에 받습니다. 창업·진로·인생 설계 상담이며 의료·법률 상담이 아닙니다.</p>
      <div class="btns">${online}<a class="btn${online ? '' : ' primary'}" href="tel:${CONSULT_PHONE.replace(/-/g, '')}">📞 전화로 문의 ${CONSULT_PHONE}</a></div>
    </div>`;
  }
  $('#consult-deep').innerHTML = consultCard('report');

  /* ===== 3-2. 진로·적성 (선택) ===== */
  $('#career-qs').innerHTML = Cr.QUESTIONS.map((q, i) => `
    <fieldset class="cq"><legend>${i + 1}. ${q.q}</legend>
      <div class="seg">${Cr.CHOICES.map((c, k) => `<label><input type="radio" name="cq${i}" value="${k}"><span>${c}</span></label>`).join('')}</div>
    </fieldset>`).join('');
  function showCareer() {
    $('#career-form').hidden = false;
    $('#career-out').hidden = true;
    $('#career-err').hidden = true;
    go('career');
  }
  $('#career-skip').addEventListener('click', () => { state.career = null; render(); });
  $('#career-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const answers = Cr.QUESTIONS.map((q, i) => {
      const c = document.querySelector(`input[name="cq${i}"]:checked`);
      return c ? Number(c.value) : null;
    });
    const miss = answers.indexOf(null);
    if (miss >= 0) {
      const er = $('#career-err');
      er.textContent = `${miss + 1}번 문항에 답해 주세요. (${answers.filter((a) => a === null).length}개 남았어요)`;
      er.hidden = false;
      document.querySelectorAll('.cq')[miss].scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const a = Cr.analyze(answers, state.saju);
    state.career = a;
    const T = Cr.TYPES;
    const bar = (c) => `<div class="crow"><span class="cn">${T[c].name}</span><span class="cbar" role="img" aria-label="6점 중 ${a.scores[c]}점"><i style="width:${Math.round((a.scores[c] / a.max) * 100)}%"></i></span><span class="muted">${a.scores[c]}/6</span></div>`;
    const first = a.top[0];
    if (!first) {
      $('#career-out').innerHTML = '<div class="today-box">끌리는 일이 아직 뚜렷하지 않아요</div><p>12가지 모두 “별로”라고 답하셨어요. 그럴 수 있어요. 흥미는 해 보면서 생기는 경우가 많으니, 관심이 조금이라도 가는 활동을 하루짜리 체험으로 가볍게 해 보세요. 그런 다음 다시 답해 보시면 달라질 수 있어요.</p><div class="btns end"><button class="btn ghost" id="career-redo" type="button">다시 답하기</button><button class="btn primary" id="career-next" type="button">다음 · 리포트 보기</button></div>';
      $('#career-form').hidden = true; $('#career-out').hidden = false;
      $('#career-redo').addEventListener('click', showCareer); $('#career-next').addEventListener('click', () => render());
      return;
    }
    const mix = a.overlap.length
      ? `<p>흥미와 타고난 성향이 함께 가리키는 곳은 <b>${a.overlap.map((t) => T[t].name).join(' · ')}</b>입니다. 이쪽은 좋아하는 일이면서 일하는 방식도 잘 맞는 편이라, 먼저 작게 해 볼 만합니다.</p>`
      : '<p>흥미와 타고난 성향이 서로 다른 곳을 가리킵니다. 흥미는 <b>무슨 일을 하고 싶은지</b>, 성향은 <b>어떤 방식으로 일하면 편한지</b>로 나눠 읽어 보세요.</p>';
    const flat = a.flat ? '<p class="muted">답이 거의 고르게 나와 뚜렷한 쏠림이 없어요. 마음에 끌리는 일이 아직 많거나 정해지지 않았다는 뜻이니, 아래 분야를 하나씩 가볍게 경험해 보시는 것을 권합니다.</p>' : '';
    $('#career-out').innerHTML = `
      <div class="today-box">나의 흥미 유형 · <b>${a.top.map((t) => T[t].name).join(' · ')}</b></div>
      ${flat}
      ${a.ranked.map(bar).join('')}
      <h3>가장 끌리는 방향 · ${T[first].name}</h3>
      <p>${T[first].tag}에 마음이 끌립니다.</p>
      <p><b>살펴볼 분야</b> · ${T[first].fields}</p>
      <p><b>농촌·로컬에서는</b> ${T[first].local}</p>
      ${a.top[1] ? `<h3>다음으로 끌리는 방향 · ${T[a.top[1]].name}</h3><p><b>살펴볼 분야</b> · ${T[a.top[1]].fields}</p>` : ''}
      <h3>사주로 본 일하는 방식</h3>
      ${a.styles.length ? a.styles.map((s) => `<p>${s.text}</p>`).join('') : '<p>사주에서 뚜렷하게 앞서는 성향은 보이지 않습니다.</p>'}
      ${mix}
      <h3>다음에 해 볼 일</h3>
      <p>① 가장 끌리는 분야에서 하루짜리 체험이나 강의를 하나 골라 보세요. ② 해 보고 나서 “또 하고 싶은가”를 적어 보세요. 흥미는 해 봐야 정확해집니다.</p>
      <p class="disc">흥미 12문항과 사주 성향을 합친 참고용 자기 탐색이에요. 직업이 맞는지 판정하거나 합격·진학·채용 결과를 예측하지 않아요. 답은 이 기기 안에서만 계산하고 저장하거나 전송하지 않아요.</p>
      ${consultCard('career')}
      <div class="btns end">
        <button class="btn ghost" id="career-redo" type="button">다시 답하기</button>
        <button class="btn primary" id="career-next" type="button">다음 · 리포트 보기</button>
      </div>`;
    $('#career-form').hidden = true;
    $('#career-out').hidden = false;
    $('#career-out').scrollIntoView({ block: 'start' });
    $('#career-redo').addEventListener('click', showCareer);
    $('#career-next').addEventListener('click', () => render());
  });

  /* ===== 4. 리포트 ===== */
  const pct = (n, t) => Math.round((n / t) * 100);
  const GOD_LABEL = { year: '연주', month: '월주', day: '일주', hour: '시주' };

  function pillarsHtml(r) {
    return `<div class="pillars" role="group" aria-label="사주 네 기둥">` + ['hour', 'day', 'month', 'year'].map((k) => {
      const p = r.pillars[k];
      if (!p) return `<div class="pillar empty">시주<br>미상</div>`;
      const se = S.stemElement(p.stem), be = S.BRANCH_ELEMENT[p.branch];
      const god = k === 'day' ? '일간(나)' : r.godList[k + 'Stem'];
      return `<div class="pillar ${k === 'day' ? 'me' : ''}">
        <div class="cap">${GOD_LABEL[k]}</div><div class="god">${god}</div>
        <div class="ch e${se}">${S.STEMS_H[p.stem]}</div><div class="ch e${be}">${S.BRANCHES_H[p.branch]}</div>
        <div class="rd">${p.name}</div></div>`;
    }).join('') + `</div>`;
  }

  function renderSaju(r, sj) {
    const total = r.elementCounts.reduce((a, b) => a + b, 0);
    const bars = r.elementCounts.map((c, i) => `<div class="bar"><span class="e${i}">${S.ELEMENTS[i]}(${S.ELEMENTS_H[i]})</span><div class="track"><div class="fill" style="width:${pct(c, total)}%;background:${I.ELEMENT_INFO[i].color}"></div></div><span class="n">${c}</span></div>`).join('');
    const inp = r.input;
    const dateTxt = `${inp.y}년 ${inp.m}월 ${inp.d}일` + (inp.hasTime ? ` ${String(inp.hour).padStart(2, '0')}:${String(inp.minute).padStart(2, '0')}` : ' (시각 미상)');
    const conv = inp.converted ? `<p class="muted">입력한 음력을 양력 <b>${dateTxt}</b>로 변환해 계산했습니다.</p>${inp.converted.uncertain ? '<p class="alert">이 달의 초하루가 자정 무렵(삭 시각 ±3분)이라 양력 날짜가 하루 다를 수 있어요. 만세력 앱으로 한 번 더 확인해 보세요.</p>' : ''}` : '';
    const luckList = r.luck.list.slice(0, 8).map((l) => {
      const now = r.luck.current === l;
      return `<div class="${now ? 'now' : ''}"><b class="e${S.stemElement(l.pillar.stem)}">${l.pillar.name}</b>${Math.floor(l.age)}세~${now ? '<br>현재' : ''}</div>`;
    }).join('');
    $('#tab-saju').className = 'card res';
    $('#tab-saju').innerHTML = `
      <h3>${r.animal}띠 · ${r.pillars.year.name}년생 ${inp.gender === 'M' ? '남' : '여'}</h3>
      <p class="muted">${dateTxt}</p>${conv}
      ${r.termWarning ? '<p class="alert">태어난 날이 절기가 바뀌는 날입니다. 시각을 모르면 월주가 달라질 수 있어요. 시각을 확인해 다시 계산해 보세요.</p>' : ''}
      ${pillarsHtml(r)}
      <h3>${sj.dayMaster.title}</h3><p>${sj.dayMaster.text}</p>
      <h3>오행 균형</h3>${bars}${sj.balance.map((t) => `<p>${t}</p>`).join('')}
      <h3>삶의 구도</h3>${sj.structure.map((s) => `<p><b>${s.name}(${s.label})</b> — ${s.text}</p>`).join('')}
      <h3>올해 ${sj.year.year}년 · ${sj.year.name} (${sj.year.god})</h3><p>${sj.year.text}</p>
      <h3>대운 흐름</h3>
      <p class="muted">${r.luck.forward ? '순행' : '역행'} · 첫 대운은 만 ${r.luck.startAge.toFixed(1)}세 무렵부터 10년 단위로 바뀝니다.${sj.luck ? ` 지금은 <b>${sj.luck.name}</b> 대운(${sj.luck.from}세~)으로, ${sj.luck.text}` : ''}</p>
      <div class="luck">${luckList}</div>
      <p class="disc">절기 시각은 천문 계산식으로 구해 공표 값과 10분 안팎의 차이가 있을 수 있고, 과거 한국 표준시 변경(1954~61년 등)과 일광절약시간은 반영하지 않았습니다. 절기 직전·직후 출생이라면 만세력 앱으로 한 번 더 확인하세요.</p>`;
  }

  function renderFace(f) {
    const el = $('#tab-face');
    el.className = 'card res';
    if (!f) {
      el.innerHTML = '<h3>관상</h3><p class="muted">관상 단계를 건너뛰었어요. 처음부터 다시 하면 얼굴 인상 풀이를 추가할 수 있어요.</p>';
      return null;
    }
    const fr = I.faceReport(f);
    el.innerHTML = `
      <h3>관상으로 읽는 인상</h3>
      <p class="muted">${f.source === 'photo' ? '촬영한 얼굴의 비율을 바탕으로' : '직접 고른 항목을 바탕으로'} 전통 관상의 관점에서 풀어 본 문화 콘텐츠입니다.</p>
      <div class="chips">${fr.keywords.map((k) => `<span class="chip">${k}</span>`).join('')}</div>
      ${fr.items.map((it) => `<div class="face-item"><div class="part">${it.part}</div><b>${it.name}</b><p>${it.text}</p></div>`).join('')}
      <p class="disc">관상은 외모의 우열이나 운명을 판단하지 않습니다. 같은 얼굴도 시대와 문화에 따라 다르게 읽히며, 이 풀이는 자기 이해를 위한 참고용입니다.</p>`;
    return fr;
  }

  function renderCombo(r, sj, fr) {
    const el = $('#tab-combo');
    el.className = 'card res';
    const paras = I.combinedReport(r, sj, fr);
    el.innerHTML = `<h3>사주 + 관상 통합 리포트</h3>${paras.map((p) => `<p>${p}</p>`).join('')}
      <h3>올해의 한 줄 조언</h3><p>${sj.year.text}</p>
      <p class="disc">타고난 흐름(사주)과 현재의 인상(관상)을 함께 읽은 종합 이야기입니다. 자기 이해와 대화의 소재로 가볍게 활용해 주세요.</p>`;
  }

  function renderWell(w) {
    const el = $('#tab-well');
    el.className = 'card res';
    if (!w) {
      el.innerHTML = '<h3>생활 리듬 점검</h3><p class="muted">마음 점검 단계를 건너뛰었어요.</p>';
      return;
    }
    const wr = I.wellnessReport(w);
    el.innerHTML = `
      <h3>오늘의 생활 리듬 점검</h3>
      <p class="muted">직접 답해 주신 내용을 바탕으로 한 일반적인 생활 습관 정보입니다. 점수가 높을수록 오늘의 리듬이 안정적이라는 뜻입니다.</p>
      ${wr.bars.map((b) => `<div class="bar"><span>${b.name}</span><div class="track"><div class="fill" style="width:${b.score}%"></div></div><span class="n">${b.score}</span></div>`).join('')}
      <h3>오늘 해볼 만한 것</h3><ul>${wr.tips.map((t) => `<li>${t}</li>`).join('')}</ul>
      ${wr.concern ? '<p class="alert">피로와 긴장이 높고 수면이 부족한 상태가 이어진다면 혼자 견디지 마시고 가까운 의료기관이나 전문가와 상담해 보세요. 마음이 많이 힘들다면 정신건강위기상담 1577-0199로 연락할 수 있습니다.</p>' : ''}
      <p class="disc">AI가 아니라 입력하신 응답을 바탕으로 한 생활 리듬 점검이며, 의학적 진단이 아닙니다. 이상 증상이 있으면 의료기관에 상담하세요.</p>`;
  }

  function renderDeep(r, sj, fr) {
    const el = $('#deep-accordion');
    if (!el) return;
    const dp = I.deepReport(r, sj, fr);
    el.innerHTML = `
      <details class="deep-item" open>
        <summary>
          <div>
            <b>📅 올해(${dp.year}년)의 월별 운세</b>
            <span class="deep-sub">열두 달 흐름과 계절별 조심할 시기</span>
          </div>
        </summary>
        <div class="deep-body">
          ${dp.months.map((m) => `
            <h4>${m.season} · ${m.theme}</h4>
            <p>${m.desc}</p>
          `).join('')}
        </div>
      </details>

      <details class="deep-item">
        <summary>
          <div>
            <b>💼 사업운·재물운 (${dp.biz.struct} 중심)</b>
            <span class="deep-sub">적성과 창업 분야, 돈의 흐름 관리</span>
          </div>
        </summary>
        <div class="deep-body">
          <h4>추천 사업·활동 분야</h4>
          <p>${dp.biz.fit}</p>
          <h4>사업 성공 전략</h4>
          <p>${dp.biz.strategy}</p>
          <h4>재물 관리 및 현금 흐름 팁</h4>
          <p>${dp.biz.money}</p>
        </div>
      </details>

      <details class="deep-item">
        <summary>
          <div>
            <b>💖 부부·궁합 & 대인관계</b>
            <span class="deep-sub">서로를 채워주는 오행 궁합과 소통법</span>
          </div>
        </summary>
        <div class="deep-body">
          <h4>나와 잘 맞는 기운</h4>
          <p>내 사주에서 가장 필요한 기운은 <b>${dp.match.complementEl}</b>입니다. 이 기운을 품은 사람을 만나면 마음이 편안해지고 서로의 부족한 점을 채워줍니다.</p>
          <h4>화목을 지키는 소통 조언</h4>
          <p>${dp.match.matchAdvice}</p>
        </div>
      </details>

      <details class="deep-item">
        <summary>
          <div>
            <b>🎯 맞춤 행동 조언</b>
            <span class="deep-sub">사주와 인상이 가리키는 실천 과제 3가지</span>
          </div>
        </summary>
        <div class="deep-body">
          <ul class="deep-actions">
            ${dp.actions.map((a) => `<li>${a}</li>`).join('')}
          </ul>
        </div>
      </details>
    `;
  }

  function render() {
    const r = state.saju;
    const sj = I.sajuReport(r);
    renderSaju(r, sj);
    const fr = renderFace(state.face);
    renderCombo(r, sj, fr);
    renderWell(state.well);
    renderDeep(r, sj, fr);
    selectTab('saju');
    state.reportShown = true;
    go('result');
  }

  const TABS = ['saju', 'face', 'combo', 'well', 'deep'];
  let curTab = 'saju';
  function selectTab(name) {
    curTab = name;
    $$('#tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    TABS.forEach((k) => ($('#tab-' + k).hidden = k !== name));
    const i = TABS.indexOf(name);
    $('#rep-back').hidden = i === 0;
    $('#rep-next').textContent = i === TABS.length - 1 ? '다음 · 궁합 보내기' : '다음 · ' + ({ face: '관상', combo: '통합 리포트', well: '생활 점검', deep: '깊이 보기' })[TABS[i + 1]];
  }
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (b) { selectTab(b.dataset.tab); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });
  $('#rep-next').addEventListener('click', () => {
    const i = TABS.indexOf(curTab);
    if (i < TABS.length - 1) { selectTab(TABS[i + 1]); window.scrollTo({ top: 0, behavior: 'smooth' }); } else go('share');
  });
  $('#rep-back').addEventListener('click', () => {
    const i = TABS.indexOf(curTab);
    if (i > 0) { selectTab(TABS[i - 1]); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });

  const exDlg = $('#export-dialog');
  const closeDlg = (d) => (d.close ? d.close() : d.removeAttribute('open'));
  $('#rep-export').addEventListener('click', () => (exDlg.showModal ? exDlg.showModal() : exDlg.setAttribute('open', '')));
  $('#exp-close').addEventListener('click', () => closeDlg(exDlg));
  $('#exp-print').addEventListener('click', () => { closeDlg(exDlg); setTimeout(() => window.print(), 100); });
  $('#exp-card').addEventListener('click', () => { closeDlg(exDlg); sajuCardOpen(); });
  $('#share-back').addEventListener('click', () => go('result'));
  $('#share-next').addEventListener('click', () => showDaily());

  /* ===== 5. 궁합 공유 ===== */
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dmImg = (p) => I.DAY_MASTER[p.day.stem].img;
  const clearHash = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 무시 */ } };

  function chosenPair() {
    // 초대 링크: 보낸 사람 = from, 나 = state.saju / 답장 링크: 보낸 사람(답장한 사람) = from, 나 = to
    const inv = state.invite;
    if (inv.type === 'reply') return { me: { nick: '나', pillars: inv.to.pillars }, other: inv.from };
    return { me: { nick: '나', pillars: state.saju.pillars }, other: inv.from };
  }

  function showCompat() {
    const reply = state.invite.type === 'reply';
    $('#compat-reply').hidden = reply;
    $('#compat-pick').hidden = reply;
    $('#h-compat').textContent = reply ? `${state.invite.from.nick} 님의 답장 · 관계 매칭도` : '관계 매칭도';
    state.rel = reply ? state.invite.rel : null;
    $$('#rel-grid .rel-btn').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    $('#compat-result').hidden = true;
    $('#compat-actions').hidden = true;
    if (reply) renderCompat();
    go('compat');
  }

  function renderCompat() {
    const { me, other } = chosenPair();
    const res = C.compat({ pillars: me.pillars }, { pillars: other.pillars });
    const n = C.narrate(res, state.rel);
    state.lastCompat = { me, other, res, n };
    const el = $('#compat-result');
    el.innerHTML = `
      <div class="duo"><div><small>나</small><b>${esc(dmImg(me.pillars))}</b></div><span class="x">×</span><div><small>${esc(other.nick)}</small><b>${esc(dmImg(other.pillars))}</b></div></div>
      <div class="score"><span class="big">${res.total}</span><span class="u">점</span></div>
      <h3 class="center">${esc(n.relName)} · ${esc(n.label)}</h3>
      <p>${esc(n.summary)}</p>
      ${res.axes.map((a) => `<div class="bar"><span>${a.name}</span><div class="track"><div class="fill" style="width:${a.score}%"></div></div><span class="n">${a.score}</span></div>`).join('')}
      <h3>잘 맞는 점</h3>${n.good.map((t) => `<p>${esc(t)}</p>`).join('')}
      <h3>조율하면 좋은 점</h3>${n.care.map((t) => `<p>${esc(t)}</p>`).join('')}
      <h3>이렇게 해 보세요</h3><p>${esc(n.tip)}</p>
      <p class="disc">옛 명리학에서 두 사람의 사주가 서로 어떻게 맞물리는지를 본 참고용 풀이예요. 점수는 관계의 좋고 나쁨이나 앞날을 판단하지 않아요. 서로 이야기 나누는 계기로 가볍게 활용해 주세요.</p>`;
    el.hidden = false;
    $('#compat-actions').hidden = false;
  }

  $('#rel-grid').addEventListener('click', (e) => {
    const b = e.target.closest('.rel-btn');
    if (!b) return;
    state.rel = b.dataset.rel;
    $$('#rel-grid .rel-btn').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderCompat();
    $('#compat-result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('#inv-start').addEventListener('click', () => { state.after = 'compat'; go('saju'); });
  $('#inv-saved').addEventListener('click', () => {
    if (!useSavedProfile()) { $('#inv-saved').hidden = true; return; }
    state.after = 'compat';
    showCompat();
  });
  $('#compat-mine').addEventListener('click', () => {
    const wasReply = state.invite && state.invite.type === 'reply';
    state.invite = null; state.rel = null; clearHash();
    state.after = 'wizard'; // 여기서부터 기본 로드맵(관상 → 점검 → 리포트 → 궁합 → 운세)
    if (wasReply || !state.saju) go('saju'); else showNewYear(); // 방금 계산한 내 사주가 있으면 신년운세부터 이어감
  });

  /* --- 공유 링크 만들기(동의 확인) --- */
  const dlg = $('#share-dialog');
  let shareKind = 'invite';
  const pillarText = (p) => ['year', 'month', 'day', 'hour'].map((k, i) => ['연주', '월주', '일주', '시주'][i] + ' ' + (p[k] ? S.STEMS_H[p[k].stem] + S.BRANCHES_H[p[k].branch] : '미상')).join(' · ');

  function openShare(kind) {
    shareKind = kind;
    const me = kind === 'reply' ? { pillars: state.saju.pillars } : state.saju;
    $('#sd-lead').textContent = kind === 'reply'
      ? `${state.invite.from.nick} 님이 보낸 궁합에 대한 내 답장 링크를 만듭니다. 이 링크를 열면 ${state.invite.from.nick} 님도 같은 결과를 볼 수 있어요.`
      : '이 링크를 받은 사람이 자기 생년월일을 입력하면 나와의 궁합을 볼 수 있어요.';
    $('#sd-contents').textContent = pillarText(me.pillars);
    $('#sd-warn').hidden = kind !== 'reply';
    $('#sd-ok').checked = false;
    $('#sd-make').hidden = false;
    $('#sd-make').disabled = true;
    $('#sd-out').hidden = true;
    $('#sd-status').textContent = '';
    $('#sd-nick').value = '';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  const resetShareOut = () => { $('#sd-out').hidden = true; $('#sd-make').hidden = false; $('#sd-make').disabled = !$('#sd-ok').checked; $('#sd-status').textContent = ''; };
  $('#sd-ok').addEventListener('change', resetShareOut);
  $('#sd-nick').addEventListener('input', () => { if (!$('#sd-out').hidden) resetShareOut(); }); // 별명을 고치면 링크를 다시 만들게 함
  $('#sd-link').addEventListener('focus', (e) => e.target.select());
  $('#sd-close').addEventListener('click', () => (dlg.close ? dlg.close() : dlg.removeAttribute('open')));
  $('#sd-make').addEventListener('click', () => {
    const nick = Sh.cleanNick($('#sd-nick').value);
    const hash = shareKind === 'reply'
      ? Sh.makeReply(state.rel, { nick, pillars: state.saju.pillars }, state.invite.from)
      : Sh.makeInvite(nick, state.saju);
    $('#sd-link').value = location.origin + location.pathname + hash;
    $('#sd-out').hidden = false;
    $('#sd-share').hidden = !navigator.share;
    $('#sd-make').hidden = true;
    // 공유 창이 없는 환경(카톡 인앱 브라우저 등)에서도 쓸 수 있는 보내기 수단
    const msg = (shareKind === 'reply' ? '궁합 결과를 보내요. ' : '우리 궁합 한번 볼래요? ') + $('#sd-link').value;
    const sms = $('#sd-sms');
    sms.href = 'sms:?&body=' + encodeURIComponent(msg);
    sms.hidden = !!navigator.share;
    const inKakao = /KAKAOTALK/i.test(navigator.userAgent);
    $('#sd-kakao').hidden = !inKakao;
    $('#sd-ext').href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.origin + location.pathname);
    const st = $('#sd-status');
    st.textContent = navigator.share ? '“보내기”로 카톡·문자 등을 고르거나, “링크 복사” 후 1:1 대화창에 붙여넣으세요.' : '“문자로 바로 보내기”를 누르거나, “링크 복사” 후 카톡·문자 1:1 대화창에 붙여넣어 보내 주세요.';
    st.className = 'status';
    $('#share-done').hidden = false;
  });
  $('#sd-share').addEventListener('click', async () => {
    try {
      await navigator.share({ title: '전영하 선생의 웰니스 사주관상', text: shareKind === 'reply' ? '궁합 결과를 보내요.' : '우리 궁합 한번 볼래요?', url: $('#sd-link').value });
    } catch (e) { /* 사용자가 취소 */ }
  });
  $('#sd-copy').addEventListener('click', async () => {
    const inp = $('#sd-link');
    let ok = false;
    try { await navigator.clipboard.writeText(inp.value); ok = true; }
    catch (e) {
      try { inp.focus(); inp.select(); inp.setSelectionRange(0, inp.value.length); ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    }
    const st = $('#sd-status');
    if (ok) { st.textContent = '링크를 복사했어요. 1:1 대화로 보내 주세요.'; st.className = 'status good'; }
    else { inp.focus(); inp.select(); st.textContent = '자동 복사가 되지 않아요. 위 주소를 길게 눌러 「복사」한 뒤 붙여넣어 주세요.'; st.className = 'status bad'; }
  });

  $('#hub-share').addEventListener('click', () => { if (state.saju) openShare('invite'); });
  $('#compat-reply').addEventListener('click', () => {
    if (!state.rel) { alert('먼저 두 사람의 관계를 골라 주세요.'); return; }
    openShare('reply');
  });

  /* --- 링크로 들어왔을 때 --- */
  (function boot() {
    const parsed = Sh.parse(location.hash);
    if (!parsed) { go('start'); return; }
    if (parsed.error) { $('#link-alert').hidden = false; clearHash(); go('start'); return; }
    state.invite = parsed;
    state.after = 'compat';
    if (parsed.type === 'reply') { showCompat(); return; }
    $('#inv-title').textContent = `${parsed.from.nick} 님이 궁합을 보내왔어요`;
    $('#inv-who').innerHTML = `<div><small>${esc(parsed.from.nick)}</small><b>${esc(dmImg(parsed.from.pillars))}</b></div>`;
    $('#inv-saved').hidden = !loadProfile();
    go('invite');
  })();
  window.addEventListener('hashchange', () => location.reload());

  /* ===== 6. 이미지 카드 ===== */
  let cardCanvas = null, cardName = 'result.png';
  function showCard(canvas, name) {
    cardCanvas = canvas; cardName = name;
    const pv = $('#card-preview');
    pv.width = canvas.width; pv.height = canvas.height;
    pv.getContext('2d').drawImage(canvas, 0, 0);
    $('#cd-status').textContent = '';
    const d = $('#card-dialog');
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  $('#compat-card').addEventListener('click', () => {
    const lc = state.lastCompat;
    if (!lc) return;
    showCard(Cd.compatCard({
      meImg: dmImg(lc.me.pillars), otherNick: lc.other.nick, otherImg: dmImg(lc.other.pillars),
      total: lc.res.total, relName: lc.n.relName, label: lc.n.label, axes: lc.res.axes, note: lc.n.good[0],
    }), 'gunghap-card.png');
  });
  function sajuCardOpen() {
    if (!state.saju) return;
    const sj = I.sajuReport(state.saju);
    showCard(Cd.sajuCard({
      title: sj.dayMaster.title.replace(/^일간 [^·]+· /, '나는 ') + ' 같은 사람',
      text: sj.dayMaster.text,
      elements: state.saju.elementCounts.map((c, i) => ({ name: S.ELEMENTS[i] + '(' + S.ELEMENTS_H[i] + ')', count: c, color: I.ELEMENT_INFO[i].color })),
    }), 'saju-card.png');
  }
  $('#cd-close').addEventListener('click', () => { const d = $('#card-dialog'); d.close ? d.close() : d.removeAttribute('open'); });
  $('#cd-save').addEventListener('click', async () => {
    if (!cardCanvas) return;
    const r = await Cd.save(cardCanvas, cardName);
    $('#cd-status').textContent = r === 'downloaded' ? '이미지를 저장했어요. 갤러리나 다운로드 폴더를 확인해 주세요.' : r === 'shared' ? '공유 창으로 보냈어요.' : '';
    if (r !== 'cancel') $('#cd-status').className = 'status good';
  });

  /* ===== 6-1. 2027 신년운세 · 띠별 ===== */
  const MARK = { go: '힘내서 해 볼 달', care: '차분히 돌아볼 달', mid: '무난한 달' };
  function showNewYear() {
    const n = Ny.newYear(state.saju);
    state.ny = n;
    const md = (x) => `${x.m}/${x.d}`;
    const luck = n.luck ? `<h3>10년 단위의 큰 흐름과 함께 보면</h3><p>지금은 10년마다 바뀌는 큰 흐름(대운) 중 <b>${n.luck.name}</b> 시기(${n.luck.from}세~)예요. 이 시기는 ‘<b>${n.luck.keyword}</b>’ 쪽으로 힘을 줍니다. 올해 키워드와 함께 보면, 한 해의 방향은 올해 키워드에 두고 바탕의 분위기는 큰 흐름이 받쳐 준다고 보시면 돼요.</p>` : '';
    $('#ny-body').innerHTML = `
      <h2 id="h-ny">${n.year}년 ${n.name}(${n.hanja})년 신년운세</h2>
      <p class="muted">사주에서는 새해가 1월 1일이 아니라 입춘(${md(n.months[0].from)})부터 시작돼요.</p>
      <div class="today-box">올해의 키워드 · <b>${n.keyword}</b></div>
      <p>${n.summary}</p>
      ${n.axes.map((a) => `<div class="srow"><span>${a.name}</span>${stars(a.stars)}</div>`).join('')}
      <h3>올해 내 주변 흐름</h3>
      ${n.rels.length ? n.rels.map((r) => `<p>${r.text}</p>`).join('') : '<p>특별히 부딪히거나 맞물리는 곳은 없어요. 내 뜻대로 계획해 가기 좋은 해예요.</p>'}
      <h3>월별 흐름</h3>
      <p class="muted">달은 입춘부터 시작해 양력 날짜로 나눴어요.</p>
      <div class="mlist">${n.months.map((m) => `<div class="mrow tone-${m.tone}"><div class="md">${md(m.from)} ~ ${md(m.to)}</div><div><span class="mtag">${MARK[m.tone]}</span><p>${m.text}</p></div></div>`).join('')}</div>
      ${luck}
      <p class="disc">옛 명리학(사주)에서 올해와 달마다의 흐름을 내 사주와 견줘 본 참고용 풀이예요. 건강·사고·재산 같은 실제 일을 맞히거나 진단하지 않아요. 절기 시각은 계산식으로 구해 몇 분 차이가 날 수 있어요.</p>`;
    go('newyear');
  }
  $('#ny-next').addEventListener('click', () => go('face'));
  $('#ny-share').addEventListener('click', () => { if (state.saju) openShare('invite'); });
  $('#ny-card').addEventListener('click', () => {
    const n = state.ny;
    if (!n) return;
    showCard(Cd.yearCard({ year: n.year, name: n.name, keyword: n.keyword, text: n.summary.replace(/<[^>]+>/g, ''), axes: n.axes }), 'newyear-card.png');
  });

  const EMOJI = ['🐭', '🐮', '🐯', '🐰', '🐲', '🐍', '🐴', '🐑', '🐵', '🐔', '🐶', '🐷'];
  $('#zd-grid').innerHTML = EMOJI.map((e, i) => `<button class="rel-btn" type="button" data-b="${i}" aria-pressed="false">${e} ${S.ANIMALS[i]}띠</button>`).join('');
  $('#zd-grid').addEventListener('click', (e) => {
    const b = e.target.closest('.rel-btn');
    if (!b) return;
    const z = Ny.zodiac(Number(b.dataset.b));
    $$('#zd-grid .rel-btn').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const el = $('#zd-result');
    el.innerHTML = `<h3>${z.animal}띠 · ${z.relName}</h3><p>${z.text}</p><p><b>이렇게 해 보세요</b> · ${z.tip}</p>
      <p class="muted">해당 출생연도(입춘 기준): ${z.years.join(' · ')}</p>
      <p class="disc">옛 명리학에서 띠끼리 서로 맞는지(짝이 맞는지, 엇갈리는지)를 본 참고용 풀이예요. 같은 띠여도 사주 전체에 따라 달라져요.</p>`;
    el.hidden = false;
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  $('#start-zodiac').addEventListener('click', () => { $('#zd-result').hidden = true; $$('#zd-grid .rel-btn').forEach((x) => x.setAttribute('aria-pressed', 'false')); go('zodiac'); });
  $('#zd-back').addEventListener('click', () => go('start'));
  $('#zd-mine').addEventListener('click', () => $('#start-new').click());

  /* ===== 7. 오늘의 운세 ===== */
  const PROFILE_KEY = 'wsj.profile.v1';
  function loadProfile() {
    try {
      const v = JSON.parse(localStorage.getItem(PROFILE_KEY));
      const okInt = (x) => Number.isInteger(x);
      if (!v || !okInt(v.y) || !okInt(v.m) || !okInt(v.d) || !['solar', 'lunar'].includes(v.calendar) || !['M', 'F'].includes(v.gender)) return null;
      if (v.hour !== null && !okInt(v.hour)) return null;
      return { y: v.y, m: v.m, d: v.d, calendar: v.calendar, leap: !!v.leap, hour: v.hour, minute: v.minute || 0, gender: v.gender, correct30: !!v.correct30 };
    } catch (e) { return null; }
  }
  const saveProfile = (o) => { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(o)); return true; } catch (e) { return false; } };
  const clearProfile = () => { try { localStorage.removeItem(PROFILE_KEY); } catch (e) { /* 무시 */ } };

  function todayKST() {
    const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number);
    return { y, m, d };
  }
  const COLOR = ['초록 계열', '붉은 계열', '노랑·갈색 계열', '흰색·은색 계열', '파랑·검정 계열'];
  const stars = (n) => `<span class="stars" role="img" aria-label="5점 중 ${n}점">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`;

  function showDaily() {
    const t = todayKST();
    const r = Dy.daily(state.saju, t);
    const wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(Date.UTC(t.y, t.m - 1, t.d)).getUTCDay()];
    $('#dy-date').textContent = `${t.y}년 ${t.m}월 ${t.d}일 ${wd}요일`;
    $('#dy-body').innerHTML = `
      <div class="today-box">오늘은 <b>${r.today.name}(${r.today.hanja})</b>일 · 나에게는 <b>${r.god}</b>의 흐름입니다.</div>
      <p>${r.text}</p>${r.branchText ? `<p>${r.branchText}</p>` : ''}
      ${r.axes.map((a) => `<div class="srow"><span>${a.name}</span>${stars(a.stars)}</div>`).join('')}
      <h3>${r.action.split(': ')[0]}</h3><p>${r.action.split(': ')[1]}</p>
      <h3>오늘의 생활 팁</h3><p>${r.life}</p>
      <h3>오늘의 색</h3><p><span class="colordot" style="background:${I.ELEMENT_INFO[r.weakElement].color}"></span>${COLOR[r.weakElement]}의 소품이나 옷을 곁들이면 기분 전환에 좋아요. 사주에서 상대적으로 약한 ${S.ELEMENTS[r.weakElement]}(${S.ELEMENTS_H[r.weakElement]})의 기운을 가볍게 채워 본다는 생각으로 활용해 보세요.</p>
      <p class="disc">옛 명리학에서 오늘의 기운과 내 사주의 관계를 본 참고용 풀이예요. 건강·사고·재산 같은 실제 일을 맞히거나 진단하지 않으며, 생활 팁은 일반적인 습관 제안이에요.</p>`;
    $('#dy-back').hidden = state.after !== 'wizard';
    go('daily');
  }
  function useSavedProfile() {
    const p = loadProfile();
    if (!p) return false;
    try { state.saju = S.calculate(Object.assign({ year: Ny.TARGET_YEAR }, p)); state.input = p; } catch (e) { clearProfile(); return false; }
    return true;
  }

  /* ===== 시작·마무리 ===== */
  const startRefresh = () => {
    const has = !!loadProfile();
    $('#start-saved').hidden = !has;
    $('#start-saved').classList.toggle('primary', has); // 저장된 정보가 있으면 이어가기를 강조
    $('#start-new').classList.toggle('primary', !has);
  };
  startRefresh();
  function resetAll() {
    state.saju = state.face = state.well = state.career = null; state.reportShown = false; state.invite = null; state.rel = null;
    F.clearCanvas(work);
    $('#face-done').hidden = true; $('#face-next').hidden = true; $('#face-skip').hidden = false; status('');
    $('#share-done').hidden = true;
  }
  $('#start-new').addEventListener('click', () => { resetAll(); state.after = 'wizard'; $('#save-profile').checked = !!loadProfile(); go('saju'); });
  $('#start-saved').addEventListener('click', () => {
    if (!useSavedProfile()) { startRefresh(); return; }
    state.after = 'wizard';
    showNewYear(); // 저장된 정보로 입력 단계는 건너뛰고 로드맵의 다음 단계부터
  });
  $('#brand').addEventListener('click', (e) => {
    e.preventDefault();
    resetAll(); clearHash(); state.after = 'wizard'; startRefresh(); go('start');
  });
  $('#dy-back').addEventListener('click', () => go('share'));
  $('#dy-menu').addEventListener('click', () => { resetAll(); clearHash(); state.after = 'wizard'; startRefresh(); go('start'); });

  /* --- 매일 알림(캘린더) --- */
  (function setupReminder() {
    const sel = $('#rm-time');
    for (let h = 6; h <= 22; h++) for (const m of [0, 30]) {
      const v = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      sel.insertAdjacentHTML('beforeend', `<option value="${v}"${v === '07:30' ? ' selected' : ''}>${h < 12 ? '오전' : '오후'} ${h > 12 ? h - 12 : h}시${m ? ' 30분' : ''}</option>`);
    }
    const info = () => ({ time: sel.value, url: location.origin + location.pathname + '#daily', start: Rm.startDate(new Date(), sel.value) });
    const refresh = () => { $('#rm-google').href = Rm.googleUrl(info()); };
    sel.addEventListener('change', refresh); refresh();
    $('#rm-ics').addEventListener('click', () => {
      const blob = new Blob([Rm.buildIcs(info())], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'daily-fortune.ics';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      const st = $('#rm-status');
      st.textContent = '파일을 받았어요. 열어서 캘린더에 추가하면 매일 같은 시간에 알림이 울립니다.';
      st.className = 'status good';
    });
  })();

  // 알림(#daily 링크)으로 들어오면 곧바로 오늘의 운세 흐름으로
  if (BOOT_HASH === '#daily') {
    clearHash();
    state.after = 'daily';
    if (useSavedProfile()) showDaily(); else go('saju');
  }

  // 홈 화면 설치·오프라인 지원(HTTPS 또는 localhost에서만 동작)
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  // 페이지를 떠나면 카메라 정리
  window.addEventListener('pagehide', () => F.stopCamera(video));
})();
