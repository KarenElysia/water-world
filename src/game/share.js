// Sharing with no server. An island code is the visible part of a save; a gift ("bottle mail") is a code a visitor makes for
// the island's owner, with a short message and a stamp; a transfer code is a whole save, for moving to another browser.
import { FACILITIES, STAMPS } from './state.js';

const toB64 = (bytes) => { let s = ''; for (const c of bytes) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fromB64 = (str) => Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const b64 = (o) => toB64(new TextEncoder().encode(JSON.stringify(o)));
const unb64 = (str) => JSON.parse(new TextDecoder().decode(fromB64(str)));
export const cleanText = (t, max) => Array.from(String(t || '').replace(/[\u0000-\u001f\u007f]/g, '')).slice(0, max).join('');
const cleanName = (n) => cleanText(n, 16);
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

export function giftCode(toId, fromName, now = Date.now(), rand = Math.random, msg = '', stamp = 0) {
  return 'G1.' + b64({ to: toId, f: cleanName(fromName), d: Math.floor(now / 864e5), r: Math.floor(rand() * 2 ** 32).toString(36), m: cleanText(msg, 20), s: stamp });
}
export function readGift(code) {
  try {
    code = code.trim(); if (!code.startsWith('G1.')) return null; const o = unb64(code.slice(3));
    if (!isId(o.to) || !isId(o.r) || !Number.isFinite(o.d)) return null;
    return { to: o.to, from: cleanName(o.f), day: o.d, key: o.d + ':' + o.r, msg: cleanText(o.m, 20), stamp: Number.isInteger(o.s) && o.s >= 0 && o.s < STAMPS.length ? o.s : 0 };
  } catch { return null; }
}

// transfer code: S1.<z|r><base64url>.<8 hex of FNV-1a over the JSON>   (z: deflate-raw, r: plain, for browsers without CompressionStream)
const fnv = (b) => { let h = 0x811c9dc5; for (const x of b) { h ^= x; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };
const pipe = async (bytes, stream) => { const w = stream.writable.getWriter(), quiet = () => {}; w.write(bytes).catch(quiet); w.close().catch(quiet); w.closed.catch(quiet); return new Uint8Array(await new Response(stream.readable).arrayBuffer()); };
export const SAVE_CODE = /S1\.[zr][A-Za-z0-9_-]+\.[0-9a-f]{8}/;
export async function saveCode(state) {
  const bytes = new TextEncoder().encode(JSON.stringify(state)); let mode = 'r', out = bytes;
  try { if (typeof CompressionStream === 'function') { out = await pipe(bytes, new CompressionStream('deflate-raw')); mode = 'z'; } } catch { out = bytes; mode = 'r'; }
  return `S1.${mode}${toB64(out)}.${fnv(bytes)}`;
}
export async function readSaveCode(code) {
  try {
    const m = SAVE_CODE.exec(String(code).replace(/\s+/g, '')); if (!m) return null;
    const [, body, sum] = /^S1\.([zr][A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(m[0]);
    let bytes = fromB64(body.slice(1)); if (body[0] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    if (fnv(bytes) !== sum) return null;
    const o = JSON.parse(new TextDecoder().decode(bytes)); return o && typeof o === 'object' ? o : null;
  } catch { return null; }
}
