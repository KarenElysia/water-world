// The game's panel, in Japanese. Text goes in with textContent only: names come from other people's codes.
import { FACILITIES, costOf, rateOf, totalRate, titleOf, fmt } from './state.js';

const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function makeHud({ visiting }) {
  const root = h('div', 'lg'); root.id = 'lg'; root.setAttribute('aria-live', 'off');
  const head = h('div', 'lg-head'), title = h('div', 'lg-title'), shells = h('div', 'lg-shells'), rate = h('div', 'lg-rate');
  const toggle = h('button', 'lg-toggle', '施設 ▾'); toggle.type = 'button';
  head.append(title, shells, rate, toggle);
  const list = h('div', 'lg-list'), rows = [];
  FACILITIES.forEach((f, i) => {
    const b = h('button', 'lg-fac'); b.type = 'button';
    const ic = h('span', 'lg-ic', f.icon), nm = h('span', 'lg-nm'), sub = h('span', 'lg-sub'), cost = h('span', 'lg-cost');
    const mid = h('span', 'lg-mid'); mid.append(nm, sub); b.append(ic, mid, cost); list.append(b); rows.push({ b, nm, sub, cost, f, i });
  });
  const acts = h('div', 'lg-acts'); list.append(acts);
  const btn = (label) => { const b = h('button', 'lg-btn', label); b.type = 'button'; acts.append(b); return b; };
  root.append(head, list);
  const floatLayer = h('div', 'lg-floats'); document.body.append(root, floatLayer);
  let open = !matchMedia('(max-width: 600px)').matches; const setOpen = (o) => { open = o; list.hidden = !o; toggle.textContent = o ? '施設 ▴' : '施設 ▾'; };
  setOpen(open); toggle.addEventListener('click', () => setOpen(!open));

  // a small modal for messages and codes
  const dlg = h('div', 'lg-dlg'); dlg.hidden = true; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
  const card = h('div', 'lg-card'), dTitle = h('div', 'lg-dt'), dBody = h('div', 'lg-db'), dChoices = h('div', 'lg-choices'), dField = h('textarea', 'lg-field'), dRow = h('div', 'lg-drow');
  card.append(dTitle, dBody, dChoices, dField, dRow); dlg.append(card); document.body.append(dlg);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.hidden = true; });
  // choices: labels to pick one of (the stamps); max: characters allowed in the field; a button's run(value, choice, button)
  // may return false to keep the dialog open
  function dialog({ title: t, body, field, readOnly = true, choices, max, buttons = [{ label: 'OK' }] }) {
    let pick = 0; dTitle.textContent = t; dBody.textContent = body || ''; dField.hidden = field == null; dField.value = field || ''; dField.readOnly = readOnly; dRow.replaceChildren();
    if (max) dField.maxLength = max; else dField.removeAttribute('maxlength');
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

  function render(s, owner) {
    title.textContent = (visiting ? `${s.name || '名無し'}さんの潟湖 · ` : (s.name ? `${s.name}の潟湖 · ` : '')) + titleOf(s.total);
    shells.textContent = visiting ? `累計 ${fmt(s.total)} シェル` : `🐚 ${fmt(s.shells)}`;
    rate.textContent = `毎秒 +${fmt(totalRate(s))}`;
    for (const r of rows) {
      const lv = s.lv[r.i], c = costOf(r.i, lv);
      r.nm.textContent = `${r.f.name}  Lv.${lv}`;
      r.sub.textContent = lv ? `毎秒 +${fmt(rateOf(r.i, lv))} · ${r.f.note}` : r.f.note;
      r.cost.textContent = visiting ? '' : `🐚 ${fmt(c)}`;
      r.b.disabled = visiting || s.shells < c; r.b.classList.toggle('lg-locked', !visiting && lv === 0 && s.shells < c);
    }
  }
  return { root, rows, btn, dialog, copy, floatText, render, show() { root.classList.add('on'); } };
}
