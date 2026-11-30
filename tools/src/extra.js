// Characters from PHY2ICK, TACOCRAFT, SUPER TAX EVASION 47 and Physick, for baking.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Human } from './phy/character.js';
import { maskMesh, wearMask } from './phy/mask.js';

// ---- TACOCRAFT's mob helpers (ported) ----
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_DISC = new THREE.CylinderGeometry(0.5, 0.5, 1, 20).rotateX(Math.PI / 2);
const UNIT_BALL = new THREE.SphereGeometry(0.5, 14, 10);
const mobMats = new Map();
function mobMat(color, mode) {
  const key = color + '|' + (mode || ''); let m = mobMats.get(key);
  if (!m) { m = mode === 'glow' ? new THREE.MeshBasicMaterial({ color }) : mode === 'glass' ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.15, transmission: 0, transparent: true, opacity: 0.78, clearcoat: 1, depthWrite: false }) : new THREE.MeshLambertMaterial({ color }); mobMats.set(key, m); }
  return m;
}
function part(parent, w, h, d, color, x, y, z, mode, geo) { const mesh = new THREE.Mesh(geo || UNIT_BOX, mobMat(color, mode)); mesh.scale.set(w, h, d); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; }
function pivot(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
function limb(parent, w, h, d, color, x, y, z) { const p = pivot(parent, x, y, z); part(p, w, h, d, color, 0, -h / 2, 0); return p; }
// TACOCRAFT's skeleton and slime, as written there
function buildSkeleton(g) {
  const BONE = '#dcdcd0', DARK = '#262626', rig = {};
  rig.legL = limb(g, 0.18, 0.8, 0.18, BONE, -0.12, 0.8, 0);
  rig.legR = limb(g, 0.18, 0.8, 0.18, BONE, 0.12, 0.8, 0);
  part(g, 0.5, 0.62, 0.24, BONE, 0, 1.11, 0);
  rig.head = pivot(g, 0, 1.42, 0);
  part(rig.head, 0.42, 0.42, 0.42, BONE, 0, 0.21, 0);
  part(rig.head, 0.1, 0.1, 0.04, DARK, -0.1, 0.26, 0.215); part(rig.head, 0.1, 0.1, 0.04, DARK, 0.1, 0.26, 0.215);
  part(rig.head, 0.05, 0.08, 0.04, DARK, 0, 0.17, 0.215);
  part(rig.head, 0.26, 0.05, 0.04, DARK, 0, 0.07, 0.215);
  rig.armL = limb(g, 0.13, 0.62, 0.13, BONE, -0.34, 1.38, 0);
  rig.armR = limb(g, 0.13, 0.62, 0.13, BONE, 0.34, 1.38, 0);
  part(rig.armR, 0.22, 0.05, 0.07, '#6b4a26', 0, -0.64, 0);
  part(rig.armR, 0.07, 0.8, 0.03, '#b9c2cc', 0, -1.05, 0);
  part(rig.armR, 0.03, 0.8, 0.035, '#e8eef4', 0, -1.05, 0);
  return rig;
}
function buildSlime(g, body, core) {
  const rig = {};
  const shine = '#' + new THREE.Color(body).lerp(new THREE.Color('#ffffff'), 0.55).getHexString();
  rig.body = pivot(g, 0, 0, 0);
  part(rig.body, 1.1, 0.82, 1.1, body, 0, 0.26, 0, 'glass', UNIT_BALL);
  part(rig.body, 0.85, 0.5, 0.85, core, 0, 0.2, 0, 'glass', UNIT_BALL);
  part(rig.body, 0.26, 0.14, 0.2, shine, 0.22, 0.52, 0.2, undefined, UNIT_BALL);
  part(rig.body, 0.1, 0.1, 0.08, shine, 0.42, 0.42, 0.18, undefined, UNIT_BALL);
  return rig;
}
export const PAUL_LOOK = { female: false, height: 1.72, build: 1.06, skin: 0xe6b694, hair: 0x6a4428, hairStyle: 'side', shirt: 0x1f8a8c, longSleeves: true, pants: 0x1f8a8c, shoes: 0x3a2618, suit: { shirt: 0xf3a6b8, tie: 0xe2b232, square: 0xe2b232 } };
const GLASS_LOOK = { female: false, height: 1.78, build: 1.0, skin: 0xe0ac86, hair: 0x2a1d14, hairStyle: 'beanie', shirt: 0x2b2f36, pants: 0x3a4a5e, shoes: 0x1a1a1a, longSleeves: true };
const ROYCE_LOOK = { female: false, height: 1.72, build: 1.3, skin: 0xc89a72, hair: 0x9a9a9a, hairStyle: 'bald', shirt: 0x34343a, longSleeves: true, pants: 0x26262a, shoes: 0x111111 };

function human(look, pose = 'stand', expr = null, extra = {}) {
  const h = new Human(look);
  if (expr) h.setMood(expr);
  for (let i = 0; i < 40; i++) h.update(0.05, { speed: 0, grounded: true, vy: 0, pose, ...extra });
  h.root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  return h;
}
function wheelchair() {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.8, roughness: 0.35 }), black = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.7 }), seat = new THREE.MeshStandardMaterial({ color: 0x3a1a14, roughness: 0.8 });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  for (const s of [-1, 1]) {
    add(new THREE.TorusGeometry(0.3, 0.025, 8, 28), black, s * 0.31, 0.32, -0.05, 0, Math.PI / 2, 0);
    add(new THREE.TorusGeometry(0.26, 0.008, 6, 28), steel, s * 0.34, 0.32, -0.05, 0, Math.PI / 2, 0);
    for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.006, 0.5, 0.006), steel, s * 0.31, 0.32, -0.05, i * Math.PI / 6, 0, 0);
    add(new THREE.TorusGeometry(0.07, 0.02, 6, 16), black, s * 0.24, 0.07, 0.42, 0, Math.PI / 2, 0);
    add(new THREE.BoxGeometry(0.03, 0.03, 0.6), steel, s * 0.25, 0.62, 0.1); // armrest
    add(new THREE.BoxGeometry(0.03, 0.55, 0.03), steel, s * 0.25, 0.62, -0.22);
    add(new THREE.BoxGeometry(0.03, 0.03, 0.3), steel, s * 0.25, 0.9, -0.3, 0.3);
  }
  add(new THREE.BoxGeometry(0.5, 0.06, 0.48), seat, 0, 0.48, 0.05);
  add(new THREE.BoxGeometry(0.5, 0.5, 0.05), seat, 0, 0.78, -0.22, -0.1);
  add(new THREE.BoxGeometry(0.4, 0.03, 0.16), steel, 0, 0.1, 0.45);
  // the bell, on the right armrest
  const brass = new THREE.MeshStandardMaterial({ color: 0xd8a92e, metalness: 1, roughness: 0.25 });
  const bell = add(new THREE.SphereGeometry(0.06, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), brass, 0.25, 0.66, 0.3);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.03), brass, 0.25, 0.73, 0.3);
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 16), black, 0.25, 0.645, 0.3);
  return g;
}
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const GLB = {};
// SUPER TAX EVASION 47's fix: old spec-gloss materials get a plain material with their diffuse texture (her real colours)
async function specGloss(g) {
  const json = g.parser.json, jobs = [];
  g.scene.traverse(o => {
    if (!o.isMesh) return;
    const a = g.parser.associations.get(o.material), md = a && json.materials && json.materials[a.materials];
    const sg = md && md.extensions && md.extensions.KHR_materials_pbrSpecularGlossiness;
    if (sg && sg.diffuseTexture) jobs.push(g.parser.getDependency('texture', sg.diffuseTexture.index).then(t => {
      t.colorSpace = THREE.SRGBColorSpace;
      o.material = new THREE.MeshLambertMaterial({ map: t, side: md.doubleSided ? THREE.DoubleSide : THREE.FrontSide });
    }));
  });
  await Promise.all(jobs);
}
export async function preloadGLB() {
  for (const [k, url] of [['ghost', 'glb/ghost.glb'], ['arm', 'glb/robotic_arm.glb'], ['evader', 'glb/character.glb']]) {
    try { GLB[k] = await loader.loadAsync(url); await specGloss(GLB[k]); } catch (e) { console.error('glb', k, e.message); }
  }
}
function fit(obj, height) { // scale so the bounding height = height, feet on y=0
  const b = new THREE.Box3().setFromObject(obj), h = b.max.y - b.min.y || 1, k = height / h;
  obj.scale.multiplyScalar(k); obj.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(obj); obj.position.y -= b2.min.y; const c = b2.getCenter(new THREE.Vector3()); obj.position.x -= c.x; obj.position.z -= c.z;
  return obj;
}
// returns { g, P:{ anim, eyes, head } } like the others
export function makeExtra(id) {
  const g = new THREE.Group(); let head = null;
  if (id === 'paul') { const h = human(PAUL_LOOK, 'stand', 'happy', { wave: true }); g.add(h.root); head = h.b.head; }
  else if (id === 'glass') { const h = human(GLASS_LOOK, 'stand', 'angry'); wearMask(h, maskMesh()); g.add(h.root); head = h.b.head; }
  else if (id === 'royce') { const h = human(ROYCE_LOOK, 'drive', 'angry'); h.root.position.set(0, -0.42, -0.02); g.add(h.root, wheelchair()); head = h.b.head; }
  else if (id === 'skeleton') { const holder = new THREE.Group(); const rig = buildSkeleton(holder); holder.scale.setScalar(1.12); g.add(holder);
    rig.armR.rotation.x = -0.5; rig.armL.rotation.x = -1.2; rig.armL.rotation.z = -0.3; rig.head.rotation.set(0.15, 0.2, 0.1); rig.legL.rotation.x = 0.15; rig.legR.rotation.x = -0.1; head = rig.head;
    // in the dark its eye sockets glow
    for (const x of [-0.1, 0.1]) { const e = part(rig.head, 0.06, 0.06, 0.02, '#ff3a2a', x, 0.26, 0.24, 'glow'); } }
  else if (id === 'slime') { const holder = new THREE.Group(); const rig = buildSlime(holder, '#55dd44', '#2a9d2a'); holder.scale.set(0.62, 0.58, 0.62); g.add(holder); head = rig.body;
  }
  else if (id === 'auditor' && GLB.ghost) { const o = GLB.ghost.scene.clone(true); fit(o, 1.45); g.add(o); head = o; }
  else if (id === 'arm' && GLB.arm) { const o = GLB.arm.scene.clone(true); fit(o, 2.2); g.add(o); head = o; }
  else if (id === 'evader' && GLB.evader) { const o = GLB.evader.scene.clone(true); fit(o, 1.8); g.add(o); head = o; }
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  return { g, P: { anim: () => {}, eyes: [], head } };
}
