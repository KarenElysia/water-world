// Lagoon Revival: the idle game's numbers. Pure functions only, so they can be tested in Node.
// A facility earns `rate` shells a second per level; every 10 levels doubles what it earns.
export const FACILITIES = [
  { id: 'shell', name: '貝拾い', icon: '🐚', cost: 10, rate: 0.1, note: '浜辺で貝を拾う' },
  { id: 'coral', name: 'サンゴ礁', icon: '🪸', cost: 60, rate: 0.5, note: '魚が集まり恵みが増える' },
  { id: 'gull', name: 'カモメの見張り', icon: '🕊', cost: 320, rate: 2, note: 'カモメが潟湖に戻ってくる' },
  { id: 'boat', name: '帆船', icon: '⛵', cost: 1600, rate: 8, note: '帆船が潟湖をめぐる' },
  { id: 'fountain', name: '東屋の噴水', icon: '⛲', cost: 9000, rate: 35, note: '東屋の噴水が蘇る' },
  { id: 'mill', name: '滝の水車', icon: '💧', cost: 60000, rate: 160, note: '滝の力で恵みを汲み上げる' },
];
export const GROWTH = 1.2, OFFLINE_CAP = 6 * 3600, OFFLINE_RATE = 0.35; // seconds; share of the income kept while away
// bottle mail: minutes of income (and a floor), for the owner who opens it and the visitor who writes it
export const MAIL = { owner: [2, 15], visitor: [1, 8] };
export const TAP_PER_SEC = 2;   // water taps beyond this many a second earn nothing (the rings still show)

export const TITLES = [[0, '寂れた潟湖'], [500, '小さな入り江'], [5e3, 'にぎわう浜'], [5e4, '帆船の港'], [5e5, '噴水の楽園'], [5e6, '伝説のラグーン']];

export function newState(now = Date.now(), rand = Math.random) {
  return { v: 1, id: Math.floor(rand() * 2 ** 32).toString(36), name: '', shells: 0, total: 0, lv: FACILITIES.map(() => 0), saved: now, gifts: [], visits: {}, album: {}, inbox: [], dex: {} };
}
// stamps on bottle mail, and the shell an island gives you (the same island always gives the same shell)
export const STAMPS = ['🐚', '🌸', '⛵', '🌅', '⭐', '🐠'];
export const SHELLS = ['ホタテ', 'サザエ', 'アサリ', 'タカラガイ', 'ヒトデ', 'ウニの殻', 'サンゴのかけら', '真珠貝', 'アワビ', 'ツノガイ', 'ホラガイ', 'シャコ貝'];
export const shellOf = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return SHELLS[h % SHELLS.length]; };
export const ALBUM_TITLES = [[0, '浜辺の旅人'], [3, '島めぐり見習い'], [7, '潮風の旅人'], [15, 'ラグーンの友']];
export const albumTitle = (n) => ALBUM_TITLES.reduce((t, [k, name]) => (n >= k ? name : t), ALBUM_TITLES[0][1]);

// creatures that can be met by tapping them; `dex` on the save is { id: first-met day }
export const CREATURES = [
  { id: 'palm', name: 'ヤシの実', icon: '🥥' }, { id: 'gull', name: 'カモメ', icon: '🕊' }, { id: 'boat', name: '帆船', icon: '⛵' },
  { id: 'butterfly', name: '蝶', icon: '🦋' }, { id: 'fish', name: '跳ねる魚', icon: '🐟' }, { id: 'crab', name: '蟹', icon: '🦀' },
  { id: 'hermit', name: 'ヤドカリ', icon: '🐚' }, { id: 'pearl', name: '真珠貝', icon: '🦪' }, { id: 'turtle', name: 'ウミガメ', icon: '🐢' },
  { id: 'egret', name: 'サギ', icon: '🪽' }, { id: 'dolphin', name: 'イルカ', icon: '🐬' }, { id: 'rainbow', name: '虹', icon: '🌈' },
];
export const DEX_TITLES = [[0, '見習い観察者'], [3, '潮だまりの友'], [7, '自然の語り部'], [11, '潟湖の守り人']];
export const dexTitle = (n) => DEX_TITLES.reduce((t, [k, name]) => (n >= k ? name : t), DEX_TITLES[0][1]);
export const isCreature = (id) => CREATURES.some((c) => c.id === id);

export const costOf = (i, lv) => Math.ceil(FACILITIES[i].cost * GROWTH ** lv);
export const mult = (lv) => 2 ** Math.floor(lv / 10);
export const rateOf = (i, lv) => FACILITIES[i].rate * lv * mult(lv);
export const totalRate = (s) => s.lv.reduce((a, lv, i) => a + rateOf(i, lv), 0);
export const tapValue = (s) => Math.max(0.2, totalRate(s) * 0.03);
// 0..1: how green the island has grown (sum of the facility levels / 80)
export const natureOf = (s) => Math.min(1, s.lv.reduce((a, b) => a + b, 0) / 80);
export const mailBonus = (s, who) => { const [min, floor] = MAIL[who]; return Math.max(floor, totalRate(s) * min * 60); };
export const titleOf = (total) => TITLES.reduce((t, [n, name]) => (total >= n ? name : t), TITLES[0][1]);

export function earn(s, n) { s.shells += n; s.total += n; }
export function tick(s, dt) { earn(s, totalRate(s) * dt); }
export function buy(s, i) {
  const c = costOf(i, s.lv[i]); if (s.shells < c) return false;
  s.shells -= c; s.lv[i]++; return true;
}
// what accrued while the page was closed: capped at OFFLINE_CAP
export function offline(s, now) { const sec = Math.min(OFFLINE_CAP, Math.max(0, (now - s.saved) / 1000)); return { sec, shells: totalRate(s) * sec * OFFLINE_RATE }; }

const UNITS = ['', '万', '億', '兆', '京'];
export function fmt(n) {
  if (n < 1e4) return n < 100 ? (Math.floor(n * 10) / 10).toString() : Math.floor(n).toLocaleString('ja-JP');
  let u = 0; while (n >= 1e4 && u < UNITS.length - 1) { n /= 1e4; u++; }
  return (n < 100 ? n.toFixed(2) : n < 1000 ? n.toFixed(1) : Math.floor(n).toString()) + UNITS[u];
}

// the number shown on the panel: soft rounding ("約1.2万"), so it reads as a mood and not a counter
export function softFmt(n) {
  if (n < 100) return Math.floor(n).toString();
  if (n < 1e4) return Math.floor(n).toLocaleString('ja-JP');
  return '約' + fmt(n);
}
// how the income is put in words
export const rateWords = (r) => (r <= 0 ? '静かな潮' : `ゆったり +${r < 10 ? (Math.round(r * 10) / 10).toString() : softFmt(r)} / 秒`);
// the shown number follows the real one upward with ease (dt in s), lands on it once close, and drops at once when shells are spent
export const follow = (shown, target, dt) => { const d = target - shown; if (d < 0) return target; return Math.abs(d) < Math.max(0.05, Math.abs(target) * 1e-4) ? target : shown + d * (1 - Math.exp(-dt * 3)); };
