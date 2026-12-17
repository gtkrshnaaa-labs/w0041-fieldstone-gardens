import * as THREE from 'three';

const SIZE = 1024;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(SIZE, SIZE);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 60);
camera.position.set(2.9, 2.45, 4.0);
camera.lookAt(0, 0.85, 0);

function mat(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: options.roughness ?? 0.58,
    metalness: options.metalness ?? 0.04,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    side: options.side ?? THREE.FrontSide,
  });
}
function add(g, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}
function box(g, w, h, d, m, x=0, y=0, z=0, rx=0, ry=0, rz=0) { return add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz); }
function cyl(g, rt, rb, h, m, x=0, y=0, z=0, rx=0, ry=0, rz=0, seg=36) { return add(g, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, rx, ry, rz); }
function sphere(g, r, m, x=0, y=0, z=0, sx=1, sy=1, sz=1) { const mesh = add(g, new THREE.SphereGeometry(r, 32, 24), m, x, y, z); mesh.scale.set(sx, sy, sz); return mesh; }
function torus(g, r, tube, m, x=0, y=0, z=0, rx=0, ry=0, rz=0, arc=Math.PI*2) { return add(g, new THREE.TorusGeometry(r, tube, 16, 48, arc), m, x, y, z, rx, ry, rz); }
function cone(g, r, h, m, x=0, y=0, z=0, rx=0, ry=0, rz=0, seg=36) { return add(g, new THREE.ConeGeometry(r, h, seg), m, x, y, z, rx, ry, rz); }
function lathe(g, pts, m, x=0, y=0, z=0) { return add(g, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 52), m, x, y, z); }
function shade(color, f) { return new THREE.Color(color).multiplyScalar(f); }
function light(color, f) { return new THREE.Color(color).lerp(new THREE.Color(0xffffff), f); }
const cream = mat(0xf2e8d8);
const dark = mat(0x2b2520);
const white = mat(0xf8f6ef);
const gold = mat(0xd7b46a, { metalness: 0.55, roughness: 0.32 });

function createScene() {
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xfff5e6, 0x5e4a3a, 1.35));
  const key = new THREE.DirectionalLight(0xffe4bd, 2.35);
  key.position.set(4.5, 7.5, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -4.5; key.shadow.camera.right = 4.5; key.shadow.camera.top = 4.5; key.shadow.camera.bottom = -4.5;
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 22; key.shadow.bias = -0.0004;
  s.add(key);
  const fill = new THREE.DirectionalLight(0xfffaf0, 0.8);
  fill.position.set(-5, 3.5, 4);
  s.add(fill);
  const rim = new THREE.DirectionalLight(0xffd2a0, 1.2);
  rim.position.set(-3, 3.5, -4.5);
  s.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3.8, 64), new THREE.ShadowMaterial({ color: 0x1d130e, opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  return s;
}
function fitToFrame(g, target = 1.32) {
  g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g);
  const size = b.getSize(new THREE.Vector3());
  const c = b.getCenter(new THREE.Vector3());
  const scale = target / Math.max(size.x, size.y, size.z);
  g.scale.setScalar(scale);
  g.position.set(-c.x * scale, -b.min.y * scale, -c.z * scale);
}
function disposeScene(scene) {
  scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (!o.material) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.dispose()); });
}

/* Shared helpers for batch 4 visual scenes */
function tube(g, pts, radius, m, seg = 26) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  return add(g, new THREE.TubeGeometry(curve, seg, radius, 8, false), m);
}
function shapeMesh(g, shape, depth, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, bevel = 0.02) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 26 });
  geo.center();
  return add(g, geo, m, x, y, z, rx, ry, rz);
}
function physical(color, opacity = 0.55, extra = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color), roughness: extra.roughness ?? 0.07, metalness: extra.metalness ?? 0,
    transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide, depthWrite: false,
  });
}
function gridBase(g, w, d, color, y = 0.02) {
  box(g, w, 0.06, d, mat(color, { roughness: 0.9 }), 0, y - 0.03, 0);
}
function waterDisc(g, color, r = 1.5, y = 0.1) {
  cyl(g, r, r, 0.08, mat(color, { roughness: 0.25, metalness: 0.08 }), 0, y - 0.04, 0, 0, 0, 0, 56);
  for (let i = 0; i < 3; i++) torus(g, r * (0.35 + i * 0.22), 0.018, mat(light(color, 0.55), { roughness: 0.3 }), 0.1 - i * 0.12, y + 0.015, 0.08 - i * 0.08, Math.PI / 2, 0, 0);
}
function leafShape(g, x, y, z, sx, sy, sz, color, ry = 0, rz = 0) {
  const leaf = sphere(g, 0.5, mat(color, { roughness: 0.8 }), x, y, z, sx, sy, sz);
  leaf.rotation.y = ry; leaf.rotation.z = rz; return leaf;
}

/* 1. Kayak & coastal tours */
function buildKayak(g, v, color, accent) {
  const hull = mat(color, { roughness: 0.35 });
  const trim = mat(accent, { roughness: 0.4 });
  const wood = mat(0xb98a55, { roughness: 0.62 });
  const dark = mat(0x1d2828, { roughness: 0.5 });
  const water = 0x9ad6d0;
  const rockM = mat(0x777c7c, { roughness: 0.92 });
  if (v === 0) {
    waterDisc(g, water, 1.65, 0.12);
    const hullM = new THREE.Group(); g.add(hullM);
    box(hullM, 2.25, 0.28, 0.46, hull, 0, 0.32, 0);
    sphere(hullM, 0.5, hull, 1.1, 0.32, 0, 0.55, 0.3, 0.46);
    sphere(hullM, 0.5, hull, -1.1, 0.32, 0, 0.55, 0.3, 0.46);
    box(hullM, 1.82, 0.08, 0.18, trim, 0, 0.48, 0);
    cyl(hullM, 0.25, 0.28, 0.08, dark, 0, 0.49, 0.02, 0, 0, 0, 24);
    torus(hullM, 0.26, 0.045, trim, 0, 0.5, 0.02, Math.PI / 2, 0, 0);
    hullM.rotation.y = -0.35; hullM.rotation.z = 0.04;
    // paddle resting across
    cyl(g, 0.035, 0.035, 2.15, wood, 0.12, 0.68, 0.38, 0, 0, Math.PI / 2 + 0.18, 16);
    for (const sx of [-0.98, 1.2]) {
      const blade = sphere(g, 0.16, trim, sx, 0.66, 0.38, 1.5, 0.22, 0.85);
      blade.rotation.z = 0.18;
    }
    for (let i = 0; i < 4; i++) sphere(g, 0.12, rockM, -1.15 + i * 0.22, 0.2, -0.95 + (i % 2) * 0.12, 1, 0.7, 0.9);
    g.rotation.y = -0.1; g.rotation.x = 0.16;
  } else if (v === 1) {
    waterDisc(g, water, 1.65, 0.12);
    const island = new THREE.Group(); g.add(island);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1;
      sphere(island, 0.42 + (i % 2) * 0.12, rockM, Math.cos(a) * 0.55, 0.22 + (i % 2) * 0.04, Math.sin(a) * 0.42, 1, 0.62, 0.9);
    }
    // lighthouse
    const base = cone(island, 0.42, 0.55, mat(0x6f7672, { roughness: 0.9 }), 0, 0.58, 0);
    const tower = new THREE.Group(); island.add(tower);
    for (let i = 0; i < 4; i++) {
      cyl(tower, 0.2 - i * 0.022, 0.23 - i * 0.022, 0.44, mat(i % 2 ? accent : 0xf6f1e4, { roughness: 0.55 }), 0, 0.25 + i * 0.44, 0, 0, 0, 0, 24);
    }
    cyl(tower, 0.25, 0.25, 0.08, dark, 0, 2.04, 0, 0, 0, 0, 24);
    cyl(tower, 0.16, 0.16, 0.24, physical(0xffd878, 0.75), 0, 2.2, 0, 0, 0, 0, 20);
    cone(tower, 0.2, 0.22, trim, 0, 2.42, 0, 0, 0, 0, 20);
    tower.position.set(0.05, 0.66, -0.04);
    // tiny kayak in water
    shapeMesh(g, (() => { const s = new THREE.Shape(); s.moveTo(-0.42, 0); s.quadraticCurveTo(-0.2, 0.09, 0, 0.09); s.quadraticCurveTo(0.3, 0.09, 0.5, 0); s.quadraticCurveTo(0.28, -0.09, 0, -0.09); s.quadraticCurveTo(-0.24, -0.09, -0.42, 0); return s; })(), 0.08, trim, 0.85, 0.17, -0.7, -Math.PI / 2, 0.5, 0, 0.01);
    g.rotation.y = -0.2; g.rotation.x = 0.2;
  } else if (v === 2) {
    // tide camp on sand
    cyl(g, 1.6, 1.65, 0.1, mat(0xe2d1ad, { roughness: 0.95 }), 0, 0.05, 0, 0, 0, 0, 48);
    // tent prism from extruded triangle
    const tri = new THREE.Shape(); tri.moveTo(-0.78, 0); tri.lineTo(0.78, 0); tri.lineTo(0, 0.95); tri.closePath();
    shapeMesh(g, tri, 1.15, mat(color, { roughness: 0.7 }), -0.1, 0.46, 0.02, 0, 0, 0, 0.03);
    const door = new THREE.Shape(); door.moveTo(-0.25, 0); door.lineTo(0.25, 0); door.lineTo(0, 0.56); door.closePath();
    shapeMesh(g, door, 0.04, dark, -0.1, 0.42, 0.62, 0, 0, 0, 0.004);
    box(g, 1.22, 0.035, 0.04, trim, -0.1, 0.98, 0.0, 0, 0, 0);
    box(g, 0.9, 0.04, 0.04, trim, -0.1, 0.1, 0.58);
    // campfire
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      sphere(g, 0.12, rockM, 0.85 + Math.cos(a) * 0.18, 0.14, 0.36 + Math.sin(a) * 0.16, 1, 0.7, 1);
    }
    cyl(g, 0.1, 0.08, 0.38, mat(0x7a5334), 0.85, 0.18, 0.36, 0, 0, 0.9, 12);
    cone(g, 0.13, 0.36, mat(accent, { roughness: 0.5 }), 0.85, 0.34, 0.36, 0, 0, 0, 16);
    // driftwood + mat
    cyl(g, 0.07, 0.09, 0.95, wood, -0.55, 0.16, 0.82, 0, 0.4, Math.PI / 2, 12);
    box(g, 0.55, 0.08, 0.38, trim, 0.15, 0.14, 1.08, 0, 0.2, 0);
    g.rotation.y = 0.2; g.rotation.x = 0.2;
  } else if (v === 3) {
    // sea stacks & cliffs
    waterDisc(g, water, 1.65, 0.12);
    for (const [sx, sz, h, sw] of [[-0.65, -0.25, 1.5, 0.38], [0.05, -0.5, 1.95, 0.46], [0.72, -0.05, 1.15, 0.32], [-0.3, 0.55, 0.72, 0.28]]) {
      cyl(g, sw * 0.7, sw, h * 0.76, rockM, sx, 0.12 + h * 0.38, sz, 0, 0, 0, 7);
      cone(g, sw * 0.72, h * 0.3, mat(0x6c7573, { roughness: 0.95 }), sx, 0.12 + h * 0.86, sz, 0, 0.3, 0, 7);
    }
    // arch fragment via torus half
    torus(g, 0.55, 0.17, mat(0x848b88, { roughness: 0.92 }), 0.55, 0.72, 0.48, 0, 0.2, 0, Math.PI);
    box(g, 0.4, 0.95, 0.36, mat(0x848b88, { roughness: 0.92 }), 1.05, 0.58, 0.48);
    // tiny kayak
    box(g, 0.62, 0.07, 0.14, trim, -0.78, 0.19, 0.55, 0, 0.5, 0);
    g.rotation.y = 0.15; g.rotation.x = 0.16;
  } else if (v === 4) {
    // tide table & brass compass board
    box(g, 1.8, 0.09, 1.3, mat(0xe9e2d0, { roughness: 0.85 }), 0, 0.16, 0, 0.16, 0.1, 0);
    box(g, 1.6, 0.04, 1.1, mat(0xf8f4e7, { roughness: 0.9 }), 0, 0.22, 0, 0.16, 0.1, 0);
    for (let i = 0; i < 6; i++) box(g, 1.35, 0.02, 0.022, mat(0x9a9e9a), 0, 0.255 + i * 0.005, -0.4 + i * 0.16, 0, 0.1, 0);
    // tide curve
    tube(g, [[-0.68, 0.34, -0.28], [-0.42, 0.28, -0.14], [-0.12, 0.33, -0.02], [0.16, 0.44, 0.12], [0.42, 0.35, 0.24], [0.68, 0.26, 0.36]], 0.035, trim);
    // compass
    cyl(g, 0.34, 0.34, 0.12, mat(0xc9a154, { metalness: 0.7, roughness: 0.3 }), 0.6, 0.32, 0.58, 0, 0, 0, 32);
    cyl(g, 0.27, 0.27, 0.03, mat(0xf4efdf), 0.6, 0.4, 0.58, 0, 0, 0, 28);
    box(g, 0.04, 0.03, 0.38, mat(accent), 0.6, 0.425, 0.58, 0, 0.6, 0);
    box(g, 0.5, 0.34, 0.1, mat(color), -0.66, 0.28, 0.5, 0, 0.2, -0.04);
    g.rotation.y = -0.18; g.rotation.x = 0.12;
  } else {
    // crossed paddles, buoy & rope
    cyl(g, 1.55, 1.55, 0.08, mat(0xe2d1ad, { roughness: 0.95 }), 0, 0.04, 0, 0, 0, 0, 48);
    for (const [ang, x] of [[-0.45, -0.12], [0.45, 0.12]]) {
      const pad = new THREE.Group(); g.add(pad);
      cyl(pad, 0.04, 0.04, 2.15, wood, 0, 1.1, 0, 0, 0, 0, 16);
      const b1 = sphere(pad, 0.17, trim, 0, 2.18, 0, 0.85, 1.5, 0.22);
      const b2 = sphere(pad, 0.17, trim, 0, 0.08, 0, 0.85, 1.45, 0.22);
      pad.position.x = x; pad.rotation.z = ang;
    }
    // buoy
    const buoy = new THREE.Group(); g.add(buoy);
    sphere(buoy, 0.34, mat(accent, { roughness: 0.45 }), 0, 0.35, 0, 1, 1.05, 1);
    torus(buoy, 0.35, 0.04, mat(0xf6f1e4), 0, 0.35, 0, Math.PI / 2, 0, 0);
    cyl(buoy, 0.11, 0.13, 0.2, dark, 0, 0.76, 0, 0, 0, 0, 18);
    torus(buoy, 0.12, 0.03, mat(0xc9a154, { metalness: 0.6 }), 0, 0.92, 0, 0, 0, 0);
    buoy.position.set(0.72, 0.08, 0.32);
    // coiled rope
    for (let i = 0; i < 4; i++) torus(g, 0.32 + i * 0.06, 0.025, mat(0xe4d5ae, { roughness: 0.9 }), -0.62, 0.18 + i * 0.035, 0.42, Math.PI / 2 + (i % 2) * 0.04, 0, 0);
    g.rotation.y = -0.2; g.rotation.x = 0.18;
  }
}

/* 2. Branding agency artifacts */
function buildStudio(g, v, color, accent) {
  const paper = mat(0xf5f0e4, { roughness: 0.88 });
  const ink = mat(0x151412, { roughness: 0.55 });
  const accentM = mat(accent, { roughness: 0.5 });
  const colorM = mat(color, { roughness: 0.5 });
  if (v === 0) {
    // poster stack with geometric composition
    const sub = new THREE.Group(); g.add(sub);
    for (let i = 0; i < 4; i++) {
      const ang = (i - 1.5) * 0.12;
      box(sub, 1.35, 0.06, 1.75, i % 2 ? paper : mat(i === 2 ? accent : color), (i - 1.5) * 0.08, 0.12 + i * 0.075, (i % 2) * 0.05, 0, ang, 0);
    }
    box(sub, 1.12, 0.04, 1.52, colorM, 0.02, 0.45, 0.02, 0, 0.1, 0);
    cyl(sub, 0.25, 0.25, 0.05, accentM, -0.24, 0.49, -0.2, 0, 0, 0, 28);
    box(sub, 0.62, 0.045, 0.18, ink, 0.18, 0.5, 0.28, 0, 0.45, 0);
    torus(sub, 0.24, 0.05, paper, 0.22, 0.53, -0.33, 0, 0, 0, Math.PI * 1.4);
    for (let i = 0; i < 5; i++) box(sub, 0.1, 0.042, 0.1, paper, -0.36 + i * 0.18, 0.5, 0.56, 0, 0.1, 0);
    // curled poster roll
    cyl(sub, 0.15, 0.15, 1.45, paper, 0.92, 0.18, 0.56, 0, 0.3, Math.PI / 2, 24);
    g.rotation.y = -0.25; g.rotation.x = 0.18;
  } else if (v === 1) {
    // bold brand sculpture blocks on plinth
    cyl(g, 0.88, 0.96, 0.2, mat(0x171614), 0, 0.1, 0, 0, 0, 0, 40);
    const sub = new THREE.Group(); g.add(sub);
    box(sub, 0.62, 1.05, 0.62, colorM, -0.3, 0.78, 0, 0, 0.1, 0);
    sphere(sub, 0.44, accentM, 0.34, 0.66, 0.1, 1, 1, 1);
    torus(sub, 0.42, 0.14, paper, -0.04, 1.42, 0.02, 0, 0, 0.3, Math.PI * 1.65);
    box(sub, 0.9, 0.16, 0.5, ink, 0.12, 1.25, -0.36, 0, 0.2, 0);
    cyl(sub, 0.18, 0.18, 0.46, accentM, 0.55, 0.46, -0.35, Math.PI / 2, 0, 0, 24);
    sub.position.y = 0.18;
    g.rotation.y = -0.2; g.rotation.x = 0.14;
  } else if (v === 2) {
    // packaging system: carton, tube, tag
    box(g, 1.05, 0.9, 0.85, colorM, -0.22, 0.48, 0.05, 0, -0.22, 0);
    box(g, 1.075, 0.28, 0.875, paper, -0.22, 0.68, 0.05, 0, -0.22, 0);
    cyl(g, 0.05, 0.05, 0.2, accentM, -0.22, 0.97, 0.05, 0, 0, 0.4, 12);
    box(g, 0.62, 0.04, 0.5, accentM, -0.22, 0.94, 0.05, 0, -0.22, 0);
    cyl(g, 0.26, 0.29, 1.15, ink, 0.66, 0.64, 0.06, 0, 0, 0, 32);
    cyl(g, 0.28, 0.28, 0.12, paper, 0.66, 1.25, 0.06, 0, 0, 0, 32);
    cyl(g, 0.23, 0.25, 0.36, accentM, 0.66, 0.72, 0.06, 0, 0, 0, 32);
    torus(g, 0.06, 0.02, paper, 0.54, 1.16, 0.22, 0, 0, 0);
    box(g, 0.34, 0.22, 0.03, paper, 0.42, 1.02, 0.24, 0, 0.3, -0.12);
    box(g, 0.78, 0.04, 0.62, mat(0x151412), -0.02, 0.03, 0.05);
    g.rotation.y = -0.2;
  } else if (v === 3) {
    // freestanding poster kiosk
    box(g, 1.5, 0.14, 0.8, ink, 0, 0.08, 0);
    box(g, 0.22, 0.32, 0.3, ink, -0.52, 0.26, 0);
    box(g, 0.22, 0.32, 0.3, ink, 0.52, 0.26, 0);
    box(g, 1.14, 1.5, 0.12, ink, 0, 1.08, 0);
    box(g, 0.96, 1.32, 0.04, colorM, 0, 1.08, 0.08);
    cyl(g, 0.25, 0.25, 0.04, accentM, -0.18, 1.42, 0.11, Math.PI / 2, 0, 0, 28);
    box(g, 0.32, 0.66, 0.045, paper, 0.22, 1.15, 0.11, 0, 0, 0.2);
    box(g, 0.56, 0.12, 0.045, ink, -0.06, 0.64, 0.11, 0, 0, 0.2);
    for (let i = 0; i < 3; i++) box(g, 0.56, 0.045, 0.04, paper, -0.12, 0.92 - i * 0.12, 0.11);
    g.rotation.y = -0.22; g.rotation.x = 0.05;
  } else if (v === 4) {
    // stationery set on tray
    box(g, 1.72, 0.09, 1.2, mat(0xe4d8c4), 0, 0.06, 0);
    box(g, 1.25, 0.05, 0.82, paper, -0.16, 0.14, -0.12, 0, 0.14, 0);
    box(g, 0.56, 0.1, 0.82, colorM, 0.36, 0.16, -0.08, 0, 0.14, 0);
    for (let i = 0; i < 3; i++) box(g, 0.68, 0.035, 0.42, i === 1 ? accentM : paper, -0.46 + i * 0.06, 0.2 + i * 0.04, 0.26, 0, -0.14 + i * 0.08, 0);
    cyl(g, 0.15, 0.15, 0.045, accentM, -0.5, 0.34, 0.3, 0, 0, 0, 28);
    cyl(g, 0.045, 0.045, 0.76, ink, 0.42, 0.29, 0.34, 0, 0.35, Math.PI / 2, 16);
    box(g, 0.28, 0.04, 0.62, ink, 0.64, 0.16, -0.4, 0, 0.25, 0);
    g.rotation.y = -0.18; g.rotation.x = 0.2;
  } else {
    // colour swatch fan with paint chips
    const fan = new THREE.Group(); g.add(fan);
    const cols = [colorM, accentM, paper, ink, mat(light(color, 0.35)), mat(light(accent, 0.3))];
    for (let i = 0; i < 6; i++) {
      const arm = new THREE.Group(); fan.add(arm);
      box(arm, 1.35, 0.045, 0.42, cols[i], 0.58, 0.06 + i * 0.025, 0, 0, 0, 0);
      box(arm, 0.42, 0.055, 0.24, i === 2 || i === 3 ? ink : paper, 0.86, 0.06 + i * 0.025, 0);
      arm.rotation.y = -0.1 + i * 0.22;
      arm.rotation.x = 0.04;
    }
    cyl(g, 0.14, 0.14, 0.12, mat(0xc9a154, { metalness: 0.7, roughness: 0.3 }), -0.02, 0.16, 0, 0, 0, 0, 24);
    cyl(g, 0.35, 0.42, 0.14, mat(0x181715), -0.02, 0.08, 0, 0, 0, 0, 32);
    fan.rotation.x = -0.28;
    g.rotation.y = 0.2;
  }
}

/* 3. Strength gym gear */
function buildForge(g, v, color, accent) {
  const iron = mat(0x24262a, { roughness: 0.42, metalness: 0.55 });
  const steel = mat(0x9ba1a6, { roughness: 0.3, metalness: 0.75 });
  const red = mat(accent, { roughness: 0.45 });
  const cream = mat(0xf1ebdf, { roughness: 0.62 });
  const slab = mat(0x777874, { roughness: 0.92 });
  if (v === 0) {
    // kettlebell
    box(g, 1.7, 0.12, 1.3, slab, 0, 0.06, 0);
    const kb = new THREE.Group(); g.add(kb);
    sphere(kb, 0.7, iron, 0, 0.68, 0, 1, 0.95, 1);
    cyl(kb, 0.46, 0.5, 0.14, iron, 0, 0.14, 0, 0, 0, 0, 32);
    torus(kb, 0.36, 0.115, iron, 0, 1.34, 0, 0, 0, 0, Math.PI);
    torus(kb, 0.36, 0.045, red, 0, 1.34, 0.02, 0, 0, 0, Math.PI);
    cyl(kb, 0.2, 0.2, 0.04, red, 0, 0.62, 0.655, Math.PI / 2, 0, 0, 24);
    box(kb, 0.28, 0.05, 0.04, cream, 0, 0.62, 0.67);
    kb.rotation.y = -0.25;
  } else if (v === 1) {
    // dumbbell pair
    box(g, 1.9, 0.12, 1.2, slab, 0, 0.06, 0);
    for (let i = 0; i < 2; i++) {
      const sub = new THREE.Group(); g.add(sub);
      for (const x of [-0.72, 0.72]) {
        cyl(sub, 0.36, 0.36, 0.28, iron, x, 0, 0, 0, 0, Math.PI / 2, 24);
        cyl(sub, 0.3, 0.3, 0.08, red, x + Math.sign(x) * 0.18, 0, 0, 0, 0, Math.PI / 2, 24);
      }
      cyl(sub, 0.09, 0.09, 1.1, steel, 0, 0, 0, 0, 0, Math.PI / 2, 16);
      for (let k = 0; k < 7; k++) torus(sub, 0.095, 0.015, cream, -0.3 + k * 0.1, 0, 0, 0, Math.PI / 2, 0);
      sub.position.set(-0.3 + i * 0.42, 0.46 + i * 0.1, -0.18 + i * 0.36);
      sub.rotation.y = 0.55 - i * 0.25;
    }
    g.rotation.y = 0.14; g.rotation.x = 0.2;
  } else if (v === 2) {
    // boxing glove on plinth
    box(g, 1.55, 0.18, 1.15, mat(0x18191b), 0, 0.09, 0);
    const glove = new THREE.Group(); g.add(glove);
    sphere(glove, 0.65, red, 0.05, 0.92, 0, 1.15, 0.95, 0.9);
    sphere(glove, 0.34, red, -0.52, 0.78, 0.2, 0.9, 1.1, 0.85);
    cyl(glove, 0.33, 0.35, 0.55, red, -0.62, 0.54, 0, 0, 408, Math.PI / 2, 24);
    cyl(glove, 0.27, 0.31, 0.5, cream, -0.98, 0.5, 0, 0, 0, Math.PI / 2, 28);
    for (let i = 0; i < 4; i++) box(glove, 0.06, 0.025, 0.32, cream, -0.86, 0.53 + i * 0.06, -0.02, 0, 0, 0);
    torus(glove, 0.2, 0.04, cream, -0.74, 0.52, 0, 0, 0, 0, Math.PI);
    box(glove, 0.52, 0.12, 0.06, cream, 0.16, 1.02, 0.52, 0, 0, 0.1);
    glove.rotation.y = -0.35; glove.rotation.z = -0.16;
  } else if (v === 3) {
    // heavy punching bag on steel rack
    box(g, 1.85, 0.14, 0.95, iron, 0, 0.07, 0);
    box(g, 0.16, 2.35, 0.16, steel, -0.74, 1.22, 0);
    box(g, 1.26, 0.14, 0.16, steel, -0.18, 2.36, 0);
    for (let i = 0; i < 3; i++) torus(g, 0.06, 0.018, steel, 0.1, 2.13 - i * 0.1, 0, 0, 0, 0);
    const bag = new THREE.Group(); g.add(bag);
    cyl(bag, 0.34, 0.34, 1.5, mat(0x1a1b1e, { roughness: 0.75 }), 0, 0, 0, 0, 0, 0, 32);
    for (const y of [-0.45, 0.45]) cyl(bag, 0.355, 0.355, 0.14, red, 0, y, 0, 0, 0, 0, 32);
    cyl(bag, 0.36, 0.36, 0.07, cream, 0, 0, 0, 0, 0, 0, 32);
    torus(bag, 0.34, 0.04, steel, 0, 0.78, 0, Math.PI / 2, 0, 0);
    bag.position.set(0.1, 1.28, 0);
    g.rotation.y = 0.15;
  } else if (v === 4) {
    // plate stack & barbell sleeve
    box(g, 1.85, 0.14, 1.25, mat(0x18191b), 0, 0.07, 0);
    const stack = new THREE.Group(); g.add(stack);
    const sizes = [[0.68, 0.16, iron], [0.58, 0.14, red], [0.5, 0.13, iron], [0.42, 0.12, cream]];
    let y = 0.16;
    for (const [r, h, m] of sizes) {
      cyl(stack, r, r, h, m, 0, y + h / 2, 0, 0, 0, 0, 36);
      torus(stack, r * 0.42, 0.045, m === iron ? steel : iron, 0, y + h + 0.005, 0, Math.PI / 2, 0, 0);
      y += h;
    }
    cyl(stack, 0.14, 0.14, 0.42, steel, 0, y + 0.2, 0, 0, 0, 0, 20);
    box(stack, 0.42, 0.1, 0.16, steel, 0, y + 0.32, 0, 0, 0, 0.1);
    stack.position.set(-0.25, 0, 0.05);
    // leaning small plate
    cyl(g, 0.4, 0.4, 0.12, red, 0.72, 0.46, 0.14, 0, 0.4, 0.32, 32);
    torus(g, 0.18, 0.05, iron, 0.72, 0.46, 0.14, 0, 0.4, 0.32);
    g.rotation.y = -0.22; g.rotation.x = 0.16;
  } else {
    // medicine ball & battle rope
    box(g, 1.9, 0.12, 1.25, slab, 0, 0.06, 0);
    sphere(g, 0.62, mat(0x1b1c1f, { roughness: 0.7 }), -0.35, 0.7, 0.05, 1, 1, 1);
    for (let i = 0; i < 3; i++) torus(g, 0.62 - i * 0.005, 0.035, red, -0.35, 0.7, 0.05, Math.PI / 2, i * 0.8, 0);
    tube(g, [[0.25, 0.15, -0.42], [0.55, 0.24, -0.12], [0.82, 0.16, 0.2], [1.05, 0.28, 0.42]], 0.055, mat(accent, { roughness: 0.7 }));
    tube(g, [[0.25, 0.12, -0.3], [0.58, 0.2, 0.02], [0.86, 0.13, 0.34], [1.02, 0.24, 0.55]], 0.055, mat(0x222327, { roughness: 0.7 }));
    cyl(g, 0.12, 0.14, 0.35, red, -0.35, 0.23, 0.02, Math.PI / 2, 0, 0, 20).visible = false;
    g.rotation.y = -0.18; g.rotation.x = 0.16;
  }
}

/* 4. Bathhouse still lifes */
function buildStillwater(g, v, color, accent) {
  const stone = mat(0x8c918b, { roughness: 0.92 });
  const darkStone = mat(0x5a5f5b, { roughness: 0.95 });
  const wood = mat(0x9a7450, { roughness: 0.65 });
  const cream = mat(0xeee7d8, { roughness: 0.85 });
  const copper = mat(accent, { roughness: 0.38, metalness: 0.55 });
  const waterM = physical(0x8cc5c0, 0.55, { roughness: 0.1 });
  if (v === 0) {
    // stone basin on cedar slats
    for (let i = 0; i < 6; i++) box(g, 1.95, 0.06, 0.16, wood, 0, 0.05, -0.62 + i * 0.25);
    lathe(g, [[0,0.12],[0.82,0.12],[0.96,0.26],[1.02,0.72],[0.94,0.82],[0.82,0.72],[0.76,0.36],[0,0.3]], stone, 0, 0.16, 0);
    cyl(g, 0.78, 0.78, 0.06, waterM, 0, 0.66, 0, 0, 0, 0, 44);
    torus(g, 0.56, 0.022, mat(0xd7ebe4, { roughness: 0.4 }), 0, 0.7, 0, Math.PI / 2, 0, 0);
    cyl(g, 0.055, 0.065, 1.0, wood, 0.48, 0.98, -0.1, 0, 0, -0.55, 16);
    lathe(g, [[0,0],[0.16,0.01],[0.22,0.14],[0.17,0.15],[0.1,0.06],[0,0.05]], wood, 0.78, 1.24, -0.1);
    for (let i = 0; i < 3; i++) sphere(g, 0.13, darkStone, -0.76, 0.2, -0.46 + i * 0.25, 1, 0.6, 0.9);
    g.rotation.y = -0.2; g.rotation.x = 0.16;
  } else if (v === 1) {
    // sauna bucket, ladle, rocks
    box(g, 1.8, 0.08, 1.2, mat(0x6f5239, { roughness: 0.7 }), 0, 0.05, 0);
    const bucket = new THREE.Group(); g.add(bucket);
    lathe(bucket, [[0,0.08],[0.46,0.08],[0.52,0.2],[0.56,0.92],[0.5,0.98],[0.46,0.88],[0,0.82]], wood);
    for (const yy of [0.24, 0.8]) torus(bucket, 0.535 - (yy > 0.5 ? 0 : 0.02), 0.04, copper, 0, yy, 0, Math.PI / 2, 0, 0);
    torus(bucket, 0.25, 0.04, wood, 0, 1.16, 0, 0, 0, 0, Math.PI);
    bucket.position.set(-0.35, 0.1, 0);
    // ladle
    cyl(g, 0.045, 0.05, 1.3, wood, 0.48, 0.8, 0.2, 0, 0, 0.65, 16);
    lathe(g, [[0,0],[0.17,0.01],[0.22,0.14],[0.16,0.15],[0.09,0.06],[0,0.05]], wood, 0.86, 0.48, 0.2);
    // sauna rocks in tray
    box(g, 0.72, 0.1, 0.48, darkStone, 0.42, 0.12, -0.42, 0, 0.2, 0);
    for (let i = 0; i < 5; i++) sphere(g, 0.14 + (i % 2) * 0.02, stone, 0.24 + (i % 3) * 0.18, 0.26 + Math.floor(i / 3) * 0.1, -0.48 + (i % 2) * 0.12, 1, 0.75, 0.9);
    g.rotation.y = -0.2; g.rotation.x = 0.18;
  } else if (v === 2) {
    // folded towels & candle on tray
    box(g, 1.85, 0.09, 1.2, wood, 0, 0.06, 0);
    box(g, 1.66, 0.04, 1.04, mat(0x4e3f32), 0, 0.125, 0);
    for (let i = 0; i < 3; i++) {
      box(g, 1.02 - i * 0.06, 0.19, 0.68 - i * 0.03, i === 1 ? mat(color) : cream, -0.18 + i * 0.02, 0.24 + i * 0.2, -0.05, 0, (i - 1) * 0.06, 0);
    }
    torus(g, 0.16, 0.035, mat(accent), -0.18, 0.78, -0.05, 0, 0, 0);
    // candle on stone holder
    cyl(g, 0.3, 0.34, 0.16, darkStone, 0.62, 0.22, 0.25, 0, 0, 0, 28);
    cyl(g, 0.16, 0.18, 0.52, mat(0xf3e7cf, { roughness: 0.7 }), 0.62, 0.56, 0.25, 0, 0, 0, 24);
    cone(g, 0.07, 0.2, mat(0xf2b14b, { roughness: 0.4 }), 0.62, 0.96, 0.25, 0, 0, 0, 16);
    // eucalyptus sprig
    tube(g, [[-0.62, 0.3, 0.42], [-0.4, 0.52, 0.46], [-0.12, 0.58, 0.36]], 0.018, mat(0x5c755c));
    for (let i = 0; i < 5; i++) sphere(g, 0.09, mat(0x799274), -0.6 + i * 0.11, 0.38 + i * 0.045, 0.42 - i * 0.015, 1, 0.32, 0.75).rotation.y = i;
    g.rotation.y = -0.2; g.rotation.x = 0.2;
  } else if (v === 3) {
    // ceramic tea service on lacquer tray
    box(g, 1.85, 0.1, 1.15, darkStone, 0, 0.06, 0);
    box(g, 1.68, 0.04, 1.0, mat(color, { roughness: 0.5 }), 0, 0.125, 0);
    const pot = new THREE.Group(); g.add(pot);
    sphere(pot, 0.5, cream, 0, 0.5, 0, 1.08, 0.86, 1.08);
    lathe(pot, [[0,0.08],[0.34,0.08],[0.42,0.2],[0,0.22]], cream, 0, 0, 0);
    cyl(pot, 0.2, 0.25, 0.1, cream, 0, 0.93, 0, 0, 0, 0, 24);
    sphere(pot, 0.09, darkStone, 0, 1.04, 0, 1, 0.8, 1);
    tube(pot, [[0.45, 0.5, 0], [0.68, 0.62, 0], [0.8, 0.78, 0]], 0.075, cream);
    torus(pot, 0.28, 0.055, cream, -0.5, 0.5, 0, Math.PI / 2, 0, 0, Math.PI);
    pot.position.set(-0.32, 0.14, 0.02);
    for (const [cx, cz] of [[0.46, 0.26], [0.66, -0.18]]) {
      lathe(g, [[0,0.02],[0.18,0.02],[0.23,0.1],[0.25,0.32],[0.21,0.34],[0.17,0.12],[0,0.1]], cream, cx, 0.15, cz);
      cyl(g, 0.17, 0.17, 0.03, mat(0x8a6a42, { roughness: 0.5 }), cx, 0.26, cz, 0, 0, 0, 24);
    }
    g.rotation.y = -0.22; g.rotation.x = 0.18;
  } else if (v === 4) {
    // stone cairn beside water bowl
    box(g, 1.8, 0.08, 1.2, mat(0xd9d4c4, { roughness: 0.9 }), 0, 0.05, 0);
    const stack = [[0.56, 0.2], [0.43, 0.17], [0.32, 0.15], [0.22, 0.12]];
    let y = 0.14;
    for (const [r, h] of stack) {
      sphere(g, r, y > 0.5 ? darkStone : stone, -0.3, y + h * 0.5, 0, 1, 0.52, 0.86);
      y += h;
    }
    lathe(g, [[0,0.08],[0.46,0.08],[0.6,0.18],[0.68,0.38],[0.6,0.42],[0.5,0.24],[0,0.2]], stone, 0.46, 0.12, 0.06);
    cyl(g, 0.5, 0.5, 0.04, waterM, 0.46, 0.28, 0.06, 0, 0, 0, 36);
    torus(g, 0.33, 0.02, mat(0xd7ebe4), 0.46, 0.31, 0.06, Math.PI / 2, 0, 0);
    // bamboo sprig
    tube(g, [[0.46, 0.3, 0.06], [0.62, 0.8, 0.1], [0.56, 1.2, 0.06]], 0.022, mat(0x6f8662));
    for (let i = 0; i < 3; i++) leafShape(g, 0.6 - i * 0.08, 0.68 + i * 0.16, 0.08, 0.22, 0.05, 0.7, 0x708a65, 0.4 + i * 0.5, 0.5);
    for (let i = 0; i < 3; i++) sphere(g, 0.11, stone, 0.72 + i * 0.16, 0.17, -0.34 + (i % 2) * 0.18, 1, 0.65, 0.9);
    g.rotation.y = -0.2; g.rotation.x = 0.18;
  } else {
    // oil bottle, brush & rolled towel
    box(g, 1.85, 0.09, 1.15, wood, 0, 0.06, 0);
    box(g, 1.68, 0.04, 0.98, mat(0x4a4036), 0, 0.125, 0);
    const bottle = new THREE.Group(); g.add(bottle);
    lathe(bottle, [[0,0.06],[0.28,0.06],[0.34,0.2],[0.34,0.72],[0.16,0.96],[0.18,1.14],[0,1.14]], physical(accent, 0.66, { roughness: 0.12 }));
    cyl(bottle, 0.15, 0.18, 0.18, wood, 0, 1.22, 0, 0, 0, 0, 24);
    box(bottle, 0.34, 0.36, 0.03, cream, 0, 0.58, 0.345);
    bottle.position.set(-0.42, 0.16, 0.06);
    // rolled towel
    cyl(g, 0.22, 0.22, 1.02, cream, 0.28, 0.34, -0.28, 0, 0, Math.PI / 2, 28);
    cyl(g, 0.145, 0.145, 1.06, mat(0xe3d9c5), 0.28, 0.34, -0.28, 0, 0, Math.PI / 2, 20);
    torus(g, 0.23, 0.035, mat(color), 0.42, 0.34, -0.28, 0, Math.PI / 2, 0);
    // brush
    box(g, 0.62, 0.14, 0.26, wood, 0.28, 0.28, 0.24, 0, 0.25, 0);
    for (let i = 0; i < 5; i++) cyl(g, 0.035, 0.035, 0.14, mat(0xd9c9a8), -0.02 + i * 0.1, 0.16, 0.24, 0, 0.25, 0, 10);
    g.rotation.y = -0.2; g.rotation.x = 0.18;
  }
}

/* 5. Seaside kitchen still lifes */
function buildOnda(g, v, color, accent) {
  const plate = mat(0xf7f2e7, { roughness: 0.45 });
  const blueRim = mat(color, { roughness: 0.35 });
  const tomato = mat(accent, { roughness: 0.55 });
  const leafM = mat(0x4f7a4a, { roughness: 0.75 });
  const lemon = mat(0xf2cf4a, { roughness: 0.55 });
  const bread = mat(0xd9974a, { roughness: 0.8 });
  const wood = mat(0xb78652, { roughness: 0.65 });
  if (v === 0) {
    // pasta bowl
    cyl(g, 1.28, 1.28, 0.07, wood, 0, 0.035, 0, 0, 0, 0, 44);
    lathe(g, [[0,0.08],[0.45,0.08],[0.78,0.2],[1.02,0.44],[0.96,0.5],[0.72,0.3],[0.36,0.18],[0,0.18]], plate, 0, 0.08, 0.02);
    torus(g, 0.98, 0.035, blueRim, 0, 0.57, 0.02, Math.PI / 2, 0, 0);
    // pasta nest
    for (let i = 0; i < 16; i++) {
      const a = i * 1.9, r = 0.16 + (i % 4) * 0.12;
      const curve = [[Math.cos(a) * r * 0.5, 0.46 + (i % 3) * 0.025, Math.sin(a) * r * 0.5], [Math.cos(a + 1) * r, 0.53 + (i % 2) * 0.03, Math.sin(a + 1) * r], [Math.cos(a + 2.2) * r * 0.8, 0.47, Math.sin(a + 2.2) * r * 0.8]];
      tube(g, curve, 0.035, mat(i % 3 ? 0xf0cc78 : 0xe8bd60, { roughness: 0.6 }), 12);
    }
    for (let i = 0; i < 5; i++) sphere(g, 0.13, tomato, -0.2 + Math.cos(i * 1.6) * 0.34, 0.56, -0.08 + Math.sin(i * 1.6) * 0.28, 1, 0.55, 1);
    for (let i = 0; i < 4; i++) leafShape(g, -0.06 + i * 0.15, 0.63, 0.1 - (i % 2) * 0.2, 0.26, 0.08, 0.42, 0x4f7a4a, i * 0.8, 0.2);
    sphere(g, 0.16, mat(0xf5f0e4), 0.34, 0.6, -0.2, 0.8, 0.6, 0.8);
    g.rotation.y = -0.2; g.rotation.x = 0.24;
  } else if (v === 1) {
    // oyster platter with crushed ice
    box(g, 1.9, 0.08, 1.25, wood, 0, 0.05, 0);
    lathe(g, [[0,0.1],[0.55,0.1],[0.86,0.2],[1.02,0.32],[0.98,0.38],[0.75,0.26],[0,0.18]], plate, 0, 0.1, 0);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.3, r = 0.15 + (i % 6) * 0.11;
      sphere(g, 0.11 + (i % 3) * 0.02, mat(i % 3 ? 0xdfeef0 : 0xf6fbfa, { roughness: 0.4 }), Math.cos(a) * r, 0.42 + (i % 2) * 0.03, Math.sin(a) * r * 0.75, 1, 0.72, 1).rotation.y = a;
    }
    for (let i = 0; i < 3; i++) {
      const a = i * 2.2 + 0.4, ox = Math.cos(a) * 0.38, oz = Math.sin(a) * 0.32;
      sphere(g, 0.26, mat(0x777d78, { roughness: 0.8 }), ox, 0.55, oz, 1.15, 0.42, 0.8).rotation.y = a;
      sphere(g, 0.18, mat(0xe9dfc9, { roughness: 0.55 }), ox, 0.65, oz, 0.9, 0.2, 0.65).rotation.y = a;
      sphere(g, 0.05, mat(0xfaf4e4, { roughness: 0.4 }), ox, 0.68, oz, 1, 0.6, 1);
    }
    // lemon wedge
    cyl(g, 0.25, 0.25, 0.07, lemon, -0.56, 0.49, 0.36, 0.2, 0, 0.4, 20);
    // seaweed
    for (let i = 0; i < 4; i++) leafShape(g, 0.42 + i * 0.08, 0.53, -0.36 + i * 0.05, 0.16, 0.04, 0.5, 0x3f6a4a, i * 0.8, 0.4);
    g.rotation.y = -0.18; g.rotation.x = 0.22;
  } else if (v === 2) {
    // carafe & glasses
    box(g, 1.85, 0.07, 1.2, wood, 0, 0.04, 0);
    const carafe = new THREE.Group(); g.add(carafe);
    lathe(carafe, [[0,0.06],[0.42,0.06],[0.58,0.22],[0.62,0.62],[0.46,0.94],[0.25,1.1],[0.27,1.28],[0,1.28]], physical(color, 0.48, { roughness: 0.06 }));
    lathe(carafe, [[0,0.12],[0.36,0.12],[0.5,0.26],[0.54,0.58],[0.3,0.68],[0,0.68]], physical(light(color, 0.45), 0.45));
    carafe.position.set(-0.42, 0.09, 0);
    for (const [cx, cz] of [[0.32, 0.28], [0.64, -0.16]]) {
      lathe(g, [[0,0.03],[0.22,0.03],[0.28,0.08],[0.32,0.64],[0.28,0.66],[0.24,0.18],[0,0.12]], physical(0xd9ecf0, 0.32, { roughness: 0.05 }), cx, 0.11, cz);
      torus(g, 0.3, 0.025, physical(0xe8f4f6, 0.55), cx, 0.74, cz, Math.PI / 2, 0, 0);
    }
    cyl(g, 0.22, 0.22, 0.06, lemon, 0.62, 0.4, 0.28, 0.5, 0.2, 0.3, 20);
    for (let i = 0; i < 3; i++) leafShape(g, 0.28 + i * 0.1, 0.26, 0.34, 0.2, 0.05, 0.36, 0x5d8458, i, 0.4);
    g.rotation.y = -0.2; g.rotation.x = 0.22;
  } else if (v === 3) {
    // bread, olive oil bowl, olives
    cyl(g, 1.2, 1.24, 0.09, mat(0xe2d3b8, { roughness: 0.8 }), 0, 0.05, 0, 0, 0, 0, 44);
    sphere(g, 0.66, bread, -0.25, 0.48, -0.12, 1.15, 0.78, 0.95);
    for (let i = 0; i < 3; i++) box(g, 0.52, 0.035, 0.075, mat(0xf2e5ca, { roughness: 0.9 }), -0.25 + (i - 1) * 0.16, 0.99 - (i % 2) * 0.03, -0.12 + (i % 2) * 0.12, 0, 0.6, 0.12);
    lathe(g, [[0,0.06],[0.32,0.06],[0.44,0.16],[0.48,0.34],[0.42,0.38],[0.32,0.22],[0,0.18]], plate, 0.58, 0.11, 0.28);
    cyl(g, 0.35, 0.35, 0.04, mat(0x8f9b3f, { roughness: 0.28 }), 0.58, 0.36, 0.28, 0, 0, 0, 32);
    tube(g, [[0.42, 0.39, 0.28], [0.58, 0.4, 0.34], [0.72, 0.38, 0.22]], 0.02, mat(0xd9c35a));
    tube(g, [[0.12, 0.32, 0.4], [0.26, 0.46, 0.46], [0.38, 0.48, 0.38]], 0.018, mat(0x6f8a5a));
    for (let i = 0; i < 5; i++) sphere(g, 0.07, i % 2 ? mat(0x3c3a2e) : mat(0x6a7a3a), 0.14 + i * 0.1, 0.36 + (i % 2) * 0.04, 0.42 + (i % 3) * 0.06, 1, 0.85, 0.85);
    for (let i = 0; i < 3; i++) leafShape(g, 0.22 + i * 0.08, 0.4, 0.42, 0.16, 0.04, 0.36, 0x6c8a5a, i * 0.8, 0.4);
    g.rotation.y = -0.18; g.rotation.x = 0.24;
  } else if (v === 4) {
    // whole grilled fish on platter
    box(g, 1.95, 0.08, 1.2, wood, 0, 0.05, 0);
    lathe(g, [[0,0.1],[0.5,0.1],[0.74,0.2],[0.86,0.28],[0.82,0.34],[0.64,0.24],[0,0.18]], plate, 0, 0.12, 0);
    torus(g, 0.84, 0.035, blueRim, 0, 0.44, 0, Math.PI / 2, 0, 0);
    const fish = new THREE.Group(); g.add(fish);
    sphere(fish, 0.55, mat(0xa9b6b8, { roughness: 0.35, metalness: 0.25 }), 0, 0.55, 0, 1.55, 0.54, 0.64);
    shapeMesh(fish, (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.42, 0.3); s.lineTo(0.34, 0); s.lineTo(0.42, -0.3); s.closePath(); return s; })(), 0.06, mat(0x8b9a9c), -0.72, 0.55, 0, 0, 0, 0, 0.01);
    cone(fish, 0.22, 0.34, mat(0x8b9a9c), 0.1, 0.82, 0, 0, 0, 0, 12);
    sphere(fish, 0.055, mat(0x141414), 0.56, 0.62, 0.24, 1, 1, 0.6);
    for (let i = 0; i < 4; i++) torus(fish, 0.28 + i * 0.08, 0.016, mat(0x6f7a78), 0, 0.55, 0, 0, Math.PI / 2, 0, Math.PI);
    for (let i = 0; i < 3; i++) cyl(fish, 0.15, 0.15, 0.04, lemon, 0.05 + i * 0.25, 0.82, -0.07, 0, 0, 0.3, 20);
    fish.rotation.y = 0.1;
    for (let i = 0; i < 4; i++) leafShape(g, -0.36 + i * 0.22, 0.42, 0.38, 0.26, 0.045, 0.28, 0x4e7a4c, i * 0.5, 0.2);
    g.rotation.y = -0.18; g.rotation.x = 0.24;
  } else {
    // lemon tart & espresso
    cyl(g, 1.25, 1.28, 0.07, mat(0xe9dcc4, { roughness: 0.8 }), 0, 0.04, 0, 0, 0, 0, 44);
    lathe(g, [[0,0.1],[0.42,0.1],[0.62,0.18],[0.7,0.36],[0.64,0.4],[0.5,0.26],[0,0.22]], bread, -0.24, 0.11, 0, 24);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      box(g, 0.12, 0.24, 0.12, bread, -0.24 + Math.cos(a) * 0.61, 0.36, Math.sin(a) * 0.61, 0, -a, 0);
    }
    cyl(g, 0.58, 0.58, 0.1, lemon, -0.24, 0.46, 0, 0, 0, 0, 36);
    for (let i = 0; i < 7; i++) {
      const a = i * 1.7, r = 0.12 + (i % 3) * 0.1;
      sphere(g, 0.16, mat(0xf7f0dc, { roughness: 0.55 }), -0.24 + Math.cos(a) * r, 0.56 + (i % 2) * 0.05, Math.sin(a) * r, 1, 0.65, 1);
    }
    sphere(g, 0.08, mat(0x6a8a4a), -0.12, 0.7, 0.1, 1, 0.5, 1);
    // espresso cup
    cyl(g, 0.34, 0.36, 0.08, plate, 0.64, 0.1, 0.24, 0, 0, 0, 28);
    lathe(g, [[0,0.06],[0.2,0.06],[0.26,0.14],[0.3,0.42],[0.25,0.44],[0.22,0.18],[0,0.12]], plate, 0.64, 0.16, 0.24);
    cyl(g, 0.235, 0.235, 0.02, mat(0x5a3a24, { roughness: 0.5 }), 0.64, 0.53, 0.24, 0, 0, 0, 28);
    torus(g, 0.13, 0.035, plate, 0.86, 0.4, 0.24, 0, 0, 0, Math.PI);
    g.rotation.y = -0.2; g.rotation.x = 0.26;
  }
}

/* 6. Relocation prep scenes */
function buildNorthbound(g, v, color, accent) {
  const paper = mat(0xf5f1e6, { roughness: 0.88 });
  const ink = mat(0x17181c, { roughness: 0.5 });
  const colorM = mat(color, { roughness: 0.55 });
  const accentM = mat(accent, { roughness: 0.5 });
  const brass = mat(0xc9a154, { metalness: 0.7, roughness: 0.3 });
  const steel = mat(0xb9c0c6, { metalness: 0.7, roughness: 0.28 });
  if (v === 0) {
    // wheeled suitcase with tags
    box(g, 1.3, 1.75, 0.74, colorM, 0, 0.96, 0, 0, 0.08, 0);
    for (let i = 0; i < 3; i++) box(g, 0.08, 1.76, 0.78, mat(0x14161b), -0.4 + i * 0.4, 0.96, 0, 0, 0.08, 0);
    torus(g, 0.28, 0.05, ink, 0, 1.98, 0, 0, 0, 0, Math.PI);
    for (const x of [-0.48, 0.48]) {
      cyl(g, 0.13, 0.13, 0.1, ink, x, 0.13, 0.25, 0, 0, Math.PI / 2, 20);
      box(g, 0.1, 0.22, 0.12, ink, x, 0.19, 0.3);
    }
    for (const [tx, ty, tc] of [[0.48, 1.45, accent], [0.58, 1.2, paper]]) {
      const tag = box(g, 0.32, 0.48, 0.035, mat(tc), tx, ty, 0.44, 0, 0.15, -0.18);
      sphere(g, 0.055, brass, tx - 0.1, ty + 0.18, 0.46, 1, 0.4, 1);
    }
    box(g, 0.42, 0.34, 0.03, paper, 0.1, 0.7, 0.44, 0, 0.15, 0.06);
    box(g, 0.3, 0.06, 0.035, accentM, 0.1, 0.74, 0.46, 0, 0.15, 0.06);
    g.rotation.y = -0.25; g.rotation.x = 0.08;
  } else if (v === 1) {
    // passport, folder, boarding pass
    box(g, 1.7, 0.1, 1.25, colorM, 0, 0.07, 0);
    box(g, 1.56, 0.05, 1.08, paper, 0, 0.15, 0, 0, 0.08, 0);
    const pass = new THREE.Group(); g.add(pass);
    box(pass, 0.72, 0.16, 0.98, mat(0x24305e), 0, 0.27, 0);
    box(pass, 0.76, 0.05, 0.12, mat(0x1a2348), 0, 0.27, -0.42, 0, 0, 0);
    cyl(pass, 0.16, 0.16, 0.02, brass, 0, 0.36, 0.02, 0, 0, 0, 28);
    torus(pass, 0.16, 0.02, brass, 0, 0.365, 0.02, 0, 0, 0);
    box(pass, 0.46, 0.05, 0.03, brass, 0, 0.36, 0.18, 0, 0, 0);
    pass.position.set(-0.28, 0.12, -0.05); pass.rotation.y = -0.22;
    // boarding pass
    box(g, 0.66, 0.05, 0.4, accentM, 0.52, 0.23, 0.22, 0, 0.24, 0);
    box(g, 0.2, 0.06, 0.4, paper, 0.82, 0.23, 0.28, 0, 0.24, 0);
    torus(g, 0.02, 0.015, ink, 0.62, 0.27, 0.18, 0, 0, 0);
    box(g, 0.5, 0.08, 0.03, ink, 0.48, 0.27, 0.2, 0, 0.24, 0);
    // stamp seal
    cyl(g, 0.16, 0.16, 0.05, mat(0xc04632, { roughness: 0.6 }), -0.55, 0.21, 0.42, 0, 0, 0, 24);
    torus(g, 0.11, 0.02, mat(0xc04632), -0.55, 0.24, 0.42, Math.PI / 2, 0, 0);
    g.rotation.y = -0.18; g.rotation.x = 0.24;
  } else if (v === 2) {
    // keys, house fob & keyring
    box(g, 1.65, 0.12, 1.15, mat(0xd9d3c4, { roughness: 0.85 }), 0, 0.07, 0);
    torus(g, 0.36, 0.05, steel, -0.1, 0.36, 0, 0, 0.2, 0.3);
    const house = new THREE.Shape();
    house.moveTo(-0.36, -0.28); house.lineTo(0.36, -0.28); house.lineTo(0.36, 0.1); house.lineTo(0, 0.44); house.lineTo(-0.36, 0.1); house.closePath();
    shapeMesh(g, house, 0.14, colorM, 0.42, 0.6, 0.16, 0, -0.12, 0.16, 0.03);
    shapeMesh(g, (() => { const s = new THREE.Shape(); s.moveTo(0.02, 0); s.lineTo(0.22, 0); s.lineTo(0.26, 0.18); s.lineTo(0.1, 0.2); s.lineTo(0, 0.06); s.closePath(); return s; })(), 0.06, paper, 0.47, 0.6, 0.245, 0, -0.12, 0.16, 0.01);
    for (let i = 0; i < 2; i++) {
      const key = new THREE.Group(); g.add(key);
      cyl(key, 0.055, 0.055, 0.86, brass, 0.35, 0, 0, 0, 0, Math.PI / 2, 16);
      torus(key, 0.17, 0.045, brass, -0.12, 0, 0, 0, 0, 0);
      box(key, 0.1, 0.22, 0.07, brass, 0.72, -0.08, 0);
      box(key, 0.1, 0.14, 0.07, brass, 0.56, -0.07, 0);
      key.position.set(-0.42 - i * 0.12, 0.64 + i * 0.06, 0.12 + i * 0.12); key.rotation.y = -0.15 + i * 0.2; key.rotation.x = 0.1; key.rotation.z = 0.1;
    }
    g.rotation.y = -0.2; g.rotation.x = 0.24;
  } else if (v === 3) {
    // miniature city blocks on street grid
    box(g, 1.85, 0.08, 1.3, mat(0xdce6ee, { roughness: 0.85 }), 0, 0.05, 0);
    for (let i = 0; i < 3; i++) box(g, 1.75, 0.02, 0.04, paper, 0, 0.1, -0.38 + i * 0.38);
    const blocks = [[-0.58, -0.26, 0.62, 0.5, 0.45, colorM], [0.02, -0.22, 0.92, 0.46, 0.5, mat(0xf1ebdc)], [0.58, -0.28, 0.55, 0.5, 0.42, accentM], [-0.28, 0.37, 0.6, 0.42, 0.36, mat(0xf1ebdc)], [0.38, 0.35, 0.7, 0.42, 0.4, colorM]];
    for (const [bx, bz, bh, bw, bd, m] of blocks) {
      box(g, bw, bh, bd, m, bx, 0.1 + bh / 2, bz);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) box(g, 0.09, 0.11, 0.02, ink, bx - 0.1 + c * 0.2, 0.25 + r * 0.19, bz + bd / 2 + 0.012);
      box(g, bw * 0.5, 0.05, bd * 0.5, mat(0xbfc9cf), bx, 0.1 + bh + 0.02, bz);
    }
    for (const [tx, tz] of [[-0.2, 0.32], [0.7, 0.32], [-0.86, 0.3]]) {
      cyl(g, 0.03, 0.035, 0.28, mat(0x7a6a4a), tx, 0.24, tz, 0, 0, 0, 10);
      sphere(g, 0.14, mat(0x6f8f6a, { roughness: 0.85 }), tx, 0.44, tz, 1, 1.15, 1);
    }
    g.rotation.y = -0.28; g.rotation.x = 0.22;
  } else if (v === 4) {
    // folded city map & location pin
    for (let i = 0; i < 3; i++) {
      const ang = i === 1 ? 0.42 : -0.32;
      box(g, 0.72, 1.35, 0.05, i === 1 ? mat(0xeaf2f8) : paper, -0.5 + i * 0.5, 0.72, i === 1 ? 0.04 : 0, 0, 0, ang);
      box(g, 0.56, 0.88, 0.02, mat(0xcfe0ec, { roughness: 0.8 }), -0.5 + i * 0.5, 0.72, i === 1 ? 0.075 : 0.035, 0, 0, ang);
      if (i === 0) { box(g, 0.5, 0.045, 0.03, colorM, -0.52, 1.02, 0.05, 0, 0, ang); box(g, 0.42, 0.045, 0.03, accentM, -0.48, 0.6, 0.05, 0, 0, ang); }
      if (i === 1) { torus(g, 0.19, 0.025, colorM, -0.02, 0.88, 0.095, 0, 0, 0); box(g, 0.28, 0.04, 0.03, accentM, -0.02, 0.54, 0.095, 0, 0, ang); }
      if (i === 2) { box(g, 0.3, 0.3, 0.025, mat(0xf4d35e), 0.46, 0.9, 0.06, 0, 0, ang); sphere(g, 0.07, accentM, 0.4, 0.62, 0.07, 1, 0.9, 0.8); }
    }
    // location pin
    const pin = new THREE.Group(); g.add(pin);
    sphere(pin, 0.24, accentM, 0, 0.34, 0, 1, 1.25, 1);
    cone(pin, 0.23, 0.46, accentM, 0, 0.05, 0, 0, 0, 0, 24);
    cyl(pin, 0.09, 0.09, 0.05, paper, 0, 0.38, 0.21, Math.PI / 2, 0, 0, 20);
    pin.position.set(0.05, 0.55, 0.46); pin.rotation.x = 0.3;
    g.rotation.y = -0.18; g.rotation.x = 0.16;
  } else {
    // document folders, stamp & ink pad
    for (let i = 0; i < 3; i++) {
      box(g, 1.52 - i * 0.05, 0.09, 1.08 - i * 0.04, i === 0 ? colorM : i === 1 ? mat(0xefe7d4) : accentM, -0.12 + i * 0.06, 0.1 + i * 0.09, 0.02 - i * 0.04, 0, (i - 1) * 0.12, 0);
      box(g, 0.42, 0.11, 0.22, i === 1 ? colorM : mat(0xefe7d4), -0.52 + i * 0.06, 0.11 + i * 0.09, 0.36 - i * 0.04, 0, (i - 1) * 0.12, 0);
    }
    box(g, 0.44, 0.05, 0.32, paper, -0.12, 0.39, 0.1, 0, 0.18, 0);
    // stamp tool
    const stamp = new THREE.Group(); g.add(stamp);
    cyl(stamp, 0.11, 0.15, 0.42, mat(0x8a5a3a), 0, 0.34, 0, 0, 0, 0, 20);
    sphere(stamp, 0.16, mat(0x8a5a3a), 0, 0.6, 0, 1, 0.75, 1);
    cyl(stamp, 0.22, 0.22, 0.12, ink, 0, 0.1, 0, 0, 0, 0, 24);
    box(stamp, 0.36, 0.06, 0.28, mat(0xb8432e), 0, 0.045, 0);
    stamp.position.set(0.62, 0.35, 0.3); stamp.rotation.z = -0.25;
    // ink pad
    box(g, 0.5, 0.08, 0.38, ink, 0.52, 0.08, -0.38);
    box(g, 0.42, 0.03, 0.3, mat(0xb8432e), 0.52, 0.13, -0.38);
    g.rotation.y = -0.2; g.rotation.x = 0.2;
  }
}

/* 7. Learning still lifes */
function buildFieldwork(g, v, color, accent) {
  const paper = mat(0xf7f1e3, { roughness: 0.88 });
  const ink = mat(0x1e2a44, { roughness: 0.55 });
  const wood = mat(0xc1945e, { roughness: 0.65 });
  const colorM = mat(color, { roughness: 0.55 });
  const accentM = mat(accent, { roughness: 0.55 });
  const sky = mat(0x8ec5e8, { roughness: 0.5 });
  const leaf = mat(0x4c8a64, { roughness: 0.55 });
  if (v === 0) {
    // stacked books & pencil
    const cols = [colorM, accentM, sky, leaf];
    for (let i = 0; i < 4; i++) {
      const sub = new THREE.Group(); g.add(sub);
      box(sub, 1.28 - i * 0.08, 0.18, 0.92 - i * 0.05, cols[i], 0, 0, 0, 0, 0, 0);
      box(sub, 1.18 - i * 0.08, 0.13, 0.86 - i * 0.05, paper, 0.04, 0, 0);
      box(sub, 0.16, 0.19, 0.93 - i * 0.05, cols[i], -0.56 + i * 0.04, 0, 0, 0, 0, 0);
      sub.position.set((i - 1.5) * 0.05, 0.12 + i * 0.19, (i % 2) * 0.04);
      sub.rotation.y = (i - 1.5) * 0.1;
    }
    // giant pencil
    const pencil = new THREE.Group(); g.add(pencil);
    cyl(pencil, 0.13, 0.13, 1.5, mat(0xf2c14a, { roughness: 0.5 }), 0, 0, 0, 0, 0, Math.PI / 2, 6);
    cone(pencil, 0.13, 0.34, mat(0xe8cba0), 0.92, 0, 0, 0, 0, -Math.PI / 2, 16);
    cone(pencil, 0.05, 0.12, ink, 1.13, 0, 0, 0, 0, -Math.PI / 2, 12);
    cyl(pencil, 0.135, 0.135, 0.12, mat(0xe58f8f), -0.81, 0, 0, 0, 0, Math.PI / 2, 16);
    cyl(pencil, 0.14, 0.14, 0.06, mat(0xd9d9d9, { metalness: 0.6 }), -0.72, 0, 0, 0, 0, Math.PI / 2, 16);
    pencil.position.set(-0.1, 1.02, 0.38); pencil.rotation.z = -0.22; pencil.rotation.y = -0.3;
    g.rotation.y = -0.28; g.rotation.x = 0.3;
  } else if (v === 1) {
    // geometry solids on tray
    cyl(g, 1.18, 1.24, 0.09, wood, 0, 0.05, 0, 0, 0, 0, 40);
    cyl(g, 1.08, 1.08, 0.03, paper, 0, 0.11, 0, 0, 0, 0, 40);
    box(g, 0.68, 0.68, 0.68, sky, -0.45, 0.46, -0.16, 0, 0.2, 0);
    sphere(g, 0.38, accentM, 0.38, 0.49, -0.24, 1, 1, 1);
    cone(g, 0.4, 0.72, colorM, 0.02, 0.51, 0.4, 0, 0, 0, 28);
    cyl(g, 0.26, 0.26, 0.55, leaf, -0.6, 0.4, 0.42, 0, 0, 0, 24);
    shapeMesh(g, (() => { const s = new THREE.Shape(); s.moveTo(-0.3, -0.25); s.lineTo(0.3, -0.25); s.lineTo(0, 0.38); s.closePath(); return s; })(), 0.36, mat(0xf2cf4a), 0.56, 0.45, 0.34, 0, 0.4, 0, 0.02);
    g.rotation.y = -0.2; g.rotation.x = 0.34;
  } else if (v === 2) {
    // globe & notebook
    cyl(g, 0.5, 0.62, 0.16, wood, -0.3, 0.22, 0, 0, 0, 0, 32);
    torus(g, 0.44, 0.055, mat(0xb98a55, { metalness: 0.4 }), -0.3, 0.6, 0, 0, 0, 0.35);
    sphere(g, 0.56, mat(0x5e9fc4, { roughness: 0.36 }), -0.3, 1.1, 0, 1, 1, 1);
    for (const [gx, gy, gz, sx, sz] of [[-0.1, 1.24, 0.34, 0.58, 0.36], [-0.42, 0.94, 0.38, 0.42, 0.32], [-0.48, 1.32, 0.24, 0.34, 0.28], [-0.02, 0.9, 0.35, 0.3, 0.24]]) {
      sphere(g, 0.3, mat(0x6f9a5e, { roughness: 0.7 }), gx, gy, gz, sx, 0.48, sz);
    }
    // open notebook
    box(g, 1.05, 0.06, 0.8, paper, 0.44, 0.13, 0.1, -0.1, 0.1, 0.05);
    box(g, 0.05, 0.08, 0.78, ink, 0.44, 0.17, 0.1, -0.1, 0.1, 0.05);
    for (let i = 0; i < 4; i++) box(g, 0.42, 0.02, 0.035, mat(0x8ea2c4), 0.27, 0.19 + i * 0.004, -0.12 + i * 0.12, -0.1, 0.1, 0.05);
    box(g, 0.42, 0.03, 0.05, accentM, 0.63, 0.25, -0.08, -0.1, 0.1, 0.05);
    g.rotation.y = -0.24; g.rotation.x = 0.18;
  } else if (v === 3) {
    // abacus
    box(g, 1.95, 0.12, 1.05, wood, 0, 0.08, 0, 0, 0, 0.05);
    box(g, 1.72, 0.62, 0.44, wood, 0, 0.98, 0, 0, 0, 0);
    box(g, 1.58, 0.48, 0.48, mat(0x1f2a44), 0, 0.98, 0);
    const beadCols = [accentM, colorM, sky, leaf, mat(0xf2cf4a)];
    for (let r = 0; r < 4; r++) {
      const y = 0.77 + r * 0.14;
      cyl(g, 0.025, 0.025, 1.55, paper, 0, y, 0, 0, 0, Math.PI / 2, 10);
      for (let c = 0; c < 5; c++) {
        const shift = ((r * 3 + c * 2) % 3) * 0.08 - 0.1;
        sphere(g, 0.095, beadCols[(r + c) % 5], -0.58 + c * 0.27 + shift, y, 0, 1, 0.82, 0.9);
      }
    }
    for (const x of [-0.76, 0.76]) box(g, 0.14, 0.64, 0.5, wood, x, 0.98, 0);
    g.rotation.y = -0.22; g.rotation.x = 0.2;
  } else if (v === 4) {
    // science flask, test tubes & leaf
    box(g, 1.85, 0.09, 1.2, wood, 0, 0.06, 0, 0, 0, 0.03);
    lathe(g, [[0,0.1],[0.38,0.1],[0.46,0.16],[0.16,0.66],[0.12,0.9],[0.16,0.96],[0,0.96]], physical(0xdcecef, 0.4, { roughness: 0.06 }), -0.38, 0.12, 0);
    lathe(g, [[0,0.14],[0.3,0.14],[0.36,0.18],[0.10,0.56],[0,0.56]], physical(0x39a9b5, 0.62, { roughness: 0.1 }), -0.38, 0.12, 0);
    torus(g, 0.42, 0.035, mat(0xf7f4ea), -0.38, 0.58, 0, Math.PI / 2, 0, 0);
    // test tube rack
    box(g, 0.92, 0.14, 0.38, wood, 0.46, 0.14, -0.16);
    box(g, 0.92, 0.08, 0.38, wood, 0.46, 0.5, -0.16);
    for (let i = 0; i < 3; i++) {
      const cx = 0.14 + i * 0.3;
      const tube = new THREE.Group(); g.add(tube);
      cyl(tube, 0.1, 0.1, 0.85, physical(0xe4eff0, 0.36), 0, 0, 0, 0, 0, 0, 20);
      cyl(tube, 0.085, 0.085, 0.34, physical([0xf2b33d, 0x7bc47f, 0x8ec5e8][i], 0.7), 0, -0.16, 0, 0, 0, 0, 20);
      torus(tube, 0.1, 0.02, mat(0xeff5f5), 0, 0.43, 0, Math.PI / 2, 0, 0);
      tube.position.set(cx, 0.56, -0.16);
    }
    // leaf
    leafShape(g, 0.55, 0.37, 0.3, 0.5, 0.07, 0.24, 0x5b9160, 0.3, 0.35);
    g.rotation.y = -0.2; g.rotation.x = 0.2;
  } else {
    // open notebook, pen cup, index tabs
    box(g, 1.9, 0.08, 1.2, mat(0xe9dfca), 0, 0.05, 0, 0, 0, 0.02);
    for (const [side, x, ry] of [[-1, -0.38, 0.08], [1, 0.38, -0.08]]) {
      box(g, 0.76, 0.07, 1.0, paper, x, 0.3, 0, 0, ry, side * 0.08);
      for (let i = 0; i < 5; i++) box(g, 0.6, 0.02, 0.03, mat(0x93a7c7), x, 0.345, -0.36 + i * 0.17, 0, ry, 0);
      for (let i = 0; i < 4; i++) box(g, 0.1, 0.16, 0.03, [accentM, colorM, sky, leaf][i], x + (side > 0 ? 0.32 : -0.32), 0.27, -0.3 + i * 0.2, 0, ry, 0);
    }
    box(g, 0.08, 0.09, 1.02, ink, 0, 0.28, 0, 0, 0, 0);
    box(g, 0.05, 0.04, 0.6, accentM, 0.14, 0.34, 0.18, 0, 0.05, 0);
    // pencil cup
    cyl(g, 0.24, 0.22, 0.48, colorM, 0.76, 0.31, 0.2, 0, 0, 0, 24);
    for (let i = 0; i < 3; i++) {
      cyl(g, 0.03, 0.03, 0.8, i === 1 ? sky : mat(0xf2c14a), 0.68 + i * 0.08, 0.74, 0.16 + (i % 2) * 0.08, 0.1, 0, 0.12 - i * 0.12, 10);
      sphere(g, 0.055, ink, 0.66 + i * 0.08, 1.1, 0.16 + (i % 2) * 0.08, 1, 0.7, 1);
    }
    g.rotation.y = -0.18; g.rotation.x = 0.22;
  }
}

/* 8. Destination Vela dioramas */
function buildVela(g, v, color, accent) {
  const sandM = mat(0xf1dfb6, { roughness: 0.95 });
  const rockM = mat(0xb46648, { roughness: 0.9 });
  const creamM = mat(0xfff6e5, { roughness: 0.8 });
  const greenM = mat(0x5b8460, { roughness: 0.8 });
  const sunM = mat(accent, { roughness: 0.5 });
  const seaM = mat(color, { roughness: 0.35, metalness: 0.05 });
  const woodM = mat(0xa87b52, { roughness: 0.65 });
  const accentM = mat(accent, { roughness: 0.5 });
  if (v === 0) {
    // coastal arch cove
    cyl(g, 1.65, 1.72, 0.26, sandM, 0, 0.13, 0, 0, 0, 0, 48);
    cyl(g, 1.46, 1.46, 0.09, seaM, 0, 0.28, 0.06, 0, 0, 0, 48);
    for (let i = 0; i < 2; i++) sphere(g, 0.26, mat(0xeaf5f2, { roughness: 0.4 }), -0.4 + i * 0.8, 0.35, 0.3 + i * 0.15, 1.4, 0.06, 0.5);
    // arch rock
    box(g, 0.46, 1.05, 0.62, rockM, -0.52, 0.76, -0.28, 0, -0.2, 0.08);
    box(g, 0.5, 0.95, 0.66, rockM, 0.5, 0.7, -0.28, 0, 0.15, -0.06);
    torus(g, 0.56, 0.22, rockM, 0, 1.28, -0.28, 0, 0, 0, Math.PI);
    cyl(g, 0.14, 0.2, 0.35, sunM, 0.98, 1.55, -0.5, 0, 0, 0, 20);
    sphere(g, 0.24, sunM, 0.98, 1.86, -0.5, 1, 1, 0.85);
    // tiny sailboat
    box(g, 0.52, 0.12, 0.2, creamM, 0.36, 0.4, 0.64, 0, 0.35, 0);
    cyl(g, 0.025, 0.025, 0.64, woodM, 0.36, 0.72, 0.64, 0, 0, 0, 8);
    shapeMesh(g, (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.34, 0.1); s.lineTo(0, 0.46); s.closePath(); return s; })(), 0.02, mat(0xfff6e5), 0.36, 0.9, 0.64, 0, 0.35, 0, 0.004);
    for (let i = 0; i < 3; i++) leafShape(g, 1.02 + i * 0.1, 0.32, 0.45 - i * 0.08, 0.35, 0.08, 0.42, 0x5b8460, i, 0.5);
    g.rotation.y = -0.2; g.rotation.x = 0.28;
  } else if (v === 1) {
    // old town lane
    box(g, 1.85, 0.16, 1.25, sandM, 0, 0.1, 0, 0, 0, 0);
    box(g, 1.75, 0.04, 0.55, mat(0xe7cda2, { roughness: 0.9 }), 0, 0.2, 0.22);
    for (const [hx, hz, hw, hh, hd, hc, rc] of [[-0.58, -0.26, 0.56, 0.95, 0.54, 0xfff1df, color], [-0.03, -0.34, 0.5, 1.22, 0.5, 0xf7e1c4, accent], [0.5, -0.24, 0.6, 0.82, 0.56, 0xb7e0df, color]]) {
      box(g, hw, hh, hd, mat(hc, { roughness: 0.75 }), hx, 0.2 + hh / 2, hz);
      const roofShape = new THREE.Shape(); roofShape.moveTo(-hw * 0.58, 0); roofShape.lineTo(hw * 0.58, 0); roofShape.lineTo(0, 0.36); roofShape.closePath();
      shapeMesh(g, roofShape, hd * 0.94, mat(rc, { roughness: 0.7 }), hx, 0.2 + hh + 0.16, hz, 0, 0, 0, 0.02);
      box(g, hw * 0.28, hh * 0.4, 0.04, mat(0x284352), hx, 0.2 + hh * 0.3, hz + hd / 2 + 0.02);
      box(g, hw * 0.2, hw * 0.2, 0.03, mat(0xffd447), hx - hw * 0.22, 0.2 + hh * 0.74, hz + hd / 2 + 0.02);
      box(g, hw * 0.2, hw * 0.2, 0.03, mat(0xffd447), hx + hw * 0.22, 0.2 + hh * 0.74, hz + hd / 2 + 0.02);
    }
    // arch gate across lane
    box(g, 0.18, 0.76, 0.18, mat(0xf3d9b6), -0.12, 0.58, 0.26);
    box(g, 0.18, 0.76, 0.18, mat(0xf3d9b6), 0.6, 0.58, 0.26);
    torus(g, 0.36, 0.09, mat(0xf3d9b6), 0.24, 0.95, 0.26, 0, 0, 0, Math.PI);
    // bougainvillea
    for (let i = 0; i < 5; i++) sphere(g, 0.13, mat(i % 2 ? accent : 0xe85a8a, { roughness: 0.8 }), -0.28 + (i % 2) * 0.2, 0.9 + Math.floor(i / 2) * 0.18, -0.1 + (i % 3) * 0.1, 1, 0.85, 1);
    g.rotation.y = -0.26; g.rotation.x = 0.3;
  } else if (v === 2) {
    // harbour sailboat on water
    cyl(g, 1.62, 1.68, 0.14, sandM, 0, 0.07, 0, 0, 0, 0, 48);
    cyl(g, 1.5, 1.5, 0.08, seaM, 0, 0.17, 0, 0, 0, 0, 48);
    box(g, 0.56, 0.2, 0.58, mat(0xdccbb0), -0.92, 0.32, -0.5);
    // sailboat
    const boat = new THREE.Group(); g.add(boat);
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-0.62, 0); hullShape.quadraticCurveTo(-0.4, -0.28, 0.45, -0.26); hullShape.lineTo(0.72, 0); hullShape.closePath();
    shapeMesh(boat, hullShape, 0.32, creamM, 0, 0.48, 0, 0, 0, 0, 0.03);
    box(boat, 1.25, 0.09, 0.35, mat(accent), 0.02, 0.34, 0);
    cyl(boat, 0.045, 0.05, 1.55, mat(0x8a6a4a), 0.02, 1.18, 0, 0, 0, 0, 12);
    shapeMesh(boat, (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.78, 0.24); s.lineTo(0, 1.08); s.closePath(); return s; })(), 0.03, mat(color), 0.04, 1.28, 0.13, 0, 0.08, 0, 0.006);
    shapeMesh(boat, (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.58, 0.2); s.lineTo(0, 0.8); s.closePath(); return s; })(), 0.03, sunM, 0.04, 1.26, -0.13, 0, -0.08, 0, 0.006);
    boat.position.set(-0.05, 0.16, 0.08); boat.rotation.y = -0.3;
    // buoy
    sphere(g, 0.18, sunM, 0.92, 0.36, 0.4, 1, 1.1, 1);
    cyl(g, 0.06, 0.06, 0.36, creamM, 1.02, 0.68, 0.4, 0, 0, 0, 12);
    // tiny lighthouse on quay
    for (let i = 0; i < 3; i++) cyl(g, 0.11 - i * 0.015, 0.13 - i * 0.015, 0.34, i % 2 ? accentM : creamM, -0.92, 0.59 + i * 0.34, -0.5, 0, 0, 0, 18);
    cone(g, 0.14, 0.22, sunM, -0.92, 1.72, -0.5, 0, 0, 0, 18);
    g.rotation.y = -0.18; g.rotation.x = 0.26;
  } else if (v === 3) {
    // market stall with striped awning and crates
    box(g, 1.8, 0.14, 1.25, sandM, 0, 0.09, 0, 0, 0, 0);
    for (const [px, pz] of [[-0.68, -0.42], [0.68, -0.42], [-0.68, 0.42], [0.68, 0.42]]) box(g, 0.09, 1.5, 0.09, mat(0x8a623e), px, 0.9, pz);
    // striped awning panels
    for (let i = 0; i < 6; i++) {
      const stripe = box(g, 0.29, 0.08, 1.12, mat(i % 2 ? accent : sunM), -0.72 + i * 0.29, 1.72, 0, 0, 0, (i - 2.5) * 0.04);
      stripe.rotation.x = 0.18;
    }
    box(g, 1.78, 0.06, 0.06, mat(0x6a4a30), 0, 1.58, -0.52);
    // crates & produce
    for (const [cx, cz, ch] of [[-0.42, 0.18, 0.34], [0.38, 0.12, 0.28]]) {
      box(g, 0.68, ch, 0.62, mat(0xc08a55), cx, 0.16 + ch / 2, cz);
      for (let k = 0; k < 3; k++) box(g, 0.68, 0.035, 0.63, mat(0x9e6e3e), cx, 0.22 + k * (ch * 0.35), cz);
    }
    for (let i = 0; i < 7; i++) sphere(g, 0.11, i % 2 ? sunM : accentM, -0.58 + (i % 4) * 0.15, 0.54 + (i % 2) * 0.08, 0.04 + Math.floor(i / 4) * 0.16, 1, 0.92, 1);
    for (let i = 0; i < 7; i++) sphere(g, 0.1, i % 2 ? mat(0x6f8a45) : mat(0xf5d96e), 0.2 + (i % 4) * 0.14, 0.47 + (i % 2) * 0.08, 0.02 + Math.floor(i / 4) * 0.15, 1, 0.9, 1);
    // hanging lanterns
    for (let i = 0; i < 3; i++) {
      cyl(g, 0.025, 0.025, 0.2, mat(0x4a3828), -0.42 + i * 0.42, 1.42, 0.48, 0, 0, 0, 8);
      sphere(g, 0.13, sunM, -0.42 + i * 0.42, 1.26, 0.48, 1, 1.2, 1);
    }
    g.rotation.y = -0.22; g.rotation.x = 0.24;
  } else if (v === 4) {
    // festival night arch with lanterns
    cyl(g, 1.62, 1.68, 0.18, mat(0x2c1a3d, { roughness: 0.8 }), 0, 0.09, 0, 0, 0, 0, 48);
    for (const x of [-0.82, 0.82]) {
      box(g, 0.28, 1.7, 0.32, mat(0x3a224e, { roughness: 0.7 }), x, 1.0, 0);
      box(g, 0.36, 0.1, 0.4, sunM, x, 1.9, 0);
    }
    torus(g, 0.9, 0.16, mat(0x3a224e, { roughness: 0.7 }), 0, 1.88, 0, 0, 0, 0, Math.PI);
    for (let i = 0; i < 5; i++) {
      const a = 0.45 + i * 0.56;
      const lx = Math.cos(a) * 0.86, ly = 1.96 + Math.sin(a) * 0.74;
      cyl(g, 0.02, 0.02, 0.22, mat(0x2c1a3d), lx, ly - 0.12, 0.16, 0, 0, 0, 8);
      sphere(g, 0.15, [sunM, accentM, mat(color), creamM, sunM][i], lx, ly - 0.34, 0.16, 1, 1.18, 1);
      cyl(g, 0.05, 0.05, 0.06, mat(0x2c1a3d), lx, ly - 0.52, 0.16, 0, 0, 0, 12);
    }
    // stars & small bandstand
    box(g, 0.66, 0.24, 0.5, mat(0x3a224e), 0, 0.3, 0.42);
    shapeMesh(g, (() => { const s = new THREE.Shape(); s.moveTo(-0.42, 0); s.lineTo(0, 0.34); s.lineTo(0.42, 0); s.closePath(); return s; })(), 0.5, accentM, 0, 0.58, 0.42, 0, 0, 0, 0.02);
    for (let i = 0; i < 6; i++) sphere(g, 0.045, sunM, Math.cos(i * 2.1) * 0.9, 2.25 + Math.sin(i * 1.7) * 0.2, -0.3 + Math.sin(i * 2.1) * 0.2, 1, 1, 1);
    g.rotation.y = -0.16; g.rotation.x = 0.25;
  } else {
    // vineyard terraces & farmhouse
    cyl(g, 1.62, 1.68, 0.2, sandM, 0, 0.1, 0, 0, 0, 0, 48);
    cyl(g, 1.5, 1.56, 0.28, mat(0x759451, { roughness: 0.9 }), 0, 0.34, -0.1, 0, 0, 0, 48);
    cyl(g, 1.08, 1.32, 0.26, mat(0x88a45e, { roughness: 0.9 }), 0, 0.61, -0.28, 0, 0, 0, 44);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const x = -0.72 + c * 0.48, z = 0.16 + r * 0.2 - c * 0.04;
        cyl(g, 0.025, 0.03, 0.38, mat(0x6a4a32), x, 0.45, z, 0, 0, 0, 8);
        sphere(g, 0.16, mat(0x527248, { roughness: 0.8 }), x, 0.62, z, 1.1, 0.8, 1);
        for (let k = 0; k < 2; k++) sphere(g, 0.055, mat(0x5a2a54, { roughness: 0.5 }), x + (k ? 0.09 : -0.07), 0.55, z + 0.13, 1, 1.1, 1);
      }
    }
    // farmhouse
    box(g, 0.62, 0.48, 0.46, creamM, 0.42, 0.9, -0.42);
    shapeMesh(g, (() => { const s = new THREE.Shape(); s.moveTo(-0.4, 0); s.lineTo(0.4, 0); s.lineTo(0, 0.26); s.closePath(); return s; })(), 0.58, accentM, 0.42, 1.27, -0.42, 0, 0, 0, 0.02);
    box(g, 0.14, 0.22, 0.04, mat(0x2c1a3d), 0.42, 0.98, -0.18);
    g.rotation.y = -0.22; g.rotation.x = 0.28;
  }
}

/* 9. Counselling calm still lifes */
function buildMend(g, v, color, accent) {
  const cream = mat(0xfbf8f4, { roughness: 0.85 });
  const clay = mat(accent, { roughness: 0.55 });
  const sage = mat(0x9bb3a1, { roughness: 0.7 });
  const ink = mat(0x2c2a35, { roughness: 0.55 });
  const wood = mat(0xb08a64, { roughness: 0.65 });
  const soft = mat(color, { roughness: 0.78 });
  if (v === 0) {
    // mug & journal on mat
    box(g, 1.8, 0.06, 1.15, mat(0xe3d9ec, { roughness: 0.95 }), 0, 0.04, 0, 0, 0, 0);
    box(g, 1.04, 0.14, 0.78, soft, -0.34, 0.15, -0.08, 0, 0.14, 0);
    box(g, 0.94, 0.07, 0.68, cream, -0.3, 0.23, -0.06, 0, 0.14, 0);
    box(g, 0.07, 0.13, 0.7, clay, -0.78, 0.17, -0.14, 10, 0.14, 0);
    box(g, 0.06, 0.16, 0.7, clay, -0.08, 0.11, -0.04, 0, 0.14, 0);
    lathe(g, [[0,0.06],[0.28,0.06],[0.32,0.14],[0.34,0.62],[0.29,0.64],[0.26,0.18],[0,0.12]], clay, 0.58, 0.1, 0.22);
    torus(g, 0.2, 0.05, clay, 0.88, 0.5, 0.22, 0, 0, 0, Math.PI);
    cyl(g, 0.29, 0.29, 0.02, mat(0x5c4636, { roughness: 0.5 }), 0.58, 0.74, 0.22, 0, 0, 0, 24);
    for (let i = 0; i < 3; i++) tube(g, [[0.5 + i * 0.08, 0.78, 0.22], [0.47 + i * 0.08, 0.98, 0.26], [0.54 + i * 0.08, 1.18, 0.2]], 0.018, mat(0xffffff, { transparent: true, opacity: 0.45 }));
    box(g, 0.34, 0.016, 0.6, clay, -0.2, 0.13, 0.46, 0, 0.24, 0);
    g.rotation.y = -0.2; g.rotation.x = 0.24;
  } else if (v === 1) {
    // soft armchair
    box(g, 1.55, 0.35, 0.95, soft, 0, 0.44, 0);
    box(g, 1.35, 0.18, 0.8, mat(light(color, 0.25)), 0, 0.65, 0.04);
    box(g, 1.4, 0.85, 0.22, soft, 0, 1.1, -0.42, -0.1, 0, 0);
    for (const x of [-0.72, 0.72]) box(g, 0.22, 0.55, 0.86, soft, x, 0.88, 0, 0, 0, 0);
    for (const [x, z] of [[-0.58, 0.34], [0.58, 0.34], [-0.58, -0.34], [0.58, -0.34]]) cyl(g, 0.055, 0.04, 0.26, wood, x, 0.14, z, 0, 0, 0, 12);
    // cushion
    sphere(g, 0.33, clay, -0.1, 0.92, 0.0, 1.15, 0.78, 0.55).rotation.z = 0.22;
    // side table & cup
    cyl(g, 0.34, 0.38, 0.06, wood, 0.98, 0.72, 0.16, 0, 0, 0, 24);
    cyl(g, 0.05, 0.07, 0.68, wood, 0.98, 0.36, 0.16, 0, 0, 0, 12);
    lathe(g, [[0,0.06],[0.16,0.06],[0.2,0.12],[0.22,0.32],[0.17,0.34],[0.15,0.14],[0,0.1]], sage, 0.94, 0.75, 0.16);
    for (let i = 0; i < 3; i++) leafShape(g, -0.92 + i * 0.1, 0.45 + i * 0.06, -0.42, 0.4, 0.12, 0.7, 0x839b84, i, 0.4);
    cyl(g, 0.2, 0.24, 0.26, clay, -0.94, 0.19, -0.42, 0, 0, 0, 24);
    g.rotation.y = -0.26; g.rotation.x = 0.24;
  } else if (v === 2) {
    // potted plant
    cyl(g, 1.3, 1.36, 0.14, mat(0xe8e1ec), 0, 0.07, 0, 0, 0, 0, 40);
    lathe(g, [[0,0.08],[0.42,0.08],[0.56,0.2],[0.62,0.78],[0.52,0.86],[0.46,0.76],[0.4,0.34],[0,0.28]], clay);
    cyl(g, 0.5, 0.5, 0.04, mat(0x4a4038), 0, 0.82, 0, 0, 0, 0, 30);
    tube(g, [[0,0.82,0],[0.04,1.28,0.02],[-0.08,1.62,0]], 0.05, mat(0x5f7a5e), 16);
    tube(g, [[0.02,1.18,0.02],[0.42,1.42,0.1],[0.66,1.48,0.12]], 0.04, mat(0x5f7a62), 14);
    tube(g, [[-0.02,1.35,0],[0.08,1.72,0.12],[0.04,1.95,0.16]], 0.04, mat(0x5f7a62), 14);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.1, r = 0.2 + (i % 4) * 0.16;
      leafShape(g, Math.cos(a) * r * 1.15 + 0.08, 1.28 + Math.sin(i) * 0.36, 0.1 + Math.sin(a) * r * 0.6, 0.72, 0.16, 0.46, i % 3 ? 0x688a6c : 0x8aa87f, a, 0.4 * Math.cos(a));
    }
    g.rotation.y = -0.22; g.rotation.x = 0.24;
  } else if (v === 3) {
    // balanced stones & candle
    box(g, 1.8, 0.08, 1.15, wood, 0, 0.05, 0, 0, 0, 0);
    box(g, 1.6, 0.03, 0.96, mat(0xe8dfe9), 0, 0.105, 0);
    const stones = [[0.55, 0.22], [0.44, 0.18], [0.34, 0.16], [0.24, 0.13]];
    let y = 0.13;
    for (let i = 0; i < stones.length; i++) {
      const [r, h] = stones[i];
      sphere(g, r, i % 2 ? mat(0x928b9e) : mat(0x6f6d7b), -0.34, y + h * 0.5, 0.02, 1, 0.52, 0.86);
      y += h;
    }
    cyl(g, 0.28, 0.32, 0.14, mat(0x8a8398), 0.48, 0.2, 0.14, 0, 0, 0, 24);
    cyl(g, 0.16, 0.18, 0.52, cream, 0.48, 0.53, 0.14, 0, 0, 0, 24);
    cone(g, 0.075, 0.2, mat(0xf2b14b), 0.48, 0.9, 0.14, 0, 0, 0, 16);
    tube(g, [[0.02, 0.14, 0.42], [0.22, 0.34, 0.46], [0.36, 0.48, 0.4]], 0.016, mat(0x7b8f7b));
    for (let i = 0; i < 4; i++) leafShape(g, 0.08 + i * 0.08, 0.22 + i * 0.055, 0.43, 0.26, 0.05, 0.4, 0x879b84, i * 0.6, 0.5);
    g.rotation.y = -0.2; g.rotation.x = 0.26;
  } else if (v === 4) {
    // soft cushions & folded throw
    box(g, 1.8, 0.34, 0.88, soft, 0, 0.2, 0);
    box(g, 1.66, 0.12, 0.76, mat(light(color, 0.22)), 0, 0.42, 0);
    for (let i = 0; i < 3; i++) box(g, 1.74 - i * 0.08, 0.09, 0.72, i === 1 ? clay : (i === 0 ? soft : mat(0xe8dfe9)), 0, 0.49 + i * 0.095, 0, 0, (i - 1) * 0.03, 0);
    for (let i = 0; i < 6; i++) cyl(g, 0.018, 0.025, 0.16, cream, -0.8 + i * 0.14, 0.35, 0.46, 0, 0, Math.PI / 2, 8);
    const cushion = sphere(g, 0.5, clay, -0.36, 0.92, -0.02, 1.2, 0.5, 1.15); cushion.rotation.z = 0.16; cushion.rotation.y = 0.2;
    const cushion2 = sphere(g, 0.44, sage, 0.48, 0.88, 0.08, 1.15, 0.52, 1.1); cushion2.rotation.z = -0.25; cushion2.rotation.y = -0.25;
    sphere(g, 0.08, cream, -0.36, 1.12, -0.02, 1, 0.5, 1);
    g.rotation.y = -0.2; g.rotation.x = 0.24;
  } else {
    // journal, pen & origami crane
    box(g, 1.7, 0.08, 1.16, mat(0xe8e1ee), 0, 0.05, 0, 0, 0, 0);
    box(g, 1.18, 0.16, 0.85, soft, -0.16, 0.17, 0, 0, 0.12, 0);
    box(g, 1.08, 0.08, 0.76, cream, -0.12, 0.26, 0.02, 0, 0.12, 0);
    box(g, 0.08, 0.17, 0.86, clay, 0.44, 0.16, 0.02, 0, 0.12, 0);
    box(g, 0.38, 0.02, 0.05, clay, -0.2, 0.33, 0.22, 0, 0.12, 0);
    // pen
    cyl(g, 0.04, 0.035, 0.85, ink, 0.02, 0.36, 0.42, 0, 0.2, Math.PI / 2 + 0.15, 12);
    cone(g, 0.035, 0.16, mat(0xc9a154, { metalness: 0.6 }), -0.52, 0.47, 0.34, 0, 0.2, Math.PI / 2 + 0.15, 12);
    // origami crane from folded triangular shapes
    const crane = new THREE.Group(); g.add(crane);
    const tri = (pts, depth, m, x, y, z, rx, ry, rz) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach((p) => s.lineTo(p[0], p[1])); s.closePath(); return shapeMesh(crane, s, depth, m, x, y, z, rx, ry, rz, 0.005); };
    tri([[0, 0], [0.55, 0.22], [0.16, 0.42]], 0.03, mat(0xfbf8f4), -0.12, 0.55, 0, 0, 0.2, 0.2);
    tri([[0, 0], [0.55, 0.22], [0.16, 0.42]], 0.03, mat(0xfbf8f4), -0.12, 0.55, 0, 0, 0.2, -0.2);
    tri([[0, 0], [0.3, 0.12], [0.05, 0.55]], 0.025, clay, -0.07, 0.55, 0, 0, 0, 0.15);
    tri([[0, 0], [0.34, 0.08], [0.46, 0.3]], 0.025, clay, -0.12, 0.55, 0, 0, 0, -0.2);
    crane.position.set(0.46, 0.36, 0.16); crane.rotation.y = -0.25; crane.rotation.x = -0.2;
    g.rotation.y = -0.18; g.rotation.x = 0.24;
  }
}

/* 10. Garden design vignettes */
function buildFieldstone(g, v, color, accent) {
  const stone = mat(0x9c9a90, { roughness: 0.95 });
  const stoneL = mat(0xb9b6aa, { roughness: 0.95 });
  const soil = mat(0x57483a, { roughness: 1 });
  const grass = mat(color, { roughness: 0.85 });
  const darkGrass = mat(shade(color, 0.72).getHex(), { roughness: 0.88 });
  const lightGrass = mat(light(color, 0.28).getHex(), { roughness: 0.85 });
  const brick = mat(accent, { roughness: 0.8 });
  const wood = mat(0xb08a5e, { roughness: 0.7 });
  const pathM = mat(0xdcd6c6, { roughness: 0.95 });
  const creamM = mat(0xf2ebda, { roughness: 0.85 });
  if (v === 0) {
    // dry stone wall with grasses
    box(g, 1.9, 0.14, 1.25, soil, 0, 0.08, 0.05, 0, 0, 0);
    for (let row = 0; row < 4; row++) {
      const count = 5 - (row % 2);
      for (let c = 0; c < count; c++) {
        const w = 0.32 + ((row + c) % 3) * 0.04;
        const x = -0.68 + c * 0.34 + (row % 2) * 0.15 - (count === 4 ? 0.04 : 0);
        box(g, w, 0.22, 0.38, (row + c) % 2 ? stone : stoneL, x, 0.23 + row * 0.22, -0.28, 0, ((row + c) % 3 - 1) * 0.04, 0);
      }
    }
    for (let i = 0; i < 9; i++) {
      const gx = -0.75 + (i % 5) * 0.36, gz = 0.15 + Math.floor(i / 3) * 0.18;
      for (let k = 0; k < 4; k++) {
        const blade = cone(g, 0.06, 0.55 + (k % 2) * 0.2, k % 2 ? grass : lightGrass, gx + (k - 1.5) * 0.06, 0.42, gz, (k - 1.5) * 0.1, 0, (k - 1.5) * 0.18, 8);
      }
      sphere(g, 0.14, i % 3 ? darkGrass : grass, gx, 0.22, gz, 1.15, 0.55, 1);
    }
    g.rotation.y = -0.2; g.rotation.x = 0.34;
  } else if (v === 1) {
    // planter & clipped shrubs
    cyl(g, 1.5, 1.58, 0.18, pathM, 0, 0.09, 0, 0, 0, 0, 48);
    lathe(g, [[0,0.1],[0.5,0.1],[0.62,0.24],[0.72,0.88],[0.66,0.94],[0.56,0.82],[0.48,0.36],[0,0.3]], brick);
    cyl(g, 0.56, 0.56, 0.05, soil, 0, 0.86, 0, 0, 0, 0, 32);
    tube(g, [[0,0.86,0],[0.04,1.28,0.02],[0.02,1.65,0]], 0.055, wood, 16);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.9, r = 0.15 + (i % 2) * 0.2;
      sphere(g, 0.34, i % 2 ? grass : darkGrass, Math.cos(a) * r, 1.62 + Math.sin(i) * 0.18, Math.sin(a) * r * 0.7, 1.08, 0.9, 1.08);
    }
    for (let i = 0; i < 7; i++) sphere(g, 0.12, i % 2 ? stone : stoneL, 0.88 + Math.cos(i * 1.6) * 0.25, 0.22 + (i % 2) * 0.04, 0.32 + Math.sin(i * 1.6) * 0.22, 1, 0.6, 1);
    g.rotation.y = -0.22; g.rotation.x = 0.26;
  } else if (v === 2) {
    // stepping stones & moss
    box(g, 1.9, 0.12, 1.28, mat(0x3f342b), 0, 0.07, 0, 0, 0, 0);
    const stones = [[-0.56, 0.36, 0.34], [-0.12, 0.14, 0.36], [0.3, 0.34, 0.34], [0.68, 0.1, 0.32], [-0.62, -0.22, 0.32], [-0.2, -0.42, 0.3]];
    for (const [sx, sz, sr] of stones) {
      cyl(g, sr, sr * 1.05, 0.12, sr > 0.33 ? stoneL : stone, sx, 0.16, sz, 0, 0, 0.1, 24);
      torus(g, sr * 0.96, 0.03, darkGrass, sx, 0.165, sz, 0, 0, sr * 0.4, 0.1, Math.PI * 1.8);
    }
    for (let i = 0; i < 7; i++) {
      const mx = 0.86 - (i % 3) * 0.28, mz = -0.5 + Math.floor(i / 3) * 0.36;
      sphere(g, 0.24 + (i % 2) * 0.05, i % 2 ? grass : lightGrass, mx, 0.22, mz, 1.2, 0.5, 1.05);
    }
    for (let i = 0; i < 4; i++) sphere(g, 0.11, lightGrass, -0.82 + i * 0.08, 0.24, 0.86 - (i % 2) * 0.2, 0.8, 0.5, 1);
    g.rotation.y = -0.16; g.rotation.x = 0.36;
  } else if (v === 3) {
    // bench, trellis & climbing roses
    box(g, 1.95, 0.12, 1.28, pathM, 0, 0.07, 0, 0, 0, 0);
    const bench = new THREE.Group(); g.add(bench);
    for (let i = 0; i < 4; i++) box(bench, 1.25, 0.06, 0.14, wood, 0, 0.5, -0.16 + i * 0.15, 0, 0, 0);
    for (let i = 0; i < 3; i++) box(bench, 1.25, 0.14, 0.06, wood, 0, 0.72 + i * 0.18, -0.34, -0.1, 0, 0);
    for (const x of [-0.5, 0.5]) { box(bench, 0.09, 0.48, 0.58, wood, x, 0.28, 0); }
    bench.position.set(-0.08, 0, 0.12);
    // trellis behind
    for (const x of [-0.76, 0, 0.76]) box(g, 0.08, 1.7, 0.08, wood, x - 0.1, 0.93, -0.42);
    for (let i = 0; i < 4; i++) box(g, 1.72, 0.06, 0.06, wood, -0.1, 0.38 + i * 0.44, -0.42);
    for (let i = 0; i < 10; i++) {
      const vx = -0.74 + (i % 5) * 0.34, vy = 0.45 + Math.floor(i / 5) * 0.62 + (i % 2) * 0.14;
      sphere(g, 0.17, i % 3 ? grass : darkGrass, vx, vy, -0.3 + (i % 3) * 0.06, 1.1, 0.8, 0.8);
      if (i % 2 === 0) { sphere(g, 0.085, i % 4 === 0 ? brick : creamM, vx + 0.1, vy + 0.12, -0.2, 1, 0.85, 1); }
    }
    g.rotation.y = -0.26; g.rotation.x = 0.26;
  } else if (v === 4) {
    // raised beds & watering can
    box(g, 1.95, 0.1, 1.3, soil, 0, 0.06, 0, 0, 0, 0);
    for (const [bx, bz, bw, bd] of [[-0.42, -0.2, 0.82, 0.86], [0.54, -0.05, 0.7, 0.92]]) {
      for (const [px, pz, w, d] of [[0, bd / 2, bw, 0.08], [0, -bd / 2, bw, 0.08], [bw / 2, 0, 0.08, bd], [-bw / 2, 0, 0.08, bd]]) box(g, w, 0.42, d, wood, bx + px, 0.27, bz + pz);
      box(g, bw - 0.08, 0.3, bd - 0.08, soil, bx, 0.26, bz);
      for (let i = 0; i < 4; i++) {
        const fx = bx - bw * 0.3 + (i % 2) * bw * 0.56, fz = bz - bd * 0.26 + Math.floor(i / 2) * bd * 0.5;
        sphere(g, 0.16, i % 2 ? grass : lightGrass, fx, 0.48, fz, 1.1, 0.85, 1.1);
        if (i === 0) { cyl(g, 0.09, 0.11, 0.2, brick, fx, 0.32, fz); }
      }
    }
    // watering can
    const can = new THREE.Group(); g.add(can);
    cyl(can, 0.3, 0.34, 0.55, mat(0x68808a, { roughness: 0.45, metalness: 0.35 }), 0, 0.38, 0, 0, 0, 0, 24);
    tube(can, [[0.26, 0.3, 0], [0.6, 0.48, 0], [0.86, 0.64, 0]], 0.075, mat(0x68808a, { roughness: 0.45, metalness: 0.35 }), 16);
    sphere(can, 0.16, mat(0x68808a), 0.9, 0.68, 0, 1, 0.5, 0.9);
    torus(can, 0.28, 0.045, mat(0x68808a), -0.28, 0.4, 0, 0, 0, 0, Math.PI);
    can.position.set(0.4, 0.16, 0.5); can.rotation.y = -0.3;
    g.rotation.y = -0.18; g.rotation.x = 0.3;
  } else {
    // specimen tree & round gravel bed
    cyl(g, 1.55, 1.6, 0.18, mat(0xcac4b4, { roughness: 0.9 }), 0, 0.09, 0, 0, 0, 0, 48);
    cyl(g, 1.25, 1.25, 0.08, mat(0x8a8f86, { roughness: 0.95 }), 0, 0.2, 0, 0, 0, 0, 48);
    torus(g, 1.22, 0.06, stoneL, 0, 0.22, 0, Math.PI / 2, 0, 0);
    tube(g, [[0, 0.22, 0], [-0.08, 0.82, 0.04], [0.06, 1.34, 0], [-0.1, 1.75, 0.02]], 0.1, wood, 20);
    tube(g, [[0.02, 1.22, 0.02], [0.42, 1.46, 0.08], [0.62, 1.52, 0.06]], 0.055, wood, 14);
    tube(g, [[-0.04, 1.56, 0], [-0.36, 1.72, -0.04], [-0.52, 1.88, -0.02]], 0.05, wood, 14);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.1, r = 0.14 + (i % 3) * 0.2;
      sphere(g, 0.28, i % 3 === 0 ? lightGrass : (i % 2 ? grass : darkGrass), -0.08 + Math.cos(a) * r * 1.35, 1.62 + Math.sin(i) * 0.22, 0.02 + Math.sin(a) * r * 0.9, 1.1, 0.62, 1.1);
    }
    // small bench stone
    box(g, 0.72, 0.2, 0.46, stoneL, 0.86, 0.3, 0.5, 0, 0.2, 0);
    box(g, 0.72, 0.2, 0.46, stone, 0.86, 0.5, 0.5, 0, 0.2, 0);
    for (let i = 0; i < 5; i++) sphere(g, 0.12, i % 2 ? grass : lightGrass, -0.92 + i * 0.12, 0.3, -0.86 + (i % 2) * 0.14, 1, 0.6, 1);
    g.rotation.y = -0.22; g.rotation.x = 0.26;
  }
}

const BUILDERS = {
  kayak: buildKayak,
  studio: buildStudio,
  forge: buildForge,
  stillwater: buildStillwater,
  onda: buildOnda,
  northbound: buildNorthbound,
  fieldwork: buildFieldwork,
  vela: buildVela,
  mend: buildMend,
  fieldstone: buildFieldstone,
};

function buildModel(item) {
  const model = item.model;
  const build = BUILDERS[model.concept];
  if (!build) throw new Error('Unknown model concept: ' + model.concept);
  const group = new THREE.Group();
  build(group, model.variant, model.color, model.accent || '#ff6b4a');
  return group;
}

async function renderItem(item, size = SIZE) {
  const scene = createScene();
  const group = buildModel(item);
  scene.add(group);
  fitToFrame(group);
  renderer.setSize(size, size, false);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  renderer.getContext().finish();
  const dataUrl = renderer.domElement.toDataURL('image/png');
  disposeScene(scene);
  return dataUrl;
}

window.renderItem = renderItem;
window.__itemRendererReady = true;
