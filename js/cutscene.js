// 150th-kill cutscene: a demon swaggers up, Dacius punches it in the face, it explodes. ~4.4 s, skippable.
import { spr } from './sprites.js';
import { sfx } from './audio.js';
import { consume } from './input.js';
import { rand, pick, TAU, clamp, lerp } from './util.js';

export const CUT_AT = 150;
const DUR = 4.4, WIND = 1.6, LUNGE = 1.9, HIT = 2.05, POP = 2.3;
const ease = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const COLS = ['#ff5a2a', '#c8331f', '#ffcf4a', '#ff8a1a', '#6a1208', '#fff2a0', '#e8603a'];

export class Cutscene {
  constructor(G) { this.G = G; this.t = 0; this.parts = []; this.shake = 0; this.W = 640; this.H = 360; sfx.whoosh(); }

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
    if (at(HIT)) { sfx.punch(); this.shake = 14; }
    if (at(POP)) { this.explode(); sfx.boom(); sfx.kill(); this.shake = 10; }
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
    const L = this.layout(), cx = L.ex, cy = L.gy - 8 * L.isc;
    for (let i = 0; i < 190; i++) {
      const a = rand(TAU), s = rand(60, 460), chunk = i < 22;
      this.parts.push({
        x: cx + rand(-14, 14), y: cy + rand(-20, 20), vx: Math.cos(a) * s + 140, vy: Math.sin(a) * s - 120, g: chunk ? 520 : 280,
        life: rand(0.7, 1.7), max: 1.7, size: chunk ? rand(7, 13) : rand(2, 6), color: chunk ? pick(['#c8331f', '#6a1208', '#f0d8a0', '#d03a24']) : pick(COLS),
        rot: rand(TAU), vr: rand(-12, 12), chunk,
      });
    }
  }
  draw(ctx, W, H) {
    this.W = W; this.H = H;
    const t = this.t, L = this.layout(), { sc, isc, gy, ex, hitX, dx0 } = L;
    const fadeIn = ease(t / 0.35), fadeOut = 1 - ease((t - (DUR - 0.45)) / 0.45), K = Math.min(fadeIn, fadeOut);
    const sx = this.shake ? rand(-1, 1) * this.shake : 0, sy = this.shake ? rand(-1, 1) * this.shake : 0;
    // backdrop
    ctx.globalAlpha = K;
    ctx.fillStyle = 'rgba(12,0,0,0.82)'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, gy - 60, 10, W / 2, gy - 60, W * 0.6);
    g.addColorStop(0, 'rgba(255,90,20,0.45)'); g.addColorStop(1, 'rgba(255,40,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // speed lines
    ctx.strokeStyle = 'rgba(255,200,140,0.18)'; ctx.lineWidth = 2; ctx.beginPath();
    if (t < HIT) for (let i = 0; i < 14; i++) { const y = rand(H * 0.15, H * 0.85), x = rand(W); ctx.moveTo(x, y); ctx.lineTo(x - rand(30, 90), y); }
    else if (t < POP + 0.7) {
      ctx.strokeStyle = `rgba(255,230,160,${0.5 * (1 - (t - HIT) / (POP + 0.7 - HIT))})`;
      const ix = hitX + 29 * sc, iy = gy - 22 * sc;
      for (let i = 0; i < 26; i++) { const a = rand(TAU), r0 = rand(30, 60); ctx.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0); ctx.lineTo(ix + Math.cos(a) * W, iy + Math.sin(a) * W); }
    }
    ctx.stroke();
    // floor
    ctx.fillStyle = '#2a0e08'; ctx.fillRect(0, gy, W, H - gy); ctx.fillStyle = '#5a2418'; ctx.fillRect(0, gy, W, 2);
    ctx.save(); ctx.translate(sx, sy);
    // demon
    if (t < POP) {
      let x, fr = 0, flash = false;
      if (t < 0.3) x = W + 80;
      else if (t < 1.5) { x = lerp(W + 80, ex, (t - 0.3) / 1.2); fr = Math.floor(t / 0.14) % 2; }
      else if (t < HIT) x = ex;
      else { x = ex + (t - HIT) * 120; flash = Math.floor(t * 30) % 2 === 0; }
      const bob = t >= 1.5 && t < HIT ? Math.abs(Math.sin(t * 9)) * -4 : 0;
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(x, gy, 7 * isc, 2 * isc, 0, 0, TAU); ctx.fill();
      spr(ctx, 'imp', x, gy + bob, fr, true, flash, isc);
      if (t > 1.5 && t < HIT) { ctx.font = `bold ${10 * sc}px Bungee, Impact, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe23a'; ctx.fillText('?!', x + 6 * isc, gy - 16 * isc); }
    }
    // dacius
    let dx = dx0;
    if (t >= WIND && t < LUNGE) dx = dx0 - 16 * ease((t - WIND) / (LUNGE - WIND));
    else if (t >= LUNGE && t < HIT) dx = lerp(dx0 - 16, hitX, ease((t - LUNGE) / (HIT - LUNGE)));
    else if (t >= HIT) dx = lerp(hitX, dx0 + 20, ease((t - POP - 0.4) / 1.2));
    const lean = t >= WIND && t < LUNGE ? -0.08 : t >= LUNGE && t < POP + 0.3 ? 0.1 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(dx, gy, 9 * sc, 2.5 * sc, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(dx, gy); ctx.rotate(lean);
    const breathe = t < WIND ? Math.round(Math.sin(t * 6) * 1.5) : 0;
    spr(ctx, 'dacius', 0, breathe, 0, false, false, sc);
    // punching arm + gauntlet
    if (t >= LUNGE - 0.05 && t < POP + 0.8) {
      const k = t < HIT ? ease((t - LUNGE + 0.05) / (HIT - LUNGE + 0.05)) : t < POP + 0.4 ? 1 : 1 - ease((t - POP - 0.4) / 0.4);
      const shx = 6 * sc, shy = -22 * sc, len = 16 * sc * k, fx = shx + len;
      ctx.fillStyle = '#140404'; ctx.fillRect(shx - 1, shy - 3 * sc - 1, len + 2, 6 * sc + 2);
      ctx.fillStyle = '#b8241a'; ctx.fillRect(shx, shy - 3 * sc, len, 6 * sc); ctx.fillStyle = '#ec4a36'; ctx.fillRect(shx, shy - 3 * sc, len, sc);
      ctx.fillStyle = '#140404'; ctx.fillRect(fx - 1, shy - 4 * sc - 1, 7 * sc + 2, 8 * sc + 2);
      ctx.fillStyle = '#b8241a'; ctx.fillRect(fx, shy - 4 * sc, 7 * sc, 8 * sc);
      ctx.fillStyle = '#ec4a36'; ctx.fillRect(fx, shy - 4 * sc, 7 * sc, 2 * sc);
      ctx.fillStyle = '#e3a83a'; ctx.fillRect(fx + 5 * sc, shy - 4 * sc, 2 * sc, 8 * sc);
      ctx.fillStyle = '#7a140c'; for (let i = 1; i < 4; i++) ctx.fillRect(fx + 5 * sc, shy - 4 * sc + i * 2 * sc, 2 * sc, 1);
      if (t >= LUNGE && t < HIT + 0.1) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx - 4 * sc, shy + i * 3 * sc); ctx.lineTo(fx - 16 * sc, shy + i * 3 * sc); } ctx.stroke(); }
    }
    ctx.restore();
    // debris
    ctx.globalCompositeOperation = 'lighter';
    for (const q of this.parts) {
      if (q.life <= 0 || q.chunk) continue;
      ctx.globalAlpha = K * clamp(q.life / 0.6, 0, 1); ctx.fillStyle = q.color; ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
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
      ctx.save(); ctx.translate(hitX + 34 * sc, gy - 34 * sc); ctx.rotate(-0.18); ctx.scale(s, s);
      star(ctx, 0, 0, 14, 26 * sc / 4 * 2.2, 15 * sc / 4 * 2.2, '#fff2a0', '#140404');
      ctx.font = `${16 * sc}px Bungee, Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 6; ctx.strokeStyle = '#140404'; ctx.strokeText('POW!', 0, 2); ctx.fillStyle = '#ff3a1a'; ctx.fillText('POW!', 0, 2);
      ctx.restore(); ctx.textBaseline = 'alphabetic';
    }
    // impact flash
    if (t >= HIT && t < HIT + 0.07) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(0, 0, W, H); }
    // title
    if (t > POP + 0.25) {
      const k = ease((t - POP - 0.25) / 0.35);
      ctx.save(); ctx.translate(W / 2 + (1 - k) * -W * 0.5, H * 0.3); ctx.textAlign = 'center';
      ctx.font = `${Math.round(H / 11)}px Bungee, Impact, sans-serif`; ctx.lineWidth = 6; ctx.strokeStyle = '#140404';
      ctx.strokeText(`${CUT_AT} DEMONS SLAIN`, 0, 0); ctx.fillStyle = '#ffcf4a'; ctx.fillText(`${CUT_AT} DEMONS SLAIN`, 0, 0);
      ctx.font = `bold ${Math.round(H / 26)}px Rubik, sans-serif`; ctx.lineWidth = 4; ctx.strokeText('…and he is just getting warmed up', 0, H / 17); ctx.fillStyle = '#fff'; ctx.fillText('…and he is just getting warmed up', 0, H / 17);
      ctx.restore();
    }
    // letterbox
    ctx.globalAlpha = 1;
    const bh = Math.round(H * 0.12 * K);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
    if (bh > 10 && t > 0.8 && t < DUR - 0.6) { ctx.fillStyle = '#ffffff66'; ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'right'; ctx.fillText('SPACE / ✋ skip', W - 10, H - bh / 2 + 3); }
  }
}
function star(ctx, x, y, n, ro, ri, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, r = i % 2 ? ri : ro; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = stroke; ctx.stroke();
}
