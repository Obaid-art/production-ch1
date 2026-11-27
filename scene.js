/* scene.js — the petroleum production system of Chapter 1 as one 3D picture.
   A block of the earth with its front half taken away: cap rock, the reservoir, base rock; the well with its casing,
   couplings, cement, perforations, packer and tubing; and on the ground the wellhead, flowline, separator and stock tank.
   The rock this well drains is left in front as a faint body of sandstone, so the oil can be seen streaming to the well.
   A second picture is a block of the rock itself, magnified: sand grains, the water on them, the oil between them.
   The drawing is not to scale: see the foot of the page. */
import * as THREE from 'three';
import { createStage, clamp } from './kit.js?v=14';
import { makeParts } from './parts.js?v=14';

const HDR = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/equirectangular/royal_esplanade_1k.hdr';
const G = 10, YU = 7.3, YL = 6.7, YCAP = 4.6, YRES = 2.4, YB = 0.7, XW = 11.5, ZD = 4.6, ZF = 6.3, RE = 5.6;
const RC = 0.30, RH = 0.40, RT = 0.13, YSHOE = 1.9, YPACK = 5.3, PERF0 = 2.8, PERF1 = 4.25;

export function createScene(canvas, labelBox, S) {
  const stage = createStage(canvas, labelBox, { fov: 28, exposure: 1.0, drift: 0.2, hdri: HDR });
  const { scene } = stage;
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.7); sun.position.set(8, 24, 13); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 16, bottom: -4, near: 1, far: 70 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8a7a66, 0.32));

  const loader = new THREE.TextureLoader(); let pending = 0;
  const texture = (file, rep, srgb) => { pending++; const t = loader.load('tex/' + file + '.jpg', () => { pending--; stage.draw(); }, undefined, () => { pending--; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const rock = (name, rep, tint, extra) => { const arm = texture(name + '_arm', rep); return new THREE.MeshStandardMaterial(Object.assign({ map: texture(name + '_diff', rep, true), normalMap: texture(name + '_nor', rep), roughnessMap: arm, aoMap: arm, roughness: 1, metalness: 0, color: tint || 0xffffff, side: THREE.DoubleSide }, extra || {})); };
  const std = (color, roughness, metalness, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness, metalness, side: THREE.DoubleSide }, extra || {}));
  const mesh = (g, m, parent, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; if (parent) parent.add(o); return o; };
  const V2 = (p) => new THREE.Vector2(p[0], p[1]);
  // a turned shape with sharp edges: every inner point is doubled, so each face keeps its own normal
  const lathe = (pts, seg = 48, a0 = 0, da = Math.PI * 2, sharp = true) => { const q = []; pts.forEach((p, i) => { q.push(V2(p)); if (sharp && i > 0 && i < pts.length - 1) q.push(V2(p)); }); return new THREE.LatheGeometry(q, seg, a0, da); };
  const rect = (x0, y0, x1, y1) => { const q = new THREE.Shape(); q.moveTo(x0, y0); q.lineTo(x1, y0); q.lineTo(x1, y1); q.lineTo(x0, y1); q.closePath(); return q; };
  const tube = (r, y0, y1, seg = 40) => { const g = new THREE.CylinderGeometry(r, r, y1 - y0, seg, 1, true); g.translate(0, (y0 + y1) / 2, 0); return g; };

  const fieldG = new THREE.Group(), sampleG = new THREE.Group(); scene.add(fieldG, sampleG);
  const M = {
    over: rock('rock_face_03', 0.2, 0xe9e2d6), cap: rock('dark_rock_02', 0.22, 0xcfc9c2), res: rock('worn_rock_natural_01', 0.24, 0xb0905c), base: rock('seaside_rock', 0.2, 0xd6d2c8), ground: rock('aerial_beach_01', 0.11, 0xe6d2a8),
    cement: std(0xa9a69e, 0.95, 0), steel: std(0x8d949b, 0.36, 0.92), bright: std(0xc9ced3, 0.22, 1.0), dark: std(0x121315, 0.6, 0.3), rubber: std(0x0c0d0e, 0.8, 0), conc: std(0xb4b0a6, 0.92, 0)
  };
  // worn steel for the pipes, drawn see-through so the oil inside can be watched
  const pipeTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'); c.fillStyle = '#8f959c'; c.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 420; k++) { const x = Math.random() * 512, y = Math.random() * 512, l = 20 + Math.random() * 120, g = 105 + Math.random() * 75; c.strokeStyle = `rgba(${g},${g + 3},${g + 8},${0.1 + Math.random() * 0.2})`; c.lineWidth = 0.6 + Math.random() * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - 0.5) * 6, y + l); c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const xray = (opacity) => new THREE.MeshStandardMaterial({ map: pipeTex, roughness: 0.4, metalness: 0.85, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

  // ---------- the earth ----------
  const zig = (x) => 0.13 * (2 * Math.abs((((x * 0.85) % 1) + 1) % 1 - 0.5) - 0.5);          // the torn edge where the drawing is broken
  const torn = (x0, x1, yFlat, yTorn) => { const q = new THREE.Shape(), n = 26; q.moveTo(x0, yFlat); q.lineTo(x1, yFlat); for (let i = 0; i <= n; i++) { const x = x1 + (x0 - x1) * i / n; q.lineTo(x, yTorn + zig(x)); } q.closePath(); return q; };
  for (const sg of [-1, 1]) {
    const a = sg < 0 ? -XW : RH, b = sg < 0 ? -RH : XW;
    mesh(new THREE.ShapeGeometry(torn(a, b, G, YU)), M.over, fieldG, false);
    mesh(new THREE.ShapeGeometry(torn(a, b, YCAP, YL)), M.cap, fieldG, false);
    mesh(new THREE.ShapeGeometry(rect(a, YRES, b, YCAP)), M.res, fieldG, false);
    for (const [y0, y1, m] of [[YU, G, M.over], [YCAP, YL, M.cap], [YRES, YCAP, M.res], [YB, YRES, M.base]]) { const g = new THREE.PlaneGeometry(ZD, y1 - y0); g.rotateY(sg * Math.PI / 2); g.translate(sg * XW, (y0 + y1) / 2, -ZD / 2); mesh(g, m, fieldG, false); }
    const sd = new THREE.PlaneGeometry(ZF, YRES - YB); sd.rotateY(sg * Math.PI / 2); sd.translate(sg * XW, (YRES + YB) / 2, ZF / 2); mesh(sd, M.base, fieldG, false);
    for (const [y0, y1] of [[YSHOE, YL - 0.08], [YU + 0.08, G]]) { const c = new THREE.PlaneGeometry(RH - RC, y1 - y0); c.translate(sg * (RH + RC) / 2, (y0 + y1) / 2, 0.003); mesh(c, M.cement, fieldG, false); }   // the cement sheath, where the cut passes through it
  }
  { const q = new THREE.Shape(), nb = YSHOE - 0.2; q.moveTo(-XW, YB); q.lineTo(XW, YB); q.lineTo(XW, YRES); q.lineTo(RH, YRES); q.lineTo(RH, nb); q.lineTo(-RH, nb); q.lineTo(-RH, YRES); q.lineTo(-XW, YRES); q.closePath(); mesh(new THREE.ShapeGeometry(q), M.base, fieldG, false);
    mesh(lathe([[0, nb], [RH, nb], [RH, YL - 0.08]], 40, Math.PI / 2, Math.PI), M.cement, fieldG, false); mesh(lathe([[RH, YU + 0.08], [RH, G]], 40, Math.PI / 2, Math.PI), M.cement, fieldG, false);
    const fl = new THREE.ShapeGeometry(rect(-XW, 0, XW, ZF)); fl.rotateX(Math.PI / 2); fl.translate(0, YRES, 0); mesh(fl, M.base, fieldG, false);        // the floor: the top of the rock under the reservoir
    const ff = new THREE.ShapeGeometry(rect(-XW, YB, XW, YRES)); ff.translate(0, 0, ZF); mesh(ff, M.base, fieldG, false);
    const gq = new THREE.Shape(); gq.moveTo(-XW, 0); gq.lineTo(-RH, 0); gq.absarc(0, 0, RH, Math.PI, 0, true); gq.lineTo(XW, 0); gq.lineTo(XW, ZD); gq.lineTo(-XW, ZD); gq.closePath(); const gg = new THREE.ShapeGeometry(gq); gg.rotateX(-Math.PI / 2); gg.translate(0, G, 0); mesh(gg, M.ground, fieldG, false); }

  // the rock this well drains, left in front as a faint body of the same sandstone: radius r_e, height h
  const drainG = new THREE.Group(), rings = new THREE.Group(); fieldG.add(drainG);
  const HR = YCAP - YRES, ghost = rock('worn_rock_natural_01', 0.5, 0xd9b877, { transparent: true, opacity: 0.2, depthWrite: false });
  { const g = new THREE.CylinderGeometry(RE, RE, HR, 96, 1, true, -Math.PI / 2, Math.PI); g.translate(0, YRES + HR / 2, 0); const m = mesh(g, ghost, drainG, false); m.renderOrder = 5;
    const tp = new THREE.CircleGeometry(RE, 96, 0, Math.PI); tp.rotateX(Math.PI / 2); tp.translate(0, YCAP, 0); const t = mesh(tp, ghost, drainG, false); t.renderOrder = 5;
    for (const y of [YRES + 0.012, YCAP]) { const r = new THREE.TorusGeometry(RE, 0.016, 6, 96, Math.PI); r.rotateX(Math.PI / 2); r.translate(0, y, 0); rings.add(mesh(r, std(0x4a3a22, 0.8, 0), null, false)); } drainG.add(rings); }
  // the zone near the well: darker where it is damaged (s > 0), paler where it has been stimulated (s < 0)
  const zoneMat = std(0x3a2a18, 0.9, 0, { transparent: true, opacity: 0, depthWrite: false });
  { const g = new THREE.CylinderGeometry(1.5, 1.5, HR - 0.02, 56, 1, false, -Math.PI / 2, Math.PI); g.translate(0, YRES + HR / 2, 0); const m = mesh(g, zoneMat, fieldG, false); m.renderOrder = 4; }

  // ---------- moving oil: bands that travel along a pipe ----------
  const phase = { value: 0 };
  const flowMat = (r, g, b, alpha = 1, along = false) => new THREE.ShaderMaterial({
    transparent: alpha < 1, depthWrite: alpha >= 1, uniforms: { uPhase: phase, uCol: { value: new THREE.Color(r, g, b) }, uA: { value: alpha }, uLen: { value: 1 } },
    vertexShader: 'varying float vS; varying vec3 vN; uniform float uLen; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vS = ' + (along ? 'uv.x * uLen' : 'w.y') + '; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying float vS; varying vec3 vN; uniform float uPhase, uA; uniform vec3 uCol; void main(){ float s = fract(vS * 0.9 - uPhase), k = smoothstep(0.0, 0.5, s) * smoothstep(1.0, 0.5, s); vec3 n = normalize(vN); float lit = 0.62 + 0.38 * max(0.0, n.z * 0.7 + n.y * 0.25 + 0.3), spec = pow(max(0.0, n.z * 0.82 + n.y * 0.5), 18.0) * 0.5; gl_FragColor = vec4(mix(uCol * 0.7, uCol * 1.5, k) * lit + spec, uA); }'
  });
  const OIL = [0.19, 0.125, 0.055], WAT = [0.24, 0.46, 0.68];
  function line(pts, r, col, alpha, parent) {   // a see-through steel pipe along a path, with the fluid moving inside it and a flange at each end
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.06), len = curve.getLength(), seg = Math.max(24, Math.round(len * 14));
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r * 0.74, 14, false), flowMat(col[0], col[1], col[2], alpha, true)); core.material.uniforms.uLen.value = len; parent.add(core);
    const shell = mesh(new THREE.TubeGeometry(curve, seg, r, 18, false), xray(0.4), parent, false); shell.renderOrder = 6;
    for (const t of [0.001, 0.999]) { const p = curve.getPointAt(t), d = curve.getTangentAt(t), f = mesh(new THREE.CylinderGeometry(r * 1.75, r * 1.75, r * 0.7, 20), M.steel, parent); f.position.copy(p); f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); }
  }

  // ---------- the well ----------
  const wellG = new THREE.Group(); fieldG.add(wellG);
  mesh(tube(RC * 0.9, YSHOE + 0.06, YPACK - 0.42), flowMat(...OIL), wellG, false);                                   // oil filling the casing below the packer
  mesh(tube(RT * 0.8, YPACK - 0.7, G + 0.4), flowMat(...OIL), wellG, false);                                         // oil going up the tubing
  { const tb = mesh(tube(RT, YPACK - 0.72, G + 0.4, 28), xray(0.46), wellG, false); tb.renderOrder = 6; const cs = mesh(tube(RC, YSHOE, G), xray(0.33), wellG, false); cs.renderOrder = 7; }
  for (const y of [2.35, 4.75, 7.0, 8.9]) mesh(lathe([[RC, y - 0.13], [RC + 0.035, y - 0.11], [RC + 0.035, y + 0.11], [RC, y + 0.13]], 40), M.steel, wellG);            // casing couplings
  for (const y of [6.1, 7.6, 9.1]) mesh(lathe([[RT, y - 0.1], [RT + 0.03, y - 0.085], [RT + 0.03, y + 0.085], [RT, y + 0.1]], 28), M.bright, wellG);                   // tubing couplings
  mesh(lathe([[0, YSHOE - 0.16], [RC * 0.55, YSHOE - 0.12], [RC, YSHOE], [RC, YSHOE + 0.12], [0, YSHOE + 0.12]], 32), M.steel, wellG);                                // casing shoe
  { // the packer: a steel body gripping the casing with slips, and three rubber rings squeezed out to seal against it
    const y = YPACK; mesh(lathe([[RT, y - 0.42], [RC * 0.62, y - 0.42], [RC * 0.62, y - 0.3], [RC * 0.5, y - 0.3], [RC * 0.5, y + 0.3], [RC * 0.62, y + 0.3], [RC * 0.62, y + 0.44], [RT, y + 0.44]], 36), M.steel, wellG);
    for (const d of [-0.19, 0, 0.19]) mesh(lathe([[RC * 0.5, y + d - 0.075], [RC * 0.93, y + d - 0.075], [RC * 0.955, y + d], [RC * 0.93, y + d + 0.075], [RC * 0.5, y + d + 0.075]], 36, 0, Math.PI * 2, false), M.rubber, wellG);
    const slip = new THREE.BoxGeometry(0.05, 0.11, 0.07); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, s = mesh(slip, M.bright, wellG); s.position.set(RC * 0.83 * Math.cos(a), y + 0.37, RC * 0.83 * Math.sin(a)); s.rotation.y = -a; } }
  // perforations: holes shot through casing and cement, each with a tunnel on into the rock
  const perfs = [];
  { const tunnel = new THREE.ConeGeometry(0.055, 0.85, 14); tunnel.rotateZ(-Math.PI / 2); tunnel.translate(0.425, 0, 0);
    const hole = new THREE.CircleGeometry(0.052, 20), burr = new THREE.TorusGeometry(0.058, 0.012, 8, 20);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const y = PERF0 + (PERF1 - PERF0) * i / 7, a = (i * 40 + j * 120) * Math.PI / 180, g = new THREE.Group(); g.position.set(RC * Math.cos(a), y, RC * Math.sin(a)); g.rotation.y = -a; wellG.add(g);
      mesh(tunnel, M.dark, g, false); const h = mesh(hole, M.dark, g, false); h.rotation.y = Math.PI / 2; h.position.x = 0.004; const b = mesh(burr, M.bright, g, false); b.rotation.y = Math.PI / 2; b.position.x = 0.006;
      if (Math.sin(a) > 0.1) perfs.push({ y, a }); } }

  // ---------- oil streaming through the rock to the perforations ----------
  // Radial flow of a liquid that does not compress: the rate through every cylinder round the well is the same, so the speed
  // goes as 1/r, and r squared falls at a steady rate. Each streak is moved that way, and is drawn longer where it is faster.
  const NS = 900, streaks = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 5), std(0x1d1206, 0.25, 0.1, { side: THREE.FrontSide, transparent: true, opacity: 0.62, depthWrite: false }), NS); streaks.castShadow = false; fieldG.add(streaks);
  const rnd = (a, b) => a + Math.random() * (b - a), R0 = RC + 0.85, U0 = R0 * R0;
  const D = []; for (let i = 0; i < NS; i++) D.push({ u: rnd(U0, RE * RE), a: rnd(0.05, Math.PI - 0.05), y: rnd(YRES + 0.15, YCAP - 0.15), p: perfs[i % perfs.length], w: rnd(0.75, 1.25) });
  const dummy = new THREE.Object3D(), XA = new THREE.Vector3(1, 0, 0), va = new THREE.Vector3(), vb = new THREE.Vector3();
  const place = (d, r, out) => { const f = clamp((R0 + 1.6 - r) / 1.6, 0, 1), k = f * f * (3 - 2 * f), a = d.a + (d.p.a - d.a) * k, y = d.y + (d.p.y - d.y) * k; return out.set(r * Math.cos(a), y, r * Math.sin(a)); };   // close to the well each stream turns in to a perforation

  // ---------- on the ground ----------
  const P = makeParts(THREE), surfG = new THREE.Group(); fieldG.add(surfG);
  { const tree = P.tree(); tree.scale.set(-1, 1, 1); tree.position.set(0, G, 0); surfG.add(tree); }
  const SX = 5.2, SY = G + 1.1, SZ = -1.75, SR = 0.62, SL = 2.5;
  line([[0.8, G + 1.86, 0], [1.6, G + 1.86, 0], [2.3, G + 1.95, -0.45], [3.0, G + 2.35, -1.25], [3.6, G + 2.5, SZ], [SX - 1.08, G + 2.5, SZ], [SX - 1.0, G + 2.38, SZ], [SX - 1.0, SY + SR + 0.24, SZ]], 0.075, OIL, 1, surfG);   // flowline: everything the well gives, together
  { // the separator: the vessel is drawn see-through, so the three layers inside it can be seen
    const sep = P.separator(), shellGlass = std(0xe4e8ea, 0.3, 0.5, { transparent: true, opacity: 0.3, depthWrite: false }); sep.scale.set(-1, 1, 1); sep.position.set(SX, SY, SZ);
    sep.traverse(o => { if (o.isMesh && o.material === P.M.white) { o.material = shellGlass; o.castShadow = false; o.renderOrder = 8; } }); surfG.add(sep);
    const lay = new THREE.Group(); lay.position.set(SX, SY, SZ); surfG.add(lay);
    const Ri = SR * 0.94, seg = (y0, y1) => { const q = new THREE.Shape(), n = 18, pts = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; pts.push([Math.sqrt(Math.max(0, Ri * Ri - y * y)), y]); } q.moveTo(pts[0][0], pts[0][1]); pts.forEach(p => q.lineTo(p[0], p[1])); for (let i = n; i >= 0; i--) q.lineTo(-pts[i][0], pts[i][1]); q.closePath(); const g = new THREE.ExtrudeGeometry(q, { depth: SL + 0.3, bevelEnabled: false }); g.translate(0, 0, -(SL + 0.3) / 2); g.rotateY(Math.PI / 2); return g; };
    mesh(seg(-Ri, -0.42 * Ri), std(0x3f7fb0, 0.12, 0, { transparent: true, opacity: 0.92 }), lay, false);        // water at the bottom
    mesh(seg(-0.42 * Ri, 0.14 * Ri), std(0x1f1407, 0.14, 0.05), lay, false);                                    // oil floating on it; gas fills the space above
  }
  line([[SX - 0.45, SY - SR - 0.2, SZ], [SX - 0.45, G + 0.17, SZ], [SX - 0.45, G + 0.16, -0.95], [6.1, G + 0.16, -0.9], [6.9, G + 0.3, -1.5], [7.18, G + 0.42, -2.0]], 0.07, OIL, 1, surfG);        // oil, to the tank
  line([[SX + 0.2, SY - SR + 0.03, SZ], [SX + 0.2, G + 0.14, SZ], [SX + 0.2, G + 0.13, -0.8], [SX + 0.2, G + 0.13, -0.5], [SX + 0.2, G - 0.3, -0.36]], 0.06, WAT, 0.95, surfG);                    // water, back into the ground
  { const tank = P.tank(); tank.position.set(8.7, G, -2.45); surfG.add(tank); const wh = mesh(lathe([[0, 0], [0.2, 0], [0.2, 0.06], [0.11, 0.1], [0.11, 0.26], [0, 0.26]], 24), M.steel, surfG); wh.position.set(SX + 0.2, G, -0.36); }
  surfG.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });

  // ---------- a block of the reservoir rock, magnified ----------
  // Sand grains of unequal size, not quite in rows. The open space is measured by counting: of a grid of points filling the
  // block, the share that falls outside every grain. The grains are grown or shrunk together until that share is the stated
  // porosity. Water is a coat on every grain, grown the same way until the space left for oil is porosity times (1 - S_w).
  const NL = 5, CY = 2.75, half = (NL - 1) / 2, grainsAt = [];
  { let seed = 21; const rn = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < NL; i++) for (let j = 0; j < NL; j++) for (let k = 0; k < NL; k++) { const g = [i - half + (rn() - 0.5) * 0.26, j - half + (rn() - 0.5) * 0.26, k - half + (rn() - 0.5) * 0.26]; g.k = 0.88 + rn() * 0.24; g.cell = [i, j, k]; grainsAt.push(g); } }
  const NGR = 30, NPT = NGR * NGR * NGR, nd = new Float32Array(NPT * 27).fill(1e9), nk = new Float32Array(NPT * 27);
  for (let a = 0, p = 0; a < NGR; a++) for (let b = 0; b < NGR; b++) for (let c = 0; c < NGR; c++, p++) { const x = -NL / 2 + (a + 0.5) / NGR * NL, y = -NL / 2 + (b + 0.5) / NGR * NL, z = -NL / 2 + (c + 0.5) / NGR * NL, ci = Math.floor(x + NL / 2), cj = Math.floor(y + NL / 2), ck = Math.floor(z + NL / 2); let n = 0;
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (let k = ck - 1; k <= ck + 1; k++, n++) { if (i < 0 || j < 0 || k < 0 || i >= NL || j >= NL || k >= NL) continue; const g = grainsAt[(i * NL + j) * NL + k]; nd[p * 27 + n] = Math.hypot(x - g[0], y - g[1], z - g[2]); nk[p * 27 + n] = g.k; } }
  const openShare = (R) => { let open = 0; for (let p = 0; p < NPT; p++) { let inside = false; for (let n = p * 27, e = n + 27; n < e; n++) if (nd[n] < nk[n] * R) { inside = true; break; } if (!inside) open++; } return open / NPT; };
  const radiusFor = (open) => { let lo = 0.2, hi = 0.95; for (let k = 0; k < 26; k++) { const mid = (lo + hi) / 2; if (openShare(mid) > open) lo = mid; else hi = mid; } return (lo + hi) / 2; };
  // One corner of the block is sawn off, so the inside can be seen: grains in section, the water round each, the oil between.
  stage.renderer.localClippingEnabled = true;
  const CN = new THREE.Vector3(1, 0, 1).normalize(), CU = new THREE.Vector3(1, 0, -1).normalize(), COFF = 0.95, cutPlane = new THREE.Plane(CN.clone().negate(), COFF), faceRot = Math.atan2(CN.x, CN.z);
  const boxPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)];
  { const t = mesh(new THREE.CylinderGeometry(5.6, 5.7, 0.14, 72), std(0xd8d4ca, 0.85, 0), sampleG, false); t.position.y = -0.07; }
  const grainGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + 0.035 * Math.sin(3.1 * v.x + 1.3) * Math.sin(2.7 * v.y + 0.4) + 0.03 * Math.sin(4.3 * v.z + 2.1 * v.x); v.multiplyScalar(f); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })();
  const grainMat = rock('worn_rock_natural_01', 1.4, 0xffffff, { side: THREE.FrontSide, clippingPlanes: [cutPlane] }), sawnMat = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#d8b987'; c.fillRect(0, 0, 256, 256); for (let k = 0; k < 2600; k++) { const v = 150 + Math.random() * 90; c.fillStyle = `rgba(${v + 20},${v - 8},${v - 60},${0.18 + Math.random() * 0.25})`; c.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.2, 1 + Math.random() * 2.2); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }); })();   // the sawn face of a grain: pale, finely speckled
  const grainMesh = new THREE.InstancedMesh(grainGeo, grainMat, grainsAt.length); grainMesh.castShadow = true; grainMesh.receiveShadow = true; sampleG.add(grainMesh);
  const capGeo = new THREE.CircleGeometry(1, 44), capGrain = new THREE.InstancedMesh(capGeo, sawnMat, grainsAt.length), capFilm = new THREE.InstancedMesh(capGeo, new THREE.MeshStandardMaterial({ color: 0x1f7fe0, roughness: 0.08, metalness: 0, side: THREE.DoubleSide }), grainsAt.length); sampleG.add(capFilm, capGrain);
  { let seed = 9; const rn = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, c = new THREE.Color(); grainsAt.forEach((g, i) => { g.rot = [rn() * 6, rn() * 6, rn() * 6]; const t = 0.86 + rn() * 0.22; c.setRGB(0.93 * t, 0.74 * t, 0.46 * t, THREE.SRGBColorSpace); grainMesh.setColorAt(i, c); c.setRGB(0.9 + 0.1 * t, 0.88 + 0.1 * t, 0.84 + 0.12 * t, THREE.SRGBColorSpace); capGrain.setColorAt(i, c); }); }
  const filmMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 36, 24), new THREE.MeshStandardMaterial({ color: 0x1c7ee6, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false, clippingPlanes: [cutPlane] }), grainsAt.length); filmMesh.renderOrder = 2; sampleG.add(filmMesh);
  const oilMat = new THREE.MeshStandardMaterial({ color: 0x160d04, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.94, clippingPlanes: [cutPlane] }), oilBox = mesh(new THREE.BoxGeometry(1, 1, 1), oilMat, sampleG, false); oilBox.renderOrder = 1;
  const oilCutMat = new THREE.MeshStandardMaterial({ color: 0x160d04, roughness: 0.06, metalness: 0, side: THREE.DoubleSide, clippingPlanes: boxPlanes }), oilCut = mesh(new THREE.PlaneGeometry(9, 9), oilCutMat, sampleG, false); oilCut.rotation.y = faceRot; oilCut.position.set(CN.x * COFF, CY, CN.z * COFF);
  const NB = 40, bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: 0xf2f6f8, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.88 }), NB); bubbles.renderOrder = 3; sampleG.add(bubbles);
  const sample = { key: '', r: 0.6, rw: 0.62, pts: { grain: new THREE.Vector3(), water: new THREE.Vector3(), oil: new THREE.Vector3(), gas: new THREE.Vector3() } };
  const onCut = (u, v, out, lift = 0) => out.set(CN.x * (COFF + lift) + CU.x * u, CY + v, CN.z * (COFF + lift) + CU.z * u);   // a point of the sawn face, from its own two coordinates
  function buildSample() {
    const key = [S.phi, S.Sw, S.Sg, S.hc].join('|'); if (key === sample.key) return; sample.key = key;
    const R = radiusFor(S.phi), Rw = Math.max(R + 0.004, radiusFor(S.phi * (1 - S.Sw))), H = half + 0.22 * R, gasOnly = S.hc === 'gas'; sample.r = R; sample.rw = Rw; sample.open = openShare(R); sample.oil = openShare(Rw);
    let bestCap = -1, capAt = null;
    grainsAt.forEach((g, i) => { const r = g.k * R, rw = g.k * Rw;
      dummy.position.set(g[0], CY + g[1], g[2]); dummy.rotation.set(g.rot[0], g.rot[1], g.rot[2]); dummy.scale.setScalar(r); dummy.updateMatrix(); grainMesh.setMatrixAt(i, dummy.matrix);
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(rw); dummy.updateMatrix(); filmMesh.setMatrixAt(i, dummy.matrix);
      const d = g[0] * CN.x + g[2] * CN.z - COFF, rg = Math.abs(d) < r ? Math.sqrt(r * r - d * d) : 0, rf = Math.abs(d) < rw ? Math.sqrt(rw * rw - d * d) : 0;        // where the saw cut meets this grain and its coat of water
      dummy.rotation.set(0, faceRot, 0); dummy.position.set(g[0] - d * CN.x + CN.x * 0.006, CY + g[1], g[2] - d * CN.z + CN.z * 0.006); dummy.scale.setScalar(Math.max(rg, 1e-4)); dummy.updateMatrix(); capGrain.setMatrixAt(i, dummy.matrix);
      dummy.position.set(g[0] - d * CN.x + CN.x * 0.003, CY + g[1], g[2] - d * CN.z + CN.z * 0.003); dummy.scale.setScalar(Math.max(rf, 1e-4)); dummy.updateMatrix(); capFilm.setMatrixAt(i, dummy.matrix);
      const u = g[0] * CU.x + g[2] * CU.z; if (rg > bestCap && Math.abs(u) < 1.3 && Math.abs(g[1]) < 1.1) { bestCap = rg; capAt = { u, v: g[1], rg, rf }; }
    });
    for (const m of [grainMesh, filmMesh, capGrain, capFilm]) m.instanceMatrix.needsUpdate = true;
    oilBox.position.set(0, CY, 0); oilBox.scale.setScalar(2 * H); const hcCol = gasOnly ? 0xe9f1f4 : 0x160d04; oilMat.color.setHex(hcCol); oilMat.opacity = gasOnly ? 0.16 : 0.94; oilMat.depthWrite = !gasOnly; oilMat.needsUpdate = true; oilCutMat.color.setHex(gasOnly ? 0xdfeaee : 0x160d04);
    boxPlanes[0].constant = H; boxPlanes[1].constant = H; boxPlanes[2].constant = H; boxPlanes[3].constant = H; boxPlanes[4].constant = H - CY; boxPlanes[5].constant = H + CY;
    // open places on the sawn face, furthest from any grain first: gas goes there, and the labels point there
    const open = [], w = Math.sqrt(2) * H - COFF, tmpP = new THREE.Vector3();
    for (let a = -w + 0.1; a <= w - 0.1; a += 0.1) for (let b = -H + 0.15; b <= H - 0.15; b += 0.1) { onCut(a, b, tmpP); let dm = 1e9; for (const g of grainsAt) { const q = Math.hypot(tmpP.x - g[0], tmpP.y - CY - g[1], tmpP.z - g[2]) - g.k * Rw; if (q < dm) dm = q; } if (dm > 0.03) open.push([dm, a, b]); }
    open.sort((p, q) => q[0] - p[0]); const picked = []; for (const o of open) { if (picked.every(p => Math.hypot(p[1] - o[1], p[2] - o[2]) > 0.45)) picked.push(o); if (picked.length >= NB) break; }
    const nGas = !gasOnly && S.Sg > 0 ? Math.min(picked.length, Math.max(3, Math.round(picked.length * S.Sg / 0.3))) : 0;
    for (let i = 0; i < NB; i++) { const o = picked[i]; if (o && i < nGas) { onCut(o[1], o[2], dummy.position, 0.01); dummy.scale.setScalar(Math.min(o[0] * 0.95, 0.07 + 0.5 * S.Sg)); } else { dummy.position.set(0, -5, 0); dummy.scale.setScalar(1e-4); } dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); bubbles.setMatrixAt(i, dummy.matrix); }
    bubbles.instanceMatrix.needsUpdate = true; bubbles.visible = nGas > 0;
    const c = capAt || { u: 0, v: 0, rg: R, rf: Rw }; onCut(c.u, c.v, sample.pts.grain, 0.02); onCut(c.u + (c.rg + c.rf) / 2, c.v, sample.pts.water, 0.02);
    const oilAt = picked[nGas] || picked[picked.length - 1] || [0, 0, 0]; onCut(oilAt[1], oilAt[2], sample.pts.oil, 0.02); const gasAt = picked[0] || [0, 0, 0]; onCut(gasAt[1], gasAt[2], sample.pts.gas, 0.03);
  }

  // ---------- state the page drives ----------
  let shownMode = null;
  stage.onUpdate((dt) => {
    if (shownMode !== S.mode) { shownMode = S.mode; fieldG.visible = S.mode === 'field'; sampleG.visible = S.mode === 'sample'; }
    if (S.mode === 'sample') { buildSample(); return; }
    const q = Math.max(0, S.q), vA = S.vA || 1; phase.value += 0.5 * q / 150 * dt;
    drainG.scale.set(vA, 1, vA); rings.visible = S.view !== 'well';
    const s = S.s || 0; zoneMat.opacity = s > 0 ? Math.min(0.5, 0.05 + s * 0.03) : Math.min(0.3, -s * 0.06); zoneMat.color.setHex(s > 0 ? 0x2c1f10 : 0xf3ead2);
    const UE = RE * RE * vA * vA, du = (RE * RE - U0) / (16 * 150) * q * dt;
    for (let i = 0; i < NS; i++) {
      const d = D[i]; d.u -= du; if (d.u > UE) d.u = rnd(U0, Math.max(U0 + 0.1, UE)); if (d.u <= U0) { d.u = UE; d.a = rnd(0.05, Math.PI - 0.05); d.y = rnd(YRES + 0.15, YCAP - 0.15); }
      const r = Math.sqrt(d.u), len = clamp(0.42 / r, 0.06, 0.2) * (q > 0 ? 1 : 0.5); place(d, r, va); place(d, Math.max(R0 * 0.8, r - 0.12), vb); vb.sub(va).normalize();
      dummy.position.copy(va); dummy.quaternion.setFromUnitVectors(XA, vb); dummy.scale.set(len, 0.013 * d.w, 0.013 * d.w); dummy.updateMatrix(); streaks.setMatrixAt(i, dummy.matrix);
    }
    streaks.instanceMatrix.needsUpdate = true;
  });

  const cams = {
    system: { az: 90, el: 9, dist: 33, tx: 2.6, ty: 7.9, tz: 0 },
    reservoir: { az: 72, el: 22, dist: 19.5, tx: 0, ty: 3.5, tz: 1.6 },
    well: { az: 77, el: 11, dist: 10.5, tx: 0, ty: 4.0, tz: 0.3 },
    surface: { az: 100, el: 13, dist: 17.5, tx: 4.3, ty: 11.3, tz: -1.2 },
    sample: { az: 60, el: 23, dist: 14.5, tx: 0, ty: CY, tz: 0 }
  };
  const fx = (x, y, z) => { const v = new THREE.Vector3(x, y, z); return () => v; };
  const anchors = {
    reservoir: fx(-3.4, 3.5, 0), cap: fx(-3.4, 5.6, 0), base: fx(-3.4, 1.5, 0), brk: fx(5.0, 7.0, 0), drain: () => new THREE.Vector3(RE * (S.vA || 1) * Math.cos(0.5), YCAP, RE * (S.vA || 1) * Math.sin(0.5)), height: fx(3.2, 3.5, 0.02),
    casing: fx(RC, 4.75, 0.05), tubing: fx(0, 8.2, RT), packer: fx(RC * 0.9, YPACK, 0.12), perf: fx(0.75, 3.63, 0.55), cement: fx(-(RC + RH) / 2, 5.0, 0.01), nearwell: fx(-1.35, 3.1, 0.6),
    tree: fx(0.62, G + 1.86, 0.32), flowline: fx(2.3, G + 1.95, -0.45), separator: fx(SX, SY + SR, SZ + 0.2), gas: fx(SX + 1.5, SY + SR + 1.08, SZ - 0.3), tank: fx(8.7, G + 2.2, -1.2), water: fx(SX + 0.2, G + 0.13, -0.65), oilout: fx(6.1, G + 0.16, -0.9),
    gasLayer: fx(SX + 0.1, SY + SR * 0.55, SZ + SR * 0.8), oilLayer: fx(SX + 0.5, SY - SR * 0.12, SZ + SR * 0.95), waterLayer: fx(SX - 0.3, SY - SR * 0.68, SZ + SR * 0.72),
    grain: () => sample.pts.grain, oil: () => sample.pts.oil, waterS: () => sample.pts.water, gasS: () => sample.pts.gas
  };
  return { stage, cams, anchors, sample, get pending() { return pending; }, YRES, YCAP, RE };
}
