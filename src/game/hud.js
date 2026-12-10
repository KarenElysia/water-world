// The game's panel, in Japanese. Text goes in with textContent only: names come from other people's codes.
// (The only innerHTML is for the icons below, which are fixed strings of this file.)
import { FACILITIES, costOf, rateOf, totalRate, titleOf, natureOf, fmt } from './state.js';

const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const P = {
  shell: 'M12 4C8 4 4 7.500 4 12c0 4 3 7 8 8 5-1 8-4 8-8 0-4.500-4-8-8-8zM12 4v16M8 5.500l1.500 14M16 5.500l-1.500 14',
  coral: 'M12 21v-8M12 13c0-3-4-3-4-7M12 13c0-3 4-3 4-7M12 16c-2 0-4-1-5-3M12 17c2 0 4-1 5-3',
  gull: 'M2 10c3-4 7-4 10 1 3-5 7-5 10-1M12 11v4M10 18h4',
  boat: 'M4 17h16l-3 4H7zM12 3v13M12 4c4 3 6 7 6 11h-6M11 7c-3 2-5 5-5 8h5',
  fountain: 'M12 20V9M12 9c-1-3-5-3-6 0M12 9c1-3 5-3 6 0M5 20h14M7 20c0-2 2-3 5-3s5 1 5 3',
  mill: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 4v6M12 14v6M4 12h6M14 12h6M6.300 6.300l3.900 3.900M13.800 13.800l3.900 3.900M17.700 6.300l-3.900 3.900M10.200 13.800l-3.900 3.900',
  drop: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
  share: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8',
  visit: 'M5 21V4M5 4h13l-3 4 3 4H5',
  mail: 'M10 3h4M11 3v4l-3 4v9a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-9l-3-4V3M9 15h6',
  letters: 'M3 6h18v12H3zM3 7l9 7 9-7',
  dex: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM8 4v16M11 9h5',
  transfer: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4',
  name: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  eye: 'M2 12c3-5 7-7 10-7s7 2 10 7c-3 5-7 7-10 7S5 17 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
};
const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]}"/></svg>`;
const FAC_ICON = ['shell', 'coral', 'gull', 'boat', 'fountain', 'mill'];

export function makeHud({ visiting }) {
  const root = h('div', 'lg'); root.id = 'lg'; root.setAttribute('aria-live', 'off');
  const head = h('div', 'lg-head'), drop = h('div', 'lg-drop'), title = h('div', 'lg-title'), shells = h('div', 'lg-shells'), rate = h('div', 'lg-rate');
  drop.innerHTML = icon('drop'); drop.style.color = '#62e6d2';
  const green = h('div', 'lg-green'), gl = h('span', null, '島の緑'), gb = h('i'), gf = h('b'); gb.append(gf); green.append(gl, gb);
  const toggle = h('button', 'lg-toggle', '施設 ▾'); toggle.type = 'button';
  head.append(drop, shells, toggle, rate, title, green);
  const list = h('div', 'lg-list'), rows = [];
  FACILITIES.forEach((f, i) => {
    const b = h('button', 'lg-fac'); b.type = 'button';
    const ic = h('span', 'lg-ic'), lvb = h('span', 'lg-lv'), nm = h('span', 'lg-nm'), sub = h('span', 'lg-sub'), cost = h('span', 'lg-cost'), meter = h('span', 'lg-meter'), mb = h('b');
    ic.innerHTML = icon(FAC_ICON[i]); ic.append(lvb); meter.append(mb);
    const mid = h('span', 'lg-mid'); mid.append(nm, sub); b.append(ic, mid, cost, meter); list.append(b); rows.push({ b, nm, sub, cost, lvb, mb, f, i });
  });
  root.append(head, list);
  const dock = h('div', 'lg-dock'), floatLayer = h('div', 'lg-floats'), chips = h('div', 'lg-chips'), sparkLayer = h('div', 'lg-floats');
  document.body.append(root, dock, chips, sparkLayer, floatLayer);
  // a round glass button in the dock (the first one made sits at the bottom)
  const btn = (label, ic, cls) => { const b = h('button', cls || ''); b.type = 'button'; b.innerHTML = icon(ic); b.setAttribute('aria-label', label); b.dataset.tip = label; b.title = label; dock.append(b); return b; };
  // "just the scenery": hides every panel (H key as well); the eye stays, faint
  const eye = btn('景色だけ見る', 'eye', 'lg-eye');
  const setClean = (on) => { document.body.classList.toggle('lg-clean', on); eye.setAttribute('aria-pressed', String(on)); eye.dataset.tip = eye.title = on ? 'メニューを戻す' : '景色だけ見る'; };
  eye.addEventListener('click', () => setClean(!document.body.classList.contains('lg-clean')));
  addEventListener('keydown', (e) => { if ((e.key === 'h' || e.key === 'H') && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest?.('textarea, input, .lg-dlg')) eye.click(); });
  let open = !matchMedia('(max-width: 600px)').matches; const setOpen = (o) => { open = o; list.hidden = !o; toggle.textContent = o ? '施設 ▴' : '施設 ▾'; };
  setOpen(open); toggle.addEventListener('click', () => setOpen(!open));

  // a small modal for messages and codes
  const dlg = h('div', 'lg-dlg'); dlg.hidden = true; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
  const card = h('div', 'lg-card'), dTitle = h('div', 'lg-dt'), dBody = h('div', 'lg-db'), dCards = h('div', 'lg-dex'), dChoices = h('div', 'lg-choices'), dField = h('textarea', 'lg-field'), dRow = h('div', 'lg-drow');
  card.append(dTitle, dBody, dCards, dChoices, dField, dRow); dlg.append(card); document.body.append(dlg);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.hidden = true; });
  // choices: labels to pick one of (the stamps); cards: [{icon, name, have}] for the picture book; max: characters allowed in the field;
  // a button's run(value, choice, button) may return false to keep the dialog open
  function dialog({ title: t, body, field, readOnly = true, choices, cards, max, buttons = [{ label: 'OK' }] }) {
    let pick = 0; dTitle.textContent = t; dBody.textContent = body || ''; dBody.hidden = !body; dField.hidden = field == null; dField.value = field || ''; dField.readOnly = readOnly; dRow.replaceChildren();
    if (max) dField.maxLength = max; else dField.removeAttribute('maxlength');
    dCards.replaceChildren(); dCards.hidden = !cards;
    for (const c of cards || []) { const e = h('div', 'lg-dc' + (c.have ? '' : ' no')), i = h('b', null, c.have ? c.icon : '？'); e.append(i, document.createTextNode(c.have ? c.name : '？？？')); dCards.append(e); }
    dChoices.replaceChildren(); dChoices.hidden = !choices;
    (choices || []).forEach((c, i) => {
      const e = h('button', 'lg-ch' + (i ? '' : ' on'), c); e.type = 'button'; e.setAttribute('aria-pressed', String(!i));
      e.addEventListener('click', () => { pick = i; [...dChoices.children].forEach((x, k) => { x.classList.toggle('on', k === i); x.setAttribute('aria-pressed', String(k === i)); }); }); dChoices.append(e);
    });
    for (const b of buttons) { const e = h('button', 'lg-btn' + (b.main ? ' lg-main' : ''), b.label); e.type = 'button'; e.addEventListener('click', () => { if (b.run?.(dField.value, pick, e) !== false) dlg.hidden = true; }); dRow.append(e); }
    dlg.hidden = false; (field != null ? dField : dRow.lastChild).focus(); if (field != null && readOnly) dField.select();
  }
  async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }

  function floatText(x, y, text) {
    const e = h('div', 'lg-float', text); e.style.left = x + 'px'; e.style.top = y + 'px'; floatLayer.append(e); setTimeout(() => e.remove(), 1100);
  }
  // buff chips: [{ name, left (s) }]
  function setBuffs(list) {
    const key = list.map((b) => `${b.name}${Math.ceil(b.left)}`).join('|'); if (key === setBuffs.key) return; setBuffs.key = key;
    chips.replaceChildren(...list.map((b) => h('div', 'lg-chip', `${b.name} ${Math.ceil(b.left)}秒`)));
  }
  // rings over what can be tapped: [{x, y}] in screen pixels, drawn with a pool of elements
  const pool = [];
  function sparks(pts) {
    while (pool.length < pts.length) { const e = h('div', 'lg-spark'); sparkLayer.append(e); pool.push(e); }
    pool.forEach((e, i) => { const p = pts[i]; e.style.display = p ? '' : 'none'; if (p) e.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; });
  }

  function render(s, buffMult = 1) {
    title.textContent = (visiting ? `${s.name || '名無し'}さんの潟湖 · ` : (s.name ? `${s.name}の潟湖 · ` : '')) + titleOf(s.total);
    shells.textContent = visiting ? `累計 ${fmt(s.total)}` : fmt(s.shells);
    rate.textContent = (visiting ? 'シェル' : 'シェル') + ` · 毎秒 +${fmt(totalRate(s) * buffMult)}`;
    gf.style.width = `${Math.round(natureOf(s) * 100)}%`; green.hidden = false;
    for (const r of rows) {
      const lv = s.lv[r.i], c = costOf(r.i, lv), can = !visiting && s.shells >= c;
      r.nm.textContent = r.f.name; r.lvb.textContent = lv;
      r.sub.textContent = lv ? `毎秒 +${fmt(rateOf(r.i, lv))} · ${r.f.note}` : r.f.note;
      r.cost.textContent = visiting ? '' : fmt(c); r.cost.hidden = visiting;
      r.mb.style.width = `${(lv % 10) * 10}%`;
      r.b.disabled = !can; r.b.classList.toggle('lg-ready', can); r.b.classList.toggle('lg-locked', !visiting && lv === 0 && !can);
      r.b.setAttribute('aria-label', `${r.f.name} レベル${lv}${visiting ? '' : ` 価格 ${fmt(c)}`}`);
    }
  }
  return { root, rows, btn, dialog, copy, floatText, render, setBuffs, sparks, setClean, show() { root.classList.add('on'); dock.classList.add('on'); } };
}
