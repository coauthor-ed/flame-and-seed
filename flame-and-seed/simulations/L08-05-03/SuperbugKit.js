/**
 * SuperbugKit - the shared bench for L08-05-03 "Superbug", the three scenes that
 * put a colony of bacteria, an antibiotic and a mustard panel on the same bench.
 * Not a scene: no class here extends StoryScene, and nothing here is a scene.
 *
 * Borrowed rather than redrawn (S10.4, S12.1): the ribosome is the course's own,
 * from L06-04-01/ChargeTrnaKit.js, in the violet the Codebreaker lesson used, so
 * the drug has something real to jam. Everything else is new, because no earlier
 * lesson has put a bacterial colony, a drug and a plate of seeds on one bench.
 *
 * The picture on the bench:
 *   DISH     a petri dish of broth with a colony in it. Drawn flat: a cushion
 *            under the glass, a broth fill, a lighter surface line, a rim, and
 *            the colony as CAP small capsules packed in a phyllotaxis spiral.
 *            CAP cells stand for the whole population, so the dish empties and
 *            fills exactly as the numbers do.
 *   LOUPE    a magnifier over the dish, because the changed few are a minority
 *            too small to draw at dish scale: one ordinary cell beside one
 *            changed cell, and a dashed leader to the real one in the dish.
 *   CUT      the close-up: two cells drawn large, each with the ribosome inside
 *            it, and the drug trying to dock. On the ordinary cell's ribosome it
 *            seats in the channel; on the changed one a bar marks the letter that
 *            changed, and the same plug only part-seats. The whole mechanism in
 *            one picture, and the claim the numbers run on: a weak grip, not no
 *            grip.
 *   READ     the readout card: the patient with a face, the count of bacteria,
 *            the changed share, and a day track that sweeps without a number.
 *   LOG      the running record. Every phase writes one row and never rewrites
 *            it, so the learner has numbers to compare between the two courses.
 *   MUSTARD  the panel the Lens names: twelve wild mustard plants, real traits
 *            (big leaves, big buds, fat stems), a farmer choosing for fifty
 *            generations, and the three real vegetables those traits make.
 *
 * The numbers (the scene's own; the batch log carries them):
 *   the colony is a million cells, the number the Lens names. CAP = 150 of them
 *     are drawn, so each drawn cell stands for about 6,700; the Lens card says
 *     so, and the loupe is how the minority is seen at all.
 *   1,000 cells in the million carry the one-letter change, 1 in 1,000. The Lens
 *     gives the real range, 1 in 10,000 to 1 in a million, and this is the number
 *     the course uses everywhere for an acquired resistance.
 *   the ordinary cells that survive any course: 100, 1 in 10,000 of them. That
 *     is the dormant-persister fraction: a cell that is not growing is not
 *     building ribosomes, so a drug that jams them never reaches it, whatever the
 *     class. It is the same in both courses, which the batch log flags as the
 *     softest number here, and the s03 slide names them.
 *   a course is (dose, days). Days are 5 for "stop when better" and 10 for
 *     "finish the course". A changed cell dies at 0.001 a day at a low dose and
 *     0.45 a day at a full one - the drug is dose-tolerant, not dose-proof.
 *   LOW DOSE, stopped when the patient feels better (5 days): a grip too weak to
 *     kill, so 995 of the 1,000 live. 1,095 alive, 91% changed. They breed back,
 *     and the next dose of the same drug clears 9%.
 *   FULL DOSE, course finished (10 days): a high enough dose held long enough
 *     catches even the changed cells - 11 of the 1,000 live. 111 alive, 10%
 *     changed, and the next dose clears 90%.
 *   FULL DOSE, stopped early: 105 live, 51% changed, the next dose clears 49%.
 *     The half-way corner, and the one the slide never names.
 *   NO ANTIBIOTIC, a year: nobody dies, and the share falls from 1 in 1,000 to
 *     1 in 1,297, because the changed ribosome is a little slower. That is a net
 *     cost of 10^-5 a generation over 26,000 of them, about 20 minutes a division
 *     at 37 C: the raw 1% cost is usually cancelled by a second copy that undoes
 *     the slowdown. Over a year that is "drifts or falls slightly".
 *   KABIR'S ERROR-FREE CELLS: no changed cells exist, so the drug clears
 *     100%, there is nothing left to breed from, and the next patient starts
 *     from the same error-free stock. The what-if world, and why it is not one.
 *   MUSTARD: twelve plants, three traits each in 0..1, mutation sd 0.04, the
 *     top three of the chosen trait are the parents, 50 generations in 7 s.
 *
 * The one thing the draw code never does: put a number on screen that changes
 * while the learner is looking at it. Every count is written at the end of a
 * phase and held until the next one (S12.3, S18.2), and the run's progress is
 * shown by the dish and by a pin on the day track, never by a ticking number.
 */
import {
  rr, ellipse, blob, pill, mix, alpha, darken, lighten, mulberry32, drawCard,
} from '../shared/StoryKit.js';
import { drawRibo } from '../L06-04-01/ChargeTrnaKit.js';

export { drawRibo };

// -- glyphs (escapes, S1.3) --------------------------------------------------------

export const DOT = String.fromCharCode(0x00b7);
export const ARROW = String.fromCharCode(0x2192);
export const TICK = String.fromCharCode(0x2713);
export const CROSS = String.fromCharCode(0x2717);
export const TIMES = String.fromCharCode(0x00d7);
export const UP = String.fromCharCode(0x2191);
export const DEG = String.fromCharCode(0x00b0);

// -- the numbers ---------------------------------------------------------------------

export const N0 = 1000000;          // the colony the Lens names
export const R0 = 1000;             // 1 in 1,000 carry the changed slot
export const CAP = 150;             // cells drawn in the dish
export const PERSIST = 100;         // ordinary cells that survive any course
export const SEED = 80503;

export const DOSE_CHIP = { low: 'low dose', full: 'full dose', none: 'no antibiotic' };
export const COURSE_CHIP = { stop: 'stopped when better', finish: 'course finished', none: 'no drug at all' };
export const COURSE_DAYS = { stop: 5, finish: 10 };
/** How fast a resistant cell dies a day, by dose. The drug is dose-tolerant, not dose-proof. */
export const DOSE_K = { low: 0.001, full: 0.45 };

/**
 * A course, from the two dials. Both dials matter and they are independent:
 * a low dose never touches a resistant cell whatever the course length, and a
 * high dose catches the stragglers only if it is held long enough. That is the
 * slide's own claim, so the two named outcomes are two corners of the square:
 *   low + stopped early   5 days, 995 of 1,000 live -> 91% changed  -> clears 9%
 *   full + course done   10 days,  11 of 1,000 live -> 10% changed  -> clears 90%
 *   full + stopped early   5 days, 105 of 1,000 live -> 51% changed  -> clears 49%
 *   low + course done    10 days, 990 of 1,000 live -> 91% changed  -> clears 9%
 */
export function makeRoute(o = {}) {
  const dose = o.dose ?? 'low';
  const course = o.course ?? 'stop';
  const variation = o.variation !== false;
  if (dose === 'none') {
    return {
      id: 'none', dose, course: 'none', days: 365, variation: true,
      sSurv: null, rSurv: null, chip: DOSE_CHIP.none, stopChip: COURSE_CHIP.none,
      dead: { text: 'every cell dead', ok: false, sub: 'nothing to breed from' },
    };
  }
  const days = COURSE_DAYS[course] ?? COURSE_DAYS.stop;
  const k = DOSE_K[dose] ?? DOSE_K.low;
  return {
    id: `${dose}-${course}`, dose, course, days, variation,
    sSurv: variation ? PERSIST : 0,
    rSurv: variation ? Math.max(0, Math.round(R0 * Math.exp(-k * days))) : 0,
    chip: DOSE_CHIP[dose],
    stopChip: COURSE_CHIP[course],
    dead: variation
      ? { text: 'every cell dead', ok: false, sub: 'nothing to breed from' }
      : { text: 'the drug works forever', ok: true, sub: 'no survivors, ever' },
  };
}

/** The three courses the beats name, as dials. */
export const ROUTE_BY_BEAT = { low: { dose: 'low', course: 'stop' }, full: { dose: 'full', course: 'finish' }, none: { dose: 'none', course: 'none' } };
export const ROUTE_IDS = ['none', 'low', 'full'];

/** One course, in seconds. The beat is a sequence; see Colony. */
export const PH_DOSE = 1.0;
export const PH_CLEAR = 3.2;
export const PH_HOLD = 1.2;
export const PH_BREED = 2.8;
export const PH_REST = 0.7;
export const RUN_S = PH_DOSE + PH_CLEAR + PH_HOLD + PH_BREED + PH_REST;
export const S2_DOSE = 0.8;
export const S2_CLEAR = 2.6;
export const S2_REST = 0.7;
export const RUN2_S = S2_DOSE + S2_CLEAR + S2_REST;
export const YEAR_S = 5.0;
export const YEAR_COST = 1e-5;       // the net cost a generation, once a second copy has cancelled most of the slowdown
export const YEAR_GENS = 26000;      // generations in a year at 37 C: about 20 minutes a cell divides

// -- the bench -----------------------------------------------------------------------

export const DISH = { cx: 176, cy: 176, rx: 132, ry: 92 };
export const LOUPE = { x: 286, y: 236, r: 36 };
export const READ = { x: 348, y: 62, w: 312, h: 170 };
export const CUT = { x: 348, y: 244, w: 312, h: 226 };
export const LOG = { x: 20, y: 310, w: 312, h: 160 };
export const SOIL = { x: 20, y: 346, x1: 660, base: 372 };
export const TRACK = { x: 140, y: 420, x1: 660 };
export const MBAR = { x: 20, y: 288, w: 640, h: 18 };
export const PLANT_N = 12;

export const M_LABEL = { x: 20, y: 30 };
export const M_PHASE = { x: 660, y: 30 };

// -- colours -------------------------------------------------------------------------

/** Ordinary cell and resistant cell, in both themes. */
export const ordCol = (c) => mix(c.s3, c.bgSurface, 0.12);
export const resCol = (c) => mix(c.s5, c.bgSurface, 0.06);
export const cellHi = (c, col) => lighten(col, 0.45);
export const brothCol = (c) => mix(c.bgSurface, c.broth, 0.26);
export const drugCol = (c) => c.warning;
export const plateCol = (c) => mix(c.bgSurface, c.bad, 0.55);

// -- small helpers -------------------------------------------------------------------

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;

/** 1000000 -> "1,000,000". Held values only, never a live count. */
export function count(n) {
  const v = Math.round(n);
  return String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** A share as the slide names it: 91% when it is big, "1 in 1,000" when it is not. */
export function shareStr(s) {
  if (s <= 0) return 'none';
  if (s >= 0.005) return `${Math.round(s * 100)}%`;
  return `1 in ${count(Math.round(1 / s))}`;
}

export function markCol(c, ok) { return ok ? c.good : c.bad; }

/** A tick or a cross in a disc, for a verdict. */
export function drawMark(ctx, c, x, y, r, ok) {
  const col = markCol(c, ok);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 2, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.42, y - 0.2);
    ctx.lineTo(x - r * 0.1, y + r * 0.34);
    ctx.lineTo(x + r * 0.46, y - r * 0.38);
  } else {
    ctx.moveTo(x - r * 0.36, y - r * 0.36);
    ctx.lineTo(x + r * 0.36, y + r * 0.34);
    ctx.moveTo(x + r * 0.36, y - r * 0.36);
    ctx.lineTo(x - r * 0.36, y + r * 0.34);
  }
  ctx.stroke();
  ctx.lineCap = 'butt';
}

// -- the dish ------------------------------------------------------------------------

/** CAP packed positions in a phyllotaxis spiral, so no two cells share a spot. */
export const CELLS = (() => {
  const out = [];
  const rnd = mulberry32(SEED);
  for (let i = 0; i < CAP; i++) {
    const a = i * 2.39996323;
    const k = 0.09 + 0.91 * Math.sqrt((i + 0.5) / CAP);
    out.push({
      x: DISH.cx + DISH.rx * k * Math.cos(a),
      y: DISH.cy + DISH.ry * k * Math.sin(a),
      r: 4.1 + rnd() * 0.8,
      rot: a * 0.3 + rnd() * 0.4,
      ph: rnd() * 6.28,
    });
  }
  return out;
})();

/** The glass dish, the broth, the rim. */
export function drawDish(ctx, c, o = {}) {
  const { cx, rx, ry } = DISH;
  const cy = DISH.cy;
  const k = o.scale ?? 1;
  const bowl = (x, y, dx, dy) => ellipse(ctx, x, y + 4, rx + dx, ry + dy);
  bowl(cx, cy, 2, 5);
  ctx.fillStyle = darken(c.bgSurface, 0.45);
  ctx.fill();
  bowl(cx, cy, 0, 0);
  ctx.fillStyle = brothCol(c);
  ctx.fill();
  ctx.save();
  ellipse(ctx, cx, cy, rx, ry);
  ctx.clip();
  // the broth's surface line and a soft inner light
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.94, ry * 0.92, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.strokeStyle = lighten(brothCol(c), 0.28);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (o.sheen) {
    ellipse(ctx, cx - rx * 0.34, cy - ry * 0.36, rx * 0.3, ry * 0.16, -0.5);
    ctx.fillStyle = alpha(lighten(brothCol(c), 0.5), 0.5);
    ctx.fill();
  }
  ctx.restore();
  ellipse(ctx, cx, cy, rx, ry);
  ctx.strokeStyle = mix(c.bgSurface, c.glass, 0.5);
  ctx.lineWidth = 4;
  ctx.stroke();
  ellipse(ctx, cx, cy, rx - 5, ry - 5);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.3), 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (k !== 1) return;
  // the dish's own shadow on the bench
  ellipse(ctx, cx, cy + ry + 12, rx * 0.86, 8);
  ctx.fillStyle = alpha(c.bgDeep, 0.35);
  ctx.fill();
}

/** One small cell: a capsule with a cushion and a highlight. o: { col, dead, pop } */
export function drawBact(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? ordCol(c);
  const t = o.t ?? 0;
  const pop = o.pop ?? 1;
  const dead = o.dead ?? 0;
  const s = clamp(pop, 0, 1.2);
  if (s <= 0.01) return;
  const wob = 0.03 * Math.sin(t * 2.4 + (o.ph ?? 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((o.rot ?? 0) * 0.2 + wob);
  ctx.scale(s, s * (1 - dead * 0.45));
  const w = r * 2.3, h = r * 1.6;
  rr(ctx, -w / 2, -h / 2 + 1.6, w, h, h / 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, -w / 2, -h / 2, w, h, h / 2);
  ctx.fillStyle = mix(col, brothCol(c), dead * 0.8);
  ctx.fill();
  ellipse(ctx, -w * 0.16, -h * 0.24, w * 0.22, h * 0.14, -0.4);
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.5 * (1 - dead));
  ctx.fill();
  ctx.restore();
}

/** The magnifier: two cells at 4x dish scale, one ordinary and one changed. */
export function drawLoupe(ctx, c, x, y, r, t, o = {}) {
  const ord = ordCol(c), res = resCol(c);
  ctx.save();
  // the handle, a filled bar so no stray line width creeps in
  ctx.translate(x, y);
  ctx.rotate(0.62);
  rr(ctx, r * 0.72, -5, r * 1.15, 10, 5);
  ctx.fillStyle = darken(c.wood, 0.28);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.glass, 0.55);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r - 5, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = brothCol(c);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  drawBact(ctx, c, x - r * 0.44, y + r * 0.06, r * 0.3, { col: ord, t, ph: 1, rot: 0.3 });
  drawBact(ctx, c, x + r * 0.46, y - r * 0.04, r * 0.32, { col: res, t, ph: 4, rot: -0.2 });
  if (o.tip) {
    ctx.beginPath();
    ctx.arc(x + r * 0.46, y - r * 0.04, r * 0.52, 0, Math.PI * 2);
    ctx.strokeStyle = lighten(res, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = mix(c.bgSurface, c.glass, 0.35);
  ctx.lineWidth = 4;
  ctx.stroke();
  // the glass shine
  ctx.beginPath();
  ctx.arc(x - r * 0.42, y - r * 0.4, r * 0.2, 2.2, 3.6);
  ctx.strokeStyle = alpha(c.bgDeep, 0.18);
  ctx.lineWidth = 4;
  ctx.stroke();
}

// -- the drug, and the cell it cannot always get into --------------------------------

/** The antibiotic: a wedge with a lip, drawn as a fitting plug. */
export function drawDrug(ctx, c, x, y, s, o = {}) {
  const col = drugCol(c);
  const k = o.k ?? 1;                 // 0 = far above, 1 = seated in the slot
  const miss = o.miss ?? false;
  const wob = miss ? 0.06 * Math.sin(o.t * 9) : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wob + (miss ? 0.22 : 0));
  ctx.scale(s, s);
  // the wedge
  ctx.beginPath();
  ctx.moveTo(-11, -13);
  ctx.lineTo(11, -13);
  ctx.lineTo(8, 6);
  ctx.lineTo(4, 11);
  ctx.lineTo(2, 4);
  ctx.lineTo(-2, 4);
  ctx.lineTo(-4, 11);
  ctx.lineTo(-8, 6);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.35);
  ctx.save();
  ctx.translate(0, 3);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9, -11);
  ctx.lineTo(9, -11);
  ctx.lineTo(7, -3);
  ctx.lineTo(-7, -3);
  ctx.closePath();
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  if (k > 0.05) {                      // seated: the lip goes into the slot
    rr(ctx, -4, 2, 8, 7 * k, 2);
    ctx.fillStyle = darken(col, 0.5);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * One cell in cross-section with its ribosome, big enough to read. The ribosome
 * is the course's own, at 0.6 scale, and the drug's channel is the groove
 * between its two lobes. o: { changed, t }
 */
export function drawCellCut(ctx, c, x, y, s, t, o = {}) {
  const rx = 68 * s, ry = 52 * s;
  const col = o.changed ? resCol(c) : ordCol(c);
  const rs = 0.6 * s;
  blob(ctx, x, y + 5, rx, ry, 8, 0.02, t * 0.2);
  ctx.fillStyle = alpha(c.bgDeep, 0.45);
  ctx.fill();
  blob(ctx, x, y, rx, ry, 8, 0.02, t * 0.2);
  ctx.fillStyle = mix(c.bgSurface, col, 0.24);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = mix(col, c.bgSurface, 0.25);
  ctx.stroke();
  ellipse(ctx, x - rx * 0.42, y - ry * 0.46, rx * 0.28, ry * 0.13, -0.45);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.5);
  ctx.fill();
  // the tape, a small loop at one side
  ctx.save();
  ctx.strokeStyle = mix(c.bgSurface, c.s2, 0.75);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 22; i++) {
    const u = i / 22;
    const a = u * Math.PI * 3.2;
    const px = x - rx * 0.64 + Math.cos(a) * 12 * s * (1 - u * 0.35);
    const py = y + ry * 0.26 + Math.sin(a) * 9 * s * (1 - u * 0.3);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  const rbx = x + rx * 0.2;
  drawRibo(ctx, c, { x: rbx, y, s: rs, t, col: c.s5, mood: 'calm' });
  // the changed slot: a bar across the channel, past which the drug seats only part way
  if (o.changed) {
    rr(ctx, rbx - 11 * s, y - 20 * rs, 22 * s, 44 * rs, 5);
    ctx.fillStyle = plateCol(c);
    ctx.fill();
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

/** The patient: a head on a pillow, and a face that says how the day is going. */
export function drawPatient(ctx, c, x, y, r, mood, t) {
  const sk = lighten(mix(c.warning, c.wood, 0.3), 0.32);
  // the pillow
  rr(ctx, x - r * 1.5, y + r * 0.72, r * 3, r * 0.8, 6);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3);
  ctx.fill();
  // the head
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(sk, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 2, r, 0, Math.PI * 2);
  ctx.fillStyle = sk;
  ctx.fill();
  const ey = y - r * 0.12;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.34, ey, r * 0.15, r * 0.17);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  if (mood === 'gone' || mood === 'bad') {
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.2, ey - r * 0.14);
      ctx.lineTo(x + s * r * 0.48, ey + r * 0.14);
      ctx.moveTo(x + s * r * 0.48, ey - r * 0.14);
      ctx.lineTo(x + s * r * 0.2, ey + r * 0.14);
      ctx.stroke();
    }
  } else {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.18, ey + r * 0.36, r * 0.14, r * 0.08);
      ctx.fillStyle = alpha(c.s6, mood === 'fever' ? 0.6 : 0.22);
      ctx.fill();
    }
  }
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'good' || mood === 'better') {
    ctx.arc(x, y + r * 0.2, r * 0.32, 0.15 * Math.PI, 0.85 * Math.PI);
  } else if (mood === 'fever' || mood === 'bad') {
    ctx.arc(x, y + r * 0.66, r * 0.28, 1.18 * Math.PI, 1.82 * Math.PI);
  } else {
    ctx.moveTo(x - r * 0.22, y + r * 0.46);
    ctx.lineTo(x + r * 0.22, y + r * 0.46);
  }
  ctx.stroke();
  ctx.lineCap = 'butt';
  if (mood === 'fever') {                 // a heat wave off the forehead
    ctx.strokeStyle = c.flame;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 2; i++) {
      const bxx = x - r * 0.2 + i * r * 0.4;
      ctx.beginPath();
      ctx.moveTo(bxx, y - r * 1.05);
      ctx.quadraticCurveTo(bxx + r * 0.22, y - r * 1.35, bxx, y - r * 1.62);
      ctx.stroke();
    }
  }
}

// -- bars, tracks, cards -------------------------------------------------------------

/** The resistant share as a bar, with the 50% mark, and a sliver so 0.1% still shows. */
export function drawShareBar(ctx, c, x, y, w, h, share, o = {}) {
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
  ctx.fill();
  const k = Math.max(share, 0.004);
  const fw = Math.max(3, w * k);
  rr(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2);
  ctx.fillStyle = resCol(c);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y - 3);
  ctx.lineTo(x + w * 0.5, y + h + 3);
  ctx.strokeStyle = alpha(c.label, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (o.target != null && o.target > 0) {
    const tx = x + w * o.target;
    ctx.beginPath();
    ctx.moveTo(tx, y - 6);
    ctx.lineTo(tx, y + h + 6);
    ctx.strokeStyle = o.hit ? c.good : c.warning;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

/** The day track: ticks and a pin, and no number while it sweeps. */
export function drawDayTrack(ctx, c, x, y, w, days, u, o = {}) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.5);
  ctx.lineWidth = 3;
  ctx.stroke();
  const n = days <= 10 ? days : 12;
  for (let i = 0; i <= n; i++) {
    const px = x + (w * i) / n;
    const big = i % (days <= 10 ? 1 : 3) === 0;
    ctx.beginPath();
    ctx.moveTo(px, y - (big ? 6 : 3));
    ctx.lineTo(px, y + (big ? 6 : 3));
    ctx.strokeStyle = big ? mix(c.bgSurface, c.labelMuted, 0.7) : mix(c.bgSurface, c.stroke, 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const px = x + w * clamp(u, 0, 1);
  ctx.beginPath();
  ctx.arc(px, y, 7, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, y - 2, 7, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  if (o.tag) pill(ctx, c, o.tag, x, y - 18, { bg: c.labelMuted, size: 14, align: 'left' });
}

/** The running record. One row per phase, written once, never rewritten. */
export function drawLogCard(ctx, c, rows, o = {}) {
  const box = o.box ?? LOG;
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, o.title ?? 'your record', box.x + 16, box.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
  let y = box.y + 44;
  if (!rows.length) {
    pill(ctx, c, 'nothing yet', box.x + box.w / 2, box.y + 78, { bg: c.raised, size: 15, ink: c.label });
    return;
  }
  for (const r of rows.slice(-(o.w ?? 4))) {
    if (y > box.y + box.h - 14) break;
    const col = r.tone === 'bad' ? c.bad : r.tone === 'good' ? c.good : c.labelMuted;
    const b = pill(ctx, c, r.text, box.x + box.w / 2, y, { bg: col, size: 14, alpha: r.dim ? 0.55 : 1 });
    y += b.h + 4;
  }
}

// -- the mustard panel ----------------------------------------------------------------

export const TRAITS = [
  { id: 'leaf', name: 'big leaves', veg: 'cabbage', col: 's3' },
  { id: 'bud', name: 'big buds', veg: 'cauliflower', col: 's4' },
  { id: 'stem', name: 'fat stems', veg: 'kohlrabi', col: 's6' },
];
export const traitById = (id) => TRAITS.find((t) => t.id === id) || TRAITS[0];
export const MUSTARD_GENS = 50;
export const MUSTARD_S = 7;
const MUT = 0.04;
const PARENTS = 3;

/** One wild-mustard plant: leaves, buds and a stem, all from the three traits. */
export function drawMustard(ctx, c, x, base, s, tr, o = {}) {
  const leaf = clamp(tr.leaf, 0, 1), bud = clamp(tr.bud, 0, 1), stem = clamp(tr.stem, 0, 1);
  const h = 40 * s * (0.7 + 0.5 * ((leaf + bud) / 2));
  const t = o.t ?? 0;
  const sway = 0.03 * Math.sin(t * 1.6 + (o.ph ?? 0));
  ctx.save();
  ctx.translate(x, base);
  ctx.rotate(sway);
  // the stem, fatter with the stem trait
  const sw = (2 + 3.4 * stem) * s;
  ctx.beginPath();
  ctx.moveTo(-sw, 0);
  ctx.quadraticCurveTo(-sw * 0.5, -h * 0.55, -sw * 0.4, -h);
  ctx.lineTo(sw * 0.4, -h);
  ctx.quadraticCurveTo(sw * 0.5, -h * 0.55, sw, 0);
  ctx.closePath();
  ctx.fillStyle = darken(c.s3, 0.35);
  ctx.save();
  ctx.translate(0, 2.5);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = mix(c.s3, c.bgSurface, 0.15);
  ctx.fill();
  // the leaves, three of them, angled up, bigger with the leaf trait
  for (let i = 0; i < 3; i++) {
    const u = 0.2 + i * 0.28;
    const dir = i % 2 ? 1 : -1;
    const lw = (11 + 18 * leaf) * s * (1 - i * 0.1);
    const ly = -h * u;
    const rot = dir * (0.85 - i * 0.12);
    ctx.save();
    ctx.translate(dir * sw * 0.4, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lw * 0.45, -lw * 0.56, lw, 0);
    ctx.quadraticCurveTo(lw * 0.45, lw * 0.56, 0, 0);
    ctx.closePath();
    ctx.fillStyle = darken(c.s3, 0.34);
    ctx.save();
    ctx.translate(0, 2.5);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = mix(c.s3, c.bgSurface, i * 0.07);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(lw * 0.1, 0);
    ctx.lineTo(lw * 0.86, 0);
    ctx.strokeStyle = darken(c.s3, 0.26);
    ctx.lineWidth = 2;
    ctx.stroke();
    if (i === 2) {                            // a face on the top leaf
      for (const sg of [-1, 1]) {
        ellipse(ctx, lw * 0.6 + sg * lw * 0.12, -lw * 0.1, lw * 0.07, lw * 0.09);
        ctx.fillStyle = c.bgDeep;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(lw * 0.6, -lw * 0.12, lw * 0.13, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
  // the bud, a cluster that swells with the bud trait
  if (bud > 0.06) {
    const br = (2 + 7 * bud) * s;
    for (let i = 0; i < 4; i++) {
      const a = -0.7 + i * 0.45;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * br * 0.7, -h + Math.sin(a) * br * 0.5, br * (0.5 + 0.12 * i), 0, Math.PI * 2);
      ctx.fillStyle = mix(c.s2, c.bgSurface, 0.14 + i * 0.07);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, -h - br * 0.15, br * 0.95, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s2, 0.24);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -h - br * 0.28, br * 0.95, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
    ellipse(ctx, -br * 0.3, -h - br * 0.6, br * 0.34, br * 0.2, -0.5);
    ctx.fillStyle = lighten(c.s2, 0.5);
    ctx.fill();
  }
  ctx.restore();
}

/** The soil the row of plants stands in. */
export function drawSoil(ctx, c, o = {}) {
  const y = SOIL.base;
  rr(ctx, SOIL.x, y + 4, SOIL.x1 - SOIL.x, 26, 8);
  ctx.fillStyle = darken(c.waste, 0.45);
  ctx.fill();
  rr(ctx, SOIL.x, y, SOIL.x1 - SOIL.x, 26, 8);
  ctx.fillStyle = mix(c.waste, c.bgDeep, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(SOIL.x + 6, y + 5);
  ctx.lineTo(SOIL.x1 - 6, y + 5);
  ctx.strokeStyle = mix(c.waste, c.bgSurface, 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (o.grass !== false) {
    for (let i = 0; i < 14; i++) {
      const gx = SOIL.x + 18 + i * ((SOIL.x1 - SOIL.x - 36) / 13);
      const gh = 7 + ((i * 7) % 9);
      ctx.beginPath();
      ctx.moveTo(gx, y + 2);
      ctx.lineTo(gx + 3, y + 2 - gh);
      ctx.strokeStyle = mix(c.s3, c.bgSurface, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

/**
 * The three vegetables the mustard panel can make, drawn as themselves. These
 * are the real varieties the Lens promises: wild mustard, Brassica oleracea,
 * gave cabbage by keeping the biggest leaves, cauliflower by keeping the
 * biggest buds and kohlrabi by keeping the fattest stems. o: { on, t }
 */
export function drawVeg(ctx, c, x, base, s, id, on, t) {
  const leaf = mix(c.s3, c.bgSurface, 0.12);
  const leafLo = mix(c.s3, c.bgDeep, 0.25);
  const dim = on ? 1 : 0.55;
  ctx.save();
  ctx.globalAlpha = dim;
  const outer = (lx, ly, rx, ry, rot, col) => {
    ellipse(ctx, lx, ly + 3, rx, ry, rot);
    ctx.fillStyle = leafLo;
    ctx.fill();
    ellipse(ctx, lx, ly, rx, ry, rot);
    ctx.fillStyle = col;
    ctx.fill();
  };
  if (id === 'leaf') {
    // cabbage: a head of leaves wrapped one over another
    for (let i = 0; i < 5; i++) {
      const a = -0.5 + i * 0.28;
      outer(x + Math.cos(a) * 30 * s, base - 30 * s + Math.sin(a) * 8 * s, 30 * s, 20 * s, a * 0.6, mix(leaf, c.bgSurface, i * 0.07));
    }
    ctx.beginPath();
    ctx.arc(x, base - 32 * s, 22 * s, 0, Math.PI * 2);
    ctx.fillStyle = lighten(leaf, 0.22);
    ctx.fill();
    ellipse(ctx, x - 8 * s, base - 40 * s, 9 * s, 5 * s, -0.5);
    ctx.fillStyle = lighten(leaf, 0.5);
    ctx.fill();
  } else if (id === 'bud') {
    // cauliflower: a white curd over big leaves
    for (let i = 0; i < 4; i++) {
      const a = 0.25 + i * 0.5;
      outer(x + Math.cos(a) * 30 * s, base - 18 * s + Math.sin(a) * 5 * s, 26 * s, 15 * s, a, mix(leaf, c.bgSurface, 0.12 * i));
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 17 * s, base - 40 * s + Math.sin(a) * 13 * s, 13 * s, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? lighten(c.glass, 0.62) : lighten(c.glass, 0.45);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, base - 42 * s, 20 * s, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.glass, 0.7);
    ctx.fill();
    ellipse(ctx, x - 7 * s, base - 50 * s, 8 * s, 4 * s, -0.5);
    ctx.fillStyle = lighten(c.glass, 0.92);
    ctx.fill();
  } else {
    // kohlrabi: a fat stem swollen above the soil, leaves off the top
    rr(ctx, x - 20 * s, base - 20 * s, 40 * s, 24 * s, 11 * s);
    ctx.fillStyle = leafLo;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, base - 22 * s, 21 * s, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.s5, c.bgSurface, 0.18);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, base - 25 * s, 21 * s, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.s5, c.bgSurface, 0.05);
    ctx.fill();
    ellipse(ctx, x - 8 * s, base - 33 * s, 8 * s, 4 * s, -0.5);
    ctx.fillStyle = lighten(c.s5, 0.5);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const a = -0.7 + i * 0.7;
      outer(x + Math.cos(a) * 24 * s, base - 48 * s + Math.sin(a) * 4 * s, 22 * s, 12 * s, a, mix(leaf, c.bgSurface, i * 0.08));
    }
  }
  ctx.restore();
}

// -- the models ----------------------------------------------------------------------

/**
 * The dish: CAP drawn cells standing for the whole population, so the dish
 * empties and fills exactly as the numbers do. Every cell has one fixed rank,
 * and that rank is used for BOTH which cells die and which cells are the
 * changed ones. That is what keeps the drawing honest: the resistant set is
 * always a subset of the living set, so the drug can never appear to kill a
 * cell the numbers say is resistant.
 *
 *   cell.rank < aliveWant   the cell is in the dish
 *   cell.rank < resWant     the cell carries the one-letter change
 */
export class Dish {
  constructor(variation) {
    const rnd = mulberry32(SEED + 11);
    const ranks = new Array(CAP);
    for (let i = 0; i < CAP; i++) ranks[i] = i;
    for (let i = CAP - 1; i > 0; i--) {                 // a fixed shuffle
      const j = (rnd() * (i + 1)) | 0;
      const s = ranks[i]; ranks[i] = ranks[j]; ranks[j] = s;
    }
    this.cells = CELLS.map((p, i) => ({
      x: p.x, y: p.y, r: p.r, rot: p.rot, ph: p.ph,
      rank: ranks[i], in: true, was: true, res: variation,
      dead: 0, pop: 1, tDie: -1, tBorn: -1, dying: false, dieRes: false,
    }));
    this.byRank = [...this.cells].sort((a, b) => a.rank - b.rank);
  }
  /** The changed cell the loupe magnifies: rank 0, and it is always in the dish. */
  get changed() { return this.byRank[0]; }
  get ordinary() { return this.byRank[1] || this.byRank[0]; }
  /**
   * The colony's numbers, pushed into the drawing. t is the colony's own clock,
   * so a cell's death and birth are timed, and nothing moves after the run ends.
   */
  paint(n, r, t) {
    const aliveWant = n > 0 ? Math.max(1, Math.round((CAP * n) / N0)) : 0;
    const resWant = r > 0 ? Math.min(aliveWant, Math.max(1, Math.round((CAP * r) / N0))) : 0;
    for (let i = 0; i < CAP; i++) {
      const c = this.byRank[i];
      c.was = c.in;
      c.in = i < aliveWant;
      if (c.in) {
        c.res = i < resWant;
        if (!c.was) { c.tBorn = t; c.dieRes = c.res; }
        c.dead = 0;
        c.pop = c.tBorn < 0 ? 1 : clamp((t - c.tBorn) / 0.28, 0, 1);
        c.dying = false;
      } else {
        if (c.was) c.tDie = t;
        c.dead = clamp((t - c.tDie) / 0.16, 0, 1);
        c.pop = 0;
        c.dying = true;
      }
    }
    this.aliveWant = aliveWant;
    this.resWant = resWant;
  }
  /** How many changed cells the dish is showing, and whether that is any. */
  get shownChanged() { return (this.resWant || 0) > 0; }
  aliveCells() { return this.byRank.slice(0, this.aliveWant || 0); }
}

/**
 * The colony. reset(route) lays out a course; step(d) advances it and returns the
 * name of the phase that just ended, so the scene can write one log row and pop
 * one chip per phase. Nothing in here changes once the run ends, which is what
 * lets the scene come to rest.
 *
 * Held values (what the card shows) are written only when a phase ends:
 *   shown  { n, share, day, patient, drug, verdict, cleared, alive }
 * Live fields (n, r, phase, pt, t) stop the moment the last phase is over.
 */
export class Colony {
  constructor() { this.reset({ dose: 'low', course: 'stop' }); }

  reset(o = {}) {
    this.def = makeRoute(o);
    this.route = this.def.id;
    this.variation = this.def.variation;
    this.first = o.first ?? false;          // this is a second infection
    this.t = 0;
    this.go = false;                        // the learner has said "give the drug"
    this.drug = 0;                           // 0..1, how much is in the dish
    this.phase = 0;
    this.pt = 0;
    this.done = false;
    this.started = false;
    this.cleared = null;
    this.rows = o.keepRows ? this.rows : [];
    this.dish = new Dish(this.variation);
    const carry = o.carry;
    this.n = N0;
    this.r = this.variation ? (carry != null ? N0 * carry : R0) : 0;
    this.share = this.r / N0;
    this.share0 = this.share;
    this.pool = N0;
    this.pr = this.r;
    this.shown = {
      n: this.n, share: this.share, day: 0, patient: 'fever', drug: '',
      verdict: null, cleared: null, alive: this.n, note: null,
    };
    this._plan();
    this.dish.paint(this.n, this.r, this.t);
    return this;
  }

  /** The phase list for this route, and what is left alive at the end of it. */
  _plan() {
    const d = this.def;
    if (this.route === 'none') {
      this.survS = N0 - this.r;
      this.survR = this.r;
      this.phases = [
        { k: 'dose', s: PH_DOSE }, { k: 'breed', s: PH_BREED },
        { k: 'year', s: YEAR_S }, { k: 'rest', s: PH_REST },
      ];
    } else if (this.first) {
      this.survS = 0;                        // every ordinary cell goes again
      this.survR = this.r;                   // the changed ones are all that is left
      this.phases = [{ k: 'dose', s: S2_DOSE }, { k: 'clear', s: S2_CLEAR }, { k: 'rest', s: S2_REST }];
    } else {
      this.survS = d.sSurv;
      this.survR = d.rSurv;
      this.phases = [
        { k: 'dose', s: PH_DOSE }, { k: 'clear', s: PH_CLEAR }, { k: 'hold', s: PH_HOLD },
        { k: 'breed', s: PH_BREED }, { k: 'rest', s: PH_REST },
      ];
    }
    this.from = { n: this.n, r: this.r };
  }

  get s() { return this.phases[this.phase]?.s ?? 0; }
  get kind() { return this.phases[this.phase]?.k ?? 'rest'; }
  get running() { return !this.done; }
  get u() { return this.s > 0 ? clamp(this.pt / this.s, 0, 1) : 1; }
  /** How far along the course we are, 0..1, for the day track's pin. */
  get dayU() {
    const part = { dose: 0.05, clear: 0.32, hold: 0.05, breed: 0.34, year: 1, rest: 0.04 };
    let u = 0;
    for (let i = 0; i < this.phase; i++) u += part[this.phases[i].k] ?? 0;
    if (this.running) u += (part[this.kind] ?? 0) * this.u;
    return clamp(u / 1.4, 0, 1);
  }
  get patient() { return this.shown.patient; }
  get drugIn() { return this.drug > 0.05 || this.started; }

  /** A full dish with the beat's own course loaded, ready to run. */
  arm(o) { return this.reset(o); }

  /**
   * A second infection in the same patient, a month later, with the same drug.
   * The strain in this patient is now the share the first course left behind,
   * so the dish is re-seeded with that composition and the record is kept.
   */
  second() {
    if (!this.done) return this;
    const c = this.reset({
      dose: this.def.dose, course: this.def.course, variation: this.variation,
      first: true, carry: this.share, keepRows: true,
    });
    c.go = true;
    return c;
  }

  /** The learner has said go: the course runs. */
  start() { this.go = true; return this; }

  step(d) {
    if (this.done || !this.go) return null;
    this.started = true;
    this.t += d;
    this.pt += d;
    this._apply(this.u);
    if (this.pt < this.s) { this._sync(); return null; }
    this.pt = this.s;
    const k = this.kind;
    this._close(k);
    this.phase += 1;
    this.pt = 0;
    if (this.phase >= this.phases.length) { this.done = true; this._settle(); return k; }
    this._sync();
    return k;
  }

  /** What the numbers do inside a phase. */
  _apply(u) {
    const k = this.kind;
    const e = u * u * (3 - 2 * u);
    if (k === 'dose') { this.drug = e; return; }
    if (k === 'clear') {
      this.n = Math.max(0, lerp(this.from.n, this.survS + this.survR, e));
      this.r = Math.max(0, lerp(this.from.r, this.survR, e));
      this.share = this.n > 0 ? this.r / this.n : 0;
      return;
    }
    if (k === 'breed') {
      const pool = this.survS + this.survR;
      if (pool <= 0) { this.n = 0; this.r = 0; this.share = 0; return; }
      const f = Math.pow(N0 / pool, e);
      this.n = pool * f;
      this.r = this.survR * f;
      this.share = this.n > 0 ? this.r / this.n : 0;
      return;
    }
    if (k === 'year') {
      this.share = this.share0 * Math.pow(1 - YEAR_COST, YEAR_GENS * u);
      this.n = N0;
      this.r = N0 * this.share;
    }
  }

  _sync() { this.dish.paint(this.n, this.r, this.t); }

  /** The end of a phase: hold the numbers the card shows, and write one log row. */
  _close(k) {
    const def = this.def;
    const s = this.shown;
    if (k === 'dose') {
      s.drug = def.chip;
      s.patient = 'fever';
      this.rows.push({ text: def.first ? 'same drug, a month later' : `${def.chip} for ${def.days} days`, tone: 'mute' });
      return;
    }
    if (k === 'clear') {
      this.pool = this.n;
      this.pr = this.r;
      s.alive = this.n;
      s.n = this.n;
      s.share = this.share;
      s.day = def.days;
      if (this.n <= 0) {
        s.patient = 'gone';
        s.verdict = def.dead;
        // in Kabir's world an empty dish is the expected result, not a failure
        this.rows.push({ text: '0 alive: no survivors', tone: this.variation ? 'bad' : 'mute' });
      } else {
        s.patient = 'better';
        this.rows.push(this.first
          ? { text: `left: ${count(this.n)} of ${count(N0)}`, tone: 'bad' }
          : { text: `left: ${count(this.n)} ${DOT} ${shareStr(this.share)} changed`, tone: this.share > 0.5 ? 'bad' : 'mute' });
      }
      return;
    }
    if (k === 'hold') {
      s.drug = '';
      s.patient = 'better';
      this.rows.push({ text: def.stopChip, tone: 'mute', dim: true });
      return;
    }
    if (k === 'breed') {
      s.patient = this.share > 0.5 ? 'bad' : 'good';
      s.n = this.n;
      s.share = this.share;
      if (this.pool <= 0) {
        s.verdict = def.dead;
        this.rows.push({ text: def.dead.sub, tone: def.dead.ok ? 'good' : 'bad', dim: true });
        // the note the what-if slide asks for, in the record where it belongs
        if (this.variation) this.rows.push({ text: 'real: resistance found', tone: 'good', dim: true });
        else this.rows.push({ text: 'nothing can adapt', tone: 'mute', dim: true });
      } else {
        s.verdict = this.share > 0.5
          ? { text: 'nearly all changed', ok: false, sub: 'the regrown colony' }
          : { text: 'resistance thrown back', ok: true, sub: 'the regrown colony' };
        this.rows.push(this.route === 'none'
          ? { text: `no drug: all ${count(this.n)} alive`, tone: 'mute' }
          : { text: `regrown: ${shareStr(this.share)} changed`, tone: this.share > 0.5 ? 'bad' : 'good' });
        this.rows.push({ text: s.verdict.sub, tone: 'mute', dim: true });
      }
      return;
    }
    if (k === 'year') {
      s.share = this.share;
      s.day = def.days;
      s.patient = 'good';
      s.verdict = { text: 'the share falls', ok: true, sub: 'no drug, no advantage' };
      this.rows.push({ text: `a year: ${shareStr(this.share0)} ${ARROW} ${shareStr(this.share)}`, tone: 'good' });
      this.rows.push({ text: s.verdict.sub, tone: 'mute', dim: true });
      return;
    }
    if (k === 'rest' && this.first) {
      // what the drug could reach: the ordinary share it found, not the share
      // that is left (everything left is changed, by definition)
      s.cleared = this.from.n > 0 ? 1 - this.share0 : 1;
      const bad = s.cleared < 0.4;
      s.patient = bad ? 'bad' : 'good';
      s.verdict = {
        text: bad ? 'the drug does nothing' : 'the drug clears it',
        ok: !bad,
        sub: 'the same drug again',
      };
      this.cleared = s.cleared;
      this.rows.push({
        text: `2nd: cleared ${Math.round(s.cleared * 100)}%`,
        tone: bad ? 'bad' : 'good',
      });
      if (s.verdict.sub) this.rows.push({ text: s.verdict.sub, tone: 'mute', dim: true });
    }
  }

  _settle() {
    const s = this.shown;
    s.n = this.n;
    s.alive = this.pool;
    s.share = this.share;
  }
}

/**
 * The mustard panel: twelve plants, a trait, and a chooser for fifty generations.
 * step(d) returns 'gen' every generation and 'done' at the end.
 */
export class MustardRun {
  constructor() { this.reset('leaf'); }
  reset(choose = 'leaf') {
    this.choose = choose;
    this.gen = 0;
    this.pt = 0;
    this.done = false;
    this.go = false;
    this.started = false;
    this.shown = { gen: 0, mean: 0.5, veg: 'still wild mustard' };
    this.rnd = mulberry32(SEED + 7);
    this.plants = [];
    for (let i = 0; i < PLANT_N; i++) {
      this.plants.push({
        leaf: 0.5 + (this.rnd() - 0.5) * 0.18,
        bud: 0.5 + (this.rnd() - 0.5) * 0.18,
        stem: 0.5 + (this.rnd() - 0.5) * 0.18,
        ph: this.rnd() * 6.28,
      });
    }
    this.leader = 0;
    this.genShown = 0;
    return this;
  }
  get moving() { return !this.done; }
  mean(id) {
    return this.plants.reduce((a, p) => a + p[id], 0) / this.plants.length;
  }
  spread(id) {
    const m = this.mean(id);
    return Math.sqrt(this.plants.reduce((a, p) => a + (p[id] - m) ** 2, 0) / this.plants.length);
  }
  top() {
    if (this.choose === 'none') return { id: 'none', name: 'nobody chooses', veg: 'still wild mustard' };
    return traitById(this.choose);
  }
  /** One generation: the chosen top three are the parents, the rest are children. */
  breed() {
    const t = this.choose === 'none' ? null : this.choose;
    const src = t
      ? [...this.plants].sort((a, b) => b[t] - a[t]).slice(0, PARENTS)
      : this.plants;
    const kids = [];
    for (const p of this.plants) {
      const a = src[(this.rnd() * src.length) | 0];
      const b = src[(this.rnd() * src.length) | 0];
      const kid = { ph: this.rnd() * 6.28 };
      for (const k of ['leaf', 'bud', 'stem']) {
        const base = (a[k] + b[k]) / 2;
        kid[k] = clamp(base + (this.rnd() + this.rnd() - 1) * MUT * 2, 0.04, 1);
      }
      kids.push(kid);
    }
    this.plants = kids;
    this.gen += 1;
    this.genShown = this.gen;
  }
  step(d) {
    if (this.done || !this.go) return null;
    this.started = true;
    const per = MUSTARD_S / MUSTARD_GENS;
    this.pt += d;
    let out = null;
    while (this.pt >= per && !this.done) {
      this.pt -= per;
      this.breed();
      out = 'gen';
      if (this.gen >= MUSTARD_GENS) { this.done = true; out = 'done'; }
    }
    return out;
  }

  /** The learner has chosen: the panel runs. What the card shows is held. */
  start() { this.go = true; return this; }
  freeze() {
    const t = this.choose === 'none' ? 'leaf' : this.choose;
    this.shown = { gen: this.gen, mean: this.mean(t), veg: this.top().veg };
    return this.shown;
  }
  /** The trait bar: the mean, with the spread drawn around it. */
  drawBar(ctx, c, x, y, w, h, id) {
    const m = this.mean(id);
    const s = this.spread(id);
    rr(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
    ctx.fill();
    const mx = x + w * m;
    const sx = Math.max(2, w * s);
    rr(ctx, clamp(mx - sx, x, x + w - 4), y + 2, Math.min(sx, w), h - 4, (h - 4) / 2);
    ctx.fillStyle = mix(c.bgSurface, c.s3, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(mx, y - 8);
    ctx.lineTo(mx, y + h + 8);
    ctx.strokeStyle = c.s3;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx, y - 12, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.s3;
    ctx.fill();
  }
}
