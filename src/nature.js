// The green of the lagoon: grass and flowers on the rock tops and the sand islet, lily pads, butterflies, a jumping fish, shells on the beach,
// drifting petals. How much of it there is follows the island's "greenness" n (0..1, from the facility levels); a little is always there.
// Everything is instanced (a handful of draw calls); only the lily pads, the lotus and the fish are also drawn into the water's mirror. ?nonature leaves it out.
import * as THREE from 'three';
import { LAYOUT as L, ISLE, seaDepth } from './world.js';
import { rng } from './life.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const QZ = new THREE.Quaternion(), AZ = new THREE.Vector3(0, 0, 1);
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3(), UP = V(0, 1, 0);
const BASE = 0.3;   // the share of everything that is there at n = 0

// the land of the islet: a random dry spot (x, y, z) inside its ellipse
export function isleSpot(rnd, inset = 0.85, minY = 0.28) {
  for (let k = 0; k < 40; k++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * inset, lx = Math.cos(a) * r * ISLE.rx, lz = Math.sin(a) * r * ISLE.rz;
    const x = ISLE.x + lx * Math.cos(ISLE.turn) - lz * Math.sin(ISLE.turn), z = ISLE.z + lx * Math.sin(ISLE.turn) + lz * Math.cos(ISLE.turn), y = -seaDepth(x, z);
    if (y > minY) return V(x, y, z);
  }
  return V(ISLE.x, -seaDepth(ISLE.x, ISLE.z), ISLE.z);
}
// the flat tops of the rocks (not the arch)
const rockSpot = (I, rnd, f = 0.6) => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * I.R * f; return V(I.x + Math.cos(a) * r, I.H - 0.35, I.z + Math.sin(a) * r); };

function merge(parts) { // [{ g, color: [r,g,b] | fn(y) }] -> one geometry with vertex colours
  const pos = [], col = [], idx = []; let o = 0;
  for (const { g, color } of parts) {
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); const c = typeof color === 'function' ? color(p.getY(i)) : color; col.push(c[0], c[1], c[2]); }
    if (g.index) for (const i of g.index.array) idx.push(i + o); else for (let i = 0; i < p.count; i++) idx.push(i + o); o += p.count;
  }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); r.setIndex(idx); r.computeVertexNormals(); return r;
}
const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.layers.enable(1); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m; };

export function makeNature({ scene, waves, life }) {
  const rnd = rng(2026), time = { value: 0 }, targets = [];
  const mat = (o = {}) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, ...o }); return m; };
  const sway = (m, amp = 0.09) => { m.onBeforeCompile = (sh) => { sh.uniforms.uNT = time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uNT;').replace('#include <begin_vertex>',
      `#include <begin_vertex>\n{ float ph = instanceMatrix[3].x * 0.9 + instanceMatrix[3].z * 0.7; float k = max(position.y, 0.0); transformed.x += sin(uNT * 1.7 + ph) * ${amp.toFixed(3)} * k; transformed.z += cos(uNT * 1.3 + ph * 1.3) * ${amp.toFixed(3)} * 0.7 * k; }`); }; return m; };

  // ---- grass: a tuft of five blades, and small flowers in four colours ----
  const blade = (ang, h, lean) => { const g = new THREE.BufferGeometry(), c = Math.cos(ang), s = Math.sin(ang), w = 0.07;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-w * s, 0, w * c, w * s, 0, -w * c, lean * c, h, lean * s], 3)); g.setIndex([0, 1, 2]); return g; };
  const tuft = merge([0, 1, 2, 3, 4].map((i) => ({ g: blade(i * 1.26 + 0.3, 0.28 + 0.16 * ((i * 7) % 3) / 2, 0.09 * (i % 2 ? 1 : -1)), color: (y) => [0.16 + 0.9 * y, 0.5 + 0.9 * y, 0.14 + 0.3 * y] })));
  const grass = inst(tuft, sway(mat({ roughness: 0.9 }), 0.12), 900); const gData = [];
  const flowerG = merge([{ g: new THREE.OctahedronGeometry(0.1, 0).translate(0, 0.32, 0), color: [1, 1, 1] }, { g: new THREE.CylinderGeometry(0.012, 0.012, 0.32, 3).translate(0, 0.16, 0), color: [0.5, 0.5, 0.5] }]);
  const flowers = inst(flowerG, sway(mat({ roughness: 0.6 }), 0.12), 260); const fData = [], PETAL = [0xff7fa8, 0xffffff, 0xffd84a, 0xff9a52, 0xc79bff].map((h) => new THREE.Color(h));
  const spots = [];
  for (let i = 0; i < 380; i++) spots.push(isleSpot(rnd, 0.92));
  for (const I of L.islets) if (I.kind !== 'arch') for (let i = 0; i < (I.R > 8 ? 70 : 35); i++) spots.push(rockSpot(I, rnd, I.R > 8 ? 0.55 : 0.6));
  spots.sort(() => rnd() - 0.5);
  for (const p of spots) {
    if (gData.length < 900) gData.push({ p, s: 0.8 + rnd() * 0.9, r: rnd() * 6.28 });
    if (rnd() < 0.34 && fData.length < 260) fData.push({ p: p.clone().add(V((rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5)), s: 0.8 + rnd() * 0.5, c: PETAL[Math.floor(rnd() * PETAL.length)] });
  }
  gData.forEach((d, i) => { E.set(0, d.r, 0); Q.setFromEuler(E); M4.compose(d.p, Q, S.set(d.s, d.s, d.s)); grass.setMatrixAt(i, M4); });
  fData.forEach((d, i) => { E.set(0, rnd() * 6, 0); Q.setFromEuler(E); M4.compose(d.p, Q, S.set(d.s, d.s, d.s)); flowers.setMatrixAt(i, M4); flowers.setColorAt(i, d.c); });
  grass.instanceMatrix.needsUpdate = flowers.instanceMatrix.needsUpdate = true; flowers.instanceColor.needsUpdate = true;

  // ---- lily pads and lotus flowers in the shallows round the islet and the rocks ----
  const padG = merge([{ g: new THREE.CircleGeometry(0.6, 8).rotateX(-Math.PI / 2), color: [0.16, 0.5, 0.2] }]);
  const lotusG = merge([{ g: new THREE.ConeGeometry(0.26, 0.34, 7, 1, true).translate(0, 0.2, 0), color: [1, 1, 1] }]);
  const pads = inst(padG, mat({ roughness: 0.5 }), 70), lotus = inst(lotusG, mat({ roughness: 0.5 }), 70), pData = [];
  const sh = { h: 0, sx: 0, sz: 0 };
  for (let k = 0; k < 900 && pData.length < 70; k++) {
    const c = rnd() < 0.5 ? { x: ISLE.x, z: ISLE.z, rx: ISLE.rx + 9, rz: ISLE.rz + 8 } : { x: 30 + rnd() * 20, z: 30 + rnd() * 10, rx: 12, rz: 6 };
    const a = rnd() * 6.28, r = Math.sqrt(rnd()), x = c.x + Math.cos(a) * r * c.rx, z = c.z + Math.sin(a) * r * c.rz, d = seaDepth(x, z);
    if (d < 0.45 || d > 2.2 || Math.hypot(x - 14, z - 21) < 9 || Math.hypot(x - 47, z - 5) < 13) continue;   // not on the mosaic or the boat's round
    pData.push({ x, z, s: 0.7 + rnd() * 0.8, r: rnd() * 6.28, f: rnd() < 0.45, c: PETAL[Math.floor(rnd() * 2)] });
  }
  pData.forEach((d, i) => lotus.setColorAt(i, d.c));
  const lilies = (t) => { let nl = 0; for (let i = 0; i < pads.count; i++) { const d = pData[i];
    waves.sample(d.x, d.z, t, sh); E.set(sh.sz * 0.6, d.r, -sh.sx * 0.6); Q.setFromEuler(E); P.set(d.x, sh.h * 0.9 + 0.03, d.z); M4.compose(P, Q, S.set(d.s, d.s, d.s)); pads.setMatrixAt(i, M4);
    if (d.f) { P.y += 0.01; M4.compose(P, Q, S.set(d.s, d.s * (0.9 + 0.1 * Math.sin(t * 0.8 + d.r)), d.s)); lotus.setMatrixAt(nl++, M4); } }
    pads.instanceMatrix.needsUpdate = lotus.instanceMatrix.needsUpdate = true; return nl; };

  // ---- butterflies: two wings each, circling a patch of flowers ----
  const wingG = merge([{ g: (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.08, 0.3, 0, -0.2, 0.34, 0, 0.1, 0, 0, 0.1, 0.2, 0, 0.26, 0.05, 0, 0.02], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]); return g; })(), color: [1, 1, 1] }]);
  const NB = 14, wings = inst(wingG, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), NB * 2), bf = [];
  const BCOL = [0xff9a3c, 0xffe14a, 0xffffff, 0x7fc4ff, 0xff8fb8].map((h) => new THREE.Color(h));
  for (let i = 0; i < NB; i++) {
    const home = i < 8 ? isleSpot(rnd, 0.8) : (() => { const I = L.islets[i % L.islets.length]; return I.kind === 'arch' ? isleSpot(rnd) : rockSpot(I, rnd, 0.5); })();
    const b = { home, ph: rnd() * 6.28, sp: 0.5 + rnd() * 0.4, rad: 2 + rnd() * 3, hh: 0.9 + rnd() * 1.6, flee: -1, pos: home.clone().add(V(0, 1.2, 0)), yaw: 0 };
    bf.push(b); wings.setColorAt(i * 2, BCOL[i % 5]); wings.setColorAt(i * 2 + 1, BCOL[i % 5]);
    targets.push({ kind: 'butterfly', key: 'bf' + i, pos: b.pos, r: 0.9, ok: false, tap(t) { b.flee = t + 3; } });
  }
  const flutter = (t, dt, cnt) => {
    bf.forEach((b, i) => {
      const on = i < cnt, fl = t < b.flee; targets[i].ok = on;
      const k = t * b.sp * (fl ? 2.6 : 1) + b.ph, nx = b.home.x + Math.cos(k) * b.rad + Math.sin(k * 2.3) * 0.8, nz = b.home.z + Math.sin(k * 1.3) * b.rad * 0.7, ny = b.home.y + b.hh + Math.sin(k * 3.1) * 0.5 + (fl ? 1.8 : 0);
      const dx = nx - b.pos.x, dz = nz - b.pos.z; if (dx * dx + dz * dz > 1e-6) b.yaw = Math.atan2(dx, dz); b.pos.set(nx, ny, nz);
      const flap = Math.sin(t * (fl ? 30 : 18) + b.ph * 5) * 0.9 + 0.25;
      for (const side of [0, 1]) { const sg = side ? -1 : 1; Q.setFromEuler(E.set(0, b.yaw, 0)); Q.multiply(QZ.setFromAxisAngle(AZ, sg * flap));
        M4.compose(on ? b.pos : P.set(0, -50, 0), Q, S.set(sg, 1, 1)); wings.setMatrixAt(i * 2 + side, M4); }
    });
    wings.instanceMatrix.needsUpdate = true;
  };

  // ---- a fish that jumps now and then ----
  const fishG = merge([{ g: new THREE.SphereGeometry(0.5, 8, 6).scale(1, 0.32, 0.3), color: [0.78, 0.85, 0.92] }, { g: new THREE.ConeGeometry(0.2, 0.4, 4).rotateZ(Math.PI / 2).translate(-0.62, 0, 0).scale(1, 1.3, 0.4), color: [1, 0.6, 0.3] }]);
  const fishM = mat({ roughness: 0.3, metalness: 0.3 }), fishes = [0, 1, 2].map((i) => { const m = new THREE.Mesh(fishG, fishM); m.visible = false; m.layers.enable(1); m.frustumCulled = false; scene.add(m);
    const f = { m, wait: 2 + i * 3, t0: -1, a: V(0, 0, 0), b: V(0, 0, 0), pos: m.position, air: false };
    targets.push({ kind: 'fish', key: 'fish' + i, pos: m.position, r: 1.4, get ok() { return f.air; }, tap() {} }); return f; });
  const JUMP = 1.5;
  const jump = (t, dt) => { for (const f of fishes) {
    if (f.t0 < 0) { f.wait -= dt; if (f.wait > 0) continue;
      for (let k = 0; k < 30; k++) { const x = 12 + rnd() * 80, z = 8 + rnd() * 40; if (seaDepth(x, z) > 0.8 && seaDepth(x, z) < 6 && Math.hypot(x - 14, z - 21) > 8) { f.a.set(x, 0, z); break; } }
      const ang = rnd() * 6.28; f.b.set(f.a.x + Math.cos(ang) * 4, 0, f.a.z + Math.sin(ang) * 4); f.t0 = t; f.air = true; f.m.visible = true; life.splash?.(f.a); continue; }
    const u = (t - f.t0) / JUMP; if (u >= 1) { f.t0 = -1; f.air = false; f.m.visible = false; f.wait = 4 + rnd() * 6; life.splash?.(f.b); continue; }
    f.m.position.set(f.a.x + (f.b.x - f.a.x) * u, 1.7 * 4 * u * (1 - u), f.a.z + (f.b.z - f.a.z) * u);
    const dy = 1.7 * 4 * (1 - 2 * u), len = Math.hypot(f.b.x - f.a.x, f.b.z - f.a.z); f.m.rotation.set(0, -Math.atan2(f.b.z - f.a.z, f.b.x - f.a.x), Math.atan2(dy, len) * 0.9, 'YZX'); } };

  // ---- shells on the beach (the more 貝拾い, the more) ----
  const shellG = merge([{ g: new THREE.SphereGeometry(0.16, 7, 5).scale(1, 0.55, 0.85), color: [1, 1, 1] }]);
  const sTargets = [], NS = 16, shells = inst(shellG, mat({ roughness: 0.4 }), NS), sData = [], SC = [0xffd9c7, 0xfff1b8, 0xe8d8ff, 0xffc0d0].map((h) => new THREE.Color(h));
  for (let i = 0; i < NS; i++) { const p = isleSpot(rnd, 0.95, 0.15); p.y += 0.04; const d = { p, hide: -1, r: rnd() * 6, c: SC[i % 4] }; sData.push(d); shells.setColorAt(i, d.c);
    const tg = { kind: 'shell', key: 'shell' + i, pos: p, r: 0.7, ok: false, tap(t) { d.hide = t + 60; } }; targets.push(tg); sTargets.push(tg); }
  let laid = '';
  const placeShells = (t, cnt) => { const now = sData.map((d, i) => (i < cnt && t > d.hide ? 1 : 0)).join(''); if (now === laid) return; laid = now;   // they lie still: write only when one comes or goes
    sData.forEach((d, i) => { const on = i < cnt && t > d.hide; sTargets[i].ok = on; E.set(0, d.r, 0); Q.setFromEuler(E); M4.compose(d.p, Q, on ? S.set(1, 1, 1) : S.set(0, 0, 0)); shells.setMatrixAt(i, M4); }); shells.instanceMatrix.needsUpdate = true; };

  // ---- petals drifting by the camera ----
  const petalG = merge([{ g: new THREE.CircleGeometry(0.07, 5), color: [1, 1, 1] }]);
  const NP = 36, petals = new THREE.InstancedMesh(petalG, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }), NP); petals.frustumCulled = false; petals.count = NP;
  const pd = Array.from({ length: NP }, (_, i) => ({ x: rnd(), y: rnd(), z: rnd(), v: 0.4 + rnd() * 0.5, ph: rnd() * 6.28 })); for (let i = 0; i < NP; i++) petals.setColorAt(i, PETAL[i % 2 === 0 ? 0 : 1]);
  const drift = (t, cam) => { pd.forEach((d, i) => { const w = (v) => ((v % 1) + 1) % 1;
    const x = cam.x + (w(d.x + t * 0.004 * d.v) - 0.5) * 70, z = cam.z + (w(d.z - t * 0.006 * d.v) - 0.5) * 70, y = cam.y - 4 + (w(d.y - t * 0.012 * d.v)) * 22;
    E.set(t * d.v + d.ph, t * 0.7 + d.ph, 0); Q.setFromEuler(E); M4.compose(P.set(x + Math.sin(t * 0.8 + d.ph) * 1.5, y, z), Q, S.set(1, 1, 1)); petals.setMatrixAt(i, M4); }); petals.instanceMatrix.needsUpdate = true; };

  const group = new THREE.Group(), small = new THREE.Group(); small.add(grass, flowers, wings, shells, petals); group.add(small, pads, lotus); scene.add(group);
  const cur = { g: 0, f: 0, p: 0, b: 0 };
  return {
    group, small, targets, bf, fishes,
    // n: greenness 0..1; lv: the facility levels (shells follow 貝拾い)
    update(t, dt, camera, n, lv) {
      time.value = t; const want = BASE + (1 - BASE) * n, ease = Math.min(1, dt * 1.2);
      cur.g += (gData.length * want - cur.g) * ease; cur.f += (fData.length * want - cur.f) * ease; cur.p += (pData.length * want - cur.p) * ease; cur.b += (NB * (0.35 + 0.65 * n) - cur.b) * ease;
      grass.count = Math.round(cur.g); flowers.count = Math.round(cur.f); pads.count = Math.round(cur.p);
      const nl = lilies(t); lotus.count = Math.min(Math.round(cur.p * 0.5), nl);
      flutter(t, dt, Math.round(cur.b)); wings.count = Math.round(cur.b) * 2 > 0 ? NB * 2 : 0;
      jump(t, dt); placeShells(t, Math.min(NS, lv[0])); shells.count = NS; drift(t, camera.position);
    },
  };
}
