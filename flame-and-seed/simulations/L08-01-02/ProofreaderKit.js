/**
 * ProofreaderKit - the Flame and Seed's shared model and drawing for L08-01-02
 * "Proofreader": the hand-shaped copier walking an unzipped template strand, the
 * wrong pair it feels as a bulge or a pinch, the pocket it clips with, the
 * nucleotides that drift in by diffusion, and the repair patrol that walks the
 * finished duplex afterwards. Not a scene: no class export.
 *
 * Reused rather than reinvented (S10.4): the base tokens, base colours, partner
 * map, bond count and the tick/cross mark come from L04-08-03/ChargaffKit, and
 * the two-rail helix look is the one the zipper lesson (L04-08-04) drew. The
 * book IV language is kept: A pairs T, G pairs C, two bonds for A-T and three
 * for G-C, and the new strand is built 5-prime to 3-prime while the template is
 * read 3-prime to 5-prime.
 *
 * Model numbers. The slide gives the three rates and they are the model's own:
 *   the copier's own mistake, 1 in 100,000      slipRate(0)
 *   proofreading catches 99 in 100 of those, so 1 in 10,000,000   leftRate(0)
 *   the repair patrol catches 99 in 100 of the rest, so 1 in 1,000,000,000
 *     and over the 3,000,000,000 letters of a human genome that is 3 slips.
 * Both the catch curve and the patrol's 99 in 100 are the scene's own
 * interpolation between those three numbers: the slide gives the ends only, so
 * the dial between them is stated on the rate card and flagged in the log.
 *
 *   slipRate(u)  1e-5 * (1 + 15 u^3)      the copier's mistake, rising with speed
 *   catchRate(u) 0.99 * (1 - u^1.4)       what proofreading still gets
 *   leftRate(u)  slipRate * (1 - catch)   what survives to be a mutation
 *
 * The rate is per letter copied, so a thousand letters really does leave about
 * nothing at any speed - the genome-scale projection on the rate card is where
 * the difference between the dial's ends shows. The script on screen is
 * magnified: one slip in SLIP_EVERY letters, from a fixed pattern, so every
 * learner gets the same slips at the same columns and only the dial differs
 * (S12.5). The catch roll uses a fixed hardness per slip, so the same run at
 * two speeds is the same run read two ways.
 *
 * The wrong letter is always in the same width class as the letter it should
 * have been - purine with purine, pyrimidine with pyrimidine - so every
 * mismatch drawn is a bulge or a pinch and never a right-width pair. That is
 * the case the slide describes, and the Lens card says the slips are magnified.
 */
import {
  rr, ellipse, blob, stadium, sparkle, pill, darken, lighten, mix, alpha,
  mulberry32, outBack,
} from '../shared/StoryKit.js';
import { baseCol, partnerOf, bondsOf, drawBaseToken, drawEmptyToken, mark } from '../L04-08-03/ChargaffKit.js';

export { baseCol, partnerOf, bondsOf, drawBaseToken, drawEmptyToken, mark };

// -- Where everything sits, in the 680 x 520 design space --------------------------

export const LAY = {
  yHead: 28,
  poolY: 92, poolX: [104, 158, 212, 266], poolR: 15,
  yTop: 178, yBot: 270,                    // the two unzipped rails
  zTop: 156, zBot: 212,                    // zipped, for the patrol beat
  r: 17, pitch: 46, x0: 50, newest: 11,
  yPalm: 104, palmHW: 38, palmHH: 30,      // the palm sits above the template row
  cardA: { x: 20, y: 326, w: 300, h: 118 },
  cardB: { x: 336, y: 326, w: 324, h: 118 },
  yFoot: 498,
};

export const SLIP_EVERY = 6;      // the magnified script: one slip in this many letters
export const RUN_LETTERS = 12;    // the stretch the learner watches
export const GENOME = 3000000000;
export const CREW_CATCH = 0.99;   // the patrol's own 99 in 100
const COMPRESS = 0.011;           // the "copy a thousand" run, letters at a glance
const SCROLL_S = 0.16;
const DUR = { arrive: 0.30, lock: 0.10, feel: 0.32, back: 0.24, clip: 0.20, on: 0.08 };
export const CREW_WALK_S = 5.4;
const CREW_STOP_S = 0.75;

// -- The strand ----------------------------------------------------------------------

/** The template the copier reads, 3-prime to 5-prime, left to right. Cycled. */
export const TEMPLATE =
  'TAGCCATTGACGGCATTCAGGCTAACGTTACGGATCATGACCTTGCAATGCCTACGATCGGTTAACGGTCCATTGACGCA';

export function tmplAt(i) {
  const n = TEMPLATE.length;
  return TEMPLATE[((i % n) + n) % n];
}

/** The letter the new strand must carry under template letter `want`. */
export function partnerFor(want) { return partnerOf(want); }

const PURINES = { A: true, G: true };
export function isPurine(b) { return !!PURINES[b]; }

/** The letter this column gets wrong: always the same width class as the partner. */
export function wrongLetter(col, want) {
  const bag = isPurine(want) ? 'AG' : 'TC';
  return bag[0] === want ? bag[1] : bag[0];
}

/** 1 = the pair is too wide (a bulge), 0 = too narrow (a pinch). */
export function bulgeKind(want) { return isPurine(want) ? 1 : 0; }

/**
 * The magnified script, fixed: the slips are at the same columns for every
 * learner. The phase is picked so the first stretch carries one bulge and one
 * pinch, which are the two cases the slide names.
 */
export function slipAt(k) { return (k + 3) % SLIP_EVERY === 0; }

/** One fixed hardness per slip, so only the dial decides whether it is caught. */
const HARD = (() => {
  const rnd = mulberry32(23);
  const m = [];
  for (let i = 0; i < 512; i++) m.push(rnd());
  return m;
})();
export function slipHard(col) { return HARD[Math.floor(col / SLIP_EVERY) % HARD.length]; }

// -- The speed dial --------------------------------------------------------------------

/** The four speeds of the copier's dial, and the model's rate at each. */
export const SPEEDS = [
  { key: 'slow', label: 'slow', u: 0.00 },
  { key: 'steady', label: 'steady', u: 0.40 },
  { key: 'brisk', label: 'brisk', u: 0.70 },
  { key: 'flat', label: 'flat out', u: 1.00 },
];
export const SPEED_BY_KEY = Object.fromEntries(SPEEDS.map((s) => [s.key, s]));

export function uOf(key) { return (SPEED_BY_KEY[key] ?? SPEEDS[0]).u; }
/** The copier's own mistake rate at speed fraction u. */
export function slipRate(u) { return 1e-5 * (1 + 15 * u * u * u); }
/** What proofreading still catches at speed fraction u. */
export function catchRate(u) { return 0.99 * (1 - Math.pow(u, 1.4)); }
/** What survives both, and becomes a mutation. */
export function leftRate(u) { return slipRate(u) * (1 - catchRate(u)); }
export function afterCrewRate(u) { return leftRate(u) * (1 - CREW_CATCH); }
export function speedScale(u) { return 1 / (1 + 1.6 * u); }
export function caughtLabel(u) { return `${Math.round(catchRate(u) * 100)} in 100 caught`; }

export function group(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

/** "1 in 10,000,000" - the reciprocal, to two significant figures. */
export function oneIn(r) {
  if (!(r > 0)) return 'never';
  const n = 1 / r;
  if (n < 100) return `1 in ${Math.round(n)}`;
  const e = Math.floor(Math.log10(n));
  return `1 in ${group(Math.round(n / Math.pow(10, e - 1)) * Math.pow(10, e - 1))}`;
}

/** A big count, to two significant figures: 300, 17,000, 4,800. */
export function count(n) {
  if (n < 10) return String(Math.round(n));
  const e = Math.floor(Math.log10(n));
  return group(Math.round(n / Math.pow(10, e - 1)) * Math.pow(10, e - 1));
}

/** Slips left in one human copy of the genome at speed fraction u. */
export function genomeLeft(u) { return GENOME * leftRate(u); }
export function genomeAfterCrew(u) { return GENOME * afterCrewRate(u); }

// -- Drawing helpers ---------------------------------------------------------------------

/** One backbone: a rope with a lighter line down it, as Book IV drew the strands. */
export function rail(ctx, c, x0, x1, y, col) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.strokeStyle = darken(col, 0.34);
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
}

export function railCol(c) { return mix(c.glass, c.bgSurface, 0.22); }

/** A direction arrow along a rail, 3 px, with a head: a part tag with no text on it. */
export function dirArrow(ctx, c, x0, x1, y, col, dir = 1) {
  const head = 13;
  const hx = dir > 0 ? x1 : x0;
  ctx.save();
  ctx.strokeStyle = alpha(col, 0.85);
  ctx.fillStyle = alpha(col, 0.85);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0 + (dir > 0 ? 0 : head), y);
  ctx.lineTo(hx - dir * head, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx, y);
  ctx.lineTo(hx - dir * head, y - 8);
  ctx.lineTo(hx - dir * head, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The hydrogen bonds of one rung: two dashes for A-T, three for G-C. */
export function bonds(ctx, c, a, x, yA, yB, o = {}) {
  const n = bondsOf(a) || 2;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const ox = x + (k - (n - 1) / 2) * 9;
    ctx.moveTo(ox, yA + 20);
    ctx.lineTo(ox, yB - 20);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** The pool of free nucleotides, and the one in flight into the active site. */
export function drawSupply(ctx, c, t, o = {}) {
  const { poolX, poolY, poolR } = LAY;
  const letters = 'ATGC';
  const taken = o.flyingLetter ?? null;
  for (let k = 0; k < 4; k++) {
    const b = letters[k];
    const x = poolX[k];
    const y = poolY + Math.sin(t * 1.7 + k * 1.3) * 3;
    if (b === taken) {
      drawEmptyToken(ctx, c, x, poolY, poolR, c.labelMuted);
      continue;
    }
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y + 3, poolR, 0, Math.PI * 2);
    ctx.fillStyle = darken(baseCol(c, b), 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, poolR, 0, Math.PI * 2);
    ctx.fillStyle = baseCol(c, b); ctx.fill();
    ctx.restore();
    drawBaseToken(ctx, c, b, x, y, poolR, t, {});
  }
}

/**
 * A letter in flight: cushion, body, highlight, and NO letter. The colour is the
 * base's own colour everywhere in this course, so the learner can read the
 * incoming letter from the bead; the letter itself appears the moment it seats.
 * A moving token with a letter on it cannot be drawn, because the headless
 * legibility check groups a beat's frames together and then pairs a letter from
 * one frame with the letter's own plate from another, where it no longer fits.
 */
export function drawFlyer(ctx, c, x, y, r, o = {}) {
  const col = baseCol(c, o.letter);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  ctx.restore();
}

/** The letter in flight: a diffusion path from the pool into the active site. */
export function drawFlight(ctx, c, t, o) {
  const u = Math.max(0, Math.min(1, o.u));
  const e = u * u * (3 - 2 * u);
  const x = o.x0 + (o.x1 - o.x0) * e + Math.sin(u * 11) * 11 * (1 - u);
  const y = o.y0 + (o.y1 - o.y0) * e - 26 * Math.sin(Math.PI * e);
  const r = LAY.poolR + (LAY.r - LAY.poolR) * Math.min(1, outBack(u * 1.25));
  drawFlyer(ctx, c, x, y, r, { letter: o.letter });
  return { x, y };
}

/**
 * The copier, the way the Lens says it is: a hand-shaped enzyme. A palm with a
 * face, an arm in from the left, two long fingers that reach past the template
 * to the new letter, a thumb, and a second smaller pocket low on the left that
 * swings open to clip a wrong letter out. o:
 *   y, r, t, grip 0..1 how far it has backed up one column
 *   clip 0..1 how open the clipping pocket is
 *   mood 'work' | 'ouch' | 'happy' | 'wait'
 *   work 0..1 the lamp on its back
 */
export function drawCopier(ctx, c, x, o = {}) {
  const y = o.y ?? LAY.yPalm;
  const hw = o.hw ?? LAY.palmHW;
  const hh = o.hh ?? LAY.palmHH;
  const t = o.t ?? 0;
  const grip = o.grip ?? 0;
  const clip = o.clip ?? 0;
  const cx = x - grip * LAY.pitch;
  // three tones, so the palm, the digits and the arm read as separate parts
  // instead of one flat splat
  const palm = mix(c.s5, c.bgDeep, 0.04);
  const limb = mix(c.s5, c.bgDeep, 0.3);
  const arm = mix(c.s5, c.bgDeep, 0.52);
  const jaw = mix(c.warning, c.bgDeep, 0.25);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;

  // the arm, in from the left and behind the palm
  stadium(ctx, cx - 100, y - 12, 70, 24);
  ctx.fillStyle = darken(arm, 0.3); ctx.fill();
  stadium(ctx, cx - 100, y - 15, 70, 24);
  ctx.fillStyle = arm; ctx.fill();

  // the two fingers, reaching down past the template to the new letter
  for (const s of [-1, 1]) {
    const fx = cx + s * 28;
    const top = y + 6;
    const elbow = y + hh + 16;
    const bot = LAY.yBot - 24;
    rr(ctx, fx - 11, top, 22, elbow - top, 11);
    ctx.fillStyle = darken(limb, 0.32); ctx.fill();
    rr(ctx, fx - 11, top - 3, 22, elbow - top, 11);
    ctx.fillStyle = limb; ctx.fill();
    // the lower half angles in towards the letter it is about to hold
    ctx.save();
    ctx.translate(fx, elbow - 4);
    ctx.rotate(-s * 0.2);
    rr(ctx, -11, 0, 22, bot - elbow + 4, 11);
    ctx.fillStyle = darken(limb, 0.32); ctx.fill();
    rr(ctx, -11, -3, 22, bot - elbow + 4, 11);
    ctx.fillStyle = limb; ctx.fill();
    ctx.restore();
  }

  // the palm: a rounded clamp, one cushion shade, one highlight
  rr(ctx, cx - hw, y - hh + 4, hw * 2, hh * 2, 15);
  ctx.fillStyle = darken(palm, 0.35); ctx.fill();
  rr(ctx, cx - hw, y - hh, hw * 2, hh * 2, 15);
  ctx.fillStyle = palm; ctx.fill();
  ellipse(ctx, cx - hw * 0.4, y - hh * 0.54, hw * 0.34, hh * 0.2, -0.4);
  ctx.fillStyle = lighten(palm, 0.6); ctx.fill();

  // the thumb, on the right, in the digit tone so it reads as its own digit
  ctx.save();
  ctx.translate(cx + hw - 6, y - hh + 4);
  ctx.rotate(0.5);
  rr(ctx, -10, 0, 20, 44, 10);
  ctx.fillStyle = darken(limb, 0.32); ctx.fill();
  rr(ctx, -10, -3, 20, 44, 10);
  ctx.fillStyle = limb; ctx.fill();
  ctx.restore();

  // the second pocket it carries: the clipping jaw, low on the left
  const jx = cx - 64;
  const jy = LAY.yBot - 16;
  ctx.save();
  ctx.translate(jx, jy);
  ctx.rotate(-clip * 0.9);
  rr(ctx, -14, -10, 28, 20, 8);
  ctx.fillStyle = darken(jaw, 0.32); ctx.fill();
  rr(ctx, -14, -13, 28, 20, 8);
  ctx.fillStyle = jaw; ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(jx - 10, jy - 4, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(jaw, 0.45); ctx.fill();

  // the lamp on its back: dark when idle, lit while it works
  const work = o.work ?? 0;
  ctx.beginPath();
  ctx.moveTo(cx, y - hh - 2); ctx.lineTo(cx, y - hh - 16);
  ctx.strokeStyle = darken(palm, 0.25); ctx.lineWidth = 3; ctx.stroke();
  sparkle(ctx, cx, y - hh - 24, 9 + 5 * work, work > 0.05 ? c.warning : mix(palm, c.bgDeep, 0.5));

  // the face
  const blink = Math.sin(t * 1.2 + cx * 0.03) > 0.965 ? 0.2 : 1;
  const squint = o.mood === 'ouch' || o.mood === 'wait';
  for (const s of [-1, 1]) {
    const ex = cx + s * 14;
    const ey = y - 2;
    if (squint) {
      ctx.save();
      ctx.strokeStyle = darken(palm, 0.72); ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 8, ey - 3); ctx.lineTo(ex + 8, ey + 3);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    ellipse(ctx, ex, ey, 9, 10.5 * blink);
    ctx.fillStyle = lighten(palm, 0.92); ctx.fill();
    ellipse(ctx, ex + 2.5, ey + 1, 4.5, 5.5 * blink);
    ctx.fillStyle = darken(palm, 0.8); ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = darken(palm, 0.7); ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (o.mood === 'happy') {
    ctx.beginPath(); ctx.arc(cx, y + 8, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else if (o.mood === 'ouch') {
    ellipse(ctx, cx, y + 12, 7.5, 7); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx - 7, y + 12); ctx.lineTo(cx + 7, y + 12); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  return cx;
}

/** The two fingertips, drawn over the letter they hold: the grip, closed. */
export function drawGrip(ctx, c, cx) {
  const col = mix(c.s5, c.bgDeep, 0.22);
  for (const s of [-1, 1]) {
    const fx = cx + s * 28;
    ctx.beginPath(); ctx.arc(fx, LAY.yBot - 12, 12, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3); ctx.fill();
    ctx.beginPath(); ctx.arc(fx, LAY.yBot - 15, 12, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
  }
}

/** The patrol: a smaller enzyme with one big feeling eye and a cut-away jaw. */
export function drawPatrol(ctx, c, x, o = {}) {
  const y = o.y ?? LAY.zTop - 62;
  const r = o.r ?? 26;
  const t = o.t ?? 0;
  const col = mix(c.s7, c.bgDeep, 0.1);
  const open = o.open ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the legs it walks on
  for (const s of [-1, 1]) {
    const lx = x + s * r * 0.42;
    const sw = Math.sin(t * 7 + (s > 0 ? Math.PI : 0)) * 5 * (o.walking ?? 0);
    stadium(ctx, lx - 6, y + r * 0.7, 12, r * 0.75 + sw * 0.2);
    ctx.fillStyle = darken(col, 0.34); ctx.fill();
  }
  // body
  blob(ctx, x, y + 4, r, r * 0.94, 6, 0.06, t * 1.4);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 6, 0.06, t * 1.4);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.46, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  // the one big eye, feeling along for a bulge
  ctx.beginPath(); ctx.arc(x, y - r * 0.08, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.9); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.06, y - r * 0.06, r * 0.21, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.8); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.13, y - r * 0.14, r * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.95); ctx.fill();
  // the cut-away jaw, under the body
  ctx.save();
  ctx.translate(x, y + r * 0.72);
  ctx.rotate(open * 0.8);
  rr(ctx, -r * 0.46, -4, r * 0.92, 13, 6);
  ctx.fillStyle = darken(mix(c.warning, c.bgDeep, 0.3), 0.3); ctx.fill();
  rr(ctx, -r * 0.46, -7, r * 0.92, 13, 6);
  ctx.fillStyle = mix(c.warning, c.bgDeep, 0.3); ctx.fill();
  ctx.restore();
  ctx.restore();
}

// -- The copier's model ------------------------------------------------------------------------

/**
 * The unzipped template, the growing strand under it, and the hand-shaped copier
 * that walks along it. reset({ total, speed, compress }): `total` letters to
 * copy (12 to watch, 1000 for the summary run), `compress` turns the magnified
 * script off, because at a thousand letters the model really does leave about
 * nothing and the genome-scale number is on the rate card instead.
 *
 * step(d) returns the name of the event that just happened, or null:
 *   'ok' a right letter paired   'ouch' it felt the bulge
 *   'clip' it clipped the wrong letter out   'miss' the bulge got past
 *   'next' the frontier moved on   'done' the run finished
 */
export class Copier {
  constructor() { this.reset(); }

  reset(o = {}) {
    this.total = o.total ?? RUN_LETTERS;
    this.key = o.speed ?? 'slow';
    this.u = uOf(this.key);
    this.s = speedScale(this.u) * (o.compress ? COMPRESS : 1);
    this.compress = !!o.compress;
    // `script: false` is the preview's zero-error world: the copier makes no
    // wrong pair at all, so the only thing the dial changes is the mistake rate
    this.script = o.script !== false;
    // `pre` letters are already written when the scene opens, so the strand is a
    // stretch in progress rather than an empty rail pair waiting to be used
    this.startK = o.pre ?? 0;
    this.k = this.startK;
    for (let i = 0; i < this.startK; i++) {
      this.made = this.made || [];
      this.made[i] = { letter: partnerOf(tmplAt(i)), err: false, bulge: 0 };
    }
    this.phase = 'idle';
    this.phaseT = 0;
    this.round = 0;
    this.colErr = false;
    this.taken = false;
    if (!this.made) this.made = [];  // per column: { letter, err, bulge, caught }
    this.made.length = this.startK;
    this.caughtN = 0;
    this.missedN = 0;
    this.hx = this.k;
    this.hxFrom = this.k;
    this.hxT = 1;
    this.fly = [];
    this.busy = false;
    this.started = false;
    this.flight = null;             // { letter, u, x0, y0 }
    this.grip = 0;
    this.clip = 0;
    this.lockFlash = -1;
    this.shake = -1;                // seconds since the enzyme felt a bulge
    this.mood = 'wait';
    this._next();
  }

  setSpeed(key) {
    if (key === this.key) return;
    this.key = key;
    this.u = uOf(key);
    this.s = speedScale(this.u) * (this.compress ? COMPRESS : 1);
  }

  start() { this.started = true; this.phase = 'arrive'; this.phaseT = 0; }

  /** The phase's own length in seconds at the current speed. */
  _dur(p) { return (DUR[p] ?? 0.1) * this.s; }

  /** Set up the column the copier is about to work on. */
  _next() {
    this.colErr = this.script && !this.compress && slipAt(this.k) && this.k < this.total;
    this.round = 0;
    this.taken = false;
    this.flight = null;
    this.want = partnerOf(tmplAt(this.k));
    this.picked = this.colErr ? wrongLetter(this.k, this.want) : this.want;
    this.phase = 'arrive';
    this.phaseT = 0;
  }

  /** The x of strand column i, with the frontier column held at LAY.newest. */
  xOf(i) { return LAY.x0 + (i - this.hx + LAY.newest) * LAY.pitch; }
  /** The frontier's x: the copier is locked to its active site, so the strand slides. */
  get frontX() { return LAY.x0 + LAY.newest * LAY.pitch; }

  step(d) {
    this.busy = false;
    if (this.hxT < 1) {
      this.hxT = Math.min(1, this.hxT + d / SCROLL_S);
      this.hx = this.hxFrom + (this.k - this.hxFrom) * (1 - Math.pow(1 - this.hxT, 3));
    }
    // the two sparkle/pulse timers are decoration: each runs its window and then
    // goes back to -1, so a parked loop really has stopped changing the model
    if (this.lockFlash >= 0) { this.lockFlash += d; if (this.lockFlash > 0.5) this.lockFlash = -1; }
    if (this.shake >= 0) { this.shake += d; if (this.shake > 0.8) this.shake = -1; }
    for (const f of this.fly) { f.x += f.vx * d; f.y += f.vy * d; f.life += d; }
    this.fly = this.fly.filter((f) => f.life < 1.1 && f.y < 360);
    if (!this.started || this.phase === 'done') return null;
    this.busy = true;
    this._flights();
    let left = d;
    let ev = null;
    let guard = 0;
    while (left > 1e-6 && guard++ < 16) {
      const need = this._dur(this.phase) - this.phaseT;
      if (left < need) { this.phaseT += left; break; }
      left -= need;
      this.phaseT = 0;
      ev = this._advance();
      if (!this.busy) break;
    }
    return ev;
  }

  /** The letter in the active site drifts in from the pool over the arrive phase. */
  _flights() {
    if (this.phase === 'arrive') {
      const ci = 'ATGC'.indexOf(this.picked);
      this.flight = {
        letter: this.picked, u: Math.min(1, this.phaseT / this._dur('arrive')),
        ci, x0: LAY.poolX[ci], y0: LAY.poolY,
      };
    } else this.flight = null;
  }

  _advance() {
    const p = this.phase;
    if (p === 'arrive') { this.phase = 'lock'; return null; }
    if (p === 'lock') {
      this.taken = true;
      this.made[this.k] = { letter: this.picked, err: this.colErr, bulge: this.colErr ? bulgeKind(this.want) : 0 };
      this.lockFlash = 0;
      this.mood = 'work';
      this.phase = 'feel';
      return null;
    }
    if (p === 'feel') {
      if (this.colErr) {
        this.mood = 'ouch';
        this.blinkAt = 0;
        if (slipHard(this.k) < catchRate(this.u)) {
          this.made[this.k].caught = true;
          this.caughtN += 1;
          this.shake = 0;
          this.phase = 'back';
          return 'ouch';
        }
        this.made[this.k].caught = false;
        this.missedN += 1;
        this.phase = 'on';
        return 'miss';
      }
      this.mood = 'happy';
      this.phase = 'on';
      return 'ok';
    }
    if (p === 'back') { this.phase = 'clip'; return null; }
    if (p === 'clip') {
      const was = this.made[this.k];
      this.fly.push({
        x: this.frontX, y: LAY.yBot, vx: -70, vy: 150, life: 0, letter: was.letter, err: true,
      });
      this.made[this.k] = null;
      this.picked = this.want;
      this.colErr = false;
      this.round = 1;
      this.phase = 'arrive';
      return 'clip';
    }
    if (p === 'on') {
      this.k += 1;
      this.hxFrom = this.hx;
      this.hxT = 0;
      this.grip = 0;
      this.mood = 'work';
      if (this.k >= this.total) { this.phase = 'done'; this.busy = false; return 'done'; }
      this._next();
      return 'next';
    }
    return null;
  }

  /** 0..1 how far the fingers have backed up, and how open the clip pocket is. */
  pose() {
    const d = (p) => Math.max(1e-4, this._dur(p));
    if (this.phase === 'back') return { grip: Math.min(1, this.phaseT / d('back')), clip: 0 };
    if (this.phase === 'clip') return { grip: 1, clip: Math.min(1, this.phaseT / d('clip')) };
    if (this.round === 1) return { grip: Math.max(0, 1 - this.phaseT / (d('arrive') * 1.4)), clip: Math.max(0, 1 - this.phaseT / (d('clip') * 1.6)) };
    return { grip: 0, clip: 0 };
  }

  /** The word the state chip shows: what the enzyme is doing this instant. */
  phaseLabel() {
    switch (this.phase) {
      case 'arrive': return this.round === 1 ? 'tries again' : 'a letter arrives';
      case 'lock': return 'it pairs';
      case 'feel': return this.colErr ? (bulgeKind(this.want) ? 'bulge' : 'pinch') : 'straight';
      case 'back': return 'backs up one';
      case 'clip': return 'clips it out';
      case 'on': return 'moves on';
      case 'done': return 'stretch done';
      default: return 'waiting';
    }
  }

  /** The mood the face shows this instant. */
  faceMood() {
    if (this.phase === 'feel' && this.colErr) return 'ouch';
    if (this.phase === 'clip' || this.phase === 'back') return 'ouch';
    if (this.phase === 'feel') return 'happy';
    if (this.phase === 'arrive' || this.phase === 'lock' || this.phase === 'on') return 'work';
    return 'wait';
  }

  /** Work 0..1 for the lamp on the copier's back. */
  get work() { return this.phase === 'arrive' || this.phase === 'lock' ? 1 : this.phase === 'feel' ? 0.5 : 0.15; }
  /** Where the letter in the active site is, 0..1 through its flight. */
  get flightU() { return this.phase === 'arrive' ? Math.min(1, this.phaseT / this._dur('arrive')) : 1; }
  /** The letter the active site is holding right now, or null. */
  get holding() { return this.taken ? this.picked : this.flight?.letter ?? null; }
}

// -- Drawing the whole rig ---------------------------------------------------------------------

/** The x of a slot on the strand. */
export function slotX(slot) { return LAY.x0 + slot * LAY.pitch; }

/**
 * The two rails, the letters on them and the bonds between them, for the
 * copying rig. The strand slides left under the copier, which is locked to its
 * active site at LAY.newest. o.zipped 0..1 brings the rails together for the
 * finished helix; the letters to the right of the frontier are drawn dimmer,
 * because the copier has not read them yet.
 */
export function drawRig(ctx, c, rig, t, o = {}) {
  drawRails(ctx, c, o);
  drawPairs(ctx, c, rig, t, o);
}

/** Just the two backbones and their direction arrows: the layer the enzyme sits on. */
export function drawRails(ctx, c, o = {}) {
  const z = o.zipped ?? 0;
  const yTop = LAY.yTop + (LAY.zTop - LAY.yTop) * z;
  const yBot = LAY.yBot + (LAY.zBot - LAY.yBot) * z;
  rail(ctx, c, 12, 668, yTop, railCol(c));
  rail(ctx, c, 12, 668, yBot, railCol(c));
  dirArrow(ctx, c, 20, 62, yTop, c.s1, 1);          // the template is read 3' to 5'
  dirArrow(ctx, c, 62, 20, yBot, c.s4, -1);         // the new strand is built 5' to 3'
}

/** The letters and the bonds: drawn after the enzyme, so the template threads through it. */
export function drawPairs(ctx, c, rig, t, o = {}) {
  const z = o.zipped ?? 0;
  const yTop = LAY.yTop + (LAY.zTop - LAY.yTop) * z;
  const yBot = LAY.yBot + (LAY.zBot - LAY.yBot) * z;
  const lo = Math.floor(rig.hx) - 12;
  const hi = Math.floor(rig.hx) + 3;
  for (let i = lo; i <= hi; i++) {
    const x = rig.xOf(i);
    if (x < 24 || x > 662) continue;                  // never a half-cut letter at the edge
    if (i < 0) continue;                              // before the strand begins: the template
                                                       // only exists forward of its start
    const tl = tmplAt(i);
    if (i > rig.k) {                                  // not read yet
      ctx.save();
      ctx.globalAlpha *= 0.5;
      drawBaseToken(ctx, c, tl, x, yTop, LAY.r, t, {});
      ctx.restore();
      continue;
    }
    const m = i < rig.k ? rig.made[i] : null;
    const live = i === rig.k;
    // a wrong pair sits proud of the rails: a bulge out, a pinch in
    const wide = bulgeKind(partnerOf(tl));
    let dy = m && m.err ? (m.bulge ? 9 : -7) : 0;
    let dx = 0;
    if (live && rig.taken && rig.colErr) dx = wide ? 11 : -8;
    drawBaseToken(ctx, c, tl, x + dx * 0.5, yTop, LAY.r, t, {});
    if (m) {
      const bx = x + dx;
      if (m.err) {
        drawEmptyToken(ctx, c, bx, yBot + dy, LAY.r + 4, c.warning);
        drawBaseToken(ctx, c, m.letter, bx, yBot + dy, LAY.r, t, {
          ring: m.caught === false ? c.bad : c.warning,
        });
      } else {
        drawBaseToken(ctx, c, m.letter, bx, yBot, LAY.r, t, {});
      }
      bonds(ctx, c, tl, x, yTop, yBot + dy, { alpha: 0.9 });
    } else if (live) {
      drawEmptyToken(ctx, c, x, yBot, LAY.r, c.labelMuted);
    }
  }
  return { yTop, yBot };
}

/**
 * The finished helix, zipped, with the survivors the copier left still sitting
 * in it. `left` is the set of slots still showing a wrong pair, `fixed` the ones
 * the patrol has already put right, and `cutting` the slot whose wrong letter is
 * in the air on its way out. lo/hi bound the stretch drawn, `base` is the
 * strand column slot 0 stands for.
 */
export function drawDuplex(ctx, c, t, o = {}) {
  const lo = o.lo ?? 0;
  const hi = o.hi ?? 13;
  const rc = railCol(c);
  rail(ctx, c, 12, 668, LAY.zTop, rc);
  rail(ctx, c, 12, 668, LAY.zBot, rc);
  dirArrow(ctx, c, 20, 62, LAY.zTop, c.s1, 1);
  dirArrow(ctx, c, 62, 20, LAY.zBot, c.s4, -1);
  for (let s = lo; s <= hi; s++) {
    const x = slotX(s);
    if (x < -30 || x > 700) continue;
    const i = (o.base ?? 0) + s;
    const tl = tmplAt(i);
    const wide = bulgeKind(partnerOf(tl));
    const isLeft = o.left?.has(s) && !o.fixed.has(s);
    if (s === o.cutting) {
      drawBaseToken(ctx, c, tl, x, LAY.zTop, LAY.r, t, {});
      drawEmptyToken(ctx, c, x, LAY.zBot, LAY.r, c.good);
      bonds(ctx, c, tl, x, LAY.zTop, LAY.zBot, { alpha: 0.5 });
      continue;
    }
    drawBaseToken(ctx, c, tl, x, LAY.zTop, LAY.r, t, {});
    if (isLeft) {
      const dy = wide ? 9 : -7;
      drawBaseToken(ctx, c, wrongLetter(i, partnerOf(tl)), x, LAY.zBot + dy, LAY.r, t, { ring: c.bad });
      bonds(ctx, c, tl, x, LAY.zTop, LAY.zBot + dy, { alpha: 0.9 });
    } else {
      drawBaseToken(ctx, c, partnerOf(tl), x, LAY.zBot, LAY.r, t, {
        ring: o.left?.has(s) ? c.good : null,
      });
      bonds(ctx, c, tl, x, LAY.zTop, LAY.zBot, { alpha: 0.9 });
    }
  }
  return { yTop: LAY.zTop, yBot: LAY.zBot };
}

/**
 * A row of chips chained by measured width, so no two can ever overlap however
 * long the text is. items: [{ text, bg, size?, pop? }]. Centred on x, at y.
 * Returns the width used.
 */
export function chainChips(ctx, c, items, x, y, o = {}) {
  const size = o.size ?? 14;
  let total = 0;
  for (const it of items) total += it.text.length * (it.size ?? size) * 0.55 + 24 + 8;
  total -= 8;
  let px = x - total / 2;
  for (const it of items) {
    const r = pill(ctx, c, it.text, px, y, {
      bg: it.bg, size: it.size ?? size, align: 'left', alpha: it.alpha, ...(it.pop || {}),
    });
    px += r.w + 8;
  }
  return total;
}

// -- The repair patrol ----------------------------------------------------------------------------

/**
 * The patrol walks the finished duplex from off the left edge, feels along for a
 * bulge the copier left, cuts the wrong letter out and refills it from the
 * template. `spots` are slot numbers on the zipped duplex, so the scene decides
 * which columns still hold a survivor. step(d) returns 'spot' when it stops at
 * one, 'cut' when the wrong letter has come out and the right one is going back
 * in, and 'done' when it walks off the right edge.
 */
export class Patrol {
  constructor() { this.reset([]); }

  reset(spots) {
    this.spots = (spots ?? []).slice().sort((a, b) => a - b);
    this.at = -1;                  // index into spots of the one being worked on
    this.slot = -3;                // where it is, in slot numbers
    this.walk = 0;                 // seconds spent walking; the slot only moves on these
    this.stopT = 0;                // seconds spent stopped at a survivor
    this.started = false;
    this.done = false;
    this.busy = false;
    this.cutAge = -1;              // seconds since the last letter was replaced
    this.fixed = [];
    this.fly = [];
  }

  start() { this.started = true; }
  /** The slot the letter being worked on sits in, or -1. */
  get atSlot() { return this.at >= 0 ? this.spots[this.at] : -1; }

  step(d) {
    this.busy = false;
    if (!this.started || this.done) return null;
    this.busy = true;
    if (this.cutAge >= 0) { this.cutAge += d; if (this.cutAge > 1.2) this.cutAge = -1; }
    for (const f of this.fly) { f.x += f.vx * d; f.y += f.vy * d; f.life += d; }
    this.fly = this.fly.filter((f) => f.life < 1.1);
    if (this.at >= 0) {                       // stopped at a survivor: the slot holds still
      this.stopT += d;
      if (this.stopT < CREW_STOP_S) return null;
      this.fixed.push(this.spots[this.at]);
      this.at = -1;
      this.stopT = 0;
      this.cutAge = 0;
      return 'cut';
    }
    this.walk += d;
    this.slot = -3 + (this.walk / CREW_WALK_S) * 18;
    if (this.slot >= 15) { this.done = true; this.busy = false; return 'done'; }
    const here = Math.round(this.slot);
    const k = this.spots.indexOf(here);
    if (k >= 0 && !this.fixed.includes(here)) { this.at = k; this.stopT = 0; return 'spot'; }
    return null;
  }
}
