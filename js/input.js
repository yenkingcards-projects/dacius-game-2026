// Keyboard + touch joystick + on-screen buttons, merged into one input state.
export const input = { mx: 0, my: 0, flags: {} };
export const mouse = { x: 0, y: 0, t: -1e9 }; // last mouse position (client px) and when it moved
addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = performance.now(); });
const keys = {};
const MAP = {
  dash: ['Space', 'ShiftLeft', 'ShiftRight'],
  rage: ['KeyQ'],
  spec: ['KeyF'],
  burst: ['KeyE'],
  jump: ['KeyC'],
  ult: ['KeyR'],
  act: ['KeyE', 'Enter', 'Space'],
  pause: ['Escape', 'KeyP'],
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
  const btn = (id, flag) => {
    const b = document.getElementById(id);
    b.addEventListener('pointerdown', (e) => { input.flags[flag] = true; e.preventDefault(); e.stopPropagation(); });
  };
  btn('btnDash', 'dash'); btn('btnRage', 'rage'); btn('btnAct', 'act'); btn('btnSpec', 'spec'); btn('btnUlt', 'ult'); btn('btnBurst', 'burst'); btn('btnJump', 'jump');
  document.getElementById('btnPause').addEventListener('click', () => { input.flags.pause = true; });
}
