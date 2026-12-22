"use strict";
/* ───────── 인생 그래프 ───────── */
const LINE = ["#ffe35c", "#7fd6ff", "#ff9db5", "#8df0b5", "#ffab5c", "#d3b8ff", "#fffaf8", "#c5d94e"];
const HIGH = ["사람", "여행", "일", "해냈다", "쉼", "사랑", "가족", "취미", "돈", "그냥 좋았음"];
const LOW = ["일", "지침", "건강", "관계", "이별", "돈", "외로움", "걱정", "그냥 힘듦", "비밀"];
const CALM = ["평온", "무난", "바쁨", "심심", "안정", "버팀"];
const BOX = { l: 34, r: 34, t: 26, b: 40 };
const gx = (m, W) => BOX.l + m * (W - BOX.l - BOX.r) / 11, gy = (v, H) => BOX.t + (100 - v) * (H - BOX.t - BOX.b) / 100;
const gpath = (vals, W, H) => vals.map((v, m) => { // 달마다 부드럽게 이어지는 곡선
  const x = gx(m, W), y = gy(v, H); if (!m) return `M${x} ${y}`;
  const px = gx(m - 1, W), mid = (px + x) / 2; return `C${mid} ${gy(vals[m - 1], H)} ${mid} ${y} ${x} ${y}`;
}).join("");
const ends = vals => { const hi = Math.max(...vals), lo = Math.min(...vals); return { hi: vals.indexOf(hi), lo: vals.indexOf(lo), calm: hi - lo < 8 }; };
const frame = (W, H) => `<line x1="${BOX.l}" x2="${W - BOX.r}" y1="${gy(50, H)}" y2="${gy(50, H)}" class="mid"/>
  <text x="${BOX.l - 14}" y="${BOX.t - 6}" class="lab">좋았어요</text><text x="${BOX.l - 14}" y="${H - BOX.b + 4}" class="lab">힘들었어요</text>
  ${[...Array(12).keys()].map(m => `<text x="${gx(m, W)}" y="${H - 10}" class="mon" text-anchor="middle">${m + 1}${W > 560 ? "월" : ""}</text>`).join("")}`;

function gdraw() {
  const many = G.names.length > 1, me = G.lines[G.turn] ||= { v: Array(12).fill(50), hi: [], lo: [], memo: "" };
  $("#where").textContent = many ? `${G.turn + 1} / ${G.names.length}` : "";
  app.innerHTML = `<div class="top"><div><div class="q">1월부터 12월까지, 손가락으로 쓱 그어보세요</div>${many ? `<div class="turn">${esc(G.names[G.turn])} 차례예요</div>` : ""}</div>
    <div class="row"><button class="ghost" id="wipe">지우기</button><button class="main" id="ok">다 그렸어요</button></div></div>
    <div class="graph" id="g"><svg></svg><p class="hint" ${me.done ? "hidden" : ""}>대충 그려도 돼요. 언제든 다시 그으면 고쳐져요.</p></div>`;
  const box = $("#g"), svg = box.firstChild, color = LINE[G.turn];
  let W, H, prev = null;
  const paint = () => {
    svg.querySelector("path").setAttribute("d", gpath(me.v, W, H));
    svg.querySelectorAll("circle").forEach((c, m) => { c.setAttribute("cy", gy(me.v[m], H)); c.setAttribute("aria-valuenow", Math.round(me.v[m])); });
    $("#ok").style.visibility = me.done ? "" : "hidden"; $("#wipe").style.visibility = me.done ? "" : "hidden"; box.querySelector(".hint").hidden = !!me.done;
  };
  layout = () => {
    W = box.clientWidth; H = box.clientHeight; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = frame(W, H) + `<path fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"/>` + me.v.map((v, m) => `<circle cx="${gx(m, W)}" r="9" fill="${color}" tabindex="0" role="slider" aria-label="${m + 1}월" aria-valuemin="0" aria-valuemax="100"/>`).join("");
    paint();
  };
  layout();
  const set = (m, v) => { v = Math.max(0, Math.min(100, v)); if (Math.abs(me.v[m] - v) > 3) tick(500 + v * 22, .04); me.v[m] = v; me.done = true; };
  const at = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left - BOX.l) / (W - BOX.l - BOX.r) * 11, 100 - (e.clientY - r.top - BOX.t) / (H - BOX.t - BOX.b) * 100]; };
  const near = ([x, v]) => { const m = Math.max(0, Math.min(11, Math.round(x))); if (Math.abs(x - m) < .3 || x < 0 || x > 11) set(m, v); };
  svg.onpointerdown = e => { e.preventDefault(); svg.setPointerCapture(e.pointerId); prev = at(e); set(Math.max(0, Math.min(11, Math.round(prev[0]))), prev[1]); paint(); };
  svg.onpointermove = e => {
    if (!prev) return;
    const p = at(e), [a, b] = prev[0] < p[0] ? [prev, p] : [p, prev];
    for (let m = Math.max(0, Math.ceil(a[0])); m <= Math.min(11, b[0]); m++) set(m, a[1] + (b[1] - a[1]) * (b[0] === a[0] ? 1 : (m - a[0]) / (b[0] - a[0])));
    near(p); prev = p; paint();
  };
  svg.onpointerup = svg.onpointercancel = () => { prev = null; save(); };
  svg.onkeydown = e => { const m = [...svg.querySelectorAll("circle")].indexOf(e.target), d = { ArrowUp: 5, ArrowDown: -5 }[e.key]; if (m >= 0 && d) { e.preventDefault(); set(m, me.v[m] + d); paint(); save(); } };
  $("#wipe").onclick = () => { me.v.fill(50); me.done = false; me.hi = []; me.lo = []; paint(); save(); };
  $("#ok").onclick = () => { tick(1200, .09); go("gtalk"); };
}

function gtalk() {
  const many = G.names.length > 1, me = G.lines[G.turn], { hi, lo, calm } = ends(me.v), last = G.turn === G.names.length - 1;
  $("#where").textContent = many ? `${G.turn + 1} / ${G.names.length}` : "";
  const ask = (key, head, list) => `<fieldset><legend class="q">${head}</legend><div class="chips" data-k="${key}">${list.map(t => `<button aria-pressed="${me[key].includes(t)}">${t}</button>`).join("")}</div></fieldset>`;
  app.innerHTML = `<div class="top"><div class="q">${many ? `${esc(G.names[G.turn])}의 한 해` : "나의 한 해"}</div><button class="quiet" id="redo">다시 그리기</button></div>
    <div class="graph short" id="g"><svg aria-hidden="true"></svg></div>
    <div class="asks">${calm ? ask("hi", "잔잔한 한 해였네요. 한마디로 하면?", CALM) : ask("hi", `${hi + 1}월이 가장 높네요. 뭐가 좋았어요?`, HIGH) + ask("lo", `${lo + 1}월이 가장 낮네요. 무슨 일이었어요?`, LOW)}</div>
    <div class="row last"><button class="main" id="next">${last ? "한 해 펼쳐보기" : `다음은 ${esc(G.names[G.turn + 1])}`}</button></div>`;
  layout = () => gshow($("#g"), [me], calm ? [] : [[hi, me.v[hi]], [lo, me.v[lo]]], G.turn); layout();
  app.querySelectorAll(".chips").forEach(c => c.onclick = e => {
    const b = e.target.closest("button"); if (!b) return; const a = me[c.dataset.k], t = b.textContent, i = a.indexOf(t);
    i < 0 ? a.push(t) : a.splice(i, 1); b.setAttribute("aria-pressed", i < 0); tick(); save();
  });
  $("#redo").onclick = () => go("gdraw");
  $("#next").onclick = () => { tick(); if (last) go("gend"); else { G.turn++; go("gdraw"); } };
}
function gshow(box, lines, marks, first = 0) {
  const W = box.clientWidth, H = box.clientHeight, s = box.querySelector("svg"); s.setAttribute("viewBox", `0 0 ${W} ${H}`);
  s.innerHTML = frame(W, H) + lines.map((l, i) => `<path d="${gpath(l.v, W, H)}" fill="none" stroke="${LINE[first + i]}" stroke-width="6" stroke-linecap="round"/>`).join("") + marks.map(([m, v]) => `<circle cx="${gx(m, W)}" cy="${gy(v, H)}" r="12" fill="#fffaf8" stroke="#2b0a14" stroke-width="4"/>`).join("");
}
function gfacts() { // 여럿일 때 겹쳐 보고 찾은 이야기
  if (G.lines.length < 2) return [];
  const sum = m => G.lines.reduce((a, l) => a + l.v[m], 0), gap = m => Math.max(...G.lines.map(l => l.v[m])) - Math.min(...G.lines.map(l => l.v[m]));
  const top = f => [...Array(12).keys()].reduce((a, b) => f(b) > f(a) ? b : a), g = top(gap);
  return [`다 같이 가장 좋았던 달은 ${top(sum) + 1}월`, gap(g) < 15 ? "모두 비슷한 한 해를 보냈어요" : `가장 엇갈린 달은 ${g + 1}월`];
}
const gline = l => { const { hi, lo, calm } = ends(l.v), t = a => a.length ? ` ${a.join(", ")}` : ""; return calm ? [`잔잔한 한 해${t(l.hi)}`] : [`최고 ${hi + 1}월${t(l.hi)}`, `최저 ${lo + 1}월${t(l.lo)}`]; };
function gend() {
  const many = G.names.length > 1, one = ends(G.lines[0].v);
  app.innerHTML = `<section class="end">${endHead()}${many ? `<p class="facts">${gfacts().join("<br>")}</p>` : ""}
    <div class="graph fixed" id="g"><svg role="img" aria-label="인생 그래프"></svg></div>
    <div class="who">${G.lines.map((l, i) => `<div><b style="color:${LINE[i]}">${many ? esc(G.names[i]) : "올해의 나"}</b>${gline(l).map(t => `<br>${esc(t)}`).join("")}</div>`).join("")}</div>${FOOT}</section>`;
  layout = () => gshow($("#g"), G.lines, many || one.calm ? [] : [[one.hi, G.lines[0].v[one.hi]], [one.lo, G.lines[0].v[one.lo]]]); layout();
  endWire(gpng);
}
async function gpng() {
  const W = 1600, H = 720, pad = 60, many = G.names.length > 1, rows = Math.ceil(G.lines.length / 4), facts = gfacts();
  const top = 150 + facts.length * 42, c = document.createElement("canvas"), x = c.getContext("2d");
  c.width = W; c.height = top + H + rows * 130 + 50;
  x.fillStyle = "#6b1730"; x.fillRect(0, 0, W, c.height);
  x.fillStyle = "#fffaf8"; x.font = '64px "Jua",sans-serif'; x.fillText(title(), pad, 116);
  x.font = '30px "Jua",sans-serif'; x.fillStyle = "#ffe35c"; facts.forEach((t, i) => x.fillText(t, pad, 168 + i * 42));
  x.save(); x.translate(20, top); const w = W - 40;
  x.strokeStyle = "#f7c5cd88"; x.lineWidth = 2; x.setLineDash([8, 10]); x.stroke(new Path2D(`M${BOX.l} ${gy(50, H)}H${w - BOX.r}`)); x.setLineDash([]);
  x.fillStyle = "#f7c5cd"; x.font = '22px "IBM Plex Sans KR",sans-serif'; x.textAlign = "center"; for (let m = 0; m < 12; m++) x.fillText(`${m + 1}월`, gx(m, w), H - 6); x.textAlign = "left";
  x.lineWidth = 9; x.lineCap = "round"; G.lines.forEach((l, i) => { x.strokeStyle = LINE[i]; x.stroke(new Path2D(gpath(l.v, w, H))); }); x.restore();
  G.lines.forEach((l, i) => {
    const X = pad + (i % 4) * 375, Y = top + H + 50 + (i / 4 | 0) * 130;
    x.fillStyle = LINE[i]; x.font = '30px "Jua",sans-serif'; x.fillText(many ? G.names[i] : "올해의 나", X, Y);
    x.fillStyle = "#fffaf8"; x.font = '21px "IBM Plex Sans KR",sans-serif'; gline(l).forEach((t, k) => x.fillText(t, X, Y + 32 + k * 29, 355));
  });
  return c;
}

/* ───────── 올해의 시상식 ───────── */
const CUP = `<svg viewBox="0 0 120 130" class="cup" aria-hidden="true"><path d="M28 22H8c0 26 10 38 30 40M92 22h20c0 26-10 38-30 40" fill="none" stroke="#e0b91f" stroke-width="8"/><path d="M26 8h68c0 46-10 68-34 74C36 76 26 54 26 8z" fill="#ffe35c"/><path d="M60 82c24-6 34-28 34-74H76c0 40-4 62-16 74z" fill="#e0b91f"/><path d="M54 80h12v20H54z" fill="#e0b91f"/><path d="M36 98h48v10H36zM28 108h64v16H28z" fill="#fffaf8"/><path d="M60 24l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#6b1730"/></svg>`;
function nextAward() {
  const list = AWARDS[G.names.length > 1 ? "many" : "solo"]; let left = list.map((_, i) => i).filter(i => !G.used.includes(i));
  if (!left.length) { G.used = G.log.map(l => l.a); left = list.map((_, i) => i).filter(i => !G.used.includes(i)); }
  G.a = shuffle(left)[0]; G.used.push(G.a); G.six = shuffle(PHOTOS.keys()).slice(0, 6); G.open = false; go("award");
}
const award = a => AWARDS[G.names.length > 1 ? "many" : "solo"][a];
function awardScreen() {
  const many = G.names.length > 1;
  $("#where").textContent = `${G.log.length + 1} / ${G.rounds}`;
  app.innerHTML = `<section class="center"><h2 class="step"></h2><div class="draw"><button class="flip prize" aria-label="상 뒤집기"><span class="back"></span><span class="face"><span>${CUP}<span class="q">${esc(award(G.a))}</span></span></span></button></div>
    <div class="pick"></div><div class="row"></div></section>`;
  const card = $(".prize"), show = () => {
    card.classList.add("on"); card.setAttribute("aria-label", award(G.a));
    $(".step").textContent = many ? "하나, 둘, 셋! 동시에 가리켜요. 누가 받나요?" : "어울리는 사진을 눌러주세요";
    $(".pick").innerHTML = many ? G.names.map((n, i) => `<button class="name" data-i="${i}">${esc(n)}</button>`).join("") : G.six.map(p => `<button class="card" data-i="${p}"><img src="${small(p)}" alt="${esc(PHOTOS[p].alt)}"></button>`).join("");
    app.querySelector(".center>.row").innerHTML = `<button class="ghost" id="re">다른 상 뽑기</button>`;
    $("#re").onclick = () => { tick(); nextAward(); };
    $(".pick").onclick = e => { const b = e.target.closest("button"); if (!b) return; G.log.push({ a: G.a, w: +b.dataset.i }); fanfare(); go("won"); };
  };
  $(".step").textContent = "카드를 눌러 상을 뽑아주세요";
  card.onclick = () => { if (!G.open) { G.open = true; tick(1200, .09); save(); show(); } };
  if (G.open) show();
}
function fanfare() { [520, 660, 780, 1040].forEach((f, i) => setTimeout(() => tone(f, i === 3 ? .5 : .14), i * 120)); }
function won() {
  const many = G.names.length > 1, l = G.log.at(-1), last = G.log.length >= G.rounds;
  $("#where").textContent = `${G.log.length} / ${G.rounds}`;
  app.innerHTML = `<div class="confetti" aria-hidden="true">${Array.from({ length: 44 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${LINE[i % 8]};animation-delay:${Math.random() * .7}s;--r:${Math.random() * 900 - 450}deg"></i>`).join("")}</div>
    <section class="center"><h2>${esc(award(l.a))}</h2>${many ? `${CUP}<div class="winner">${esc(G.names[l.w])}</div><p class="say">수상 소감 한마디!</p>` : `<div class="card big"><img src="${large(l.w)}" alt="${esc(PHOTOS[l.w].alt)}"></div>`}
    <div class="row">${last ? "" : `<button class="ghost" id="stop">여기서 끝내기</button>`}<button class="main" id="next">${last ? "시상식 결과 보기" : "다음 상"}</button></div></section>`;
  if (!last) $("#stop").onclick = () => go("aend");
  $("#next").onclick = () => { tick(); last ? go("aend") : nextAward(); };
}
function aend() {
  const many = G.names.length > 1;
  app.innerHTML = `<section class="end">${endHead()}<div class="strip">${G.log.map(l => many ? `<div class="won">${CUP}<b class="q">${esc(G.names[l.w])}</b><span>${esc(award(l.a))}</span></div>`
    : `<div><div class="card"><img src="${large(l.w)}" alt="${esc(PHOTOS[l.w].alt)}"></div><b class="cap">${esc(award(l.a))}</b></div>`).join("")}</div>${FOOT}</section>`;
  endWire(() => sheet([{ cells: G.log.map(l => many ? { t: G.names[l.w], q: "", m: award(l.a) } : { p: l.w, q: "", m: award(l.a) }) }]));
}
