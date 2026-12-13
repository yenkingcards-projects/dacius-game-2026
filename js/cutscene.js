// 150th-kill cutscene: a foe swaggers up and the hero finishes it with their own signature move. ~4.4 s, skippable.
// Each hero has a STYLE: punch (Dacius), clap (Twobeard), snipe (Wheresscuba), slash (Barnold), befriend (Thrillhouse, BBear).
import { text as itext } from './icons.js';
import { spr } from './sprites.js';
import { CH } from './characters.js';
import { sfx } from './audio.js';
import { consume } from './input.js';
import { rand, pick, TAU, clamp, lerp } from './util.js';

export const CUT_AT = 150;
const DUR = 4.4, WIND = 1.6, LUNGE = 1.9, HIT = 2.05, POP = 2.3;
const ease = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const STYLES = {
  dacius: { move: 'punch', bg: 'rgba(12,0,0,0.82)', glow: 'rgba(255,90,20,0.45)', floor: ['#2a0e08', '#5a2418'], pow: 'POW!', powCol: '#ff3a1a',
    cols: ['#ff5a2a', '#c8331f', '#ffcf4a', '#ff8a1a', '#6a1208', '#fff2a0', '#e8603a'], sub: '…and he is just getting warmed up' },
  twobeard: { move: 'clap', bg: 'rgba(0,6,18,0.84)', glow: 'rgba(60,140,255,0.45)', floor: ['#0e1a2a', '#2a4a7a'], pow: 'CLAP!', powCol: '#3a8aff',
    cols: ['#5ac8ff', '#3a7aff', '#ffffff', '#a0e0ff', '#1a3a8a', '#ffe08a'], sub: '…two beards, zero patience' },
  kenny: { move: 'snipe', bg: 'rgba(8,8,10,0.88)', glow: 'rgba(230,230,240,0.32)', floor: ['#18181c', '#4a4a56'], pow: 'NOSCOPE!', powCol: '#d8303a',
    cols: ['#ffffff', '#c8c8d0', '#5a5a66', '#d8303a', '#e8e8ee'], sub: '…the cats are still missing though' },
  barnold: { move: 'slash', bg: 'rgba(0,10,4,0.84)', glow: 'rgba(70,220,100,0.4)', floor: ['#0c1e10', '#2a6a3a'], pow: 'SHWING!', powCol: '#4ae86a',
    cols: ['#4ae86a', '#a0ff8a', '#ff4a3a', '#ffe08a', '#ffffff'], sub: '…and the mustache is OUT' },
  thrillhouse: { move: 'friend', bg: 'rgba(6,6,16,0.84)', glow: 'rgba(90,216,255,0.4)', floor: ['#14182a', '#4a5a7a'], pow: 'BONK!', powCol: '#5ad8ff',
    cols: ['#ff7ab0', '#5ad8ff', '#3ae07a', '#ffe08a', '#ffffff'], sub: '…and now they are best friends' },
  bbear: { move: 'friend', bg: 'rgba(16,10,2,0.82)', glow: 'rgba(255,160,40,0.45)', floor: ['#3a2a10', '#c8a050'], pow: 'HUG!', powCol: '#ff8a1a',
    cols: ['#ff8a1a', '#ffd23a', '#1a1a1a', '#ffffff', '#ff5ab0', '#3ac8ff'], sub: '…it just liked him too much to keep fighting' },
};
const sty = () => STYLES[CH.id] || STYLES.dacius;

export class Cutscene {
  constructor(G) { this.G = G; this.st = sty(); this.t = 0; this.parts = []; this.shake = 0; this.W = 640; this.H = 360; sfx.whoosh(); }

  layout() {
    const W = this.W, H = this.H, sc = H >= 340 ? 4 : 3, isc = sc + 3, gy = Math.round(H * 0.8);
    const ex = Math.round(W * 0.6), hitX = ex - 7 * isc - 29 * sc + 10, dx0 = Math.round(W * 0.3);
    return { W, H, sc, isc, gy, ex, hitX, dx0 };
  }
  update(dt) {
    const prev = this.t;
    this.t += dt * (this.t > HIT && this.t < POP ? 0.3 : 1); // hitstop after the punch lands
    if (this.t > 0.8 && this.t < DUR - 0.6 && (consume('act') || consume('dash'))) this.t = DUR - 0.6;
    const at = (x) => prev < x && this.t >= x;
    if (at(LUNGE - 0.1)) sfx.whoosh();
    if (at(HIT)) { const m = this.st.move; m === 'snipe' ? sfx.shoot() : m === 'clap' ? sfx.smash() : m === 'friend' ? sfx.heart() : sfx.punch(); this.shake = m === 'friend' ? 6 : 14; }
    if (at(POP)) { this.explode(); if (this.st.move === 'friend') sfx.relic(); else { sfx.boom(); sfx.kill(); } this.shake = this.st.move === 'friend' ? 0 : 10; }
    this.shake = Math.max(0, this.shake - dt * 30);
    const d = dt * (this.t < POP + 0.5 ? 0.45 : 1); // slow-mo debris
    for (const q of this.parts) {
      if (q.life <= 0) continue;
      q.life -= d; q.x += q.vx * d; q.y += q.vy * d; q.vy += q.g * d; q.vx *= 0.985; q.vy *= 0.985; q.rot += q.vr * d;
      const L = this.layout(); if (q.y > L.gy + 6 && q.vy > 0) { q.y = L.gy + 6; q.vy *= -0.35; q.vx *= 0.7; }
    }
    return this.t >= DUR;
  }
  explode() {
    const L = this.layout(), cx = L.ex, cy = L.gy - 8 * L.isc, COLS = this.st.cols;
    if (this.st.move === 'friend') { // hearts and sparkles, no gore: the foe becomes a friend
      for (let i = 0; i < 70; i++) { const a = rand(TAU), sp = rand(40, 220); this.parts.push({ x: cx + rand(-10, 10), y: cy + rand(-16, 16), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 140, g: 160, life: rand(0.8, 1.8), max: 1.8, size: rand(3, 7), color: pick(COLS), rot: 0, vr: 0, heart: i < 18 }); }
      return;
    }
    for (let i = 0; i < 190; i++) {
      const a = rand(TAU), s = rand(60, 460), chunk = i < 22;
      this.parts.push({
        x: cx + rand(-14, 14), y: cy + rand(-20, 20), vx: Math.cos(a) * s + 140, vy: Math.sin(a) * s - 120, g: chunk ? 520 : 280,
        life: rand(0.7, 1.7), max: 1.7, size: chunk ? rand(7, 13) : rand(2, 6), color: chunk ? pick(this.st.move === 'punch' ? ['#c8331f', '#6a1208', '#f0d8a0', '#d03a24'] : COLS) : pick(COLS),
        rot: rand(TAU), vr: rand(-12, 12), chunk,
      });
    }
  }
  draw(ctx, W, H) {
    this.W = W; this.H = H;
    const t = this.t, L = this.layout(), { sc, isc, gy, ex, dx0 } = L, st = this.st, mv = st.move;
    const hitX = mv === 'snipe' ? dx0 + 10 : mv === 'clap' ? L.hitX - 4 * sc : L.hitX;
    const fadeIn = ease(t / 0.35), fadeOut = 1 - ease((t - (DUR - 0.45)) / 0.45), K = Math.min(fadeIn, fadeOut);
    const sx = this.shake ? rand(-1, 1) * this.shake : 0, sy = this.shake ? rand(-1, 1) * this.shake : 0;
    // backdrop
    ctx.globalAlpha = K;
    ctx.fillStyle = st.bg; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, gy - 60, 10, W / 2, gy - 60, W * 0.6);
    g.addColorStop(0, st.glow); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // speed lines
    ctx.strokeStyle = 'rgba(255,200,140,0.18)'; ctx.lineWidth = 2; ctx.beginPath();
    if (t < HIT) for (let i = 0; i < 14; i++) { const y = rand(H * 0.15, H * 0.85), x = rand(W); ctx.moveTo(x, y); ctx.lineTo(x - rand(30, 90), y); }
    else if (t < POP + 0.7) {
      ctx.strokeStyle = `rgba(255,230,160,${0.5 * (1 - (t - HIT) / (POP + 0.7 - HIT))})`;
      const ix = mv === 'snipe' ? ex : hitX + 29 * sc, iy = gy - 22 * sc;
      for (let i = 0; i < 26; i++) { const a = rand(TAU), r0 = rand(30, 60); ctx.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0); ctx.lineTo(ix + Math.cos(a) * W, iy + Math.sin(a) * W); }
    }
    ctx.stroke();
    // floor
    ctx.fillStyle = st.floor[0]; ctx.fillRect(0, gy, W, H - gy); ctx.fillStyle = st.floor[1]; ctx.fillRect(0, gy, W, 2);
    ctx.save(); ctx.translate(sx, sy);
    // demon
    if (t < POP || mv === 'friend') {
      let x, fr = 0, flash = false;
      if (t < 0.3) x = W + 80;
      else if (t < 1.5) { x = lerp(W + 80, ex, (t - 0.3) / 1.2); fr = Math.floor(t / 0.14) % 2; }
      else if (t < HIT) x = ex;
      else if (mv === 'friend' && t >= POP) { x = ex + (t - POP) * 150; fr = Math.floor(t / 0.12) % 2; }
      else { x = ex + (t - HIT) * 120; flash = Math.floor(t * 30) % 2 === 0; }
      const bob = t >= 1.5 && t < HIT ? Math.abs(Math.sin(t * 9)) * -4 : mv === 'friend' && t >= POP ? -Math.abs(Math.sin(t * 10)) * 10 : 0;
      if (mv === 'slash' && t >= HIT) { // sliced in two: halves slide apart
        const k = ease((t - HIT) / (POP - HIT)), o = k * 6 * isc;
        ctx.save(); ctx.beginPath(); ctx.rect(x - 40 * isc, 0, 80 * isc, gy - 9 * isc); ctx.clip(); spr(ctx, 'imp', x + o, gy - o * 0.4, 0, true, flash, isc); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.rect(x - 40 * isc, gy - 9 * isc, 80 * isc, 40 * isc); ctx.clip(); spr(ctx, 'imp', x - o * 0.3, gy, 0, true, flash, isc); ctx.restore();
      } else {
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(x, gy, 7 * isc, 2 * isc, 0, 0, TAU); ctx.fill();
      spr(ctx, 'imp', x, gy + bob, fr, mv !== 'friend' || t < POP, flash, isc);
      if (mv === 'friend' && t >= POP) { ctx.font = `${8 * sc}px sans-serif`; ctx.textAlign = 'center'; itext(ctx, '💖', x, gy - 18 * isc + bob); }
      }
      if (t > 1.5 && t < HIT) { ctx.font = `bold ${10 * sc}px Bungee, Impact, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe23a'; itext(ctx, '?!', x + 6 * isc, gy - 16 * isc); }
    }
    // dacius
    let dx = dx0;
    if (mv === 'snipe') dx = dx0 - (t >= WIND && t < POP + 0.4 ? 6 * ease((t - WIND) / 0.3) : 0);
    else if (t >= WIND && t < LUNGE) dx = dx0 - 16 * ease((t - WIND) / (LUNGE - WIND));
    else if (t >= LUNGE && t < HIT) dx = lerp(dx0 - 16, hitX, ease((t - LUNGE) / (HIT - LUNGE)));
    else if (t >= HIT) dx = lerp(hitX, dx0 + 20, ease((t - POP - 0.4) / 1.2));
    const lean = mv === 'snipe' ? 0 : t >= WIND && t < LUNGE ? -0.08 : t >= LUNGE && t < POP + 0.3 ? 0.1 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(dx, gy, 9 * sc, 2.5 * sc, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(dx, gy); ctx.rotate(lean);
    const breathe = t < WIND ? Math.round(Math.sin(t * 6) * 1.5) : 0;
    spr(ctx, 'dacius', 0, breathe, 0, false, false, sc);
    if (t >= LUNGE - 0.05 && t < POP + 0.8) this.move(ctx, t, sc, mv);
    ctx.restore();
    // debris
    ctx.globalCompositeOperation = 'lighter';
    for (const q of this.parts) {
      if (q.life <= 0 || q.chunk) continue;
      ctx.globalAlpha = K * clamp(q.life / 0.6, 0, 1); ctx.fillStyle = q.color;
      if (q.heart) { ctx.font = `${q.size * 3}px sans-serif`; ctx.textAlign = 'center'; itext(ctx, '💗', q.x, q.y); } else ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const q of this.parts) {
      if (q.life <= 0 || !q.chunk) continue;
      ctx.globalAlpha = K * clamp(q.life / 0.5, 0, 1);
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillStyle = '#140404'; ctx.fillRect(-q.size / 2 - 1, -q.size / 2 - 1, q.size + 2, q.size + 2); ctx.fillStyle = q.color; ctx.fillRect(-q.size / 2, -q.size / 2, q.size, q.size); ctx.restore();
    }
    ctx.globalAlpha = K;
    // shockwave
    if (t >= POP && t < POP + 0.6) {
      const k = (t - POP) / 0.6; ctx.strokeStyle = `rgba(255,220,120,${1 - k})`; ctx.lineWidth = 6 * (1 - k) + 1;
      ctx.beginPath(); ctx.ellipse(ex, gy - 8 * isc, 20 + k * 160, 10 + k * 90, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    // POW!
    if (t >= HIT && t < POP + 0.7) {
      const k = (t - HIT) / 0.12, s = k < 1 ? 0.4 + k * 0.9 : 1.3 - Math.min(0.3, (k - 1) * 0.05);
      const big = st.pow.length > 5 ? 0.62 : 1;
      ctx.save(); ctx.translate(mv === 'snipe' ? ex : hitX + 34 * sc, gy - 34 * sc); ctx.rotate(-0.18); ctx.scale(s, s);
      star(ctx, 0, 0, 14, 26 * sc / 4 * 2.2 * (big < 1 ? 1.3 : 1), 15 * sc / 4 * 2.2, '#fff2a0', '#140404');
      ctx.font = `${Math.round(16 * sc * big)}px Bungee, Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 6; ctx.strokeStyle = '#140404'; ctx.strokeText(st.pow, 0, 2); ctx.fillStyle = st.powCol; itext(ctx, st.pow, 0, 2);
      ctx.restore(); ctx.textBaseline = 'alphabetic';
    }
    // impact flash
    if (t >= HIT && t < HIT + 0.07) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(0, 0, W, H); }
    // title
    if (t > POP + 0.25) {
      const k = ease((t - POP - 0.25) / 0.35);
      ctx.save(); ctx.translate(W / 2 + (1 - k) * -W * 0.5, H * 0.3); ctx.textAlign = 'center';
      ctx.font = `${Math.round(H / 11)}px Bungee, Impact, sans-serif`; ctx.lineWidth = 6; ctx.strokeStyle = '#140404';
      const ttl = `${CUT_AT} ${(CH.words.foe.many || 'demons').toUpperCase()} ${mv === 'friend' ? 'BEFRIENDED' : 'SLAIN'}`;
      ctx.strokeText(ttl, 0, 0); ctx.fillStyle = '#ffcf4a'; itext(ctx, ttl, 0, 0);
      ctx.font = `bold ${Math.round(H / 26)}px Rubik, sans-serif`; ctx.lineWidth = 4; ctx.strokeText(st.sub, 0, H / 17); ctx.fillStyle = '#fff'; itext(ctx, st.sub, 0, H / 17);
      ctx.restore();
    }
    // letterbox
    ctx.globalAlpha = 1;
    const bh = Math.round(H * 0.12 * K);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
    if (bh > 10 && t > 0.8 && t < DUR - 0.6) { ctx.fillStyle = '#ffffff66'; ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'right'; itext(ctx, 'SPACE / ✋ skip', W - 10, H - bh / 2 + 3); }
  }
}
// The hero's finishing move, drawn in hero-local space (origin at the feet). k = 0→1 wind-up into the hit.
Cutscene.prototype.move = function (ctx, t, sc, mv) {
  const lk = CH.look, k = t < HIT ? ease((t - LUNGE + 0.05) / (HIT - LUNGE + 0.05)) : t < POP + 0.4 ? 1 : 1 - ease((t - POP - 0.4) / 0.4);
  const shx = 6 * sc, shy = -22 * sc, ink = '#140404';
  const box = (x, y, w, h, c) => { ctx.fillStyle = ink; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const arm = (len, y = shy) => { box(shx, y - 3 * sc, len, 6 * sc, lk.a); ctx.fillStyle = lk.aHi; ctx.fillRect(shx, y - 3 * sc, len, sc); };
  const fist = (x, y) => { box(x, y - 4 * sc, 7 * sc, 8 * sc, lk.a); ctx.fillStyle = lk.aHi; ctx.fillRect(x, y - 4 * sc, 7 * sc, 2 * sc); ctx.fillStyle = lk.t; ctx.fillRect(x + 5 * sc, y - 4 * sc, 2 * sc, 8 * sc); };
  const lines = (fx, y) => { if (t >= LUNGE && t < HIT + 0.1) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx - 4 * sc, y + i * 3 * sc); ctx.lineTo(fx - 16 * sc, y + i * 3 * sc); } ctx.stroke(); } };
  if (mv === 'punch') { const len = 16 * sc * k; arm(len); fist(shx + len, shy); lines(shx + len, shy); }
  else if (mv === 'clap') { // two hands swing together in front, then a blue shock ring
    const sp = (1 - k) * 12 * sc, cx = shx + 14 * sc;
    arm(12 * sc, shy - sp * 0.6); arm(12 * sc, shy + sp * 0.6);
    fist(cx, shy - sp); fist(cx, shy + sp);
    if (t >= HIT && t < POP + 0.6) { const q = (t - HIT) / (POP + 0.6 - HIT); ctx.strokeStyle = `rgba(120,200,255,${1 - q})`; ctx.lineWidth = 5 * (1 - q) + 1; for (const r of [1, 0.6]) { ctx.beginPath(); ctx.ellipse(cx + 4 * sc, shy, (10 + q * 90 * r) * sc / 2, (8 + q * 70 * r) * sc / 2, 0, 0, TAU); ctx.stroke(); } }
  } else if (mv === 'snipe') { // shoulders a long rifle, red laser dot, tracer on the hit
    const rx = shx - 4 * sc, ry = shy + 2 * sc, len = 30 * sc;
    box(rx, ry - 2 * sc, len, 3 * sc, '#2a2a30'); box(rx + 8 * sc, ry - 5 * sc, 8 * sc, 2 * sc, '#5a5a66'); box(rx - 6 * sc, ry - 1 * sc, 8 * sc, 4 * sc, '#6a4a2a');
    arm(10 * sc, ry + sc); fist(shx + 10 * sc, ry + 2 * sc);
    const L = this.layout(), tx = L.ex - (rx + len) - L.dx0, ty = -8 * L.isc - ry - 4 * sc;
    if (t < HIT) { ctx.strokeStyle = 'rgba(255,40,40,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(rx + len, ry); ctx.lineTo(rx + len + tx, ry + ty); ctx.stroke(); ctx.fillStyle = '#ff2a2a'; ctx.fillRect(rx + len + tx - 3, ry + ty - 3, 6, 6); }
    else if (t < HIT + 0.15) { ctx.strokeStyle = '#fff2a0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(rx + len, ry); ctx.lineTo(rx + len + tx, ry + ty); ctx.stroke(); box(rx + len, ry - 4 * sc, 5 * sc, 6 * sc, '#ffe08a'); }
  } else if (mv === 'slash') { // laser sword sweeps high to low, trail fades green → red
    const a0 = -2.2, a1 = 0.9, a = t < HIT ? lerp(a0, a1, k) : a1, cx = shx + 2 * sc, cy = shy, bl = 26 * sc;
    if (t >= LUNGE && t < POP + 0.3) { ctx.lineCap = 'round'; for (let i = 0; i < 10; i++) { const aa = lerp(a0, a, i / 9); ctx.strokeStyle = `hsla(${120 - i * 12},90%,60%,${0.08 + i * 0.05})`; ctx.lineWidth = 6 * sc; ctx.beginPath(); ctx.arc(cx, cy, bl * 0.75, aa - 0.05, aa + 0.05); ctx.stroke(); } ctx.lineCap = 'butt'; }
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); box(0, -1.5 * sc, 5 * sc, 3 * sc, '#8a9a8a');
    ctx.fillStyle = '#4ae86a'; ctx.shadowColor = '#4ae86a'; ctx.shadowBlur = 12; ctx.fillRect(5 * sc, -sc, bl, 2 * sc); ctx.fillStyle = '#eaffea'; ctx.fillRect(5 * sc, -sc / 2, bl, sc); ctx.shadowBlur = 0; ctx.restore();
    fist(cx - 3 * sc, cy);
  } else { // friend: a gem staff bonks down overhead
    const a = t < HIT ? lerp(-2.6, -0.2, k) : -0.2, cx = shx, cy = shy - 2 * sc, bl = 22 * sc;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); box(0, -sc, bl, 2 * sc, '#c8ccd4');
    ctx.fillStyle = lk.core || '#3ae07a'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(bl + 3 * sc, 0, 3.5 * sc, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; ctx.restore();
    fist(cx - 3 * sc, cy);
  }
};
function star(ctx, x, y, n, ro, ri, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, r = i % 2 ? ri : ro; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = stroke; ctx.stroke();
}
