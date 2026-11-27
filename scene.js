/* scene.js — the petroleum production system of Chapter 1 as one 3D picture.
   A block of the earth with its front half taken away: the reservoir layer between cap rock and base rock, the well
   (casing, cement, perforations, packer, tubing), and on the ground the wellhead, flowline, separator and stock tank.
   The part of the reservoir the well drains is left in front as a see-through body, so the oil can be watched moving
   to the well. A second picture is a thin slice of the rock, magnified. The drawing is not to scale: see the page foot. */
import * as THREE from 'three';
import { createStage, clamp } from './kit.js?v=5';
import { makeParts } from './parts.js?v=5';

const HDR = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/equirectangular/royal_esplanade_1k.hdr';
const G = 10, YU = 7.3, YL = 6.7, YCAP = 4.4, YRES = 2.4, YB = -1.4, XW = 9.5, ZD = 4.5, ZF = 5.6, RE = 5.0;
const RC = 0.17, RH = 0.235, RT = 0.075, YSHOE = 1.95, YPACK = 5.0, PERF0 = 2.72, PERF1 = 4.08;

export function createScene(canvas, labelBox, S) {
  const stage = createStage(canvas, labelBox, { fov: 28, exposure: 1.0, drift: 0.15, hdri: HDR });
  const { scene } = stage;
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.position.set(7, 22, 12); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -4, near: 1, far: 60 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8a7a66, 0.32));

  const loader = new THREE.TextureLoader(); let pending = 0;
  const texture = (file, rep, srgb) => { pending++; const t = loader.load('tex/' + file + '.jpg', () => { pending--; stage.draw(); }, undefined, () => { pending--; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const rock = (name, rep, tint) => { const arm = texture(name + '_arm', rep); return new THREE.MeshStandardMaterial({ map: texture(name + '_diff', rep, true), normalMap: texture(name + '_nor', rep), roughnessMap: arm, aoMap: arm, roughness: 1, metalness: 0, color: tint || 0xffffff, side: THREE.DoubleSide }); };
  const std = (color, roughness, metalness, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness, metalness, side: THREE.DoubleSide }, extra || {}));
  const glass = (color, opacity) => std(color, 0.35, 0.7, { transparent: true, opacity, depthWrite: false });
  const mesh = (g, m, parent, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; if (parent) parent.add(o); return o; };
  const V2 = (p) => new THREE.Vector2(p[0], p[1]);
  const lathe = (pts, seg = 48, a0 = 0, da = Math.PI * 2) => new THREE.LatheGeometry(pts.map(V2), seg, a0, da);
  const rect = (x0, y0, x1, y1) => { const q = new THREE.Shape(); q.moveTo(x0, y0); q.lineTo(x1, y0); q.lineTo(x1, y1); q.lineTo(x0, y1); q.closePath(); return q; };

  const fieldG = new THREE.Group(), sampleG = new THREE.Group(); scene.add(fieldG, sampleG);
  const M = {
    over: rock('rock_face_03', 0.2, 0xe9e2d6), cap: rock('dark_rock_02', 0.22, 0xcfc9c2), res: rock('worn_rock_natural_01', 0.24, 0xb89b6c), base: rock('seaside_rock', 0.2, 0xc9c6bd), ground: rock('aerial_beach_01', 0.12, 0xe6d2a8),
    cement: std(0xa9a69e, 0.9, 0), steel: std(0x8d949b, 0.4, 0.9), dark: std(0x17181a, 0.6, 0.3), rubber: std(0x101113, 0.85, 0), white: std(0xdcdfe0, 0.42, 0.25), conc: std(0xb4b0a6, 0.92, 0)
  };

  // ---------- the earth ----------
  const zig = (x) => 0.13 * (2 * Math.abs((((x * 0.85) % 1) + 1) % 1 - 0.5) - 0.5);          // the torn edge where the drawing is broken
  const torn = (x0, x1, yFlat, yTorn, tornIsTop) => { const q = new THREE.Shape(), n = 26; q.moveTo(x0, yFlat); q.lineTo(x1, yFlat); for (let i = 0; i <= n; i++) { const x = x1 + (x0 - x1) * i / n; q.lineTo(x, yTorn + zig(x)); } q.closePath(); return q; };
  for (const sg of [-1, 1]) {
    const a = sg < 0 ? -XW : RH, b = sg < 0 ? -RH : XW;
    mesh(new THREE.ShapeGeometry(torn(a, b, G, YU)), M.over, fieldG, false);                    // overburden, down to the break
    mesh(new THREE.ShapeGeometry(torn(a, b, YCAP, YL)), M.cap, fieldG, false);                  // cap rock, up to the break
    mesh(new THREE.ShapeGeometry(rect(a, YRES, b, YCAP)), M.res, fieldG, false);                // the reservoir
    for (const [y0, y1, m] of [[YU, G, M.over], [YCAP, YL, M.cap], [YRES, YCAP, M.res], [YB, YRES, M.base]]) { const g = new THREE.PlaneGeometry(ZD, y1 - y0); g.rotateY(sg * Math.PI / 2); g.translate(sg * XW, (y0 + y1) / 2, -ZD / 2); mesh(g, m, fieldG, false); }
    const sd = new THREE.PlaneGeometry(ZF, YRES - YB); sd.rotateY(sg * Math.PI / 2); sd.translate(sg * XW, (YRES + YB) / 2, ZF / 2); mesh(sd, M.base, fieldG, false);
  }
  { const q = new THREE.Shape(), nb = YSHOE - 0.14; q.moveTo(-XW, YB); q.lineTo(XW, YB); q.lineTo(XW, YRES); q.lineTo(RH, YRES); q.lineTo(RH, nb); q.lineTo(-RH, nb); q.lineTo(-RH, YRES); q.lineTo(-XW, YRES); q.closePath(); mesh(new THREE.ShapeGeometry(q), M.base, fieldG, false);
    mesh(lathe([[0, nb], [RH, nb], [RH, YL - 0.1]], 32, Math.PI / 2, Math.PI), M.cement, fieldG, false); mesh(lathe([[RH, YU + 0.1], [RH, G]], 32, Math.PI / 2, Math.PI), M.cement, fieldG, false);   // the hole, lined with cement behind the casing
    const fl = new THREE.ShapeGeometry(rect(-XW, 0, XW, ZF)); fl.rotateX(Math.PI / 2); fl.translate(0, YRES, 0); mesh(fl, M.base, fieldG, false);        // the floor: the top of the rock under the reservoir
    const ff = new THREE.ShapeGeometry(rect(-XW, YB, XW, YRES)); ff.translate(0, 0, ZF); mesh(ff, M.base, fieldG, false);
    const gq = new THREE.Shape(); gq.moveTo(-XW, 0); gq.lineTo(-RH, 0); gq.absarc(0, 0, RH, Math.PI, 0, true); gq.lineTo(XW, 0); gq.lineTo(XW, ZD); gq.lineTo(-XW, ZD); gq.closePath(); const gg = new THREE.ShapeGeometry(gq); gg.rotateX(-Math.PI / 2); gg.translate(0, G, 0); mesh(gg, M.ground, fieldG, false); }

  // the part of the reservoir this well drains, left in front as a see-through body: radius r_e, height h
  const drainG = new THREE.Group(), rings = new THREE.Group(); fieldG.add(drainG);
  const HR = YCAP - YRES, sand = std(0xcfa868, 0.9, 0, { transparent: true, opacity: 0.2, depthWrite: false });
  { const g = new THREE.CylinderGeometry(RE, RE, HR, 80, 1, true, -Math.PI / 2, Math.PI); g.translate(0, YRES + HR / 2, 0); const m = mesh(g, sand, drainG, false); m.renderOrder = 5;
    const tp = new THREE.CircleGeometry(RE, 80, 0, Math.PI); tp.rotateX(Math.PI / 2); tp.translate(0, YCAP, 0); const t = mesh(tp, std(0xcfa868, 0.9, 0, { transparent: true, opacity: 0.14, depthWrite: false }), drainG, false); t.renderOrder = 5;
    for (const y of [YRES + 0.012, YCAP]) { const r = new THREE.TorusGeometry(RE, 0.014, 6, 80, Math.PI); r.rotateX(Math.PI / 2); r.translate(0, y, 0); rings.add(mesh(r, std(0x4a3a22, 0.8, 0), null, false)); } drainG.add(rings); }
  // the zone near the well: darker where it is damaged (s > 0), paler where it has been stimulated (s < 0)
  const zoneMat = std(0x3a2a18, 0.9, 0, { transparent: true, opacity: 0, depthWrite: false });
  { const g = new THREE.CylinderGeometry(0.95, 0.95, HR - 0.02, 48, 1, false, -Math.PI / 2, Math.PI); g.translate(0, YRES + HR / 2, 0); const m = mesh(g, zoneMat, fieldG, false); m.renderOrder = 4; }

  // ---------- moving fluid: bands that travel along a pipe ----------
  const phase = { value: 0 };
  const flowMat = (r, g, b, alpha = 1, along = false) => new THREE.ShaderMaterial({
    transparent: alpha < 1, depthWrite: alpha >= 1, uniforms: { uPhase: phase, uCol: { value: new THREE.Color(r, g, b) }, uA: { value: alpha }, uLen: { value: 1 } },
    vertexShader: 'varying float vS; varying vec3 vN; uniform float uLen; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vS = ' + (along ? 'uv.x * uLen' : 'w.y') + '; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying float vS; varying vec3 vN; uniform float uPhase, uA; uniform vec3 uCol; void main(){ float s = fract(vS * 1.15 - uPhase), k = smoothstep(0.0, 0.5, s) * smoothstep(1.0, 0.5, s); float lit = 0.7 + 0.3 * max(0.0, normalize(vN).z * 0.7 + 0.3); gl_FragColor = vec4(mix(uCol * 0.75, uCol * 1.45, k) * lit, uA); }'
  });
  const OIL = [0.20, 0.135, 0.06], GAS = [0.86, 0.88, 0.9], WAT = [0.27, 0.48, 0.66];
  // a see-through steel pipe along a path with the fluid moving inside it
  function line(pts, r, col, alpha, parent) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.08), len = curve.getLength(), seg = Math.max(24, Math.round(len * 14));
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r * 0.72, 14, false), flowMat(col[0], col[1], col[2], alpha, true)); core.material.uniforms.uLen.value = len; parent.add(core);
    const shell = mesh(new THREE.TubeGeometry(curve, seg, r, 16, false), glass(0x9aa1a8, 0.34), parent, false); shell.renderOrder = 6; return curve;
  }

  // ---------- the well ----------
  const wellG = new THREE.Group(); fieldG.add(wellG);
  { const cyl = (r, y0, y1, m, seg = 32, open = true) => { const g = new THREE.CylinderGeometry(r, r, y1 - y0, seg, 1, open); g.translate(0, (y0 + y1) / 2, 0); return g; };
    mesh(cyl(RC * 0.86, YSHOE + 0.04, YPACK - 0.11), flowMat(...OIL), wellG, false);                       // oil filling the casing below the packer
    mesh(cyl(RT * 0.8, YPACK - 0.3, G + 0.3), flowMat(...OIL), wellG, false);                              // oil going up the tubing
    const tb = mesh(cyl(RT, YPACK - 0.32, G + 0.3), glass(0xb8bec4, 0.42), wellG, false); tb.renderOrder = 6;   // tubing
    const cs = mesh(cyl(RC, YSHOE, G), glass(0x9aa1a8, 0.3), wellG, false); cs.renderOrder = 7;                 // casing
    mesh(lathe([[0, YSHOE - 0.1], [RC * 0.7, YSHOE - 0.06], [RC, YSHOE + 0.02], [RC, YSHOE + 0.1], [0, YSHOE + 0.1]], 24), M.steel, wellG);   // casing shoe
    mesh(lathe([[RT, YPACK - 0.11], [RC * 0.95, YPACK - 0.11], [RC * 0.95, YPACK + 0.11], [RT, YPACK + 0.11], [RT, YPACK - 0.11]], 32), M.rubber, wellG);   // packer
  }
  // perforations: holes shot through casing and cement into the rock
  const perfs = [];
  { const g = new THREE.ConeGeometry(0.034, 0.4, 12); g.rotateZ(-Math.PI / 2); g.translate(0.2, 0, 0);       // base at the casing, tip out in the rock
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const y = PERF0 + (PERF1 - PERF0) * i / 7, a = (i * 40 + j * 120) * Math.PI / 180; const m = mesh(g, M.dark, wellG, false); m.position.set(RC * Math.cos(a), y, RC * Math.sin(a)); m.rotation.y = -a; if (Math.sin(a) > 0.12) perfs.push({ y, a }); } }

  // ---------- oil moving through the rock to the perforations ----------
  // Radial flow of a liquid that does not compress: the rate through every cylinder round the well is the same, so the speed
  // is proportional to 1/r, and r squared falls at a steady rate. That is how each drop is moved.
  const ND = 900, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), std(0x1b1206, 0.3, 0.1), ND); drops.castShadow = false; fieldG.add(drops);
  const rnd = (a, b) => a + Math.random() * (b - a), U0 = 0.62 * 0.62;
  const D = []; for (let i = 0; i < ND; i++) { const p = perfs[i % perfs.length]; D.push({ u: rnd(U0, RE * RE), a: rnd(0.06, Math.PI - 0.06), y: rnd(YRES + 0.12, YCAP - 0.12), p }); }
  const dummy = new THREE.Object3D();

  // ---------- on the ground ----------
  const P = makeParts(THREE), surfG = new THREE.Group(); fieldG.add(surfG);
  { const tree = P.tree(); tree.scale.set(-0.6, 0.6, 0.6); tree.position.set(0, G, 0); surfG.add(tree); }
  const SX = 4.35, SY = G + 0.78, SZ = -1.25, SR = 0.55, SL = 2.3;
  line([[0.46, G + 1.116, 0], [1.2, G + 1.116, 0], [1.75, G + 1.1, -0.25], [2.3, G + 1.02, -1.0], [2.7, G + 1.0, SZ], [SX - SL / 2 - 0.12, G + 1.0, SZ]], 0.062, OIL, 1, surfG);   // flowline: the whole stream
  { // the separator: a see-through vessel in which gas, oil and water settle into three layers
    const sep = new THREE.Group(); sep.position.set(SX, SY, SZ); surfG.add(sep);
    const prof = [[0, -SL / 2 - SR * 0.5]]; for (let i = 1; i <= 10; i++) { const t = i / 10 * Math.PI / 2; prof.push([SR * Math.sin(t), -SL / 2 - SR * 0.5 * Math.cos(t)]); } for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI / 2; prof.push([SR * Math.cos(t), SL / 2 + SR * 0.5 * Math.sin(t)]); }
    const shell = mesh(lathe(prof, 48), glass(0xdfe3e6, 0.3), sep, false); shell.rotation.z = Math.PI / 2; shell.renderOrder = 8;
    const Ri = SR * 0.93, seg = (y0, y1) => { const q = new THREE.Shape(), n = 16, pts = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; pts.push([Math.sqrt(Math.max(0, Ri * Ri - y * y)), y]); } q.moveTo(pts[0][0], pts[0][1]); pts.forEach(p => q.lineTo(p[0], p[1])); for (let i = n; i >= 0; i--) q.lineTo(-pts[i][0], pts[i][1]); q.closePath(); const g = new THREE.ExtrudeGeometry(q, { depth: SL, bevelEnabled: false }); g.translate(0, 0, -SL / 2); g.rotateY(Math.PI / 2); return g; };
    mesh(seg(-Ri, -0.42 * Ri), std(0x4f86a8, 0.2, 0, { transparent: true, opacity: 0.9 }), sep, false);        // water at the bottom
    mesh(seg(-0.42 * Ri, 0.12 * Ri), std(0x2a1b0a, 0.25, 0.05), sep, false);                                  // oil floating on it; gas fills the space above
    for (const x of [-0.75, 0.75]) { const s = mesh(new THREE.BoxGeometry(0.14, 0.34, 0.9), M.steel, sep); s.position.set(x, -SR - 0.1, 0); const c = mesh(new THREE.BoxGeometry(0.3, 0.1, 1.05), M.conc, sep); c.position.set(x, -SR - 0.23, 0); }
  }
  const gasLine = line([[SX + 0.6, SY + SR - 0.03, SZ], [SX + 0.6, SY + SR + 0.5, SZ], [SX + 0.9, SY + SR + 0.75, SZ - 0.5], [SX + 2.2, SY + SR + 0.8, SZ - 1.6], [XW - 0.1, SY + SR + 0.8, SZ - 1.9]], 0.05, GAS, 0.62, surfG);
  line([[SX + SL / 2 + 0.2, SY - 0.2, SZ], [SX + SL / 2 + 0.7, SY - 0.3, SZ - 0.1], [6.55, G + 0.42, -1.75], [6.85, G + 0.42, -1.85]], 0.05, OIL, 1, surfG);
  line([[SX - 0.55, SY - SR + 0.03, SZ], [SX - 0.55, G + 0.1, SZ], [SX - 0.55, G + 0.09, -0.75], [SX - 0.55, G + 0.09, -0.42], [SX - 0.55, G - 0.25, -0.3]], 0.045, WAT, 0.95, surfG);
  { const tank = P.tank(); tank.scale.setScalar(0.72); tank.position.set(7.95, G, -1.95); surfG.add(tank); const wh = mesh(lathe([[0, 0], [0.16, 0], [0.16, 0.05], [0.09, 0.08], [0.09, 0.2], [0, 0.2]], 20), M.steel, surfG); wh.position.set(SX - 0.55, G, -0.3); }
  surfG.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });

  // ---------- a thin slice of the reservoir rock, magnified ----------
  // Grains stand on a plate; the liquid between them is a map worked out point by point: water takes the places nearest
  // to the grains (it wets them), gas the places furthest from them, oil the rest. Open area = porosity, by count of points.
  const NG = 8, SIDE = 5, CELL = SIDE / NG, grains = [];
  { let seed = 5; const rn = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) grains.push({ x: -SIDE / 2 + (i + 0.5 + (rn() - 0.5) * 0.3) * CELL, z: -SIDE / 2 + (j + 0.5 + (rn() - 0.5) * 0.3) * CELL, r: CELL * (0.5 + (rn() - 0.5) * 0.16), tint: 0.86 + rn() * 0.2, i, j }); }
  { const t = mesh(new THREE.CylinderGeometry(4.6, 4.7, 0.14, 72), std(0xd8d4ca, 0.85, 0), sampleG, false); t.position.y = -0.07;
    const pl = mesh(new THREE.BoxGeometry(SIDE + 0.3, 0.2, SIDE + 0.3), std(0x2e3238, 0.5, 0.6), sampleG); pl.position.y = 0.1; }
  const grainMesh = new THREE.InstancedMesh(lathe([[0, 0.37], [0.72, 0.37], [0.93, 0.35], [1, 0.31], [1, 0]], 36), std(0xffffff, 0.85, 0), grains.length); grainMesh.castShadow = true; grainMesh.receiveShadow = true; grainMesh.position.y = 0.2; sampleG.add(grainMesh);
  { const c = new THREE.Color(); grains.forEach((g, i) => { c.setRGB(0.69 * g.tint, 0.53 * g.tint, 0.33 * g.tint, THREE.SRGBColorSpace); grainMesh.setColorAt(i, c); }); }
  const RES = 400, cv = document.createElement('canvas'); cv.width = cv.height = RES; const ctx = cv.getContext('2d'), mapTex = new THREE.CanvasTexture(cv); mapTex.colorSpace = THREE.SRGBColorSpace;
  { const g = new THREE.PlaneGeometry(SIDE, SIDE); g.rotateX(-Math.PI / 2); const m = mesh(g, new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.12, metalness: 0 }), sampleG, false); m.position.y = 0.5; }
  // distance from a point to the nearest grain surface (negative inside a grain), for grains grown by the factor f
  const near = (x, z, f) => { const ci = clamp(Math.floor((x + SIDE / 2) / CELL), 0, NG - 1), cj = clamp(Math.floor((z + SIDE / 2) / CELL), 0, NG - 1); let d = 1e9; for (let j = Math.max(0, cj - 1); j <= Math.min(NG - 1, cj + 1); j++) for (let i = Math.max(0, ci - 1); i <= Math.min(NG - 1, ci + 1); i++) { const g = grains[j * NG + i], q = Math.hypot(x - g.x, z - g.z) - g.r * f; if (q < d) d = q; } return d; };
  const openFraction = (f, n) => { let c = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (near(-SIDE / 2 + (i + 0.5) / n * SIDE, -SIDE / 2 + (j + 0.5) / n * SIDE, f) > 0) c++; return c / (n * n); };
  const sample = { key: '', pts: { grain: new THREE.Vector3(), water: new THREE.Vector3(), oil: new THREE.Vector3(), gas: new THREE.Vector3() }, measured: 0 };
  function buildSample() {
    const key = [S.phi, S.Sw, S.Sg, S.hc].join('|'); if (key === sample.key) return; sample.key = key;
    let lo = 0.5, hi = 1.5; for (let k = 0; k < 16; k++) { const mid = (lo + hi) / 2; if (openFraction(mid, 150) > S.phi) lo = mid; else hi = mid; } const f = (lo + hi) / 2;
    const img = ctx.createImageData(RES, RES), d = new Float32Array(RES * RES), open = [];
    for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) { const v = near(-SIDE / 2 + (i + 0.5) / RES * SIDE, -SIDE / 2 + (j + 0.5) / RES * SIDE, f); d[j * RES + i] = v; if (v > 0) open.push(v); }
    open.sort(); const n = open.length, dW = n ? open[Math.min(n - 1, Math.floor(S.Sw * n))] : 0, dG = n && S.Sg > 0 ? open[Math.max(0, Math.floor((1 - S.Sg) * n) - 1)] : 1e9;
    const gasOnly = S.hc === 'gas', C = { w: [38, 122, 204], o: [34, 21, 9], g: [222, 240, 247], r: [150, 124, 84] }; let best = -1, bi = 0, wi = -1, wbest = 1e9;
    for (let k = 0; k < d.length; k++) { const v = d[k], c = v <= 0 ? C.r : v < dW ? C.w : (gasOnly || v > dG) ? C.g : C.o; img.data[4 * k] = c[0]; img.data[4 * k + 1] = c[1]; img.data[4 * k + 2] = c[2]; img.data[4 * k + 3] = 255;
      const i = k % RES, j = (k / RES) | 0, inner = i > RES * 0.3 && i < RES * 0.7 && j > RES * 0.3 && j < RES * 0.7; if (inner && v > best) { best = v; bi = k; } if (inner && v > 0 && v < dW && Math.abs(v - dW * 0.5) < wbest) { wbest = Math.abs(v - dW * 0.5); wi = k; } }
    ctx.putImageData(img, 0, 0); mapTex.needsUpdate = true; sample.measured = n / d.length;
    grains.forEach((g, i) => { dummy.position.set(g.x, 0, g.z); dummy.rotation.set(0, i * 1.7, 0); dummy.scale.set(g.r * f, 1, g.r * f); dummy.updateMatrix(); grainMesh.setMatrixAt(i, dummy.matrix); }); grainMesh.instanceMatrix.needsUpdate = true;
    const at = (k) => [-SIDE / 2 + (k % RES + 0.5) / RES * SIDE, -SIDE / 2 + (((k / RES) | 0) + 0.5) / RES * SIDE], o = at(bi), gm = grains[Math.floor(NG / 2) * NG + Math.floor(NG / 2) + 1];
    sample.pts.oil.set(o[0], 0.52, o[1]); sample.pts.gas.copy(sample.pts.oil); sample.pts.grain.set(gm.x, 0.58, gm.z); if (wi >= 0) { const w = at(wi); sample.pts.water.set(w[0], 0.52, w[1]); }
    // when gas shares the pore with oil, point the oil label at oil: a place neither nearest nor furthest from the grains
    if (!gasOnly && S.Sg > 0) { let bo = -1, bk = bi; for (let k = 0; k < d.length; k++) { const i = k % RES, j = (k / RES) | 0; if (i > RES * 0.3 && i < RES * 0.7 && j > RES * 0.3 && j < RES * 0.7 && d[k] > dW && d[k] < dG && d[k] > bo) { bo = d[k]; bk = k; } } const q = at(bk); sample.pts.oil.set(q[0], 0.52, q[1]); }
  }

  // ---------- state the page drives ----------
  let shownMode = null;
  stage.onUpdate((dt) => {
    if (shownMode !== S.mode) { shownMode = S.mode; fieldG.visible = S.mode === 'field'; sampleG.visible = S.mode === 'sample'; }
    if (S.mode === 'sample') { buildSample(); return; }
    const q = Math.max(0, S.q), vA = S.vA || 1; phase.value += 0.55 * q / 150 * dt;
    drainG.scale.set(vA, 1, vA); rings.visible = S.view !== 'well';
    const s = S.s || 0; zoneMat.opacity = s > 0 ? Math.min(0.55, 0.05 + s * 0.035) : Math.min(0.3, -s * 0.06); zoneMat.color.setHex(s > 0 ? 0x2c1f10 : 0xf3ead2);
    const UE = RE * RE * vA * vA, du = (RE * RE - U0) / (14 * 150) * q * dt;
    for (let i = 0; i < ND; i++) {
      const d = D[i]; d.u -= du; if (d.u > UE) d.u = rnd(U0, UE); if (d.u <= U0) { d.u = UE; d.a = rnd(0.06, Math.PI - 0.06); d.y = rnd(YRES + 0.12, YCAP - 0.12); }
      const r = Math.sqrt(d.u), f = clamp((1.5 - r) / 0.85, 0, 1), k = f * f * (3 - 2 * f), a = d.a + (d.p.a - d.a) * k, y = d.y + (d.p.y - d.y) * k;      // close to the well each drop turns in to a perforation
      dummy.position.set(r * Math.cos(a), y, r * Math.sin(a)); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); drops.setMatrixAt(i, dummy.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  });

  const cams = {
    system: { az: 90, el: 10, dist: 30, tx: 1.2, ty: 6.9, tz: 0 },
    reservoir: { az: 74, el: 20, dist: 16.5, tx: 0, ty: 3.3, tz: 1.3 },
    well: { az: 80, el: 12, dist: 7.6, tx: 0, ty: 3.7, tz: 0.2 },
    surface: { az: 97, el: 15, dist: 15.5, tx: 3.5, ty: 10.9, tz: -1.0 },
    sample: { az: 78, el: 62, dist: 12.5, tx: 0, ty: 0.3, tz: 0 }
  };
  const fx = (x, y, z) => { const v = new THREE.Vector3(x, y, z); return () => v; };
  const anchors = {
    reservoir: fx(-5.6, 3.4, 0), cap: fx(-5.6, 5.4, 0), base: fx(-5.6, 0.9, 0), over: fx(-5.6, 8.6, 0), brk: fx(4.2, 7.0, 0), drain: () => new THREE.Vector3(RE * (S.vA || 1) * Math.cos(0.5), YCAP, RE * (S.vA || 1) * Math.sin(0.5)),
    casing: fx(RC, 4.62, 0.02), tubing: fx(0, 8.4, 0.08), packer: fx(RC, YPACK, 0.02), perf: fx(0.55, 3.55, 0.35), cement: fx(-RH, 4.8, 0), nearwell: fx(-0.9, 3.0, 0.3), height: fx(2.6, 3.4, 0.02),
    tree: fx(0, G + 1.4, 0.2), flowline: fx(1.75, G + 1.1, -0.25), separator: fx(SX, SY + SR, SZ + 0.2), gas: fx(SX + 2.2, SY + SR + 0.8, SZ - 1.6), tank: fx(7.95, G + 1.5, -1.1), water: fx(SX - 0.55, G + 0.09, -0.6), oilout: fx(6.2, G + 0.45, -1.6),
    gasLayer: fx(SX + 0.2, SY + SR * 0.5, SZ + SR * 0.8), oilLayer: fx(SX + 0.5, SY - SR * 0.15, SZ + SR * 0.92), waterLayer: fx(SX - 0.2, SY - SR * 0.66, SZ + SR * 0.7),
    grain: () => sample.pts.grain, oil: () => sample.pts.oil, waterS: () => sample.pts.water, gasS: () => sample.pts.gas
  };
  return { stage, cams, anchors, sample, get pending() { return pending; }, YRES, YCAP, RE };
}
