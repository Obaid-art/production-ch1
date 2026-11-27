/* physics.js — Chapter 1 of Economides, Hill, Ehlig-Economides and Zhu, Petroleum Production Systems, 2nd edition.
   Oilfield units: q STB/d, k md, h ft, p psi, mu cp, B res bbl/STB, A acres unless said otherwise.
   Equation numbers are the book's. */

// Appendix A: the book's well in an undersaturated oil reservoir.
export const APP_A = { k: 8.2, kv: 0.9, h: 53, pi: 5651, pb: 1697, T: 220, phi: 0.19, Sw: 0.34, Rs: 250, API: 28, rw: 0.328,
  Bob: 1.2, mub: 1.03, Boi: 1.17, mui: 1.72 };
// Example 2-1 puts that well on 640 acres, flowing at steady state: this is the well the page follows.
export const WELL = { k: 8.2, h: 53, B: 1.2, mu: 1.03, re: 2980, rw: 0.328, s: 10, pe: 5651, pwf: 4500, acres: 640 };

export const porosity = (Vp, Vb) => Vp / Vb;                                                  // Eq. 1-1
export const vHC = (Aft2, h, phi, Sw) => Aft2 * h * phi * (1 - Sw);                            // Eq. 1-2, reservoir cubic ft
export const ooip = (acres, h, phi, Sw, Bo) => 7758 * acres * h * phi * (1 - Sw) / Bo;         // Eq. 1-3, STB
export const ogip = (Aft2, h, phi, Sw, Bg) => Aft2 * h * phi * (1 - Sw) / Bg;                  // Eq. 1-4, SCF
export const reFromAcres = (acres) => Math.sqrt(acres * 43560 / Math.PI);                     // radius of a circle of that area, ft
export const JD = (re, rw, s, pss) => 1 / (Math.log(re / rw) + s - (pss ? 0.75 : 0));          // Eqs. 1-7 and 1-8
export const coef = (w) => w.k * w.h / (141.2 * w.B * w.mu);                                   // kh / (alpha_r B mu), with alpha_r = 141.2
export const J = (w) => coef(w) * JD(w.re, w.rw, w.s);                                         // Eq. 1-6, STB/d per psi
export const rate = (w) => Math.max(0, J(w) * (w.pe - w.pwf));                                 // Eq. 1-6 turned round
export const drawdown = (q, w) => 141.2 * q * w.B * w.mu / (w.k * w.h) * (Math.log(w.re / w.rw) + w.s);   // Eq. 1-10
export const perLn = (q, w) => 141.2 * q * w.B * w.mu / (w.k * w.h);                           // psi for each unit of ln(r)
export const dpSkin = (q, w) => perLn(q, w) * w.s;                                             // the part of Eq. 1-10 that belongs to s
export const pAt = (r, q, w) => w.pwf + perLn(q, w) * (Math.log(r / w.rw) + w.s);              // pressure in the rock at radius r (r > rw)

// Example 1-1: the same law in SI units. Conversion factors as printed in the example and Table 1-1.
export const EX11 = { q: 0.001, B: 1.1, mu: 2e-3, k: 1e-14, h: 10, re: 575, rw: 0.1, s: 0 };
export const CONV = { q: 5.434e5, mu: 1e3, k: 1.01e15, h: 3.28, p: 6.9e3 };
export function ex11() {
  const X = EX11, q = X.q * CONV.q, mu = X.mu * CONV.mu, k = X.k * CONV.k, h = X.h * CONV.h, ln = Math.log(X.re / X.rw);
  const psi = 141.2 * q * X.B * mu / (k * h) * (ln + X.s);
  const viaTable = Math.round(psi) * CONV.p;                                               // the book rounds to 4,411 psi before converting
  const direct = X.q * X.B * X.mu / (2 * Math.PI * X.k * X.h) * (ln + X.s);                // Eq. 1-19 with the exact 1/2pi
  const constant = 141.2 * 5.43e5 * 1e3 * CONV.p / (CONV.k * CONV.h);                      // the constant as the book builds it
  return { q, mu, k, h, ln, psi, viaTable, direct, constant };
}
