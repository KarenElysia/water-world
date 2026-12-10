// What tapping each thing in the lagoon does. Pure data and functions (no three.js), so the numbers can be tested in Node.
// sec: seconds of income given at once (min: at least this many shells); cd: seconds before the same one answers again;
// buff: a lasting effect { name, income (x), tap (x), dur (s) } kept in memory only; need(s): when the thing exists at all.
import { totalRate, natureOf } from './state.js';

const lv = (i, n = 1) => (s) => s.lv[i] >= n;
export const EFFECTS = {
  palm:      { name: 'ヤシの実', sec: 20, min: 2, cd: 30, need: () => true },
  gull:      { name: 'カモメ', sec: 15, min: 1, cd: 10, need: lv(2) },
  boat:      { name: '帆船', cd: 45, need: lv(3), buff: { id: 'wind', name: '追い風 ×1.25', income: 1.25, dur: 20 } },
  fountain:  { name: '噴水', cd: 40, need: lv(4), buff: { id: 'luck', name: '幸運の水 タップ×2', tap: 2, dur: 15 } },
  rainbow:   { name: '虹', cd: 60, need: () => true, buff: { id: 'rainbow', name: '虹の恵み ×1.15', income: 1.15, dur: 30 } },
  butterfly: { name: '蝶', sec: 10, min: 1, cd: 20, need: () => true },
  fish:      { name: '跳ねる魚', sec: 10, min: 1, cd: 15, need: () => true },
  shell:     { name: '浜の貝', sec: 6, min: 0.5, cd: 60, need: lv(0) },
  crab:      { name: '蟹', sec: 12, min: 1, cd: 40, need: () => true },
  hermit:    { name: 'ヤドカリ', sec: 10, min: 1, cd: 40, need: lv(0) },
  pearl:     { name: '真珠貝', sec: 40, min: 5, cd: 90, need: lv(1) },
  turtle:    { name: 'ウミガメ', cd: 90, need: (s) => natureOf(s) >= 0.3, buff: { id: 'slow', name: 'のんびりタイム ×1.2', income: 1.2, dur: 30 } },
  egret:     { name: 'サギ', sec: 15, min: 2, cd: 60, need: (s) => natureOf(s) >= 0.3 },
  dolphin:   { name: 'イルカ', sec: 120, min: 20, cd: 0, need: () => true },
};
export const unlocked = (kind, s) => !!EFFECTS[kind]?.need(s);
export const reward = (kind, s) => { const e = EFFECTS[kind]; return e?.sec ? Math.max(e.min, totalRate(s) * e.sec) : 0; };

// lasting effects: { id: { until, income, tap, name } }; the same one only renews (never stacks)
export function addBuff(buffs, kind, t) {
  const b = EFFECTS[kind]?.buff; if (!b) return null;
  buffs[b.id] = { until: t + b.dur, income: b.income || 1, tap: b.tap || 1, name: b.name }; return buffs[b.id];
}
const live = (buffs, t) => Object.values(buffs).filter((b) => b.until > t);
export const incomeMult = (buffs, t) => live(buffs, t).reduce((a, b) => a * b.income, 1);
export const tapMult = (buffs, t) => live(buffs, t).reduce((a, b) => a * b.tap, 1);
export const activeBuffs = (buffs, t) => live(buffs, t).map((b) => ({ name: b.name, left: b.until - t }));

// the water: at most `per` taps a second earn shells (a token bucket kept in `bucket`)
export function waterTap(bucket, t, per = 2) {
  bucket.n = Math.min(per, (bucket.n ?? per) + Math.max(0, t - (bucket.t ?? t)) * per); bucket.t = t;
  if (bucket.n < 1) return false; bucket.n -= 1; return true;
}

// the target nearest to a tap, by screen distance. items: [{ x, y, r }] in pixels; null if none is within reach
export function pick(items, x, y) {
  let best = null, bk = Infinity;
  for (const it of items) { const k = Math.hypot(it.x - x, it.y - y) / it.r; if (k <= 1 && k < bk) { bk = k; best = it; } }
  return best;
}
