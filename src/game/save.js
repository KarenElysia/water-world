import { newState, FACILITIES, STAMPS, CREATURES } from './state.js';
const KEY = 'lagoon-revival-v1';

const isId = (x) => typeof x === 'string' && /^[0-9a-z]{1,8}$/.test(x);
const num = (x, max = 1e18) => (Number.isFinite(Number(x)) ? Math.min(max, Math.max(0, Number(x))) : 0);
const text = (x, n) => Array.from(String(x ?? '').replace(/[\u0000-\u001f\u007f]/g, '')).slice(0, n).join('');
const stampOf = (x) => (Number.isInteger(x) && x >= 0 && x < STAMPS.length ? x : 0);

// A save from the browser's storage or from a pasted transfer code: only known fields are copied, each clamped.
// (No Object.assign: a "__proto__" key in someone's code must not reach the state.)
export function sanitize(o, now = Date.now()) {
  if (!o || typeof o !== 'object' || o.v !== 1) return null;
  const s = newState(now);
  if (isId(o.id)) s.id = o.id;
  s.name = text(o.name, 16);
  s.shells = num(o.shells); s.total = Math.max(s.shells, num(o.total));
  s.lv = FACILITIES.map((_, i) => Math.floor(num(o.lv?.[i], 9999)));
  s.saved = num(o.saved, now) || now;
  s.gifts = Array.isArray(o.gifts) ? o.gifts.filter((g) => typeof g === 'string' && g.length <= 24).slice(-200) : [];
  if (o.visits && typeof o.visits === 'object') for (const k of Object.keys(o.visits).slice(0, 300)) if (isId(k)) s.visits[k] = Math.floor(num(o.visits[k], 1e7));
  if (o.album && typeof o.album === 'object') for (const k of Object.keys(o.album).slice(0, 300)) if (isId(k)) s.album[k] = { n: text(o.album[k]?.n, 16), d: Math.floor(num(o.album[k]?.d, 1e7)) };
  if (o.dex && typeof o.dex === 'object') for (const c of CREATURES) if (Object.prototype.hasOwnProperty.call(o.dex, c.id)) s.dex[c.id] = Math.floor(num(o.dex[c.id], 1e7));
  s.inbox = Array.isArray(o.inbox) ? o.inbox.slice(-50).map((m) => ({ from: text(m?.from, 16), msg: text(m?.msg, 20), stamp: stampOf(m?.stamp), day: Math.floor(num(m?.day, 1e7)) })) : [];
  return s;
}

export function load(now = Date.now()) {
  try { return sanitize(JSON.parse(localStorage.getItem(KEY) || 'null'), now) || newState(now); } catch { return newState(now); }
}
export function save(s, now = Date.now()) {
  s.saved = now; s.gifts = s.gifts.slice(-200); s.inbox = s.inbox.slice(-50);
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
