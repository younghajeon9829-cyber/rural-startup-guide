const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const href = a => `article.html?id=${a.id}`;
const thumb = (a, label=true) => `<div class="thumb" style="--c:${catOf(a.cat).color}">${label?esc(catOf(a.cat).name):""}</div>`;
const byDate = (x, y) => y.date.localeCompare(x.date);
const all = [...ARTICLES].sort(byDate);

function renderChrome(activeCat) {
  const d = new Date("2026-12-07");
  const days = ["일","월","화","수","목","금","토"];
  $("#chrome").innerHTML = `
  <div class="proto">프로토타입 · 모든 기사와 데이터는 레이아웃 확인용 샘플입니다</div>
  <div class="topbar"><div class="wrap"><span>${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${days[d.getDay()]}요일</span>
    <span><a href="#">로그인</a><a href="#">회원가입</a><a href="#">기사제보</a><a href="#">구독신청</a></span></div></div>
  <header class="masthead"><div class="wrap">
    <a href="index.html" class="logo">농촌창업신문</a>
    <div class="slogan">지방소멸을 멈추는 생각, 농촌경제를 바꾸는 창업</div>
    <form class="searchbox" action="index.html"><input name="q" placeholder="기사 검색" value="${esc(params.get("q")||"")}"><button>검색</button></form>
  </div></header>
  <nav class="gnb"><div class="wrap">
    <a href="index.html" class="${!activeCat?"on":""}">전체</a>
    ${CATS.map(c=>`<a href="index.html?cat=${c.id}" class="${activeCat===c.id?"on":""}">${c.name}</a>`).join("")}
  </div></nav>`;
}

function sidebar() {
  const top = [...ARTICLES].sort((a,b)=>b.views-a.views).slice(0,6);
  return `
  <div class="box"><h3>많이 본 기사</h3><ol class="rank">${top.map(a=>`<li><a href="${href(a)}">${esc(a.title)}</a></li>`).join("")}</ol></div>
  <div class="box"><h3>지원사업 캘린더 <span class="meta">(샘플)</span></h3><ul class="cal">
    <li><b>D-7</b> 예비 창업자 지원사업 접수 마감</li><li><b>D-15</b> 마을기업 신규 공모</li><li><b>D-30</b> 청년 농촌창업 교육 모집</li></ul>
    <p class="meta">실제 서비스에서는 공식 공고를 연결합니다.</p></div>
  <div class="box news"><h3>뉴스레터 구독</h3><div class="meta">매주 농촌창업 소식을 보내드립니다.</div>
    <input type="email" placeholder="이메일 주소"><button onclick="alert('프로토타입입니다. 실제 구독은 연결되지 않습니다.')">구독하기</button></div>
  <div class="box" style="text-align:center;color:var(--mute);font-size:13px">광고 영역 (300×250)</div>`;
}

function footer() {
  return `<footer><div class="wrap"><b>농촌창업신문</b><br>발행인·편집인 전영하 · 한국농촌창업진흥원<br>
  본 화면은 디자인·기능 검토용 프로토타입이며 게재된 기사는 모두 샘플입니다.</div></footer>`;
}

const card = a => `<a class="card" href="${href(a)}">${thumb(a)}<h3>${esc(a.title)}</h3><div class="meta">${a.date.slice(5,10)} · ${esc(a.by)}</div></a>`;
const row = a => `<li><a href="${href(a)}">${thumb(a,false)}</a><div><span class="tag" style="--c:${catOf(a.cat).color}">${catOf(a.cat).name}</span>
  <h3><a href="${href(a)}">${esc(a.title)}</a></h3><p>${esc(a.sub)}</p><div class="meta">${a.date} · ${esc(a.by)}</div></div></li>`;

function home() {
  const cat = params.get("cat"), q = (params.get("q")||"").trim();
  renderChrome(cat);
  let main;
  if (cat || q) {
    let list = all.filter(a => (!cat || a.cat===cat) && (!q || (a.title+a.sub).includes(q)));
    const title = q ? `"${esc(q)}" 검색 결과` : catOf(cat).name;
    main = `<div class="sec" style="margin-top:0"><div class="sec-h"><h2>${title}</h2><span class="meta">${list.length}건</span></div>
      ${list.length?`<ul class="list">${list.map(row).join("")}</ul>`:`<div class="empty">해당하는 기사가 없습니다.</div>`}</div>`;
    $("#ticker").innerHTML = "";
  } else {
    const news = all.filter(a=>a.cat!=="column");
    const [h, ...rest] = news, subs = rest.slice(0,3);
    $("#ticker").innerHTML = `<div class="wrap"><b>속보</b><a href="${href(news[1])}">${esc(news[1].title)}</a></div>`;
    const sec = id => { const c = catOf(id); const l = all.filter(a=>a.cat===id).slice(0,3);
      return `<section class="sec"><div class="sec-h"><h2 style="color:${c.color}">${c.name}</h2><a href="index.html?cat=${id}">더보기 ›</a></div><div class="grid3">${l.map(card).join("")}</div></section>`; };
    const cols = all.filter(a=>a.cat==="column");
    main = `
    <section class="hero"><a class="main" href="${href(h)}">${thumb(h)}<h2>${esc(h.title)}</h2><p>${esc(h.sub)}</p></a>
      <div class="subs">${subs.map(a=>`<a href="${href(a)}">${thumb(a,false)}<div><span class="tag" style="--c:${catOf(a.cat).color}">${catOf(a.cat).name}</span><h3>${esc(a.title)}</h3></div></a>`).join("")}</div></section>
    ${["startup","policy","social","local","return"].map(sec).join("")}
    <section class="sec"><div class="sec-h"><h2>칼럼</h2><a href="index.html?cat=column">더보기 ›</a></div>
      <div class="cols">${cols.map(a=>`<a class="col" href="${href(a)}"><h3>${esc(a.title)}</h3><div class="meta">${esc(a.by)} · ${a.date.slice(0,10)}</div></a>`).join("")}</div></section>
    <section class="sec"><div class="sec-h"><h2>최신 기사</h2></div><ul class="list">${news.slice(0,8).map(row).join("")}</ul></section>`;
  }
  $("#app").innerHTML = `<div class="layout"><main>${main}</main><aside>${sidebar()}</aside></div>`;
  $("#footer").innerHTML = footer();
}

function article() {
  const a = ARTICLES.find(x => x.id === +params.get("id")) || ARTICLES[0];
  renderChrome(a.cat);
  document.title = `${a.title} - 농촌창업신문`;
  const related = all.filter(x=>x.cat===a.cat && x.id!==a.id).slice(0,3);
  $("#app").innerHTML = `<div class="layout"><main><article class="art">
    <span class="tag" style="--c:${catOf(a.cat).color}">${catOf(a.cat).name}</span>
    <h1>${esc(a.title)}</h1><div class="sub">${esc(a.sub)}</div>
    <div class="byline">${esc(a.by)} · 입력 ${a.date} · 조회 ${a.views.toLocaleString()}
      <span style="float:right"><a href="#" onclick="navigator.clipboard&&navigator.clipboard.writeText(location.href);return false">링크복사</a></span></div>
    ${a.body.map(p=>`<p>${p}</p>`).join("")}
    <div class="insight"><b>이 기사가 농촌 창업자에게 갖는 의미</b><br>정책 기사에는 독자에게 미치는 영향을 정리한 이 상자를 둡니다. (샘플)</div>
    ${related.length?`<div class="sec"><div class="sec-h"><h2>관련 기사</h2></div><div class="grid3">${related.map(card).join("")}</div></div>`:""}
  </article></main><aside>${sidebar()}</aside></div>`;
  $("#footer").innerHTML = footer();
}
