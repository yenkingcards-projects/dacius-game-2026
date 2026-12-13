// Short talking cutscenes: entering hell, the first duck-thief brute, and the David C CD.
// Each is skippable and drawn over the paused game, same as the 150-kill punch scene.
import { text as itext } from './icons.js';
import { spr, S } from './sprites.js';
import { sfx } from './audio.js';
import { CH } from './characters.js';
import { consume } from './input.js';
import { rand, pick, TAU, clamp, lerp } from './util.js';

const ease = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const HD = 'Bungee, Impact, sans-serif';

class Scene {
  constructor(dur) { this.t = 0; this.dur = dur; this.shake = 0; this.parts = []; this.W = 640; this.H = 360; }
  update(dt) {
    const prev = this.t; this.t += dt;
    if (this.t > 0.6 && this.t < this.dur - 0.5 && (consume('act') || consume('dash'))) { this.t = this.dur - 0.5; this.skipped = true; }
    this.tick(prev, this.t, dt);
    this.shake = Math.max(0, this.shake - dt * 30);
    for (const q of this.parts) { if (q.life <= 0) continue; q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt; }
    return this.t >= this.dur;
  }
  tick() {}
  get sc() { return this.H >= 340 ? 4 : 3; }
  get gy() { return Math.round(this.H * 0.8); }
  K() { return Math.min(ease(this.t / 0.35), 1 - ease((this.t - (this.dur - 0.45)) / 0.45)); }
  begin(ctx, W, H, bg, glow) {
    this.W = W; this.H = H;
    ctx.globalAlpha = this.K();
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, this.gy - 70, 10, W / 2, this.gy - 70, W * 0.6);
    g.addColorStop(0, glow); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  floor(ctx, a, b) { const { W, H, gy } = this; ctx.fillStyle = a; ctx.fillRect(0, gy, W, H - gy); ctx.fillStyle = b; ctx.fillRect(0, gy, W, 2); }
  shaken(ctx) { ctx.save(); if (this.shake) ctx.translate(rand(-1, 1) * this.shake, rand(-1, 1) * this.shake); }
  shadow(ctx, x, rx) { ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(x, this.gy, rx, rx * 0.28, 0, 0, TAU); ctx.fill(); }
  sparks(ctx) {
    ctx.globalCompositeOperation = 'lighter';
    for (const q of this.parts) { if (q.life <= 0) continue; ctx.globalAlpha = this.K() * clamp(q.life / 0.5, 0, 1); ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, q.s, q.s); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = this.K();
  }
  // speech bubble with typewriter text above (x, y); shakeAmt jitters each letter
  bubble(ctx, x, y, text, t0, cps = 22, shakeAmt = 0, col = '#140404') {
    if (this.t < t0) return;
    const n = Math.min(text.length, Math.floor((this.t - t0) * cps) + 1), shown = text.slice(0, n);
    const fs = Math.round(this.H / 17); ctx.font = `${fs}px ${HD}`;
    const maxW = Math.min(this.W * 0.62, 420), lines = wrap(ctx, text, maxW);
    const lw = Math.max(...lines.map((l) => ctx.measureText(l).width)), pad = fs * 0.6, lh = fs * 1.2;
    const bw = lw + pad * 2, bh = lines.length * lh + pad * 1.4;
    const bx = clamp(x - bw * 0.3, 10, this.W - bw - 10), by = Math.max(this.H * 0.12 + 6, y - bh - 14); // never under the letterbox
    const pop = ease((this.t - t0) / 0.15), s = 0.6 + pop * 0.4;
    ctx.save(); ctx.translate(bx + bw * 0.3, by + bh); ctx.scale(s, s); ctx.translate(-(bx + bw * 0.3), -(by + bh));
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#140404'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.moveTo(x - 8, by + bh - 1); ctx.lineTo(x - 2, y - 2); ctx.lineTo(x + 10, by + bh - 1);
    ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 6, by + bh - 4, 14, 4);
    ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    let left = n;
    lines.forEach((l, i) => {
      const part = l.slice(0, Math.max(0, left)); left -= l.length + 1;
      let cx = bx + pad;
      for (const ch of part) {
        const j = shakeAmt ? rand(-shakeAmt, shakeAmt) : 0;
        itext(ctx, ch, cx + j, by + pad * 0.7 + i * lh + j); cx += ctx.measureText(ch).width;
      }
    });
    ctx.restore(); ctx.textBaseline = 'alphabetic';
    return shown;
  }
  title(ctx, t0, big, small, col = '#ffcf4a') {
    if (this.t < t0) return;
    const k = ease((this.t - t0) / 0.35), { W, H } = this;
    ctx.save(); ctx.translate(W / 2, H * 0.24); ctx.scale(0.6 + k * 0.4, 0.6 + k * 0.4); ctx.globalAlpha = this.K() * k; ctx.textAlign = 'center';
    ctx.font = `${Math.round(H / 12)}px ${HD}`; ctx.lineWidth = 6; ctx.strokeStyle = '#140404'; ctx.strokeText(big, 0, 0); ctx.fillStyle = col; itext(ctx, big, 0, 0);
    if (small) { ctx.font = `bold ${Math.round(H / 26)}px Rubik, sans-serif`; ctx.lineWidth = 4; ctx.strokeText(small, 0, H / 16); ctx.fillStyle = '#fff'; itext(ctx, small, 0, H / 16); }
    ctx.restore();
  }
  end(ctx) {
    const { W, H } = this, K = this.K(); ctx.globalAlpha = 1;
    const bh = Math.round(H * 0.12 * K); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
    if (bh > 10 && this.t > 0.6 && this.t < this.dur - 0.5) { ctx.fillStyle = '#ffffff66'; ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'right'; itext(ctx, 'SPACE / ✋ skip', W - 10, H - bh / 2 + 3); }
  }
  // Dacius with the head drawn separately so it can nod
  dacius(ctx, x, y, sc, { frame = 0, flip = false, nod = 0, phones = false } = {}) {
    const s = S.dacius, img = s.f[frame % s.f.length][flip ? 1 : 0], w = s.w * sc, h = s.h * sc, x0 = Math.round(x - w / 2), y0 = Math.round(y - h), cut = 18;
    ctx.drawImage(img, 0, cut, s.w, s.h - cut, x0, y0 + cut * sc, w, (s.h - cut) * sc);
    ctx.drawImage(img, 0, 0, s.w, cut, x0, y0 + nod, w, cut * sc);
    if (phones) {
      const hx = x, hy = y0 + nod + 10 * sc;
      ctx.lineWidth = 2 * sc; ctx.strokeStyle = '#140404'; ctx.beginPath(); ctx.arc(hx, hy, 9 * sc, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.lineWidth = sc; ctx.strokeStyle = '#3a3a48'; ctx.stroke();
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#140404'; ctx.fillRect(hx + sx * 8.5 * sc - 2.5 * sc, hy - 3 * sc, 5 * sc, 7 * sc);
        ctx.fillStyle = '#2a7aff'; ctx.fillRect(hx + sx * 8.5 * sc - 1.5 * sc, hy - 2 * sc, 3 * sc, 5 * sc);
        ctx.fillStyle = '#7ad8ff'; ctx.fillRect(hx + sx * 8.5 * sc - 1.5 * sc, hy - 2 * sc, 3 * sc, sc);
      }
    }
  }
  spark(x, y, c, vy = -60) { this.parts.push({ x, y, vx: rand(-20, 20), vy: vy * rand(0.6, 1.4), life: rand(0.6, 1.4), s: rand(1.5, 3.5), c }); }
}
function wrap(ctx, text, maxW) {
  const out = []; let cur = '';
  for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}

// ── Entering hell: "Ah… ah… here we go again." ──
export class HellCut extends Scene {
  constructor() { super(5.6); this.stopX = 0; }
  tick(a, b) {
    const at = (x) => a < x && b >= x;
    if (at(0.05)) sfx.whoosh();
    if (at(3.15)) { sfx.punch(); this.shake = 9; }
    if (Math.random() < 0.5) this.spark(rand(this.W), this.gy + rand(0, 20), pick(['#ffcf4a', '#ff6a1a', '#ff3a1a']), -50);
  }
  draw(ctx, W, H) {
    this.begin(ctx, W, H, 'rgba(14,0,0,0.9)', 'rgba(255,70,10,0.55)');
    const { t, sc, gy } = this;
    // hellgate behind
    const gx = W * 0.72, gw = 70 * sc / 4 * 2, gh = 110 * sc / 4 * 2;
    ctx.fillStyle = '#2a0a06'; ctx.fillRect(gx - gw / 2 - 10, gy - gh - 10, gw + 20, gh + 10);
    const pg = ctx.createLinearGradient(0, gy - gh, 0, gy); pg.addColorStop(0, '#ffcf4a'); pg.addColorStop(0.5, '#ff5a1a'); pg.addColorStop(1, '#6a0a04');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.moveTo(gx - gw / 2, gy); ctx.lineTo(gx - gw / 2, gy - gh + gw / 2); ctx.arc(gx, gy - gh + gw / 2, gw / 2, Math.PI, 0); ctx.lineTo(gx + gw / 2, gy); ctx.fill();
    ctx.globalAlpha = this.K() * (0.5 + Math.sin(t * 8) * 0.2); ctx.fillStyle = '#fff2a0'; ctx.fillRect(gx - gw * 0.18, gy - gh * 0.7, gw * 0.36, gh * 0.7); ctx.globalAlpha = this.K();
    ctx.font = `${Math.round(H / 22)}px ${HD}`; ctx.textAlign = 'center'; ctx.fillStyle = '#140404'; itext(ctx, 'HELL', gx, gy - gh - 18);
    this.floor(ctx, '#2a0e08', '#5a2418');
    this.sparks(ctx);
    this.shaken(ctx);
    // Dacius strolls out of the portal toward camera-left, then turns
    const x1 = W * 0.36;
    let x = x1, frame = 0, flip = true, nod = 0;
    if (t < 1.6) { x = lerp(gx, x1, ease(t / 1.6)); frame = Math.floor(t / 0.13) % 2; }
    else flip = false;
    if (t > 1.7 && t < 3.0) nod = Math.round(Math.max(0, Math.sin((t - 1.7) * 5)) * sc * 1.5); // heavy sigh
    const jump = t > 3.1 && t < 3.5 ? -Math.sin((t - 3.1) / 0.4 * Math.PI) * 10 * sc : 0;
    this.shadow(ctx, x, 9 * sc);
    this.dacius(ctx, x, gy + jump, sc, { frame, flip, nod });
    if (t > 3.15 && t < 4.6) { // fists of fury
      for (let i = 0; i < 2; i++) this.spark(x + rand(-12, 12) * sc / 2, gy - 28 * sc + jump, pick(['#ffcf4a', '#ff5a1a']), -120);
      if (t < 3.4) { ctx.strokeStyle = `rgba(255,220,120,${1 - (t - 3.15) / 0.25})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, gy - 4, 20 + (t - 3.15) * 400, 8 + (t - 3.15) * 120, 0, 0, TAU); ctx.stroke(); }
    }
    ctx.restore();
    const by = gy - 38 * sc;
    if (t < 3.1) this.bubble(ctx, x + 4 * sc, by, 'Ahh… ahh… here we go again.', 1.75, 18);
    else this.bubble(ctx, x + 4 * sc, by + jump, 'Time to get FIRED UP and bring my ducks home!', 3.15, 26, 0.6, '#b8241a');
    this.end(ctx);
  }
}

// ── First thief brute: each hero gets their own two lines. title/short name the thief; sub uses the hero's collectible ──
export const THIEF = {
  dacius: { col: '#b8241a', title: 'DUCK THIEF BRUTE', say: ['HEY! Those are MY golden ducks!', 'Okay. Now I am FIRED UP!'] },
  twobeard: { col: '#1a4ab8', title: 'FISH THIEF OGRE', say: ['Is that... a bag of my FISH?', 'Both beards agree. Give. Them. BACK.'] },
  kenny: { col: '#140404', title: 'TOY THIEF MECH', say: ['Wait. Those are my cats\' toys.', 'No respawns for you, buddy. Hand them over.'] },
  barnold: { col: '#1a7a34', title: 'FOOTBALL THIEF GOBLIN', say: ['Those footballs are for the kids!', 'Lord, give me strength. And a good tackle.'] },
  thrillhouse: { col: '#3a3a5a', title: 'BOOK THIEF ZOMBIE', say: ['Excuse me. Those are LIBRARY books.', 'And they are very, very overdue.'] },
  bbear: { col: '#c0560a', title: 'CATERPILLAR THIEF BEAR', say: ['Oh no, the caterpillars! Are they okay?', 'Let\'s talk it out. Then I\'m taking them home.'] },
};
export const thiefOf = () => THIEF[CH.id] || THIEF.dacius;
export class BruteCut extends Scene {
  constructor() { super(6.6); this.T = thiefOf(); }
  tick(a, b) {
    const at = (x) => a < x && b >= x;
    for (const s of [0.5, 0.95, 1.4, 1.85]) if (at(s)) { sfx.smash(); this.shake = 6; }
    if (at(2.9)) { sfx.roar(); this.shake = 16; }
    if (at(4.0)) sfx.punch();
    if (b > 4.0 && b < 5.0 && Math.random() < 0.4) this.spark(this.W * 0.27 + rand(-20, 20), this.gy - 30 * this.sc, pick([CH.color, '#ffcf4a', '#ffffff']), -90);
  }
  draw(ctx, W, H) {
    this.begin(ctx, W, H, 'rgba(12,0,0,0.88)', 'rgba(255,40,10,0.35)');
    const { t, sc, gy, T } = this, bsc = sc + 1;
    this.floor(ctx, '#2a0e08', '#5a2418');
    this.sparks(ctx);
    this.shaken(ctx);
    // the thief stomps in carrying 3 of your things
    const bx = t < 2.0 ? lerp(W + 30 * bsc, W * 0.66, ease(t / 2.0)) : W * 0.66 + (t > 2.9 && t < 3.3 ? rand(-3, 3) : 0);
    const step = t < 2.0 ? Math.floor(t / 0.45) % 2 : 0;
    this.shadow(ctx, bx, 14 * bsc);
    spr(ctx, 'brute', bx, gy, step, true, t > 2.9 && t < 3.0, bsc);
    for (let k = 0; k < 3; k++) spr(ctx, 'duck', bx + (k - 1) * 9 * bsc / 2, gy - 33 * bsc - Math.abs(Math.sin(t * 6 + k)) * 6, 0, k === 1, false, sc - 1);
    // the hero: jolts at the sight, gets pushed back by the roar, then hops up ready to go
    const dx = W * 0.27, jolt = t > 1.25 && t < 1.55 ? -Math.sin((t - 1.25) / 0.3 * Math.PI) * 8 * sc : 0;
    const hop = t > 4.0 && t < 4.4 ? -Math.sin((t - 4.0) / 0.4 * Math.PI) * 9 * sc : 0, push = t > 2.9 ? -Math.min(0.4, t - 2.9) * 30 : 0;
    this.shadow(ctx, dx + push, 9 * sc);
    this.dacius(ctx, dx + push, gy + jolt + hop, sc, {});
    if (t > 1.25 && t < 1.9) { ctx.font = `${12 * sc}px ${HD}`; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#140404'; ctx.strokeText('!!', dx, gy - 40 * sc + jolt); ctx.fillStyle = '#ffe23a'; itext(ctx, '!!', dx, gy - 40 * sc + jolt); }
    ctx.restore();
    if (t >= 1.5 && t < 2.9) this.bubble(ctx, dx + 4 * sc, gy - 38 * sc, T.say[0], 1.5, 32);
    if (t >= 4.0) this.bubble(ctx, dx + push + 4 * sc, gy - 38 * sc + hop, T.say[1], 4.0, 30, 0.5, T.col);
    if (t >= 2.9 && t < 2.97) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(0, 0, W, H); }
    if (t < 3.95) this.title(ctx, 2.95, T.title, `It has 3 of your ${CH.words.collect.many}`, '#ff5a3a');
    this.end(ctx);
  }
}

// ── David C CD: Dacius vibes, then the bass drop wipes the map ──
export class CdCut extends Scene {
  constructor() { super(6.0); this.beat = -1; }
  tick(a, b) {
    const at = (x) => a < x && b >= x;
    if (at(0.3)) sfx.groove();
    if (at(4.6)) { sfx.boom(); sfx.chord(); this.shake = 18; }
    if (b > 0.6 && b < 4.6 && Math.random() < 0.12) this.spark(this.W * 0.42 + rand(-40, 40), this.gy - 40 * this.sc, pick(['#7ad8ff', '#c08aff', '#ffcf4a']), -40);
  }
  draw(ctx, W, H) {
    this.begin(ctx, W, H, 'rgba(6,2,16,0.9)', 'rgba(120,80,255,0.45)');
    const { t, sc, gy } = this;
    // stage lights
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const a = Math.sin(t * 1.6 + i * 2.1) * 0.5, lx = W * (0.2 + i * 0.3);
      ctx.fillStyle = ['rgba(255,60,160,0.12)', 'rgba(80,160,255,0.12)', 'rgba(255,200,60,0.12)'][i];
      ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx + Math.tan(a) * gy - 50, gy); ctx.lineTo(lx + Math.tan(a) * gy + 50, gy); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = this.K();
    this.floor(ctx, '#140a24', '#3a2a5a');
    this.sparks(ctx);
    this.shaken(ctx);
    const beat = (t - 0.3) * 2.2, onBeat = t > 0.5 && t < 4.6;
    const nod = onBeat ? Math.round(Math.pow(Math.abs(Math.sin(beat * Math.PI)), 3) * 2.5 * sc) : 0;
    const dx = W * 0.4;
    this.shadow(ctx, dx, 9 * sc);
    this.dacius(ctx, dx, gy + (onBeat ? Math.round(nod * 0.25) : 0), sc, { nod, phones: true });
    // floating notes
    if (onBeat) { ctx.font = `bold ${6 * sc}px Rubik, sans-serif`; ctx.textAlign = 'center'; for (let i = 0; i < 4; i++) { const k = (t * 0.6 + i / 4) % 1; ctx.globalAlpha = this.K() * (1 - k); ctx.fillStyle = ['#7ad8ff', '#c08aff', '#ffcf4a', '#ff7ab0'][i]; itext(ctx, '♪♫♬♩'[i], dx + Math.sin(k * 6 + i) * 18 * sc / 2 + (i - 1.5) * 10, gy - 40 * sc - k * 50); } ctx.globalAlpha = this.K(); }
    // the CD, spinning
    const cx = W * 0.66, cy = gy - 26 * sc, r = 17 * sc;
    const ps = ease(t / 0.6);
    ctx.save(); ctx.translate(cx, cy + (1 - ps) * 40); ctx.rotate(t * 6);
    const g = ctx.createConicGradient ? ctx.createConicGradient(0, 0, 0) : null;
    if (g) { ['#d8d8e0', '#ff9ad0', '#9ae0ff', '#fff2a0', '#c0a0ff', '#d8d8e0'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c)); ctx.fillStyle = g; } else ctx.fillStyle = '#d0d0e0';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#140404'; ctx.stroke();
    ctx.fillStyle = '#140a24'; ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `${Math.round(r * 0.3)}px ${HD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; itext(ctx, 'DAVID C', 0, -r * 0.27);
    ctx.fillStyle = '#d8d8e0'; ctx.beginPath(); ctx.arc(0, 0, r * 0.12, 0, TAU); ctx.fill(); ctx.textBaseline = 'alphabetic';
    ctx.restore();
    ctx.restore();
    if (t > 3.0 && t < 4.6) this.bubble(ctx, dx + 4 * sc, gy - 40 * sc - nod, '…oh yeah. This one slaps.', 3.0, 20);
    // bass drop shockwave
    if (t >= 4.6) {
      const k = (t - 4.6) / 0.9;
      if (k < 0.12) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(0, 0, W, H); }
      ctx.strokeStyle = `rgba(160,220,255,${Math.max(0, 1 - k)})`; ctx.lineWidth = 10 * (1 - Math.min(1, k)) + 1;
      ctx.beginPath(); ctx.ellipse(dx, gy - 20 * sc, 20 + k * W, 10 + k * H * 0.6, 0, 0, TAU); ctx.stroke();
    }
    if (t > 0.6 && t < 4.6) { // now-playing tag under the disc
      ctx.globalAlpha = this.K() * ease((t - 0.6) / 0.3); ctx.textAlign = 'center';
      ctx.font = `bold ${Math.round(H / 30)}px Rubik, sans-serif`; ctx.lineWidth = 4; ctx.strokeStyle = '#140404';
      ctx.strokeText('▶ NOW PLAYING: DAVID C', cx, cy + r + H / 18); ctx.fillStyle = '#7ad8ff'; itext(ctx, '▶ NOW PLAYING: DAVID C', cx, cy + r + H / 18);
      ctx.globalAlpha = this.K();
    }
    this.title(ctx, 4.65, 'THE DROP', 'David C just hit every demon in hell', '#fff2a0');
    this.end(ctx);
  }
}

// ── Barnold's last boss: Emperor Palpatax comes back from somewhere (plays before the fight) ──
const jag = (ctx, x0, y0, x1, y1, c, w) => {
  ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0);
  for (let i = 1; i <= 6; i++) { const k = i / 6, j = i < 6 ? rand(-10, 10) : 0; ctx.lineTo(lerp(x0, x1, k) + j, lerp(y0, y1, k) + j); }
  ctx.stroke();
};
export class EmperorCut extends Scene {
  constructor() { super(8.2); }
  tick(a, b) {
    const at = (x) => a < x && b >= x;
    for (const s of [0.35, 1.0, 6.0]) if (at(s)) { sfx.boom(); this.shake = 10; }
    if (at(1.5)) sfx.whoosh();
    if (at(5.2)) sfx.skill();
    if (at(6.6)) { sfx.roar(); this.shake = 14; }
    if (Math.random() < 0.35) this.spark(rand(this.W), this.gy + rand(0, 20), pick(['#8a7aff', '#b8a8ff', '#3a3448']), -30);
  }
  flash(ctx, t0, len = 0.08) { if (this.t >= t0 && this.t < t0 + len) { ctx.fillStyle = 'rgba(230,224,255,0.85)'; ctx.fillRect(0, 0, this.W, this.H); } }
  draw(ctx, W, H) {
    this.begin(ctx, W, H, 'rgba(6,4,10,0.93)', 'rgba(120,100,255,0.35)');
    const { t, sc, gy } = this, esc = sc - 1.5;
    // the throne behind him
    const ex = W * 0.68, tw = 60 * esc, th = 92 * esc;
    ctx.fillStyle = '#16121e'; ctx.fillRect(ex - tw / 2, gy - th, tw, th); ctx.fillStyle = '#2a2240'; ctx.fillRect(ex - tw / 2 - 6, gy - th - 8, tw + 12, 10);
    ctx.fillStyle = '#3a2a5a'; ctx.fillRect(ex - tw / 2 + 6, gy - th + 10, tw - 12, th * 0.5);
    this.floor(ctx, '#120e18', '#3a3448');
    this.sparks(ctx);
    this.shaken(ctx);
    // he rises out of the dark
    const rise = ease((t - 1.2) / 1.4), fade = clamp((t - 1.2) / 1.2, 0, 1);
    if (t > 1.2) {
      ctx.globalAlpha = this.K() * fade; this.shadow(ctx, ex, 26 * esc);
      spr(ctx, 'boss_muckmaw', ex, gy + (1 - rise) * 30 * esc, t > 5.2 && t < 6.6 ? Math.floor(t * 10) % 2 : 0, true, false, esc);
      ctx.globalAlpha = this.K();
    }
    // Barnold
    const bx = W * 0.24, back = t > 6.0 ? Math.min(1, (t - 6.0) / 0.3) * -10 * sc : 0;
    this.shadow(ctx, bx, 9 * sc);
    this.dacius(ctx, bx + back, gy, sc, {});
    // lightning from his hands at Barnold, who blocks it with the red sword
    if (t > 5.2 && t < 6.6) {
      ctx.globalCompositeOperation = 'lighter';
      const hy = gy - 22 * esc, tx = bx + 14 * sc + back, ty = gy - 20 * sc;
      for (let i = 0; i < 3; i++) { jag(ctx, ex - 25 * esc, hy, tx, ty + rand(-8, 8), pick(['#8a7aff', '#b8a8ff']), 3); jag(ctx, ex - 25 * esc, hy, tx, ty + rand(-8, 8), '#ffffff', 1); }
      ctx.fillStyle = 'rgba(255,60,60,0.5)'; ctx.fillRect(tx - 2, ty - 18 * sc / 2, 4, 18 * sc);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
    this.flash(ctx, 0.35); this.flash(ctx, 1.0); this.flash(ctx, 6.0, 0.12);
    if (t > 0.35 && t < 1.1) { jag(ctx, rand(W), 0, ex + rand(-60, 60), gy - th, '#e0d8ff', 2); }
    if (t >= 2.3 && t < 4.4) this.bubble(ctx, ex - 10 * esc, gy - 92 * esc, 'Somehow… I have returned.', 2.3, 13, 0.6, '#3a1a6a');
    if (t >= 4.4 && t < 5.3) this.bubble(ctx, ex - 10 * esc, gy - 92 * esc, 'Ah ha ha ha HA!', 4.4, 18, 1.5, '#3a1a6a');
    if (t >= 5.4 && t < 6.9) this.bubble(ctx, bx + 4 * sc, gy - 38 * sc, 'Returned from WHERE? Sword\'s red.', 5.4, 20);
    this.title(ctx, 6.7, 'EMPEROR PALPATAX', 'The Dark Lord of Taxes is back', '#b8a8ff');
    this.end(ctx);
  }
}

// ── Rare Dacius flashback after a Hell Run win: the day Dacius got Gerald ──
// Warm, faded colours (a memory). ~17 s, skippable. Plays from game.js maybeGerald().
const gerald = (ctx, x, y, s, spin, glow) => { // Gerald the minigun, drawn in pixels: s = pixel size
  ctx.save(); ctx.translate(x, y);
  if (glow) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26 * s); g.addColorStop(0, `rgba(255,200,90,${0.45 * glow})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-26 * s, -26 * s, 52 * s, 52 * s); ctx.globalCompositeOperation = 'source-over'; }
  ctx.fillStyle = '#140404'; ctx.fillRect(-11 * s, -5 * s, 30 * s, 10 * s);
  ctx.fillStyle = '#5a5a66'; ctx.fillRect(-10 * s, -4 * s, 12 * s, 8 * s); // body
  ctx.fillStyle = '#ffb02e'; ctx.fillRect(-10 * s, -4 * s, 12 * s, 2 * s); ctx.fillRect(-4 * s, -4 * s, 2 * s, 8 * s); // orange trim
  ctx.fillStyle = '#3a3a44'; ctx.fillRect(-14 * s, -2 * s, 4 * s, 7 * s); // grip
  for (let i = 0; i < 3; i++) { const o = ((spin + i / 3) % 1) * 6 - 3; ctx.fillStyle = i === 1 ? '#c8c8d4' : '#8a8a96'; ctx.fillRect(2 * s, (o - 1) * s, 16 * s, 2 * s); } // spinning barrels
  ctx.fillStyle = '#ffb02e'; ctx.fillRect(15 * s, -4 * s, 2 * s, 8 * s); // muzzle band
  ctx.restore();
};
export class GeraldCut extends Scene {
  constructor() { super(17.5); }
  tick(a, b) {
    const at = (x) => a < x && b >= x;
    if (at(0.4)) sfx.chord();
    if (at(3.4)) sfx.dash();
    if (at(6.2)) { sfx.relic(); this.shake = 6; for (let i = 0; i < 40; i++) this.spark(this.W * 0.6 + rand(-30, 30), this.gy - 20 * this.sc, pick(['#ffcf4a', '#ffffff', '#ffb02e']), -120); }
    if (at(8.6)) sfx.skill();
    if (at(14.4)) sfx.infinite();
    if (b > 6.2 && b < 15 && Math.random() < 0.15) this.spark(this.W * 0.5 + rand(-60, 60), this.gy - rand(10, 50) * this.sc / 4, pick(['#ffe8a0', '#ffffff']), -25);
  }
  draw(ctx, W, H) {
    this.begin(ctx, W, H, 'rgba(26,16,8,0.93)', 'rgba(255,190,110,0.4)');
    const { t, sc, gy } = this;
    this.floor(ctx, '#3a2a1a', '#8a6a3a');
    // the old garden: a fence and a little tree, all in memory colours
    ctx.fillStyle = '#4a3622'; for (let i = 0; i < 9; i++) ctx.fillRect(W * 0.08 + i * W * 0.1, gy - 18 * sc / 2, 3 * sc, 18 * sc / 2);
    ctx.fillRect(W * 0.06, gy - 14 * sc / 2, W * 0.86, 2 * sc);
    ctx.fillStyle = '#5a4026'; ctx.fillRect(W * 0.86, gy - 34 * sc, 4 * sc, 34 * sc); ctx.fillStyle = '#6a7a3a'; ctx.beginPath(); ctx.arc(W * 0.86 + 2 * sc, gy - 36 * sc, 14 * sc, 0, TAU); ctx.fill();
    this.sparks(ctx);
    this.shaken(ctx);
    const dx = W * 0.36, gx = W * 0.58, held = t > 9.0;
    // the present: drops in, wobbles, then pops open
    if (t > 3.2 && t < 6.4) {
      const k = ease((t - 3.2) / 0.5), wob = t > 4.6 ? Math.sin(t * 30) * Math.min(1, (t - 4.6)) * 3 : 0, bw = 18 * sc, by = gy - (1 - k) * H * 0.6;
      this.shadow(ctx, gx, 10 * sc);
      ctx.save(); ctx.translate(gx, by); ctx.rotate(wob * 0.02);
      ctx.fillStyle = '#c83a3a'; ctx.fillRect(-bw / 2, -bw, bw, bw); ctx.fillStyle = '#ffe07a'; ctx.fillRect(-sc, -bw, 2 * sc, bw); ctx.fillRect(-bw / 2, -bw / 2 - sc, bw, 2 * sc);
      ctx.beginPath(); ctx.ellipse(-3 * sc, -bw - 2 * sc, 3 * sc, 2 * sc, 0, 0, TAU); ctx.ellipse(3 * sc, -bw - 2 * sc, 3 * sc, 2 * sc, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(bw / 2 - 2, -bw * 0.75, 8 * sc, 5 * sc); ctx.fillStyle = '#5a2a1a'; ctx.font = `bold ${Math.round(sc * 2.2)}px Rubik, sans-serif`; ctx.textAlign = 'left'; itext(ctx, 'For D.', bw / 2, -bw * 0.75 + 3.4 * sc);
      ctx.restore();
    }
    // Gerald rises out of the box, then floats into Dacius's arms
    if (t >= 6.2) {
      const rise = ease((t - 6.2) / 1.2), into = ease((t - 8.2) / 0.8);
      const x = lerp(gx, dx + 9 * sc, into), y = lerp(gy - 12 * sc - rise * 14 * sc, gy - 12 * sc, into) + (held ? 0 : Math.sin(t * 2.4) * 2 * sc / 2);
      if (!held) gerald(ctx, x, y, sc * 0.9, t * (t > 8.6 ? 1.2 : 0.2), 1 - into * 0.6);
      if (held) gerald(ctx, x, y, sc * 0.9, t * (t > 10.2 && t < 13 ? 4 : 0.6), 0.4);
    }
    this.shadow(ctx, dx, 9 * sc);
    this.dacius(ctx, dx, gy, sc, { nod: t > 14 && t < 15.5 ? Math.round(Math.abs(Math.sin(t * 6)) * sc) : 0 });
    // a single happy tear
    if (t > 13.2 && t < 16) { const k = (t - 13.2) / 2.8; ctx.fillStyle = '#9ad8ff'; ctx.fillRect(dx + 2 * sc, gy - 41 * sc + k * 9 * sc, sc, sc * 1.5); }
    // dreaming of Hell: little demon silhouettes far away, getting bonked one by one
    if (t > 11 && t < 14.2) {
      const k = clamp((t - 11) / 0.4, 0, 1); ctx.globalAlpha = this.K() * 0.55 * k;
      ctx.fillStyle = '#fff3d8'; ctx.beginPath(); ctx.ellipse(W * 0.7, H * 0.5, W * 0.15, H * 0.1, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 4; i++) { const pop = t > 11.6 + i * 0.6; ctx.fillStyle = pop ? '#ffcf4a' : '#7a2a1a'; const ex = W * 0.6 + i * W * 0.06, ey = H * 0.52 - (pop ? Math.min(1, t - 11.6 - i * 0.6) * 20 : 0); ctx.fillRect(ex, ey, 3 * sc, 4 * sc); if (!pop) { ctx.fillRect(ex - sc / 2, ey - sc, sc, sc); ctx.fillRect(ex + 3 * sc - sc / 2, ey - sc, sc, sc); } else { ctx.font = `${Math.round(H / 26)}px ${HD}`; ctx.textAlign = 'center'; itext(ctx, 'POW', ex + sc, ey - sc); } }
      ctx.globalAlpha = this.K();
    }
    ctx.restore();
    // warm memory wash and soft vignette
    ctx.fillStyle = 'rgba(255,200,130,0.07)'; ctx.fillRect(0, 0, W, H);
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,10,0,0.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    if (t < 3.0) this.title(ctx, 0.4, 'YEARS AGO…', 'Before the rage. Before the ducks.', '#ffe8b0');
    const by = gy - 42 * sc;
    if (t >= 4.0 && t < 6.2) this.bubble(ctx, dx + 4 * sc, by, 'A present? For me? Nobody gets me presents.', 4.0, 24);
    if (t >= 7.2 && t < 9.0) this.bubble(ctx, gx, gy - 30 * sc, 'whirrrrr…', 7.2, 14, 0.5, '#a0601a');
    if (t >= 9.0 && t < 10.6) this.bubble(ctx, dx + 4 * sc, by, '…hi, Gerald.', 9.0, 10);
    if (t >= 10.6 && t < 13.2) this.bubble(ctx, dx + 4 * sc, by, 'You and me, buddy. Every demon in Hell is getting punched in the face.', 10.6, 26);
    if (t >= 13.2 && t < 14.6) this.bubble(ctx, dx + 4 * sc, by, 'I punch. You do… everything else.', 13.2, 24);
    this.title(ctx, 14.6, 'THE DAY DACIUS MET GERALD', 'Partners since day one.', '#ffcf4a');
    this.end(ctx);
  }
}
