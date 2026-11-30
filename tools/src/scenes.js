// Purgatory sets: the office and the camera rooms. Built once in three.js and baked to stills.
import * as THREE from 'three';
import { makeBucketBob, makeDucky, makeMayorStatesman, makeTomSalesman, makeMan, glowMats } from './pizzaplex.js';
import { Stalker } from './stalker.js';
import { makeExtra } from './extra.js';
const EXTRAS = ['paul', 'glass', 'royce', 'slime', 'skeleton', 'auditor', 'arm'];

// ---------- small helpers ----------
export const Mat = (c, o = {}) => new THREE.MeshStandardMaterial({
  color: c, roughness: o.r ?? 0.8, metalness: o.m ?? 0, map: o.map ?? null,
  emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, transparent: !!o.t, opacity: o.op ?? 1
});
export function box(parent, w, h, d, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
export function cyl(parent, rt, rb, h, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
export function plane(parent, w, h, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.receiveShadow = true; parent.add(m); return m;
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function grime(g, w, h, n = 400, a = 0.08) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${rnd() < 0.3 ? '60,10,8' : '0,0,0'},${a * rnd()})`;
    g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 24, 0, 7); g.fill();
  }
  // drips
  for (let i = 0; i < 30; i++) {
    const x = rnd() * w, len = 20 + rnd() * h * 0.5;
    g.fillStyle = `rgba(20,4,4,${0.08 + rnd() * 0.15})`; g.fillRect(x, 0, 1 + rnd() * 3, len);
  }
}
const T = {};
function textures() {
  if (T.ready) return T;
  T.wall = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#2b2326'; g.fillRect(0, 0, w, h);
    // tiles on the lower half, FNaF checker band, plaster above
    for (let y = 256; y < h; y += 32) for (let x = 0; x < w; x += 32) {
      const band = y >= 288 && y < 352;
      g.fillStyle = band ? (((x + y) / 32) % 2 ? '#141012' : '#6e1a1d') : (rnd() < 0.5 ? '#3a3236' : '#352d31');
      g.fillRect(x + 1, y + 1, 30, 30);
    }
    g.fillStyle = '#1a1416'; g.fillRect(0, 250, w, 8);
    grime(g, w, h, 500, 0.12);
    // cracks with a dull red glow
    g.strokeStyle = 'rgba(160,30,20,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { let x = rnd() * w, y = rnd() * 240; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (rnd() - 0.5) * 40; y += rnd() * 26; g.lineTo(x, y); } g.stroke(); }
  }, [3, 1]);
  T.floor = canvasTex(512, 512, (g, w, h) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#141113' : '#7d7470'; g.fillRect(x * 64, y * 64, 64, 64); }
    grime(g, w, h, 600, 0.18);
  }, [6, 6]);
  T.ceil = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1b1719'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#0c0a0b'; g.lineWidth = 4; for (let i = 0; i <= w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    grime(g, w, h, 120, 0.2);
  }, [6, 6]);
  T.hazard = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4a4d52'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 20) { g.fillStyle = '#3a3c40'; g.fillRect(0, y, w, 3); }
    g.save(); g.beginPath(); g.rect(0, h - 46, w, 46); g.clip();
    for (let i = -10; i < 20; i++) { g.fillStyle = i % 2 ? '#d9a400' : '#151515'; g.beginPath(); g.moveTo(i * 26, h); g.lineTo(i * 26 + 26, h); g.lineTo(i * 26 + 72, h - 46); g.lineTo(i * 26 + 46, h - 46); g.fill(); }
    g.restore(); grime(g, w, h, 160, 0.25);
  });
  T.wood = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#4a2e1c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(20,10,4,${0.2 + rnd() * 0.3})`; g.beginPath(); const y = rnd() * h; g.moveTo(0, y); g.bezierCurveTo(w / 3, y + 6, w / 2, y - 6, w, y + 2); g.stroke(); }
  });
  T.ready = true; return T;
}
function poster(title, sub, bg, fg, extra) {
  return canvasTex(256, 360, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (extra) extra(g, w, h);
    g.fillStyle = fg; g.textAlign = 'center'; g.font = 'bold 34px Impact, Arial Black, sans-serif';
    const lines = title.split('\n'); lines.forEach((l, i) => g.fillText(l, w / 2, 56 + i * 38));
    g.font = 'bold 17px Arial, sans-serif'; g.fillStyle = fg; sub.split('\n').forEach((l, i) => g.fillText(l, w / 2, h - 52 + i * 20));
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
    grime(g, w, h, 90, 0.18);
    // torn corner
    g.fillStyle = '#2b2326'; g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 40, 0); g.lineTo(w, 50); g.fill();
  });
}

// ---------- characters ----------
export function makeChar(id) {
  if (EXTRAS.includes(id)) return makeExtra(id);
  let c;
  if (id === 'bob') c = makeBucketBob();
  else if (id === 'ducky') c = makeDucky();
  else if (id === 'mayor') c = makeMayorStatesman();
  else if (id === 'tom') c = makeTomSalesman();
  else if (id === 'man') c = makeMan();
  else if (id === 'stalker') {
    const holder = new THREE.Group();
    const s = new Stalker({ scene: holder }, 0, 0);
    s.state = 'hunt'; s.phase = 0.6; s.t = 0.4; s._pose(1.6);
    s.group.position.set(0, 0, 0);
    holder.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material = o.material.clone(); o.material.color.multiplyScalar(0.6); } });
    return { g: holder, P: { anim: (t) => { s.t = t; s.phase = t * 3; s._pose(1.6); }, eyes: [], head: s.head, jaw: s.jaw }, stalker: s };
  }
  c.g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return c;
}
// glowing eyes at night, like the original viewer's night mode
export function nightEyes(k = 2.6) { glowMats.forEach(m => { m.emissiveIntensity = 0.12 + k; }); }
export function poseChar(c, t, perf = 0.15, lid = -0.6) {
  c.P.anim && c.P.anim(t, perf, 0.016);
  (c.P.eyes || []).forEach(e => { e.lid.rotation.x = lid; e.look.rotation.y = 0; });
}
export function face(obj, x, z) { obj.rotation.y = Math.atan2(x - obj.position.x, z - obj.position.z); }

// =====================================================================
// THE OFFICE — Sefreneth's desk in purgatory
// =====================================================================
export const OFFICE_CAM = { pos: [0, 1.42, 2.7], look: [0, 1.25, -3], fov: 64, w: 2400, h: 1000 };
export const OFFICE = {
  W: 3.6, D: 3.0, H: 3.3,
  leftDoor: { x: -3.6, z0: -2.0, z1: -0.5, h: 2.45 },
  rightDoor: { x: 3.6, z0: -2.0, z1: -0.5, h: 2.45 },
  window: { x0: -1.25, x1: 1.25, y0: 1.0, y1: 2.35 },
  vent: { x0: -3.3, x1: -2.4, y0: 0.32, y1: 0.95 },
};
export function buildOffice(scene, st = {}) {
  textures(); seed = 7;
  const t = textures(), O = OFFICE;
  scene.background = new THREE.Color(0x050203);
  scene.fog = new THREE.FogExp2(0x0a0304, 0.05);
  const wallM = Mat(0xffffff, { map: t.wall, r: 0.9 });
  const darkM = Mat(0x0d0a0b, { r: 0.9 });
  const trimM = Mat(0x2a2224, { r: 0.6, m: 0.3 });
  // floor / ceiling
  plane(scene, 30, 30, Mat(0xffffff, { map: t.floor, r: 0.7 }), 0, 0, 0, -Math.PI / 2);
  plane(scene, 30, 30, Mat(0xffffff, { map: t.ceil, r: 0.9 }), 0, O.H, 0, Math.PI / 2);
  // back wall with a window and a vent hole
  const W = O.W, D = O.D, w = O.window, v = O.vent;
  const backPieces = [
    [-W, w.x0, 0, O.H], [w.x1, W, 0, O.H], [w.x0, w.x1, 0, w.y0], [w.x0, w.x1, w.y1, O.H]];
  // left piece is split again for the vent
  backPieces.shift();
  backPieces.push([-W, v.x0, 0, O.H], [v.x1, w.x0, 0, O.H], [v.x0, v.x1, 0, v.y0], [v.x0, v.x1, v.y1, O.H]);
  for (const [x0, x1, y0, y1] of backPieces) {
    const m = box(scene, x1 - x0, y1 - y0, 0.2, wallM, (x0 + x1) / 2, (y0 + y1) / 2, -D - 0.1);
    m.material = wallM.clone(); m.material.map = t.wall.clone(); m.material.map.needsUpdate = true;
    m.material.map.repeat.set((x1 - x0) / 2.4, (y1 - y0) / O.H); m.material.map.offset.set(x0 / 2.4, y0 / O.H);
  }
  // window frame + glass
  const frameM = Mat(0x3b3236, { r: 0.5, m: 0.5 });
  box(scene, w.x1 - w.x0 + 0.2, 0.12, 0.3, frameM, 0, w.y0 - 0.02, -D + 0.02);
  box(scene, w.x1 - w.x0 + 0.2, 0.1, 0.26, frameM, 0, w.y1 + 0.03, -D);
  for (const x of [w.x0, 0, w.x1]) box(scene, 0.08, w.y1 - w.y0, 0.24, frameM, x, (w.y0 + w.y1) / 2, -D);
  plane(scene, w.x1 - w.x0, w.y1 - w.y0, Mat(0x6a7a80, { r: 0.05, m: 0.2, t: true, op: 0.12 }), 0, (w.y0 + w.y1) / 2, -D - 0.02);
  if (st.windowClosed) {
    box(scene, w.x1 - w.x0 + 0.1, w.y1 - w.y0 + 0.08, 0.06, Mat(0xffffff, { map: textures().hazard, r: 0.45, m: 0.6 }), 0, (w.y0 + w.y1) / 2, -D + 0.17);
  }
  // tape on the glass
  for (const [x, y, r] of [[-0.7, 2.1, 0.5], [0.8, 1.2, -0.4]]) box(scene, 0.5, 0.05, 0.005, Mat(0x9a8a60, { r: 0.9 }), x, y, -D + 0.03, 0, 0, r);
  // the front hall behind the window
  const hall = new THREE.Group(); scene.add(hall);
  box(hall, 3.4, 0.1, 10, darkM, 0, -0.05, -D - 5.2);
  plane(hall, 3.4, 10, Mat(0xffffff, { map: t.floor.clone(), r: 0.7 }), 0, 0.001, -D - 5.2, -Math.PI / 2);
  box(hall, 0.2, O.H, 10, wallM, -1.7, O.H / 2, -D - 5.2);
  box(hall, 0.2, O.H, 10, wallM, 1.7, O.H / 2, -D - 5.2);
  box(hall, 3.4, 0.2, 10, darkM, 0, O.H, -D - 5.2);
  box(hall, 3.4, O.H, 0.2, darkM, 0, O.H / 2, -D - 10.2);
  // a doorway of red light at the end of the hall
  box(hall, 1.0, 2.1, 0.05, Mat(0x000000, { e: 0xff2a14, ei: 1.4 }), 0, 1.05, -D - 10.05);
  const hl = new THREE.PointLight(0xff2a10, 8, 9, 1.6); hl.position.set(0, 1.6, -D - 8.8); hall.add(hl);
  // vent duct behind the hole
  box(scene, v.x1 - v.x0 + 0.1, 0.05, 1.6, trimM, (v.x0 + v.x1) / 2, v.y0 - 0.02, -D - 0.9);
  box(scene, v.x1 - v.x0 + 0.1, 0.05, 1.6, trimM, (v.x0 + v.x1) / 2, v.y1 + 0.02, -D - 0.9);
  box(scene, 0.05, v.y1 - v.y0, 1.6, trimM, v.x0 - 0.03, (v.y0 + v.y1) / 2, -D - 0.9);
  box(scene, 0.05, v.y1 - v.y0, 1.6, trimM, v.x1 + 0.03, (v.y0 + v.y1) / 2, -D - 0.9);
  box(scene, v.x1 - v.x0 + 0.16, 0.06, 0.06, frameM, (v.x0 + v.x1) / 2, v.y1 + 0.03, -D + 0.02);
  box(scene, v.x1 - v.x0 + 0.16, 0.06, 0.06, frameM, (v.x0 + v.x1) / 2, v.y0 - 0.03, -D + 0.02);
  // a bent grille hanging off the vent
  const grille = new THREE.Group(); grille.position.set(v.x1 + 0.05, v.y0 + 0.05, -D + 0.12); grille.rotation.set(0.1, -0.9, -0.5); scene.add(grille);
  for (let i = 0; i < 7; i++) box(grille, 0.03, 0.55, 0.02, frameM, 0.06 + i * 0.12, 0.28, 0);
  box(grille, 0.86, 0.04, 0.03, frameM, 0.43, 0.02, 0); box(grille, 0.86, 0.04, 0.03, frameM, 0.43, 0.54, 0);
  if (st.ventSealed) {
    box(scene, v.x1 - v.x0 + 0.12, v.y1 - v.y0 + 0.1, 0.06, Mat(0xffffff, { map: t.hazard, r: 0.5, m: 0.5 }), (v.x0 + v.x1) / 2, (v.y0 + v.y1) / 2, -D + 0.06);
  }
  // side walls with doorways
  for (const side of [-1, 1]) {
    const d = side < 0 ? O.leftDoor : O.rightDoor, x = side * W;
    const pieces = [[-D, d.z0, 0, O.H], [d.z1, 3.4, 0, O.H], [d.z0, d.z1, d.h, O.H]];
    for (const [z0, z1, y0, y1] of pieces) {
      const m = box(scene, 0.2, y1 - y0, z1 - z0, wallM, x + side * 0.1, (y0 + y1) / 2, (z0 + z1) / 2);
      m.material = wallM.clone(); m.material.map = t.wall.clone(); m.material.map.needsUpdate = true;
      m.material.map.repeat.set((z1 - z0) / 2.4, (y1 - y0) / O.H);
    }
    // doorframe
    const zc = (d.z0 + d.z1) / 2, dw = d.z1 - d.z0;
    box(scene, 0.32, 0.14, dw + 0.28, frameM, x, d.h + 0.07, zc);
    for (const z of [d.z0 - 0.07, d.z1 + 0.07]) box(scene, 0.32, d.h, 0.14, frameM, x, d.h / 2, z);
    // corridor beyond
    const cg = new THREE.Group(); scene.add(cg);
    box(cg, 6, 0.1, dw + 0.6, darkM, x + side * 3.1, -0.05, zc);
    plane(cg, 6, dw + 0.6, Mat(0xffffff, { map: t.floor.clone(), r: 0.7 }), x + side * 3.1, 0.002, zc, -Math.PI / 2);
    box(cg, 6, O.H, 0.2, wallM, x + side * 3.1, O.H / 2, d.z0 - 0.4);
    box(cg, 6, O.H, 0.2, wallM, x + side * 3.1, O.H / 2, d.z1 + 0.4);
    box(cg, 6, 0.2, dw + 0.8, darkM, x + side * 3.1, d.h + 0.1, zc);
    box(cg, 0.2, O.H, dw + 0.8, darkM, x + side * 6.1, O.H / 2, zc);
    const cl = new THREE.PointLight(0xa02818, 7, 7, 1.4); cl.position.set(x + side * 3.4, 2.2, zc); cg.add(cl);
    // shutter door
    if (side < 0 ? st.leftClosed : st.rightClosed) {
      box(scene, 0.1, d.h, dw + 0.1, Mat(0xffffff, { map: t.hazard, r: 0.45, m: 0.6 }), x + side * 0.02, d.h / 2, zc);
    } else {
      box(scene, 0.1, 0.16, dw + 0.1, Mat(0xffffff, { map: t.hazard, r: 0.45, m: 0.6 }), x + side * 0.02, d.h - 0.08, zc);
    }
    // door button panel
    const panel = new THREE.Group(); panel.position.set(x - side * 0.03, 1.3, d.z1 + 0.55); panel.rotation.y = -side * Math.PI / 2; scene.add(panel);
    box(panel, 0.32, 0.6, 0.05, Mat(0x6b6f74, { r: 0.4, m: 0.6 }), 0, 0, 0);
    const doorOn = side < 0 ? st.leftClosed : st.rightClosed;
    cyl(panel, 0.075, 0.075, 0.05, Mat(doorOn ? 0x30ff40 : 0xd01818, { e: doorOn ? 0x20ff30 : 0xff1010, ei: 0.9, r: 0.3 }), 0, 0.12, 0.04, Math.PI / 2);
    cyl(panel, 0.06, 0.06, 0.05, Mat(0xe0e0e0, { r: 0.3, e: 0x302010, ei: 0.4 }), 0, -0.13, 0.04, Math.PI / 2);
    // conduit to the door
    box(scene, 0.04, 0.04, 0.6, trimM, x - side * 0.05, 1.62, d.z1 + 0.25);
  }
  // front wall (behind the camera) so reflections don't leak
  box(scene, 2 * W, O.H, 0.2, wallM, 0, O.H / 2, 3.5);

  // ---- posters of the crimes ----
  const posters = [
    ['TACOCRAFT\n2.6', '"it\'s Terraria\nbut worse" ★☆☆☆☆', '#2a4f1c', '#ffd23f', -3.15, 1.85, -D + 0.01, 0, 0.05],
    ['PHYSICK', 'NOW AN OPEN WORLD\n(again)', '#1a2c4a', '#9fd8ff', -0.6, 2.75, -D + 0.01, 0, -0.02, 0.6],
    ['CASINO-\nATROCITY', 'GO DEEPER.\nTHE LIFT IS BROKEN.', '#3b0f12', '#ff4f4f', 2.0, 1.75, -D + 0.01, 0, -0.06],
    ['SUPER TAX\nEVASION 47', 'WANTED BY\nTHE IRS', '#4b3d10', '#fff0a0', 3.0, 2.2, -D + 0.01, 0, 0.08, 0.8],
    ['NAVALITY', 'all hands lost\n0 players online', '#0d2a33', '#7fe3ff', -3.48, 1.9, -1.0 + 1.9, Math.PI / 2, 0, 0.9],
    ['1/10', '"unfinished. buggy.\nI loved it" -nobody', '#111111', '#ff2222', 3.48, 1.8, 1.1, -Math.PI / 2, 0, 0.85],
  ];
  for (const [ti, su, bg, fg, x, y, z, ry, rz, s = 1] of posters) {
    plane(scene, 0.62 * s, 0.87 * s, Mat(0xffffff, { map: poster(ti, su, bg, fg), r: 0.85 }), x, y, z + (ry ? 0 : 0.005), 0, ry, rz);
  }
  // scrawled tally marks / text on the wall
  plane(scene, 1.8, 0.45, Mat(0xffffff, { t: true, map: canvasTex(512, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(150,15,10,0.85)'; g.font = 'bold 56px "Comic Sans MS", cursive';
    g.save(); g.translate(16, 80); g.rotate(-0.05); g.fillText('FINISH YOUR GAMES', 0, 0); g.restore();
  }), r: 1 }), 1.95, 0.62, -D + 0.01);

  // ---- ceiling bulb, cables ----
  cyl(scene, 0.008, 0.008, 0.7, Mat(0x111111), 0.1, O.H - 0.35, -0.2);
  const bulbM = Mat(0xfff0c0, { e: 0xffd890, ei: st.lightsOff ? 0 : 2.5 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), bulbM); bulb.position.set(0.1, O.H - 0.74, -0.2); scene.add(bulb);
  cyl(scene, 0.09, 0.05, 0.08, Mat(0x2a2a2a, { m: 0.6, r: 0.4 }), 0.1, O.H - 0.67, -0.2);
  for (let i = 0; i < 4; i++) {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-W, O.H - 0.1, -2.6 + i * 0.12), new THREE.Vector3(-1 + i * 0.3, O.H - 0.4 - i * 0.08, -2 + i * 0.3), new THREE.Vector3(W, O.H - 0.12, -2.4 + i * 0.2)]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.015, 6), Mat([0x111111, 0x3a0d0d, 0x1d2a1d, 0x222233][i])); m.castShadow = true; scene.add(m);
  }

  // ---- the desk ----
  const deskM = Mat(0xffffff, { map: t.wood, r: 0.7 });
  const desk = new THREE.Group(); desk.position.set(0, 0, 0.95); scene.add(desk);
  box(desk, 3.4, 0.08, 1.1, deskM, 0, 0.86, 0);
  box(desk, 3.3, 0.8, 0.05, Mat(0x2a1a10, { r: 0.8 }), 0, 0.42, -0.5);
  for (const sx of [-1, 1]) box(desk, 0.06, 0.82, 1.0, Mat(0x2a1a10), sx * 1.62, 0.41, 0);
  // CRT monitor
  const crt = new THREE.Group(); crt.position.set(0.15, 0.9, -0.1); crt.rotation.y = -0.08; desk.add(crt);
  const beige = Mat(0xbcb39a, { r: 0.6 });
  box(crt, 0.62, 0.5, 0.5, beige, 0, 0.3, 0); box(crt, 0.46, 0.38, 0.3, beige, 0, 0.3, -0.35);
  box(crt, 0.3, 0.05, 0.3, beige, 0, 0.025, 0);
  plane(crt, 0.5, 0.38, new THREE.MeshBasicMaterial({ color: st.lightsOff ? 0x555555 : 0xffffff, map: canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = '#062014'; g.fillRect(0, 0, w, h); g.fillStyle = '#3cff90'; g.font = '16px monospace';
    ['> build_game.exe', 'ERROR: game unfinished', 'ERROR: game unfinished', 'ERROR: game unfinish', '> push --force', 'REJECTED', '> _'].forEach((l, i) => g.fillText(l, 10, 24 + i * 24));
    for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, w, 1); }
  }) }), 0, 0.31, 0.252);
  const crtLight = new THREE.PointLight(0x2aff8a, st.lightsOff ? 0.1 : 0.35, 1.6, 2); crtLight.position.set(0, 0.35, 0.9); crt.add(crtLight);
  // desk fan
  const fan = new THREE.Group(); fan.position.set(1.05, 0.9, -0.15); fan.rotation.y = -0.5; desk.add(fan);
  const fanM = Mat(0x7a7f85, { m: 0.6, r: 0.35 });
  cyl(fan, 0.13, 0.15, 0.04, fanM, 0, 0.02, 0); cyl(fan, 0.02, 0.02, 0.32, fanM, 0, 0.2, 0);
  const cage = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.01, 6, 28), fanM); cage.position.set(0, 0.42, 0.05); fan.add(cage);
  for (let i = 0; i < 3; i++) { const b = box(fan, 0.06, 0.18, 0.01, Mat(0x2b3a4a), 0, 0.42, 0.06, 0, 0.3, i * 2.09); b.geometry.translate(0, 0.09, 0); }
  for (let i = 0; i < 8; i++) { const s = box(fan, 0.4, 0.006, 0.006, fanM, 0, 0.42, 0.08, 0, 0, i * Math.PI / 8); }
  // desk lamp
  const lamp = new THREE.Group(); lamp.position.set(1.4, 0.9, -0.35); desk.add(lamp);
  cyl(lamp, 0.1, 0.12, 0.03, Mat(0x1a1a1a, { m: 0.5 }), 0, 0.015, 0);
  box(lamp, 0.025, 0.5, 0.025, Mat(0x1a1a1a, { m: 0.5 }), 0, 0.26, 0, 0, 0, 0.25);
  cyl(lamp, 0.04, 0.13, 0.14, Mat(0x7a1a14, { m: 0.4, r: 0.4, side: THREE.DoubleSide }), -0.16, 0.48, 0.04, 0, 0, -0.8, 16);
  // papers, cartridges, mug, nameplate
  for (let i = 0; i < 9; i++) plane(desk, 0.22, 0.3, Mat(0xd8d2c0, { r: 1, side: THREE.DoubleSide }), -1.3 + rnd() * 2.6, 0.903 + i * 0.001, -0.2 + rnd() * 0.5, -Math.PI / 2, 0, rnd() * 3);
  const carts = [['TACOCRAFT', '#3b7a2a'], ['ALCHEMO', '#6a3b8a'], ['GOD OF TREE', '#2a6a3a'], ['NAVALITY', '#1a4a6a'], ['ATOMIC REHAB', '#6a5a10'], ['MS-95', '#20406a']];
  carts.forEach(([n, col], i) => {
    const m = box(desk, 0.16, 0.03, 0.2, Mat(0xffffff, { r: 0.6, map: canvasTex(128, 160, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 16px Arial'; g.textAlign = 'center'; g.fillText(n, w / 2, 90); g.fillStyle = '#ff2020'; g.font = 'bold 14px Arial'; g.fillText('UNFINISHED', w / 2, 140); }) }), -1.05 + (i % 3) * 0.2, 0.92 + Math.floor(i / 3) * 0.03, 0.28 - (i % 2) * 0.05, 0, rnd() * 0.6 - 0.3, 0);
  });
  const mug = cyl(desk, 0.05, 0.045, 0.11, Mat(0xe8e0d0, { r: 0.4 }), -0.45, 0.955, 0.25);
  const nameplate = box(desk, 0.34, 0.07, 0.04, Mat(0xffffff, { r: 0.4, m: 0.3, map: canvasTex(256, 48, (g, w, h) => { g.fillStyle = '#c9a24a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1a08'; g.font = 'bold 28px Georgia'; g.textAlign = 'center'; g.fillText('SEFRENETH', w / 2, 34); }) }), 0.15, 0.94, 0.42, -0.25, 0);

  // ---- lights ----
  scene.add(new THREE.HemisphereLight(0x6a4044, 0x140a0b, st.lightsOff ? 0.15 : 0.9));
  if (!st.lightsOff) {
    const bl = new THREE.PointLight(0xffc880, 16, 10, 1.5); bl.position.set(0.1, O.H - 0.85, -0.2); bl.castShadow = true; bl.shadow.mapSize.set(2048, 2048); bl.shadow.bias = -0.0008; scene.add(bl);
  }
  const lampL = new THREE.SpotLight(0xffb070, st.lightsOff ? 0 : 6, 4, 0.8, 0.6, 1.5); lampL.position.set(1.25, 1.4, 0.6); lampL.target.position.set(0.6, 0.9, 0.9); lampL.castShadow = true; scene.add(lampL, lampL.target);
  // red rim from below the window, purgatory glow
  const rim = new THREE.PointLight(0xff2010, 1.4, 6, 1.5); rim.position.set(0, 0.4, -2.4); scene.add(rim);
  return scene;
}
// where things stand in the office
export const SPOTS = {
  leftDoor: [-4.15, 0, -1.25], rightDoor: [4.15, 0, -1.25], window: [0, -0.55, -3.7], vent: [-2.85, -0.8, -3.55],
  leftDoor2: [-4.35, 0, -1.0], windowR: [-0.62, 0.72, -3.6], desk: [2.0, 0.55, -1.9],
  arm1: [-0.95, 2.35, 0.35], arm2: [-0.95, 1.7, 0.35], arm3: [-0.95, 1.08, 0.35],
  slime1: [-1.15, 0.9, 1.15], slime2: [-0.75, 1.02, -2.7], slime3: [1.55, 0.9, 1.25],
};

// =====================================================================
// CAMERA ROOMS
// =====================================================================
export const ROOMS = {
  cam1: { name: 'SHOWSTAGE', w: 9, d: 7 },
  cam2: { name: 'WEST HALL', w: 3.2, d: 12 },
  cam3: { name: 'EAST HALL', w: 3.2, d: 12 },
  cam4: { name: 'PRIZE CORNER', w: 7, d: 6 },
  cam5: { name: 'THE LIBRARY', w: 8, d: 8 },
  cam6: { name: 'THE BACKLOG', w: 8, d: 7 },
  cam7: { name: 'THE DUNGEON', w: 7, d: 8 },
};
function shell(scene, w, d, h, opt = {}) {
  const t = textures();
  scene.background = new THREE.Color(0x030102);
  scene.fog = new THREE.FogExp2(0x060203, opt.fog ?? 0.06);
  const wallM = Mat(0xffffff, { map: t.wall, r: 0.9 });
  plane(scene, w, d, Mat(0xffffff, { map: t.floor, r: 0.7 }), 0, 0, 0, -Math.PI / 2);
  plane(scene, w, d, Mat(0xffffff, { map: t.ceil, r: 0.9 }), 0, h, 0, Math.PI / 2);
  box(scene, w, h, 0.2, wallM, 0, h / 2, -d / 2 - 0.1);
  box(scene, w, h, 0.2, wallM, 0, h / 2, d / 2 + 0.1);
  box(scene, 0.2, h, d, wallM, -w / 2 - 0.1, h / 2, 0);
  box(scene, 0.2, h, d, wallM, w / 2 + 0.1, h / 2, 0);
  scene.add(new THREE.HemisphereLight(0x5a3a3e, 0x100809, 1.0));
}
export function buildRoom(scene, id, st = {}) {
  textures(); seed = 11;
  const t = textures(), R = ROOMS[id];
  const cam = { pos: [0, 2.6, 0], look: [0, 1, 0], fov: 68 };
  if (id === 'cam1') {
    shell(scene, 9, 7, 3.6);
    // the stage
    const planksM = Mat(0x5a3418, { r: 0.7 });
    box(scene, 7, 0.6, 2.6, planksM, 0, 0.3, -2.1);
    box(scene, 7.05, 0.1, 0.1, Mat(0xb08a2a, { m: 0.8, r: 0.3 }), 0, 0.6, -0.8);
    const curtainM = Mat(0x5c0c14, { r: 0.85 });
    for (let i = 0; i < 30; i++) cyl(scene, 0.16, 0.16, 3.1, curtainM, -3.5 + i * 0.24, 2.05, -3.35, 0, 0, 0, 10);
    plane(scene, 4.2, 0.6, Mat(0xffffff, { map: canvasTex(1024, 140, (g, w, h) => { g.fillStyle = '#3a0a0e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#c9a24a'; g.font = 'bold 80px Impact, Arial Black'; g.textAlign = 'center'; g.fillText('NOW SHOWING: NOTHING', w / 2, 100); }) }), 0, 3.05, -3.1);
    // tables, a party hat
    for (const [x, z] of [[-2.5, 1.2], [0.4, 1.8], [2.8, 0.9]]) {
      cyl(scene, 0.7, 0.7, 0.05, Mat(0x8a1a1a, { r: 0.6 }), x, 0.75, z); cyl(scene, 0.06, 0.06, 0.75, Mat(0x222222, { m: 0.6 }), x, 0.37, z);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.25, 12), Mat(0x2a7ad0)); hat.position.set(x + 0.2, 0.9, z); hat.rotation.z = 1.2; scene.add(hat);
    }
    for (const x of [-2.2, 2.2]) { const s = new THREE.SpotLight(0xffe0b0, 30, 9, 0.45, 0.6, 1.6); s.position.set(x, 3.4, 0.5); s.target.position.set(x * 0.6, 0.6, -2.1); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); scene.add(s, s.target); }
    Object.assign(cam, { pos: [3.6, 3.1, 3.0], look: [-0.4, 1.0, -1.6], fov: 66 });
  } else if (id === 'cam2' || id === 'cam3') {
    shell(scene, 3.2, 12, 3.2, { fog: 0.09 });
    const s = id === 'cam2' ? 1 : -1;
    for (let i = 0; i < 4; i++) {
      const z = 4 - i * 3;
      const l = new THREE.PointLight(i === 2 ? 0x000000 : 0xffc890, i === 1 ? 2.4 : 4, 4, 1.6); l.position.set(0, 2.9, z); scene.add(l);
      cyl(scene, 0.15, 0.2, 0.08, Mat(0x2a2a2a, { e: 0xffd090, ei: i === 2 ? 0 : 0.9 }), 0, 3.14, z);
    }
    // children's drawings — here, drawings of bad games
    const names = ['TACOCRAFT', 'PHYSICK', 'GOD OF TREE', 'ALCHEMO', 'MS-95', 'NAVALITY'];
    for (let i = 0; i < 6; i++) plane(scene, 0.42, 0.32, Mat(0xffffff, { map: canvasTex(128, 96, (g, w, h) => { g.fillStyle = '#e8e0cc'; g.fillRect(0, 0, w, h); g.strokeStyle = ['#d02020', '#2050d0', '#20a040'][i % 3]; g.lineWidth = 4; g.beginPath(); g.arc(64, 40, 22, 0, 6.3); g.moveTo(40, 80); g.lineTo(88, 80); g.stroke(); g.fillStyle = '#222'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText(names[i], 64, 92); }) }), s * -1.58, 1.5 + (i % 2) * 0.4, 3.5 - i * 1.3, 0, s * Math.PI / 2, (rnd() - 0.5) * 0.3);
    box(scene, 0.05, 0.05, 12, Mat(0x2a2224, { m: 0.4 }), s * 1.5, 2.9, 0);
    Object.assign(cam, { pos: [s * 0.35, 2.8, 5.5], look: [s * -0.1, 1.1, -4], fov: 62 });
  } else if (id === 'cam4') {
    shell(scene, 7, 6, 3.4);
    // prize counter and shelves of plush
    box(scene, 4, 1.0, 0.7, Mat(0x6a1a20, { r: 0.6 }), 0.6, 0.5, 0.2);
    box(scene, 4.1, 0.06, 0.8, Mat(0xc9a24a, { m: 0.7, r: 0.3 }), 0.6, 1.03, 0.2);
    for (let r = 0; r < 3; r++) { box(scene, 5, 0.05, 0.5, Mat(0x3a2a1a), 0.8, 0.8 + r * 0.7, -2.7); for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), Mat([0xd04040, 0xe0c040, 0x40a0d0, 0x60c060][(i + r) % 4], { r: 0.95 })); b.position.set(-1.4 + i * 0.5, 0.96 + r * 0.7, -2.7); b.castShadow = true; scene.add(b); } }
    plane(scene, 2.4, 0.5, Mat(0xffffff, { map: canvasTex(768, 160, (g, w, h) => { g.fillStyle = '#d9a400'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a0808'; g.font = 'bold 96px Impact, Arial Black'; g.textAlign = 'center'; g.fillText('PRIZES', w / 2, 120); }) }), 0.8, 3.0, -2.95);
    // the music box itself: a giant gift box, lid open
    const gift = new THREE.Group(); gift.position.set(-1.9, 0, -1.4); scene.add(gift);
    const giftM = Mat(0x1a1a1a, { r: 0.5 }), ribbon = Mat(0xa01020, { r: 0.4 });
    box(gift, 1.3, 1.2, 1.3, giftM, 0, 0.6, 0);
    box(gift, 0.18, 1.21, 1.31, ribbon, 0, 0.6, 0); box(gift, 1.31, 1.21, 0.18, ribbon, 0, 0.6, 0);
    const lid = box(gift, 1.4, 0.15, 1.4, giftM, 0, 1.25, -0.75, -1.3, 0, 0);
    // big brass wind key on the side
    cyl(gift, 0.05, 0.05, 0.4, Mat(0xc9a24a, { m: 0.8, r: 0.3 }), 0.85, 0.6, 0, 0, 0, Math.PI / 2);
    box(gift, 0.06, 0.5, 0.2, Mat(0xc9a24a, { m: 0.8, r: 0.3 }), 1.05, 0.6, 0);
    const s1 = new THREE.SpotLight(0xffd8b0, 26, 8, 0.6, 0.6, 1.6); s1.position.set(-0.5, 3.3, 1.5); s1.target.position.set(-1.6, 0.8, -1.4); s1.castShadow = true; scene.add(s1, s1.target);
    const s2 = new THREE.PointLight(0xffc080, 4, 6, 1.6); s2.position.set(1.5, 2.8, 0.5); scene.add(s2);
    Object.assign(cam, { pos: [2.9, 3.0, 2.6], look: [-0.9, 0.9, -1.2], fov: 64 });
  } else if (id === 'cam5') {
    shell(scene, 8, 8, 4.2, { fog: 0.08 });
    const shelfM = Mat(0x3a2414, { r: 0.8 });
    const bookCols = [0x6a1a1a, 0x1a3a5a, 0x2a4a1a, 0x5a4a1a, 0x3a1a4a, 0x1a1a1a];
    for (const [x, z, ry] of [[-3.7, -1, Math.PI / 2], [3.7, -1, -Math.PI / 2], [-1.5, -3.7, 0], [1.5, -3.7, 0]]) {
      const sh = new THREE.Group(); sh.position.set(x, 0, z); sh.rotation.y = ry; scene.add(sh);
      box(sh, 2.4, 3.2, 0.1, shelfM, 0, 1.6, -0.25);
      for (let r = 0; r < 5; r++) {
        box(sh, 2.4, 0.05, 0.5, shelfM, 0, 0.1 + r * 0.7, 0);
        let bx = -1.15; while (bx < 1.1) { const bw = 0.05 + rnd() * 0.08, bh = 0.35 + rnd() * 0.25; box(sh, bw, bh, 0.36, Mat(bookCols[(rnd() * 6) | 0], { r: 0.8 }), bx + bw / 2, 0.13 + r * 0.7 + bh / 2, 0, 0, 0, rnd() < 0.08 ? 0.3 : 0); bx += bw + 0.01; }
      }
    }
    // a single green reading lamp, the only light
    const l = new THREE.PointLight(0x9aff9a, 14, 10, 1.4); l.position.set(0.2, 1.9, -1.4); l.castShadow = true; scene.add(l);
    cyl(scene, 0.04, 0.18, 0.15, Mat(0x1a5a2a, { e: 0x3aff6a, ei: 0.5 }), 0.2, 1.75, -1.8);
    box(scene, 1.6, 0.06, 0.8, Mat(0x3a2414), 0.2, 0.8, -1.8);
    Object.assign(cam, { pos: [2.9, 3.5, 3.4], look: [-0.3, 0.9, -1.0], fov: 64 });
  } else if (id === 'cam6') {
    shell(scene, 8, 7, 3.4);
    // the backlog: crates of unfinished games
    const crateM = Mat(0x5a4022, { r: 0.85 });
    const labels = ['TACOCRAFT 3', 'PHYSICK 3', 'SOULSLIKE', 'TOP-DOWN RPG', 'MS-95 (2)', 'EESS', 'PHY2ICK DLC', 'HUB 2.0', 'NAVALITY 2'];
    for (let i = 0; i < 16; i++) {
      const x = -3.2 + (i % 5) * 0.95 + (rnd() - 0.5) * 0.3, z = -2.6 + Math.floor(i / 5) * 0.4, y = Math.floor(i / 10) * 0.8;
      const lab = labels[i % labels.length];
      const m = box(scene, 0.8, 0.8, 0.8, Mat(0xffffff, { r: 0.85, map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#6a4a28'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2410'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#1a0a04'; g.font = 'bold 13px Arial'; g.textAlign = 'center'; g.fillText(lab, w / 2, 60); g.fillStyle = '#c01010'; g.font = 'bold 15px Impact'; g.fillText('CANCELLED', w / 2, 84); }) }), x, 0.4 + y, z, 0, (rnd() - 0.5) * 0.4, 0);
    }
    // a vent grate low on the right wall (where Tom goes)
    box(scene, 0.06, 0.6, 0.9, Mat(0x1a1a1a), 3.95, 0.45, 1.2);
    for (let i = 0; i < 6; i++) box(scene, 0.07, 0.04, 0.86, Mat(0x7a7f85, { m: 0.6 }), 3.93, 0.2 + i * 0.1, 1.2);
    const l = new THREE.PointLight(0xffb070, 16, 10, 1.4); l.position.set(0.5, 3.0, 1); l.castShadow = true; scene.add(l);
    cyl(scene, 0.008, 0.008, 0.4, Mat(0x111111), 0.5, 3.2, 1);
    Object.assign(cam, { pos: [-3.3, 3.0, 3.0], look: [1.0, 0.9, -0.5], fov: 66 });
  }
  else if (id === 'cam7') {
    shell(scene, 7, 8, 3.4, { fog: 0.1 });
    // TACOCRAFT's dungeon: blue brick, a cell with bars and a gate
    const brick = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1c2440'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = ((y / 32) % 2) * 32; x < w + 64; x += 64) { g.fillStyle = rnd() < 0.5 ? '#2a3660' : '#243058'; g.fillRect(x - 64 + 2, y + 2, 60, 28); } grime(g, w, h, 160, 0.2); }, [3, 1.5]);
    const bm = Mat(0xffffff, { map: brick, r: 0.9 });
    box(scene, 7, 3.4, 0.2, bm, 0, 1.7, -3.9); box(scene, 0.2, 3.4, 8, bm, -3.4, 1.7, 0); box(scene, 0.2, 3.4, 8, bm, 3.4, 1.7, 0);
    const iron = Mat(0x2a2a30, { m: 0.8, r: 0.4 });
    for (let i = 0; i < 15; i++) { const x = -3.3 + i * 0.47; if (st.gateOpen && x > -0.5 && x < 0.6) continue; cyl(scene, 0.035, 0.035, 3.3, iron, x, 1.65, -1.2, 0, 0, 0, 8); }
    box(scene, 7, 0.12, 0.12, iron, 0, 3.2, -1.2); box(scene, 7, 0.12, 0.12, iron, 0, 1.1, -1.2);
    if (st.gateOpen) { const gate = new THREE.Group(); gate.position.set(-0.5, 0, -1.2); gate.rotation.y = -1.25; scene.add(gate); for (let i = 0; i < 3; i++) cyl(gate, 0.035, 0.035, 3.0, iron, 0.17 + i * 0.4, 1.55, 0, 0, 0, 0, 8); box(gate, 1.1, 0.1, 0.1, iron, 0.55, 2.9, 0); box(gate, 1.1, 0.1, 0.1, iron, 0.55, 0.3, 0); }
    // bones and a water candle
    for (let i = 0; i < 9; i++) box(scene, 0.4, 0.06, 0.06, Mat(0xdcdcd0), -2.5 + rnd() * 5, 0.04, -2.8 + rnd() * 1.4, 0, rnd() * 3, 0);
    cyl(scene, 0.08, 0.08, 0.3, Mat(0x2a6aff, { e: 0x2a6aff, ei: 0.8 }), 2.4, 0.15, 0.8);
    const l = new THREE.PointLight(0x5a8aff, 8, 8, 1.4); l.position.set(2.2, 1.0, 0.9); l.castShadow = true; scene.add(l);
    const l2 = new THREE.PointLight(0x4a6aff, 5, 6, 1.5); l2.position.set(0, 2.6, -2.6); scene.add(l2);
    Object.assign(cam, { pos: [2.6, 3.0, 3.6], look: [-0.4, 1.0, -1.8], fov: 62 });
  }
  return cam;
}
// where each character stands in each room
export const ROOM_SPOTS = {
  cam1: { bob: [-1.4, 0.6, -2.0], ducky: [1.2, 0.6, -2.0] },
  cam2: { bob: [0.1, 0, -1.2], man: [0.2, 0, -4.8] },
  cam3: { ducky: [-0.2, 0, -0.6], stalker: [0.2, 0, -3.8] },
  cam4: { mayor: [-1.9, 0.0, -1.4] },
  cam5: { stalker: [-0.6, 0, -0.4] },
  cam6: { tom: [0.6, 0, -0.2], man: [2.6, 0, -1.8] },
  cam7: { skel0: [-1.4, 0, -3.0], skel1: [0.3, 0, -1.55], skel2: [0.6, 0, -0.3] },
  glass: { cam1: [2.2, 0, -0.4], cam2: [0.4, 0, -2.6], cam3: [-0.3, 0, -2.2], cam4: [1.8, 0, -1.6], cam5: [1.2, 0, 1.2], cam6: [-0.6, 0, -0.9], cam7: [-2.2, 0, 0.4] },
};
