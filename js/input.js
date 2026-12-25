// Keyboard + touch joystick + on-screen buttons, merged into one input state.
import { save, persist } from './save.js';
// aim: touch aim angle while a skill or the attack button is dragged (null = auto-aim). castAim: the angle a skill
// shot was released at, read once by the game. aiming: which skill is being dragged. atk: attack button held.
export const input = { mx: 0, my: 0, flags: {}, aim: null, castAim: null, aiming: null, atk: false };
export const mouse = { x: 0, y: 0, t: -1e9 }; // last mouse position (client px) and when it moved
addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = performance.now(); });
const keys = {};
// Left hand moves (WASD), right hand attacks (U I O P, with K and L below).
const MAP = {
  dash: ['Space', 'ShiftLeft', 'ShiftRight'],
  rage: ['KeyL'],
  spec: ['KeyI'],
  burst: ['KeyU'],
  jump: ['KeyK'],
  ult: ['KeyP'],
  tree: ['KeyO'],
  act: ['KeyE', 'Enter', 'Space'],
  saga: ['KeyE'],
  pause: ['Escape'],
  map: ['KeyM'],
};
addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (!keys[e.code]) for (const k in MAP) if (MAP[k].includes(e.code)) input.flags[k] = true;
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; joy.id = null; joy.x = joy.y = 0; });

export function consume(k) { const v = input.flags[k]; input.flags[k] = false; return !!v; }
export function clearFlags() { input.flags = {}; }

const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
export function pollInput() {
  let x = 0, y = 0;
  if (keys.KeyA || keys.ArrowLeft) x--;
  if (keys.KeyD || keys.ArrowRight) x++;
  if (keys.KeyW || keys.ArrowUp) y--;
  if (keys.KeyS || keys.ArrowDown) y++;
  if (joy.id !== null && (joy.x || joy.y)) { x = joy.x; y = joy.y; }
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  input.mx = x; input.my = y;
}

export function initTouch() {
  const zone = document.getElementById('joyzone'), base = document.getElementById('joy'), knob = document.getElementById('joyKnob');
  const R = 46;
  zone.addEventListener('pointerdown', (e) => {
    if (joy.id !== null) return;
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0;
    base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px';
    base.classList.add('active'); knob.style.transform = '';
    try { zone.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    e.preventDefault();
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joy.id) return;
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    joy.x = dx / R; joy.y = dy / R;
    if (Math.hypot(joy.x, joy.y) < 0.15) joy.x = joy.y = 0;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const end = (e) => {
    if (e.pointerId !== joy.id) return;
    joy.id = null; joy.x = joy.y = 0; knob.style.transform = '';
    base.classList.remove('active'); base.style.left = ''; base.style.top = '';
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  // Tap = cast at the auto-target. Drag = skill shot: aim with your thumb, release to cast, release on ✖ to cancel.
  const cancel = document.getElementById('aimCancel');
  const overCancel = (e) => { const r = cancel.getBoundingClientRect(); return Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < r.width * 0.75; };
  const btn = (id, flag, drag) => {
    const b = document.getElementById(id); let pid = null, ox = 0, oy = 0, moved = false;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation(); b.classList.add('press');
      if (!drag) { input.flags[flag === 'act' && document.body.classList.contains('in-run') ? 'saga' : flag] = true; return; }
      pid = e.pointerId; ox = e.clientX; oy = e.clientY; moved = false; input.aiming = flag;
      try { b.setPointerCapture(pid); } catch (err) { /* ignore */ }
    });
    b.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      const dx = e.clientX - ox, dy = e.clientY - oy;
      if (!moved && Math.hypot(dx, dy) > 14) { moved = true; cancel.classList.add('on'); }
      if (moved) { input.aim = Math.atan2(dy, dx); cancel.classList.toggle('hot', overCancel(e)); }
    });
    const up = (e) => {
      b.classList.remove('press');
      if (e.pointerId !== pid) return;
      pid = null;
      if (e.type === 'pointerup' && !(moved && overCancel(e))) { input.castAim = moved ? input.aim : null; input.flags[flag] = true; }
      input.aim = null; input.aiming = null; cancel.classList.remove('on', 'hot');
    };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('pointerleave', () => { if (pid === null) b.classList.remove('press'); });
  };
  document.getElementById('btnSkip').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); input.flags.skip = true; });
  btn('btnDash', 'dash'); btn('btnAct', 'act'); btn('btnUlt', 'ult');
  btn('btnBurst', 'burst'); btn('btnSpec', 'spec', true); btn('btnJump', 'jump', true); btn('btnTree', 'tree', true);
  // Attack: hold to fire (when AUTO is off), drag while holding to steer your aim. Pressing it with a full rage bar also sets off rage.
  const atk = document.getElementById('btnAtk'); let apid = null, ax = 0, ay = 0;
  atk.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); apid = e.pointerId; ax = e.clientX; ay = e.clientY; input.atk = true; input.flags.rage = true; atk.classList.add('press');
    try { atk.setPointerCapture(apid); } catch (err) { /* ignore */ }
  });
  atk.addEventListener('pointermove', (e) => { if (e.pointerId === apid && Math.hypot(e.clientX - ax, e.clientY - ay) > 14) input.aim = Math.atan2(e.clientY - ay, e.clientX - ax); });
  const aend = (e) => { if (e.pointerId !== apid) return; apid = null; input.atk = false; if (!input.aiming) input.aim = null; atk.classList.remove('press'); };
  atk.addEventListener('pointerup', aend); atk.addEventListener('pointercancel', aend);
  const auto = document.getElementById('btnAuto');
  const showAuto = () => auto.classList.toggle('full', save.autoAtk !== false);
  auto.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); save.autoAtk = save.autoAtk === false; persist(); showAuto(); });
  showAuto();
  document.getElementById('btnPause').addEventListener('click', () => { input.flags.pause = true; });
}
