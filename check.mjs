// node check.mjs — the numbers on the page against the book.
import * as P from './physics.js';
let n = 0, bad = 0;
const ok = (name, got, want, tol) => { n++; if (!(Math.abs(got - want) <= tol)) { bad++; console.log('FAIL', name, 'got', got, 'want', want); } };
const yes = (name, c) => { n++; if (!c) { bad++; console.log('FAIL', name); } };
const W = P.WELL;

// Example 2-1 (the well of Appendix A on 640 acres): 150 STB/d; +50 % by drawdown gives pwf = 3,925 psi
ok('2-1 rate', P.rate(W), 150, 0.5);
ok('2-1 re from 640 acres', P.reFromAcres(640), 2980, 2);
ok('2-1 pwf for +50 %', W.pe - 1.5 * (W.pe - W.pwf), 3925, 1);
{ const need = 1.5 * P.JD(W.re, W.rw, W.s), s2 = 1 / need - Math.log(W.re / W.rw); ok('2-1 skin for +50 %', s2, 3.6, 0.05); ok('rate at that skin', P.rate({ ...W, s: s2 }), 225, 0.75); }
// Eq. 1-6 and Eq. 1-10 are the same statement
for (const s of [-3, 0, 5, 10, 20]) for (const pwf of [1697, 3000, 4500, 5651]) { const w = { ...W, s, pwf }, q = P.rate(w); ok('1-6 = 1-10', P.drawdown(q, w), w.pe - w.pwf, 1e-6); ok('profile reaches pe at re', P.pAt(w.re, q, w), w.pe, 1e-6); }
// the same drop in every tenfold step of distance (Section 1-2.3)
{ const q = P.rate(W), a = P.pAt(10, q, W) - P.pAt(1, q, W), b = P.pAt(100, q, W) - P.pAt(10, q, W), c = P.pAt(1000, q, W) - P.pAt(100, q, W); ok('decades equal', a, b, 1e-9); ok('decades equal 2', b, c, 1e-9); ok('one decade', a, 138.7, 0.1);
  ok('skin drop', P.dpSkin(q, W), 602.4, 0.3); ok('skin + formation = drawdown', P.dpSkin(q, W) + P.perLn(q, W) * Math.log(W.re / W.rw), 1151, 1e-6); }
ok('J', P.J(W), 150 / 1151, 0.0005);
ok('JD pss smaller log term', 1 / P.JD(W.re, W.rw, 0, true), Math.log(W.re / W.rw) - 0.75, 1e-12);
// Eq. 1-3 with Appendix A on 640 acres, and Eq. 1-2 in agreement with it (5.615 ft3 per barrel, 43,560 ft2 per acre)
{ const A = P.APP_A, N = P.ooip(640, A.h, A.phi, A.Sw, A.Boi); ok('OOIP', N, 28204428, 200); ok('1-2 against 1-3', P.vHC(640 * 43560, A.h, A.phi, A.Sw) / 5.615 / A.Boi, N, N * 2e-4); ok('oil fraction of rock', A.phi * (1 - A.Sw), 0.1254, 1e-4); }
// Example 1-1
{ const e = P.ex11(); ok('1-1 q', e.q, 543.4, 0.05); ok('1-1 mu', e.mu, 2, 1e-9); ok('1-1 k', e.k, 10.1, 1e-9); ok('1-1 h', e.h, 32.8, 1e-9); ok('1-1 psi', e.psi, 4411, 0.5); ok('1-1 Pa', e.viaTable, 3.043e7, 1e4);
  ok('1-1 constant', e.constant, 0.159, 0.001); ok('1/2pi', 1 / (2 * Math.PI), 0.159, 0.0005); yes('direct SI within half a percent', Math.abs(e.direct - e.viaTable) / e.direct < 0.005); console.log('Example 1-1:', e.psi.toFixed(1), 'psi;', e.viaTable.toExponential(4), 'Pa by the table;', e.direct.toExponential(4), 'Pa with 1/2pi'); }
console.log(bad ? bad + ' FAILED of ' + n : 'all ' + n + ' checks pass');
process.exit(bad ? 1 : 0);
