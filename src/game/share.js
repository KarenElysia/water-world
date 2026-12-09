// Sharing with no server: an island code is the visible part of a save, as base64url JSON in the address.
// A gift ("bottle mail") is a code a visitor makes for the island's owner; the owner redeems it once.
import { FACILITIES } from './state.js';

const b64 = (o) => { const b = new TextEncoder().encode(JSON.stringify(o)); let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = (str) => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0)))); };
const cleanName = (n) => String(n || '').replace(/[\u0000-\u001f]/g, '').slice(0, 16);
const isId = (x) => typeof x === 'string' && /^[0-9a-z]{1,8}$/.test(x);

export function islandCode(s) { return 'I1.' + b64({ i: s.id, n: s.name, l: s.lv, t: Math.floor(s.total) }); }
export function readIsland(code) {
  try {
    if (!code.startsWith('I1.')) return null; const o = unb64(code.slice(3));
    if (!isId(o.i) || !Array.isArray(o.l)) return null;
    const lv = FACILITIES.map((_, k) => Math.max(0, Math.min(9999, Math.floor(Number(o.l[k]) || 0))));
    return { id: o.i, name: cleanName(o.n), lv, total: Math.max(0, Number(o.t) || 0) };
  } catch { return null; }
}

export function giftCode(toId, fromName, now = Date.now(), rand = Math.random) { return 'G1.' + b64({ to: toId, f: cleanName(fromName), d: Math.floor(now / 864e5), r: Math.floor(rand() * 2 ** 32).toString(36) }); }
export function readGift(code) {
  try {
    code = code.trim(); if (!code.startsWith('G1.')) return null; const o = unb64(code.slice(3));
    if (!isId(o.to) || !isId(o.r) || !Number.isFinite(o.d)) return null;
    return { to: o.to, from: cleanName(o.f), day: o.d, key: o.d + ':' + o.r };
  } catch { return null; }
}
