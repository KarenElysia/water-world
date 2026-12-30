// What the facilities change in the lagoon: gulls come back, the sailboats set out, the fountain runs again.
import * as THREE from 'three';
const ID = { gull: 2, boat: 3, fountain: 4 };

export function applyToScene(life, lv) {
  if (!life) return;
  if (life.gulls) life.gulls.count = Math.min(11, lv[ID.gull] * 2);
  const boats = life.boats?.boats || [];
  boats.forEach((b, k) => { b.g.visible = lv[ID.boat] >= (k === 0 ? 1 : 5); });
  if (life.fountain) life.fountain.visible = lv[ID.fountain] >= 1;
}

// a tap on the water: where it lands on the sea (y = 0), or null
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
export function waterPoint(camera, canvas, x, y) {
  const r = canvas.getBoundingClientRect(); ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, hit) && hit.distanceTo(camera.position) < 600 ? hit.clone() : null;
}
// rings on the water where it was tapped (shares the sea's four ripple slots with the waterfall)
let slot = 3;
export function ripple(sea, p, t) { sea.shared.uRip.value[slot].set(p.x, p.z, t, 1.0); slot = slot === 3 ? 2 : 3; }

// where a point of the world lands on the screen, and how big a tap on it may be (px); null when it is behind the camera or off screen
const sv = new THREE.Vector3();
export function screenOf(camera, canvas, pos, r, minPx = 26) {
  sv.copy(pos).project(camera); if (sv.z > 1 || sv.z < -1 || Math.abs(sv.x) > 1.05 || Math.abs(sv.y) > 1.05) return null;
  const w = canvas.clientWidth, hgt = canvas.clientHeight, d = camera.position.distanceTo(pos);
  const px = (r * hgt) / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(d, 1));
  return { x: ((sv.x + 1) / 2) * w, y: ((1 - sv.y) / 2) * hgt, r: Math.max(minPx, Math.min(90, px)) };
}

// what the lagoon's own things offer to a tap: palms, gulls, boats, the fountain, the waterfall's rainbow
export function lifeTargets(life) {
  const out = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
  (life.palms || []).forEach((c, i) => out.push({ kind: 'palm', key: 'palm' + i, pos: c.pos, r: 2.6 * c.size, ok: true, tap: (t) => life.dropNut(i, t) }));
  (life.gulls?.birds || []).forEach((b, i) => out.push({ kind: 'gull', key: 'gull' + i, pos: b.p, r: 2.2, get ok() { return i < life.gulls.count; }, tap: (t) => life.scareGull(i, t) }));
  (life.boats?.boats || []).forEach((b, i) => out.push({ kind: 'boat', key: 'boat' + i, pos: b.g.position, r: 4.5, get ok() { return b.g.visible; }, tap: (t) => life.boostBoat(i, t) }));
  if (life.fountain) out.push({ kind: 'fountain', key: 'fountain', pos: life.jetPos, r: 3, get ok() { return life.fountain.visible; }, tap: (t) => life.surgeFountain(t) });
  const foot = life.fall?.foot; if (foot) out.push({ kind: 'rainbow', key: 'rainbow', pos: V(foot.x, 7, foot.z), r: 8, ok: true, tap: (t) => life.showRainbow(t) });
  return out;
}
