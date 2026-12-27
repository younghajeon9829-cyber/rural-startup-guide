/* 진로·적성 탐색
 * 흥미 12문항(홀랜드 6유형: 현장·탐구·표현·돌봄·도전·정리)에 사주의 타고난 성향 힌트를 겹쳐 보여 줍니다.
 * 자기 탐색용 참고 자료이며 직업 적합성 판정, 합격·진학·채용 결과 예측이 아닙니다.
 * 답변은 이 기기 안에서만 계산하고 저장·전송하지 않습니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Career = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // 유형 코드 순서(동점일 때 이 순서로 앞에 둠)
  const ORDER = ['R', 'I', 'A', 'S', 'E', 'C'];
  const TYPES = {
    R: { name: '현장형', tag: '손으로 만들고 몸으로 움직이는 일', fields: '농사·재배, 수리·시공, 장비 다루기, 로컬 가공·제조', local: '농사, 가공, 시설 관리처럼 눈에 보이는 결과물을 만드는 일에서 힘이 납니다.' },
    I: { name: '탐구형', tag: '알아내고 분석하는 일', fields: '연구, 데이터 분석, 소프트웨어·스마트 기술, 검사·진단', local: '스마트팜, 품질 분석, 지역 데이터 정리처럼 근거를 쌓아 문제를 푸는 일이 어울립니다.' },
    A: { name: '표현형', tag: '만들고 표현하는 일', fields: '디자인, 글·영상 콘텐츠, 공예, 공간 꾸미기', local: '지역 이야기 콘텐츠, 상품 디자인, 체험 공간 꾸미기처럼 로컬의 매력을 드러내는 일이 어울립니다.' },
    S: { name: '돌봄·가르침형', tag: '사람을 돕고 가르치는 일', fields: '교육, 상담, 돌봄, 체험 프로그램 운영, 마을 공동체', local: '체험·교육 프로그램, 돌봄, 마을 모임 운영처럼 사람을 잇는 일이 어울립니다.' },
    E: { name: '도전·리더형', tag: '이끌고 설득하는 일', fields: '창업, 영업·유통, 브랜딩, 기획·운영', local: '창업, 판로 개척, 브랜드 만들기처럼 새 일을 벌이고 사람을 모으는 일이 어울립니다.' },
    C: { name: '정리·관리형', tag: '꼼꼼히 챙기고 체계를 세우는 일', fields: '회계·정산, 행정, 품질·재고 관리, 서류·계약', local: '회계, 정산, 서류, 재고처럼 사업이 흔들리지 않게 받쳐 주는 일이 어울립니다.' },
  };

  // 유형마다 2문항. 응답은 0(별로)~3(아주 끌려요)
  const QUESTIONS = [
    { t: 'R', q: '고장 난 물건을 고치거나, 무언가를 직접 만들어 보는 일' },
    { t: 'I', q: '왜 그런지 원인을 파고들고, 자료를 비교해 답을 찾는 일' },
    { t: 'A', q: '글·그림·영상·음악으로 내 생각을 표현하는 일' },
    { t: 'S', q: '다른 사람의 이야기를 들어 주고, 고민을 같이 푸는 일' },
    { t: 'E', q: '사람들을 설득해서 내 아이디어에 함께하게 이끄는 일' },
    { t: 'C', q: '자료와 일정을 빈틈없이 정리하고 기록하는 일' },
    { t: 'R', q: '흙·식물·동물을 돌보거나, 야외에서 몸을 움직이며 하는 일' },
    { t: 'I', q: '새로운 도구나 기술을 익혀서 문제를 해결하는 일' },
    { t: 'A', q: '공간이나 물건을 내 취향대로 꾸미고 새롭게 만드는 일' },
    { t: 'S', q: '누군가에게 알려 주고, 그 사람이 배워 가는 모습을 지켜보는 일' },
    { t: 'E', q: '새로운 사업이나 모임을 직접 시작해 보는 일' },
    { t: 'C', q: '정해진 순서와 규칙에 맞게 일을 처리하고 점검하는 일' },
  ];
  const CHOICES = ['별로예요', '조금 끌려요', '꽤 끌려요', '아주 끌려요'];

  // 사주 십성 묶음(비겁·식상·재성·관성·인성)별 일하는 방식과 흥미 유형 연결
  const GROUP_STYLE = [
    { name: '비겁', text: '스스로 서는 힘이 강해서, 내 방식으로 독립해서 일하거나 동료와 한 팀으로 뛸 때 힘이 나는 편이에요.', types: ['R', 'E'] },
    { name: '식상', text: '생각을 밖으로 꺼내고 만들어 내는 힘이 강해서, 기획·콘텐츠·가르치는 일에서 빛나는 편이에요.', types: ['A', 'S'] },
    { name: '재성', text: '현실 감각이 좋아서, 거래·운영·관리처럼 돈과 일이 돌아가는 구조를 다룰 때 힘이 나는 편이에요.', types: ['E', 'C'] },
    { name: '관성', text: '규칙과 책임을 잘 지키는 힘이 있어서, 조직 안의 역할이나 전문 자격이 필요한 일에서 믿음을 얻는 편이에요.', types: ['C', 'S'] },
    { name: '인성', text: '배우고 정리하는 힘이 강해서, 연구·교육·자격처럼 깊이 익히는 일에서 힘이 나는 편이에요.', types: ['I', 'S'] },
  ];

  // answers: 길이 12, 각 0~3
  function score(answers) {
    if (!Array.isArray(answers) || answers.length !== QUESTIONS.length) throw new Error('응답이 12개여야 합니다.');
    const scores = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    answers.forEach((a, i) => {
      const v = Number(a);
      if (!(v >= 0 && v <= 3)) throw new Error('응답은 0~3 사이여야 합니다.');
      scores[QUESTIONS[i].t] += v;
    });
    const ranked = ORDER.slice().sort((x, y) => scores[y] - scores[x] || ORDER.indexOf(x) - ORDER.indexOf(y));
    return { scores, ranked, top: ranked.filter((c) => scores[c] > 0).slice(0, 3), max: 6, flat: scores[ranked[0]] === scores[ranked[5]] };
  }

  // saju: Saju.calculate 결과. 가장 큰 십성 묶음(동점이면 둘까지)을 돌려줌
  function sajuStyle(saju) {
    const g = saju && saju.godGroups;
    if (!g || g.length !== 5) return [];
    const m = Math.max.apply(null, g);
    if (m <= 0) return [];
    return g.map((n, i) => ({ n, i })).filter((x) => x.n === m).slice(0, 2).map((x) => GROUP_STYLE[x.i]);
  }

  function analyze(answers, saju) {
    const s = score(answers);
    const styles = sajuStyle(saju);
    const styleTypes = [];
    styles.forEach((st) => st.types.forEach((t) => { if (!styleTypes.includes(t)) styleTypes.push(t); }));
    const overlap = s.top.filter((t) => styleTypes.includes(t));
    return Object.assign({}, s, { styles, overlap });
  }

  return { QUESTIONS, CHOICES, TYPES, ORDER, score, sajuStyle, analyze };
});
