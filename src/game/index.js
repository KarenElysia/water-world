// Lagoon Revival: the idle game laid over the lagoon. Started from main.js; ?nogame leaves the plain scene.
import { FACILITIES, buy, tick, earn, offline, totalRate, tapValue, fmt, newState } from './state.js';
import { load, save } from './save.js';
import { islandCode, readIsland, giftCode, readGift } from './share.js';
import { makeHud } from './hud.js';
import { applyToScene, waterPoint, ripple } from './scene-hooks.js';

const VISIT_KEY = 'lagoon-revival-visit';
const goHome = () => { try { sessionStorage.removeItem(VISIT_KEY); } catch {} if (location.search) location.href = location.pathname; else location.reload(); };
// an island code on its own, or anywhere in a pasted address
const codeIn = (text) => (String(text).match(/I1\.[A-Za-z0-9_-]+/) || [null])[0];

export function makeGame({ life, sea, camera, canvas, query, now = Date.now }) {
  const mine = load(now());
  // a friend's island: from ?visit= in the address, or from a code pasted in "友達の島へ" (pages that pass no query string)
  let pasted = null; try { pasted = sessionStorage.getItem(VISIT_KEY); } catch {}
  const visit = query.has('visit') ? readIsland(query.get('visit')) : pasted ? readIsland(pasted) : null;
  const s = visit ? Object.assign(newState(now()), visit) : mine;   // what is shown: my lagoon, or a friend's
  const hud = makeHud({ visiting: !!visit });
  let saveIn = 5, renderIn = 0, time = 0;
  const persist = () => save(mine, now());

  hud.rows.forEach((r) => r.b.addEventListener('click', () => { if (!visit && buy(s, r.i)) { applyToScene(life, s.lv); persist(); renderIn = 0; } }));

  if (visit) {
    hud.btn('ボトルメールを置く').addEventListener('click', () => {
      if (visit.id === mine.id) return hud.dialog({ title: 'これはあなたの潟湖です', body: '友達の島コードを開いたときに、ボトルメールを置けます。' });
      const day = Math.floor(now() / 864e5), first = mine.visits[visit.id] !== day; let bonus = 0;
      if (first) { bonus = Math.max(50, totalRate(mine) * 300); earn(mine, bonus); mine.visits[visit.id] = day; persist(); }
      const code = giftCode(visit.id, mine.name);
      hud.dialog({ title: 'ボトルメールができました', body: `このコードを${visit.name || '島の持ち主'}さんに送ってください。受け取ると恵みが届きます。` + (first ? `\nお礼にあなたの潟湖へ ${fmt(bonus)} シェルが届きました。` : '\n(訪問のお礼は1日1回です)'),
        field: code, buttons: [{ label: 'コピー', main: true, run: () => { hud.copy(code); } }, { label: '閉じる' }] });
    });
    hud.btn('自分の潟湖へ戻る').addEventListener('click', goHome);
  } else {
    hud.btn('島を共有').addEventListener('click', () => {
      const code = islandCode(s), url = `${location.origin}${location.pathname}?visit=${code}`;
      hud.dialog({ title: '島を共有', body: 'この島コードを友達に送ってください。友達は「友達の島へ」に貼り付けると、あなたの潟湖を見に来られます。ボトルメールをもらえるかも。', field: code,
        buttons: [{ label: 'コードをコピー', main: true, run: () => { hud.copy(code); } }, { label: 'URLをコピー', run: () => { hud.copy(url); } }, { label: '閉じる' }] });
    });
    hud.btn('友達の島へ').addEventListener('click', () => hud.dialog({ title: '友達の島へ', body: '友達から届いた島コード (I1.…) かURLを貼り付けてください。', field: '', readOnly: false,
      buttons: [{ label: '訪問する', main: true, run: (v) => {
        const c = codeIn(v);
        if (!c || !readIsland(c)) { setTimeout(() => hud.dialog({ title: '訪問できませんでした', body: '島コードが読めません。' }), 0); return; }
        persist(); try { sessionStorage.setItem(VISIT_KEY, c); } catch {} location.reload();
      } }, { label: 'やめる' }] }));
    hud.btn('ボトルメールを開く').addEventListener('click', () => hud.dialog({ title: 'ボトルメールを開く', body: '友達から届いたコード (G1.…) を貼り付けてください。', field: '', readOnly: false,
      buttons: [{ label: '開く', main: true, run: (v) => {
        const g = readGift(v);
        const no = (body) => { setTimeout(() => hud.dialog({ title: '開けませんでした', body }), 0); };
        if (!g) return no('コードが読めません。');
        if (g.to !== s.id) return no('このボトルメールは別の潟湖あてです。');
        if (s.gifts.includes(g.key)) return no('このボトルメールはもう開けています。');
        const bonus = Math.max(100, totalRate(s) * 600); earn(s, bonus); s.gifts.push(g.key); persist(); renderIn = 0;
        setTimeout(() => hud.dialog({ title: `${g.from || '名無し'}さんからのボトルメール`, body: `${fmt(bonus)} シェルが届きました。` }), 0);
      } }, { label: 'やめる' }] }));
    hud.btn('名前').addEventListener('click', () => hud.dialog({ title: '潟湖の名前', body: '共有したとき友達に見える名前です (16文字まで)。', field: s.name, readOnly: false,
      buttons: [{ label: '決定', main: true, run: (v) => { s.name = v.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 16); persist(); renderIn = 0; } }, { label: 'やめる' }] }));
  }

  // taps on the water: rings, and a few shells (a drag is not a tap)
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 450) return; down = null;
    const p = waterPoint(camera, canvas, e.clientX, e.clientY); if (!p) return;
    ripple(sea, p, time);
    if (!visit) { const v = tapValue(s); earn(s, v); hud.floatText(e.clientX, e.clientY, `+${fmt(v)}`); renderIn = 0; }
  });
  addEventListener('visibilitychange', () => { if (document.hidden && !visit) persist(); });
  addEventListener('pagehide', () => { if (!visit) persist(); });

  applyToScene(life, s.lv);
  const away = visit ? null : offline(mine, now());

  return {
    state: s, hud, visiting: !!visit,
    show() {
      hud.show(); hud.render(s);
      if (away && away.sec >= 60 && away.shells >= 1) {
        earn(mine, away.shells); persist(); hud.render(s);
        const hrs = Math.floor(away.sec / 3600), min = Math.floor((away.sec % 3600) / 60);
        hud.dialog({ title: '留守中の恵み', body: `${hrs ? hrs + '時間' : ''}${min}分のあいだに ${fmt(away.shells)} シェルが集まりました。` });
      } else if (!visit && mine.total === 0) hud.dialog({ title: 'ラグーン・リバイバルへようこそ', body: '寂れた潟湖を蘇らせましょう。\n水面をタップしてシェルを集め、施設を建てると、放っておいても恵みが増えていきます。\nカモメ・帆船・噴水が少しずつ戻ってきます。' });
    },
    update(t, dt) {
      time = t; if (!visit) tick(s, dt);
      if ((renderIn -= dt) <= 0) { hud.render(s); renderIn = 0.25; }
      if (!visit && (saveIn -= dt) <= 0) { persist(); saveIn = 5; }
    },
  };
}
export { FACILITIES };
