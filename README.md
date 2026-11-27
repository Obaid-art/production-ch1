# The petroleum production system (Chapter 1)

A guided 3D lesson on Chapter 1 of Economides, Hill, Ehlig-Economides and Zhu, *Petroleum Production Systems*, 2nd edition.
Fatima, the production engineer on the well, says one short thing at a time; the picture goes to what she is talking about
and only that part is named. The student presses Next. It teaches; it does not test. Each part ends with one question for
reinforcement, and whatever is picked, the right answer and the reason are shown.

Open `index.html` through a web server (`python -m http.server`), or use the preview entry `production-ch1` (port 5034).

## The eight parts, in the book's order

1. **The system** (§1-1, §1-2, Fig. 1-6): reservoir, completion, well, wellhead, separator, tank.
2. **In the rock** (§1-2.1, Eqs. 1-1 to 1-3): porosity, water saturation, oil in place.
3. **Oil, gas or both** (classification of reservoirs, Fig. 1-3): undersaturated, two-phase, retrograde condensate, lean gas; the bubble point.
4. **Permeability** (§1-2.2, Eq. 1-5): flow proportional to pressure difference and to k; mobility.
5. **Near the well** (§1-2.3, Eq. 1-10): the same pressure drop over every tenfold step of distance; skin; kinds of completion.
6. **To the surface** (§1-2.4, §1-2.5): hydrostatic and friction; natural flow and artificial lift; separation.
7. **Productivity** (§1-3, Eqs. 1-6 to 1-9, Example 2-1): J, the two ways to get more oil, when the rate is zero.
8. **Units** (§1-4, Table 1-1, Example 1-1).

## Where the numbers come from

The well is the one in Appendix A of the second edition (k = 8.2 md, h = 53 ft, p_i = 5,651 psi, p_b = 1,697 psi, φ = 0.19,
S_w = 0.34, r_w = 0.328 ft), set up as in Example 2-1: 640 acres (r_e = 2,980 ft), p_wf = 4,500 psi, s = +10, B = 1.2,
μ = 1.03 cp, which gives 150 STB/d. `node check.mjs` (64 checks) compares `physics.js` with Example 2-1, Example 1-1 and
the equations of the chapter.

## Files

- `physics.js` the equations. `check.mjs` the checks.
- `scene.js` the 3D picture: a block of the earth with its front half removed, the drained part of the reservoir left in front
  as a faint body of sandstone with the oil streaming through it, the well with its couplings, packer, perforations and
  cement, the wellhead, separator and tank, and a magnified block of the rock itself.
- `app.js` the lesson (`LESSON`: parts, each a list of lines with a view, the labels to show, what Fatima says, and what goes
  on the panel). `kit.js` stage, camera and label placement. `parts.js` wellhead and tank models.

## What is exact and what is drawn

- Every number on the panel is computed from the equations.
- The oil drops move with speed proportional to the rate and to 1/r, which is what steady radial flow of a liquid requires
  (r² falls at a steady rate). They are slowed down.
- The rock is a 3D block of sand grains of unequal size with one corner sawn off. Its open space is measured by counting the
  points of a 30 x 30 x 30 grid that fall outside every grain; the grains are sized until that equals the porosity, and the
  water coat until the space left for oil is porosity times (1 - S_w). The amount of gas drawn below the bubble point is not
  computed, and the page says so.
- The picture is not to scale; the foot of every panel says how.
- The phase diagram is redrawn after Fig. 1-3 to show the regions; it is not for reading values.
