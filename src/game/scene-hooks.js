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
