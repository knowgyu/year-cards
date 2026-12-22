"use strict";
/* ───────── 인생 그래프 ───────── */
const LINE = ["#ffe35c", "#7fd6ff", "#ff9db5", "#8df0b5", "#ffab5c", "#d3b8ff", "#fffaf8", "#c5d94e"];
const BOX = { l: 34, r: 34, t: 26, b: 40 };
const gx = (m, W) => BOX.l + m * (W - BOX.l - BOX.r) / 11, gy = (v, H) => BOX.t + (100 - v) * (H - BOX.t - BOX.b) / 100;
const slopes = v => v.map((_, i) => { if (!i || i === 11) return i ? v[11] - v[10] : v[1] - v[0]; const a = v[i] - v[i - 1], b = v[i + 1] - v[i]; return a * b <= 0 ? 0 : 2 * a * b / (a + b); }); // 봉우리를 넘지 않는 매끈한 곡선
const gpath = (v, W, H) => { const t = slopes(v); return v.map((y, m) => m ? `C${gx(m - 2 / 3, W)} ${gy(v[m - 1] + t[m - 1] / 3, H)} ${gx(m - 1 / 3, W)} ${gy(y - t[m] / 3, H)} ${gx(m, W)} ${gy(y, H)}` : `M${gx(0, W)} ${gy(y, H)}`).join(""); };
const ends = vals => { const hi = Math.max(...vals), lo = Math.min(...vals); return { hi: vals.indexOf(hi), lo: vals.indexOf(lo), calm: hi - lo < 8 }; };
const frame = (W, H) => `<line x1="${BOX.l}" x2="${W - BOX.r}" y1="${gy(50, H)}" y2="${gy(50, H)}" class="mid"/>
  <text x="${BOX.l - 14}" y="${BOX.t - 6}" class="lab">좋았어요</text><text x="${BOX.l - 14}" y="${H - BOX.b + 4}" class="lab">힘들었어요</text>
  ${[...Array(12).keys()].map(m => `<text x="${gx(m, W)}" y="${H - 10}" class="mon" text-anchor="middle">${m + 1}${W > 560 ? "월" : ""}</text>`).join("")}`;

/* 높이에 따라 표정이 바뀌는 얼굴 */
const face = (v, color, at = "") => { const k = (v - 50) / 50; return `<g class="face" transform="${at}"><circle r="21" fill="${color}" stroke="#2b0a14" stroke-width="3"/><circle cx="-7" cy="-4" r="2.8" fill="#2b0a14"/><circle cx="7" cy="-4" r="2.8" fill="#2b0a14"/><path d="M-8 ${8 - k * 4}Q0 ${8 + k * 11} 8 ${8 - k * 4}" fill="none" stroke="#2b0a14" stroke-width="3" stroke-linecap="round"/></g>`; };
const along = (vals, p) => { // 곡선 위의 한 점
  const i = Math.min(10, Math.floor(p)), u = p - i, w = 1 - u, t = slopes(vals), a = vals[i], b = vals[i + 1];
  return [p, w ** 3 * a + 3 * u * w * w * (a + t[i] / 3) + 3 * u * u * w * (b - t[i + 1] / 3) + u ** 3 * b];
};
function gtype(v) { // 모양으로 붙이는 한 해의 별명
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length, { hi, lo, calm } = ends(v), mean = avg(v), first = avg(v.slice(0, 3)), last = avg(v.slice(9));
  let turns = 0, dir = 0, from = v[0]; for (const x of v) { const d = Math.sign(x - from); if (Math.abs(x - from) > 14) { if (dir && d !== dir) turns++; dir = d; from = x; } else if (d === dir) from = x; }
  if (calm) return ["잔잔한 호수형", "큰 파도 없이 지나온 것도 실력이에요."];
  if (turns >= 3) return ["롤러코스터형", "안전벨트 매고 용케 여기까지 왔어요."];
  if (last - first > 22) return ["대기만성형", "뒤로 갈수록 좋아진 한 해예요."];
  if (first - last > 22) return ["불꽃 스타트형", "시작이 뜨거웠던 한 해예요. 이제 쉬어가요."];
  if (lo > 1 && lo < 10 && mean - v[lo] > v[hi] - mean) return ["골짜기 탈출형", "깊은 골을 지나 다시 올라왔어요."];
  if (hi > 1 && hi < 10) return ["산봉우리형", "또렷하게 빛난 한때가 있었어요."];
  return mean >= 50 ? ["구름 산책형", "대체로 기분 좋은 높이였어요."] : ["버티기 챔피언형", "낮은 날에도 끝까지 버텼어요."];
}
async function ride(box, lines, first = 0, sing = true) { // 얼굴이 선을 타고 달리며 달마다 소리를 낸다
  const s = box.querySelector("svg"), W = box.clientWidth, H = box.clientHeight, id = box.ride = Symbol(), clip = s.querySelector("clipPath rect"), marks = s.querySelector(".marks");
  s.querySelector(".riders").innerHTML = "";
  marks.style.opacity = 0; const T = 3400, t0 = performance.now(); let heard = -1;
  await new Promise(ok => { const f = t => {
    if (!box.isConnected || box.ride !== id) return ok();
    const p = Math.min(11, Math.max(0, (t - t0) / T * 11)), m = Math.floor(p + .02);
    if (m > heard) { heard = m; if (sing) lines.forEach(l => tone(note(l.v[m]), .4, .16 / Math.sqrt(lines.length))); }
    s.querySelector(".riders").innerHTML = lines.map((l, i) => { const [x, v] = along(l.v, p); if (!i) clip.setAttribute("width", gx(x, W)); return face(v, LINE[first + i], `translate(${gx(x, W)} ${gy(v, H)})`); }).join("");
    p < 11 ? requestAnimationFrame(f) : ok();
  }; requestAnimationFrame(f); });
  if (box.isConnected && box.ride === id) { clip.setAttribute("width", W); marks.style.opacity = 1; }
}
function gdraw() {
  const many = G.names.length > 1, me = G.lines[G.turn] ||= { v: Array(12).fill(50), hi: [], lo: [], memo: "" };
  $("#where").innerHTML = many ? pips(G.turn + 1, G.names.length) : "";
  app.innerHTML = `<div class="top"><div><div class="q">1월부터 12월까지, 손가락으로 쓱 그어보세요</div>${many ? `<div class="turn">${esc(G.names[G.turn])} 차례예요</div>` : ""}</div>
    <div class="row"><button class="ghost ib" id="wipe" title="지우기" aria-label="지우기">${I.trash}</button><button class="main" id="ok">다 그렸어요</button></div></div>
    <div class="graph" id="g"><svg></svg><p class="hint" ${me.done ? "hidden" : ""}>대충 그려도 돼요. 언제든 다시 그으면 고쳐져요.</p></div>`;
  const box = $("#g"), svg = box.firstChild, color = LINE[G.turn];
  let W, H, prev = null, here = null;
  const paint = () => {
    const d = gpath(me.v, W, H); svg.querySelector(".ln").setAttribute("d", d); svg.querySelector(".area").setAttribute("d", `${d}V${H - BOX.b}H${BOX.l}Z`);
    { const [x, v] = here || [0, me.v[0]]; svg.querySelector(".riders").innerHTML = face(v, color, `translate(${gx(x, W)} ${gy(v, H)})`); }
    svg.querySelectorAll(".dot").forEach((c, m) => { c.setAttribute("cy", gy(me.v[m], H)); c.setAttribute("aria-valuenow", Math.round(me.v[m])); });
    $("#ok").style.visibility = me.done ? "" : "hidden"; $("#wipe").style.visibility = me.done ? "" : "hidden"; box.querySelector(".hint").hidden = !!me.done;
  };
  layout = () => {
    W = box.clientWidth; H = box.clientHeight; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = frame(W, H) + shade(color, 0) + `<path class="area" fill="url(#sh0)"/><path class="ln" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"/>` + me.v.map((v, m) => `<circle cx="${gx(m, W)}" r="7" class="dot" fill="${color}" tabindex="0" role="slider" aria-label="${m + 1}월" aria-valuemin="0" aria-valuemax="100"/>`).join("") + `<g class="riders"></g>`;
    paint();
  };
  layout();
  const set = (m, v) => { v = Math.max(0, Math.min(100, v)); if (Math.abs(me.v[m] - v) > 5) tone(note(v), .16, .07); me.v[m] = v; me.done = true; };
  const at = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left - BOX.l) / (W - BOX.l - BOX.r) * 11, 100 - (e.clientY - r.top - BOX.t) / (H - BOX.t - BOX.b) * 100]; };
  const near = ([x, v]) => { const m = Math.max(0, Math.min(11, Math.round(x))); if (Math.abs(x - m) < .3 || x < 0 || x > 11) set(m, v); };
  const hand = ([x, v]) => [Math.max(0, Math.min(11, x)), Math.max(0, Math.min(100, v))];
  svg.onpointerdown = e => { e.preventDefault(); svg.setPointerCapture(e.pointerId); prev = at(e); set(Math.max(0, Math.min(11, Math.round(prev[0]))), prev[1]); here = hand(prev); paint(); };
  svg.onpointermove = e => {
    if (!prev) return;
    const p = at(e), [a, b] = prev[0] < p[0] ? [prev, p] : [p, prev];
    for (let m = Math.max(0, Math.ceil(a[0])); m <= Math.min(11, b[0]); m++) set(m, a[1] + (b[1] - a[1]) * (b[0] === a[0] ? 1 : (m - a[0]) / (b[0] - a[0])));
    near(p); prev = p; here = hand(p); paint();
  };
  svg.onpointerup = svg.onpointercancel = () => { if (!prev) return; prev = null; const m = Math.round(here[0]); here = [m, me.v[m]]; paint(); save(); };
  svg.onkeydown = e => { const m = [...svg.querySelectorAll(".dot")].indexOf(e.target), d = { ArrowUp: 5, ArrowDown: -5 }[e.key]; if (m >= 0 && d) { e.preventDefault(); set(m, me.v[m] + d); here = [m, me.v[m]]; paint(); save(); } };
  $("#wipe").onclick = () => { here = null; me.v.fill(50); me.done = false; me.hi = []; me.lo = []; paint(); save(); };
  $("#ok").onclick = () => { tick(1200, .09); go("gtalk"); };
}

function gtalk(replay = true) {
  const many = G.names.length > 1, me = G.lines[G.turn], { hi, lo, calm } = ends(me.v), last = G.turn === G.names.length - 1, kind = gtype(me.v), X = me.x ||= {};
  $("#where").innerHTML = many ? pips(G.turn + 1, G.names.length) : "";
  const words = k => k === "hi" ? me.hi : k === "lo" ? me.lo : X[k], open = me.more ||= {};
  const ask = (k, head, list) => { const mine = words(k), all = [...new Set([...list, ...mine])], show = open[k] ? all : all.filter((t, i) => i < 11 || mine.includes(t));
    return `<fieldset><legend class="q">${head}</legend><div class="chips" data-k="${k}">${show.map(t => `<button aria-pressed="${mine.includes(t)}">${esc(t)}</button>`).join("")}${open[k] ? "" : `<button class="plus" data-do="more">더 보기</button>`}<button class="plus" data-do="own">직접 쓰기</button></div></fieldset>`; };
  const extra = Object.keys(X).map(Number).sort((a, b) => a - b);
  app.innerHTML = `<div class="top"><div><div class="q">${many ? `${esc(G.names[G.turn])}의 한 해` : "나의 한 해"}는 <em>${kind[0]}</em></div><div class="sub">${kind[1]}</div></div><div class="row"><button class="ghost ib" id="redo" title="다시 그리기" aria-label="다시 그리기">${I.pen}</button><button class="ghost ib" id="play" title="다시 듣기" aria-label="다시 듣기">${I.play}</button></div></div>
    <div class="graph short tap" id="g"><svg></svg></div><p class="tip">이야기하고 싶은 달이 더 있으면 그래프에서 눌러보세요.</p>
    <div class="asks">${calm ? ask("hi", "잔잔한 한 해였네요. 한마디로 하면?", CALM) : ask("hi", `${hi + 1}월이 가장 높네요. 뭐가 좋았어요?`, HIGH) + ask("lo", `${lo + 1}월이 가장 낮네요. 무슨 일이었어요?`, LOW)}${extra.map(m => ask(m, `${m + 1}월에는요?`, me.v[m] >= 50 ? HIGH : LOW)).join("")}</div>
    <div class="row last"><button class="main" id="next">${last ? "한 해 펼쳐보기" : `다음은 ${esc(G.names[G.turn + 1])}`}</button></div>`;
  layout = () => gshow($("#g"), [me], [...(calm ? [] : [hi, lo]), ...extra].map(m => [m, me.v[m]]), G.turn); layout();
  const play = () => ride($("#g"), [me], G.turn); if (replay) play(); $("#play").onclick = play;
  const again = () => { const y = app.scrollTop; save(); gtalk(false); app.scrollTop = y; };
  $("#g").onclick = e => {
    const r = $("#g").getBoundingClientRect(), m = Math.max(0, Math.min(11, Math.round((e.clientX - r.left - BOX.l) / (r.width - BOX.l - BOX.r) * 11)));
    if (!calm && (m === hi || m === lo)) return; tone(note(me.v[m]), .3);
    if (X[m]) delete X[m]; else X[m] = []; again();
    if (X[m]) $(`[data-k="${m}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  app.querySelectorAll(".chips").forEach(c => c.onclick = async e => {
    const b = e.target.closest("button"); if (!b) return; const k = c.dataset.k, a = words(k); tick();
    if (b.dataset.do === "more") { open[k] = true; return again(); }
    if (b.dataset.do === "own") { const t = await askText("한마디로 써보세요", "예: 첫 출근", 12); if (t && !a.includes(t)) { a.push(t); again(); } return; }
    const t = b.textContent, i = a.indexOf(t); i < 0 ? a.push(t) : a.splice(i, 1); b.setAttribute("aria-pressed", i < 0); save();
  });
  $("#redo").onclick = () => { me.hi = []; me.lo = []; me.x = {}; go("gdraw"); };
  $("#next").onclick = () => { tick(); if (last) go("gend"); else { G.turn++; go("gdraw"); } };
}
const shade = (c, i) => `<defs><linearGradient id="sh${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".42"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>`;
function gshow(box, lines, marks, first = 0) {
  const W = box.clientWidth, H = box.clientHeight, s = box.querySelector("svg"); s.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const one = lines.length === 1;
  s.innerHTML = `<defs><clipPath id="clip"><rect width="${W}" height="${H}"/></clipPath></defs>` + frame(W, H) + `<g clip-path="url(#clip)">` + lines.map((l, i) => { const d = gpath(l.v, W, H), c = LINE[first + i]; return (one ? shade(c, 0) + `<path d="${d}V${H - BOX.b}H${BOX.l}Z" fill="url(#sh0)"/>` : "") + `<path d="${d}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`; }).join("") + `</g><g class="marks">` + marks.map(([m, v]) => face(v, LINE[first], `translate(${gx(m, W)} ${gy(v, H)})`)).join("") + `</g><g class="riders"></g>`;
}
function gfacts() { // 여럿일 때 겹쳐 보고 찾은 이야기
  if (G.lines.length < 2) return [];
  const sum = m => G.lines.reduce((a, l) => a + l.v[m], 0), gap = m => Math.max(...G.lines.map(l => l.v[m])) - Math.min(...G.lines.map(l => l.v[m]));
  const top = f => [...Array(12).keys()].reduce((a, b) => f(b) > f(a) ? b : a), g = top(gap);
  return [`다 같이 가장 좋았던 달은 ${top(sum) + 1}월`, gap(g) < 15 ? "모두 비슷한 한 해를 보냈어요" : `가장 엇갈린 달은 ${g + 1}월`];
}
const gline = l => [...gbase(l), ...Object.entries(l.x || {}).filter(([, a]) => a.length).map(([m, a]) => `${+m + 1}월 ${a.join(", ")}`)];
const gbase = l => { const { hi, lo, calm } = ends(l.v), t = a => a.length ? ` ${a.join(", ")}` : ""; return calm ? [gtype(l.v)[0], ...(l.hi.length ? [l.hi.join(", ")] : [])] : [gtype(l.v)[0], `최고 ${hi + 1}월${t(l.hi)}`, `최저 ${lo + 1}월${t(l.lo)}`]; };
function gend() {
  const many = G.names.length > 1, one = ends(G.lines[0].v);
  app.innerHTML = `<section class="end">${endHead()}${many ? `<p class="facts">${gfacts().join("<br>")}</p>` : ""}
    <div class="graph fixed" id="g"><svg role="img" aria-label="인생 그래프"></svg><button class="ghost ib" id="play" title="다시 듣기" aria-label="다시 듣기">${I.play}</button></div>
    <div class="who">${G.lines.map((l, i) => `<div><b style="color:${LINE[i]}">${many ? esc(G.names[i]) : "올해의 나"}</b>${gline(l).map(t => `<br>${esc(t)}`).join("")}</div>`).join("")}</div>${FOOT}</section>`;
  layout = () => gshow($("#g"), G.lines, many || one.calm ? [] : [[one.hi, G.lines[0].v[one.hi]], [one.lo, G.lines[0].v[one.lo]]]); layout();
  const play = sing => ride($("#g"), G.lines, 0, sing); $("#play").onclick = () => play(true); play(false);
  endWire(gpng);
}
async function gpng() {
  const W = 1600, H = 720, pad = 60, many = G.names.length > 1, rows = Math.ceil(G.lines.length / 4), facts = gfacts();
  const top = 150 + facts.length * 42, c = document.createElement("canvas"), x = c.getContext("2d");
  c.width = W; const RH = 80 + 29 * Math.max(...G.lines.map(l => gline(l).length)); c.height = top + H + rows * RH + 40;
  backdrop(x, W, c.height);
  x.fillStyle = "#fffaf8"; x.font = '64px "Jua",sans-serif'; x.fillText(title(), pad, 116);
  x.font = '30px "Jua",sans-serif'; x.fillStyle = "#ffe35c"; facts.forEach((t, i) => x.fillText(t, pad, 168 + i * 42));
  x.save(); x.translate(20, top); const w = W - 40;
  x.strokeStyle = "#f7c5cd88"; x.lineWidth = 2; x.setLineDash([8, 10]); x.stroke(new Path2D(`M${BOX.l} ${gy(50, H)}H${w - BOX.r}`)); x.setLineDash([]);
  x.fillStyle = "#f7c5cd"; x.font = '22px "IBM Plex Sans KR",sans-serif'; x.textAlign = "center"; for (let m = 0; m < 12; m++) x.fillText(`${m + 1}월`, gx(m, w), H - 6); x.textAlign = "left";
  x.lineWidth = 9; x.lineCap = "round"; G.lines.forEach((l, i) => { x.strokeStyle = LINE[i]; x.stroke(new Path2D(gpath(l.v, w, H))); }); x.restore();
  G.lines.forEach((l, i) => {
    const X = pad + (i % 4) * 375, Y = top + H + 50 + (i / 4 | 0) * RH;
    x.fillStyle = LINE[i]; x.font = '30px "Jua",sans-serif'; x.fillText(many ? G.names[i] : "올해의 나", X, Y);
    x.fillStyle = "#fffaf8"; x.font = '21px "IBM Plex Sans KR",sans-serif'; gline(l).forEach((t, k) => x.fillText(t, X, Y + 32 + k * 29, 355));
  });
  return c;
}

/* ───────── 올해의 시상식 ───────── */
const CUP = `<svg viewBox="0 0 120 130" class="cup" aria-hidden="true"><path d="M28 22H8c0 26 10 38 30 40M92 22h20c0 26-10 38-30 40" fill="none" stroke="#e0b91f" stroke-width="8"/><path d="M26 8h68c0 46-10 68-34 74C36 76 26 54 26 8z" fill="#ffe35c"/><path d="M60 82c24-6 34-28 34-74H76c0 40-4 62-16 74z" fill="#e0b91f"/><path d="M54 80h12v20H54z" fill="#e0b91f"/><path d="M36 98h48v10H36zM28 108h64v16H28z" fill="#fffaf8"/><path d="M60 24l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#6b1730"/></svg>`;
function nextAward() {
  const list = AWARDS[G.names.length > 1 ? "many" : "solo"]; let left = list.map((_, i) => i).filter(i => !G.used.includes(i));
  if (left.length < 3) { G.used = G.log.map(l => l.a); left = list.map((_, i) => i).filter(i => !G.used.includes(i)); }
  G.opts = shuffle(left).slice(0, 3); G.a = null; G.six = shuffle(PHOTOS.keys()).slice(0, 12); go("award");
}
const award = a => typeof a === "string" ? a : AWARDS[G.names.length > 1 ? "many" : "solo"][a];
const winner = w => w < 0 ? "모두 다" : G.names[w];
function awardScreen() {
  const many = G.names.length > 1;
  $("#where").innerHTML = pips(G.log.length + 1, G.rounds);
  app.innerHTML = `<section class="center"><h2 class="step"></h2><div class="draw awards">${G.opts.map((a, i) => `<button class="flip prize deck${[0, 2, 1][i]}" style="--i:${i}" aria-label="상 뒤집기"><span class="back"></span><span class="face"><span>${CUP}<span class="q">${esc(award(a))}</span></span></span></button>`).join("")}</div>
    <div class="pick"></div><div class="row"><button class="ghost" id="own">${I.pen}상 직접 만들기</button></div></section>`;
  let busy = false;
  const cards = [...app.querySelectorAll(".prize")];
  const pick = async (w, luck, b) => { // 룰렛은 이름 사이를 돌고, 직접 고르면 두구두구
    if (busy) return; busy = true; const box = $(".pick"), names = [...box.querySelectorAll(".name:not(.every)")], from = b?.getBoundingClientRect(); app.querySelector(".center").classList.add("tense");
    if (luck) {
      $(".step").textContent = "두구두구두구"; const all = names.length * (names.length > 4 ? 2 : 4) + w;
      for (let k = 0; k <= all && box.isConnected; k++) { names.forEach((x, i) => x.classList.toggle("lit", i === k % names.length)); tone(note((k % 11) * 10), .08, .1); await wait(55 + (k / all) ** 4 * 330); }
      await wait(450);
    } else if (many) { b.classList.add("lit"); $(".step").textContent = "두구두구두구"; for (let k = 0; k < 16 && box.isConnected; k++) { tick(260, .07); await wait(85 - k * 3); } }
    if (!box.isConnected) return;
    G.log.push({ a: G.a, w }); go("won"); if (!many && from) growFrom($(".big"), from); cannons(); fanfare();
  };
  const photos = () => G.six.map(p => `<button class="card" data-i="${p}"><img src="${small(p)}" alt="${esc(PHOTOS[p].alt)}"></button>`).join("");
  const show = i => {
    $(".draw").classList.add("one"); cards.forEach((c, j) => c.classList.toggle("out", j !== i)); cards[i].classList.add("on"); cards[i].setAttribute("aria-label", award(G.a));
    $(".step").textContent = many ? "하나, 둘, 셋! 동시에 가리켜요. 누가 받나요?" : "어울리는 사진을 눌러주세요";
    $(".pick").classList.toggle("photos", !many);
    $(".pick").innerHTML = many ? G.names.map((n, i) => `<button class="name" data-i="${i}">${esc(n)}</button>`).join("") + `<button class="name every" data-i="-1">모두 다</button>` : photos();
    app.querySelector(".center>.row").innerHTML = `<button class="ghost ib" id="re" title="다른 상 뽑기" aria-label="다른 상 뽑기">${I.again}</button>${many ? `<button class="ghost" id="luck">못 정하겠으면 룰렛</button>` : `<button class="ghost ib" id="luck" title="다른 사진 보기" aria-label="다른 사진 보기">${I.photos}</button>`}`;
    $("#re").onclick = () => { if (busy) return; G.used.push(G.a); tick(); nextAward(); };
    $("#luck").onclick = () => { if (many) return pick(Math.random() * G.names.length | 0, true); if (busy) return; const seen = new Set(G.six); G.six = shuffle([...PHOTOS.keys()].filter(p => !seen.has(p))).slice(0, 12); save(); tick(900, .2); $(".pick").innerHTML = photos(); };
    $(".pick").onclick = e => { const b = e.target.closest("button"); if (b) pick(+b.dataset.i, false, b); };
  };
  $(".step").textContent = "상 카드를 한 장 뒤집어 주세요";
  cards.forEach((c, i) => c.onclick = () => { if (G.a === null) { G.a = G.opts[i]; G.used.push(G.a); tick(1200, .09); tone(520, .25, .08); save(); show(i); } });
  $("#own").onclick = async () => { const t = await askText("어떤 상을 줄까요?", many ? "예: 올해의 총무상" : "예: 올해의 라면상", 18); if (t) { G.a = t; G.opts[1] = t; cards[1].querySelector(".q").textContent = t; tick(1200, .09); save(); show(1); } };
  if (G.a !== null) show(Math.max(0, G.opts.indexOf(G.a)));
}
function fanfare() { [520, 660, 780, 1040].forEach((f, i) => setTimeout(() => tone(f, i === 3 ? .5 : .14), i * 120)); }
function won() {
  const many = G.names.length > 1, l = G.log.at(-1), last = G.log.length >= G.rounds;
  $("#where").innerHTML = pips(G.log.length, G.rounds);
  const wins = l.w < 0 ? 0 : G.log.filter(x => x.w === l.w || x.w < 0).length;
  app.innerHTML = `<div class="lights" aria-hidden="true"><i></i><i></i></div>
    <section class="center"><h2>${esc(award(l.a))}</h2>${many ? `<button class="trophy" aria-label="축하하기">${CUP}</button><div class="winner">${[...winner(l.w)].map((c, i) => `<span style="--i:${i}">${c === " " ? "&nbsp;" : esc(c)}</span>`).join("")}</div><p class="say">${wins > 1 ? `벌써 ${wins}관왕! ` : ""}수상 소감 한마디! 트로피를 누르면 축하가 터져요.</p>` : `<button class="trophy card big" aria-label="축하하기"><img src="${large(l.w)}" alt="${esc(PHOTOS[l.w].alt)}"></button>`}
    <div class="row">${last ? "" : `<button class="ghost" id="stop">여기서 끝내기</button>`}<button class="main" id="next">${last ? "시상식 결과 보기" : "다음 상"}</button></div></section>`;
  let claps = 0; $(".trophy").onclick = e => { const t = e.currentTarget; burstAt(t, 32, { power: 14 }); tone(note(++claps % 11 * 10), .2, .12); anim(t, [{ transform: "scale(.86) rotate(-5deg)" }, { transform: "scale(1.1) rotate(4deg)" }, { transform: "none" }], { duration: 300 }); };
  if (!last) $("#stop").onclick = () => go("aend");
  $("#next").onclick = () => { tick(); last ? go("aend") : nextAward(); };
}
const king = () => { const n = G.names.map((_, i) => G.log.filter(l => l.w === i || l.w < 0).length), m = Math.max(...n); return m < 2 ? "오늘의 주인공들" : `최다 수상은 ${G.names.filter((_, i) => n[i] === m).map(esc).join(", ")}, ${m}관왕`; };
function aend() {
  const many = G.names.length > 1;
  app.innerHTML = `<section class="end">${endHead()}${many ? `<p class="facts mid">${king()}</p>` : ""}<div class="strip ${many ? "cups" : ""}">${G.log.map((l, k) => many ? `<div class="won" style="--i:${k}">${CUP}<b class="q">${esc(winner(l.w))}</b><span>${esc(award(l.a))}</span></div>`
    : `<div style="--i:${k}"><div class="card"><img src="${large(l.w)}" alt="${esc(PHOTOS[l.w].alt)}"></div><b class="cap">${esc(award(l.a))}</b></div>`).join("")}</div>${FOOT}</section>`;
  endWire(() => sheet([{ cells: G.log.map(l => many ? { t: winner(l.w), q: "", m: award(l.a) } : { p: l.w, q: "", m: award(l.a) }) }]));
}
