// Garden menus: Princess A's flower book, Royal Armoury shop, Garage trophy shelf, Hall of Records.
import { openPanel, closePanel, PRINCESS } from './ui.js';
import { save } from './save.js';
import { FLOWERS } from './flowers.js';
import { UPGRADES, up, buyUpgrade, MASTERY, MASTERY_XP, masteryLevel, DECREES } from './meta.js';
import { RELICS, RELIC_SETS, setDone, drawRelic } from './relics.js';
import { TREES } from './cards.js';
import { sfx } from './audio.js';
import { cv } from './util.js';

const closeBtn = (pn, res, label = 'Close') => {
  const b = pn.querySelector('#pClose'); if (b) b.onclick = () => { closePanel(); res(); };
};

export function flowerBook() {
  return new Promise((res) => {
    const n = save.ducksDelivered, next = FLOWERS.find((f) => f.at > n);
    const rows = FLOWERS.map((f) => {
      const got = n >= f.at, k = f.at ? Math.min(1, n / f.at) : 1;
      return `<div class="frow ${got ? 'got' : ''}"><i class="fsw" style="--c:${f.c};--m:${f.m}"></i><b>${got ? f.n : '???'}</b>
        <span class="fbar"><i style="width:${(k * 100).toFixed(0)}%"></i></span><em>${got ? '✔ blooming' : `${f.at - n} more 🐤`}</em><small>${f.at} ducks</small></div>`;
    }).join('');
    const pn = openPanel(`<h2 class="ptitle">🌸 ${PRINCESS}'s Flower Book</h2>
      <p class="psub">${n} golden ducks delivered. ${next ? `Next bloom: <b>${next.n}</b> at ${next.at} (${next.at - n} to go).` : 'Every flower is blooming. The garden is PERFECT.'}</p>
      <div class="book">${rows}</div><div class="btns"><button class="btn" id="pClose">Lovely!</button></div>`, 'menu');
    closeBtn(pn, res);
  });
}

export function armoury() {
  return new Promise((res) => {
    const render = () => {
      const items = UPGRADES.map((u) => {
        const r = up(u.id), max = r >= u.max, cost = max ? 0 : u.cost(r), can = !max && save.scales >= cost;
        return `<div class="shopi ${max ? 'max' : ''}"><div class="si">${u.icon}</div><div class="sb"><b>${u.name}</b><span>${u.desc}</span>
          <div class="pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</div></div>
          <button class="btn ${can ? '' : 'alt'}" data-id="${u.id}" ${can ? '' : 'disabled'}>${max ? 'MAX' : `🐲 ${cost}`}</button></div>`;
      }).join('');
      const pn = openPanel(`<h2 class="ptitle">⚔️ Royal Armoury</h2>
        <p class="psub">Spend <b>🐲 dragon scales</b> on permanent upgrades. You have <b class="big">🐲 ${save.scales}</b>. Scales drop from dragons, whelps, elites, events and exploring. Most come from the Dragon's Maw.</p>
        <div class="shop">${items}</div><div class="btns"><button class="btn" id="pClose">Done</button></div>`, 'menu');
      pn.querySelectorAll('.shopi .btn[data-id]').forEach((b) => b.addEventListener('click', () => { if (buyUpgrade(b.dataset.id)) { sfx.level(); render(); } }));
      closeBtn(pn, res);
    };
    render();
  });
}

export function garage() {
  return new Promise((res) => {
    const found = RELICS.filter((r) => save.relics[r.id]).length;
    const sets = Object.entries(RELIC_SETS).map(([cat, st]) => {
      const rs = RELICS.filter((r) => r.cat === cat), done = setDone(cat);
      return `<div class="rset ${done ? 'done' : ''}"><div class="rsh">${st.icon} <b>${st.name}</b> <small>${rs.filter((r) => save.relics[r.id]).length}/${rs.length}</small></div>
        <div class="rsd">${done ? '✔ ' : '🔒 Set bonus: '}${st.desc}</div>
        <div class="rtiles">${rs.map((r) => `<div class="rtile ${save.relics[r.id] ? 'got' : ''}" data-id="${r.id}" title="${save.relics[r.id] ? r.desc : 'Not found yet'}"><span class="rc"></span><b>${save.relics[r.id] ? r.name : '???'}</b>${save.relics[r.id] ? `<small>found ×${save.relics[r.id]}</small>` : ''}</div>`).join('')}</div></div>`;
    }).join('');
    const pn = openPanel(`<h2 class="ptitle">🏁 Dacius's Garage</h2>
      <p class="psub">${found}/${RELICS.length} relics found. They hide on top of plateaus (climb the stairs!) and in rooms. Unfound ones turn up more often.</p>
      <div class="garage">${sets}</div><div class="btns"><button class="btn" id="pClose">Close</button></div>`, 'menu');
    pn.querySelectorAll('.rtile').forEach((el) => {
      const id = el.dataset.id, c = cv(36, 22), g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      if (save.relics[id]) drawRelic(g, id, 18, 20, id === 'sedan' ? 1 : 1.3);
      else { g.fillStyle = '#ffffff22'; g.font = 'bold 16px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText('?', 18, 17); }
      el.querySelector('.rc').appendChild(c);
    });
    closeBtn(pn, res);
  });
}

export function records() {
  return new Promise((res) => {
    const stats = [['Runs', save.runs], ['Dragons slain', save.dragonKills], ['Scorchmaw kills', save.wins], ['Ducks delivered', save.ducksDelivered], ['Demons slain', save.totalKills], ['Golden Chase best', `${save.bestGolden}s`], ['Gauntlet wins', save.gauntletWins], ['Hell Tier', save.maxHeat]];
    const mast = Object.entries(TREES).map(([k, t]) => {
      const l = masteryLevel(k), xp = save.mastery[k] || 0, nx = MASTERY_XP[Math.min(5, l + 1)], pv = MASTERY_XP[l];
      const pct = l >= 5 ? 100 : ((xp - pv) / (nx - pv)) * 100;
      return `<div class="mtree" style="--tc:${t.color}"><b>${t.icon} ${t.name} · Mastery ${l}</b><span class="fbar"><i style="width:${pct.toFixed(0)}%"></i></span>
        <ol>${MASTERY[k].map((m, i) => `<li class="${i < l ? 'on' : ''}">${m}</li>`).join('')}</ol></div>`;
    }).join('');
    const dec = DECREES.map((d) => `<div class="dec ${save.decrees[d.id] ? 'on' : ''}"><span>${d.icon}</span><b>${d.name}</b><small>${d.desc}</small><em>${save.decrees[d.id] ? '✔' : `🐲 ${d.reward}`}</em></div>`).join('');
    const pn = openPanel(`<h2 class="ptitle">⛲ Hall of Records</h2>
      <div class="stats">${stats.map(([a, b]) => `<div><b>${b}</b><span>${a}</span></div>`).join('')}</div>
      <h3 class="ph3">Skill-tree Mastery <small>(play a tree to level it)</small></h3><div class="mast">${mast}</div>
      <h3 class="ph3">Royal Decrees · ${DECREES.filter((d) => save.decrees[d.id]).length}/${DECREES.length}</h3><div class="decs">${dec}</div>
      <div class="btns"><button class="btn" id="pClose">Close</button></div>`, 'menu');
    closeBtn(pn, res);
  });
}
