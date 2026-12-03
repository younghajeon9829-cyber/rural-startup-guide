/* 해석 문구와 리포트 생성
 * 사주 → 일간 성향, 오행 균형, 십성 구도, 올해 흐름
 * 관상 → 얼굴 특징 구간별 전통 관상 풍의 문화 콘텐츠 해석
 * 웰빙 → 자가점검 응답 기반 생활 리듬 안내 (진단 아님)
 * 외부 AI 서버로 보내는 데이터는 없습니다. 모든 문장은 이 파일의 규칙으로 기기 안에서 만들어집니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./saju.js'));
  else root.Interpret = factory(root.Saju);
})(typeof self !== 'undefined' ? self : this, function (Saju) {
  'use strict';

  const EL = Saju.ELEMENTS;

  /* ---------- 사주 ---------- */
  const DAY_MASTER = [
    { img: '큰 나무', text: '곧게 뻗는 큰 나무와 같습니다. 목표가 서면 쉽게 방향을 바꾸지 않는 추진형이고, 책임감과 자존심이 강합니다. 도움을 청하는 일이 늦은 편이라 혼자 짊어지는 경우가 많습니다.' },
    { img: '풀과 덩굴', text: '바람에 눕되 꺾이지 않는 풀과 같습니다. 유연하고 적응력이 좋아 환경이 바뀌어도 길을 찾아냅니다. 눈치가 빠른 만큼 속마음을 잘 드러내지 않아 오해를 받기도 합니다.' },
    { img: '태양', text: '주변을 밝히는 태양과 같습니다. 표현이 솔직하고 사람을 모으는 힘이 있으며, 시작이 빠릅니다. 숨기는 데 서툴러 감정이 얼굴에 바로 드러나고, 마무리 관리가 과제입니다.' },
    { img: '촛불', text: '어둠 속에서 오래 타는 촛불과 같습니다. 섬세하고 집중력이 깊어 한 사람, 한 가지 일에 몰입합니다. 감수성이 높은 만큼 사소한 말에도 오래 마음을 쓰는 편입니다.' },
    { img: '큰 산', text: '움직이지 않는 큰 산과 같습니다. 듬직하고 믿음을 주며 중심을 잡는 역할을 맡곤 합니다. 한번 정한 방식을 바꾸는 데 시간이 걸려, 변화의 시기에는 일부러 창을 열어둘 필요가 있습니다.' },
    { img: '논밭의 흙', text: '씨앗을 품어 키우는 논밭과 같습니다. 실속 있고 조율에 능하며 사람을 키우는 데 재능이 있습니다. 걱정을 안으로 쌓아두기 쉬워 마음을 나눌 창구가 필요합니다.' },
    { img: '바위와 쇠', text: '단단한 바위와 같습니다. 결단이 빠르고 의리가 있으며 원칙을 중시합니다. 말이 직선적이어서 의도와 달리 날카롭게 들릴 수 있으니, 한 번 다듬어 말하는 습관이 도움이 됩니다.' },
    { img: '보석', text: '잘 세공된 보석과 같습니다. 감각이 정교하고 완성도에 대한 기준이 높습니다. 자존심이 예민하고 비교에 민감하므로, 남의 기준보다 자신의 기준을 세우는 편이 좋습니다.' },
    { img: '큰 강', text: '멈추지 않고 흐르는 큰 강과 같습니다. 스케일이 크고 지혜로우며 변화에 빠르게 적응합니다. 한곳에 오래 머물기 어려워 시작한 일이 흩어지지 않도록 우선순위를 정할 필요가 있습니다.' },
    { img: '이슬과 빗물', text: '스며드는 빗물과 같습니다. 직관이 좋고 상상력이 풍부하며 사람의 기분을 잘 읽습니다. 생각이 많아 실행으로 넘어가는 단계에서 머뭇거리기 쉬우니, 작게라도 먼저 해보는 편이 맞습니다.' },
  ];

  const ELEMENT_INFO = [
    { key: '목', color: '#4f9d69', trait: '성장·기획·시작', more: '새로운 일을 벌이고 키우려는 힘이 강합니다. 욕심이 앞서 일을 너무 많이 벌이지 않는지 점검해 보세요.', less: '시작과 계획의 힘이 약한 편입니다. 아침 산책, 화분 키우기, 새로운 것 배우기처럼 성장하는 활동이 균형을 맞춥니다.' },
    { key: '화', color: '#d9534f', trait: '표현·열정·관계', more: '열정과 표현력이 넘칩니다. 감정이 뜨거워질 때 한 박자 쉬어가는 습관이 필요합니다.', less: '표현과 열기가 약한 편입니다. 사람을 만나 이야기하거나 따뜻한 환경, 햇볕 쬐는 시간을 늘려 보세요.' },
    { key: '토', color: '#b8893b', trait: '신뢰·안정·중재', more: '신중하고 고집이 있는 편입니다. 안정을 추구하다 기회를 놓치지 않도록 작은 변화를 시도해 보세요.', less: '중심을 잡아주는 힘이 약한 편입니다. 규칙적인 식사와 수면, 정리된 공간이 안정감을 만듭니다.' },
    { key: '금', color: '#8a97a6', trait: '결단·원칙·마무리', more: '판단이 빠르고 원칙이 분명합니다. 지나친 날카로움이 관계에 부담을 주지 않는지 살펴보세요.', less: '맺고 끊는 힘이 약한 편입니다. 일의 마감 기한을 먼저 정하고, 버릴 것을 정하는 연습이 도움이 됩니다.' },
    { key: '수', color: '#3b78b5', trait: '지혜·유연·휴식', more: '생각이 깊고 유연하지만 걱정과 상념이 많아질 수 있습니다. 몸을 움직여 생각을 환기하세요.', less: '쉬어가고 유연하게 대처하는 힘이 약한 편입니다. 충분한 수면과 수분 섭취, 혼자 있는 시간을 챙기세요.' },
  ];

  const GROUP = [
    { name: '비겁', label: '자기 힘·동료', text: '자립심과 경쟁심이 강한 구도입니다. 내 방식으로 밀고 가는 힘이 있고, 동업보다는 각자 책임 영역이 분명한 협업이 잘 맞습니다.' },
    { name: '식상', label: '표현·창의', text: '말, 글, 아이디어로 가치를 만드는 구도입니다. 콘텐츠·교육·기획처럼 표현이 일이 되는 분야에서 힘이 나고, 한 가지에 오래 머물기보다 실험할 때 빛납니다.' },
    { name: '재성', label: '현실·재물', text: '현실 감각과 실속이 뛰어난 구도입니다. 돈의 흐름과 기회를 읽는 눈이 있어 사업·영업·운영에 적성이 있지만, 이익을 좇다 사람을 놓치지 않도록 균형이 필요합니다.' },
    { name: '관성', label: '책임·조직', text: '책임감과 규율이 몸에 밴 구도입니다. 조직과 제도 안에서 신뢰를 얻고 역할을 키우기 좋으며, 스스로에게 지나치게 엄격하지 않도록 쉼을 계획에 넣어야 합니다.' },
    { name: '인성', label: '배움·보호', text: '배움과 사색, 도움을 받는 힘이 큰 구도입니다. 전문성을 쌓고 스승·선배의 조언을 살릴수록 성과가 납니다. 준비만 길어지지 않도록 실행 시점을 정해 두세요.' },
  ];

  const YEAR_GOD = {
    '비견': '나와 비슷한 사람, 동료와 경쟁자가 늘어나는 해입니다. 협업 기회와 비교의 압박이 함께 오니, 내 역할과 몫을 먼저 분명히 하세요.',
    '겁재': '지출과 인간관계에서 에너지가 새기 쉬운 해입니다. 보증, 동업, 충동적인 지출은 한 번 더 확인하고 움직이는 편이 안전합니다.',
    '식신': '표현과 결과물이 자연스럽게 나오는 해입니다. 미뤄둔 작품·강의·콘텐츠를 세상에 내놓기 좋고, 먹고 즐기는 여유도 늘어납니다.',
    '상관': '기존 틀을 벗어나 새로운 시도를 하고 싶어지는 해입니다. 아이디어는 좋지만 말이 앞서 마찰이 생길 수 있어 표현의 수위를 조절하세요.',
    '편재': '기회와 움직이는 돈이 커지는 해입니다. 새로운 거래와 인맥이 열리는 만큼 크게 벌리기 전에 작게 검증하는 단계를 두세요.',
    '정재': '꾸준한 수입과 관리의 해입니다. 화려한 도약보다 가계·사업의 구조를 다지고 저축·정리를 하기에 알맞습니다.',
    '편관': '책임과 압박이 늘어나는 해입니다. 맡은 일이 무거워지지만 인정받을 기회이기도 합니다. 건강과 휴식을 일정에 먼저 넣어 두세요.',
    '정관': '역할과 평판이 정돈되는 해입니다. 승진·자격·공식 절차처럼 제도 안에서 결실을 보기 좋고, 약속과 신뢰가 중요해집니다.',
    '편인': '생각이 깊어지고 방향을 다시 잡는 해입니다. 새로운 공부나 전환을 준비하기 좋지만 고민만 길어지기 쉬우니 기한을 정하세요.',
    '정인': '배움과 도움이 따르는 해입니다. 자격 취득, 학습, 귀인의 조언이 힘이 되며 마음이 안정되는 시기입니다.',
  };

  const LUCK_GROUP = [
    '자신의 힘으로 기반을 다지는 시기입니다.',
    '표현과 창작이 활발해지는 시기입니다.',
    '현실적인 성과와 재물에 관심이 모이는 시기입니다.',
    '책임과 역할이 커지는 시기입니다.',
    '배움과 정리, 내실을 다지는 시기입니다.',
  ];

  function sajuReport(r) {
    const dm = r.dayMaster;
    const counts = r.elementCounts;
    const total = counts.reduce((a, b) => a + b, 0);
    const max = Math.max(...counts), min = Math.min(...counts);
    const strong = counts.map((c, i) => (c === max ? i : -1)).filter((i) => i >= 0);
    const weak = counts.map((c, i) => (c === min ? i : -1)).filter((i) => i >= 0);
    const gg = r.godGroups;
    const gmax = Math.max(...gg);
    const topGroups = gg.map((c, i) => (c === gmax ? i : -1)).filter((i) => i >= 0);

    const lines = [];
    const balance = [];
    if (max - min >= 3 || min === 0) {
      balance.push(`${strong.map((i) => EL[i]).join('·')}의 기운이 두드러집니다(${total}글자 중 ${max}). ${ELEMENT_INFO[strong[0]].more}`);
      balance.push(`${weak.map((i) => EL[i]).join('·')}의 기운은 ${min === 0 ? '사주에 드러나지 않습니다' : '상대적으로 약합니다'}. ${ELEMENT_INFO[weak[0]].less}`);
    } else {
      balance.push('오행이 비교적 고르게 분포한 편입니다. 특정 기운에 치우치지 않아 상황에 맞춰 역할을 바꾸는 힘이 있습니다.');
    }

    const yearGod = r.thisYear.god.name;
    return {
      dayMaster: { title: `일간 ${dm.name}(${dm.hanja}) · ${DAY_MASTER[dm.stem].img}`, text: DAY_MASTER[dm.stem].text },
      balance,
      strongElements: strong, weakElements: weak,
      structure: topGroups.map((g) => ({ name: GROUP[g].name, label: GROUP[g].label, text: GROUP[g].text })),
      year: { year: r.thisYear.year, name: r.thisYear.pillar.name, god: yearGod, text: YEAR_GOD[yearGod] },
      luck: r.luck.current
        ? { name: r.luck.current.pillar.name, from: Math.floor(r.luck.current.age), text: LUCK_GROUP[Saju.tenGod(dm.stem, r.luck.current.pillar.stem).group] }
        : null,
    };
  }

  /* ---------- 관상 (문화 콘텐츠) ---------- */
  // 각 항목: 버킷 키 → [표시명, 풀이]. 얼굴 사진 분석과 직접 선택 모두 같은 키를 사용합니다.
  const FACE = {
    shape: {
      label: '얼굴형',
      round: ['둥근 얼굴', '둥근 얼굴은 옛 관상에서 복스럽고 친화적인 상으로 봅니다. 사람을 편하게 하는 힘이 있어 관계에서 신뢰를 얻고, 서비스·상담·공동체 일에 어울립니다.'],
      oval: ['계란형 얼굴', '균형 잡힌 계란형은 무난하고 적응력이 좋은 상으로 봅니다. 어떤 환경에도 무리 없이 섞이며, 중재와 조율 역할을 자연스럽게 맡게 됩니다.'],
      long: ['갸름하고 긴 얼굴', '긴 얼굴은 이성적이고 계획적인 상으로 봅니다. 한 번 시작한 일을 오래 끌고 가는 지구력이 있고, 전문성을 쌓는 길에서 강점이 드러납니다.'],
    },
    jaw: {
      label: '턱선',
      angular: ['각진 턱', '각진 턱선은 의지와 추진력을 상징합니다. 끝까지 해내려는 뚝심이 있으나, 고집으로 비치지 않도록 유연함을 곁들이면 좋습니다.'],
      soft: ['부드러운 턱선', '부드러운 턱선은 온화하고 배려가 깊은 상으로 봅니다. 사람의 말을 잘 들어주며, 갈등을 키우기보다 풀어내는 쪽을 택합니다.'],
      narrow: ['갸름한 턱', '갸름한 턱선은 감각이 섬세하고 변화에 민감한 상으로 봅니다. 새로운 흐름을 빨리 읽고, 아이디어와 기획에서 강점이 있습니다.'],
    },
    eyeGap: {
      label: '미간(눈 사이)',
      wide: ['넓은 미간', '미간이 넓으면 마음이 너그럽고 느긋한 상으로 봅니다. 조급해하지 않고 큰 흐름을 보는 편이며, 사람들에게 여유로운 인상을 줍니다.'],
      mid: ['균형 잡힌 미간', '균형 잡힌 미간은 판단이 안정적인 상으로 봅니다. 감정과 이성의 균형이 좋아 중요한 결정에서 믿을 만합니다.'],
      narrow: ['모인 미간', '미간이 모이면 집중력과 추진력이 강한 상으로 봅니다. 목표를 정하면 곧장 파고들지만, 스스로를 몰아붙이지 않도록 쉼표를 두세요.'],
    },
    eyeSize: {
      label: '눈',
      large: ['크고 또렷한 눈', '크고 또렷한 눈은 표현력과 호기심이 큰 상으로 봅니다. 감정이 눈에 잘 드러나 사람을 끌어당기고, 사람 앞에서 말하는 일에 강합니다.'],
      mid: ['보통 크기의 눈', '적당한 눈은 균형 감각과 관찰력을 상징합니다. 상황을 차분히 보고 움직이는 현실적인 상입니다.'],
      slim: ['가늘고 길게 뻗은 눈', '가늘고 긴 눈은 깊이 있고 신중한 상으로 봅니다. 속을 쉽게 드러내지 않으며 관찰하고 분석하는 데 강점이 있습니다.'],
    },
    nose: {
      label: '코',
      broad: ['넓고 든든한 코', '코는 전통 관상에서 재물과 자존감을 보는 자리입니다. 넓은 코는 재물을 모으고 지키는 현실 감각, 그리고 든든한 자기 중심을 상징합니다.'],
      mid: ['균형 잡힌 코', '균형 잡힌 코는 재물 운용이 안정적이고 무리하지 않는 상으로 봅니다. 꾸준히 쌓아가는 힘이 있습니다.'],
      slim: ['곧고 날렵한 코', '날렵한 코는 자존심과 심미안이 높은 상으로 봅니다. 완성도에 대한 기준이 높아 전문·기술 분야에서 인정받기 좋습니다.'],
    },
    mouth: {
      label: '입',
      wide: ['큰 입', '큰 입은 표현력과 포용력, 활동 반경이 넓은 상으로 봅니다. 사람 앞에서 이야기를 풀어내는 힘이 있습니다.'],
      mid: ['보통 크기의 입', '적당한 입은 말과 행동이 균형을 이루는 상으로 봅니다. 신뢰를 주는 화법을 가졌습니다.'],
      small: ['작고 야무진 입', '작은 입은 말을 아끼고 신중한 상으로 봅니다. 비밀을 지키고 약속을 중요하게 여깁니다.'],
    },
    mouthTilt: {
      label: '입꼬리',
      up: ['올라간 입꼬리', '입꼬리가 올라가면 첫인상이 밝고 복이 들어오는 상으로 봅니다. 사람이 먼저 다가오는 편입니다.'],
      flat: ['수평인 입꼬리', '수평인 입꼬리는 차분하고 절제된 상으로 봅니다. 감정을 쉽게 드러내지 않아 중요한 자리에서 안정감을 줍니다.'],
      down: ['내려간 입꼬리', '입꼬리가 내려가면 책임감과 진지함이 두드러지는 상으로 봅니다. 의도와 달리 엄해 보일 수 있으니 의식적으로 웃어 보이면 인상이 크게 부드러워집니다.'],
    },
    thirds: {
      label: '삼정(三停)',
      upper: ['상정이 발달', '이마에서 눈썹까지(상정)가 발달한 상은 초년운과 지적 감각, 부모·윗사람의 도움을 상징합니다. 배움과 기획에서 먼저 길이 열립니다.'],
      middle: ['중정이 발달', '눈썹에서 코끝까지(중정)가 발달한 상은 중년의 활동력과 의지를 상징합니다. 사회적 역할과 재물 활동이 활발해지는 상입니다.'],
      lower: ['하정이 발달', '코끝에서 턱까지(하정)가 발달한 상은 말년운과 안정, 아랫사람의 복을 상징합니다. 나이 들수록 기반이 단단해지는 상입니다.'],
      even: ['삼정이 고름', '삼정이 고르게 균형을 이룬 상은 인생의 시기별 굴곡이 크지 않고 꾸준히 이어지는 상으로 봅니다.'],
    },
  };

  // 관상 특징 → 일 스타일 키워드 (통합 리포트용)
  const FACE_KEYWORD = {
    shape: { round: '친화력', oval: '조율력', long: '지구력' },
    jaw: { angular: '추진력', soft: '배려심', narrow: '기획력' },
    eyeGap: { wide: '여유', mid: '균형 감각', narrow: '집중력' },
    eyeSize: { large: '표현력', mid: '관찰력', slim: '분석력' },
    nose: { broad: '현실 감각', mid: '꾸준함', slim: '완성도 추구' },
    mouth: { wide: '화술', mid: '신뢰감', small: '신중함' },
    mouthTilt: { up: '밝은 인상', flat: '안정감', down: '진중함' },
    thirds: { upper: '배움', middle: '활동력', lower: '기반 다지기', even: '꾸준함' },
  };

  function faceReport(f) {
    const items = [];
    for (const k of Object.keys(FACE)) {
      if (!f.buckets[k]) continue;
      const [name, text] = FACE[k][f.buckets[k]];
      items.push({ key: k, part: FACE[k].label, name, text });
    }
    const keywords = Object.keys(FACE_KEYWORD).filter((k) => f.buckets[k]).map((k) => FACE_KEYWORD[k][f.buckets[k]]);
    return { items, keywords: Array.from(new Set(keywords)) };
  }

  /* ---------- 통합 ---------- */
  function combinedReport(r, sj, face) {
    const dm = r.dayMaster;
    const topEl = EL[sj.strongElements[0]];
    const parts = [];
    parts.push(`사주에서는 <b>${DAY_MASTER[dm.stem].img}</b>의 성향(일간 ${dm.name})과 <b>${topEl}</b> 기운이 두드러지고, 구도상 <b>${sj.structure.map((s) => s.label).join('·')}</b>의 힘이 큽니다.`);
    if (face) {
      const kw = face.keywords.slice(0, 4).join(', ');
      parts.push(`현재 인상(관상)에서는 <b>${kw}</b>의 이미지가 읽힙니다.`);
      parts.push(`타고난 흐름과 현재의 인상이 겹치는 지점이 이번 리포트의 핵심 강점입니다. 사주가 보여주는 ${sj.structure[0].label}의 힘을 ${face.keywords[0]}으로 드러낼 때 주변에서 가장 잘 알아봅니다.`);
    } else {
      parts.push('관상 분석을 더하면 타고난 흐름과 현재 인상이 겹치는 강점까지 함께 볼 수 있습니다.');
    }
    parts.push(`올해(${sj.year.year}년 ${sj.year.name}년)는 <b>${sj.year.god}</b>의 흐름입니다. ${sj.year.text}`);
    return parts;
  }

  /* ---------- 웰빙 자가점검 ---------- */
  // 응답: sleep(시간), fatigue(1~5), tension(1~5), water(잔), move(주당 일수), caffeine(잔)
  function wellnessReport(a) {
    const sleepScore = a.sleep >= 7 && a.sleep <= 9 ? 100 : a.sleep >= 6 ? 70 : a.sleep >= 5 ? 45 : 25;
    const fatigueScore = Math.round(((5 - a.fatigue) / 4) * 100);
    const tensionScore = Math.round(((5 - a.tension) / 4) * 100);
    const waterScore = a.water >= 6 ? 100 : a.water >= 4 ? 75 : a.water >= 2 ? 50 : 25;
    const moveScore = a.move >= 4 ? 100 : a.move >= 2 ? 70 : a.move >= 1 ? 45 : 20;
    const caffScore = a.caffeine <= 2 ? 100 : a.caffeine <= 3 ? 70 : 40;
    const bars = [
      { name: '수면', score: sleepScore },
      { name: '피로 회복', score: fatigueScore },
      { name: '긴장 완화', score: tensionScore },
      { name: '수분·카페인', score: Math.round((waterScore + caffScore) / 2) },
      { name: '활동량', score: moveScore },
    ];
    const tips = [];
    if (sleepScore < 70) tips.push('수면: 오늘은 취침 시각을 30분만 앞당겨 보세요. 잠들기 1시간 전에는 화면 밝기를 낮추는 것이 좋습니다.');
    if (fatigueScore < 60) tips.push('피로: 오후에 10분 정도 가볍게 걷거나 스트레칭을 하세요. 피로가 길게 이어지면 식사·수면 패턴부터 점검해 보세요.');
    if (tensionScore < 60) tips.push('긴장: 4초 들이마시고 6초 내쉬는 호흡을 1분간 반복해 보세요. 해야 할 일을 종이에 적어 머릿속에서 꺼내두는 것도 도움이 됩니다.');
    if (waterScore < 75) tips.push('수분: 물병을 눈에 띄는 곳에 두고 한 시간에 한 컵을 목표로 해보세요.');
    if (caffScore < 100) tips.push('카페인: 오후 2시 이후에는 줄이면 밤 수면이 한결 편해집니다.');
    if (moveScore < 70) tips.push('활동: 이번 주 걷기 2회, 20분부터 시작해 보세요. 작게 시작해야 이어집니다.');
    if (!tips.length) tips.push('전반적으로 생활 리듬이 안정적입니다. 지금의 루틴을 유지하세요.');
    const concern = a.fatigue >= 4 && a.tension >= 4 && a.sleep < 6;
    return { bars, tips, concern };
  }

  /* ---------- 심층 리포트 (더 깊이 보고 싶다면) ---------- */
  function deepReport(r, sj, fr) {
    const dm = r.dayMaster;
    const dmElem = dm.element;
    const strongEl = sj.strongElements && sj.strongElements.length ? sj.strongElements[0] : 0;
    const weakEl = sj.weakElements && sj.weakElements.length ? sj.weakElements[0] : 4;
    const topStruct = (sj.structure && sj.structure.length) ? sj.structure[0] : { name: '비겁', label: '자기 힘·동료' };

    // 1. 올해의 월별 운세
    const months = [
      {
        season: '봄 (2~4월 · 묘/진월)',
        theme: '새로운 기획과 인연의 시작',
        desc: (dmElem === 0 || dmElem === 1)
          ? '생기와 활력이 살아나는 시기입니다. 새로운 프로젝트나 학습을 시작하기에 가장 적합하며, 뜻이 맞는 조력자를 만나기 쉽습니다.'
          : '주변의 움직임이 빨라지는 시기입니다. 성급하게 결론을 내리기보다는 차분히 준비하고 기획을 다듬는 데 집중하세요.'
      },
      {
        season: '여름 (5~7월 · 사/오/미월)',
        theme: '활동 확장과 대외적 추진',
        desc: (dmElem === 1 || dmElem === 2)
          ? '열정이 최고조에 달하고 대외적인 성과가 드러나는 때입니다. 적극적으로 자신과 성과를 알리되, 과로와 감정 과열은 경계하세요.'
          : '활동 반경이 넓어지며 바빠지는 시기입니다. 지출 관리와 건강 루틴을 먼저 챙겨 에너지가 방전되지 않도록 조절하세요.'
      },
      {
        season: '가을 (8~10월 · 신/유/술월)',
        theme: '결실 수확과 계약·정리',
        desc: (dmElem === 3 || dmElem === 4)
          ? '노력했던 일의 결실을 맺고 실속을 챙기기에 유리한 계절입니다. 중요한 계약이나 정리 정돈, 마무리 작업에 최고의 타이밍입니다.'
          : '성과와 실속을 냉정하게 평가받는 시기입니다. 맺고 끊음을 분명히 하고, 불필요한 약속이나 지출은 가지치기하세요.'
      },
      {
        season: '겨울 (11~1월 · 해/자/축월)',
        theme: '내실 다지기와 다음 도약 준비',
        desc: (dmElem === 4 || dmElem === 0)
          ? '지혜와 통찰력이 깊어지는 시기입니다. 외부 활동보다는 내실을 다지고, 책을 읽거나 내년을 준비하는 기획에 힘이 실립니다.'
          : '에너지를 비축해야 하는 휴식의 계절입니다. 무리한 투자나 확장은 피하고 건강과 가족과의 시간을 우선하세요.'
      }
    ];

    // 2. 사업운·재물운
    const bizTypes = {
      '비겁': {
        fit: '독립형 1인 기업, 전문 기술직, 프랜차이즈 가맹, 독립 컨설팅',
        strategy: '자기 주도성이 강하므로 간섭받지 않는 독립적인 사업이 맞습니다. 동업보다는 각자의 권한과 지분이 명확한 협력 구조를 만드세요.',
        money: '주변 사람으로 인해 돈이 새어나가지 않도록 금전 거래와 보증을 피하고, 수익을 안전 자산으로 묶어두는 관리가 필수입니다.'
      },
      '식상': {
        fit: '콘텐츠 창작, 외식·푸드케어, 교육·강연, 기획 및 아이디어 사업',
        strategy: '말과 기술, 창의력으로 가치를 만드는 사업이 천직입니다. 완벽한 준비를 기다리지 말고 작은 규모로 빠르게 시장 반응을 테스트하세요.',
        money: '버는 속도만큼 지출도 커질 수 있습니다. 고정비(월세, 인건비)를 최소화하고 안정적인 현금 흐름을 만드는 데 주력하세요.'
      },
      '재성': {
        fit: '유통 및 무역, 상업·도소매, 프랜차이즈 운영, 자산 운용',
        strategy: '돈의 흐름과 시장 기회를 포착하는 감각이 탁월합니다. 상품 소싱과 유통 채널 확보에 강점을 발휘할 수 있습니다.',
        money: '투자와 확장에 능하지만, 무리한 레버리지(대출)는 피해야 합니다. 경기 변동에 대비한 6개월 치 비상 자금을 항상 유지하세요.'
      },
      '관성': {
        fit: '공공 조달 및 용역, 협회·법인 위탁 사업, 인허가 기반 비즈니스, 프랜차이즈 본사',
        strategy: '제도와 신용, 조직을 활용하는 사업에 강합니다. 관공서 지원사업이나 공식 인증을 획득하면 공신력이 배가됩니다.',
        money: '계획적이고 원칙적인 자금 관리가 돋보입니다. 신용을 바탕으로 한 금융 활용이 유리하며 세무와 규정을 철저히 지키는 것이 곧 절세입니다.'
      },
      '인성': {
        fit: '지식 창업, 저술 및 출판, 자문·코칭, 연구개발(R&D), 문화·예술 기획',
        strategy: '전문 지식과 자격, 브랜드 평판으로 승부하는 사업이 적합합니다. 생각에만 머물지 않도록 실행력 있는 파트너와 손잡으면 날개를 답니다.',
        money: '재물 욕심보다는 명예와 배움에 집중하기 쉽습니다. 자신의 지식과 노하우를 무료로 퍼주지 말고 정당한 가치를 가격표로 매기세요.'
      }
    };
    const biz = bizTypes[topStruct.name] || bizTypes['비겁'];

    // 3. 부부·궁합
    const elNames = ['목(木 · 나무)', '화(火 · 불)', '토(土 · 흙)', '금(金 · 쇠)', '수(水 · 물)'];
    const complementEl = elNames[weakEl] || '토(土 · 흙)';
    const matchAdvice = `나에게 상대적으로 부족한 <b>${complementEl}</b>의 기운을 지닌 사람과 함께할 때 심리적 안정감과 시너지가 큽니다. 갈등이 생길 때는 내 기준을 상대에게 요구하기보다, 서로 타고난 표현 방식의 차이를 인정하는 대화법이 해법입니다.`;

    // 4. 맞춤 행동 조언 3가지
    const faceKw = (fr && fr.keywords && fr.keywords.length) ? fr.keywords[0] : '밝은 인상';
    const actions = [
      `<b>생활 습관:</b> 부족한 ${EL[weakEl]} 기운을 보완하기 위해 ${ELEMENT_INFO[weakEl].less}`,
      `<b>일과 사업:</b> 강점인 <b>${topStruct.label}</b>의 힘을 살려, 이번 달에는 미뤄두었던 ${topStruct.name === '식상' ? '새로운 콘텐츠나 기획안을' : topStruct.name === '재성' ? '지출 구조 정리와 새로운 판로를' : '핵심 목표 1가지를'} 구체적으로 실행해 보세요.`,
      `<b>관계와 소통:</b> 관상에서 돋보이는 <b>${faceKw}</b>의 매력을 의식하며, 먼저 웃는 얼굴로 대화를 열면 주변에서 뜻밖의 도움을 얻습니다.`
    ];

    return {
      months,
      biz: { ...biz, struct: topStruct.label },
      match: { complementEl, matchAdvice },
      actions,
      year: r.thisYear ? r.thisYear.year : new Date().getFullYear()
    };
  }

  return { sajuReport, faceReport, combinedReport, wellnessReport, deepReport, ELEMENT_INFO, FACE, GROUP, DAY_MASTER };
});
