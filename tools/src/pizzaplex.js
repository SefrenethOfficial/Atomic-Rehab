import * as THREE from 'three';
// ---------- helpers ----------
const glowMats = [];
const M = (c, o = {}) => new THREE.MeshStandardMaterial({
  color: c, roughness: o.r ?? 0.6, metalness: o.m ?? 0, map: o.map ?? null,
  emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, flatShading: !!o.f
});
function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function pivot(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
function tex(w, h, fn, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const S = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
const C = (rt, rb, h, s = 16, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open);
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);

// shared animatronic bits
const steel = M(0xb0b8c0, { r: 0.35, m: 0.5 });
const darkMetal = M(0x2b2e33, { r: 0.45, m: 0.6 });
const brass = M(0xc9a24a, { r: 0.35, m: 0.7 });
const black = M(0x0c0c0e, { r: 0.5 });
const eyeWhite = M(0xf6f2e6, { r: 0.25 });
const wireR = M(0xc0392b, { r: 0.5 }), wireB = M(0x1a1a1a, { r: 0.5 }), wireY = M(0xe0b000, { r: 0.5 });
function joint(parent, x, y, z, r = 0.05) {
  add(parent, S(r, 12, 10), darkMetal, x, y, z);
  add(parent, C(r * 0.35, r * 0.35, r * 2.6, 8), steel, x, y, z, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) add(parent, C(r * 0.5, r * 0.5, r * 0.25, 6), steel, x + s * r * 1.3, y, z, 0, 0, Math.PI / 2);
}
// hex bolt; axis = direction it faces ('z','x','y')
function bolt(parent, x, y, z, r = 0.018, axis = 'z') {
  const rot = axis === 'z' ? [Math.PI / 2, 0, 0] : axis === 'x' ? [0, 0, Math.PI / 2] : [0, 0, 0];
  return add(parent, C(r, r, r * 0.8, 6), steel, x, y, z, ...rot);
}
// ribbed mechanical neck / sleeve
function ribbed(parent, x, y, z, r, h, n = 5) {
  const g = pivot(parent, x, y, z);
  add(g, C(r * 0.7, r * 0.7, h, 12), darkMetal, 0, 0, 0);
  for (let i = 0; i < n; i++) add(g, new THREE.TorusGeometry(r * 0.78, r * 0.16, 6, 16), steel, 0, -h / 2 + (i + 0.5) * h / n, 0, Math.PI / 2);
  return g;
}
// seam ring where costume pieces meet
function seam(parent, x, y, z, r, rx = Math.PI / 2, rz = 0) {
  return add(parent, new THREE.TorusGeometry(r, 0.012, 6, 24), darkMetal, x, y, z, rx, 0, rz);
}
// piston between two local points
function piston(parent, a, b, r = 0.018) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), mid = A.clone().add(Bv).multiplyScalar(0.5);
  const len = A.distanceTo(Bv), g = pivot(parent, mid.x, mid.y, mid.z);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize());
  add(g, C(r * 1.6, r * 1.6, len * 0.55, 10), darkMetal, 0, -len * 0.2, 0);
  add(g, C(r, r, len * 0.6, 8), steel, 0, len * 0.2, 0);
  return g;
}
// speaker grille
function grille(parent, x, y, z, r, ry = 0) {
  const g = pivot(parent, x, y, z); g.rotation.y = ry;
  add(g, C(r, r, 0.02, 20), darkMetal, 0, 0, 0, Math.PI / 2);
  add(g, new THREE.TorusGeometry(r, r * 0.12, 6, 20), steel, 0, 0, 0.01);
  for (let i = -2; i <= 2; i++) add(g, B(r * 1.5 * Math.sqrt(1 - (i / 2.6) ** 2), r * 0.08, 0.01), black, 0, i * r * 0.32, 0.012);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; bolt(g, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, 0.005, r * 0.12); }
  return g;
}
// bundle of wires dangling between two points
function wires(parent, a, b) {
  [wireR, wireB, wireY].forEach((m, i) => {
    const o = (i - 1) * 0.018;
    const A = new THREE.Vector3(a[0] + o, a[1], a[2]), Bv = new THREE.Vector3(b[0] + o, b[1], b[2]);
    const mid = A.clone().add(Bv).multiplyScalar(0.5); mid.y -= 0.04 + i * 0.01; mid.z += 0.02;
    const curve = new THREE.QuadraticBezierCurve3(A, mid, Bv);
    add(parent, new THREE.TubeGeometry(curve, 10, 0.007, 5), m);
  });
}
function eye(parent, x, y, z, r, iris, lidMat, { slit = false } = {}) {
  const e = pivot(parent, x, y, z);
  add(e, S(r, 22, 16), eyeWhite);
  // mechanical socket: metal rim + bolts
  add(e, new THREE.TorusGeometry(r * 1.05, r * 0.14, 8, 24), darkMetal, 0, 0, r * 0.25);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; bolt(e, Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, r * 0.36, r * 0.1); }
  const irisMat = M(iris, { r: 0.3, e: iris, ei: 0.12 }); glowMats.push(irisMat);
  const look = pivot(e);
  add(look, C(r * 0.56, r * 0.56, r * 0.12, 22), irisMat, 0, 0, r * 0.9, Math.PI / 2);
  add(look, new THREE.TorusGeometry(r * 0.56, r * 0.05, 6, 22), darkMetal, 0, 0, r * 0.96);
  add(look, C(r * 0.26, r * 0.26, r * 0.12, 16), black, 0, 0, r * 0.97, Math.PI / 2, 0, 0, slit ? 0.3 : 1, 1, slit ? 1.9 : 1);
  add(look, S(r * 0.09, 8, 6), M(0xffffff, { e: 0xffffff, ei: 0.6 }), r * 0.18, r * 0.2, r * 1.0);
  const lid = pivot(e);
  add(lid, new THREE.SphereGeometry(r * 1.07, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
  add(lid, new THREE.TorusGeometry(r * 1.07, r * 0.05, 6, 24, Math.PI), darkMetal, 0, 0, 0, 0, 0, 0);
  lid.rotation.x = -0.35;
  return { e, look, lid, irisMat };
}
function label(text, { w = 512, h = 128, bg = '#b3261e', fg = '#ffcf3f', font = 'bold 72px Trebuchet MS', border = '#ffcf3f' } = {}) {
  return tex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12); }
    g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(text).width, k = Math.min(1, (w - 40) / tw);
    g.save(); g.translate(w / 2, h / 2 + 4); g.scale(k, 1); g.fillText(text, 0, 0); g.restore();
  });
}

// =====================================================================
// 1. BUCKET BOB — a mop bucket riding a push-broom
// =====================================================================
function makeBucketBob() {
  const g = new THREE.Group(), P = {};
  const wood = M(0xa06b38, { r: 0.8 }), straw = M(0xd8b257, { r: 0.95 }), strawD = M(0xb48c3a, { r: 0.95 });
  const tape = M(0x9a9ea3, { r: 0.6, m: 0.2 }), mitten = M(0xc62f2f, { r: 0.95 }), cuff = M(0xf2efe6, { r: 0.95 });
  const broomHead = (parent, len = 0.44, n = 44) => {
    add(parent, C(0.15, 0.32, len, 20), straw, 0, len / 2, 0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, rr = 0.23 + (i % 3) * 0.02;
      const m = add(parent, B(0.026, len * 0.92, 0.026), i % 2 ? straw : strawD, Math.sin(a) * rr, len * 0.46, Math.cos(a) * rr);
      m.rotation.set(-Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36);
    }
    add(parent, C(0.16, 0.16, 0.1, 20), M(0x2f6fb5, { r: 0.6 }), 0, len + 0.03, 0);
  };
  // the broom he stands on
  P.base = pivot(g);
  broomHead(P.base);
  P.body = pivot(P.base, 0, 0.5, 0);
  add(P.body, C(0.05, 0.05, 1.3, 12), wood, 0, 0.65, 0);

  // second broom tied across as arms
  P.cross = pivot(P.body, 0, 0.95, 0.07);
  add(P.cross, C(0.045, 0.045, 1.3, 12), wood, 0, 0, 0, 0, 0, Math.PI / 2);
  // tape lashing where they cross
  for (const r of [0.6, -0.6]) add(P.body, new THREE.TorusGeometry(0.075, 0.025, 6, 16), tape, 0, 0.95, 0.035, Math.PI / 2, r, 0);
  const mit = (parent) => {
    add(parent, C(0.1, 0.1, 0.07, 16), cuff, 0, 0.04, 0);
    add(parent, S(0.12, 16, 12), mitten, 0, -0.08, 0, 0, 0, 0, 1, 1.25, 0.75);
    add(parent, S(0.045, 10, 8), mitten, 0.1, -0.03, 0.02, 0, 0, -0.6, 1, 1.6, 0.9);
  };
  // left: the bristle end, stuffed into a mitten
  const L = pivot(P.cross, -0.68, 0, 0); L.rotation.z = Math.PI / 2;
  add(L, C(0.13, 0.17, 0.2, 14), straw, 0, -0.06, 0);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; add(L, B(0.02, 0.12, 0.02), strawD, Math.sin(a) * 0.12, 0.08, Math.cos(a) * 0.12, Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4); }
  const mL = pivot(L, 0, -0.12, 0); mit(mL); mL.scale.set(-1.15, 1.15, 1.15);
  // right: plain handle end with a mitten
  const R = pivot(P.cross, 0.68, 0, 0); R.rotation.z = -Math.PI / 2;
  const mR = pivot(R, 0, -0.04, 0); mit(mR);
  P.mitts = [mL, mR];

  // bucket jammed on top, upside down
  P.head = pivot(P.body, 0, 1.28, 0);
  const faceTex = tex(512, 128, (c, w, h) => {
    c.fillStyle = '#c3ccd4'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 2; for (let x = 0; x < w; x += 7) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    c.fillStyle = '#111'; c.strokeStyle = '#111'; c.lineWidth = 6; c.lineCap = 'round';
    const cx = w * 0.5;
    c.beginPath(); c.arc(cx - 34, 46, 13, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(cx + 34, 46, 13, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(cx, 66, 34, 0.25, Math.PI - 0.25); c.stroke();
  });
  const glowTex = tex(512, 128, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; const cx = w * 0.5;
    c.beginPath(); c.arc(cx - 34, 46, 9, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(cx + 34, 46, 9, 0, Math.PI * 2); c.fill();
  });
  const bucketM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: faceTex, roughness: 0.35, metalness: 0.4, emissive: 0x88ddff, emissiveMap: glowTex, emissiveIntensity: 0 });
  glowMats.push(bucketM);
  // CylinderGeometry seam faces +z with thetaStart -PI, so the face is drawn at u=0.5
  add(P.head, new THREE.CylinderGeometry(0.29, 0.38, 0.5, 30, 1, true, -Math.PI), bucketM, 0, 0.25, 0);
  add(P.head, new THREE.CircleGeometry(0.29, 30), M(0xb6bfc7, { r: 0.35, m: 0.4 }), 0, 0.5, 0, -Math.PI / 2);
  add(P.head, new THREE.TorusGeometry(0.38, 0.022, 8, 32), M(0xb6bfc7, { r: 0.35, m: 0.4 }), 0, 0.0, 0, Math.PI / 2);
  // handle flopping down the side
  P.handle = pivot(P.head, 0, 0.04, 0);
  add(P.handle, new THREE.TorusGeometry(0.39, 0.012, 6, 28, Math.PI), M(0x8d959c, { r: 0.4, m: 0.5 }), 0, 0, 0, Math.PI, 0, 0);
  P.handle.rotation.x = 0.5;
  P.eyes = [];

  P.anim = (t, k) => {
    P.base.position.y = Math.abs(Math.sin(t * 3)) * 0.08 * k;
    P.body.rotation.z = Math.sin(t * 1.5) * 0.08 * k;
    P.body.rotation.x = Math.sin(t * 3) * 0.04 * k;
    P.cross.rotation.z = Math.sin(t * 2.2) * 0.35 * k;
    P.mitts.forEach((m, i) => { m.rotation.x = Math.sin(t * 6 + i * 2) * 0.4 * k; });
    P.head.rotation.z = Math.sin(t * 3 + 1) * 0.06 * k;
    P.handle.rotation.x = 0.5 + Math.sin(t * 6) * 0.3 * k;
  };
  return { g, P };
}

// =====================================================================
// 2. #1 DUCKY — the number one fan
// =====================================================================
function makeDucky() {
  const g = new THREE.Group(), P = {};
  const yellow = M(0xffd23a, { r: 0.55 }), orange = M(0xff8a1c, { r: 0.5 }), orangeD = M(0xe56b0e, { r: 0.5 });
  const capRed = M(0xd62a2a, { r: 0.6 });
  const jerseyTex = tex(512, 256, (c, w, h) => {
    c.fillStyle = '#1d4fb8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff'; c.fillRect(0, 18, w, 14); c.fillRect(0, h - 32, w, 14);
    c.font = 'bold 130px Impact, Trebuchet MS'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 10; c.strokeStyle = '#ffcf3f';
    c.strokeText('#1', w * 0.25, h / 2 + 6); c.fillText('#1', w * 0.25, h / 2 + 6);
    c.font = 'bold 54px Impact, Trebuchet MS'; c.fillText('DUCKY', w * 0.75, h / 2 - 30);
    c.font = 'bold 90px Impact, Trebuchet MS'; c.fillText('1', w * 0.75, h / 2 + 40);
  });
  const jersey = M(0xffffff, { map: jerseyTex, r: 0.75 });

  // legs: exposed metal endoskeleton with orange shells
  P.legs = [];
  for (const s of [-1, 1]) {
    const hip = pivot(g, 0.2 * s, 0.62, 0);
    joint(hip, 0, 0, 0, 0.06);
    add(hip, C(0.03, 0.03, 0.3, 10), steel, 0, -0.15, 0);
    add(hip, C(0.055, 0.05, 0.16, 10), orange, 0, -0.17, 0);
    piston(hip, [0, -0.04, -0.05], [0, -0.27, -0.04], 0.012);
    const knee = pivot(hip, 0, -0.3, 0); joint(knee, 0, 0, 0, 0.05);
    add(knee, C(0.028, 0.028, 0.25, 10), steel, 0, -0.13, 0);
    add(knee, C(0.05, 0.045, 0.12, 10), orange, 0, -0.12, 0);
    const foot = pivot(knee, 0, -0.27, 0.06);
    joint(foot, 0, 0.02, -0.05, 0.035);
    add(foot, S(0.16, 16, 10), orange, 0, 0, 0.05, 0, 0, 0, 1, 0.22, 1.4);
    for (let i = -1; i <= 1; i++) add(foot, C(0.02, 0.035, 0.1, 6), orangeD, i * 0.08, -0.01, 0.26, Math.PI / 2, 0, 0);
    for (let i = -1; i <= 1; i += 2) bolt(foot, i * 0.07, 0.03, 0.1, 0.012, 'y');
    P.legs.push({ hip, knee, foot });
  }

  P.body = pivot(g, 0, 0.6, 0);
  add(P.body, S(0.56, 28, 20), yellow, 0, 0.5, 0, 0, 0, 0, 1, 1.1, 0.95);
  add(P.body, new THREE.SphereGeometry(0.575, 32, 20, 0, Math.PI * 2, 0.95, 1.25), jersey, 0, 0.5, 0, 0, 0, 0, 1, 1.1, 0.95);
  // costume seams + back access hatch
  seam(P.body, 0, 0.5, 0, 0.565, 0, 0);
  add(P.body, B(0.34, 0.3, 0.04), darkMetal, 0, 0.78, -0.48, -0.35);
  for (const [x, y] of [[-0.14, 0.9], [0.14, 0.9], [-0.14, 0.66], [0.14, 0.66]]) bolt(P.body, x, y, -0.5 + (y - 0.66) * 0.35, 0.016);
  grille(P.body, 0, 0.78, -0.505, 0.07, Math.PI);
  for (let i = -1; i <= 1; i++) add(P.body, new THREE.ConeGeometry(0.09, 0.28, 8), yellow, i * 0.1, 0.4, -0.55, -1.9 + Math.abs(i) * 0.1, 0, i * 0.4);
  ribbed(P.body, 0, 1.17, 0, 0.17, 0.2, 5);
  wires(P.body, [0.12, 1.08, -0.14], [0.1, 1.28, -0.12]);

  P.head = pivot(P.body, 0, 1.38, 0);
  add(P.head, S(0.36, 26, 20), yellow, 0, 0, 0);
  seam(P.head, 0, -0.17, 0, 0.32, Math.PI / 2);
  add(P.head, S(0.2, 18, 12), orange, 0, -0.03, 0.33, 0, 0, 0, 1.3, 0.34, 1.35);
  P.jaw = pivot(P.head, 0, -0.08, 0.2);
  add(P.jaw, S(0.18, 18, 12), orangeD, 0, -0.03, 0.14, 0, 0, 0, 1.2, 0.28, 1.25);
  // jaw hinge
  for (const s of [-1, 1]) { add(P.head, C(0.035, 0.035, 0.04, 10), darkMetal, 0.22 * s, -0.08, 0.2, 0, 0, Math.PI / 2); bolt(P.head, 0.245 * s, -0.08, 0.2, 0.014, 'x'); }
  add(P.head, C(0.012, 0.012, 0.44, 6), steel, 0, -0.08, 0.2, 0, 0, Math.PI / 2);
  add(P.head, S(0.02, 6, 4), black, -0.06, 0.0, 0.53); add(P.head, S(0.02, 6, 4), black, 0.06, 0.0, 0.53);
  P.eyes = [eye(P.head, -0.15, 0.12, 0.26, 0.11, 0x2b62c9, yellow), eye(P.head, 0.15, 0.12, 0.26, 0.11, 0x2b62c9, yellow)];
  add(P.head, new THREE.SphereGeometry(0.375, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2.3), capRed, 0, 0.04, 0);
  add(P.head, C(0.2, 0.22, 0.03, 20), capRed, 0, 0.2, -0.36, -1.15, 0, 0, 1, 1, 0.6);
  add(P.head, S(0.035, 8, 6), steel, 0, 0.41, 0);
  for (let i = -1; i <= 1; i++) add(P.head, new THREE.ConeGeometry(0.035, 0.16, 6), yellow, i * 0.05, 0.36, 0.22, 0.6, 0, i * 0.4);

  P.arms = [];
  for (const s of [-1, 1]) {
    const sh = pivot(P.body, 0.52 * s, 0.82, 0); joint(sh, 0, 0, 0, 0.07);
    seam(sh, 0, -0.03, 0, 0.08, Math.PI / 2);
    add(sh, S(0.23, 16, 12), yellow, 0, -0.2, 0, 0, 0, 0, 0.42, 1.05, 0.78);
    add(sh, C(0.02, 0.02, 0.38, 8), steel, 0, -0.2, -0.13);
    for (let f = 0; f < 3; f++) add(sh, new THREE.ConeGeometry(0.05, 0.16, 6), yellow, 0, -0.44 - f * 0.015, (f - 1) * 0.07, Math.PI, 0, 0);
    sh.rotation.z = 0.28 * s;
    P.arms.push({ sh });
  }
  const foamTex = label('#1', { w: 256, h: 256, bg: '#1d4fb8', fg: '#fff', font: 'bold 150px Impact, Trebuchet MS', border: null });
  const foam = M(0x1d4fb8, { r: 0.9 });
  const ff = pivot(P.arms[1].sh, 0, -0.42, 0.02);
  add(ff, C(0.035, 0.035, 0.08, 10), darkMetal, 0, 0.02, 0);
  add(ff, B(0.2, 0.2, 0.14), foam, 0, -0.08, 0);
  add(ff, new THREE.PlaneGeometry(0.17, 0.17), M(0xffffff, { map: foamTex, r: 0.9 }), 0, -0.08, 0.072).castShadow = false;
  add(ff, B(0.075, 0.36, 0.08), foam, 0.02, -0.34, 0);
  add(ff, B(0.07, 0.07, 0.11), foam, -0.1, -0.12, 0.03);
  P.foam = ff;

  P.anim = (t, k) => {
    const w = Math.sin(t * 4);
    P.body.rotation.z = w * 0.12 * k;
    P.body.position.y = 0.6 + Math.abs(w) * 0.03 * k;
    P.legs[0].hip.rotation.x = Math.max(0, w) * -0.4 * k; P.legs[0].knee.rotation.x = Math.max(0, w) * 0.6 * k;
    P.legs[1].hip.rotation.x = Math.max(0, -w) * -0.4 * k; P.legs[1].knee.rotation.x = Math.max(0, -w) * 0.6 * k;
    const pump = Math.max(0, Math.sin(t * 1.3));
    const beat = Math.sin(t * 9) * 0.12 * pump;
    P.arms[1].sh.rotation.z = 0.28 + (pump * 2.5 + beat) * k;
    P.arms[0].sh.rotation.z = -0.28 - Math.max(0, Math.sin(t * 4 + 2)) * 0.5 * k;
    const quack = Math.max(0, Math.sin(t * 2.6)) ** 6;
    P.jaw.rotation.x = quack * 0.5 * k;
    P.head.rotation.x = -quack * 0.15 * k + Math.sin(t * 8) * 0.03 * k;
  };
  return { g, P };
}

// =====================================================================
// 3. MARACAS MAYOR — head is a maraca, body is a suit
// =====================================================================
const stripeTex = () => tex(256, 256, (c, w, h) => {
  const cols = ['#e63946', '#ffb703', '#2a9d8f', '#f1faee', '#8338ec', '#ffb703', '#e63946', '#06d6a0'];
  const band = h / cols.length;
  cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * band, w, band + 1); });
  c.fillStyle = '#1b1b1b';
  for (let i = 1; i < cols.length; i += 2) {
    c.beginPath(); const y = i * band + band / 2;
    for (let x = 0; x <= w; x += 16) { c.lineTo(x, y + ((x / 16) % 2 ? -7 : 7)); }
    c.lineTo(w, y + 3); for (let x = w; x >= 0; x -= 16) c.lineTo(x, y + 3 + ((x / 16) % 2 ? -7 : 7)); c.fill();
  }
});
function maraca(parent, scale = 1) {
  const m = pivot(parent);
  add(m, C(0.026 * scale, 0.032 * scale, 0.22 * scale, 10), M(0x8a5a2b, { r: 0.7 }), 0, 0, 0.09 * scale, Math.PI / 2);
  add(m, new THREE.TorusGeometry(0.034 * scale, 0.008, 6, 12), brass, 0, 0, 0.16 * scale);
  add(m, S(0.11 * scale, 18, 14), M(0xffffff, { map: stripeTex(), r: 0.45 }), 0, 0, 0.27 * scale, Math.PI / 2, 0, 0, 1, 1.25, 1);
  return m;
}
function makeMayor() {
  const g = new THREE.Group(), P = {};
  const navy = M(0x1f2a5a, { r: 0.7 }), shoe = M(0x161616, { r: 0.3, m: 0.2 }), white = M(0xf3f3f3, { r: 0.6 });
  const gold = M(0xe0b23a, { r: 0.3, m: 0.9 }), wood = M(0x8a5a2b, { r: 0.7 });
  P.legs = [];
  for (const s of [-1, 1]) {
    const hip = pivot(g, 0.15 * s, 0.85, 0);
    add(hip, C(0.09, 0.085, 0.62, 14), navy, 0, -0.31, 0);
    seam(hip, 0, -0.3, 0, 0.088, Math.PI / 2);
    // exposed ankle
    add(hip, C(0.03, 0.03, 0.12, 10), steel, 0, -0.68, 0);
    joint(hip, 0, -0.73, 0, 0.045);
    add(hip, B(0.16, 0.09, 0.3), shoe, 0, -0.8, 0.05);
    bolt(hip, 0, -0.75, 0.15, 0.014, 'y');
    P.legs.push(hip);
  }
  P.body = pivot(g, 0, 0.85, 0);
  add(P.body, new THREE.CapsuleGeometry(0.34, 0.45, 8, 20), navy, 0, 0.45, 0, 0, 0, 0, 1, 1, 0.82);
  seam(P.body, 0, 0.06, 0, 0.3, Math.PI / 2);
  const sashTex = tex(1024, 64, (c, w, h) => {
    c.fillStyle = '#c1121f'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd166'; c.fillRect(0, 4, w, 5); c.fillRect(0, h - 9, w, 5);
    c.font = 'bold 40px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★ MAYOR ★', w * 0.5, h / 2 + 2);
  });
  const sashG = pivot(P.body, 0, 0.47, 0); sashG.rotation.z = 0.6;
  add(sashG, new THREE.CylinderGeometry(0.35, 0.35, 0.15, 32, 1, true, -Math.PI, Math.PI * 2), M(0xffffff, { map: sashTex, r: 0.6, side: THREE.DoubleSide }), 0, 0, 0, 0, 0, 0, 1.24, 1, 0.86);
  add(P.body, C(0.07, 0.07, 0.02, 20), gold, 0, 0.47, 0.305, Math.PI / 2);
  add(P.body, B(0.05, 0.08, 0.01), M(0x1d4fb8), 0, 0.56, 0.3);
  for (const y of [0.3, 0.15]) add(P.body, S(0.022, 8, 6), gold, 0, y, 0.282);
  // back battery pack
  add(P.body, B(0.36, 0.42, 0.1), darkMetal, 0, 0.5, -0.3);
  grille(P.body, 0, 0.58, -0.355, 0.08, Math.PI);
  for (const [x, y] of [[-0.15, 0.68], [0.15, 0.68], [-0.15, 0.32], [0.15, 0.32]]) bolt(P.body, x, y, -0.355, 0.016);
  add(P.body, C(0.16, 0.2, 0.08, 18), white, 0, 0.98, 0);
  for (const s of [-1, 1]) add(P.body, new THREE.ConeGeometry(0.05, 0.1, 4), M(0xc1121f), 0.05 * s, 0.9, 0.24, 0, 0, Math.PI / 2 * -s);
  add(P.body, S(0.025, 8, 6), M(0xc1121f), 0, 0.9, 0.25);
  P.arms = [];
  for (const s of [-1, 1]) {
    const sh = pivot(P.body, 0.41 * s, 0.85, 0); joint(sh, 0, 0, 0, 0.07);
    add(sh, C(0.075, 0.07, 0.3, 12), navy, 0, -0.15, 0);
    add(sh, C(0.025, 0.025, 0.1, 8), steel, 0, -0.33, 0);
    const el = pivot(sh, 0, -0.36, 0); joint(el, 0, 0, 0, 0.055);
    add(el, C(0.065, 0.06, 0.24, 12), navy, 0, -0.14, 0);
    piston(el, [0.06 * s, 0.03, 0], [0.065 * s, -0.24, 0], 0.01);
    // exposed wrist
    add(el, C(0.03, 0.03, 0.08, 8), steel, 0, -0.29, 0);
    add(el, new THREE.TorusGeometry(0.06, 0.015, 6, 14), darkMetal, 0, -0.26, 0, Math.PI / 2);
    const hand = pivot(el, 0, -0.35, 0);
    add(hand, S(0.075, 14, 10), white);
    for (let f = -1; f <= 1; f++) add(hand, C(0.012, 0.012, 0.05, 6), steel, f * 0.03, -0.07, 0.03, 0.4, 0, 0);
    const mar = maraca(hand); mar.position.z = 0.02;
    sh.rotation.z = 0.15 * s; el.rotation.x = -1.6;
    P.arms.push({ sh, el, hand, mar });
  }
  // neck = maraca handle on a ribbed servo collar
  ribbed(P.body, 0, 1.06, 0, 0.1, 0.14, 4);
  add(P.body, C(0.065, 0.075, 0.24, 14), wood, 0, 1.2, 0);
  for (const s of [-1, 1]) piston(P.body, [0.13 * s, 0.98, 0.02], [0.08 * s, 1.3, 0.02], 0.012);
  wires(P.body, [-0.05, 1.0, -0.12], [-0.06, 1.3, -0.1]);
  P.head = pivot(P.body, 0, 1.24, 0);
  add(P.head, S(0.34, 32, 24), M(0xffffff, { map: stripeTex(), r: 0.45 }), 0, 0.42, 0, 0, 0, 0, 1, 1.2, 1);
  add(P.head, new THREE.TorusGeometry(0.33, 0.014, 6, 30), darkMetal, 0, 0.42, 0, 0, Math.PI / 2, 0, 1, 1.2, 1);
  const lidMat = M(0xe8b04a, { r: 0.5 });
  P.eyes = [eye(P.head, -0.12, 0.52, 0.27, 0.085, 0x7b4a12, lidMat), eye(P.head, 0.12, 0.52, 0.27, 0.085, 0x7b4a12, lidMat)];
  add(P.head, B(0.1, 0.025, 0.03), black, -0.12, 0.65, 0.29, 0, 0, -0.1);
  add(P.head, B(0.1, 0.025, 0.03), black, 0.12, 0.65, 0.29, 0, 0, 0.1);
  add(P.head, S(0.04, 10, 8), M(0xd98b3a), 0, 0.43, 0.34);
  const stache = M(0x1a1410, { r: 0.8 });
  for (const s of [-1, 1]) {
    add(P.head, new THREE.CapsuleGeometry(0.035, 0.13, 4, 10), stache, 0.08 * s, 0.355, 0.325, 0, 0, Math.PI / 2 - 0.25 * s);
    add(P.head, new THREE.TorusGeometry(0.035, 0.016, 6, 12, Math.PI * 1.4), stache, 0.17 * s, 0.39, 0.29, 0, 0.4 * s, s > 0 ? 0.2 : Math.PI - 0.2);
  }
  add(P.head, B(0.12, 0.04, 0.04), black, 0, 0.29, 0.32);
  P.jaw = pivot(P.head, 0, 0.27, 0.31);
  add(P.jaw, B(0.12, 0.035, 0.04), M(0xe8b04a));
  for (const s of [-1, 1]) bolt(P.jaw, 0.07 * s, 0, 0.01, 0.012);
  P.hat = pivot(P.head, 0, 0.8, 0); P.hat.rotation.z = -0.12;
  add(P.hat, C(0.3, 0.3, 0.03, 26), black, 0, 0, 0);
  add(P.hat, C(0.2, 0.21, 0.42, 24), black, 0, 0.22, 0);
  add(P.hat, C(0.212, 0.212, 0.07, 24), gold, 0, 0.06, 0);
  add(P.hat, C(0.03, 0.03, 0.06, 8), darkMetal, 0, -0.02, 0);

  P.anim = (t, k) => {
    P.body.rotation.y = Math.sin(t * 1.2) * 0.25 * k;
    P.body.rotation.z = Math.sin(t * 2.4) * 0.05 * k;
    const shakeL = Math.sin(t * 16), shakeR = Math.sin(t * 16 + Math.PI);
    const up = Math.sin(t * 0.8);
    P.arms[0].sh.rotation.x = (-0.4 - Math.max(0, up) * 1.4) * k;
    P.arms[1].sh.rotation.x = (-0.4 - Math.max(0, -up) * 1.4) * k;
    P.arms[0].sh.rotation.z = -0.15 - 0.35 * k; P.arms[1].sh.rotation.z = 0.15 + 0.35 * k;
    P.arms[0].el.rotation.x = -1.6 + shakeL * 0.28 * k;
    P.arms[1].el.rotation.x = -1.6 + shakeR * 0.28 * k;
    P.head.rotation.z = Math.sin(t * 22) * 0.035 * k;
    const tip = Math.max(0, Math.sin(t * 0.6 - 1)) ** 8;
    P.hat.position.y = 0.8 + tip * 0.18 * k; P.hat.rotation.x = -tip * 0.5 * k;
    P.jaw.position.y = 0.27 - Math.max(0, Math.sin(t * 6)) * 0.035 * k;
    P.legs[0].rotation.x = Math.sin(t * 2.4) * 0.12 * k; P.legs[1].rotation.x = -Math.sin(t * 2.4) * 0.12 * k;
  };
  return { g, P };
}

// =====================================================================
// 4. ENTREPRENEUR TOM — business cat, card collector
// =====================================================================
function makeTom() {
  const g = new THREE.Group(), P = {};
  const fur = M(0x8d9099, { r: 0.85 }), furW = M(0xf2efe9, { r: 0.85 }), pink = M(0xf29bb0, { r: 0.6 });
  const pin = tex(128, 128, (c, w, h) => { c.fillStyle = '#2b2d36'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a5e6c'; for (let x = 6; x < w; x += 16) c.fillRect(x, 0, 2, h); }, [3, 3]);
  const suit = M(0xffffff, { map: pin, r: 0.65 });
  const shoe = M(0x5a3214, { r: 0.35, m: 0.1 }), gold = M(0xe0b23a, { r: 0.3, m: 0.9 }), tieM = M(0xb3121f, { r: 0.45 });
  const tabby = tex(512, 256, (c, w, h) => {
    c.fillStyle = '#8d9099'; c.fillRect(0, 0, w, h); c.fillStyle = '#5f626b';
    for (let i = 0; i < 9; i++) { const x = w * 0.25 + (i - 4) * 18; c.beginPath(); c.moveTo(x - 6, 0); c.lineTo(x + 6, 0); c.lineTo(x + 2, 60 - Math.abs(i - 4) * 8); c.lineTo(x - 2, 60 - Math.abs(i - 4) * 8); c.fill(); }
    for (let i = 0; i < 10; i++) { const x = (i / 10) * w + 30; c.fillRect(x, 60, 8, 50); }
  });

  P.legs = [];
  for (const s of [-1, 1]) {
    const hip = pivot(g, 0.15 * s, 0.85, 0);
    add(hip, C(0.09, 0.085, 0.62, 14), suit, 0, -0.31, 0);
    seam(hip, 0, -0.3, 0, 0.088, Math.PI / 2);
    add(hip, C(0.03, 0.03, 0.12, 10), steel, 0, -0.68, 0);
    joint(hip, 0, -0.73, 0, 0.045);
    add(hip, B(0.15, 0.09, 0.3), shoe, 0, -0.8, 0.05);
    add(hip, S(0.075, 12, 8), shoe, 0, -0.8, 0.19, 0, 0, 0, 1, 0.6, 0.8);
    P.legs.push(hip);
  }
  P.body = pivot(g, 0, 0.85, 0);
  add(P.body, new THREE.CapsuleGeometry(0.33, 0.45, 8, 20), suit, 0, 0.45, 0, 0, 0, 0, 1, 1, 0.82);
  seam(P.body, 0, 0.06, 0, 0.29, Math.PI / 2);
  add(P.body, B(0.17, 0.32, 0.03), M(0xf7f7f7), 0, 0.74, 0.27);
  add(P.body, B(0.065, 0.05, 0.04), tieM, 0, 0.87, 0.29);
  add(P.body, C(0.035, 0.065, 0.4, 4), tieM, 0, 0.63, 0.285, 0, Math.PI / 4, 0, 1, 1, 0.35);
  for (const s of [-1, 1]) add(P.body, B(0.09, 0.36, 0.03), M(0x1c1d24, { r: 0.5 }), 0.11 * s, 0.73, 0.275, 0, 0, 0.32 * s);
  add(P.body, C(0.15, 0.19, 0.08, 18), M(0xf7f7f7), 0, 0.97, 0);
  const badge = add(P.body, new THREE.PlaneGeometry(0.12, 0.05), M(0xffffff, { map: label('CEO', { w: 128, h: 52, bg: '#e0b23a', fg: '#2b2d36', font: 'bold 36px Trebuchet MS', border: null }), r: 0.3, m: 0.4 }), -0.19, 0.62, 0.262, 0, -0.45, 0);
  badge.castShadow = false;
  add(P.body, B(0.08, 0.04, 0.02), M(0xb3121f), 0.17, 0.66, 0.265, 0, 0.45, 0);
  // back panel
  add(P.body, B(0.34, 0.4, 0.08), darkMetal, 0, 0.55, -0.29);
  grille(P.body, 0, 0.62, -0.335, 0.07, Math.PI);
  for (const [x, y] of [[-0.14, 0.72], [0.14, 0.72], [-0.14, 0.38], [0.14, 0.38]]) bolt(P.body, x, y, -0.335, 0.016);
  // tail: fur segments on a jointed metal spine
  P.tail = [];
  let par = pivot(P.body, 0, 0.12, -0.26); par.rotation.x = -2.1;
  add(par, C(0.06, 0.06, 0.05, 10), darkMetal, 0, -0.01, 0);
  for (let i = 0; i < 8; i++) {
    const r = 0.05 - i * 0.003;
    add(par, S(r, 10, 8), fur, 0, 0.055, 0, 0, 0, 0, 1, 1.3, 1);
    add(par, new THREE.TorusGeometry(r * 0.8, 0.008, 4, 10), darkMetal, 0, 0.1, 0, Math.PI / 2);
    P.tail.push(par);
    const nx = pivot(par, 0, 0.1, 0); nx.rotation.x = 0.32; par = nx;
  }
  add(par, S(0.045, 10, 8), furW, 0, 0.03, 0);
  P.arms = [];
  for (const s of [-1, 1]) {
    const sh = pivot(P.body, 0.4 * s, 0.85, 0); joint(sh, 0, 0, 0, 0.065);
    add(sh, C(0.072, 0.068, 0.3, 12), suit, 0, -0.15, 0);
    add(sh, C(0.025, 0.025, 0.1, 8), steel, 0, -0.33, 0);
    const el = pivot(sh, 0, -0.36, 0); joint(el, 0, 0, 0, 0.05);
    add(el, C(0.064, 0.058, 0.24, 12), suit, 0, -0.14, 0);
    add(el, C(0.066, 0.066, 0.04, 12), M(0xf7f7f7), 0, -0.27, 0);
    add(el, C(0.028, 0.028, 0.08, 8), steel, 0, -0.31, 0);
    const hand = pivot(el, 0, -0.35, 0);
    add(hand, S(0.075, 14, 10), fur);
    for (let f = -1; f <= 1; f++) add(hand, S(0.028, 8, 6), pink, f * 0.03, -0.055, 0.04);
    P.arms.push({ sh, el, hand });
  }
  add(P.arms[1].el, C(0.07, 0.07, 0.035, 14), gold, 0, -0.22, 0);
  const cardTex = tex(256, 160, (c, w, h) => {
    c.fillStyle = '#fbf8f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0b23a'; c.fillRect(0, 0, 20, h);
    c.fillStyle = '#2b2d36'; c.font = 'bold 30px Georgia'; c.fillText('TOM', 34, 56);
    c.font = '18px Georgia'; c.fillText('ENTERPRISES', 34, 84); c.fillText('Chief Everything', 34, 120);
  });
  const cardM = M(0xffffff, { map: cardTex, r: 0.7 });
  const cardGeo = B(0.15, 0.094, 0.004);
  const fan = pivot(P.arms[1].hand, 0, -0.02, 0.06); fan.rotation.x = 1.25;
  for (let i = 0; i < 5; i++) { const c = pivot(fan); c.rotation.z = (i - 2) * 0.28; add(c, cardGeo, cardM, 0, 0.07, i * 0.004); }
  P.fan = fan;
  P.flyer = add(g, cardGeo, cardM, 0, -5, 0); P.flyer.visible = false;
  const leather = M(0x6b3b17, { r: 0.45 });
  const brief = pivot(P.arms[0].hand, 0, -0.08, 0);
  add(brief, new THREE.TorusGeometry(0.05, 0.012, 6, 14, Math.PI), M(0x2a1608), 0, -0.02, 0, 0, Math.PI / 2, Math.PI);
  add(brief, B(0.1, 0.27, 0.4), leather, 0, -0.18, 0);
  for (const z of [-0.1, 0.1]) add(brief, B(0.105, 0.03, 0.04), gold, 0, -0.06, z);
  P.brief = brief;
  // mechanical neck
  ribbed(P.body, 0, 1.06, 0, 0.12, 0.14, 4);
  for (const s of [-1, 1]) piston(P.body, [0.12 * s, 0.96, -0.04], [0.08 * s, 1.16, -0.04], 0.011);
  P.head = pivot(P.body, 0, 1.1, 0);
  add(P.head, S(0.38, 30, 22), M(0xffffff, { map: tabby, r: 0.85 }), 0, 0.3, 0, 0, 0, 0, 1.05, 0.95, 1);
  seam(P.head, 0, 0.3, 0, 0.395, 0, 0);
  P.ears = [];
  for (const s of [-1, 1]) {
    const ear = pivot(P.head, 0.2 * s, 0.56, -0.02); ear.rotation.z = -0.38 * s;
    add(ear, C(0.04, 0.04, 0.05, 10), darkMetal, 0, -0.01, 0);
    add(ear, new THREE.ConeGeometry(0.12, 0.25, 4), fur, 0, 0.1, 0, 0, Math.PI / 4, 0, 1, 1, 0.55);
    add(ear, new THREE.ConeGeometry(0.07, 0.16, 4), pink, 0, 0.08, 0.035, 0, Math.PI / 4, 0, 1, 1, 0.4);
    P.ears.push(ear);
  }
  for (const s of [-1, 1]) add(P.head, S(0.11, 14, 10), furW, 0.07 * s, 0.17, 0.32);
  P.jaw = pivot(P.head, 0, 0.1, 0.24);
  add(P.jaw, S(0.08, 12, 8), furW, 0, -0.01, 0.06);
  for (const s of [-1, 1]) bolt(P.head, 0.15 * s, 0.11, 0.3, 0.014);
  add(P.head, S(0.045, 10, 8), pink, 0, 0.255, 0.42, 0, 0, 0, 1.3, 0.8, 0.8);
  const wh = M(0xffffff, { r: 0.3 });
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) add(P.head, C(0.005, 0.005, 0.3, 4), wh, 0.24 * s, 0.19 + i * 0.03, 0.34, 0, 0, Math.PI / 2 + i * 0.15 * s);
  const lid = M(0x8d9099, { r: 0.85 });
  P.eyes = [eye(P.head, -0.14, 0.37, 0.3, 0.09, 0x3ccf5a, lid, { slit: true }), eye(P.head, 0.14, 0.37, 0.3, 0.09, 0x3ccf5a, lid, { slit: true })];
  add(P.head, B(0.12, 0.025, 0.03), black, -0.14, 0.5, 0.32, 0, 0, -0.25);
  add(P.head, B(0.12, 0.025, 0.03), black, 0.14, 0.52, 0.32, 0, 0, 0.05);
  const shades = pivot(P.head, 0, 0.6, 0.24); shades.rotation.x = -0.75;
  for (const s of [-1, 1]) add(shades, B(0.13, 0.065, 0.02), M(0x111111, { r: 0.1, m: 0.6 }), 0.085 * s, 0, 0);
  add(shades, B(0.05, 0.015, 0.015), gold, 0, 0.01, 0);

  P.anim = (t, k) => {
    P.body.rotation.y = Math.sin(t * 0.7) * 0.15 * k;
    P.tail.forEach((s, i) => { s.rotation.z = Math.sin(t * 2.2 - i * 0.6) * 0.18; });
    P.ears[0].rotation.x = Math.max(0, Math.sin(t * 3.1)) ** 20 * -0.4;
    const c = (t % 4) / 4;
    const wind = c < 0.55 ? 0 : c < 0.7 ? (c - 0.55) / 0.15 : Math.max(0, 1 - (c - 0.7) / 0.1);
    P.arms[1].sh.rotation.x = (-0.5 - wind * 0.6) * k;
    P.arms[1].el.rotation.x = -1.25 + wind * 0.7 * k;
    P.arms[1].sh.rotation.z = 0.15;
    P.fan.rotation.x = 1.25 - wind * 0.7 * k;
    if (k > 0.5 && c > 0.7) {
      const f = (c - 0.7) / 0.3; P.flyer.visible = true;
      P.flyer.position.set(0.5 - f * 0.3, 1.45 + f * 1.4 - f * f * 2.85, 0.3 + f * 1.6);
      P.flyer.rotation.set(f * 9, f * 4, f * 2);
    } else P.flyer.visible = false;
    P.arms[0].sh.rotation.x = Math.sin(t * 1.4) * 0.08 * k;
    P.arms[0].sh.rotation.z = -0.12;
    P.brief.rotation.x = Math.sin(t * 1.4 + 0.5) * 0.12 * k;
    P.head.rotation.z = Math.sin(t * 0.9) * 0.1 * k;
    P.jaw.rotation.x = Math.max(0, Math.sin(t * 5)) * 0.25 * k;
  };
  return { g, P };
}

// =====================================================================
// 5. ??? — the man from the first night
// =====================================================================
function makeMan() {
  const g = new THREE.Group(), P = {};
  const coat = M(0x121216, { r: 0.8 }), coatD = M(0x1a1a1e, { r: 0.8 }), pants = M(0x0b0b0e, { r: 0.8 });
  const skin = M(0xcbc6ba, { r: 0.7 }), hatM = M(0x0d0d10, { r: 0.7 }), shoeM = M(0x111111, { r: 0.4 });
  const hollow = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const pin = M(0x222222, { e: 0xffffff, ei: 0.12 }); glowMats.push(pin);
  const bx = (p, w, h, d, m, x, y, z) => add(p, B(w, h, d), m, x, y, z);

  // legs: thigh, knee joint, shin, ankle joint, shoe
  P.legs = [];
  for (const s of [-1, 1]) {
    const hip = pivot(g, 0.11 * s, 1.0, 0);
    joint(hip, 0, 0, 0, 0.06);
    bx(hip, 0.17, 0.42, 0.19, pants, 0, -0.24, 0);
    const knee = pivot(hip, 0, -0.48, 0); joint(knee, 0, 0, 0, 0.06);
    bx(knee, 0.15, 0.32, 0.17, pants, 0, -0.2, 0);
    add(knee, C(0.025, 0.025, 0.08, 8), steel, 0, -0.38, 0);
    joint(knee, 0, -0.41, 0, 0.04);
    bx(knee, 0.19, 0.1, 0.29, shoeM, 0, -0.47, 0.04);
    P.legs.push({ hip, knee });
  }
  P.body = pivot(g);
  bx(P.body, 0.46, 0.72, 0.24, coat, 0, 1.36, 0);
  bx(P.body, 0.47, 0.06, 0.25, coat, 0, 1.7, 0);
  bx(P.body, 0.5, 0.36, 0.28, coat, 0, 0.84, 0);   // coat tail, short enough to show the knees
  bx(P.body, 0.52, 0.08, 0.3, coatD, 0, 1.0, 0);
  ribbed(P.body, 0, 1.76, 0, 0.09, 0.1, 3);

  // head
  P.head = pivot(P.body, 0, 1.8, 0);
  bx(P.head, 0.34, 0.38, 0.32, skin, 0, 0.19, 0);
  for (const x of [-0.075, 0.075]) {
    add(P.head, B(0.085, 0.11, 0.02), hollow, x, 0.205, 0.162).castShadow = false;
    add(P.head, S(0.02, 8, 6), pin, x, 0.205, 0.168);
  }
  // mouth line runs round the sides as a jaw seam, with hinge bolts
  add(P.head, B(0.2, 0.012, 0.02), hollow, 0, 0.1, 0.162).castShadow = false;
  for (const s of [-1, 1]) {
    add(P.head, B(0.02, 0.012, 0.22), hollow, 0.171 * s, 0.1, 0.05).castShadow = false;
    bolt(P.head, 0.172 * s, 0.1, -0.06, 0.02, 'x');
  }
  bx(P.head, 0.36, 0.09, 0.34, hatM, 0, 0.425, 0);
  bx(P.head, 0.36, 0.22, 0.06, hatM, 0, 0.29, -0.165);
  add(P.head, C(0.3, 0.3, 0.025, 24), hatM, 0, 0.45, 0);
  add(P.head, C(0.17, 0.19, 0.2, 18), hatM, 0, 0.56, 0);

  // arms: sleeve, elbow joint, forearm, wrist joint, hand
  P.arms = [];
  for (const s of [-1, 1]) {
    const sh = pivot(P.body, 0.31 * s, 1.66, 0); joint(sh, 0, 0, 0, 0.065);
    bx(sh, 0.15, 0.28, 0.16, coat, 0, -0.16, 0);
    const el = pivot(sh, 0, -0.33, 0); joint(el, 0, 0, 0, 0.055);
    bx(el, 0.13, 0.2, 0.14, coat, 0, -0.12, 0);
    add(el, C(0.022, 0.022, 0.06, 8), steel, 0, -0.25, 0);
    joint(el, 0, -0.28, 0, 0.035);
    const hand = pivot(el, 0, -0.36, 0);
    bx(hand, 0.1, 0.13, 0.08, skin, 0, 0, 0);
    for (let f = -1; f <= 1; f++) add(hand, C(0.012, 0.012, 0.07, 6), steel, f * 0.03, -0.09, 0, 0, 0, 0);
    P.arms.push({ sh, el, hand });
  }
  // the pepperoni pizza he never eats
  P.arms[1].el.rotation.x = -1.45;
  const pz = pivot(P.arms[1].hand, 0, -0.04, 0); pz.rotation.x = 1.45;
  add(pz, C(0.24, 0.24, 0.03, 24), M(0xd9a35a, { r: 0.8 }), 0, 0.02, 0.14);
  add(pz, C(0.21, 0.21, 0.012, 24), M(0xe8c65a, { r: 0.7 }), 0, 0.04, 0.14);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = i ? 0.12 : 0; add(pz, C(0.035, 0.035, 0.012, 12), M(0xa8281e, { r: 0.6 }), Math.cos(a) * r, 0.05, 0.14 + Math.sin(a) * r); }
  g.scale.set(1.06, 1.12, 1.06);

  P.eyes = [];
  P.anim = (t) => {
    // he barely moves: a sudden head tilt, held, then snapped back
    const c = t % 7;
    P.head.rotation.z = c > 4.5 && c < 6.2 ? 0.28 : 0;
    P.arms[0].hand.rotation.x = c > 5 && c < 5.15 ? 0.4 : 0;
  };
  return { g, P };
}


// =====================================================================
// REDESIGN A. ENTREPRENEUR TOM, "THE SALESMAN"
// skinny door-to-door cat, bad checked suit, clipboard, frozen grin, one camera-lens eye that zooms
// =====================================================================
function makeTomSalesman() {
  const g = new THREE.Group(), P = {};
  const fur = M(0x9a8f86, { r: 0.85 }), furW = M(0xefe8dc, { r: 0.85 }), pink = M(0xe89aa8, { r: 0.6 });
  const check = tex(256, 256, (c, w, h) => { c.fillStyle = '#9b7a3c'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(70,40,20,.55)'; for (let x = 0; x < w; x += 32) { c.fillRect(x, 0, 12, h); c.fillRect(0, x, w, 12); }
    c.fillStyle = 'rgba(210,60,40,.6)'; for (let x = 20; x < w; x += 32) { c.fillRect(x, 0, 2, h); c.fillRect(0, x, w, 2); } }, [3, 3]);
  const suit = M(0xffffff, { map: check, r: 0.75 }), shoe = M(0x2a1c12, { r: 0.35, m: 0.1 }), tie = M(0x1d6b4a, { r: 0.5 });
  // legs: thin, with exposed knees
  P.legs = [];
  for (const s of [-1, 1]) {
    const hip = pivot(g, 0.12 * s, 0.86, 0); joint(hip, 0, 0, 0, 0.055);
    add(hip, C(0.07, 0.06, 0.4, 12), suit, 0, -0.22, 0);
    const knee = pivot(hip, 0, -0.44, 0); joint(knee, 0, 0, 0, 0.05);
    add(knee, C(0.022, 0.022, 0.34, 8), steel, 0, -0.18, 0);
    piston(knee, [0.04 * s, -0.02, -0.03], [0.04 * s, -0.3, -0.02], 0.01);
    add(knee, B(0.13, 0.07, 0.3), shoe, 0, -0.39, 0.06);
    add(knee, C(0.055, 0.06, 0.06, 12), suit, 0, -0.02, 0);
    P.legs.push(hip);
  }
  P.body = pivot(g, 0, 0.86, 0);
  add(P.body, new THREE.CapsuleGeometry(0.2, 0.5, 8, 18), suit, 0, 0.36, 0, 0, 0, 0, 1, 1, 0.75);
  seam(P.body, 0, 0.02, 0, 0.19, Math.PI / 2);
  // shirt front, skinny tie, name badge
  add(P.body, B(0.13, 0.42, 0.02), M(0xf2efe6, { r: 0.6 }), 0, 0.5, 0.15);
  add(P.body, B(0.04, 0.36, 0.02), tie, 0, 0.47, 0.165);
  add(P.body, new THREE.ConeGeometry(0.035, 0.06, 4), tie, 0, 0.27, 0.165, Math.PI);
  add(P.body, new THREE.PlaneGeometry(0.12, 0.07), M(0xffffff, { map: label('HELLO! TOM', { w: 256, h: 150, bg: '#f4f1ea', fg: '#c0392b', font: 'bold 54px Trebuchet MS', border: '#c0392b' }), r: 0.6 }), -0.11, 0.62, 0.16, 0, -0.25, 0);
  for (const y of [0.42, 0.3]) add(P.body, S(0.016, 8, 6), brass, 0.07, y, 0.16);
  // chest speaker for the recorded pitch + back access panel
  grille(P.body, 0, 0.42, -0.16, 0.06, Math.PI);
  add(P.body, B(0.22, 0.3, 0.05), darkMetal, 0, 0.45, -0.14);
  wires(P.body, [0.05, 0.3, -0.17], [0.03, 0.62, -0.16]);
  // arms: long and bony
  P.arms = [];
  for (const s of [-1, 1]) {
    const sh = pivot(P.body, 0.25 * s, 0.68, 0); joint(sh, 0, 0, 0, 0.055);
    add(sh, C(0.055, 0.05, 0.32, 12), suit, 0, -0.18, 0);
    const el = pivot(sh, 0, -0.36, 0); joint(el, 0, 0, 0, 0.045);
    add(el, C(0.018, 0.018, 0.3, 8), steel, 0, -0.16, 0);
    piston(el, [0.03, 0, 0.02], [0.03, -0.26, 0.02], 0.009);
    const hand = pivot(el, 0, -0.34, 0);
    add(hand, S(0.06, 12, 10), furW, 0, 0, 0, 0, 0, 0, 1, 0.8, 1);
    for (let i = -1; i <= 1; i++) add(hand, C(0.012, 0.012, 0.06, 6), furW, i * 0.025, -0.05, 0.02);
    P.arms.push({ sh, el, hand });
  }
  // the clipboard (left) and a clicky pen (right)
  const cb = pivot(P.arms[0].hand, 0.02, -0.08, 0.1); cb.rotation.set(-1.2, 0, 0);
  add(cb, B(0.24, 0.32, 0.015), M(0x8a5a2b, { r: 0.7 }), 0, 0, 0);
  add(cb, B(0.2, 0.26, 0.004), M(0xf4f1ea), 0, -0.01, 0.01);
  for (let i = 0; i < 5; i++) add(cb, B(0.14, 0.008, 0.002), black, -0.01, 0.07 - i * 0.04, 0.013);
  add(cb, B(0.08, 0.03, 0.02), steel, 0, 0.16, 0.01);
  const pen = add(P.arms[1].hand, C(0.008, 0.008, 0.14, 6), M(0x1d4fb8), 0, -0.06, 0.05, 0.6, 0, 0);
  P.pen = pen;
  // neck: ribbed, a little too long
  ribbed(P.body, 0, 0.88, 0, 0.065, 0.16, 4);
  P.head = pivot(P.body, 0, 0.96, 0);
  // head: narrow cat skull, ears, frozen grin
  add(P.head, S(0.22, 26, 20), fur, 0, 0.2, 0, 0, 0, 0, 1, 1.05, 0.95);
  add(P.head, S(0.13, 18, 14), furW, 0, 0.12, 0.13, 0, 0, 0, 1.25, 0.8, 0.7);
  seam(P.head, 0, 0.2, 0, 0.215, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    const ear = pivot(P.head, 0.13 * s, 0.38, -0.02); ear.rotation.z = -0.3 * s;
    add(ear, new THREE.ConeGeometry(0.07, 0.17, 4), fur, 0, 0.06, 0);
    add(ear, new THREE.ConeGeometry(0.04, 0.11, 4), pink, 0, 0.05, 0.022);
    joint(ear, 0, -0.01, 0, 0.022);
  }
  // slicked-back hair with a little cowlick
  add(P.head, S(0.18, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), M(0x2a1c12, { r: 0.25, m: 0.2 }), 0, 0.27, -0.03, -0.25);
  add(P.head, new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI * 1.5), M(0x2a1c12, { r: 0.25 }), 0.02, 0.43, 0.05, 0, 0, 0.4);
  // left: a normal eye. right: a camera lens that zooms in and out
  const lidMat = M(0x9a8f86, { r: 0.8 });
  const eL = eye(P.head, -0.085, 0.24, 0.16, 0.06, 0x2fa84a, lidMat);
  const lensG = pivot(P.head, 0.085, 0.24, 0.17);
  add(lensG, C(0.065, 0.065, 0.04, 20), darkMetal, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; bolt(lensG, Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.022, 0.008); }
  const barrel = pivot(lensG, 0, 0, 0.02);
  add(barrel, C(0.045, 0.05, 0.09, 18), M(0x1a1a1a, { r: 0.3, m: 0.6 }), 0, 0, 0.045, Math.PI / 2);
  add(barrel, new THREE.TorusGeometry(0.046, 0.006, 6, 18), steel, 0, 0, 0.09);
  const glass = M(0x3b1a5a, { r: 0.05, m: 0.4, e: 0xd02040, ei: 0.12 }); glowMats.push(glass);
  add(barrel, C(0.036, 0.036, 0.01, 18), glass, 0, 0, 0.092, Math.PI / 2);
  add(barrel, S(0.008, 6, 6), M(0xffffff, { e: 0xffffff, ei: 0.8 }), 0.012, 0.012, 0.098);
  const tally = M(0xff2020, { e: 0xff2020, ei: 0.3 }); glowMats.push(tally);
  add(lensG, S(0.01, 8, 6), tally, 0.055, 0.05, 0.02);
  P.lens = barrel;
  // the camera eye still needs a lid for blinking: a metal shutter
  const shutterLid = pivot(lensG, 0, 0, 0.0);
  add(shutterLid, new THREE.SphereGeometry(0.068, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), darkMetal, 0, 0, 0.005, 0, 0, 0, 1, 1, 0.3);
  shutterLid.rotation.x = -0.35;
  P.eyes = [eL, { e: lensG, look: pivot(lensG), lid: shutterLid }];
  // nose, whiskers, the grin
  add(P.head, new THREE.ConeGeometry(0.025, 0.03, 3), pink, 0, 0.17, 0.25, Math.PI / 2 + 0.3, 0, Math.PI);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(P.head, C(0.003, 0.003, 0.2, 4), black, 0.13 * s, 0.15 + (i - 1) * 0.02, 0.2, 0, 0, Math.PI / 2 + (i - 1) * 0.12 * s);
  const grin = pivot(P.head, 0, 0.09, 0.21);
  add(grin, new THREE.TorusGeometry(0.1, 0.018, 8, 22, Math.PI), black, 0, 0.02, 0, Math.PI, 0, 0, 1, 0.55, 1);
  for (let i = 0; i < 8; i++) { const a = Math.PI * (0.15 + i * 0.1); add(grin, B(0.018, 0.022, 0.01), eyeWhite, Math.cos(a) * 0.09, -Math.sin(a) * 0.045 + 0.02, 0.012); }
  P.jaw = pivot(P.head, 0, 0.06, 0.18);
  add(P.jaw, B(0.12, 0.025, 0.05), furW);
  for (const s of [-1, 1]) bolt(P.jaw, 0.065 * s, 0.005, 0.02, 0.01);
  // tail: a coiled spring with a fur tip
  const tail = pivot(P.body, 0, 0.05, -0.15); tail.rotation.x = -0.9;
  for (let i = 0; i < 8; i++) add(tail, new THREE.TorusGeometry(0.035, 0.008, 6, 12), steel, 0, i * 0.035, 0, Math.PI / 2);
  add(tail, S(0.045, 10, 8), fur, 0, 0.3, 0, 0, 0, 0, 1, 1.6, 1);
  P.tail = tail;
  P.anim = (t, k) => {
    // the pitch: lean in, nod, tap the clipboard, wave the pen
    const lean = (Math.sin(t * 0.7) * 0.5 + 0.5);
    P.body.rotation.x = 0.12 + lean * 0.16 * k;
    P.head.rotation.x = -0.1 + Math.sin(t * 3.2) * 0.08 * k - lean * 0.12 * k;
    P.head.rotation.z = Math.sin(t * 0.9) * 0.12 * k;
    P.arms[0].sh.rotation.x = -0.9; P.arms[0].el.rotation.x = -0.9 + Math.sin(t * 5) * 0.05 * k;
    P.arms[1].sh.rotation.x = (-0.5 - lean * 0.6) * k - 0.1; P.arms[1].sh.rotation.z = 0.15;
    P.arms[1].el.rotation.x = -1.2 + Math.sin(t * 6) * 0.35 * k;
    P.lens.position.z = 0.02 + (Math.sin(t * 1.3) * 0.5 + 0.5) * 0.06 * (0.3 + k);
    P.lens.rotation.z = t * 0.6;
    P.jaw.position.y = 0.06 - Math.max(0, Math.sin(t * 9)) * 0.025 * k;
    P.tail.rotation.z = Math.sin(t * 2.2) * 0.4 * k;
    P.legs[0].rotation.x = Math.sin(t * 1.4) * 0.08 * k; P.legs[1].rotation.x = -Math.sin(t * 1.4) * 0.08 * k;
  };
  return { g, P };
}

// =====================================================================
// REDESIGN B. MARACAS MAYOR, "THE STATESMAN"
// a giant tin wind-up toy: printed-on suit, rivets, a brass key in his back that turns while the music box is wound
// =====================================================================
function makeMayorStatesman() {
  const g = new THREE.Group(), P = {};
  // lithographed tin: the suit is PRINTED on the metal
  const litho = tex(512, 512, (c, w, h) => {
    c.fillStyle = '#1f3a6b'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e9e1cf'; c.beginPath(); c.moveTo(w * 0.38, 0); c.lineTo(w * 0.62, 0); c.lineTo(w * 0.5, h * 0.5); c.fill();
    c.fillStyle = '#c1121f'; c.beginPath(); c.moveTo(w * 0.47, h * 0.05); c.lineTo(w * 0.53, h * 0.05); c.lineTo(w * 0.55, h * 0.4); c.lineTo(w * 0.5, h * 0.46); c.lineTo(w * 0.45, h * 0.4); c.fill();
    c.strokeStyle = '#13264a'; c.lineWidth = 6; c.beginPath(); c.moveTo(w * 0.36, 0); c.lineTo(w * 0.5, h * 0.55); c.lineTo(w * 0.64, 0); c.stroke();
    c.fillStyle = '#e0b23a'; for (const y of [0.6, 0.72, 0.84]) { c.beginPath(); c.arc(w * 0.5, h * y, 10, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 40; i++) c.fillRect(Math.random() * w, Math.random() * h, 30, 2);
    c.fillStyle = 'rgba(120,60,20,.35)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 10, 0, 7); c.fill(); }
  });
  litho.wrapS = THREE.RepeatWrapping; litho.offset.x = 0.5;
  const tin = M(0xffffff, { map: litho, r: 0.35, m: 0.55 }), tinRed = M(0xb3261e, { r: 0.35, m: 0.55 }), tinCream = M(0xe9e1cf, { r: 0.35, m: 0.5 });
  const tinBlack = M(0x1a1a1e, { r: 0.3, m: 0.6 }), gold = M(0xe0b23a, { r: 0.25, m: 0.9 });
  const rivetRing = (parent, y, r, n = 14) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; add(parent, S(0.012, 6, 4), steel, Math.cos(a) * r, y, Math.sin(a) * r); } };
  // feet: chunky tin blocks on hidden wheels, like a toy
  P.legs = [];
  for (const s of [-1, 1]) {
    const hip = pivot(g, 0.13 * s, 0.62, 0);
    add(hip, C(0.08, 0.08, 0.36, 14), tinBlack, 0, -0.2, 0);
    rivetRing(hip, -0.05, 0.081, 8);
    add(hip, B(0.2, 0.12, 0.32), tinRed, 0, -0.44, 0.05);
    for (const z of [-0.07, 0.15]) add(hip, C(0.035, 0.035, 0.22, 10), darkMetal, 0, -0.5, z, 0, 0, Math.PI / 2);
    P.legs.push(hip);
  }
  // body: a riveted tin drum
  P.body = pivot(g, 0, 0.62, 0);
  add(P.body, C(0.34, 0.36, 0.7, 28), tin, 0, 0.35, 0);
  for (const y of [0.02, 0.69]) { add(P.body, new THREE.TorusGeometry(0.35, 0.02, 6, 28), gold, 0, y, 0, Math.PI / 2); rivetRing(P.body, y + (y < 0.1 ? 0.04 : -0.04), 0.352); }
  // vertical seam down the side, with rivets
  for (let i = 0; i < 6; i++) add(P.body, S(0.012, 6, 4), steel, 0.35, 0.1 + i * 0.1, 0);
  // the RE-ELECT sash
  const sashG = pivot(P.body, 0, 0.4, 0); sashG.rotation.z = 0.55;
  add(sashG, C(0.365, 0.365, 0.09, 28, true), M(0xffffff, { map: label('RE-ELECT', { w: 512, h: 64, bg: '#f2efe6', fg: '#c1121f', font: 'bold 46px Trebuchet MS', border: null }), r: 0.5, side: THREE.DoubleSide }), 0, 0, 0);
  // THE KEY: big brass wind-up key in his back
  P.key = pivot(P.body, 0, 0.4, -0.36);
  add(P.key, C(0.03, 0.03, 0.2, 10), gold, 0, 0, -0.08, Math.PI / 2);
  const bow = pivot(P.key, 0, 0, -0.2);
  for (const s of [-1, 1]) add(bow, new THREE.TorusGeometry(0.1, 0.028, 8, 18), gold, 0.11 * s, 0, 0, 0, Math.PI / 2, 0);
  add(bow, S(0.04, 10, 8), gold, 0, 0, 0);
  add(P.body, C(0.06, 0.06, 0.02, 16), darkMetal, 0, 0.4, -0.35, Math.PI / 2);
  // arms: segmented tin tubes, maracas
  P.arms = [];
  const marHead = tex(128, 128, (c, w, h) => { c.fillStyle = '#e63946'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb703'; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 14); c.fillStyle = '#2a9d8f'; for (let y = 16; y < h; y += 32) c.fillRect(0, y, w, 4); });
  for (const s of [-1, 1]) {
    const sh = pivot(P.body, 0.38 * s, 0.6, 0); joint(sh, 0, 0, 0, 0.065);
    for (let i = 0; i < 3; i++) add(sh, C(0.055, 0.055, 0.09, 14), i % 2 ? tinCream : tinBlack, 0, -0.06 - i * 0.095, 0);
    const el = pivot(sh, 0, -0.33, 0); joint(el, 0, 0, 0, 0.05);
    for (let i = 0; i < 3; i++) add(el, C(0.048, 0.048, 0.08, 14), i % 2 ? tinBlack : tinCream, 0, -0.05 - i * 0.085, 0);
    const hand = pivot(el, 0, -0.3, 0);
    add(hand, S(0.06, 12, 10), M(0xf2efe6, { r: 0.4, m: 0.3 }));
    const mar = pivot(hand, 0, -0.02, 0.06); mar.rotation.x = -1.3;
    add(mar, C(0.016, 0.02, 0.18, 8), M(0x8a5a2b, { r: 0.6 }), 0, 0.05, 0);
    add(mar, S(0.075, 16, 12), M(0xffffff, { map: marHead, r: 0.35, m: 0.4 }), 0, 0.18, 0, 0, 0, 0, 1, 1.2, 1);
    P.arms.push({ sh, el, hand, mar });
  }
  // neck: a fat spring (toys have springs)
  const neck = pivot(P.body, 0, 0.72, 0);
  for (let i = 0; i < 5; i++) add(neck, new THREE.TorusGeometry(0.075, 0.016, 6, 16), steel, 0, i * 0.035, 0, Math.PI / 2);
  P.head = pivot(P.body, 0, 0.88, 0);
  // the tin maraca head, painted stripes, a visible seam where the two halves were crimped together
  const stripes = tex(256, 256, (c, w, h) => { c.fillStyle = '#e8b04a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c1121f'; for (let y = 10; y < h; y += 46) c.fillRect(0, y, w, 12); c.fillStyle = '#2a9d8f'; for (let y = 28; y < h; y += 46) c.fillRect(0, y, w, 5);
    c.fillStyle = 'rgba(120,60,20,.3)'; for (let i = 0; i < 20; i++) { c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 7, 0, 7); c.fill(); } });
  add(P.head, S(0.3, 30, 22), M(0xffffff, { map: stripes, r: 0.3, m: 0.55 }), 0, 0.32, 0, 0, 0, 0, 1, 1.18, 1);
  add(P.head, new THREE.TorusGeometry(0.3, 0.018, 6, 30), gold, 0, 0.32, 0, 0, Math.PI / 2, 0, 1, 1.18, 1);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(P.head, S(0.012, 6, 4), steel, 0, 0.32 + Math.sin(a) * 0.354, Math.cos(a) * 0.3); }
  // misaligned painted-on eyes (real eyes behind them, the paint has worn through)
  const lidMat = M(0xe8b04a, { r: 0.35, m: 0.5 });
  P.eyes = [eye(P.head, -0.11, 0.43, 0.24, 0.075, 0x1d4fb8, lidMat), eye(P.head, 0.12, 0.395, 0.245, 0.085, 0x1d4fb8, lidMat)];
  add(P.head, B(0.11, 0.022, 0.02), black, -0.11, 0.54, 0.27, 0, 0, -0.18);
  add(P.head, B(0.11, 0.022, 0.02), black, 0.13, 0.5, 0.27, 0, 0, 0.05);
  // painted rosy cheeks + a painted moustache, and a ventriloquist hinge jaw
  for (const s of [-1, 1]) add(P.head, C(0.045, 0.045, 0.005, 16), M(0xe86a7a, { r: 0.5 }), 0.17 * s, 0.3, 0.255, Math.PI / 2, 0, 0, 1, 1, 0.7);
  for (const s of [-1, 1]) add(P.head, new THREE.CapsuleGeometry(0.025, 0.1, 4, 8), M(0x2a1a10, { r: 0.4 }), 0.065 * s, 0.29, 0.285, 0, 0, Math.PI / 2 - 0.3 * s);
  P.jaw = pivot(P.head, 0, 0.19, 0.25);
  add(P.jaw, B(0.16, 0.06, 0.04), tinCream);
  for (const s of [-1, 1]) { add(P.head, B(0.006, 0.09, 0.006), black, 0.08 * s, 0.2, 0.27); bolt(P.jaw, 0.085 * s, 0.01, 0.02, 0.01); }
  // tin top hat with a key-slot on top, crooked
  P.hat = pivot(P.head, 0, 0.66, 0); P.hat.rotation.z = -0.15;
  add(P.hat, C(0.27, 0.27, 0.025, 26), tinBlack, 0, 0, 0);
  add(P.hat, C(0.18, 0.19, 0.38, 24), tinBlack, 0, 0.2, 0);
  add(P.hat, C(0.192, 0.192, 0.06, 24), tinRed, 0, 0.05, 0);
  rivetRing(P.hat, 0.38, 0.18, 10);
  add(P.hat, S(0.04, 10, 8), gold, 0.12, 0.12, 0.13);
  P.anim = (t, k) => {
    // stiff clockwork: everything moves in little ticks
    const tick = Math.floor(t * 4) / 4;
    P.key.rotation.z = t * 2.2 * (0.15 + k);
    P.body.rotation.z = Math.sin(tick * 3) * 0.07 * k;
    P.body.position.y = 0.62 + Math.abs(Math.sin(tick * 3)) * 0.02 * k;
    P.legs[0].rotation.x = Math.sin(tick * 3) * 0.18 * k; P.legs[1].rotation.x = -Math.sin(tick * 3) * 0.18 * k;
    const shake = Math.sign(Math.sin(t * 14));
    P.arms[0].sh.rotation.x = (-0.5 + Math.sin(tick * 1.5) * 0.5) * k; P.arms[1].sh.rotation.x = (-0.5 - Math.sin(tick * 1.5) * 0.5) * k;
    P.arms[0].sh.rotation.z = -0.25 * k; P.arms[1].sh.rotation.z = 0.25 * k;
    P.arms[0].el.rotation.x = -1.4 + shake * 0.12 * k; P.arms[1].el.rotation.x = -1.4 - shake * 0.12 * k;
    P.head.rotation.z = Math.round(Math.sin(t * 0.9) * 3) * 0.06 * k;
    P.hat.rotation.x = Math.max(0, Math.sin(t * 0.6 - 1)) ** 8 * -0.6 * k;
    P.jaw.position.y = 0.19 - (Math.floor(t * 6) % 2) * 0.03 * k;
  };
  return { g, P };
}
export { makeBucketBob, makeDucky, makeMayor, makeTom, makeMan, makeTomSalesman, makeMayorStatesman, glowMats, M, add, pivot, tex, S, C, B, label };
