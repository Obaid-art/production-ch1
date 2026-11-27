/* app.js — a guided lesson on Chapter 1. Fatima says one short thing at a time, the picture goes to it, and only the
   part she is talking about is named. Every number comes from physics.js. Questions are for reinforcement only:
   whatever is picked, the right answer and the reason are shown. */
import * as P from './physics.js?v=14';
import { createScene } from './scene.js?v=14';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const R = String.raw, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fmt = (x, d = 0) => Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const tn = (x, d = 0) => fmt(x, d).replace(/,/g, '{,}');
const tex = (el, s, display) => { if (!el) return; if (window.katex) window.katex.render(s, el, { throwOnError: false, displayMode: !!display }); else el.textContent = s; };

// ---------- state: the well of Example 2-1 (Appendix A on 640 acres) ----------
const A = P.APP_A;
const S = { mode: 'field', view: 'system', k: P.WELL.k, mu: P.WELL.mu, s: P.WELL.s, pwf: P.WELL.pwf, pe: P.WELL.pe, acres: 640, phi: A.phi, Sw: A.Sw, Sg: 0, hc: 'oil', pres: A.pi, fluid: 'under', q: 0, vA: 1, sec: 0, beat: 0, t: 0, produced: 0, labels: [] };
const well = () => ({ ...P.WELL, k: S.k, mu: S.mu, s: S.s, pwf: S.pwf, pe: S.pe, re: P.reFromAcres(S.acres) });
const gasAt = (p) => p >= A.pb ? 0 : clamp(0.3 * (A.pb - p) / (A.pb - 500), 0.02, 0.3);          // how much gas the picture draws below the bubble point; not a computed amount
function derive() { S.q = P.rate(well()); S.vA = Math.sqrt(S.acres / 640); }
function bookValues() { Object.assign(S, { k: P.WELL.k, mu: P.WELL.mu, s: P.WELL.s, pwf: P.WELL.pwf, pe: P.WELL.pe, acres: 640, phi: A.phi, Sw: A.Sw, Sg: 0, hc: 'oil', pres: A.pi, fluid: 'under' }); }
derive();

const SC = createScene($('#gl'), $('#labels'), S), stage = SC.stage;
stage.cam.set(SC.cams.system);

// ---------- words ----------
const TERMS = {
  reservoir: ['Reservoir', 'A body of porous rock that holds oil or gas and lets it flow.'],
  porosity: ['Porosity, φ', 'The share of the rock’s volume that is open space (pores). The book gives values from over 0.3 down to less than 0.1.'],
  sw: ['Water saturation, S_w', 'The share of the pore space filled with water. The rest, 1 − S_w, holds the oil or gas.'],
  bo: ['Formation volume factor, B_o', 'Barrels of oil in the reservoir for each barrel at the surface (a stock-tank barrel, STB). It is larger than 1 because the oil underground is swollen with dissolved gas.'],
  stb: ['STB', 'Stock-tank barrel: a barrel of oil measured at the surface, at standard conditions.'],
  bubble: ['Bubble-point pressure', 'The pressure below which gas starts to come out of the oil.'],
  permeability: ['Permeability, k', 'How easily a rock lets fluid pass through it. Measured in millidarcies (md).'],
  mobility: ['Mobility', 'Permeability divided by viscosity, k/μ.'],
  skin: ['Skin effect, s', 'A number for the extra pressure loss in the zone next to the well. Positive when that zone is damaged, zero when it is as good as the rest of the rock, negative when it has been improved.'],
  drawdown: ['Drawdown', 'The pressure in the reservoir minus the flowing pressure in the well, p − p_wf. It is what drives the oil to the well.'],
  pwf: ['Flowing bottomhole pressure, p_wf', 'The pressure inside the well, at the depth of the reservoir, while the well is flowing.'],
  J: ['Productivity index, J', 'Flow rate divided by drawdown: barrels a day for each psi.'],
  casing: ['Casing', 'Steel pipe cemented into the hole. It holds the hole open and seals off the rock layers from one another.'],
  perforation: ['Perforations', 'Holes shot through the casing and the cement into the rock, so the oil can come into the well.'],
  tubing: ['Tubing', 'The narrower pipe inside the casing that carries the oil to the surface.'],
  packer: ['Packer', 'A rubber seal between the tubing and the casing, set just above the reservoir.'],
  separator: ['Separator', 'A vessel in which the stream from the well settles into gas, oil and water.'],
  lift: ['Artificial lift', 'Any way of helping the oil up when the reservoir pressure cannot lift it alone: a pump, or gas lift.'],
  gaslift: ['Gas lift', 'Gas injected into the well partway down. It makes the column of fluid lighter, so less pressure is needed to lift it.']
};
const t = (k, word) => `<span class="term" data-t="${k}">${word}</span>`;
const pop = $('#pop');
document.addEventListener('click', (e) => {
  const el = e.target.closest('.term'); if (!el) { pop.hidden = true; return; }
  const [name, text] = TERMS[el.dataset.t]; pop.innerHTML = `<b>${name}</b>${text}`; pop.hidden = false;
  const r = el.getBoundingClientRect(), w = 290; pop.style.left = clamp(r.left, 8, innerWidth - w - 8) + 'px'; pop.style.top = (r.bottom + 8 + pop.offsetHeight > innerHeight ? r.top - pop.offsetHeight - 8 : r.bottom + 8) + 'px';
});

// ---------- labels: only the ones the current line of the lesson names ----------
const fadeEls = [$('#gl'), $('#labels'), $('#lead')], L = {}, lead = $('#lead'), NS = 'http://www.w3.org/2000/svg';
const NARROW = matchMedia('(max-width: 980px)').matches;   // on a phone the names are short and may sit on any side, close to the part
function lab(key, name, sub, order, gaps, also) {
  if (NARROW) { order = (order || []).concat(['a', 'b', 'r', 'l', 'ar', 'al', 'br', 'bl']).filter((c, i, l) => l.indexOf(c) === i); gaps = [12, 26, 44, 66, 92, 124]; }
  const it = stage.label({ name, html: name + (sub ? `<small>${sub}</small>` : ''), pos: SC.anchors[key], order: order || ['r', 'l', 'ar', 'al', 'br', 'bl'], gaps: gaps || [30, 64, 104, 150, 210], alpha: () => it.a, optional: true });
  it.a = 0; it.show = () => S.labels.includes(key) && (!also || also()); it.line = document.createElementNS(NS, 'line'); it.dot = document.createElementNS(NS, 'circle');
  it.line.setAttribute('stroke', '#121A26'); it.line.setAttribute('stroke-width', '1.2'); it.dot.setAttribute('r', '3.4'); it.dot.setAttribute('fill', '#fff'); it.dot.setAttribute('stroke', '#121A26'); it.dot.setAttribute('stroke-width', '1.5');
  lead.append(it.line, it.dot); L[key] = it;
}
const LEFT = ['l', 'al', 'bl'], RIGHT = ['r', 'ar', 'br'], UP = ['a', 'ar', 'al'], DOWN = ['b', 'br', 'bl'];
lab('reservoir', 'Reservoir', 'porous rock holding the oil', DOWN, [10, 30]); lab('cap', 'Cap rock', 'tight rock that keeps the oil in', DOWN, [10, 30]); lab('base', 'Base rock', '', DOWN, [10, 30]);
lab('brk', 'Break in the drawing', 'thousands of feet are left out', RIGHT, [20, 50, 90]); lab('drain', 'What this well drains', 'out to radius r<sub>e</sub>', ['al', 'l', 'a', 'bl'], [26, 60, 100, 150]);
lab('height', 'Height h', '53 ft of reservoir', ['r', 'ar', 'br'], [30, 70]);
lab('casing', 'Casing', 'steel pipe lining the hole', RIGHT, [60, 100, 150]); lab('cement', 'Cement', 'seals the casing to the rock', LEFT, [60, 100, 150]); lab('tubing', 'Tubing', 'the oil goes up inside it', LEFT, [70, 110, 160]);
lab('packer', 'Packer', 'seals tubing to casing', RIGHT, [70, 110, 160]); lab('perf', 'Perforations', 'holes through casing and cement', ['r', 'br', 'ar'], [60, 100, 150]); lab('nearwell', 'Zone near the well', '', ['l', 'bl', 'al'], [70, 110, 160]);
lab('tree', 'Wellhead', 'valves that control the well', ['al', 'a', 'l', 'bl'], [60, 100, 150]); lab('flowline', 'Flowline', '', ['a', 'ar', 'b', 'br', 'al'], [40, 80, 120]); lab('separator', 'Separator', '', ['a', 'ar', 'al'], [50, 90, 130]);
lab('gasLayer', 'Gas', 'on top', ['a', 'al', 'ar'], [70, 110, 150]); lab('oilLayer', 'Oil', 'in the middle', ['b', 'br', 'r'], [90, 130, 170]); lab('waterLayer', 'Water', 'at the bottom', ['bl', 'b', 'l'], [90, 130, 170]);
lab('gas', 'Gas line', '', ['a', 'ar', 'al'], [30, 60]); lab('oilout', 'Oil, to the tank', '', ['b', 'br', 'bl'], [50, 90]); lab('water', 'Water', 'put back into the ground', ['b', 'bl', 'l'], [50, 90, 130]); lab('tank', 'Stock tank', '', ['al', 'l', 'a'], [50, 90, 130]);
lab('grain', 'Grain of sand', 'cut through', ['l', 'al', 'bl'], [120, 170, 230]); lab('oil', 'Oil', 'in the space between grains', ['b', 'br', 'bl'], [110, 160, 220], () => S.hc === 'oil');
lab('waterS', 'Water', 'a coat on every grain', ['r', 'ar', 'br'], [130, 180, 240]); lab('gasS', 'Gas', '', ['a', 'ar', 'al'], [120, 170, 230], () => S.hc === 'gas' || S.Sg > 0);
stage.keepouts(() => { const fr = $('#labels').getBoundingClientRect(), out = []; $$('.bar > *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width) out.push({ x0: r.left - fr.left, y0: r.top - fr.top, x1: r.right - fr.left, y1: r.bottom - fr.top }); }); return out; });
let lastKey = '', lastChip = '';
stage.onUpdate((dt) => {
  for (const k in L) {
    const it = L[k], want = it.show() ? 1 : 0; it.a = clamp(it.a + Math.sign(want - it.a) * dt * 1.6, 0, 1);
    const vis = it.rect && it.a > 0.25, p = vis ? stage.project(it.pos()) : null;
    if (!p) { it.line.style.opacity = it.dot.style.opacity = 0; continue; }
    const r = it.rect, x = clamp(p.x, r.x0, r.x1), y = clamp(p.y, r.y0, r.y1);
    it.line.setAttribute('x1', p.x); it.line.setAttribute('y1', p.y); it.line.setAttribute('x2', x); it.line.setAttribute('y2', y); it.dot.setAttribute('cx', p.x); it.dot.setAttribute('cy', p.y);
    it.line.style.opacity = it.dot.style.opacity = it.a;
  }
  if (S.mode === 'field') { const dd = dt * 0.25; S.t += dd; S.produced += S.q * dd; }                     // the picture runs a quarter of a day each second
  const chip = S.mode === 'field' ? `<b>${fmt(S.q)} STB/d</b> · day ${fmt(S.t, 1)} · ${fmt(S.produced)} STB produced` : 'A block of the reservoir rock, magnified';
  if (chip !== lastChip) { lastChip = chip; $('#chip').innerHTML = chip; }
  if (SC.sample.key !== lastKey) { lastKey = SC.sample.key; painters.forEach(f => f()); }
});

// ---------- views ----------
const VIEW = { system: { mode: 'field', name: 'Whole system' }, reservoir: { mode: 'field', name: 'Reservoir' }, well: { mode: 'field', name: 'At the well' }, surface: { mode: 'field', name: 'Surface' }, sample: { mode: 'sample', name: 'Rock, magnified' } };
$('#viewsel').innerHTML = Object.keys(VIEW).map(k => `<button data-v="${k}">${VIEW[k].name}</button>`).join('');
let fading = false;
const camFor = (name) => { const c = Object.assign({}, SC.cams[name]), asp = stage.camera.aspect; if (asp < 1.25) c.dist *= Math.min(1.9, 1.25 / asp); return c; };   // a narrow screen stands further back
const paintSel = () => $$('#viewsel button').forEach(b => b.classList.toggle('on', b.dataset.v === S.view));
function applyView(jump, dur) { const v = VIEW[S.view]; S.mode = v.mode; paintSel(); if (jump) stage.cam.set(camFor(S.view)); else stage.cam.to(camFor(S.view), dur); stage.setLimits(v.mode === 'field' ? [45, 135] : null, v.mode === 'field' ? 60 : 85); }
function setView(name, dur = 2.6) {
  S.view = name; paintSel(); if (fading) return;
  if (VIEW[name].mode === S.mode) return applyView(false, dur);
  fading = true; fadeEls.forEach(e => e.style.opacity = 0);
  setTimeout(() => { applyView(true); fadeEls.forEach(e => e.style.opacity = 1); fading = false; }, 470);
}
$('#viewsel').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setView(b.dataset.v); });

// ---------- the pieces a line of the lesson can put on the panel ----------
let binders = [], painters = [], uid = 0;
const add = (html, bind) => { if (bind) binders.push(bind); return html; };
function refresh() { derive(); S.Sg = S.fluid === 'pressure' ? gasAt(S.pres) : S.Sg; painters.forEach(f => f()); }
const snap = (v, step) => +(Math.round(v / step) * step).toFixed(6);
const SL = {
  phi: { label: `${t('porosity', 'Porosity')}, φ`, unit: '', min: 0.1, max: 0.35, step: 0.01, dec: 2, get: () => S.phi, set: v => S.phi = v },
  Sw: { label: `${t('sw', 'Water saturation')}, S<sub>w</sub>`, unit: '', min: 0.1, max: 0.6, step: 0.01, dec: 2, get: () => S.Sw, set: v => S.Sw = v },
  acres: { label: 'Area drained, A', unit: 'acres', min: 40, max: 640, step: 40, dec: 0, get: () => S.acres, set: v => S.acres = v },
  pres: { label: 'Pressure in the rock', unit: 'psi', min: 500, max: A.pi, step: 1, nudge: 50, dec: 0, get: () => S.pres, set: v => S.pres = v },
  pwf: { label: `Pressure in the well, p<sub>wf</sub>`, unit: 'psi', min: A.pb, max: P.WELL.pe, step: 1, nudge: 25, dec: 0, get: () => S.pwf, set: v => S.pwf = v },
  k: { label: `${t('permeability', 'Permeability')}, k`, unit: 'md', min: 1, max: 50, step: 0.1, nudge: 1, dec: 1, get: () => S.k, set: v => S.k = v },
  mu: { label: 'Viscosity, μ', unit: 'cp', min: 0.5, max: 5, step: 0.01, nudge: 0.1, dec: 2, get: () => S.mu, set: v => S.mu = v },
  s: { label: `${t('skin', 'Skin effect')}, s`, unit: '', min: -5, max: 20, step: 0.1, nudge: 1, dec: 1, get: () => S.s, set: v => S.s = v }
};
const wSlider = (key) => { const o = SL[key]; return add(`<div class="ctl" data-id="${key}"><div class="hd"><span>${o.label}</span><b></b></div><div class="sr"><button class="ng" data-d="-1" aria-label="less">−</button><input type="range" min="${o.min}" max="${o.max}" step="${o.step}" aria-label="${key}"><button class="ng" data-d="1" aria-label="more">+</button></div></div>`, () => {
  const box = $(`.ctl[data-id="${key}"]`), inp = $('input', box), out = $('.hd b', box);
  inp.addEventListener('input', () => { o.set(+inp.value); refresh(); });
  $$('.ng', box).forEach(b => b.addEventListener('click', () => { o.set(clamp(snap(o.get() + b.dataset.d * (o.nudge || o.step), o.step), o.min, o.max)); refresh(); }));
  painters.push(() => { inp.value = o.get(); out.textContent = fmt(o.get(), o.dec) + (o.unit ? ' ' + o.unit : ''); });
}); };
const wFact = (label, val, note) => { const id = 'f' + (uid++); return add(`<div class="fact"><div class="lab">${label}</div><div class="big" id="${id}"></div>${note ? `<div class="note" id="${id}n" style="margin:6px 0 0"></div>` : ''}</div>`, () => painters.push(() => { $('#' + id).innerHTML = val(); if (note) $('#' + id + 'n').innerHTML = note(); })); };
const wEq = (fn) => { const id = 'e' + (uid++); return add(`<div class="eqbox" id="${id}"></div>`, () => painters.push(() => tex($('#' + id), fn(), true))); };
const wNote = (html) => `<p class="note">${html}</p>`;
const wReset = () => add(`<div class="row"><button class="btn ghost" id="rs">Back to the book’s values</button></div>`, () => $('#rs').addEventListener('click', () => { const f = S.fluid; bookValues(); S.fluid = f; refresh(); }));
const wChart = (draw) => { const id = 'c' + (uid++); return add(`<svg class="chart" id="${id}" style="aspect-ratio: 400 / 215"></svg>`, () => painters.push(() => draw($('#' + id)))); };
// a reinforcement question: whatever is picked, the right answer and the reason are shown
const wQuiz = (q, opts) => { const id = 'q' + (uid++); return add(`<div class="quiz" id="${id}"><div class="qq">${q}</div>${opts.map((o, i) => `<button class="opt" data-i="${i}">${o[0]}</button>`).join('')}<div class="why"></div></div>`, () => {
  const box = $('#' + id), right = opts.findIndex(o => o[1]);
  $$('.opt', box).forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i; $$('.opt', box).forEach((x, j) => { x.disabled = true; x.classList.toggle('right', j === right); x.classList.toggle('wrong', j === i && i !== right); });
    $('.why', box).innerHTML = i === right ? `<b>Yes.</b>${opts[right][2]}` : `<b>Not that one.</b>${opts[i][2]}<br><br><b>The right answer: ${opts[right][0]}</b>${opts[right][2]}`; }));
}); };

// ---------- charts ----------
const AX = '#121A26';
function profileChart(svg) {   // pressure in the rock against distance from the well, distance on a tenfold scale
  const w = well(), q = S.q, W = 400, H = 215, l = 58, r = 14, tp = 20, b = 36, lx0 = Math.log10(w.rw), lx1 = Math.log10(w.re), y0 = Math.floor(Math.min(w.pwf, 4500) / 500) * 500, y1 = 6000;
  const X = x => l + (Math.log10(x) - lx0) / (lx1 - lx0) * (W - l - r), Y = p => H - b - clamp((p - y0) / (y1 - y0), 0, 1) * (H - b - tp), per = P.perLn(q, w);
  let s = ''; for (let i = 0; i <= 3; i++) { const y = y0 + (y1 - y0) * i / 3; s += `<line x1="${l}" y1="${Y(y)}" x2="${W - r}" y2="${Y(y)}" stroke="#DAD5C9"/><text x="${l - 6}" y="${Y(y) + 4}" text-anchor="end" font-size="12.5" fill="${AX}">${fmt(y)}</text>`; }
  [1, 10, 100, 1000].filter(x => x < w.re).forEach(x => { s += `<line x1="${X(x)}" y1="${tp}" x2="${X(x)}" y2="${H - b}" stroke="#DAD5C9"/><text x="${X(x)}" y="${H - b + 15}" text-anchor="middle" font-size="12.5" fill="${AX}">${fmt(x)}</text>`; });
  s += `<text x="${X(w.rw)}" y="${H - b + 15}" text-anchor="middle" font-size="12.5" fill="${AX}">well</text><text x="${(l + W - r) / 2}" y="${H - 4}" text-anchor="middle" font-size="12.5" fill="${AX}">distance from the well, ft (each step is ten times further)</text><text x="${l}" y="12" font-size="12.5" fill="${AX}">pressure in the rock, psi</text>`;
  const r0 = w.s < 0 ? Math.min(w.re, w.rw * Math.exp(-w.s)) : w.rw, pts = [];
  for (let i = 0; i <= 60; i++) { const x = Math.pow(10, Math.log10(r0) + (lx1 - Math.log10(r0)) * i / 60); pts.push([x, P.pAt(x, q, w)]); }
  if (w.s > 0) s += `<line x1="${X(w.rw)}" y1="${Y(w.pwf)}" x2="${X(w.rw)}" y2="${Y(w.pwf + per * w.s)}" stroke="#B3261E" stroke-width="4"/><text x="${X(w.rw) + 8}" y="${(Y(w.pwf) + Y(w.pwf + per * w.s)) / 2 + 4}" font-size="12.5" font-weight="700" fill="#B3261E">skin: ${fmt(per * w.s)} psi</text>`;
  if (w.s < 0) s += `<line x1="${X(w.rw)}" y1="${Y(w.pwf)}" x2="${X(r0)}" y2="${Y(w.pwf)}" stroke="#2E7D5B" stroke-width="3"/>`;
  s += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="#0047BA" stroke-width="2.4"/>`;
  [1, 10, 100, 1000].filter(x => x < w.re && x > r0).forEach(x => { s += `<circle cx="${X(x)}" cy="${Y(P.pAt(x, q, w))}" r="4.5" fill="#fff" stroke="${AX}" stroke-width="1.8"/>`; });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}
function iprChart(svg) {   // what the reservoir delivers: rate against the pressure in the well
  const w = well(), book = { ...P.WELL }, W = 400, H = 215, l = 58, r = 14, tp = 20, b = 36, qb = P.J(w) * (w.pe - A.pb), xmax = Math.max(600, Math.ceil(qb / 200) * 200), y1 = 6000;
  const X = q => l + clamp(q / xmax, 0, 1) * (W - l - r), Y = p => H - b - p / y1 * (H - b - tp);
  let s = `<rect x="${l}" y="${Y(A.pb)}" width="${W - l - r}" height="${Y(0) - Y(A.pb)}" fill="#B7791F" opacity="0.12"/><text x="${W - r - 4}" y="${Y(A.pb) + 16}" text-anchor="end" font-size="12" fill="${AX}">below the bubble point: Chapter 3</text>`;
  for (let i = 0; i <= 3; i++) { const y = y1 * i / 3; s += `<line x1="${l}" y1="${Y(y)}" x2="${W - r}" y2="${Y(y)}" stroke="#DAD5C9"/><text x="${l - 6}" y="${Y(y) + 4}" text-anchor="end" font-size="12.5" fill="${AX}">${fmt(y)}</text>`; }
  for (let i = 0; i <= 4; i++) { const x = xmax * i / 4; s += `<text x="${X(x)}" y="${H - b + 15}" text-anchor="middle" font-size="12.5" fill="${AX}">${fmt(x)}</text>`; }
  s += `<text x="${(l + W - r) / 2}" y="${H - 4}" text-anchor="middle" font-size="12.5" fill="${AX}">rate q, STB/d</text><text x="${l}" y="12" font-size="12.5" fill="${AX}">pressure in the well, psi</text>`;
  s += `<line x1="${X(0)}" y1="${Y(book.pe)}" x2="${X(P.J(book) * (book.pe - A.pb))}" y2="${Y(A.pb)}" stroke="#5B6470" stroke-width="1.6" stroke-dasharray="5 4"/>`;
  s += `<line x1="${X(0)}" y1="${Y(w.pe)}" x2="${X(qb)}" y2="${Y(A.pb)}" stroke="#0047BA" stroke-width="2.6"/>`;
  s += `<line x1="${X(S.q)}" y1="${Y(w.pwf)}" x2="${X(S.q)}" y2="${H - b}" stroke="${AX}" stroke-dasharray="2 3"/><line x1="${l}" y1="${Y(w.pwf)}" x2="${X(S.q)}" y2="${Y(w.pwf)}" stroke="${AX}" stroke-dasharray="2 3"/><circle cx="${X(S.q)}" cy="${Y(w.pwf)}" r="5.5" fill="#fff" stroke="${AX}" stroke-width="2"/>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}
function phaseChart(svg) {   // redrawn after Fig. 1-3: a guide to the regions, not a chart to read values from
  const W = 400, H = 235, l = 54, r = 12, tp = 16, b = 36, X = T => l + T / 350 * (W - l - r), Y = p => H - b - (p - 500) / 3500 * (H - b - tp);
  const bub = [[0, 1950], [40, 2250], [80, 2520], [125, 2700]], dew = [[125, 2700], [170, 2620], [210, 2350], [240, 2000], [250, 1800], [245, 1400], [232, 1000], [215, 500]];
  const path = a => a.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
  let s = `<path d="${path(bub.concat(dew.slice(1)))} L ${X(0)} ${Y(500)} Z" fill="#0047BA" opacity="0.08"/>`;
  for (const p of [500, 2000, 4000]) s += `<text x="${l - 6}" y="${Y(p) + 4}" text-anchor="end" font-size="12.5" fill="${AX}">${fmt(p)}</text>`; for (const T of [0, 100, 200, 300]) s += `<text x="${X(T)}" y="${H - b + 15}" text-anchor="middle" font-size="12.5" fill="${AX}">${T}</text>`;
  s += `<line x1="${l}" y1="${tp}" x2="${l}" y2="${H - b}" stroke="${AX}"/><line x1="${l}" y1="${H - b}" x2="${W - r}" y2="${H - b}" stroke="${AX}"/><text x="${(l + W - r) / 2}" y="${H - 4}" text-anchor="middle" font-size="12.5" fill="${AX}">reservoir temperature, °F</text><text x="${l}" y="11" font-size="12.5" fill="${AX}">pressure, psia</text>`;
  s += `<path d="${path(bub)}" fill="none" stroke="#0047BA" stroke-width="2.6"/><path d="${path(dew)}" fill="none" stroke="#B7791F" stroke-width="2.6"/><circle cx="${X(125)}" cy="${Y(2700)}" r="4.5" fill="${AX}"/><circle cx="${X(250)}" cy="${Y(1800)}" r="4.5" fill="${AX}"/>`;
  s += `<text x="${X(4)}" y="${Y(2560)}" font-size="12" font-weight="700" fill="#0047BA">bubble point</text><text x="${X(232)}" y="${Y(2530)}" font-size="12" font-weight="700" fill="#8A5A12">dew point</text><text x="${X(125)}" y="${Y(2700) - 9}" font-size="12" text-anchor="middle" fill="${AX}">critical point</text><text x="${X(250) + 8}" y="${Y(1800) + 4}" font-size="12" fill="${AX}">cricondentherm</text><text x="${X(112)}" y="${Y(900)}" font-size="12.5" text-anchor="middle" fill="${AX}">gas and liquid together</text>`;
  const pts = { under: [60, 3500, 'undersaturated oil'], sat: [60, 1700, 'two-phase'], retro: [190, 3300, 'retrograde condensate'], lean: [305, 3000, 'lean gas'] }, key = S.fluid === 'pressure' ? null : S.fluid;
  for (const k in pts) { const [T, p, name] = pts[k], on = k === key; s += `<circle cx="${X(T)}" cy="${Y(p)}" r="${on ? 8 : 4.5}" fill="${on ? '#B3261E' : '#fff'}" stroke="${AX}" stroke-width="1.6"/>${on ? `<text x="${clamp(X(T), l + 60, W - r - 62)}" y="${Y(p) - 13}" font-size="13" font-weight="700" text-anchor="middle" fill="#B3261E">${name}</text>` : ''}`; }
  if (key === 'retro') s += `<line x1="${X(190)}" y1="${Y(3300) + 9}" x2="${X(190)}" y2="${Y(2250)}" stroke="#B3261E" stroke-dasharray="4 3" stroke-width="1.6"/>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}
const setFluid = (f) => { S.fluid = f; S.hc = (f === 'retro' || f === 'lean') ? 'gas' : 'oil'; S.Sg = f === 'sat' ? 0.25 : f === 'pressure' ? gasAt(S.pres) : 0; };
const wPhase = () => wChart(phaseChart) + wNote('Redrawn after Fig. 1-3 of the book, to show the regions. Every reservoir fluid has its own diagram.');

// ---------- the lesson ----------
const e11 = P.ex11(), per0 = P.perLn(150, P.WELL);
const LESSON = [
  { name: 'The system', ref: '§1-1 and §1-2 · Fig. 1-6', beats: [
    { view: 'system', labels: [], say: 'I’m Fatima, and I look after this well. Chapter 1 follows the oil from the rock to the tank. I’ll take you the same way. Press Next.' },
    { view: 'reservoir', labels: ['reservoir', 'cap', 'base'], say: `The oil is in the ${t('reservoir', 'reservoir')}, a layer of porous rock. Tight rock above and below holds it in.` },
    { view: 'well', labels: ['casing', 'cement', 'perf'], say: `The well is lined with steel ${t('casing', 'casing')} and cement. Holes shot through both, the ${t('perforation', 'perforations')}, let the oil in.` },
    { view: 'reservoir', labels: ['drain'], say: 'The oil comes to the well through the rock, from all sides. The see-through part is the rock this one well drains.' },
    { view: 'system', labels: ['tubing', 'packer', 'brk'], say: `Inside the casing the oil goes up a narrower pipe, the ${t('tubing', 'tubing')}. A ${t('packer', 'packer')} seals the space around it.` },
    { view: 'surface', labels: ['tree', 'flowline', 'separator'], say: `At the top is the wellhead. A flowline carries everything to the ${t('separator', 'separator')}.` },
    { view: 'surface', labels: ['gasLayer', 'oilLayer', 'waterLayer'], say: 'Oil, gas and water arrive together. In the separator they settle: gas on top, oil in the middle, water at the bottom.' },
    { view: 'surface', labels: ['gas', 'oilout', 'water', 'tank'], say: 'Each leaves by its own line. The oil goes to the tank. The water is put back into the ground.' },
    { view: 'system', labels: [], say: 'Reservoir, well and surface equipment work as one system. Production engineering is getting the most out of it at a sensible cost.',
      body: () => wQuiz('In this book, where does the production engineer’s flow system end?', [
        ['At the perforations', false, ' That is where the oil enters the well. The well and the surface lines still lie ahead of it.'],
        ['At the entrance to the separator', true, ' The book studies the flow systems “from the reservoir to the entrance to the separation facility”.'],
        ['At the refinery', false, ' Transport and refining come after the system this book studies.']]) }
  ] },
  { name: 'In the rock', ref: '§1-2.1 · Eqs. 1-1 to 1-3 · Appendix A', beats: [
    { view: 'sample', labels: ['grain'], say: 'This is a small block of the reservoir rock, magnified, with one corner sawn off. It is grains of sand packed together. Drag it round.' },
    { view: 'sample', labels: ['oil'], say: `The gaps between the grains are the pores. ${t('porosity', 'Porosity')} is the share of the rock that is pore. Ours is 0.19. Change it and watch the grains.`,
      body: () => wEq(() => R`\varphi=\dfrac{V_p}{V_b}=\dfrac{\text{pore volume}}{\text{total volume}}`) + wSlider('phi') + wFact('Open space in this block, counted', () => fmt(SC.sample.open || 0, 3), () => 'Counted on a grid of 27,000 points: the share that falls outside every grain.') },
    { view: 'sample', labels: ['waterS', 'oil'], say: `Oil never has the pores to itself. Water is always there, and in most rocks it clings to the grains. Its share of the pore space is the ${t('sw', 'water saturation')}. Ours is 0.34.`,
      body: () => wSlider('Sw') + wNote('On the sawn face: the blue rim round each grain is the water. The dark liquid between is the oil.') },
    { view: 'sample', labels: [], say: 'So how much of the rock is oil? The porosity, times the part of the pores that is not water.',
      body: () => wEq(() => R`\varphi\,(1-S_w)=${fmt(S.phi, 2)}\,(1-${fmt(S.Sw, 2)})`) + wFact('Oil, as a share of the whole rock', () => fmt(S.phi * (1 - S.Sw), 3)) + wSlider('phi') + wSlider('Sw') },
    { view: 'reservoir', labels: ['drain', 'height'], say: 'Now the whole reservoir. This well drains an area A of a layer h thick. Change the area.',
      body: () => wEq(() => R`V_{HC}=A\,h\,\varphi\,(1-S_w)`) + wSlider('acres') + wFact('Oil in the rock this well drains', () => `${fmt(P.vHC(S.acres * 43560, A.h, S.phi, S.Sw) / 1e6, 1)} <small>million ft³</small>`, () => `A = ${fmt(S.acres)} acres = ${fmt(S.acres * 43560)} ft², h = 53 ft, φ = ${fmt(S.phi, 2)}, S<sub>w</sub> = ${fmt(S.Sw, 2)}`) },
    { view: 'reservoir', labels: ['drain'], say: `At the surface the same oil takes less room, because gas leaves it on the way up. Here 1.17 barrels in the reservoir make one barrel in the tank. That ratio is ${t('bo', 'B<sub>o</sub>')}.`,
      body: () => wEq(() => R`N=\dfrac{7{,}758\,A\,h\,\varphi\,(1-S_w)}{B_o}=\dfrac{7{,}758\,(${fmt(S.acres)})(53)(${fmt(S.phi, 2)})(1-${fmt(S.Sw, 2)})}{1.17}`) + wFact(`Oil in place, in ${t('stb', 'stock-tank barrels')}`, () => `${fmt(P.ooip(S.acres, A.h, S.phi, S.Sw, A.Boi) / 1e6, 1)} <small>million STB</small>`, () => 'In this equation A is in acres; 7,758 is the number of barrels in one acre-foot.') + wSlider('acres') },
    { view: 'sample', labels: [], say: 'One question before we go on.',
      body: () => wQuiz('A rock has porosity 0.20 and water saturation 0.25. What share of its whole volume is oil?', [
        ['0.05', false, ' 0.20 × 0.25 = 0.05 is the water: porosity times the water saturation.'],
        ['0.15', true, ' Porosity times the part of the pores that is not water: 0.20 × (1 − 0.25) = 0.15.'],
        ['0.75', false, ' 0.75 is the oil’s share of the pores. The pores are only 0.20 of the rock.']]) }
  ] },
  { name: 'Oil, gas or both', ref: '§1-2.1 Classification of reservoirs · Fig. 1-3', beats: [
    { view: 'sample', labels: [], set: () => setFluid('under'), say: 'What fills the pores, liquid, gas or both, depends on pressure and temperature. The book maps it on a diagram like this.', body: wPhase },
    { view: 'sample', labels: ['oil'], set: () => setFluid('under'), say: `Above the ${t('bubble', 'bubble-point')} curve everything is liquid: all the gas is dissolved in the oil. The reservoir is called undersaturated.`, body: wPhase },
    { view: 'sample', labels: ['gasS', 'oil'], set: () => setFluid('sat'), say: 'Below the curve, gas comes out of the oil, and more of it as the pressure falls. This is a saturated, or two-phase, reservoir.', body: () => wPhase() + wNote('How much gas the picture shows is not computed.') },
    { view: 'sample', labels: ['gasS'], set: () => setFluid('retro'), say: 'To the right of the critical point the fluid is gas. Up to the cricondentherm, a fall in pressure makes liquid drop out of it: a retrograde condensate reservoir.', body: wPhase },
    { view: 'sample', labels: ['gasS'], set: () => setFluid('lean'), say: 'Further right it stays gas at any pressure: a lean gas reservoir.', body: wPhase },
    { view: 'sample', labels: ['oil', 'gasS'], set: () => setFluid('pressure'), say: 'Our reservoir is at 5,651 psi and its oil has a bubble point of 1,697 psi. Lower the pressure and see when gas appears.',
      body: () => wSlider('pres') + wFact('In the pores', () => S.pres >= A.pb ? 'Oil and water <small>· no free gas</small>' : 'Oil, water and gas', () => S.pres >= A.pb ? `${fmt(S.pres - A.pb)} psi above the bubble point: undersaturated.` : `${fmt(A.pb - S.pres)} psi below the bubble point. How much gas the picture shows is not computed.`) },
    { view: 'sample', labels: [], set: () => setFluid('under'), say: 'One question.',
      body: () => wQuiz('The reservoir is at 5,651 psi. The pressure inside the well is taken down to 1,500 psi. The bubble point is 1,697 psi. What happens in the rock next to the well?', [
        ['Nothing changes: the reservoir is undersaturated', false, ' The reservoir as a whole is above the bubble point, but next to the well the pressure is close to 1,500 psi, which is below it.'],
        ['Gas comes out of the oil there', true, ' The book says so: if the flowing bottomhole pressure is below the bubble point, free gas forms, even when the reservoir pressure is above it.'],
        ['All the oil there turns to gas', false, ' Only part of the dissolved gas comes out. Oil and gas are then present together.']]) }
  ] },
  { name: 'Permeability', ref: '§1-2.2 · Eq. 1-5', beats: [
    { view: 'reservoir', labels: [], say: `Pores that join one another let the oil move. How easily it moves is the ${t('permeability', 'permeability')}, k. In our rock it is 8.2 md.` },
    { view: 'reservoir', labels: [], say: `Darcy found that the flow is proportional to the pressure difference. Lower the ${t('pwf', 'pressure in the well')} and watch the oil.`,
      body: () => wEq(() => R`u\ \propto\ k\,\Delta p`) + wSlider('pwf') + wFact('Pressure difference, and what it gives', () => `${fmt(S.pe - S.pwf)} <small>psi</small> → ${fmt(S.q)} <small>STB/d</small>`) },
    { view: 'reservoir', labels: [], say: 'It is proportional to the permeability too. Twice as permeable, twice the oil, for the same pressures.',
      body: () => wSlider('k') + wFact('Rate', () => `${fmt(S.q)} <small>STB/d</small>`, () => `${fmt(S.k / P.WELL.k, 2)} times the book’s permeability gives ${fmt(S.q / P.rate({ ...well(), k: P.WELL.k }), 2)} times the rate.`) + wReset() },
    { view: 'reservoir', labels: [], say: `A thicker fluid moves more slowly. What counts is k divided by the viscosity: the ${t('mobility', 'mobility')}.`,
      body: () => wSlider('mu') + wFact('Rate', () => `${fmt(S.q)} <small>STB/d</small>`, () => `Mobility k/μ = ${fmt(S.k / S.mu, 2)} md/cp.`) + wReset() },
    { view: 'reservoir', labels: [], say: 'And with no pressure difference nothing flows, however good the rock. Take the pressure in the well up to 5,651 psi.',
      body: () => wSlider('pwf') + wFact('Rate', () => `${fmt(S.q)} <small>STB/d</small>`, () => S.pwf >= S.pe ? 'The well is at reservoir pressure. Nothing moves.' : `Pressure difference ${fmt(S.pe - S.pwf)} psi.`) + wReset() },
    { view: 'reservoir', labels: [], set: bookValues, say: 'One question.',
      body: () => wQuiz('The viscosity of the oil doubles and nothing else changes. The rate…', [
        ['doubles', false, ' A thicker fluid is harder to push through the pores, so the rate goes down.'],
        ['halves', true, ' The rate is proportional to the mobility k/μ. Twice the viscosity is half the mobility.'],
        ['stays the same', false, ' Viscosity is in Darcy’s law: the rate depends on k divided by μ.']]) }
  ] },
  { name: 'Near the well', ref: '§1-2.3 · Eq. 1-10 · Fig. 1-5', beats: [
    { view: 'reservoir', labels: [], set: bookValues, say: 'As the oil nears the well, the same amount must pass through less and less rock. So most of the pressure is lost close in.', body: () => wChart(profileChart) },
    { view: 'reservoir', labels: [], say: 'The pressure falls by the same amount over every tenfold step in distance: from 1,000 ft to 100, from 100 to 10, from 10 to 1.',
      body: () => wChart(profileChart) + wFact('Lost over each tenfold step', () => `${fmt(P.perLn(S.q, well()) * Math.LN10, 0)} <small>psi</small>`, () => 'The circles on the curve are one tenfold step apart, and the same height apart.') },
    { view: 'well', labels: ['nearwell'], say: `Drilling and cementing harm the rock next to the well. The extra loss this causes is measured by the ${t('skin', 'skin effect')}, s. In this well s = 10.`,
      body: () => wEq(() => R`p_e-p_{wf}=\dfrac{141.2\,q\,B\,\mu}{k\,h}\left(\ln\dfrac{r_e}{r_w}+s\right)`) + wChart(profileChart) + wFact('Lost in the damaged zone', () => { const w = well(), d = Math.max(0, P.dpSkin(S.q, w)); return `${fmt(d)} <small>of ${fmt(S.pe - S.pwf)} psi</small>`; }, () => { const w = well(), d = Math.max(0, P.dpSkin(S.q, w)), tot = S.pe - S.pwf; return tot > 0 ? `${fmt(100 * d / tot, 0)} % of the whole pressure difference.` : ''; }) },
    { view: 'well', labels: ['nearwell'], say: 'Acid can clean the damage away: s goes to 0. A hydraulic fracture can do better and make s negative. Try both.',
      body: () => wSlider('s') + wFact('Rate, for the same pressures', () => `${fmt(S.q)} <small>STB/d</small>`, () => S.s > 0 ? 'Damaged.' : S.s < 0 ? 'Better than undamaged rock.' : 'No damage.') + wChart(profileChart) + wReset() },
    { view: 'well', labels: ['casing', 'cement', 'perf'], set: bookValues, say: 'This well is cemented, cased and perforated. A well can also be left as open hole, given a slotted liner, or gravel packed to keep sand out.' },
    { view: 'reservoir', labels: [], say: 'One question.',
      body: () => wQuiz(`In this well the pressure falls ${fmt(per0 * Math.LN10)} psi between 100 ft and 10 ft from the well. How much does it fall between 10 ft and 1 ft?`, [
        ['A tenth as much', false, ' The distance is a tenth as long, but the oil is squeezing through much less rock there.'],
        [`The same, ${fmt(per0 * Math.LN10)} psi`, true, ' The pressure changes with the logarithm of the distance, so every tenfold step costs the same.'],
        ['Ten times as much', false, ' It is more per foot, but over the whole step it comes to the same amount.']]) }
  ] },
  { name: 'To the surface', ref: '§1-2.4 and §1-2.5', beats: [
    { view: 'system', labels: ['tubing'], set: bookValues, say: 'The oil must be lifted to the surface. Pressure is spent on two things: the weight of the column of fluid, and friction against the pipe.' },
    { view: 'system', labels: [], say: `If the pressure at the bottom is enough for both, the well flows by itself. If not, it needs ${t('lift', 'artificial lift')}: a pump, or ${t('gaslift', 'gas lift')}, which makes the column lighter.` },
    { view: 'surface', labels: ['gasLayer', 'oilLayer', 'waterLayer'], say: 'Even when the reservoir holds no free gas, gas comes out of the oil on the way up, as the pressure falls. That is why there is a separator.' },
    { view: 'system', labels: [], say: 'One question.',
      body: () => wQuiz('The pressure at the bottom of a well is not enough to lift the oil to the surface. Which of these helps?', [
        ['Raise the pressure in the separator', false, ' That pushes back on the well. The bottom of the well would then need even more pressure.'],
        ['Inject gas into the well to lighten the column', true, ' This is gas lift. A lighter column weighs less, so less pressure is needed to lift it.'],
        ['Run a longer tubing', false, ' The height to climb is the same, and a longer pipe adds friction.']]) }
  ] },
  { name: 'Productivity', ref: '§1-3 · Eqs. 1-6 to 1-9 · Example 2-1', beats: [
    { view: 'reservoir', labels: [], set: bookValues, say: `One number says what the reservoir gives the well: barrels a day for each psi of ${t('drawdown', 'drawdown')}. It is the ${t('J', 'productivity index')}, J.`,
      body: () => wEq(() => R`J=\dfrac{q}{p-p_{wf}}=\dfrac{k\,h}{141.2\,B\,\mu}\,J_D`) + wFact('This well', () => `J = ${fmt(P.J(well()), 3)} <small>STB/d per psi</small>`, () => `${fmt(S.q)} STB/d for a drawdown of ${fmt(S.pe - S.pwf)} psi.`) },
    { view: 'reservoir', labels: [], say: 'There are two ways to get more oil. The first is more drawdown: lower the pressure in the well, by lift or by removing restrictions.',
      body: () => wSlider('pwf') + wFact('Rate', () => `${fmt(S.q)} <small>STB/d</small>`, () => `Drawdown ${fmt(S.pe - S.pwf)} psi × J ${fmt(P.J(well()), 3)}.`) + wChart(iprChart) + wNote('Solid line: this well now. Dashed: the book’s well.') },
    { view: 'well', labels: ['nearwell'], say: 'The second is a larger J. Permeability, height and the fluid belong to the reservoir. What can be engineered is J<sub>D</sub>: less skin, or a different shape of well.',
      body: () => wEq(() => R`J_D=\dfrac{1}{\ln(r_e/r_w)+s}=\dfrac{1}{${fmt(Math.log(well().re / well().rw), 2)}${S.s < 0 ? '-' : '+'}${fmt(Math.abs(S.s), 1)}}=${fmt(P.JD(well().re, well().rw, S.s), 4)}`) + wSlider('s') + wFact('Rate', () => `${fmt(S.q)} <small>STB/d</small>`, () => `J = ${fmt(P.J(well()), 3)} STB/d per psi.`) + wChart(iprChart) },
    { view: 'reservoir', labels: [], set: bookValues, say: 'The book’s Example 2-1 asks for 50 % more than 150 STB/d. Either way does it. Press each one.',
      body: () => add(`<div class="pick"><button class="btn ghost" id="x0">The book’s well</button><button class="btn ghost" id="x1">Lower p<sub>wf</sub> to 3,925 psi</button><button class="btn ghost" id="x2">Bring the skin down to 3.6</button></div>`, () => { $('#x0').addEventListener('click', () => { bookValues(); refresh(); }); $('#x1').addEventListener('click', () => { bookValues(); S.pwf = 3925; refresh(); }); $('#x2').addEventListener('click', () => { bookValues(); S.s = 3.6; refresh(); }); })
        + wFact('Rate', () => `${fmt(S.q)} <small>STB/d</small>`, () => `p<sub>wf</sub> = ${fmt(S.pwf)} psi, s = ${fmt(S.s, 1)}, J = ${fmt(P.J(well()), 3)}.`) + wChart(iprChart) },
    { view: 'reservoir', labels: [], say: 'When is the rate zero? Only when there is no drawdown. Skin can make the rate small, never zero.',
      body: () => wSlider('pwf') + wSlider('s') + wFact('Rate', () => `${fmt(S.q, S.q < 10 ? 1 : 0)} <small>STB/d</small>`) + wReset() },
    { view: 'reservoir', labels: [], set: bookValues, say: 'One question.',
      body: () => wQuiz('A well gives 150 STB/d when the reservoir is at 5,651 psi and the well at 4,500 psi. What is its productivity index?', [
        ['7.67 STB/d per psi', false, ' That is the drawdown divided by the rate, the wrong way up.'],
        ['0.130 STB/d per psi', true, ' Rate over drawdown: 150 ÷ (5,651 − 4,500) = 150 ÷ 1,151 = 0.130.'],
        ['0.033 STB/d per psi', false, ' That is 150 ÷ 4,500. The rate must be divided by the difference between the two pressures.']]) }
  ] },
  { name: 'Units', ref: '§1-4 · Table 1-1 · Example 1-1', beats: [
    { view: 'system', labels: [], set: bookValues, say: 'The book works in oilfield units: barrels a day, psi, feet, millidarcies. Example 1-1 starts from data in SI units and converts each one.',
      body: () => `<table class="cmp"><thead><tr><th></th><th class="r">SI</th><th class="r">multiply by</th><th class="r">oilfield</th></tr></thead><tbody>
        <tr><td>Rate q</td><td class="r">0.001 m³/s</td><td class="r">5.434 × 10⁵</td><td class="r">${fmt(e11.q, 1)} STB/d</td></tr>
        <tr><td>Viscosity μ</td><td class="r">2 × 10⁻³ Pa·s</td><td class="r">10³</td><td class="r">${fmt(e11.mu)} cp</td></tr>
        <tr><td>Permeability k</td><td class="r">10⁻¹⁴ m²</td><td class="r">1.01 × 10¹⁵</td><td class="r">${fmt(e11.k, 1)} md</td></tr>
        <tr><td>Height h</td><td class="r">10 m</td><td class="r">3.28</td><td class="r">${fmt(e11.h, 1)} ft</td></tr>
        <tr><td>r<sub>e</sub> / r<sub>w</sub></td><td class="r">575 m / 0.1 m</td><td class="r">a ratio</td><td class="r">${fmt(575 / 0.1)}</td></tr></tbody></table>` + wNote('B = 1.1 and s = 0 have no units to convert.') },
    { view: 'system', labels: [], say: 'In the oilfield equation they give 4,411 psi. Multiplied by 6.9 × 10³, that is 3.04 × 10⁷ Pa.',
      body: () => wEq(() => R`p_e-p_{wf}=\dfrac{141.2\,(${fmt(e11.q, 1)})(1.1)(${fmt(e11.mu)})}{(${fmt(e11.k, 1)})(${fmt(e11.h, 1)})}\,\ln\!\left(\dfrac{575}{0.1}\right)`) + wFact('Drawdown', () => `${fmt(e11.psi)} <small>psi</small> = ${fmt(e11.viaTable / 1e7, 3)} × 10⁷ <small>Pa</small>`, () => 'The book prints 3.043 × 10⁷ Pa.') },
    { view: 'system', labels: [], say: 'Or convert the constant once. 141.2 becomes 0.159, which is 1/2π. In a consistent set of units Darcy’s law needs no odd number.',
      body: () => wEq(() => R`p_e-p_{wf}=\dfrac{q\,B\,\mu}{2\pi\,k\,h}\left(\ln\dfrac{r_e}{r_w}+s\right)`) + wFact('With 1/2π exactly, straight from the SI data', () => `${fmt(e11.direct / 1e7, 3)} × 10⁷ <small>Pa</small>`, () => `The ${fmt(100 * (e11.viaTable - e11.direct) / e11.direct, 1)} % difference from the line before comes from the rounded conversion factors of Table 1-1.`) },
    { view: 'system', labels: [], say: 'A last question, and that is Chapter 1. Chapter 2 works out how much an undersaturated reservoir gives.',
      body: () => wQuiz('In SI units the constant in the equation came out as 0.159. Where does it come from?', [
        ['It is 141.2 divided by 888', false, ' It is no arbitrary ratio. In consistent units the constant is fixed by the geometry of radial flow.'],
        ['It is 1/2π', true, ' Flow goes through a cylinder round the well of area 2πrh. In consistent units that 2π is all that is left.'],
        ['It depends on the well', false, ' The constant only depends on the units chosen, never on the well.']]) }
  ] }
];

// ---------- moving through the lesson ----------
$('#steps').innerHTML = LESSON.map((s, i) => `<button data-s="${i}"><b>${i + 1}</b>${s.name}</button>`).join('');
$('#steps').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.s, 0); });
const FOOT = `<div class="foot">Text, equations and data: Economides, Hill, Ehlig-Economides and Zhu, <i>Petroleum Production Systems</i>, 2nd edition, Chapter 1, with the well of Appendix A as used in Example 2-1.<br><br>About the picture: it is not to scale. The well is drawn far wider than life, the break leaves out thousands of feet, and the drained rock is drawn much smaller than 640 acres. The streaks of oil move at a speed proportional to the rate and to 1/r, as radial flow requires, but slowed down; the picture runs a quarter of a day each second. In the rock block the open space is measured by counting points of a grid; the grains are sized until it equals the stated porosity, and the water coat until it holds the stated share of the pores. Rock textures: Poly Haven (CC0).</div>`;
function go(sec, beat) {
  const changed = sec !== S.sec; S.sec = sec; S.beat = beat; if (changed) bookValues();
  const s = LESSON[sec], b = s.beats[beat], n = s.beats.length, last = beat === n - 1, end = last && sec === LESSON.length - 1; binders = []; painters = []; uid = 0;
  if (b.set) b.set(); S.labels = b.labels || [];
  const body = b.body ? b.body() : '';
  const panel = $('#panel'); panel.scrollTop = 0;
  panel.innerHTML = `<h2>${s.name}</h2><div class="ref">${s.ref}</div>
    <div class="guide"><div class="av">F</div><div><div class="who">Fatima <span>· production engineer</span></div><div class="txt">${b.say}</div></div></div>
    <div class="nav"><button class="btn ghost" id="bk" ${sec === 0 && beat === 0 ? 'disabled' : ''}>Back</button><button class="btn" id="nx">${end ? 'Start again' : last ? `Next: ${LESSON[sec + 1].name} →` : 'Next'}</button><div class="dots">${s.beats.map((_, i) => `<i class="${i === beat ? 'on' : i < beat ? 'done' : ''}"></i>`).join('')}</div><span class="cnt">${beat + 1} / ${n}</span></div>
    ${body}${FOOT}`;
  binders.forEach(f => f());
  $('#bk').addEventListener('click', back); $('#nx').addEventListener('click', next);
  $$('#steps button').forEach((x, i) => x.classList.toggle('on', i === sec));
  setView(b.view); refresh();
}
function next() { const n = LESSON[S.sec].beats.length; if (S.beat < n - 1) go(S.sec, S.beat + 1); else go((S.sec + 1) % LESSON.length, 0); }
function back() { if (S.beat > 0) go(S.sec, S.beat - 1); else if (S.sec > 0) go(S.sec - 1, LESSON[S.sec - 1].beats.length - 1); }
document.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') back(); });

paintSel(); S.sec = -1;
const boot = () => go(0, 0);
if (window.katex) boot(); else { const iv = setInterval(() => { if (window.katex) { clearInterval(iv); boot(); } }, 60); setTimeout(() => { if (!window.katex) { clearInterval(iv); boot(); } }, 5000); }
window.__ch1 = { S, SC, stage, L, LESSON, go, next, back, setView, refresh, P, well };
