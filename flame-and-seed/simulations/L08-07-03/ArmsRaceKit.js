/**
 * ArmsRaceKit - the shared model and drawing for L08-07-03 (Running to stay in
 * place): the host-and-parasite machine of the arms race, the lock and key
 * shapes that stand for Lock and Shape, the two populations facing each other
 * across a dish, the fit tape that records a whole run, and the Red Queen on
 * her treadmill. Not a scene: no class export.
 *
 * What is borrowed rather than redrawn, because the learner already owns it:
 * shared/StoryKit for the wall, chips, colours and confetti, and shared/CastKit
 * for Kabir's head.
 *
 * The lock. A lock is three marks and a key carries the same three, so there are
 * 4 x 4 x 4 = 64 locks and the parasite's key is one of them. "A slightly
 * different lock" is one mark out of three. The fit readout is how well the
 * commonest key sits in the commonest lock: 1.00 for a full match, 0.82 with
 * one mark wrong, 0.31 with a whole mark out, 0.01 with all three wrong.
 *
 * What the machine does, and what the three settings do to it. A host dies
 * according to how well the spreading key fits ITS OWN lock, a survivor makes
 * three young, and births fall away as the dish fills. Both sides change by
 * mutation; a shuffling host also rebuilds each young from two parents, and a
 * few of them are bred from the whole population, which is what keeps a dozen
 * different locks in the dish.
 *   - both sides changing, hosts shuffling: ten locks in the dish, the key is
 *     always a step or two behind, the fit rises and falls, both sides are still
 *     there at generation 1000. Nobody wins.
 *   - the host's locks never change: the dish is whittled down to one lock, the
 *     key sits in it and the fit never comes down again. The host has no answer.
 *   - hosts are clones: one lock in the dish from the first generation, so one
 *     key opens the lot. The same place, and sooner.
 * Five hosts sit in a corner the key never reaches - a refuge, and the reason a
 * thousand generations cannot end with a whole side at zero. It also means no
 * host population is ever taken out by head count: what separates the three cases
 * is how long the fit sits high, not how many hosts are left at the end.
 *
 * Numbers. The slide's own: 1000 generations a run, a host population, a
 * parasite population, and a read-out of how well the key fits the commonest
 * lock. The scene's own, said on the Lens card or a chip: 64 locks; a dish that
 * carries 48 hosts and 24 keys, 30 and 12 to begin with; a host changes one mark
 * in about 2000 births and the parasite in about 100, both stand-ins for rates
 * far smaller in life; 1000 generations in 10 s. The what-if runs 400
 * generations in 8 s with two host species in one dish of 120.
 *
 * Determinism: every random-looking thing here comes from mulberry32 with a
 * fixed seed, so a run is the same run every time it is watched.
 */
import {
  W, H, rr, ellipse, stadium, blob, font, pill,
  mix, lighten, darken, alpha, mulberry32, outBack, drawWall,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';

export { drawKabir };

// -- The numbers ----------------------------------------------------------------

export const SEG_N = 3;                    // gene segments in one lock
export const ALLELE_N = 4;                 // marks in one segment
export const COMBO_N = ALLELE_N ** SEG_N;              // 64 locks
export const MARK_A = 0, MARK_B = 1, MARK_C = 2;

/** Marks in one segment, in the four series colours the eye sorts fastest. */
export const SEG_COLS = [['s1', 's2', 's3', 's4'], ['s5', 's6', 's7', 's8'], ['s3', 's1', 's5', 's2']];

export const HOST_CAP = 48;                // places in the dish
export const KEY_CAP = 24;
export const CARRY = 48;                   // soft ceiling: births fall away as the dish fills
export const HOST_BABY = 3;                // offspring per surviving host
export const KEY_BABY = 2.4;               // offspring per surviving key
export const INFECT = 1.1;                 // how hard a fitting key bites, per key per host
export const KEY_REF = 16;                 // how many keys make a full-strength attack
export const KEY_DEATH = 0.55;             // keys that find nothing fade out
export const KEY_FOOD = 14;                // hosts that keep a key alive
export const REFUGE_N = 5;                 // hosts the key never reaches, in a corner

/**
 * Mutation per segment, per birth. Deliberately tiny: a host changes one mark in
 * about 500 births, and the parasite one in about 170 - a stand-in for the real
 * rate, which is smaller still. At that size a clone field really is one lock,
 * and the only thing that puts up a NEW lock for the parasite to miss is
 * shuffling, which is the whole argument of the lesson.
 */
export const MU = { never: 0, rarely: 0.0001, life: 0.0005, key: 0.01 };
/** A shuffling host also gets a few outsiders: GENE_FLOW of every generation's
 *  young are bred from the whole population, not only from the hosts that
 *  survived. That is what keeps eight locks in the dish. A clone field has no
 *  other parents, so its dish keeps exactly the one. */
export const GENE_FLOW = 0.06;
export const PAR_GENS = 1;                // the parasite's generations, per host generation
export const MU_CHIP = { never: 'never', rarely: 'now and then', life: 'as often as life', key: 'as often as life' };

export const RUN_GENS = 1000;
export const RUN_SECONDS = 8;

/** The what-if's world: one dish of 120 places with two host species in it, a
 *  run of 400 generations, and the one dial the slide names. */
export const WF_GENS = 400;
export const WF_SECONDS = 8;
export const WF_CARRY = 120;
export const WF_START = 26;
export const WF_KEYS = 18;
/**
 * The cost of sex, as a birth rate: a clone is a mother and needs no father, so
 * it makes 1.9 young a generation against a shuffling host's 1.3. That is 1.46
 * times, not twice. The two species share one `room` term in the birth rule, so
 * crowding scales them identically and the ratio is the same every generation;
 * the clones win because a 1.46x gap compounds over 400 generations.
 */
export const WF_BABY = { sexual: 1.3, clone: 1.9 };
export const TAPE_CELLS = 34;              // cells across the fit tape
export const SEED = 20260927;

/** Eight locks spread as far apart in the 64-lock space as eight can be: no two
 *  of them share more than three marks, and one key cannot open more than four
 *  of the eight. A dish seeded from these keeps its variety; a clone field, cut
 *  from one of them, cannot. */
export const SPREAD = [33, 26, 40, 59, 61, 15, 4, 3];
/** The lock a clone field is cut from: as far as it can be from all eight of the
 *  founders, so a parasite of the clone field barely touches the hosts that
 *  shuffle. */
export const CLONE_LOCK = 63;
export const SPILL = 0.25;                 // how far a specialist reaches off its own field

// -- Locks and keys ------------------------------------------------------------

export function comboOf(a, b, c) { return (a * ALLELE_N + b) * ALLELE_N + c; }

/** The three marks of a lock, read out of its one number. */
export function segOf(k) {
  const out = new Array(SEG_N);
  for (let i = SEG_N - 1, q = k; i >= 0; i--) { out[i] = q % ALLELE_N; q = (q / ALLELE_N) | 0; }
  return out;
}

/** How many marks apart two alleles of one segment are, 0 to 3. */
export function ringD(x, y) { return Math.abs(x - y); }

/**
 * One segment: 1 for a mark that matches, 0.45 one mark out, 0.12 two out and
 * 0.03 three out. A steep slope on purpose - a key has to climb a mark at a
 * time, and the learner has to be able to SEE the fit fall.
 */
const FIT_SEG = [1, 0.45, 0.12, 0.03];
export function fitSeg(d) { return FIT_SEG[Math.min(3, d)]; }

/**
 * How well a key sits in a lock: the mean of the three segments, so 1.00 for a
 * full match, 0.82 with one mark wrong, 0.31 with two marks wrong in the same
 * segment and 0.01 with all three. The mean and not the product, because a key
 * has to climb one mark at a time - with a product, matching two of three
 * segments would buy nothing over matching one, and the parasite would never
 * reach the lock at all.
 */
export function fitOf(key, lock) {
  const ks = segOf(key), ls = segOf(lock);
  return (fitSeg(ringD(ks[0], ls[0])) + fitSeg(ringD(ks[1], ls[1])) + fitSeg(ringD(ks[2], ls[2]))) / SEG_N;
}

/** The same number, looked up: the model asks this question 64 x 64 times a
 *  generation, and the table is built once, from fitOf, at load. */
const FIT_TABLE = (() => {
  const t = new Float32Array(COMBO_N * COMBO_N);
  for (let a = 0; a < COMBO_N; a++) for (let b = 0; b < COMBO_N; b++) t[a * COMBO_N + b] = fitOf(a, b);
  return t;
})();
export function fit(key, lock) { return FIT_TABLE[key * COMBO_N + lock]; }

/** A lock's colour: its three segments mixed, so 64 locks read as 64 tints. */
export function tintOf(c, k, k0 = 0) {
  const s = segOf(k);
  const col = (i) => c[SEG_COLS[i][s[i]]];
  return k0 ? mix(mix(col(0), col(1), 0.5), col(2), 0.5) : mix(col(0), col(1), 0.5);
}

/** fit -> the word a chip can carry. */
export function fitWord(fit) {
  if (fit >= 0.62) return 'fits';
  if (fit >= 0.3) return 'partly';
  return 'no fit';
}
export function fitCol(c, fit) { return fit >= 0.62 ? c.good : fit >= 0.3 ? c.warning : c.bad; }

/** One mark of a segment: a shape, so a lock reads at 8 px as well as at 40. */
export function drawMark(ctx, x, y, r, allele, col) {
  ctx.fillStyle = col;
  if (allele === 0) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  else if (allele === 1) { rr(ctx, x - r, y - r, 2 * r, 2 * r, r * 0.35); ctx.fill(); }
  else if (allele === 2) {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.1); ctx.lineTo(x + r, y + r * 0.75); ctx.lineTo(x - r, y + r * 0.75);
    ctx.closePath(); ctx.fill();
  } else { rr(ctx, x - r * 1.15, y - r * 0.5, 2.3 * r, r, r * 0.4); ctx.fill(); }
}

/**
 * A host lock: a padlock whose plate carries the three marks. r is the plate's
 * half width. Tints come from the lock's own segments, so a changed lock is a
 * changed colour as well as a changed shape.
 */
export function drawLock(ctx, c, x, y, r, k, o = {}) {
  const col = o.col ?? tintOf(c, k);
  const ink = darken(col, 0.42);
  const bw = r * 1.55, bh = r * 1.32;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // shackle
  ctx.beginPath();
  ctx.arc(x, y - bh * 0.46, r * 0.62, Math.PI * 1.02, Math.PI * 1.98);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(2, r * 0.36);
  ctx.stroke();
  // body: cushion then face
  rr(ctx, x - bw / 2, y - bh * 0.4 + 3, bw, bh, r * 0.3);
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  rr(ctx, x - bw / 2, y - bh * 0.4, bw, bh, r * 0.3);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - bw / 2 + r * 0.12, y - bh * 0.4 + r * 0.1, bw * 0.42, bh * 0.24, r * 0.12);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  // the plate and its three marks
  const s = segOf(k);
  const px = r * 0.46, py = r * 0.16;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, col, 0.35);
  ctx.fill();
  const spots = [[x - px, y - py], [x + px, y - py], [x, y + py * 1.25]];
  for (let i = 0; i < SEG_N; i++) {
    const m = r * 0.26;
    ctx.beginPath();
    ctx.arc(spots[i][0], spots[i][1], m * 1.25, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.55);
    ctx.fill();
    drawMark(ctx, spots[i][0], spots[i][1], m, s[i], c[SEG_COLS[i][s[i]]]);
  }
  ctx.restore();
}

/** A parasite key: a shaft with three teeth, each carrying one mark. */
export function drawKey(ctx, c, x, y, r, k, o = {}) {
  const col = o.col ?? c.s6;
  const ink = darken(col, 0.42);
  const len = r * 2.6, th = r * 0.52;
  const s = segOf(k);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.rot) { ctx.translate(x, y); ctx.rotate(o.rot); ctx.translate(-x, -y); }
  // bow
  ctx.beginPath();
  ctx.arc(x, y, r * 0.86, 0, Math.PI * 2);
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.86 - 2.5, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, col, 0.5);
  ctx.fill();
  // shaft
  rr(ctx, x + r * 0.5, y - th / 2, len, th, th * 0.4);
  ctx.fillStyle = ink;
  ctx.fill();
  rr(ctx, x + r * 0.5, y - th / 2 - 2, len, th, th * 0.4);
  ctx.fillStyle = col;
  ctx.fill();
  // three teeth, each with its mark
  for (let i = 0; i < SEG_N; i++) {
    const tx = x + r * (1.0 + i * 0.62);
    const td = th * (0.55 + 0.16 * i);
    rr(ctx, tx, y, td, th * 0.9, td * 0.3);
    ctx.fillStyle = ink;
    ctx.fill();
    rr(ctx, tx, y - 2, td, td * 0.9, td * 0.3);
    ctx.fillStyle = lighten(col, 0.2);
    ctx.fill();
    drawMark(ctx, tx + td * 0.5, y + th * 0.45, th * 0.24, s[i], c[SEG_COLS[i][s[i]]]);
  }
  ctx.restore();
}

/** A host cell: a round cell with a face, carrying its lock's tint as a tag. */
export function drawHostCell(ctx, c, x, y, r, k, o = {}) {
  const col = o.col ?? c.s1;
  const tint = tintOf(c, k);
  const s = o.s ?? 1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.16, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.19, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // the lock this cell wears, as a tag on its back
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = tint;
  ctx.fill();
  if (r >= 7) {
    for (const sd of [-1, 1]) {
      ellipse(ctx, x + sd * r * 0.26, y - r * 0.12, r * 0.13, r * 0.16);
      ctx.fillStyle = darken(col, 0.85);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.2, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(col, 0.75);
    ctx.lineWidth = Math.max(1.2, r * 0.11);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
  if (o.label) pill(ctx, c, o.label, x, y + r + 13, { bg: tint, size: 14 });
}

/** A parasite: a teardrop with a face and the key's tint in its belly. */
export function drawParasite(ctx, c, x, y, r, k, o = {}) {
  const col = o.col ?? c.s6;
  const tint = tintOf(c, k);
  const tail = o.tail ?? 1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.rot) { ctx.translate(x, y); ctx.rotate(o.rot); ctx.translate(-x, -y); }
  // tail
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, y + r * 0.2);
  ctx.quadraticCurveTo(x - r * 2.1, y + r * 0.9 * tail, x - r * 1.5, y - r * 0.1);
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = r * 0.44;
  ctx.lineCap = 'round';
  ctx.stroke();
  // body
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.14, r, r * 0.88, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.88, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  if (r >= 7) {
    for (const sd of [-1, 1]) {
      ellipse(ctx, x + sd * r * 0.3, y - r * 0.1, r * 0.15, r * 0.18);
      ctx.fillStyle = darken(col, 0.85);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.24, r * 0.22, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = Math.max(1.2, r * 0.11);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.05, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = tint;
  ctx.fill();
  ctx.restore();
}


// -- The same race, three other pairs (the explain scene's second paragraph) --------

/** A moong seedling: a stem, two leaves and a bud. */
export function drawSprout(ctx, c, x, y, s, t) {
  const col = c.mold;
  ctx.save();
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 2 * s, y - 12 * s, x, y - 22 * s);
  ctx.stroke();
  for (const sd of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + sd * 7 * s, y - 15 * s + Math.sin(t * 1.6 + sd) * 1.2 * s, 6 * s, 3.4 * s, sd * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + sd * 7 * s, y - 16.4 * s + Math.sin(t * 1.6 + sd) * 1.2 * s, 6 * s, 3.4 * s, sd * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y - 25 * s, 4.2 * s, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.25);
  ctx.fill();
  ellipse(ctx, x - 1.4 * s, y - 26.4 * s, 1.4 * s, 1 * s, -0.4);
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  ctx.restore();
}

/** A caterpillar chewing its way along a leaf. */
export function drawCaterpillar(ctx, c, x, y, s, t) {
  const col = c.s3;
  ctx.save();
  for (let i = 3; i >= 0; i--) {
    const sx = x - i * 7 * s;
    const sy = y - i * 2.4 * s + Math.sin(t * 6 - i * 0.6) * 1.1 * s;
    ctx.beginPath();
    ctx.arc(sx, sy, (5.4 - i * 0.5) * s, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? col : darken(col, 0.18 + i * 0.06);
    ctx.fill();
  }
  const hx = x + 6 * s, hy = y - 7.4 * s + Math.sin(t * 6) * 1.1 * s;
  for (const sd of [-1, 1]) {
    ellipse(ctx, hx + sd * 2 * s, hy - 0.6 * s, 1.3 * s, 1.5 * s);
    ctx.fillStyle = darken(col, 0.75);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(hx, hy + 2.4 * s, 1.8 * s, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.strokeStyle = darken(col, 0.6);
  ctx.lineWidth = 1.2 * s;
  ctx.stroke();
  ctx.restore();
}

/** A capsule: two halves and a bright split. */
export function drawCapsule(ctx, c, x, y, s) {
  const col = c.s2;
  ctx.save();
  stadium(ctx, x - 15 * s, y - 8 * s, 30 * s, 16 * s);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  stadium(ctx, x - 15 * s, y - 11 * s, 30 * s, 16 * s);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  stadium(ctx, x - 15 * s, y - 11 * s, 30 * s, 16 * s);
  ctx.clip();
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fillRect(x, y - 14 * s, 16 * s, 14 * s);
  ctx.restore();
  stadium(ctx, x - 15 * s, y - 10 * s, 30 * s, 6 * s);
  ctx.fillStyle = alpha(c.bgDeep, 0.14);
  ctx.fill();
  ctx.restore();
}

/** A rod bacterium with a flagellum and a face. */
export function drawBacterium(ctx, c, x, y, s, t) {
  const col = c.s1;
  ctx.save();
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 2.4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y + 2 * s);
  for (let i = 1; i <= 4; i++) {
    ctx.quadraticCurveTo(x - 13 * s + i * 3.4 * s, y + (i % 2 ? 10 : -4) * s, x - 13 * s + i * 6.6 * s, y + 2 * s);
  }
  ctx.stroke();
  stadium(ctx, x - 14 * s, y - 8 * s, 28 * s, 15 * s);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  stadium(ctx, x - 14 * s, y - 11 * s, 28 * s, 15 * s);
  ctx.fillStyle = col;
  ctx.fill();
  stadium(ctx, x - 12 * s, y - 10 * s, 24 * s, 5 * s);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  for (const sd of [-1, 1]) {
    ellipse(ctx, x + sd * 3.4 * s, y - 4 * s, 1.7 * s, 2 * s);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.restore();
}

/** A red blood cell: a disc with the dimple that makes it a cell. */
export function drawBloodCell(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.s6;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.12, y, r * 0.46, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
  ellipse(ctx, x - r * 0.4, y - r * 0.42, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.restore();
}

/** The malaria parasite, a ring inside a red cell. */
export function drawRing(ctx, c, x, y, r, t) {
  const col = c.s5;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(1.6, r * 0.34);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + Math.cos(t * 1.4) * r * 0.55, y + Math.sin(t * 1.4) * r * 0.55, r * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
  ctx.restore();
}

/** A sickled cell: the crescent the sickle allele gives. */
export function drawSickle(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.s4;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI * 0.62, Math.PI * 1.62);
  ctx.arc(x - r * 0.28, y, r * 0.86, Math.PI * 1.5, Math.PI * 0.5, true);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.1, y - r * 0.5, r * 0.5, Math.PI * 0.7, Math.PI * 1.5);
  ctx.strokeStyle = lighten(col, 0.45);
  ctx.lineWidth = r * 0.2;
  ctx.stroke();
  ctx.restore();
}

// -- The dish and the instruments ------------------------------------------------

/** The bench the whole machine stands on: a warm wall, a light band, a top. */
export function drawBench(ctx, c, o = {}) {
  drawWall(ctx, c);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, alpha(c.warning, 0.1));
  g.addColorStop(1, alpha(c.warning, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const y = o.top ?? 486;
  const wood = darken(c.wood, 0.34);
  rr(ctx, 8, y + 5, W - 16, 18, 9);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  rr(ctx, 8, y, W - 16, 18, 9);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.fillStyle = lighten(wood, 0.22);
  ctx.fillRect(20, y + 3, W - 40, 3);
  ctx.save();
  ctx.strokeStyle = darken(wood, 0.24);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let sx = 40; sx < W - 20; sx += 58) { ctx.moveTo(sx, y + 5); ctx.lineTo(sx, y + 14); }
  ctx.stroke();
  ctx.restore();
}

/** A petri dish, seen from above: a rim, a cushion and a broth-tinted floor. */
export function drawDish(ctx, c, box, o = {}) {
  const col = o.col ?? c.glass;
  const broth = o.broth ?? mix(c.bgSurface, c.s1, 0.16);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, box.x, box.y + 5, box.w, box.h, 16);
  ctx.fillStyle = darken(c.bgSurface, 0.45);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 16);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, box.x + 7, box.y + 7, box.w - 14, box.h - 14, 11);
  ctx.fillStyle = mix(broth, c.bgDeep, 0.12);
  ctx.fill();
  // the light on the broth
  ctx.beginPath();
  ctx.ellipse(box.x + box.w * 0.34, box.y + box.h * 0.3, box.w * 0.3, box.h * 0.2, -0.2, 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(col, 0.4), 0.1);
  ctx.fill();
  ctx.restore();
}

/** The fit meter: a bar with the key's fit in it and a mark at the halfway line. */
export function drawFitMeter(ctx, c, x, y, w, h, fit, o = {}) {
  const col = fitCol(c, fit);
  ctx.save();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
  ctx.fill();
  const fw = Math.max(h, w * Math.max(0, Math.min(1, fit)));
  rr(ctx, x, y, fw, h, h / 2);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x + 3, y + 2.5, Math.max(2, fw - 6), h * 0.34, h * 0.2);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  if (o.needle) {
    ctx.beginPath();
    ctx.arc(x + w * Math.max(0, Math.min(1, fit)), y + h / 2, h * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + w * Math.max(0, Math.min(1, fit)), y + h / 2, h * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The fit tape: the whole run as cells, oldest on the left, each cell the mean
 * fit over its stretch of generations. Empty cells are the generations still to
 * come, so the learner sees the run being written.
 */
export function drawFitTape(ctx, c, box, tape, total, o = {}) {
  const n = o.cells ?? TAPE_CELLS;
  const cw = (box.w - (n - 1) * 3) / n;
  const ch = box.h;
  for (let i = 0; i < n; i++) {
    const cx = box.x + i * (cw + 3);
    rr(ctx, cx, box.y, cw, ch, 3);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.3);
    ctx.fill();
    const lo = Math.floor((i * total) / n), hi = Math.max(lo + 1, Math.floor(((i + 1) * total) / n));
    let sum = 0, m = 0;
    for (let g = lo; g < hi && g < tape.length; g++) { sum += tape[g]; m++; }
    if (!m) continue;
    const f = sum / m;
    const fh = Math.max(7, ch * f);
    rr(ctx, cx, box.y + ch - fh, cw, fh, 3);
    ctx.fillStyle = fitCol(c, f);
    ctx.fill();
    rr(ctx, cx + 1, box.y + ch - fh + 1.5, cw - 2, Math.max(2, fh * 0.3), 2);
    ctx.fillStyle = lighten(fitCol(c, f), 0.45);
    ctx.fill();
  }
}

/** The Red Queen: a runner on a belt whose arrows run the other way. */
export function drawRunner(ctx, c, x, y, s, t) {
  const beltW = 268 * s, beltH = 30 * s;
  const bx = x - beltW / 2, by = y - beltH / 2;
  // the belt
  stadium(ctx, bx, by, beltW, beltH);
  ctx.fillStyle = darken(c.waste, 0.45);
  ctx.fill();
  stadium(ctx, bx, by - 3, beltW, beltH);
  ctx.fillStyle = mix(c.waste, c.bgDeep, 0.35);
  ctx.fill();
  // chevrons running backwards under her feet
  ctx.save();
  rr(ctx, bx + 3, by, beltW - 6, beltH - 3, beltH * 0.4);
  ctx.clip();
  ctx.strokeStyle = alpha(c.labelMuted, 0.5);
  ctx.lineWidth = Math.max(2, 2.6 * s);
  ctx.lineCap = 'round';
  const off = ((t * 46) % 26) * s;
  ctx.beginPath();
  for (let px = bx - 26; px < bx + beltW + 26; px += 26) {
    const qx = px + off;
    ctx.moveTo(qx, by + beltH * 0.22);
    ctx.lineTo(qx + 9 * s, by + beltH * 0.5);
    ctx.lineTo(qx, by + beltH * 0.78);
  }
  ctx.stroke();
  ctx.restore();
  // the post she never reaches
  const postX = bx + beltW - 20 * s;
  ctx.fillStyle = darken(c.wood, 0.3);
  rr(ctx, postX, by - 34 * s, 6 * s, 36 * s, 3);
  ctx.fill();
  ctx.fillStyle = c.warning;
  rr(ctx, postX - 5 * s, by - 40 * s, 16 * s, 8 * s, 3);
  ctx.fill();
  // her
  const swing = Math.sin(t * 9);
  const hy = y - 12 * s;
  ctx.save();
  ctx.strokeStyle = mix(c.flame, c.waste, 0.45);
  ctx.lineWidth = 4.4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 1 * s, hy + 12 * s);
  ctx.lineTo(x - 1 * s + swing * 9 * s, by + beltH * 0.2);
  ctx.moveTo(x - 1 * s, hy + 12 * s);
  ctx.lineTo(x - 1 * s - swing * 9 * s, by + beltH * 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 1 * s, hy + 4 * s);
  ctx.lineTo(x - 1 * s - swing * 7 * s, hy + 10 * s);
  ctx.moveTo(x - 1 * s, hy + 4 * s);
  ctx.lineTo(x - 1 * s + swing * 7 * s, hy + 10 * s);
  ctx.stroke();
  // body and head
  rr(ctx, x - 8 * s, hy - 4 * s, 14 * s, 20 * s, 6 * s);
  ctx.fillStyle = c.s4;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 1 * s, hy - 12 * s, 10 * s, 0, Math.PI * 2);
  ctx.fillStyle = lighten(mix(c.flame, c.warning, 0.45), 0.25);
  ctx.fill();
  // crown
  ctx.fillStyle = c.warning;
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, hy - 20 * s);
  ctx.lineTo(x - 8 * s, hy - 28 * s);
  ctx.lineTo(x - 3 * s, hy - 22 * s);
  ctx.lineTo(x + 1 * s, hy - 30 * s);
  ctx.lineTo(x + 4 * s, hy - 22 * s);
  ctx.lineTo(x + 8 * s, hy - 27 * s);
  ctx.lineTo(x + 7 * s, hy - 19 * s);
  ctx.closePath();
  ctx.fill();
  for (const sd of [-1, 1]) {
    ellipse(ctx, x - 1 * s + sd * 3.6 * s, hy - 12 * s, 1.7 * s, 2.1 * s);
    ctx.fillStyle = darken(c.flame, 0.6);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x - 1 * s, hy - 7 * s, 3 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(c.flame, 0.5);
  ctx.lineWidth = 1.6 * s;
  ctx.stroke();
  ctx.restore();
}

// -- The machine -----------------------------------------------------------------

function seedCombo(rnd) { return ((rnd() * COMBO_N) | 0) % COMBO_N; }

/**
 * A starting population. 'mixed' is eight founders, balanced mark for mark, so
 * the dish always carries eight different locks. 'one' is a clone field: every
 * single one of them the same lock, cut from one plant.
 */
function seedPop(n, mode, rnd) {
  const pop = [];
  if (mode === 'one') {
    for (let i = 0; i < n; i++) pop.push(CLONE_LOCK);
    return pop;
  }
  // Eight founders: the corners of a two-by-two-by-two cube, so every mark sits
  // on exactly half the population and recombination cannot quietly fix one
  // haplotype. A shuffling dish therefore always carries eight different locks,
  // and a clone field carries one. That difference is the whole lesson.
  const eight = SPREAD.map((k, i) => (i % 2 ? k : (k + (rnd() * 3 | 0)) % COMBO_N));
  for (let i = 0; i < n; i++) pop.push(eight[i % eight.length]);
  return pop;
}

/** Individual i of a species, so the refuge loop reads as one line. */
function g_(sp, i) { return sp.pop[i]; }

function mutate(k, mu, rnd) {
  if (mu <= 0) return k;
  const s = segOf(k);
  for (let i = 0; i < SEG_N; i++) {
    if (rnd() < mu) s[i] = (s[i] + 1 + ((rnd() * (ALLELE_N - 1)) | 0)) % ALLELE_N;
  }
  return comboOf(s[0], s[1], s[2]);
}

/**
 * The arms race, one generation at a time.
 *
 * o: { seed, parasite, hostMut, parMut, species: [{ kind, shuffle, start, baby }], keyStart }
 * A species with shuffle true rebuilds each offspring from two parents, so it
 * puts up new combinations of marks every generation; a clone species copies one
 * parent whole. parasite false takes the parasite out of the world entirely,
 * which is the what-if's dial.
 */
export class Race {
  constructor(o = {}) {
    this.seed = o.seed ?? SEED;
    this.parasiteOn = o.parasite !== false;
    this.hostMut = o.hostMut ?? 'life';
    this.parMut = o.parMut ?? 'key';
    this.keyStart = o.keyStart ?? 12;
    this.shared = !!o.shared;               // two host species in one dish (the what-if)
    this.hunt = o.hunt ?? 0;                // which species the key evolved on
    this.carry = o.carry ?? CARRY;
    this.species = (o.species ?? [{ kind: 'host', shuffle: true, start: 30 }]).map((s) => ({
      kind: s.kind, shuffle: !!s.shuffle, baby: s.baby ?? HOST_BABY,
      cap: s.cap ?? HOST_CAP, start: s.start, pop: [], born: 0, founders: [],
    }));
    this.gens = 0;
    this.reset();
  }

  reset() {
    this.rnd = mulberry32(this.seed);
    this.gens = 0;
    this.tape = [];
    this.hi = 0; this.lo = 1;
    for (const sp of this.species) {
      sp.pop = seedPop(sp.start, sp.shuffle ? 'mixed' : 'one', this.rnd);
      sp.founders = sp.shuffle ? [...new Set(sp.pop)] : [];
      sp.born = 0;
    }
    this.keys = this.parasiteOn ? seedPop(this.keyStart, 'mixed', this.rnd) : [];
  }

  get muH() { return MU[this.hostMut] ?? MU.life; }
  get muK() { return MU[this.parMut] ?? MU.key; }
  /** A host that never changes makes no new marks and never reshuffles them
   *  either: with nothing new to shuffle, "the host's locks stay the same". */
  get shuffleOn() { return this.species[0].shuffle && this.hostMut !== 'never'; }
  /** The clone field keeps mutating, but never makes a new combination. */
  get mutOn() { return this.hostMut !== 'never'; }

  /** The commonest lock in a species, and how many of the dish carry it. */
  modeOf(pop) {
    const n = new Array(COMBO_N).fill(0);
    for (const k of pop) n[k]++;
    let best = 0, bi = 0;
    for (let i = 1; i < COMBO_N; i++) if (n[i] > best) { best = n[i]; bi = i; }
    return { key: bi, n: best, pop: pop.length };
  }

  /** The commonest key, and how many keys carry it. */
  keyMode() { return this.modeOf(this.keys); }

  /**
   * The lock the spreading key is chasing: the commonest lock of the species it
   * evolved on. With one host species, that is the whole dish. In the what-if it
   * is the clone field - a parasite that lives on a clone field is a parasite of
   * that field, and that is exactly why one key opens all of them.
   */
  hunted() {
    const sp = this.species[this.hunt];
    return sp && sp.pop.length ? this.modeOf(sp.pop) : { key: 0, n: 0, pop: 0 };
  }

  /** How well the commonest key sits in the commonest lock - the fit readout. */
  get fit() {
    if (!this.parasiteOn || !this.keys.length) return 0;
    const h = this.hunted();
    const p = this.keyMode();
    return h.pop ? fitOf(p.key, h.key) : 0;
  }

  get hostPop() { return this.species[0].pop.length; }
  /** Every host in the dish, whichever species it belongs to. */
  hostPool() {
    if (this.species.length === 1) return this.species[0].pop;
    const all = [];
    for (const sp of this.species) all.push(...sp.pop);
    return all;
  }
  get totalHosts() { return this.species.reduce((n, sp) => n + sp.pop.length, 0); }
  /** The hosts the commonest key opens, out of the dish. */
  get opened() {
    if (!this.parasiteOn || !this.keys.length) return 0;
    const p = this.keyMode().key;
    return this.species[0].pop.reduce((n, k) => n + (fit(p, k) >= 0.62 ? 1 : 0), 0);
  }
  /** How many different locks are in the dish. One is a clone field. */
  get locksIn() { return new Set(this.species[0].pop).size; }

  /** How many of each of the 64 locks are in the dish - what the crowd is dealt from. */
  pool(i = 0) {
    const n = new Float32Array(COMBO_N);
    for (const k of this.species[i].pop) n[k]++;
    return n;
  }
  keyPool() {
    const n = new Float32Array(COMBO_N);
    for (const k of this.keys) n[k]++;
    return n;
  }

  /** Deal one lock from a pool, most common first, or -1 for an empty pool. */
  static dealFrom(counts, rnd) {
    let total = 0;
    for (let i = 0; i < counts.length; i++) total += counts[i];
    if (total <= 0) return -1;
    let u = rnd() * total;
    for (let i = 0; i < counts.length; i++) {
      u -= counts[i];
      if (u <= 0) return i;
    }
    return counts.length - 1;
  }

  /** One host generation (and three parasite ones). 'over' names a side that is gone. */
  step() {
    if (this.gens > 20000) return 'over';
    const total = this.totalHosts;
    // Every host is measured against the commonest key - the strain that is
    // spreading. A field of clones is hit by all of it at once, because every
    // one of them wears the same lock; a field that shuffles loses only the
    // hosts the key happens to open.
    const bite = INFECT * (this.parasiteOn ? this.keys.length / KEY_REF : 0);
    const km = this.parasiteOn && this.keys.length ? this.keyMode().key : -1;
    for (const sp of this.species) {
      const shuffle = sp.shuffle && this.mutOn;
      // The first few sit in the corner the key never reaches - a refuge, so a
      // run of a thousand generations cannot end in a whole side at zero. It is
      // the reason "neither side ever wins" is a steady state and not a fluke.
      const refuge = Math.min(REFUGE_N, sp.pop.length);
      // A parasite is a specialist: it fits the field it evolved on, and only
      // reaches a little way into the others.
      const myBite = bite * (this.hunt > 0 && sp !== this.species[this.hunt] ? SPILL : 1);
      const surv = [];
      for (let i = 0; i < sp.pop.length; i++) {
        if (i < refuge) { surv.push(sp.pop[i]); continue; }
        const p = km < 0 ? 1 : Math.exp(-myBite * fit(km, g_(sp, i)));
        if (this.rnd() < p) surv.push(g_(sp, i));
      }
      const used = this.shared ? this.totalHosts : sp.pop.length;
      const room = Math.max(0, 1 - (used / this.carry) ** 2);
      const births = Math.min(sp.cap, Math.max(refuge, Math.round(surv.length * sp.baby * room)));
      const next = new Array(births);
      for (let i = 0; i < births; i++) {
        let k;
        if (shuffle && surv.length > 1) {
          const pool = (this.rnd() < GENE_FLOW && sp.founders.length) ? sp.founders : surv;
          const pa = pool[(this.rnd() * pool.length) | 0];
          const pb = pool[(this.rnd() * pool.length) | 0];
          const sa = segOf(pa), sb = segOf(pb), so = [0, 0, 0];
          for (let j = 0; j < SEG_N; j++) so[j] = this.rnd() < 0.5 ? sa[j] : sb[j];
          k = comboOf(so[0], so[1], so[2]);
        } else {
          k = surv.length ? surv[(this.rnd() * surv.length) | 0] : sp.pop[0] ?? 0;
        }
        next[i] = mutate(k, this.muH, this.rnd);
      }
      sp.pop = next;
      sp.born += births;
    }
    if (this.parasiteOn) for (let sub = 0; sub < PAR_GENS; sub++) this._keyStep();
    this.gens++;
    if (this.parasiteOn && this.keys.length && this.species[0].pop.length) {
      const f = this.fit;
      this.tape.push(f);
      if (f > this.hi) this.hi = f;
      if (f < this.lo) this.lo = f;
    }
    if (!this.species[0].pop.length) return 'hosts gone';
    if (this.parasiteOn && !this.keys.length) return 'keys gone';
    return null;
  }

  /** One parasite generation. The parasite gets three of these to the host's one,
   *  which is why its key moves first in a real race and in this one. */
  _keyStep() {
    if (this.parasiteOn) {
      const hm = this.species[this.hunt] ? this.modeOf(this.species[this.hunt].pop).key : 0;
      const survK = [];
      for (const g of this.keys) if (this.rnd() < Math.exp(-KEY_DEATH * (1 - fitOf(g, hm)))) survK.push(g);
      const food = Math.min(1, 0.4 + this.totalHosts / (2 * KEY_FOOD));
      const room = Math.max(0, 1 - (this.keys.length / KEY_CAP) ** 2);
      const births = Math.min(KEY_CAP, Math.max(1, Math.round(survK.length * KEY_BABY * room * food)));
      const next = new Array(births);
      for (let i = 0; i < births; i++) {
        const k = survK.length ? survK[(this.rnd() * survK.length) | 0] : this.keys[0] ?? 0;
        next[i] = mutate(k, this.muK, this.rnd);
      }
      this.keys = next;
    }
  }

  /** How well the given key sits in a species' commonest lock. */
  fitInSpecies(ki, sp) {
    if (!this.parasiteOn || !sp.pop.length) return 0;
    return fitOf(ki, this.modeOf(sp.pop).key);
  }
}

/** A run: how many generations a second, and when it is over. */
export class Run {
  constructor(race, gens, seconds) {
    this.race = race;
    this.gens = gens;
    this.seconds = seconds;
    this.t = 0;
    this.carry = 0;
    this.on = false;
    this.over = null;
  }
  go() { this.t = 0; this.carry = 0; this.on = true; this.over = null; this.race.reset(); }
  get u() { return Math.min(1, this.t / this.seconds); }
  get running() { return this.on && this.t < this.seconds; }
  step(d) {
    if (!this.on) return null;
    this.t = Math.min(this.seconds, this.t + d);
    this.carry += d * (this.gens / this.seconds);
    const race = this.race;
    while (this.carry >= 1) {
      this.carry -= 1;
      const r = race.step();
      if (r) { this.on = false; this.over = r; return r; }
      if (race.gens >= this.gens) { this.t = this.seconds; this.on = false; this.over = 'done'; return 'done'; }
    }
    if (this.t >= this.seconds) { this.on = false; this.over = 'done'; return 'done'; }
    return null;
  }
}
