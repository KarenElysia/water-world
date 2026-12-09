import { newState, FACILITIES } from './state.js';
const KEY = 'lagoon-revival-v1';

export function load(now = Date.now()) {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!o || o.v !== 1) return newState(now);
    const s = newState(now); Object.assign(s, o);
    s.lv = FACILITIES.map((_, i) => Math.max(0, Math.floor(Number(o.lv?.[i]) || 0)));
    s.shells = Number(s.shells) || 0; s.total = Number(s.total) || 0; s.saved = Number(s.saved) || now;
    if (!Array.isArray(s.gifts)) s.gifts = []; if (!s.visits || typeof s.visits !== 'object') s.visits = {};
    return s;
  } catch { return newState(now); }
}
export function save(s, now = Date.now()) { s.saved = now; s.gifts = s.gifts.slice(-200); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }
