// The small residents, all slow and gentle: crabs and hermit crabs on the sand islet, starfish, pearl clams, sea turtles at the surface,
// an egret, and now and then a school of dolphins far out. Built from a few rounded shapes; moved by hand each frame.
// Each one that can be tapped adds a target (see game/effects.js for what that gives).
// The Object3Ds below only carry the poses and are never in the scene: herd() copies them into one InstancedMesh per shape, all with one
// material, so eight crabs cost three draw calls and not twenty-four.
import * as THREE from 'three';
import { ISLE, seaDepth } from './world.js';
import { isleSpot } from './nature.js';
import { rng } from './life.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ground = (x, z) => -seaDepth(x, z);
const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(typeof c === 'function' ? c(g.attributes.position.getY(i)) : c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
function merge(list) { const pos = [], cl = [], idx = []; let o = 0;
  for (const g of list) { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); cl.push(c.getX(i), c.getY(i), c.getZ(i)); } for (const i of g.index.array) idx.push(i + o); o += p.count; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); r.setIndex(idx); r.computeVertexNormals(); return r; }
const ball = (r, sx, sy, sz, x, y, z, c, w = 10, h = 7) => col(new THREE.SphereGeometry(r, w, h).scale(sx, sy, sz).translate(x, y, z), c);
const rod = (r0, r1, len, x, y, z, rx, rz, c) => col(new THREE.CylinderGeometry(r1, r0, len, 5).translate(0, len / 2, 0).rotateX(rx).rotateZ(rz).translate(x, y, z), c);
const mesh = (g) => { const o = new THREE.Object3D(); o.shape = g; return o; };
// a mirrored copy, for parts scaled by -1: an InstancedMesh cannot turn the winding round for some of its instances only
const mirrored = (g) => { const r = g.clone().scale(-1, 1, 1), ix = r.index.array; for (let i = 0; i < ix.length; i += 3) { const k = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = k; } return r; };
const FLIP = new THREE.Matrix4().makeScale(-1, 1, 1), M = new THREE.Matrix4(), WHITE = new THREE.Color(1, 1, 1);

// one InstancedMesh per shape found under `tops`. draw(on) copies the poses of whatever is visible, or draws nothing
function herd(tops, mat, parent) {
  const sets = new Map();
  for (const top of tops) { top.updateMatrixWorld(); top.traverse((o) => { if (!o.shape) return;
    const flip = o.matrixWorld.determinant() < 0, key = o.shape.uuid + flip; if (!sets.has(key)) sets.set(key, { g: flip ? mirrored(o.shape) : o.shape, flip, list: [] }); sets.get(key).list.push(o); }); }
  for (const b of sets.values()) { const im = b.im = new THREE.InstancedMesh(b.g, mat, b.list.length); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.visible = false; im.layers.enable(1);
    if (b.list[0].tint) b.list.forEach((o, i) => im.setColorAt(i, WHITE)); parent.add(im); }
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  return (on) => {
    if (on) for (const top of tops) if (top.visible) top.updateMatrixWorld();
    for (const { im, flip, list } of sets.values()) {
      let k = 0;
      if (on) for (const o of list) { if (!shown(o)) continue; im.setMatrixAt(k, flip ? M.multiplyMatrices(o.matrixWorld, FLIP) : o.matrixWorld); if (o.tint) im.setColorAt(k, o.tint); k++; }
      im.count = k; im.visible = k > 0; if (k) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    }
  };
}

export function makeAnimals({ scene, waves, life }) {
  const rnd = rng(77), targets = [], root = new THREE.Group(), small = new THREE.Group(); scene.add(root, small);   // small: too little to be drawn into the mirror
  const sh = { h: 0, sx: 0, sz: 0 }, tg = (o) => { targets.push(o); return o; };

  // ---- crabs ----
  const RED = [0.9, 0.3, 0.2], DARK = [0.55, 0.15, 0.12];
  const bodyG = merge([ball(0.3, 1, 0.5, 0.75, 0, 0.14, 0, RED), ball(0.05, 1, 1, 1, -0.14, 0.3, 0.2, [0.1, 0.1, 0.1], 6, 5), ball(0.05, 1, 1, 1, 0.14, 0.3, 0.2, [0.1, 0.1, 0.1], 6, 5),
    ...[-1, 1].flatMap((sg) => [0, 1, 2].map((k) => rod(0.02, 0.012, 0.3, sg * 0.25, 0.1, -0.12 + k * 0.12, 0, -sg * 1.1 + 0.2 * k * sg, DARK)))]);
  const clawG = merge([ball(0.11, 1, 0.7, 1.4, 0, 0, 0.15, RED, 8, 6), ball(0.05, 1, 1, 2, 0.05, 0, 0.3, [1, 0.5, 0.4], 6, 5)]);
  const crabs = [];
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group(), b = mesh(bodyG), cl = [-1, 1].map((sg) => { const c = mesh(clawG); c.position.set(sg * 0.24, 0.15, 0.2); c.scale.x = sg; g.add(c); return c; }); g.add(b);
    const home = isleSpot(rnd, 0.8, 0.3), c = { g, cl, home, tgt: home.clone(), st: 'idle', t0: rnd() * 3, until: 0, speed: 0.3 + rnd() * 0.15, dir: 1, on: false };
    g.position.copy(home); g.scale.setScalar(0.8 + rnd() * 0.4); g.visible = false; crabs.push(c);
    tg({ kind: 'crab', key: 'crab' + i, pos: g.position, r: 0.55, get ok() { return c.on && c.st !== 'hide'; }, tap(t) { c.st = 'flee'; c.tgt = home.clone(); c.dir = Math.sign(c.tgt.x - g.position.x) || 1; } });
  }
  function crab(c, t, dt, on) {
    c.on = on; const g = c.g; if (!on) { g.visible = false; return; }
    if (c.st === 'hide') { if (t > c.until) { c.st = 'idle'; c.t0 = t; g.visible = true; g.position.copy(c.home); } else { g.visible = false; return; } }
    g.visible = true;
    if (c.st === 'idle') { if (t - c.t0 > 2 + (c.home.x * 7 % 3)) { c.st = 'walk'; c.tgt = isleSpot(rnd, 0.8, 0.3); } }
    if (c.st === 'walk' || c.st === 'flee') {
      const dx = c.tgt.x - g.position.x, dz = c.tgt.z - g.position.z, d = Math.hypot(dx, dz), sp = c.st === 'flee' ? 1.9 : c.speed;
      if (d < 0.12) { if (c.st === 'flee') { c.st = 'hide'; c.until = t + 8; g.visible = false; return; } c.st = 'idle'; c.t0 = t; }
      else { g.position.x += (dx / d) * sp * dt; g.position.z += (dz / d) * sp * dt; g.position.y = ground(g.position.x, g.position.z) + 0.01 + Math.abs(Math.sin(t * 16)) * 0.015; g.rotation.y = -Math.atan2(dz, dx); }
    }
    const wave = c.st === 'idle' ? Math.sin(t * 6 + c.home.x) * 0.5 + 0.7 : c.st === 'flee' ? 1.2 : 0.1;
    c.cl[0].rotation.x = -wave * 0.6; c.cl[1].rotation.x = -(c.st === 'idle' ? Math.sin(t * 6 + 1.6 + c.home.x) * 0.5 + 0.7 : wave) * 0.6;
  }

  // ---- hermit crabs ----
  const hShellG = merge([col(new THREE.ConeGeometry(0.17, 0.34, 9).rotateZ(0.5).translate(0, 0.17, -0.05), (y) => (Math.floor(y * 22) % 2 ? [0.98, 0.82, 0.76] : [0.85, 0.5, 0.55]))]);
  const hBodyG = merge([ball(0.09, 1.2, 0.8, 1.4, 0, 0.08, 0.14, [0.95, 0.5, 0.35], 8, 6), ball(0.03, 1, 1, 1, -0.05, 0.14, 0.24, [0.1, 0.1, 0.1], 5, 4), ball(0.03, 1, 1, 1, 0.05, 0.14, 0.24, [0.1, 0.1, 0.1], 5, 4)]);
  const hermits = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(), body = mesh(hBodyG), shell = mesh(hShellG); g.add(body, shell); const home = isleSpot(rnd, 0.85, 0.3);
    const h = { g, body, st: 'walk', tgt: home.clone(), until: 0, on: false, t0: 0 }; g.position.copy(home); g.visible = false; hermits.push(h);
    tg({ kind: 'hermit', key: 'hermit' + i, pos: g.position, r: 0.45, get ok() { return h.on; }, tap(t) { h.st = 'hide'; h.until = t + 6; } });
  }
  function hermit(h, t, dt, on) {
    h.on = on; const g = h.g; g.visible = on; if (!on) return;
    if (h.st === 'hide') { h.body.visible = false; if (t > h.until) { h.st = 'walk'; h.body.visible = true; } return; }
    h.body.visible = true; const dx = h.tgt.x - g.position.x, dz = h.tgt.z - g.position.z, d = Math.hypot(dx, dz);
    if (d < 0.1) { if (t - h.t0 > 3) { h.tgt = isleSpot(rnd, 0.85, 0.3); h.t0 = t; } } else { g.position.x += (dx / d) * 0.12 * dt; g.position.z += (dz / d) * 0.12 * dt; g.rotation.y = Math.atan2(dx, dz); h.t0 = t; }
    g.position.y = ground(g.position.x, g.position.z) + 0.01 + Math.abs(Math.sin(t * 5 + h.t0)) * 0.008; g.rotation.z = Math.sin(t * 5) * 0.05;
  }

  // ---- starfish (just there) ----
  const starG = merge([0, 1, 2, 3, 4].map((k) => col(new THREE.ConeGeometry(0.09, 0.42, 5).rotateZ(Math.PI / 2).translate(0.21, 0.03, 0).rotateY((k / 5) * Math.PI * 2), [1, 0.55, 0.32])).concat([ball(0.1, 1, 0.5, 1, 0, 0.03, 0, [1, 0.6, 0.4], 7, 5)]));
  const stars = Array.from({ length: 6 }, () => { const m = mesh(starG), p = isleSpot(rnd, 0.97, 0.1); m.position.copy(p); m.position.y += 0.02; m.rotation.y = rnd() * 6.28; m.scale.setScalar(0.8 + rnd() * 0.5); m.visible = false; return m; });

  // ---- pearl clams: open now and then, the pearl glints ----
  const lowG = merge([ball(0.25, 1, 0.4, 0.85, 0, 0.05, 0, [0.95, 0.78, 0.8], 10, 6)]);
  const upG = merge([ball(0.25, 1, 0.45, 0.85, 0, 0, 0.2, [0.9, 0.62, 0.7], 10, 6)]);
  const pearlG = ball(0.07, 1, 1, 1, 0, 0, 0, [1, 1, 1], 10, 8), clams = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(), lo = mesh(lowG), hinge = new THREE.Group(), up = mesh(upG), pearl = mesh(pearlG);
    hinge.position.set(0, 0.07, -0.2); up.position.set(0, 0.03, 0); hinge.add(up); pearl.position.set(0, 0.1, 0.02); pearl.tint = new THREE.Color(1, 1, 1);
    g.add(lo, hinge, pearl); const p = isleSpot(rnd, 0.97, 0.12); g.position.copy(p); g.position.y += 0.02; g.rotation.y = rnd() * 6.28; g.visible = false;
    const c = { g, hinge, pearl, open: 0, t0: rnd() * 6, force: -1, on: false }; clams.push(c);
    tg({ kind: 'pearl', key: 'pearl' + i, pos: g.position, r: 0.5, get ok() { return c.on; }, tap(t) { c.force = t + 4; } });
  }
  function clam(c, t, dt, on) {
    c.on = on; c.g.visible = on; if (!on) return;
    const cyc = (t * 0.2 + c.t0) % 1, want = t < c.force ? 1 : cyc < 0.3 ? Math.sin((cyc / 0.3) * Math.PI) : 0;
    c.open += (want - c.open) * Math.min(1, dt * 3); c.hinge.rotation.x = -c.open * 0.9; c.pearl.tint.setScalar(1.1 + c.open * (0.6 + 0.6 * Math.sin(t * 6)));
  }

  // ---- sea turtles at the surface ----
  const tShellG = merge([col(new THREE.SphereGeometry(0.62, 14, 9, 0, 6.283, 0, 1.57).scale(0.95, 0.5, 1.25), (y) => [0.24 + 0.2 * y, 0.34 + 0.2 * y, 0.16]), ball(0.4, 1, 0.3, 1.1, 0, -0.02, 0, [0.5, 0.6, 0.38], 10, 6)]);
  const headG = merge([ball(0.17, 1, 0.9, 1.25, 0, 0, 0, [0.72, 0.8, 0.5], 8, 6)]), flipG = merge([ball(0.13, 2.3, 0.3, 1, 0.3, 0, 0, [0.62, 0.72, 0.45], 8, 5)]);
  const turtles = [0, 1].map((i) => {
    const g = new THREE.Group(), shell = mesh(tShellG), head = mesh(headG), fl = [[-0.52, 0.5], [0.52, 0.5], [-0.46, -0.55], [0.46, -0.55]].map(([x, z], k) => { const f = mesh(flipG); f.position.set(x, -0.04, z); f.scale.x = x < 0 ? -1 : 1; g.add(f); return f; });
    head.position.set(0, 0.02, 0.85); g.add(shell, head); g.scale.setScalar(1.4); g.visible = false;
    const T = { g, head, fl, cx: 64 + i * -18, cz: 38 + i * 6, rx: 9 + i * 3, rz: 5, ph: i * 3, a: i * 2.2, wave: -1, on: false, pos: V(0, 0, 0) };
    tg({ kind: 'turtle', key: 'turtle' + i, pos: g.position, r: 1.2, get ok() { return T.on; }, tap(t) { T.wave = t + 3.5; } }); return T;
  });
  function turtle(T, t, dt, on) {
    T.on = on; T.g.visible = on; if (!on) return; const waving = t < T.wave;
    if (!waving) T.a += dt * 0.12;
    const x = T.cx + Math.cos(T.a) * T.rx, z = T.cz + Math.sin(T.a) * T.rz;
    waves.sample(x, z, t, sh); T.g.position.set(x, sh.h * 0.9 + 0.05, z); const target = Math.atan2(-Math.sin(T.a) * T.rx, Math.cos(T.a) * T.rz);
    T.g.rotation.y = target; T.g.rotation.x = sh.sz * 0.3; T.g.rotation.z = -sh.sx * 0.3;
    T.head.position.y = 0.02 + (waving ? 0.28 : 0.04 * Math.sin(t * 0.8 + T.ph)); T.head.rotation.x = waving ? -0.5 : 0;
    T.fl.forEach((f, k) => { f.rotation.z = (k % 2 ? 1 : -1) * (Math.sin(t * (waving ? 5 : 1.6) + k) * 0.35 + (waving && k === 1 ? -0.9 : 0)); });
  }

  // ---- an egret on the sand: tap it and it circles once and comes back ----
  const WH = [0.97, 0.97, 0.95], egret = (() => {
    const g = new THREE.Group(), body = mesh(merge([ball(0.3, 0.8, 0.8, 1.6, 0, 0.9, 0, WH, 10, 7)])), neck = new THREE.Group(), nk = mesh(merge([rod(0.06, 0.04, 0.7, 0, 0, 0, 0, 0, WH), ball(0.09, 1, 1, 1.4, 0, 0.75, 0.06, WH, 8, 6), col(new THREE.ConeGeometry(0.035, 0.28, 5).rotateX(Math.PI / 2).translate(0, 0.75, 0.25), [1, 0.78, 0.2])]));
    neck.position.set(0, 1.0, 0.38); neck.rotation.x = 0.5; neck.add(nk);
    const legs = [-1, 1].map((sg) => { const l = mesh(merge([rod(0.025, 0.02, 0.8, 0, 0, 0, 0, 0, [0.25, 0.22, 0.2])])); l.position.set(sg * 0.1, 0.05, 0); g.add(l); return l; });
    const wings = [-1, 1].map((sg) => { const w = new THREE.Group(), m = mesh(merge([ball(0.3, 3, 0.12, 0.9, sg * 0.5, 0, -0.05, WH, 8, 5)])); w.position.set(sg * 0.2, 1.0, 0); w.add(m); w.userData.sg = sg; g.add(w); return w; });
    g.add(body, neck); g.scale.setScalar(1.1); g.visible = false;
    return { g, neck, wings, legs, perch: isleSpot(rnd, 0.6, 0.35), st: 'stand', u: 0, on: false, R: 9 };
  })();
  tg({ kind: 'egret', key: 'egret0', pos: egret.g.position, r: 1.1, get ok() { return egret.on; }, tap(t) { if (egret.st === 'stand') { egret.st = 'fly'; egret.u = 0; } } });
  function egretUpdate(E, t, dt, on) {
    E.on = on; E.g.visible = on; if (!on) return; const g = E.g;
    if (E.st === 'fly') { E.u += dt / 9; if (E.u >= 1) { E.st = 'stand'; E.u = 0; } }
    if (E.st === 'stand') { g.position.copy(E.perch); g.rotation.set(0, 0.8, 0); E.neck.rotation.x = 0.5 + 0.12 * Math.sin(t * 0.7) + (Math.sin(t * 0.23) > 0.9 ? 0.5 : 0); E.wings.forEach((w) => { w.rotation.z = -w.userData.sg * 1.4; w.rotation.x = 0; }); E.legs.forEach((l) => { l.rotation.x = 0; });
    } else { const th = Math.PI + E.u * Math.PI * 2, c = { x: E.perch.x + E.R, z: E.perch.z }, up = Math.sin(Math.PI * Math.min(1, E.u * 1.0)) * 7;
      g.position.set(c.x + Math.cos(th) * E.R, E.perch.y + up, c.z + Math.sin(th) * E.R); g.rotation.set(0, Math.atan2(-Math.sin(th), Math.cos(th)) , 0); g.rotation.z = -0.15;
      E.neck.rotation.x = -0.2; E.wings.forEach((w) => { w.rotation.z = w.userData.sg * (0.3 + 0.7 * Math.sin(t * 9)); }); E.legs.forEach((l) => { l.rotation.x = 1.2; }); }
  }

  // ---- dolphins: a school jumps across the lagoon far out, now and then ----
  const dolG = merge([ball(0.6, 3, 0.75, 0.8, 0, 0, 0, [0.5, 0.6, 0.7], 12, 8), ball(0.3, 1.3, 0.5, 0.5, 2.2, -0.05, 0, [0.5, 0.6, 0.7], 8, 6), col(new THREE.ConeGeometry(0.28, 0.7, 4).rotateZ(Math.PI / 2 * 0).translate(0, 0.78, 0).scale(1, 1, 0.25), [0.42, 0.52, 0.62]), col(new THREE.ConeGeometry(0.4, 0.8, 3).rotateZ(Math.PI / 2).translate(-2.1, 0.05, 0).scale(1, 0.5, 2.4), [0.42, 0.52, 0.62])]);
  const dol = { list: [0, 1, 2].map((i) => { const m = mesh(dolG); m.visible = false; m.scale.setScalar(1.15 - 0.15 * i); return { m, air: false }; }), start: -1, next: 70 + rnd() * 50, z: -44 };
  dol.list.forEach((d, i) => tg({ kind: 'dolphin', key: 'dolphin' + i, pos: d.m.position, r: 3, get ok() { return d.air; }, tap() {} }));
  const JL = 1.7, GAP = 2.3, NJ = 4;
  function dolphins(t) {
    if (dol.start < 0) { if (t > dol.next) { dol.start = t; dol.z = -40 - rnd() * 12; dol.dir = rnd() < 0.5 ? 1 : -1; dol.x0 = dol.dir > 0 ? -10 : 96; } return; }
    let any = false;
    dol.list.forEach((d, i) => { const el = t - dol.start - i * 0.8, j = Math.floor(el / GAP), u = (el - j * GAP) / JL;
      if (el < 0 || j >= NJ || u > 1) { if (d.air) { d.air = false; d.m.visible = false; life.splash?.(d.m.position); } if (el >= 0 && j < NJ) any = true; if (el < 0) any = true; return; }
      any = true; if (!d.air) { d.air = true; d.m.visible = true; life.splash?.(V(dol.x0 + dol.dir * (j * 15 + 5) + i * 3, 0, dol.z + i * 4)); }
      const x = dol.x0 + dol.dir * (j * 15 + u * 9) + i * 3, y = 3.2 * 4 * u * (1 - u) - 0.5, z = dol.z + i * 4, dy = 3.2 * 4 * (1 - 2 * u) / 9;
      d.m.position.set(x, y, z); d.m.rotation.set(0, dol.dir > 0 ? 0 : Math.PI, Math.atan(dy) * dol.dir, 'YZX'); });
    if (!any) { dol.start = -1; dol.next = t + 300 + rnd() * 180; }
  }

  // ---- little lights drifting over the green ----
  const NF = 36, fp = new Float32Array(NF * 3), fd = Array.from({ length: NF }, () => ({ home: rnd() < 0.7 ? isleSpot(rnd, 0.9) : V(30 + rnd() * 5 - 2, 27, -85 + rnd() * 6), ph: rnd() * 6.28, sp: 0.2 + rnd() * 0.3 }));
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const fm = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.28, sizeAttenuation: true, color: 0xfff1b0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); fm.frustumCulled = false; small.add(fm);
  const motes = (t, n) => { fd.forEach((d, i) => { const k = t * d.sp + d.ph; fp.set([d.home.x + Math.cos(k) * 1.8, d.home.y + 0.9 + Math.sin(k * 1.7) * 0.5 + (i % 3) * 0.3, d.home.z + Math.sin(k * 1.3) * 1.5], i * 3); }); fg.attributes.position.needsUpdate = true; fg.setDrawRange(0, Math.round(NF * (0.3 + 0.7 * n))); };

  // ---- drawing: the land animals rest while the islet is out of view or too far to make them out ----
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide });
  const land = herd([...crabs, ...hermits, ...clams].map((c) => c.g).concat(stars), mat, small), bird = herd([egret.g], mat, small), swim = herd(turtles.map((T) => T.g), mat, root), far = herd(dol.list.map((d) => d.m), mat, root);
  const fr = new THREE.Frustum(), pv = new THREE.Matrix4(), isle = new THREE.Sphere(V(ISLE.x, 0.5, ISLE.z), ISLE.rx + 3), one = new THREE.Sphere(V(0, 0, 0), 3);

  return {
    small, targets, crabs, hermits, clams, turtles, egret, dolphins: dol, forceDolphins(t) { dol.next = t; },
    update(t, dt, camera, n, lv) {
      const nc = Math.round(2 + 6 * n), nh = lv[0] >= 1 ? Math.min(4, 1 + Math.floor(lv[0] / 4)) : 0, np = lv[1] >= 1 ? Math.min(3, 1 + Math.floor(lv[1] / 6)) : 0;
      crabs.forEach((c, i) => crab(c, t, dt, i < nc)); hermits.forEach((h, i) => hermit(h, t, dt, i < nh)); clams.forEach((c, i) => clam(c, t, dt, i < np));
      stars.forEach((m, i) => { m.visible = i < Math.round(1 + 5 * n); });
      turtles.forEach((T, i) => turtle(T, t, dt, n >= 0.3 && i < (n >= 0.7 ? 2 : 1))); egretUpdate(egret, t, dt, n >= 0.3);
      dolphins(t); motes(t, n);
      fr.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const near = camera.position.distanceTo(isle.center) < 130, seen = near && fr.intersectsSphere(isle);
      land(seen); bird(near && (seen || egret.st === 'fly')); swim(turtles.some((T) => T.on && fr.intersectsSphere(one.set(T.g.position, 3)))); far(true);
    },
  };
}
