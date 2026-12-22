"use strict";
/* 움직임과 효과. 기기에서 애니메이션을 꺼 두었으면 꺼진 채로 시작하고, 화면에서 켤 수 있다. */
const calmOS = matchMedia("(prefers-reduced-motion:reduce)").matches;
let motion = !calmOS, motionAsked = false;
try { const m = localStorage.getItem("year-cards-motion"); if (m) { motion = m === "on"; motionAsked = true; } } catch {}
const wait = ms => new Promise(r => setTimeout(r, ms));
function setMotion(on, keep = true) {
  motion = on; document.documentElement.classList.toggle("still", !on);
  const b = document.querySelector("#move"); b.textContent = on ? "움직임 켬" : "움직임 끔"; b.setAttribute("aria-pressed", on);
  if (keep) { motionAsked = true; try { localStorage.setItem("year-cards-motion", on ? "on" : "off"); } catch {} }
}
const anim = (el, frames, o) => motion && el ? el.animate(frames, { easing: "cubic-bezier(.2,.9,.3,1)", ...o }).finished.catch(() => {}) : Promise.resolve();

/* 색종이, 하트 */
const FX = { c: null, bits: [], on: false };
function burst(x, y, n = 40, { heart = false, power = 11, angle = -Math.PI / 2, spread = Math.PI * 2, color } = {}) {
  if (!motion) return;
  const c = FX.c ||= document.querySelector("#fx"), r = Math.min(devicePixelRatio || 1, 2);
  if (!FX.on) { c.width = innerWidth * r; c.height = innerHeight * r; }
  for (let i = 0; i < n; i++) {
    const a = angle + (Math.random() - .5) * spread, v = power * (.35 + Math.random() * .75);
    FX.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: heart ? 12 + Math.random() * 12 : 7 + Math.random() * 7, a: Math.random() * 6, va: (Math.random() - .5) * .3, life: 1, d: heart ? .017 : .007 + Math.random() * .005, heart, color: color || LINE[Math.random() * LINE.length | 0] });
  }
  if (FX.on) return; FX.on = true;
  let last = performance.now();
  const step = t => {
    const k = Math.min((t - last) / 16.7, 3), g = c.getContext("2d"); last = t;
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
    FX.bits = FX.bits.filter(b => (b.life -= b.d * k) > 0 && b.y < innerHeight + 40);
    for (const b of FX.bits) {
      b.vy += (b.heart ? -.05 : .24) * k; b.vx *= .985 ** k; b.vy *= .985 ** k; b.x += b.vx * k; b.y += b.vy * k; b.a += b.va * k;
      g.save(); g.translate(b.x, b.y); g.globalAlpha = Math.min(1, b.life * 3); g.fillStyle = b.color;
      if (b.heart) { const s = b.s; g.rotate(Math.sin(b.a) * .3); g.beginPath(); g.moveTo(0, s * .8); g.bezierCurveTo(-s * 1.4, -s * .2, -s * .6, -s, 0, -s * .3); g.bezierCurveTo(s * .6, -s, s * 1.4, -s * .2, 0, s * .8); g.fill(); }
      else { g.rotate(b.a); g.scale(1, Math.cos(b.a * 2.3)); g.fillRect(-b.s / 2, -b.s * .8, b.s, b.s * 1.6); }
      g.restore();
    }
    if (FX.bits.length) requestAnimationFrame(step); else { FX.on = false; g.clearRect(0, 0, innerWidth, innerHeight); }
  };
  requestAnimationFrame(step);
}
const burstAt = (el, n, o) => { const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, n, o); };
const cannons = () => { const h = innerHeight; burst(0, h * .75, 60, { angle: -1, spread: .8, power: 25 }); burst(innerWidth, h * .75, 60, { angle: -Math.PI + 1, spread: .8, power: 25 }); };

/* 한 자리에서 다른 자리로 커지며 옮겨 가기 */
function growFrom(el, from, ms = 380) {
  const t = el.getBoundingClientRect(); if (!t.width) return Promise.resolve();
  return anim(el, [{ transform: `translate(${from.left + from.width / 2 - t.left - t.width / 2}px,${from.top + from.height / 2 - t.top - t.height / 2}px) scale(${from.width / t.width}) rotate(-6deg)` }, { transform: "none" }], { duration: ms, easing: "cubic-bezier(.25,1.25,.4,1)" });
}
/* 고른 카드가 뒤집히며 자리로 날아가기 */
async function flyBack(src, from, to) {
  if (!motion || !to.width) return;
  const g = document.createElement("div"); g.className = "ghostcard flip"; g.innerHTML = `<span class="card"><img src="${src}" alt=""></span><span class="face back"></span>`;
  g.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.width}px`; document.body.append(g);
  const mv = `translate(${to.left + to.width / 2 - from.left - from.width / 2}px,${to.top + to.height / 2 - from.top - from.width / 2}px) scale(${to.width / from.width})`;
  await anim(g, [{ transform: "perspective(1400px) none" }, { transform: "perspective(1400px) translateY(-20px) scale(.72) rotateY(100deg)", offset: .45 }, { transform: `perspective(1400px) ${mv} rotateY(180deg)` }], { duration: 620, easing: "ease-in-out" });
  g.remove();
}

/* 소리: 다섯 음계 */
const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], note = v => 261.6 * 2 ** (NOTES[Math.round(Math.max(0, Math.min(100, v)) / 10)] / 12);
