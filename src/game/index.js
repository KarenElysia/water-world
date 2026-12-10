// Lagoon Revival: the idle game laid over the lagoon. Started from main.js; ?nogame leaves the plain scene.
import { FACILITIES, STAMPS, CREATURES, buy, tick, earn, offline, totalRate, tapValue, mailBonus, fmt, newState, shellOf, albumTitle, dexTitle, natureOf } from './state.js';
import { EFFECTS, unlocked, reward, addBuff, incomeMult, tapMult, activeBuffs, waterTap, pick } from './effects.js';
import { load, save, sanitize } from './save.js';
import { islandCode, readIsland, giftCode, readGift, saveCode, readSaveCode, SAVE_CODE } from './share.js';
import { makeHud } from './hud.js';
import { applyToScene, waterPoint, ripple, screenOf, lifeTargets } from './scene-hooks.js';

const VISIT_KEY = 'lagoon-revival-visit';
const goHome = () => { try { sessionStorage.removeItem(VISIT_KEY); } catch {} if (location.search) location.href = location.pathname; else location.reload(); };
// an island code on its own, or anywhere in a pasted address
const codeIn = (text) => (String(text).match(/I1\.[A-Za-z0-9_-]+/) || [null])[0];

// what each thing sounds like when tapped: [the bank's sound, loudness, pitch]
const SOUND = { palm: ['chime', 0.7, 1.2], gull: ['gull', 0.7, 1], boat: ['lap', 1, 0.8], fountain: ['lap', 1, 1.3], rainbow: ['chime', 0.8, 0.8], butterfly: ['bird', 0.5, 1.6], fish: ['lap', 1, 1.5], shell: ['chime', 0.6, 1.8],
  crab: ['chime', 0.5, 2.4], hermit: ['chime', 0.6, 0.6], pearl: ['chime', 0.9, 1.5], turtle: ['lap', 1, 0.7], egret: ['gull', 0.5, 1.3], dolphin: ['bird', 0.8, 0.8] };
const clock = () => performance.now() / 1000;

export function makeGame({ life, sea, camera, canvas, query, now = Date.now }) {
  const mine = load(now());
  // a friend's island: from ?visit= in the address, or from a code pasted in "友達の島へ" (pages that pass no query string)
  let pasted = null; try { pasted = sessionStorage.getItem(VISIT_KEY); } catch {}
  const visit = query.has('visit') ? readIsland(query.get('visit')) : pasted ? readIsland(pasted) : null;
  const s = visit ? Object.assign(newState(now()), visit) : mine;   // what is shown: my lagoon, or a friend's
  const hud = makeHud({ visiting: !!visit });
  let saveIn = 5, renderIn = 0, time = 0, frozen = false;   // frozen: a transfer code is being restored, so the old state must not be written over it
  const persist = () => { if (!frozen) save(mine, now()); };
  const today = () => Math.floor(now() / 864e5);
  const later = (opts) => setTimeout(() => hud.dialog(opts), 0);   // (a dialog opened from a button's run would be closed by that same click)
  // a Copy button that says what happened and keeps the dialog open
  const copyBtn = (label, text, main) => ({ label, main, run: (_, __, el) => { hud.copy(text).then((ok) => { el.textContent = ok ? 'コピーしました' : '選んで長押しでコピー'; }); return false; } });

  // visiting a friend's island puts its shell in the album (once per island)
  let newShell = null;
  if (visit && visit.id !== mine.id) {
    const had = mine.album[visit.id];
    if (had) had.n = visit.name; else if (Object.keys(mine.album).length < 300) { mine.album[visit.id] = { n: visit.name, d: today() }; newShell = shellOf(visit.id); }
    persist();
  }

  hud.rows.forEach((r) => r.b.addEventListener('click', () => { if (!visit && buy(s, r.i)) { applyToScene(life, s.lv); persist(); renderIn = 0; } }));

  if (visit) {
    hud.btn('ボトルメールを置く', 'mail').addEventListener('click', () => {
      if (visit.id === mine.id) return hud.dialog({ title: 'これはあなたの潟湖です', body: '友達の島コードを開いたときに、ボトルメールを置けます。' });
      hud.dialog({ title: 'ボトルメールを書く', body: `${visit.name || '島の持ち主'}さんへの一言 (20文字まで・空でもOK) とスタンプを選んでください。`, field: '', readOnly: false, max: 20, choices: STAMPS,
        buttons: [{ label: '作る', main: true, run: (msg, stamp) => {
          const first = mine.visits[visit.id] !== today(); let bonus = 0;
          if (first) { bonus = mailBonus(mine, 'visitor'); earn(mine, bonus); mine.visits[visit.id] = today(); persist(); }
          const code = giftCode(visit.id, mine.name, now(), Math.random, msg, stamp);
          later({ title: 'ボトルメールができました', body: `このコードを${visit.name || '島の持ち主'}さんに送ってください。受け取ると恵みが届きます。` + (first ? `\nお礼にあなたの潟湖へ ${fmt(bonus)} シェルが届きました。` : '\n(訪問のお礼は1日1回です)'),
            field: code, buttons: [copyBtn('コピー', code, true), { label: '閉じる' }] });
        } }, { label: 'やめる' }] });
    });
    hud.btn('自分の潟湖へ戻る', 'home').addEventListener('click', goHome);
  } else {
    hud.btn('島を共有', 'share').addEventListener('click', () => {
      const code = islandCode(s), url = `${location.origin}${location.pathname}?visit=${code}`;
      hud.dialog({ title: '島を共有', body: 'この島コードを友達に送ってください。友達は「友達の島へ」に貼り付けると、あなたの潟湖を見に来られます。ボトルメールをもらえるかも。', field: code,
        buttons: [copyBtn('コードをコピー', code, true), copyBtn('URLをコピー', url), { label: '閉じる' }] });
    });
    hud.btn('友達の島へ', 'visit').addEventListener('click', () => hud.dialog({ title: '友達の島へ', body: '友達から届いた島コード (I1.…) かURLを貼り付けてください。', field: '', readOnly: false,
      buttons: [{ label: '訪問する', main: true, run: (v) => {
        const c = codeIn(v);
        if (!c || !readIsland(c)) { setTimeout(() => hud.dialog({ title: '訪問できませんでした', body: '島コードが読めません。' }), 0); return; }
        persist(); try { sessionStorage.setItem(VISIT_KEY, c); } catch {} location.reload();
      } }, { label: 'やめる' }] }));
    hud.btn('ボトルメールを開く', 'mail').addEventListener('click', () => hud.dialog({ title: 'ボトルメールを開く', body: '友達から届いたコード (G1.…) を貼り付けてください。', field: '', readOnly: false,
      buttons: [{ label: '開く', main: true, run: (v) => {
        const g = readGift(v);
        const no = (body) => { setTimeout(() => hud.dialog({ title: '開けませんでした', body }), 0); };
        if (!g) return no('コードが読めません。');
        if (g.to !== s.id) return no('このボトルメールは別の潟湖あてです。');
        if (s.gifts.includes(g.key)) return no('このボトルメールはもう開けています。');
        const bonus = mailBonus(s, 'owner'); earn(s, bonus); s.gifts.push(g.key); s.inbox = [...s.inbox, { from: g.from, msg: g.msg, stamp: g.stamp, day: g.day }].slice(-50); persist(); renderIn = 0;
        later({ title: `${g.from || '名無し'}さんからのボトルメール`, body: `${STAMPS[g.stamp]} ${g.msg ? `「${g.msg}」\n` : ''}${fmt(bonus)} シェルが届きました。` });
      } }, { label: 'やめる' }] }));
    hud.btn('届いた手紙', 'letters').addEventListener('click', () => {
      const lines = [...s.inbox].reverse().map((m) => { const ago = today() - m.day; return `${STAMPS[m.stamp]} ${m.from || '名無し'}さん${m.msg ? ` 「${m.msg}」` : ''} · ${ago <= 0 ? '今日' : `${ago}日前`}`; });
      hud.dialog({ title: '届いた手紙', body: lines.length ? lines.join('\n') : 'まだ手紙は届いていません。島を共有して、友達に来てもらいましょう。' });
    });
    hud.btn('図鑑', 'dex').addEventListener('click', () => {
      const es = Object.entries(s.album), met = CREATURES.filter((c) => c.id in s.dex).length;
      hud.dialog({ title: `図鑑 · ${dexTitle(met)}`, cards: CREATURES.map((c) => ({ icon: c.icon, name: c.name, have: c.id in s.dex })),
        body: `生き物 ${met} / ${CREATURES.length} · 景色の中のものをタップして出会おう\n\n貝のアルバム · ${albumTitle(es.length)}\n` + (es.length ? `${es.map(([id, a]) => `🐚 ${shellOf(id)} — ${a.n || '名無し'}さんの島`).join('\n')}\n訪ねた島: ${es.length}` : '友達の島を訪ねると、その島の貝がここに並びます。') });
    });
    hud.btn('引き継ぎ', 'transfer').addEventListener('click', () => hud.dialog({ title: 'データの引き継ぎ', body: '別の端末やブラウザで続きから遊ぶためのコードです。「書き出す」で作ったコードを、新しい側の「読み込む」に貼り付けてください。',
      buttons: [{ label: '書き出す', main: true, run: () => { persist(); saveCode(mine).then((code) => hud.dialog({ title: '引き継ぎコード', body: 'コードを知っている人は、この潟湖をそのまま再現できます。公開の場には貼らないでください。', field: code, buttons: [copyBtn('コピー', code, true), { label: '閉じる' }] })); } },
        { label: '読み込む', run: () => { later({ title: '引き継ぎコードを読み込む', body: '書き出したコード (S1.…) を貼り付けてください。', field: '', readOnly: false, buttons: [{ label: '読み込む', main: true, run: (v) => {
          const bad = (body) => later({ title: '読み込めませんでした', body });
          if (!SAVE_CODE.test(v.replace(/\s+/g, ''))) { bad('引き継ぎコード (S1.…) が見つかりません。'); return; }
          readSaveCode(v).then((o) => { const n = sanitize(o, now()); if (!n) return bad('コードが壊れているか、途中で切れています。');
            hud.dialog({ title: '上書きして引き継ぎますか？', body: `今のデータは消え、${n.name || '名無し'}の潟湖 (累計 ${fmt(n.total)} シェル) に置き換わります。`, buttons: [{ label: '上書きする', main: true, run: () => {
              frozen = true; if (!save(n, now())) { frozen = false; bad('このブラウザには保存できませんでした。'); return; } location.reload(); } }, { label: 'やめる' }] }); });
        } }, { label: 'やめる' }] }); } }, { label: '閉じる' }] }));
    hud.btn('名前', 'name').addEventListener('click', () => hud.dialog({ title: '潟湖の名前', body: '共有したとき友達に見える名前です (16文字まで)。', field: s.name, readOnly: false,
      buttons: [{ label: '決定', main: true, run: (v) => { s.name = v.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 16); persist(); renderIn = 0; } }, { label: 'やめる' }] }));
  }

  // taps: on a creature or a thing in the lagoon (effects.js says what it gives), otherwise on the water: rings, and a few shells.
  // A drag is not a tap. Buffs and cooldowns live in memory, in real seconds.
  const ctx = { sound: null, providers: [] };   // main.js adds the nature and the animals here
  const buffs = {}, cool = new Map(), bucket = {};
  const fixed = lifeTargets(life), coarse = matchMedia('(pointer: coarse)').matches;
  const all = () => fixed.concat(...ctx.providers.map((p) => p.targets));
  const reachable = (x, y) => {
    const items = []; for (const tg of all()) { if (!tg.ok) continue; const sp = screenOf(camera, canvas, tg.pos, tg.r, coarse ? 34 : 26); if (sp) items.push({ tg, ...sp }); }
    return pick(items, x, y)?.tg || null;
  };
  const ready = (tg) => !visit && unlocked(tg.kind, s) && (cool.get(tg.key) || 0) <= clock();
  function tapTarget(tg, x, y) {
    tg.tap?.(time);
    const so = SOUND[tg.kind]; if (so && ctx.sound) ctx.sound.play(so[0], tg.pos, so[1], so[2]);
    const ef = EFFECTS[tg.kind];
    if (!ef || !ready(tg)) { if (!visit && ef && unlocked(tg.kind, s)) hud.floatText(x, y, '…また後で'); return; }
    cool.set(tg.key, clock() + ef.cd);
    const lines = [];
    const gain = reward(tg.kind, s); if (gain) { earn(s, gain); lines.push(`+${fmt(gain)}`); }
    const b = addBuff(buffs, tg.kind, clock()); if (b) lines.push(b.name);
    if (!(tg.kind in s.dex)) { s.dex[tg.kind] = today(); lines.push(`図鑑に ${ef.name} が載りました`); }
    hud.floatText(x, y, lines.join(' '));
    persist(); renderIn = 0;
  }
  let down = null, hoverAt = 0;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 450) return; down = null;
    const tg = reachable(e.clientX, e.clientY);
    if (tg) return tapTarget(tg, e.clientX, e.clientY);
    const p = waterPoint(camera, canvas, e.clientX, e.clientY); if (!p) return;
    ripple(sea, p, time);
    if (!visit && waterTap(bucket, clock())) { const v = tapValue(s) * tapMult(buffs, clock()); earn(s, v); hud.floatText(e.clientX, e.clientY, `+${fmt(v)}`); renderIn = 0; }
  });
  if (!coarse) canvas.addEventListener('pointermove', (e) => { if (e.buttons || performance.now() - hoverAt < 60) return; hoverAt = performance.now(); canvas.style.cursor = reachable(e.clientX, e.clientY) ? 'pointer' : ''; });
  life.splash = (p) => ripple(sea, p, time);
  addEventListener('visibilitychange', () => { if (document.hidden && !visit) persist(); });
  addEventListener('pagehide', () => { if (!visit) persist(); });

  applyToScene(life, s.lv);
  const away = visit ? null : offline(mine, now());

  return {
    state: s, hud, ctx, buffs, targets: all, visiting: !!visit,
    show() {
      hud.show(); hud.render(s);
      if (away && away.sec >= 60 && away.shells >= 1) {
        earn(mine, away.shells); persist(); hud.render(s);
        const hrs = Math.floor(away.sec / 3600), min = Math.floor((away.sec % 3600) / 60);
        hud.dialog({ title: '留守中の恵み', body: `${hrs ? hrs + '時間' : ''}${min}分のあいだに ${fmt(away.shells)} シェルが集まりました。` });
      } else if (newShell) hud.dialog({ title: '貝を拾いました', body: `${visit.name || '名無し'}さんの島で「${shellOf(visit.id)}」を拾いました。図鑑に追加されました。` });
      else if (!visit && mine.total === 0) hud.dialog({ title: 'ラグーン・リバイバルへようこそ', body: '寂れた潟湖を蘇らせましょう。\n水面をタップしてシェルを集め、施設を建てると、放っておいても恵みが増えていきます。\nカモメ・帆船・噴水が少しずつ戻ってきます。' });
    },
    update(t, dt) {
      time = t; const c = clock(), mult = incomeMult(buffs, c); if (!visit) tick(s, dt * mult);
      if ((renderIn -= dt) <= 0) { hud.render(s, mult); hud.setBuffs(activeBuffs(buffs, c)); renderIn = 0.25; }
      // rings over what answers to a tap (a few of the nearest, one kind at a time)
      if (!visit && hud.root.classList.contains('on')) { const seen = new Set(), pts = [];
        for (const tg of all()) { if (!tg.ok || seen.has(tg.kind) || !ready(tg)) continue; const sp = screenOf(camera, canvas, tg.pos, tg.r); if (!sp) continue; seen.add(tg.kind); pts.push({ x: sp.x, y: sp.y, d: camera.position.distanceTo(tg.pos) }); }
        hud.sparks(pts.sort((a, b) => a.d - b.d).slice(0, 6)); }
      if (!visit && (saveIn -= dt) <= 0) { persist(); saveIn = 5; }
    },
  };
}
export { FACILITIES };
