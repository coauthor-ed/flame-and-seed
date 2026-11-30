/**
 * CaseKit - the shared bench for L08-05-02 "Build the case", the three scenes
 * that open the four drawers of evidence for shared ancestry. Not a scene: no
 * class here extends StoryScene, and nothing is exported as a scene.
 *
 * Borrowed rather than redrawn, because the learner already owns these props
 * (S10.4): the brass Lens is L04-08-06's, the animals with faces are
 * L08-06-03's, the moong seed is L00-01-03's, the bacterium and the bee are
 * L06-03-03's, Kabir is the course's own, and the codon table itself is
 * L06-03-02's, so the code in this scene is the same table the learner read in
 * Book VI.
 *
 * The picture on the board, the four drawers:
 *   LAYERS   a rock column in six bands, oldest at the bottom. One fossil
 *            imprint per band, drawn in rock colour, with the group it is the
 *            first of. A dashed line under the first-fish band carries the
 *            fact the whole drawer rests on: nothing with a backbone below it.
 *   LIMBS    four forelimbs hanging side by side, each drawn from the same bone
 *            plan and reshaped: a human arm, a bat wing with the membrane, a
 *            whale flipper short and fused, a horse leg on one big hoof. The
 *            bone colours are the same in all four, so the eye matches them
 *            without a label.
 *   CODE     one 4x4 block of the course's own codon table with AUG lit, and
 *            six readers standing at it: a bacterium, a moong, a yeast, a bee,
 *            a whale and Kabir. All six read AUG as methionine.
 *   DNA      one gene as a 10 x 10 grid of a hundred letter tiles, compared
 *            letter by letter against a partner. Matched tiles are quiet,
 *            mismatches flash, and the count is exactly the percent on the
 *            card, because the percent IS the count.
 *
 * Numbers (the scene's own; the batch log carries them):
 *   the six bands are 0, 225, 375, 530, 600 and 3 500 million years ago:
 *     first mammals 225 (the real figure is about 225), first tetrapods 375,
 *     first fish 530, first soft-bodied animals 600, oldest bacterial fossils
 *     3 500. Only the order is the argument; the ages are the usual textbook
 *     ones and the Lens card says the column is not to scale.
 *   the gene is 100 letters, the course's own A/T/G/C alphabet, fixed so every
 *     learner compares the same letters. Partners: chimpanzee 99, mouse 85,
 *     moong 60, bacterium 45. The first three are the numbers the slide gives;
 *     45 for a bacterium is the scene's own number for a conserved gene and
 *     is logged for fact-check.
 *   mismatches come in blocks, and every partner takes a prefix of the same
 *     walk: the chimp's one slip is the same tile the mouse's fifteen and the
 *     bacterium's fifty-five include, because the blocks that give way are the
 *     blocks that give way in every comparison.
 *   runs: the Lens sweep 7 s, the bone match 2.6 s, the code read 3.6 s, the
 *     letter compare 1.8 s. Each one is covered by the scene's busy().
 */
import {
  W, H, rr, ellipse, blob, pill, popAt, font, stadium,
  mix, alpha, darken, lighten, drawCard,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawCritter } from '../L08-06-03/BuildTreeKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';
import { drawBacterium, drawBee } from '../L06-03-03/ReadTheTapeKit.js';
import { drawLens } from '../L04-08-06/FourFamiliesKit.js';
import { CODE_TABLE, aaName, beadOfCodon, baseCol, AMINO } from '../L06-03-02/CodebreakerKit.js';

export { drawKabir, drawCritter, drawSeed, drawBacterium, drawBee, drawLens, aaName, baseCol };

/**
 * The fill for a quiet chip: a dim plate whose ink is still bgDeep in both
 * themes, because both bgSurface and label flip polarity together. A chip
 * filled with a mix towards labelMuted or stroke sits at the wrong end of one
 * theme's ramp and the legibility check catches it.
 */
export function quiet(c, k = 0.72) { return mix(c.bgSurface, c.label, k); }

// -- The bench -----------------------------------------------------------------

export const LAY = {
  head: 28,
  drawer: { x: 20, y: 58, w: 450, h: 366 },
  board: { x: 486, y: 58, w: 178, h: 366 },
  rail: { y: 438, h: 62, x: 26, w: 108, gap: 6 },
  deck: { x: 14, y: 52, w: 652, h: 456 },
};
LAY.rail.xs = [26, 140, 254, 368];

export const DRAWER_NAMES = ['rock layers', 'forelimbs', 'the code', 'DNA letters'];
export const DRAWER_SHORT = ['layers', 'bones', 'code', 'DNA'];

/**
 * The four findings, one line each, that fill the case board. Drawer four's row
 * is the partner-independent claim, not one partner's number: the board is a
 * record of what the learner noted, and the number on the read card is whatever
 * partner they were holding when they pressed "Note it". The lines are kept
 * short because the board is 178 px wide and a row holds about 125 of them.
 */
export const FINDINGS = [
  { text: 'fish then land', key: 's1' },
  { text: 'the same bones', key: 's2' },
  { text: 'one table', key: 's3' },
  { text: 'near = alike', key: 's4' },
];
export const CASE_N = FINDINGS.length;
export const CASE_CHIP = 'four witnesses, one case';

/** Pull a drawer front out of the rail. */
export function drawerSlot(i) {
  return { x: LAY.rail.xs[i], y: LAY.rail.y, w: LAY.rail.w, h: LAY.rail.h };
}

// -- Drawer one: the rock column -----------------------------------------------

/**
 * The six bands, newest at the top. `first` is the group this band is the
 * first of, and is null for the topmost band, which is simply today.
 */
export const BANDS = [
  { age: 0, first: null, who: 'whale', tag: 'today' },
  { age: 225, first: 'mammals', who: 'mouse', tag: 'first mammals' },
  { age: 375, first: 'land animals', who: 'frog', tag: 'first land animals' },
  { age: 530, first: 'fish', who: 'shark', tag: 'first fish' },
  { age: 600, first: 'soft bodies', who: 'medusa', tag: 'first soft bodies' },
  { age: 3500, first: 'single cells', who: 'microbes', tag: 'first single cells' },
];
export const N_BANDS = BANDS.length;
export const MAX_MA = 3500;
export const FIND_YEARS = 200;   // years of digging on every continent, with no rabbit
export const FISH_BAND = 3;                    // the index of the first-fish band
export const RABBIT_LINE = 'no rabbit below this line';
export const ORDER_CHIP = 'fish, then land, then mammals';

export const COL = { x: 34, y: 92, w: 200, h: 288 };
export const COL_READ = { x: 246, y: 92, w: 210, h: 288 };
/** The one line of the drawer that names what the sweep has reached. */
export const LAYER_FOOT = 404;
export const LAYER_HEAD = 112;

/** The top of a band and its height. Bands are the same height within a box. */
export const BAND_H = 48;
export function bandH(b = COL) { return b.h / N_BANDS; }
export function bandTop(i, b = COL) { return b.y + i * bandH(b); }
export function bandMid(i, b = COL) { return b.y + (i + 0.5) * bandH(b); }

/** How many years back the Lens has run, as a number the slider can hold. */
export function yearsOf(u) { return Math.round(MAX_MA * u / 50) * 50; }

/** Which band the Lens is in at u (0 at the top of the column, 1 at the foot). */
export function bandAt(u) {
  return Math.max(0, Math.min(N_BANDS - 1, Math.floor(u * N_BANDS)));
}

/** The rock of a band: warmer and lighter as it comes up, so the column reads. */
export function rockCol(c, i) {
  const k = 0.30 + 0.09 * i;
  return mix(c.bgSurface, i % 2 ? c.s2 : c.s8, k);
}
/** The imprint colour: pale bone, so every fossil reads as a fossil. */
export function fossilCol(c) { return mix(c.wood, c.label, 0.5); }

/** A soft-bodied animal, the band below the fish. Five primitives. */
function drawMedusa(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y - r * 0.1, r, Math.PI, 0);
  ctx.fillStyle = darken(col, 0.3); ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - r * 0.16, r, Math.PI, 0);
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const s of [-1, -0.35, 0.35, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * r * 0.75, y - r * 0.16);
    ctx.quadraticCurveTo(x + s * r * 1.1, y + r * 0.35, x + s * r * 0.7, y + r * 0.8);
    ctx.stroke();
  }
  ellipse(ctx, x - r * 0.32, y - r * 0.5, r * 0.28, r * 0.16, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

/** A mat of single cells, the bottom band. */
function drawMicrobes(ctx, c, x, y, r, col, t) {
  for (let i = 0; i < 7; i++) {
    const a = i * 2.399;
    const rr2 = r * 0.9 * Math.sqrt(i / 7);
    const px = x + Math.cos(a) * rr2;
    const py = y + Math.sin(a) * rr2 * 0.7;
    const b = r * 0.3;
    ctx.beginPath();
    ctx.arc(px, py + b * 0.25, b, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.32); ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, b, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, px - b * 0.3, py - b * 0.35, b * 0.28, b * 0.16, -0.5);
    ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  }
}

/** Kabir's rabbit: a small animal with a face and two long ears. */
export function drawRabbit(ctx, c, x, y, r, col, o = {}) {
  const t = o.t ?? 0;
  const ear = o.ear ?? 0;                       // 0 down .. 1 up
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (const s of [-1, 1]) {
    const a = -Math.PI / 2 - s * 0.34 * (0.35 + 0.65 * ear);
    const L = r * 1.5;
    const ex = x + s * r * 0.3 + Math.cos(a) * L * 0.4;
    const ey = y - r * 0.3 + Math.sin(a) * L;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(a + Math.PI / 2);
    ellipse(ctx, 0, 0, r * 0.26, L * 0.5);
    ctx.fillStyle = darken(col, 0.3); ctx.fill();
    ellipse(ctx, 0, -r * 0.06, r * 0.26, L * 0.5);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, 0, -r * 0.06, r * 0.12, L * 0.32);
    ctx.fillStyle = mix(col, c.s4, 0.6); ctx.fill();
    ctx.restore();
  }
  ellipse(ctx, x, y + r * 0.28, r * 0.86, r * 0.6);
  ctx.fillStyle = darken(col, 0.3); ctx.fill();
  ellipse(ctx, x, y + r * 0.22, r * 0.86, r * 0.6);
  ctx.fillStyle = col; ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - r * 0.24, r * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3); ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - r * 0.3, r * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.42, y - r * 0.22, r * 0.42, r * 0.3, -0.25);
  ctx.fillStyle = mix(col, c.bgDeep, 0.22); ctx.fill();
  ellipse(ctx, x - r * 0.2, y - r * 0.44, r * 0.16, r * 0.2);
  ctx.fillStyle = c.bgDeep; ctx.fill();
  ellipse(ctx, x + r * 0.2, y - r * 0.44, r * 0.16, r * 0.2);
  ctx.fillStyle = c.bgDeep; ctx.fill();
  ellipse(ctx, x - r * 0.22, y - r * 0.46, r * 0.06, r * 0.08);
  ctx.fillStyle = c.label; ctx.fill();
  ellipse(ctx, x + r * 0.18, y - r * 0.46, r * 0.06, r * 0.08);
  ctx.fillStyle = c.label; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.16);
  ctx.lineTo(x, y - r * 0.02);
  ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.stroke();
  if (o.mood === 'happy') {
    ctx.beginPath();
    ctx.arc(x, y - r * 0.04, r * 0.2, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

/** The fossil in a band, drawn in rock colour so it reads as an imprint. */
export function drawFossil(ctx, c, band, x, y, s, t, o = {}) {
  const col = o.col ?? fossilCol(c);
  if (band.who === 'medusa') { drawMedusa(ctx, c, x, y, s * 0.72, col); return; }
  if (band.who === 'microbes') { drawMicrobes(ctx, c, x, y, s * 1.05, col, t); return; }
  if (band.who === 'rabbit') { drawRabbit(ctx, c, x, y, s * 0.8, col, { t, ...o }); return; }
  drawCritter(ctx, c, band.who, x, y, s, { col, t, alpha: o.alpha, pop: o.pop });
}

/**
 * The rock column, with the bands, the imprints already passed, and the Lens
 * wherever the run has it. o: { lit (count of bands revealed from the top),
 * u (0..1 the Lens's place), t, rabbit (band index or -1), showLens }
 */
export function drawColumn(ctx, c, o = {}) {
  const b = o.box ?? COL;
  // every band position is read off this box, not off the module default: the
  // what-if column is shorter than COL, and a band drawn on the wrong grid puts
  // the ghost slot in the fish layer instead of the one below it
  const bh = bandH(b);
  const t = o.t ?? 0;
  ctx.save();
  rr(ctx, b.x - 6, b.y - 6, b.w + 12, b.h + 12, 10);
  ctx.fillStyle = darken(mix(c.bgSurface, c.waste, 0.5), 0.35);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 7);
  ctx.fillStyle = mix(c.bgSurface, c.waste, 0.4);
  ctx.fill();
  for (let i = 0; i < N_BANDS; i++) {
    const y = bandTop(i, b);
    const on = i < (o.lit ?? 0);
    const col = rockCol(c, i);
    ctx.beginPath();
    ctx.moveTo(b.x, y + 2);
    for (let k = 0; k <= 8; k++) {
      const u = k / 8;
      ctx.lineTo(b.x + u * b.w, y + 2 + Math.sin(u * 6 + i * 1.7) * 2.5);
    }
    ctx.lineTo(b.x + b.w, y + bh);
    for (let k = 8; k >= 0; k--) {
      const u = k / 8;
      ctx.lineTo(b.x + u * b.w, y + bh - 2 + Math.sin(u * 6 + (i + 1) * 1.7) * 2.5);
    }
    ctx.closePath();
    ctx.fillStyle = on ? col : mix(c.bgSurface, c.waste, 0.3);
    ctx.fill();
    // a lighter lip along the top of each band, so the layers read as layers
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const u = k / 8;
      const py = y + 2 + Math.sin(u * 6 + i * 1.7) * 2.5;
      k ? ctx.lineTo(b.x + u * b.w, py) : ctx.moveTo(b.x + u * b.w, py);
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = on ? lighten(col, 0.3) : mix(c.bgSurface, c.waste, 0.24);
    ctx.stroke();
  }
  // the first-fish line: the fact the whole drawer rests on
  const fy = bandTop(FISH_BAND, b) - 3;
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = alpha(c.warning, (o.lit ?? 0) > FISH_BAND ? 0.95 : 0.35);
  ctx.beginPath();
  ctx.moveTo(b.x - 4, fy);
  ctx.lineTo(b.x + b.w + 4, fy);
  ctx.stroke();
  ctx.restore();
  // the fossils, one per band, from the top down
  for (let i = 0; i < N_BANDS; i++) {
    if (i >= (o.lit ?? 0)) continue;
    const pop = o.lit === i + 1 ? Math.max(0, 1 - (o.litT ?? 1)) : 0;
    drawFossil(ctx, c, BANDS[i], b.x + 44, bandMid(i, b), 16, t, { pop, alpha: 0.96 });
    pill(ctx, c, `${BANDS[i].age} Ma`, b.x + b.w - 8, bandMid(i, b),
      { bg: BANDS[i].first ? c.warning : quiet(c), size: 14, align: 'right' });
  }
  // the rabbit, when the what-if puts it in the rock
  if (o.rabbit != null && o.rabbit >= 0) {
    const ry = bandMid(o.rabbit, b) + 14;
    drawRabbit(ctx, c, b.x + 54, ry, 15, c.bad, { t, ear: 1, mood: o.rabbitBad ? 'oops' : 'happy' });
  }
  ctx.restore();
}

/** The brass Lens, wherever the run has carried it down the column. */
export function drawColumnLens(ctx, c, u, t, b = COL) {
  const y = b.y + Math.max(0, Math.min(1, u)) * b.h;
  drawLens(ctx, c, { cx: b.x + b.w * 0.23, cy: y, r: 30, t, handle: true });
}

// -- Drawer two: the four forelimbs --------------------------------------------

/**
 * The bone plan, and the four shapes it is drawn in. Every limb is the same
 * plan - one upper bone, two lower, a cluster of wrist bones, five sets of
 * fingers - and what differs is proportion and what is drawn around the bones:
 *
 *   arm      a human arm, hanging, five fingers of middling length, the thumb
 *            set a little apart.
 *   wing     a bat wing. The upper bone and forearm are short, the four long
 *            fingers are three times the arm's length and the web between them
 *            is the membrane, drawn as a fan that follows the digits.
 *   flipper  a whale flipper. Short, broad, the five fingers packed so close
 *            the web between them is all one paddle.
 *   leg      a horse leg. One finger has taken over as the hoof and the other
 *            four have shrunk to splints, which is why it has a "one hoof"
 *            shape and still carries the same five.
 *
 * `dg` is the finger length, `spread` how far the fan opens (radians between
 * neighbours), and `web` whether the space between the fingers is drawn.
 */
export const LIMBS = [
  {
    id: 'arm', name: 'human arm', col: 's1',
    hum: 42, lo: 38, wr: 11, dg: 40, spread: 0.32, web: false,
    hoof: false, thumb: 1,
  },
  {
    id: 'wing', name: 'bat wing', col: 's5',
    hum: 30, lo: 40, wr: 10, dg: 84, spread: 0.30, web: true,
    hoof: false, thumb: 0,
  },
  {
    id: 'flipper', name: 'whale flipper', col: 's2',
    hum: 34, lo: 22, wr: 20, dg: 30, spread: 0.30, web: true,
    hoof: false, thumb: 0,
  },
  {
    id: 'leg', name: 'horse leg', col: 's3',
    hum: 42, lo: 40, wr: 12, dg: 40, spread: 0.24, web: false,
    hoof: true, thumb: 0,
  },
];
export const LIMB_XS = [80, 194, 308, 422];
export const LIMB_NAME_Y = 288;
export const LIMB_TOP = 104;
export const BONE_KEYS = ['s2', 's7', 's1', 's5', 's4'];   // upper, radius, ulna, wrist, digits
export const BONE_LABELS = ['1 upper bone', '2 lower bones', 'wrist cluster', '5 fingers'];

/** One bone: a filled capsule with a cushion, a knob at each end and a shine. */
function bone(ctx, c, x0, y0, x1, y1, w, col) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const L = Math.hypot(x1 - x0, y1 - y0);
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(a);
  stadium(ctx, 0, -w / 2 + 3, L, w + 3);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  stadium(ctx, 0, -w / 2, L, w);
  ctx.fillStyle = col;
  ctx.fill();
  stadium(ctx, w * 0.3, -w * 0.33, Math.max(2, L - w * 0.7), w * 0.24);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  for (const k of [0, L]) {
    ctx.beginPath();
    ctx.arc(k, 0, w * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.18);
    ctx.fill();
  }
  ctx.restore();
}

/** Where finger k's three joints sit, given the wrist. */
function fingerPath(wx, wy, a, len, s, wD) {
  const step = (ang, d) => [wx + Math.sin(ang) * d, wy + Math.cos(ang) * d];
  const j1 = step(a, len * 0.42);
  const j2 = step(a - 0.16, len * 0.78);
  const tip = step(a - 0.30, len);
  return { j1, j2, tip, wD };
}

/**
 * One forelimb, hanging down, drawn from the shared bone plan.
 * o: { t, on (0..1 how much has been drawn), flash (group index or -1) }
 */
export function drawLimb(ctx, c, spec, cx, top, s, o = {}) {
  const on = o.on ?? 1;
  const flash = o.flash ?? -1;
  const g = (i) => (flash === i ? lighten(c[BONE_KEYS[i]], 0.42) : c[BONE_KEYS[i]]);
  const elbowY = top + spec.hum * s;
  const wristY = elbowY + spec.lo * s;
  const fan = spec.dg * s;
  const spread = spec.spread;
  // the four fingers fan evenly; the thumb, if there is one, sits outside them
  const first = spec.thumb ? -2.1 : -2;
  const ang = (k) => (first + k) * spread;
  const digW = (k) => {
    if (spec.hoof && k !== 2) return 5.5 * s;            // the shrunken splints
    if (spec.hoof) return 12 * s;                          // the hoof
    return (spec.dg > 50 ? 5 * s : 7.5 * s);
  };
  const digLen = (k) => (spec.hoof && k !== 2 ? fan * 0.26 : fan);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;

  // the web or the paddle, drawn first so the bones sit on top of it
  if (spec.web && on > 0.4) {
    const tipXs = [], tipYs = [];
    for (let k = 0; k < 5; k++) {
      const a = ang(k);
      const d = digLen(k);
      tipXs.push(cx + Math.sin(a - 0.30) * d);
      tipYs.push(wristY + Math.cos(a - 0.30) * d);
    }
    ctx.beginPath();
    ctx.moveTo(cx - 8 * s, wristY - 6 * s);
    for (let k = 0; k < 5; k++) ctx.lineTo(tipXs[k], tipYs[k]);
    for (let k = 4; k >= 0; k--) ctx.lineTo(cx + Math.sin(ang(k)) * 10 * s, wristY + Math.cos(ang(k)) * 10 * s);
    ctx.closePath();
    ctx.fillStyle = alpha(c[spec.col], 0.24);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = alpha(c[spec.col], 0.5);
    ctx.stroke();
  }
  // the shoulder the whole limb hangs from
  ctx.beginPath();
  ctx.arc(cx, top, 15 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(g(0), 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, top - 2 * s, 15 * s, 0, Math.PI * 2);
  ctx.fillStyle = g(0);
  ctx.fill();
  ellipse(ctx, cx - 5 * s, top - 7 * s, 5 * s, 3 * s, -0.4);
  ctx.fillStyle = lighten(g(0), 0.5);
  ctx.fill();

  if (on > 0.02) bone(ctx, c, cx, top, cx, elbowY, 14 * s, g(0));
  if (on > 0.2) {
    bone(ctx, c, cx - 5 * s, elbowY, cx - 4 * s, wristY, 9 * s, g(1));
    bone(ctx, c, cx + 5 * s, elbowY, cx + 4 * s, wristY, 9 * s, g(2));
  }
  if (on > 0.38) {
    for (let k = 0; k < 5; k++) {
      const a = ang(k);
      const wx = cx + Math.sin(a) * 8 * s;
      const wy = wristY + Math.cos(a) * 5 * s;
      ctx.beginPath();
      ctx.arc(wx, wy, 6.5 * s, 0, Math.PI * 2);
      ctx.fillStyle = g(3);
      ctx.fill();
    }
  }
  if (on > 0.55) {
    for (let k = 0; k < 5; k++) {
      const a = ang(k);
      const wx = cx + Math.sin(a) * 8 * s;
      const wy = wristY + Math.cos(a) * 5 * s;
      const wD = digW(k);
      const p = fingerPath(wx, wy, a, digLen(k), s, wD);
      bone(ctx, c, wx, wy, p.j1[0], p.j1[1], wD, g(4));
      bone(ctx, c, p.j1[0], p.j1[1], p.j2[0], p.j2[1], wD * 0.86, g(4));
      bone(ctx, c, p.j2[0], p.j2[1], p.tip[0], p.tip[1], wD * 0.72, g(4));
      if (spec.hoof && k === 2) {
        // the hoof: a wedge, not a ball
        ctx.beginPath();
        ctx.moveTo(p.tip[0] - 12 * s, p.tip[1] - 5 * s);
        ctx.lineTo(p.tip[0] + 12 * s, p.tip[1] - 5 * s);
        ctx.lineTo(p.tip[0] + 8 * s, p.tip[1] + 15 * s);
        ctx.lineTo(p.tip[0] - 8 * s, p.tip[1] + 15 * s);
        ctx.closePath();
        ctx.fillStyle = darken(c.s3, 0.45);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(p.tip[0] - 12 * s, p.tip[1] - 8 * s);
        ctx.lineTo(p.tip[0] + 12 * s, p.tip[1] - 8 * s);
        ctx.lineTo(p.tip[0] + 9 * s, p.tip[1] + 11 * s);
        ctx.lineTo(p.tip[0] - 9 * s, p.tip[1] + 11 * s);
        ctx.closePath();
        ctx.fillStyle = c.s3;
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// -- Drawer three: the code ----------------------------------------------------

/** The 4x4 block of the table with AUG in it, at (x, y), 4 columns of 30 px. */
export const CODE_CELL = 34;
/**
 * The block of the table this drawer shows: the four rows that start with A.
 * AUG sits in the AU row under the last letter, which is the cell the whole
 * drawer is about, so the block has to be this one and not the U block.
 */
export const CODE_4 = ['AA', 'AC', 'AG', 'AU'];
export const CODE_3 = ['U', 'C', 'A', 'G'];
export const CODE_BOX = { x: 74, y: 130, w: CODE_CELL * 4, h: CODE_CELL * 4 };
export const CODE_ROW_X = 50;              // the pair label down the left
export const START = 'AUG';

/** The amino-acid bead a cell names, and whether the cell is the start codon. */
export function codeAt(col, row) {
  const two = CODE_4[row];
  const one = CODE_3[col];
  const codon = two + one;
  return { codon, bead: beadOfCodon(codon) };
}

/** Where cell (col, row) sits, so the scene can point at the start codon. */
export function cellPos(col, row) {
  return {
    x: CODE_BOX.x + col * CODE_CELL,
    y: CODE_BOX.y + row * CODE_CELL,
    w: CODE_CELL - 4,
    h: CODE_CELL - 4,
  };
}
export const AUG_CELL = cellPos(3, 3);

/**
 * The block, with the two keys of the table along the top and the left, and
 * AUG lit. The labels are the table's own: a pair of letters down the side, a
 * third letter across the top.
 */
export function drawCodeBlock(ctx, c, o = {}) {
  const b = CODE_BOX;
  // the block carries no title of its own: the drawer's own name chip already
  // says what this is, and two titles at the top of a card collide
  drawCard(ctx, c, b.x - 30, b.y - 32, b.w + 44, b.h + 46);
  for (let k = 0; k < 4; k++) {
    pill(ctx, c, CODE_3[k], b.x + k * CODE_CELL + (CODE_CELL - 4) / 2, b.y - 14,
      { bg: quiet(c), size: 14 });
  }
  for (let r = 0; r < 4; r++) {
    pill(ctx, c, CODE_4[r], CODE_ROW_X, b.y + r * CODE_CELL + (CODE_CELL - 4) / 2,
      { bg: quiet(c), size: 14 });
    for (let k = 0; k < 4; k++) {
      const { bead } = codeAt(k, r);
      const x = b.x + k * CODE_CELL;
      const y = b.y + r * CODE_CELL;
      const lit = o.lit && CODE_4[r] + CODE_3[k] === o.lit;
      rr(ctx, x - 1, y + 4, CODE_CELL - 2, CODE_CELL - 2, 7);
      ctx.fillStyle = darken(c.bgDeep, 0.25); ctx.fill();
      rr(ctx, x, y, CODE_CELL - 4, CODE_CELL - 4, 6);
      ctx.fillStyle = lit ? c.good : mix(c.bgDeep, c.stroke, 0.62);
      ctx.fill();
      ctx.fillStyle = lit ? c.bgDeep : c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bead ?? 'stop', x + (CODE_CELL - 4) / 2, y + (CODE_CELL - 4) / 2 + 1, CODE_CELL - 8);
    }
  }
  return AUG_CELL;
}

/** The six readers, in two rows of three, and which one is lit. */
export const READERS = [
  { id: 'bacterium', name: 'bacterium', col: 's3' },
  { id: 'moong', name: 'moong', col: 's4' },
  { id: 'yeast', name: 'yeast', col: 's2' },
  { id: 'bee', name: 'bee', col: 's8' },
  { id: 'whale', name: 'whale', col: 's1' },
  { id: 'kabir', name: 'Kabir', col: 's6' },
];
export const READER_XS = [68, 136, 204, 272, 340, 408];
export const CODE_HEAD_X = CODE_BOX.x + CODE_CELL * 1.5;
export const CODE_HEAD_Y = CODE_BOX.y - 14;
export const READER_Y = 326;
export const READER_HW = 30;          // half the width of a reader's plinth

/** A yeast cell: a blob with a bud, and a face. */
function drawYeast(ctx, c, x, y, r, col, t) {
  const b = r * 0.46;
  ctx.beginPath();
  ctx.arc(x + r * 0.82, y - r * 0.3, b, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3); ctx.fill();
  ctx.beginPath();
  ctx.arc(x + r * 0.82, y - r * 0.34, b, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  blob(ctx, x, y + r * 0.2, r, r * 0.82, 6, 0.1, t * 1.6);
  ctx.fillStyle = darken(col, 0.32); ctx.fill();
  blob(ctx, x, y + r * 0.14, r, r * 0.82, 6, 0.1, t * 1.6);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.3, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.3, y - r * 0.02, r * 0.14, r * 0.18);
    ctx.fillStyle = c.bgDeep; ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.3, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.6); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.stroke();
}

/** One reader at a station, with its codon chip when it is the one reading. */
/** The read panel: one chip a row, the group that band is the first of. */
export function drawAppearList(ctx, c, lit, head, b = COL_READ) {
  const hy = b.y + 20;
  rr(ctx, b.x, b.y + 4, b.w, b.h, 11);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.35);
  ctx.fill();
  pill(ctx, c, head, b.x + b.w / 2, hy, { bg: c.accent, size: 15 });
  for (let i = 0; i < N_BANDS; i++) {
    const on = i < lit;
    const y = b.y + 42 + i * ((b.h - 54) / N_BANDS);
    const name = BANDS[i].first ?? 'everything';
    if (on) {
      pill(ctx, c, name, b.x + 10, y + 18, { bg: c.s1, size: 15, align: 'left' });
    } else {
      pill(ctx, c, name, b.x + 10, y + 18, { bg: quiet(c, 0.45), size: 15, align: 'left' });
      ctx.beginPath();
      ctx.moveTo(b.x + b.w - 30, y + 18);
      ctx.lineTo(b.x + b.w - 16, y + 18);
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.strokeStyle = mix(c.bgDeep, c.stroke, 0.9);
      ctx.stroke();
    }
  }
}

export function drawReader(ctx, c, id, x, y, t, o = {}) {
  const spec = READERS.find((r) => r.id === id);
  const col = c[spec.col];
  const on = o.on ?? false;
  rr(ctx, x - READER_HW, y + 26, READER_HW * 2, 12, 6);
  ctx.fillStyle = darken(c.wood, 0.4); ctx.fill();
  rr(ctx, x - READER_HW, y + 21, READER_HW * 2, 12, 6);
  ctx.fillStyle = c.wood; ctx.fill();
  if (on) {
    ctx.beginPath();
    ctx.arc(x, y - 6, 33 + 3 * Math.sin(t * 5), 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.accent, 0.16);
    ctx.fill();
  }
  if (id === 'bacterium') drawBacterium(ctx, c, x, y - 6, 17, col, t, on);
  else if (id === 'moong') drawSeed(ctx, c, x, y, 1.5, t, { root: 0.35, shoot: 0.3, glow: on, ang: -0.1 });
  else if (id === 'yeast') drawYeast(ctx, c, x, y - 6, 17, col, t);
  else if (id === 'bee') drawBee(ctx, c, x, y - 8, 1.4, t);
  else if (id === 'whale') drawCritter(ctx, c, 'whale', x, y - 4, 17, { col, t, mood: on ? 'happy' : 'calm' });
  else drawKabir(ctx, c, x, y + 21, 0.46, on ? 'think' : 'proud', t);
  pill(ctx, c, spec.name, x, y + 48, { bg: on ? c.accent : quiet(c), size: 14 });
  if (o.codon) pill(ctx, c, o.codon, x, y - 46, { bg: on ? c.good : quiet(c), size: 15 });
}

// -- Drawer four: the gene, letter by letter -----------------------------------

/** The gene: a hundred letters, fixed, so every learner compares the same ones. */
export const GENE = ('ATGGCATTGACGTTACCGGATCCTGACATTGGCATTGACCGGATTCAGTACGTAGCATTGACCGGTAC'
  + 'CATTGACGCAATGGCTTACCGGAATTCAGGCTTGACGTTACCGGATCCTGACATTGGCATTGACCGGA').slice(0, 100);
export const GENE_N = GENE.length;
/** Run lengths, shared by every scene in the family so the two agree. */
export const SWEEP_S = 7;
export const BONE_S = 2.6;
export const READ_S = 3.6;
export const GENE_S = 1.8;
export const MATCH_S = 0.42;
export const READER_EVERY = READ_S / READERS.length;
export const TILE_EVERY = GENE_S / GENE_N;
export const GRID = 10;                       // a 10 x 10 grid of letter tiles
export const TILE = 26;
export const GRID_BOX = { x: 34, y: 100 };

/** The four partners and the percent of the hundred letters that match. */
export const PARTNERS = [
  { id: 'chimp', name: 'chimpanzee', pct: 99, key: 's4' },
  { id: 'mouse', name: 'mouse', pct: 85, key: 's5' },
  { id: 'moong', name: 'moong', pct: 60, key: 's3' },
  { id: 'bacterium', name: 'bacterium', pct: 45, key: 's7' },
];
export const PARTNER_BY_ID = Object.fromEntries(PARTNERS.map((p) => [p.id, p]));

/**
 * The partner's letters: the parent's with `100 - pct` of them changed.
 *
 * Two orthologues are not mismatched evenly. A gene is a set of conserved
 * blocks with variable stretches between them, and the blocks that give way are
 * the same blocks in every comparison, so the slip list is a walk through fixed
 * blocks rather than a scatter. Every partner takes a prefix of it: the
 * chimpanzee's one slip sits inside the mouse's fifteen, and both sit inside the
 * bacterium's fifty-five. The red tiles a learner sees are the same tiles in all
 * four reads, which is the pattern the question in Book VIII, unit five is about.
 *
 * The blocks are sized so each partner's prefix lands on its own count. The
 * bacterium ends with 55 mismatched tiles in runs of 1 to 12, and the 45 that
 * still match are the stretches between them, which is what a conserved gene
 * read letter by letter actually looks like.
 */
// Each comment is how many tiles are spent by the end of that line, and the
// list is chunked so that all four partners' cut points (1, 15, 40, 55) fall on
// a line of their own.
const SLIP_ORDER = [
  34,                                          //  1  the chimpanzee's single slip
  30, 31, 32, 33, 35, 36, 37, 38,               //  9
  79, 80, 71, 72, 73, 74,                       // 15  the mouse's last tile
  75, 76, 77, 78,                               // 19
  14, 15, 16, 17, 18, 19, 20, 21, 22, 12, 13,   // 30
  55, 56, 57, 58, 59, 60, 61, 62, 63, 64,       // 40  the moong's last tile
  88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, // 52
  3, 47, 66,                                    // 55  the bacterium's last tile
];
const OTHER = { A: 'G', T: 'C', G: 'T', C: 'A' };
const PARTNER_SEQ = {};
for (const p of PARTNERS) {
  const a = GENE.split('');
  for (const k of SLIP_ORDER.slice(0, GENE_N - p.pct)) a[k] = OTHER[a[k]] ?? 'A';
  PARTNER_SEQ[p.id] = a.join('');
}
export function partnerSeq(id) { return PARTNER_SEQ[id] ?? GENE; }
export function isSlip(id, i) { return partnerSeq(id)[i] !== GENE[i]; }

/** The 10 x 10 grid of letters, both strands, mismatches called out. o: { shown, t } */
export function drawGeneGrid(ctx, c, id, o = {}) {
  const b = GRID_BOX;
  const tile = o.tile ?? TILE;
  const shown = o.shown ?? GENE_N;
  const seq = partnerSeq(id);
  for (let r = 0; r < GRID; r++) {
    for (let k = 0; k < GRID; k++) {
      const i = r * GRID + k;
      if (i >= shown) continue;
      const x = b.x + k * tile;
      const y = b.y + r * tile;
      const slip = seq[i] !== GENE[i];
      const pop = slip && i === shown - 1 ? 1.12 : 1;
      const s = tile - 4;
      rr(ctx, x - 1, y + (tile - s) / 2 + 3, s + 3, s + 3, 6);
      ctx.fillStyle = darken(c.bgDeep, 0.25);
      ctx.fill();
      rr(ctx, x, y + (tile - s) / 2, s, s, 5);
      ctx.fillStyle = slip ? c.bad : mix(c.bgDeep, c.stroke, 0.62);
      ctx.fill();
      ctx.fillStyle = slip ? c.bgDeep : c.label;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(GENE[i], x + s / 2, y + tile / 2);
      if (slip) {
        ctx.beginPath();
        ctx.arc(x + s - 5, y + (tile - s) / 2 + 5, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = c.label;
        ctx.fill();
      }
    }
  }
  return { w: GRID * tile, h: GRID * tile };
}

/** The big percent, on its own card, with the partner's name. */
export const READ_BOX = { x: 322, y: 120, w: 134, h: 164 };
export function drawReadCard(ctx, c, id, shown, t) {
  const b = READ_BOX;
  const p = PARTNER_BY_ID[id];
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, 'human vs', b.x + b.w / 2, b.y + 22, { bg: c.labelMuted, size: 14 });
  pill(ctx, c, p.name, b.x + b.w / 2, b.y + 44, { bg: c[p.key], size: 15 });
  const done = shown >= GENE_N;
  const pct = done ? p.pct : 0;
  ctx.fillStyle = done ? c.good : c.labelMuted;
  ctx.font = font(c, 800, done ? 42 : 30, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(done ? `${pct}%` : `${Math.round(pct * shown / GENE_N)}%`, b.x + b.w / 2, b.y + 96);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.fillText('letters in 100', b.x + b.w / 2, b.y + 132);
  // the same count as a bar, so the number is not the only reading
  const bx = b.x + 14, bw = b.w - 28, by = b.y + 146;
  rr(ctx, bx, by, bw, 10, 5);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
  ctx.fill();
  rr(ctx, bx, by, Math.max(4, bw * (done ? p.pct : 0) / 100), 10, 5);
  ctx.fillStyle = c[p.key];
  ctx.fill();
}

// -- The case board ------------------------------------------------------------

/** The board on the right: one slot per drawer, filling as they are noted. */
export function drawCaseBoard(ctx, c, noted, o = {}) {
  const b = LAY.board;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, 'the case', b.x + 14, b.y + 22, { bg: c.accent, size: 15, align: 'left' });
  const rows = FINDINGS.length;
  const top = b.y + 44;
  const h = (b.h - 62) / rows;
  for (let i = 0; i < rows; i++) {
    const y = top + h * (i + 0.5);
    const on = noted[i];
    const f = FINDINGS[i];
    rr(ctx, b.x + 8, y - 22, b.w - 16, 44, 9);
    ctx.fillStyle = on ? mix(c.bgSurface, c.good, 0.3) : mix(c.bgDeep, c.bgSurface, 0.55);
    ctx.fill();
    rr(ctx, b.x + 20, y - 9, 18, 18, 5);
    ctx.fillStyle = on ? c.good : mix(c.bgDeep, c.bgSurface, 0.4);
    ctx.fill();
    if (on) {
      ctx.beginPath();
      ctx.moveTo(b.x + 24, y);
      ctx.lineTo(b.x + 28, y + 5);
      ctx.lineTo(b.x + 35, y - 6);
      ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = c.bgDeep;
      ctx.stroke();
    }
    ctx.fillStyle = on ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(DRAWER_SHORT[i], b.x + 44, y - 10);
    ctx.font = font(c, on ? 800 : 700, 14);
    ctx.fillStyle = on ? c.good : c.label;
    ctx.fillText(on ? f.text : 'not yet', b.x + 44, y + 9);
  }
  if (o.pop) {
    const p = popAt(o.pop, 0);
    if (p) pill(ctx, c, CASE_CHIP, b.x + b.w / 2, b.y + b.h - 14, { bg: c.good, size: 14, ...p });
  }
}
export function caseFull(noted) { return noted.filter(Boolean).length === CASE_N; }

// -- Drawer rail and background ------------------------------------------------

/** The four drawer fronts along the bottom, the open one pulled out. */
export function drawRail(ctx, c, open, t) {
  for (let i = 0; i < 4; i++) {
    const s = drawerSlot(i);
    const out = i === open ? 8 : 0;
    const y = s.y - out;
    rr(ctx, s.x, y + 5, s.w, s.h, 9);
    ctx.fillStyle = darken(mix(c.bgSurface, c.waste, 0.45), 0.4);
    ctx.fill();
    rr(ctx, s.x, y, s.w, s.h, 9);
    ctx.fillStyle = i === open ? mix(c.bgSurface, c.wood, 0.24) : mix(c.bgSurface, c.waste, 0.34);
    ctx.fill();
    ctx.strokeStyle = i === open ? c.wood : alpha(c.stroke, 0.7);
    ctx.lineWidth = 3;
    ctx.stroke();
    rr(ctx, s.x + 30, y + 20, s.w - 60, 9, 4.5);
    ctx.fillStyle = darken(c.wood, 0.25);
    ctx.fill();
    rr(ctx, s.x + 30, y + 18, s.w - 60, 9, 4.5);
    ctx.fillStyle = c.wood;
    ctx.fill();
    pill(ctx, c, `${i + 1}. ${DRAWER_SHORT[i]}`, s.x + s.w / 2, y + 44,
      { bg: i === open ? c.accent : quiet(c), size: 14 });
  }
}

/** The open drawer's tray, behind whatever is in it. */
export function drawDrawer(ctx, c, open) {
  const b = LAY.drawer;
  rr(ctx, b.x, b.y + 6, b.w, b.h, 11);
  ctx.fillStyle = darken(mix(c.bgSurface, c.waste, 0.5), 0.45);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 11);
  ctx.fillStyle = mix(c.bgSurface, c.waste, 0.26);
  ctx.fill();
}

/**
 * The drawer's name chip, drawn after the drawer has been filled rather than
 * with it. The rock column's backing plate starts at COL.y - 6, which is under
 * a chip hung at the tray's own top line, and the Lens at the head of the column
 * reaches up into it too. Both are behind the chip, not over it.
 */
export function drawDrawerName(ctx, c, open) {
  const b = LAY.drawer;
  pill(ctx, c, DRAWER_NAMES[open], b.x + 18, b.y + 24, { bg: c.wood, size: 15, align: 'left' });
}

/** A tick or a cross in a circle, for the what-if's breaking case. */
export function drawMark(ctx, c, x, y, ok, r = 13) {
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(ok ? c.good : c.bad, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y);
    ctx.lineTo(x - r * 0.1, y + r * 0.4);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.38, y - r * 0.38);
    ctx.lineTo(x + r * 0.38, y + r * 0.38);
    ctx.moveTo(x + r * 0.38, y - r * 0.38);
    ctx.lineTo(x - r * 0.38, y + r * 0.38);
  }
  ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = c.bgDeep;
  ctx.stroke();
}

/** A crack across the case board: a jagged line that grows from the middle. */
export function drawCrack(ctx, c, x0, y0, x1, y1, u, t) {
  const steps = 9;
  const n = Math.max(0, Math.min(1, u)) * steps;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [k, a] of [[0, c.bad], [1, c.warning]]) {
    ctx.beginPath();
    let px = x0, py = y0;
    ctx.moveTo(px, py);
    for (let i = 1; i <= steps; i++) {
      const jx = x0 + (x1 - x0) * (i / steps) + (i % 2 ? 9 : -7);
      const jy = y0 + (y1 - y0) * (i / steps) + (i % 3 ? 7 : -6);
      if (i <= n) { ctx.lineTo(jx, jy); px = jx; py = jy; }
      else { ctx.lineTo(px, py); break; }
    }
    ctx.lineWidth = a === c.bad ? 5 : 3;
    ctx.strokeStyle = a;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The four witnesses, each with the smallest picture that still says what the
 * witness is: a strip of rock with a dated band, a limb with the plan, the
 * start codon in its block, and a bar of matching letters.
 */
export const WITNESSES = [
  { id: 'rock', name: 'rock layers', short: 'rock', say: 'a fixed order', key: 's1' },
  { id: 'bone', name: 'same bones', short: 'bones', say: 'four jobs', key: 's2' },
  { id: 'code', name: 'one code', short: 'code', say: 'methionine', key: 's3' },
  { id: 'dna', name: 'DNA letters', short: 'DNA', say: '99 of 100', key: 's4' },
];
export const WITNESS_N = WITNESSES.length;

/** The one small picture that stands for a witness. */
function witnessArt(ctx, c, id, x, y, w, h) {
  if (id === 'rock') {
    const bands = [c.s2, c.s8, c.s1, c.s5];
    for (let i = 0; i < 4; i++) {
      const by = y + 18 + i * ((h - 40) / 4);
      rr(ctx, x + 14, by + 3, w - 28, (h - 40) / 4 - 3, 4);
      ctx.fillStyle = darken(bands[i], 0.32); ctx.fill();
      rr(ctx, x + 14, by, w - 28, (h - 40) / 4 - 3, 4);
      ctx.fillStyle = bands[i]; ctx.fill();
      drawFossil(ctx, c, BANDS[i], x + 30, by + ((h - 40) / 4 - 3) / 2, 7, 0,
        { col: mix(c.bgDeep, c.wood, 0.35) });
    }
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.warning;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 18 + 2.5 * ((h - 40) / 4));
    ctx.lineTo(x + w - 10, y + 18 + 2.5 * ((h - 40) / 4));
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (id === 'bone') {
    drawLimb(ctx, c, LIMBS[0], x + w / 2, y + 16, 0.5, { t: 0, on: 1, flash: -1 });
    return;
  }
  if (id === 'code') {
    for (let r = 0; r < 2; r++) {
      for (let k = 0; k < 2; k++) {
        const cx = x + 40 + k * 30, cy = y + 46 + r * 30;
        const lit = k === 1 && r === 1;
        rr(ctx, cx, cy, 26, 26, 5);
        ctx.fillStyle = lit ? c.good : mix(c.bgDeep, c.stroke, 0.62);
        ctx.fill();
        ctx.fillStyle = lit ? c.bgDeep : c.label;
        ctx.font = font(c, 800, 14);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lit ? 'M' : (k + r) % 2 ? 'I' : 'K', cx + 13, cy + 14);
      }
    }
    return;
  }
  // a bar of 20 letters, 18 of them matching
  for (let i = 0; i < 20; i++) {
    const gx = x + 16 + (i % 10) * ((w - 32) / 10);
    const gy = y + 44 + Math.floor(i / 10) * 22;
    const slip = i === 6 || i === 17;
    rr(ctx, gx, gy, (w - 32) / 10 - 4, 18, 4);
    ctx.fillStyle = slip ? c.bad : mix(c.bgDeep, c.stroke, 0.62);
    ctx.fill();
  }
}

/** One witness card: its picture, its name, its finding and its tick. */
export function drawWitness(ctx, c, w, x, y, cw, ch, t, o = {}) {
  const on = o.on ?? false;
  const pop = o.pop ?? 0;
  const s = 1 + 0.05 * pop;
  ctx.save();
  ctx.translate(x + cw / 2, y + ch / 2);
  ctx.scale(s, s);
  ctx.translate(-(x + cw / 2), -(y + ch / 2));
  rr(ctx, x, y + 5, cw, ch, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, cw, ch, 11);
  ctx.fillStyle = on ? mix(c.bgSurface, c.good, 0.16) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = on ? c.good : alpha(c.stroke, 0.8);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  witnessArt(ctx, c, w.id, x, y, cw, ch);
  drawMark(ctx, c, x + cw - 24, y + 22, on, 11);
  pill(ctx, c, w.name, x + cw / 2, y + ch - 44, { bg: c[w.key], size: 14 });
  pill(ctx, c, w.say, x + cw / 2, y + ch - 18, { bg: on ? c.good : quiet(c, 0.45), size: 14 });
  ctx.restore();
}
