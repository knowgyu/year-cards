"use strict";
const $ = s => document.querySelector(s), app = $("#app"), KEY = "year-cards-v2";
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const now = new Date(), YEAR = now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear(); // 1~2월에는 지난해를 회고
const small = i => `photos/s/${PHOTOS[i].id}.webp`, large = i => `photos/l/${PHOTOS[i].id}.webp`;

/* 저장: 이 기기의 브라우저에만 남는다 */
let G = null, S = { n: 1, names: [], games: {} };
try { S = JSON.parse(localStorage.getItem(KEY)) || S; } catch {}
const save = () => { if (G) S.games[G.game] = G; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const go = screen => { G.screen = screen; fresh = /end$/.test(screen); save(); render(); };

/* 카드 소리 */
let soundOn = true, ac;
function tick(freq = 1800, len = .06) {
  if (!soundOn) return;
  try {
    ac ||= new AudioContext(); ac.resume();
    const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = "bandpass"; f.frequency.value = freq; g.gain.value = .5;
    s.connect(f).connect(g).connect(ac.destination); s.start();
  } catch {}
}

function tone(freq, len, vol = .16) {
  if (!soundOn) return;
  try {
    ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + len);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + len);
  } catch {}
}

/* 처음 화면 */
const GAMES = {
  photo: { name: "사진 카드", line: "질문에 어울리는 사진 고르기", art: () => ["129", "797", "1062"].map((id, i) => `<span class="card" style="--a:${[-13, 12, -2][i]}deg;--x:${[-46, 46, 0][i]}%"><img src="photos/s/${id}.webp" alt=""></span>`).join(""),
    start: g => { Object.assign(g, { rounds: 5, r: 0, used: [], log: [] }); deal(); } },
  graph: { name: "인생 그래프", line: "손가락으로 쓱, 열두 달 그리기", art: () => `<svg viewBox="0 0 240 150"><path d="M10 75H230" stroke="#2b0a14" stroke-opacity=".35" stroke-width="2" stroke-dasharray="5 7"/><path d="M12 96C40 96 42 40 70 40S100 122 130 122 160 22 188 22 210 60 228 56" fill="none" stroke="#6b1730" stroke-width="9" stroke-linecap="round" pathLength="1" class="trace"/>${face(82, "#ffe35c", "translate(188 26)")}${face(12, "#fffaf8", "translate(130 118)")}</svg>`,
    start: g => { Object.assign(g, { turn: 0, lines: [] }); go("gdraw"); } },
  award: { name: "올해의 시상식", line: "상을 뽑고, 주인공 정하기", art: () => CUP,
    start: g => { Object.assign(g, { rounds: g.names.length > 1 ? 7 : 5, used: [], log: [] }); nextAward(); } },
  bal: { name: "이쪽저쪽", line: "둘 중 하나, 바로 누르기", art: () => `<span class="half l">집콕</span><span class="half r">외출</span>`,
    start: g => { Object.assign(g, { rounds: 10, log: [], ord: shuffle(BALANCE.keys()) }); go("bal"); } },
  talk: { name: "수다 뽑기", line: "손잡이 돌리고 바로 말하기", quick: true, art: () => machine(9), start: g => { Object.assign(g, { ord: shuffle(TALKS.keys()), n: 0, turns: [] }); go("talk"); } },
  cookie: { name: "새해 포춘쿠키", line: "쿠키 깨고 새해 운세 보기", art: () => COOKIE,
    start: g => { Object.assign(g, { turn: 0, log: [], ord: shuffle(FORTUNES.keys()) }); go("cookie"); } }
};
let naming = false;
function home(arrive = true) {
  save(); G = null; layout = null; app.style.overflow = ""; $("#where").textContent = ""; $("#home").hidden = true;
  app.innerHTML = `<section class="hub"><h1>${YEAR}년, 어떻게 돌아볼까요?</h1>
    <div class="games">${Object.entries(GAMES).map(([k, g]) => `<button class="game g-${k}" data-g="${k}">${S.games[k] && !g.quick ? `<span class="stamp">${/end$/.test(S.games[k].screen) ? "완료" : "하는 중"}</span>` : ""}<span class="art">${g.art()}</span><span class="gname">${g.name}</span><span>${g.line}</span></button>`).join("")}</div>
    <div class="set"><span>함께하는 사람</span><span class="seg" id="n">${[1, 2, 3, 4, 5, 6, 7, 8].map(v => `<button data-v="${v}" aria-pressed="${v === S.n}">${v}</button>`).join("")}</span>
      <button class="quiet" id="nm" ${S.n < 2 || naming ? "hidden" : ""}>이름 넣기</button></div>
    ${S.n > 1 && naming ? `<div class="names">${Array.from({ length: S.n }, (_, i) => `<input id="name${i}" data-i="${i}" maxlength="8" placeholder="${i + 1}번" aria-label="${i + 1}번 이름" value="${esc(S.names[i] || "")}">`).join("")}</div>` : ""}</section>`;
  $(".hub").classList.toggle("arrive", !!arrive);
  $("#n").onclick = e => { const v = +e.target.dataset.v; if (v) { S.n = v; tick(); tone(note(v * 10), .2); home(false); } };
  $("#nm").onclick = () => { naming = true; home(false); $("#name0").focus(); };
  app.querySelectorAll(".names input").forEach(x => x.oninput = () => { S.names[x.dataset.i] = x.value; save(); });
  app.querySelectorAll(".game").forEach(b => b.onclick = () => {
    const k = b.dataset.g, old = S.games[k]; tick(1200, .09);
    if (!old || GAMES[k].quick) return begin(k);
    const over = /end$/.test(old.screen);
    $("#rname").textContent = over ? "지난번 결과가 있어요" : "하던 놀이가 있어요"; $("#rgo").textContent = over ? "결과 보기" : "이어서 하기";
    $("#rgo").onclick = () => { $("#again").close(); G = old; try { render(); } catch { begin(k); } }; // 예전 판에서 저장한 놀이가 안 맞으면 새로 시작
    $("#rnew").onclick = () => { $("#again").close(); begin(k); };
    $("#again").showModal();
  });
}
function begin(k) { // 고르는 즉시 시작
  G = { game: k, year: YEAR, names: Array.from({ length: S.n }, (_, i) => (S.names[i] || "").trim() || `${i + 1}번`) };
  GAMES[k].start(G);
}

/* 직접 쓰기 창 */
function askText(head, hint, max) {
  return new Promise(ok => {
    const d = $("#write"), t = $("#wtext"); $("#whead").textContent = head; t.placeholder = hint; t.maxLength = max; t.value = ""; let out = null;
    $("#wform").onsubmit = e => { e.preventDefault(); out = t.value.trim() || null; d.close(); };
    $("#wno").onclick = () => d.close(); d.onclose = () => ok(out); d.showModal(); t.focus();
  });
}

/* 질문 다섯 장 준비: 마지막 판은 새해 질문 */
function deal() {
  const last = G.r === G.rounds - 1, pickFrom = d => shuffle(DECKS[d].list.map((_, i) => `${d}-${i}`).filter(k => !G.used.includes(k)));
  const next = DECKS.length - 1;
  if (last) G.opts = pickFrom(next).slice(0, 5); else { const one = [...Array(next).keys()].map(d => pickFrom(d)[0]), d = Math.random() * next | 0; G.opts = shuffle([...one, pickFrom(d).find(k => !one.includes(k))]); }
  G.q = null; go("draw");
}
const own = k => k.startsWith("x:"), deckOf = k => own(k) ? { name: "직접" } : DECKS[k.split("-")[0]], ask = k => own(k) ? k.slice(2) : deckOf(k).list[k.split("-")[1]]; // x: 는 직접 쓴 질문

function draw() {
  app.innerHTML = `<section class="center"><h2>${G.r === G.rounds - 1 ? "마지막 질문이에요" : "질문 카드를 한 장 뒤집어 주세요"}</h2>
    <div class="draw">${G.opts.map((k, i) => `<button class="flip deck${k[0]}" data-i="${i}" style="--i:${i}" aria-label="${deckOf(k).name} 질문 뒤집기"><span class="back"><b>${deckOf(k).name}</b></span><span class="face q">${esc(ask(k))}</span></button>`).join("")}</div>
    <div class="row"><button class="ghost" id="own">${I.pen}질문 직접 쓰기</button></div></section>`;
  $("#own").onclick = async () => { const t = await askText("어떤 질문을 해볼까요?", "예: 올해 우리 집을 닮은 사진은?", 40); if (t) { G.opts[2] = "x:" + t; G.q = null; save(); draw(); app.querySelectorAll(".flip")[2].click(); } };
  const cards = [...app.querySelectorAll(".flip")];
  const choose = i => {
    G.q = G.opts[i]; save();
    cards.forEach((c, j) => { c.classList.toggle("on", j === i); c.classList.toggle("gone", j !== i); });
    cards[i].setAttribute("aria-label", ask(G.q));
    app.querySelector(".row").innerHTML = `<button class="ghost ib" id="re" title="다른 질문 뽑기" aria-label="다른 질문 뽑기">${I.again}</button><button class="main" id="ok">사진 고르러 가기</button>`;
    $("#re").onclick = () => { G.used.push(G.q); if (DECKS.some((d, di) => (di === DECKS.length - 1) === (G.r === G.rounds - 1) && d.list.filter((_, n) => !G.used.includes(`${di}-${n}`)).length < 5)) G.used = G.log.map(l => l.q); tick(); deal(); };
    $("#ok").onclick = () => {
      G.used.push(G.q); G.log[G.r] = { q: G.q, picks: Array(G.names.length).fill(null), memo: Array(G.names.length).fill("") };
      G.turn = 0; G.order = shuffle(PHOTOS.keys()).slice(0, 50); go("table");
    };
  };
  cards.forEach((c, i) => c.onclick = () => { if (G.q === null) { tick(1200, .09); tone(520, .25, .08); choose(i); } });
  if (G.q) choose(G.opts.indexOf(G.q));
}

/* 사진 50장 펼치기 */
const who = () => (G.r + G.turn) % G.names.length; // 판마다 먼저 고르는 사람이 바뀐다
let layout = null;
function table() {
  const L = G.log[G.r], many = G.names.length > 1;
  app.innerHTML = `<div class="top"><div><div class="q">${esc(ask(L.q))}</div>${many ? `<div class="turn" aria-live="polite"></div>` : ""}</div>
    <div class="slots"><button class="ghost ib" id="swap" title="다른 사진 깔기" aria-label="다른 사진 깔기">${I.photos}</button><button class="ghost ib" id="mix" title="섞기" aria-label="섞기">${I.mix}</button><button class="ghost ib" id="undo" title="방금 고른 카드 바꾸기" aria-label="방금 고른 카드 바꾸기">${I.undo}</button>${many ? G.names.map(() => "<i></i>").join("") : ""}</div></div>
    <div id="table">${G.order.map((p, k) => `<button class="card" data-p="${p}" style="--a:${((p * 37 + k * 13) % 11) - 5}deg;animation-delay:${k * 14}ms"><img src="${small(p)}" alt="${esc(PHOTOS[p].alt)}" draggable="false"></button>`).join("")}</div>`;
  const T = $("#table"); let cards = [...T.children];
  layout = () => { // 화면에 50장이 가장 크게 들어가는 줄 수를 찾는다
    const W = T.clientWidth, H = T.clientHeight, n = cards.length;
    let cols = 5, best = 0;
    for (let c = 4; c <= 17; c++) { const s = Math.min(W / c, H / Math.ceil(n / c)); if (s > best) { best = s; cols = c; } }
    const rows = Math.ceil(n / cols), cw = W / cols, ch = H / rows, s = Math.min(best * .94, 190);
    cards.forEach((el, k) => {
      const x = (k % cols + .5) * cw - s / 2, y = ((k / cols | 0) + .5) * ch - s / 2;
      el.style.cssText += `;left:${x}px;top:${y}px;width:${s}px;height:${s}px;padding:${s * .045}px;--dx:${W / 2 - x - s / 2}px;--dy:${H / 2 - y - s / 2}px`;
    });
  };
  tick(900, .3);
  const status = () => {
    if (many) {
      app.querySelector(".turn").textContent = `${G.names[who()]} 차례예요`;
      app.querySelectorAll(".slots i").forEach((s, i) => s.className = i < G.turn ? "back" : "");
    }
    $("#undo").style.visibility = G.turn ? "" : "hidden";
  };
  status(); layout();
  $("#undo").onclick = () => { if (busy) return; G.turn--; L.picks[who()] = null; save(); status(); };
  $("#mix").onclick = () => { // 가운데로 모았다가 다시 펼친다
    const old = cards.map(c => [c.offsetLeft, c.offsetTop]), cx = T.clientWidth / 2 - cards[0].offsetWidth / 2, cy = T.clientHeight / 2 - cards[0].offsetHeight / 2;
    G.order = shuffle(G.order); cards.sort((a, b) => G.order.indexOf(+a.dataset.p) - G.order.indexOf(+b.dataset.p)); save(); layout();
    const was = new Map(cards.map(c => [c, old[[...T.children].indexOf(c)]]));
    [0, 180, 380].forEach(t => setTimeout(tick, t, 900, .2));
    cards.forEach((c, k) => { c.style.animation = "none"; const [ox, oy] = was.get(c) || [cx, cy], x = c.offsetLeft, y = c.offsetTop;
      anim(c, [{ transform: `translate(${ox - x}px,${oy - y}px)` }, { transform: `translate(${cx - x + Math.random() * 30}px,${cy - y + Math.random() * 30}px) rotate(${Math.random() * 60 - 30}deg)`, offset: .45 }, { transform: `rotate(var(--a))` }], { duration: 850 + k * 5, easing: "ease-in-out" }); });
  };
  $("#swap").onclick = () => { if (busy) return; const on = new Set(G.order); G.order = shuffle([...PHOTOS.keys()].filter(p => !on.has(p))).slice(0, 50); save(); table(); };
  /* 카드는 손으로 밀어 옮길 수도 있다 */
  let drag = null, moved = false, top = 1, busy = false;
  T.onpointerdown = e => { const c = e.target.closest(".card"); moved = false; if (c && e.button === 0) drag = { c, x: e.clientX, y: e.clientY, l: c.offsetLeft, t: c.offsetTop }; };
  T.onpointermove = e => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) > 9) { moved = true; drag.c.setPointerCapture(e.pointerId); drag.c.classList.add("held"); drag.c.style.zIndex = ++top; tick(700, .05); }
    if (moved) { drag.c.style.left = drag.l + dx + "px"; drag.c.style.top = drag.t + dy + "px"; }
  };
  T.onpointerup = T.onpointercancel = () => { if (moved) { drag.c.classList.remove("held"); tick(900, .05); } drag = null; };
  T.onclick = e => {
    const c = e.target.closest(".card"); if (moved) { moved = false; return; } if (!c || busy) return;
    const p = +c.dataset.p, from = c.getBoundingClientRect(); tick();
    $("#zimg").src = small(p); $("#zimg").alt = PHOTOS[p].alt; const big = new Image(); big.src = large(p); big.onload = () => { if ($("#zimg").alt === PHOTOS[p].alt) $("#zimg").src = big.src; };
    $("#zoom").showModal(); growFrom($("#zimg"), from);
    $("#zyes").onclick = async () => {
      const at = $("#zimg").getBoundingClientRect(), slot = app.querySelectorAll(".slots i")[G.turn];
      $("#zoom").close(); tick(1200, .09); tone(note(40 + G.turn * 10), .3);
      L.picks[who()] = p; G.turn++; save();
      if (slot) { busy = true; await flyBack(small(p), at, slot.getBoundingClientRect()); busy = false; if (!T.isConnected) return; }
      if (G.turn < G.names.length) { status(); anim(slot, [{ transform: "scale(1.5)" }, { transform: "none" }], { duration: 250 }); }
      else { L.open = Array(G.names.length).fill(!many); go("reveal"); if (!many) growFrom(app.querySelector(".flip"), at); }
    };
  };
}

/* 함께 뒤집기 */
function reveal() {
  const L = G.log[G.r], n = G.names.length, many = n > 1, phone = innerWidth <= 720;
  const cols = phone ? Math.min(n, 2) : n <= 4 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols);
  app.innerHTML = `<section class="center"><h2>${esc(ask(L.q))}</h2>
    <div class="reveal" style="--cols:${cols};--w:max(${phone ? 150 : 110}px,calc((100dvh - 290px) / ${rows} - ${rows > 1 ? 118 : 100}px))">${L.picks.map((p, i) => `<div>
      <button class="flip ${L.open[i] ? "on" : ""}" data-i="${i}" aria-label="${esc(G.names[i])} 카드 뒤집기"><span class="back"></span><span class="face card"><img src="${large(p)}" alt="${esc(PHOTOS[p].alt)}"></span></button>${many ? `<span class="love" ${L.hearts?.[i] ? "" : "hidden"}>공감 <b>${L.hearts?.[i] || 0}</b></span>` : ""}
      ${many ? `<div class="nm">${esc(G.names[i])}</div>` : `<div class="nm">왜 이 사진이었나요?</div>`}
      <input id="memo${i}" data-i="${i}" maxlength="60" placeholder="한 줄 메모" aria-label="${esc(G.names[i])} 한 줄 메모" value="${esc(L.memo[i])}"></div>`).join("")}</div>
    <p class="same" aria-live="polite"></p>
    <div class="row">${G.r === G.rounds - 1 ? "" : `<button class="ghost" id="stop">여기서 끝내기</button>`}<button class="main" id="next">${G.r === G.rounds - 1 ? "한 해 펼쳐보기" : "다음 질문"}</button></div></section>`;
  const same = () => {
    const hit = L.picks.map((p, i) => i).filter(i => L.open[i] && L.picks.some((q, j) => j !== i && q === L.picks[i] && L.open[j]));
    app.querySelector(".same").textContent = hit.length ? `${hit.map(i => G.names[i]).join(", ")}, 같은 사진을 골랐네요!` : many ? L.open.every(Boolean) ? "마음에 닿은 카드는 톡톡 눌러 공감해 주세요." : "카드를 눌러 한 장씩 뒤집고, 고른 이유를 들려주세요." : "";
    return hit;
  };
  same();
  app.querySelectorAll(".flip").forEach(c => c.onclick = () => {
    const i = +c.dataset.i;
    if (L.open[i]) { // 뒤집힌 카드를 누르면 공감 하트
      L.hearts ||= Array(n).fill(0); L.hearts[i]++; save(); burstAt(c, 7, { heart: true, power: 7, spread: 2, color: "#ff6f8d" }); tone(note(30 + Math.min(L.hearts[i], 7) * 10), .18, .1);
      const b = c.nextElementSibling; if (many) { b.hidden = false; b.lastElementChild.textContent = L.hearts[i]; anim(b, [{ transform: "scale(1.4)" }, { transform: "none" }], { duration: 220 }); }
      return;
    }
    L.open[i] = true; c.classList.add("on"); tick(1200, .09); tone(note(50), .25, .1); save(); c.setAttribute("aria-label", `${G.names[i]} 카드에 공감하기`);
    if (same().includes(i)) setTimeout(() => { fanfare(); app.querySelectorAll(".flip").forEach((f, j) => { if (L.picks[j] === L.picks[i] && L.open[j]) burstAt(f, 45); }); }, 450);
  });
  app.querySelectorAll("input").forEach(x => x.oninput = () => { L.memo[x.dataset.i] = x.value; save(); });
  if ($("#stop")) $("#stop").onclick = () => go("end");
  $("#next").onclick = () => { tick(); if (G.r === G.rounds - 1) go("end"); else { G.r++; deal(); } };
}

/* 마지막 화면 */
let fresh = false;
const title = () => { const y = G.game === "cookie" ? G.year + 1 : G.year; return G.names.length > 1 ? `우리의 ${y}년` : `나의 ${y}년`; };
const endHead = () => `<header><h2>${title()}</h2><div class="row"><button class="ghost" id="more">다른 놀이 하기</button><button class="main" id="png">이미지로 저장</button></div></header>`;
const FOOT = `<p class="foot">기록은 이 기기의 브라우저에만 남아요. <button class="quiet" id="cr">사진 출처 보기</button></p>`;
function endWire(make) {
  $("#where").textContent = ""; if (fresh) { fresh = false; cannons(); fanfare(); }
  $("#more").onclick = home;
  $("#cr").onclick = () => $("#credits").showModal();
  $("#png").onclick = async e => {
    const b = e.currentTarget; b.disabled = true; b.textContent = "만드는 중";
    try {
      await document.fonts.ready;
      const c = await make(), blob = await new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(), "image/png")), a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `${G.year}-${GAMES[G.game].name.replaceAll(" ", "")}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 20000); b.textContent = "저장했어요";
    } catch { b.textContent = "저장 실패, 다시 누르기"; }
    b.disabled = false;
  };
}
function end() {
  const many = G.names.length > 1, most = Math.max(0, ...G.log.flatMap(l => l.hearts || [])), best = l => many && most > 0 ? (l.hearts || []).indexOf(most) : -1;
  app.innerHTML = `<section class="end">${endHead()}
    <div class="people ${many && G.log.length < 3 ? "few" : ""}">${G.names.map((nm, i) => `<div>${many ? `<h3>${esc(nm)}</h3>` : ""}<div class="strip">${G.log.map((l, k) => `<div style="--i:${k}"><div class="card"><img src="${large(l.picks[i])}" alt="${esc(PHOTOS[l.picks[i]].alt)}"></div>${best(l) === i ? `<b class="best">가장 공감받은 카드</b>` : ""}<small>${esc(ask(l.q))}</small>${esc(l.memo[i])}</div>`).join("")}</div></div>`).join("")}</div>${FOOT}</section>`;
  endWire(() => sheet(many && G.log.length < 3 ? [{ cells: G.names.flatMap((nm, i) => G.log.map(l => ({ n: nm, p: l.picks[i], q: ask(l.q), m: l.memo[i] }))) }] : G.names.map((nm, i) => ({ nm: many && nm, cells: G.log.map(l => ({ p: l.picks[i], q: ask(l.q), m: l.memo[i] })) }))));
}
function backdrop(x, w, h) { // 저장 이미지에도 같은 햇살 무늬
  const cx = w / 2, cy = h * .46, R = w + h, g = x.createRadialGradient(cx, cy, 0, cx, cy, R * .55); g.addColorStop(0, "#872040"); g.addColorStop(1, "#5d1129");
  x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = "#ffffff0b";
  for (let a = 0; a < 36; a += 2) { x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, a * Math.PI / 18, (a + 1) * Math.PI / 18); x.fill(); }
}
async function sheet(groups) { // 카드들을 이미지 한 장으로
  const most = Math.max(...groups.map(g => g.cells.length)), cols = most === 7 ? 4 : Math.min(most, 5), w = 300, gap = 28, pad = 60;
  const c = document.createElement("canvas"), x = c.getContext("2d"), body = '"IBM Plex Sans KR",sans-serif';
  const wrap = (t, font) => { x.font = font; const out = [""]; for (const ch of t) { if (x.measureText(out.at(-1) + ch).width > w) out.push(ch.trim()); else out[out.length - 1] += ch; } return out.filter(Boolean); };
  const qf = `19px ${body}`, mf = `600 22px ${body}`, imgs = {}, jobs = []; let y = pad + 110;
  await Promise.all([...new Set(groups.flatMap(g => g.cells.map(k => k.p)).filter(p => p !== undefined))].map(async p => { const im = new Image(); im.src = large(p); await im.decode(); imgs[p] = im; }));
  for (const g of groups) {
    if (g.nm) { jobs.push({ nm: g.nm, y: y + 28 }); y += 50; }
    for (let s = 0; s < g.cells.length; s += cols) {
      const cells = g.cells.slice(s, s + cols).map(k => ({ ...k, q: wrap(k.q, qf), m: wrap(k.m, mf) }));
      jobs.push({ cells, y }); y += w + 24 + Math.max(...cells.map(k => k.q.length * 26 + k.m.length * 30 + (k.n ? 36 : 0))) + 34;
    }
  }
  c.width = Math.max(560, pad * 2 + cols * w + (cols - 1) * gap); c.height = y + pad - 20;
  backdrop(x, c.width, c.height);
  x.fillStyle = "#fffaf8"; x.font = '64px "Jua",sans-serif'; x.fillText(title(), pad, pad + 56);
  for (const j of jobs) {
    if (j.nm) { x.fillStyle = "#ffe35c"; x.font = '32px "Jua",sans-serif'; x.fillText(j.nm, pad, j.y); continue; }
    j.cells.forEach((k, n) => {
      const X = pad + n * (w + gap); let Y = j.y;
      x.fillStyle = k.t ? "#ffe35c" : "#fffaf8"; x.beginPath(); x.roundRect(X, Y, w, w, 12); x.fill();
      if (k.t) { x.fillStyle = "#2b0a14"; x.font = '52px "Jua",sans-serif'; x.textAlign = "center"; x.fillText(k.t, X + w / 2, Y + w / 2 + 18, w - 40); x.textAlign = "left"; }
      else x.drawImage(imgs[k.p], X + 12, Y + 12, w - 24, w - 24);
      Y += w + 30;
      if (k.n) { x.fillStyle = "#ffe35c"; x.font = '28px "Jua",sans-serif'; x.fillText(k.n, X, Y + 6); Y += 36; }
      x.fillStyle = "#f7c5cd"; x.font = qf; for (const t of k.q) { x.fillText(t, X, Y); Y += 26; }
      x.fillStyle = "#fffaf8"; x.font = mf; Y += 4; for (const t of k.m) { x.fillText(t, X, Y); Y += 30; }
    });
  }
  return c;
}

const pips = (n, all) => `<span class="pips" role="img" aria-label="${all}개 중 ${n}번째">${Array.from({ length: all }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
function render() {
  FX.bits = [];
  layout = null; app.style.overflow = ["table", "gdraw"].includes(G.screen) ? "hidden" : ""; $("#home").hidden = false; app.scrollTop = 0;
  if (G.game === "photo") $("#where").innerHTML = pips(G.r + 1, G.rounds);
  ({ draw, table, reveal, end, gdraw, gtalk, gend, award: awardScreen, won, aend, bal, balend, talk, cookie, cend })[G.screen]();
  if (G.screen !== "table") anim(app, [{ opacity: 0 }, { opacity: 1 }], { duration: 240 });
}

$("#home").onclick = home;
$("#again").onclick = e => { if (e.target === $("#again")) $("#again").close(); };
$("#zno").onclick = () => $("#zoom").close();
$("#zoom").onclick = e => { if (e.target === $("#zoom")) $("#zoom").close(); };
$("#cclose").onclick = () => $("#credits").close();
$("#clist").innerHTML = PHOTOS.map(p => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.alt)}</a>, ${esc(p.by)}</li>`).join("");
const icon = (b, name, label) => { b.innerHTML = I[name]; b.title = label; b.setAttribute("aria-label", label); };
const showSound = () => icon($("#sound"), soundOn ? "sound" : "mute", soundOn ? "소리 끄기" : "소리 켜기");
const showFull = () => icon($("#full"), document.fullscreenElement ? "unfull" : "full", document.fullscreenElement ? "전체 화면 끝내기" : "전체 화면");
icon($("#home"), "home", "처음으로"); showSound(); showFull();
$("#sound").onclick = () => { soundOn = !soundOn; showSound(); tick(); };
if (!document.documentElement.requestFullscreen) $("#full").hidden = true;
$("#full").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
document.addEventListener("fullscreenchange", showFull);
addEventListener("resize", () => layout?.());

home();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
