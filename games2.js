"use strict";
/* ───────── 이쪽저쪽 ───────── */
const pair = i => BALANCE[i].split("|");
function bal() {
  const many = G.names.length > 1, i = G.ord[0], [l, r] = pair(i); let busy = false;
  $("#where").innerHTML = pips(G.log.length + 1, G.rounds);
  app.innerHTML = `<div class="top"><div class="q">${many ? "하나, 둘, 셋! 더 많이 가리킨 쪽을 눌러요" : "올해의 나는 어느 쪽?"}</div><div class="row">${G.log.length ? `<button class="ghost ib" id="back" title="하나 전으로" aria-label="하나 전으로">${I.back}</button>` : ""}<button class="ghost ib" id="skip" title="다른 걸로" aria-label="다른 걸로">${I.again}</button></div></div>
    <div class="vs"><button class="side l">${l}</button><span class="mid-vs">${many ? "대" : "vs"}</span><button class="side r">${r}</button></div>
    <div class="row last">${many ? `<button class="ghost" id="tie">반반이에요</button>` : ""}${G.log.length > 2 ? `<button class="ghost" id="stop">여기서 끝내기</button>` : ""}</div>`;
  const pick = async (s, el) => {
    if (busy) return; busy = true; G.log.push({ i, s }); G.ord.shift(); save(); tick(1100, .09); tone(note(20 + G.log.length * 8), .3);
    $(".vs").classList.add("picked");
    if (el) { app.querySelectorAll(".side").forEach(x => x.classList.add(x === el ? "win" : "lose")); burstAt(el, 26, { power: 12 }); } else app.querySelectorAll(".side").forEach(x => burstAt(x, 14));
    await wait(780); if (el && !el.isConnected) return;
    if (G?.game === "bal") G.log.length >= G.rounds ? go("balend") : go("bal");
  };
  app.querySelectorAll(".side").forEach((b, s) => b.onclick = () => pick(s, b));
  if (many) $("#tie").onclick = () => pick(2);
  if ($("#stop")) $("#stop").onclick = () => { if (!busy) go("balend"); };
  if ($("#back")) $("#back").onclick = () => { if (!busy) { G.ord.unshift(G.log.pop().i); go("bal"); } };
  $("#skip").onclick = () => { if (!busy) { G.ord.push(G.ord.shift()); tick(); go("bal"); } };
}
function balend() {
  app.innerHTML = `<section class="end">${endHead()}<div class="duo">${G.log.map(({ i, s }, k) => { const [l, r] = pair(i); return `<div style="--i:${k}"><span class="${s !== 1 ? "yes" : ""}">${l}</span><span class="${s ? "yes" : ""}">${r}</span></div>`; }).join("")}</div>${FOOT}</section>`;
  endWire(() => {
    const c = document.createElement("canvas"), x = c.getContext("2d"), W = 1100, h = 84; c.width = W; c.height = 190 + G.log.length * h + 40; backdrop(x, W, c.height);
    x.fillStyle = "#fffaf8"; x.font = '64px "Jua",sans-serif'; x.fillText(title(), 60, 116); x.textAlign = "center"; x.textBaseline = "middle";
    G.log.forEach(({ i, s }, k) => pair(i).forEach((t, j) => { const on = s === 2 || s === j, X = 60 + j * 490, Y = 170 + k * h; x.fillStyle = on ? "#ffe35c" : "#4d0e21"; x.fillRect(X, Y, 490, h - 12); x.fillStyle = on ? "#2b0a14" : "#b9808d"; x.font = '30px "Jua",sans-serif'; x.fillText(t, X + 245, Y + 37, 460); }));
    return c;
  });
}

/* ───────── 수다 뽑기 ───────── */
const CAPS = ["#ffe35c", "#7fd6ff", "#ff9db5", "#8df0b5", "#ffab5c", "#fffaf8"];
const machine = n => `<svg class="machine" viewBox="0 0 300 400" aria-hidden="true"><path d="M62 210h176l22 176H40z" fill="#e8506c"/><path d="M200 210h38l22 176h-44z" fill="#b8324f"/><path d="M30 382h240v14H30z" fill="#2b0a14"/>
  <circle cx="150" cy="118" r="112" fill="#fffaf8" opacity=".35"/><g>${Array.from({ length: n }, (_, i) => { const row = i < 5 ? 0 : i < 9 ? 1 : i < 12 ? 2 : 3, k = i - [0, 5, 9, 12][row]; return `<g class="ball"><circle cx="${[74, 92, 112, 130][row] + k * 38}" cy="${[190, 156, 122, 88][row] + (k % 2) * 6 - (row ? 0 : Math.abs(2 - k) * 5)}" r="20" fill="${CAPS[i % 6]}"/><path d="M${[54, 72, 92, 110][row] + k * 38} ${[190, 156, 122, 88][row] + (k % 2) * 6 - (row ? 0 : Math.abs(2 - k) * 5)}a20 20 0 0 0 40 0z" fill="#fffaf8" opacity=".75"/></g>`; }).join("")}</g>
  <circle cx="150" cy="118" r="112" fill="none" stroke="#fffaf8" stroke-width="8"/><path d="M78 76a84 84 0 0 1 46-40" fill="none" stroke="#fffaf8" stroke-width="10" stroke-linecap="round" opacity=".9"/><path d="M52 206h196v22H52z" fill="#ffe35c"/>
  <circle cx="150" cy="272" r="34" fill="#fffaf8"/><g class="knob"><circle cx="150" cy="272" r="27" fill="#ffe35c"/><rect x="142" y="243" width="16" height="58" rx="8" fill="#2b0a14"/></g><path d="M112 326h76v44h-76z" fill="#2b0a14"/></svg>`;
function talk() {
  const many = G.names.length > 1; let busy = false, angle = 0;
  $("#where").textContent = "";
  app.innerHTML = `<section class="gacha"><button id="pull" aria-label="손잡이 돌려 뽑기">${machine(14)}</button><div><div class="slip" aria-live="polite"><div class="q">손잡이를 돌려보세요</div></div>
    <div class="row"><button class="ghost" id="more">그만하기</button><button class="main" id="again1">뽑기</button></div></div></section>`;
  const pull = async () => {
    if (busy) return; busy = true; const m = $(".machine"), slip = $(".slip"); angle += 180;
    m.querySelector(".knob").style.transform = `rotate(${angle}deg)`; m.classList.add("shake");
    for (let k = 0; k < 6; k++) { tick(500 + k * 120, .06); await wait(95); }
    if (!slip.isConnected) return; m.classList.remove("shake");
    if (!G.ord.length) G.ord = shuffle(TALKS.keys()); if (many && !G.turns.length) G.turns = shuffle(G.names.keys());
    const t = TALKS[G.ord.shift()], c = CAPS[G.n++ % 5], w = many ? G.turns.shift() : -1; save();
    // 캡슐이 떨어져 카드로 날아간다
    const a = m.getBoundingClientRect(), b = slip.getBoundingClientRect(), e = document.createElement("div"), x = a.left + a.width / 2 - 30, y = a.top + a.height * .84;
    e.className = "ghostcard"; e.style.cssText = `left:${x}px;top:${y}px;width:60px;height:60px;border-radius:50%;border:4px solid #2b0a14;background:linear-gradient(${c} 50%,#fffaf8 50%)`; document.body.append(e); tone(300, .15);
    const dx = b.left + b.width / 2 - x - 30, dy = b.top + b.height / 2 - y - 30;
    await anim(e, [{ transform: "translateY(-30px) scale(.4)" }, { transform: "translateY(16px)", offset: .3 }, { transform: `translate(${dx / 2}px,${Math.min(dy, 0) - 90}px) rotate(300deg)`, offset: .65 }, { transform: `translate(${dx}px,${dy}px) rotate(540deg) scale(1.3)` }], { duration: 800, easing: "ease-in-out" }); e.remove(); if (!slip.isConnected) return;
    slip.style.setProperty("--cap", c); slip.innerHTML = `${many ? `<b>${esc(G.names[w])}</b>` : ""}<div class="q">${esc(t)}</div>`; burstAt(slip, 24, { power: 13 }); tone(660, .15); tone(880, .3);
    anim(slip, [{ transform: "scale(.6) rotate(-5deg)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,1.7,.5,1)" });
    $("#again1").textContent = "또 뽑기"; busy = false;
  };
  $("#pull").onclick = $("#again1").onclick = pull; $("#more").onclick = () => home();
}

/* ───────── 새해 포춘쿠키 ───────── */
const COOKIE = `<svg class="cookie" viewBox="0 0 160 104" aria-hidden="true"><path d="M70 52l34 40-14 9-34-38z" fill="#fffaf8" stroke="#2b0a1433"/><path d="M8 60C6 26 42 6 80 6s74 20 72 54c-1 22-28 36-46 25-10-6-16-19-26-25-10 6-16 19-26 25C36 96 9 82 8 60z" fill="#f2b554"/><path d="M80 60c10 6 16 19 26 25 18 11 45-3 46-25 1-16-7-29-19-38 4 26-18 44-53 38z" fill="#d98f34"/><path d="M80 60C62 50 48 34 46 18" fill="none" stroke="#c57a26" stroke-width="4" stroke-linecap="round"/><path d="M20 50c2-14 10-23 20-29" fill="none" stroke="#ffdf9a" stroke-width="6" stroke-linecap="round"/></svg>`;
function cookie() {
  const many = G.names.length > 1, l = G.log[G.turn], last = G.turn === G.names.length - 1;
  $("#where").innerHTML = many ? pips(G.turn + 1, G.names.length) : "";
  if (!l) {
    app.innerHTML = `<section class="center"><h2>${many ? `${esc(G.names[G.turn])}, 마음이 가는 쿠키를 골라요` : "마음이 가는 쿠키를 골라요"}</h2><div class="jar">${Array.from({ length: 8 }, (_, i) => `<button style="--i:${i}" aria-label="${i + 1}번째 쿠키">${COOKIE}</button>`).join("")}</div></section>`;
    let busy = false;
    app.querySelectorAll(".jar button").forEach(b => b.onclick = async () => {
      if (busy) return; busy = true;
      for (let k = 0; k < 3; k++) { tick(1500 + k * 500, .06); await anim(b, [{ transform: "scale(1.15) rotate(-9deg)" }, { transform: "scale(1.2) rotate(9deg)" }, { transform: "scale(1.15)" }], { duration: 170 }); }
      if (!b.isConnected) return;
      if (!G.ord.length) G.ord = shuffle(FORTUNES.keys());
      G.log[G.turn] = { f: G.ord.shift(), m: 1 + Math.random() * 12 | 0, n: 1 + Math.random() * 99 | 0, i: Math.random() * LUCKY.length | 0 };
      tick(2600, .16); go("cookie"); burst(innerWidth / 2, innerHeight * .3, 36, { color: "#f2b554", power: 13 }); setTimeout(fanfare, 350);
    });
    return;
  }
  app.innerHTML = `<section class="center"><h2>${many ? `${esc(G.names[G.turn])}의 새해` : "나의 새해"}</h2><div class="crack">${COOKIE.replace('class="cookie"', 'class="cookie a"')}${COOKIE.replace('class="cookie"', 'class="cookie b"')}</div>
    <div class="paper">${FORTUNES[l.f]}</div><div class="lucky"><span>행운의 달 <b>${l.m}월</b></span><span>행운의 숫자 <b>${l.n}</b></span><span>행운의 물건 <b>${LUCKY[l.i]}</b></span></div>
    <div class="row"><button class="ghost ib" id="re" title="하나 더 깨기" aria-label="하나 더 깨기">${I.again}</button><button class="main" id="next">${last ? "새해 운세 모아보기" : `다음은 ${esc(G.names[G.turn + 1])}`}</button></div></section>`;
  $("#re").onclick = () => { tick(); G.log[G.turn] = null; go("cookie"); };
  $("#next").onclick = () => { tick(); if (last) go("cend"); else { G.turn++; go("cookie"); } };
}
function cend() {
  const many = G.names.length > 1, luck = l => `행운의 달 ${l.m}월, 숫자 ${l.n}, ${LUCKY[l.i]}`;
  app.innerHTML = `<section class="end">${endHead()}<div class="fates">${G.log.map((l, i) => `<div style="--i:${i}">${many ? `<h3>${esc(G.names[i])}</h3>` : ""}<div class="q">${FORTUNES[l.f]}</div>${luck(l)}</div>`).join("")}</div>${FOOT}</section>`;
  endWire(() => sheet([{ cells: G.log.map((l, i) => ({ n: many && G.names[i], t: `${l.m}월의 행운`, q: `행운의 숫자 ${l.n}, 행운의 물건 ${LUCKY[l.i]}`, m: FORTUNES[l.f] })) }]));
}
