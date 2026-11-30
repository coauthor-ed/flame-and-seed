/**
 * EnzymeGalleryKit - the gallery, the dial lab, the body map and the seeded cell
 * for L05-04-04 (Book V.4). Not a scene: nothing here extends a simulation.
 *
 * Three enzymes on a bench, the dial lab's test dish with its pH strip, a cartoon
 * body map, and the cell of the hexokinase-less what-if. The scene files draw;
 * the models below (DialLab, Replay, StarvingCell) own every number.
 *
 * Model numbers (the sim's own; also in the generation log):
 *   amylase    cuts starch, optimum pH 7, peak 12 cuts/s
 *   pepsin     cuts protein, optimum pH 2, peak  9 cuts/s; its pocket stays
 *              covered by the tail until acid is added, and the tail never
 *              grows back
 *   hexokinase takes glucose AND ATP, optimum pH 7, peak 7 tags/s
 * A pH curve is Gaussian about the optimum; a substrate that does not fit, a
 * missing second substrate or a covered pocket all read exactly zero.
 */
import {
  W, H, rr, ellipse, blob, pill, leader, mix, alpha, lighten, darken, font,
  outBack, mulberry32, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { drawGlucose, drawPhosphate } from '../shared/WaterKit.js';

export { W, H, rr, ellipse, blob, pill, leader, mix, alpha, lighten, darken, font, outBack, drawShelf, drawCard };

/** A rounded rect built from a path: inside a transform, rr() would be recorded at
 *  its untransformed local coordinates and read as a stray text container. */
export function rpath(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

// -- The three enzymes --------------------------------------------------------------------

export const ENZ = [
  {
    n: 1, key: 's1', name: 'amylase', sub: 'starch', opt: 7, peak: 12, tail: false, pair: false,
    job: 'cuts', one: 'the alpha link', homes: ['mouth', 'gut'], note: 'mouth \u00b7 gut',
  },
  {
    n: 2, key: 's4', name: 'pepsin', sub: 'protein', opt: 2, peak: 9, tail: true, pair: false,
    job: 'cuts', one: 'the peptide link', homes: ['stomach'], note: 'stomach',
  },
  {
    n: 3, key: 's3', name: 'hexokinase', sub: 'glucose', opt: 7, peak: 7, tail: false, pair: true,
    job: 'tags', one: 'glucose + ATP', homes: ['cell'], note: 'every cell',
  },
];

export const SUBS = ['starch', 'protein', 'glucose'];
export const ATP = 'atp';
export const TILES = [...SUBS, ATP];
export const NAMES = ['amylase', 'pepsin', 'hexokinase', 'cellulase', 'lipase', 'protease'];
export const BLANK = '?';

/** The enzyme's own colour, from the theme series. */
export function enzCol(c, e) { return c[e.key]; }

/** Cuts (or tags) per second in the sim's units. Zero unless the pocket is the
 *  right shape, and zero for a tail enzyme until the tail has actually been cut. */
export function cutsAt(e, sub, ph, atp, tailGone = true) {
  if (sub !== e.sub) return 0;
  if (e.pair && !atp) return 0;
  if (e.tail && (!tailGone || ph > 5)) return 0;        // the tail still folds over the pocket
  const d = ph - e.opt;
  return Math.round(e.peak * Math.exp(-(d * d) / 5.5));
}

/** The unit the pH card and the test note read in, from the enzyme's own job. */
export function rateUnit(e) { return e.job === 'tags' ? 'tags per second' : 'cuts per second'; }
/** The plural count the test note reads in, from the enzyme's own job. */
export function rateNoun(e) { return e.job === 'tags' ? 'tags' : 'cuts'; }

/** The rows of the findings card for one enzyme, as [label, key]. */
export function findRows(e) {
  if (e.pair) return [['takes', 'sub'], ['needs', 'atp'], ['best pH', 'ph'], ['lives in', 'home']];
  return [['cuts', 'sub'], ['best pH', 'ph'], ['lives in', 'home']];
}

/** The answer a findings row shows once the learner has found it. */
export function findValue(e, key, lab) {
  if (key === 'sub') return e.sub;
  if (key === 'atp') return 'ATP';
  if (key === 'ph') return `${lab.peakPh ?? e.opt}`;
  return e.note;
}

// -- The enzyme: a lobed fold with a cleft, a face and sometimes a tail -------------------

/**
 * A folded protein with a pocket in its right side, drawn as one character.
 * o: { col, close 0..1, tailFly 0..1 (0 folded over, 1 gone), mood, t }
 * mood: 'idle' | 'happy' | 'strain' | 'sad' | 'sleep' | 'shock'
 */
export function drawEnzyme(ctx, c, x, y, s, o = {}) {
  const col = o.col ?? c.s1;
  const t = o.t ?? 0;
  const R = 58;
  const close = Math.max(0, Math.min(1, o.close ?? 0));
  const gap = 6 + 24 * (1 - close);
  const px = R * 0.76;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ellipse(ctx, px, 0, 31, gap * 0.55 + 7);                  // the pocket well
  ctx.fillStyle = mix(c.bgDeep, col, 0.1);
  ctx.fill();
  blob(ctx, 0, 7, R, R * 0.84, 8, 0.05, t * 0.7);            // cushion
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  blob(ctx, 0, 0, R, R * 0.84, 8, 0.05, t * 0.7);            // flat fill
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -R * 0.34, -R * 0.42, R * 0.3, R * 0.15, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.85);
  ctx.fill();
  for (const sg of [-1, 1]) {                                // the lips
    const ly = sg * (gap * 0.55 + 5);
    blob(ctx, px, ly, 23, 10, 7, 0.05, t * 0.9 + sg);
    ctx.fillStyle = darken(col, 0.14);
    ctx.fill();
    ellipse(ctx, px - 4, ly - sg * 3, 12, 4, -0.2 * sg);
    ctx.fillStyle = alpha(lighten(col, 0.5), 0.7);
    ctx.fill();
    ctx.save();                                               // arms
    ctx.translate(R * 0.5, sg * (20 + close * 5));
    ctx.rotate(sg * (0.5 - close * 0.3));
    rpath(ctx, 0, -5, 24, 10, 5);
    ctx.fillStyle = darken(col, 0.24);
    ctx.fill();
    ctx.restore();
  }
  if (o.tailFly != null && o.tailFly < 1) drawTail(ctx, col, o.tailFly);
  drawEnzFace(ctx, c, col, o.mood ?? 'idle', R);
  ctx.restore();
}

/** Pepsin's extra tail: a bead chain folded over the mouth of the pocket. */
function drawTail(ctx, col, fly) {
  const px = 58 * 0.76;
  const bead = lighten(col, 0.5);
  for (let i = 0; i < 6; i++) {
    const a = -1.25 + (i * 2.5) / 5;
    const bx = px + (30 + fly * 54) * Math.cos(a);
    const by = 30 * Math.sin(a) * (1 - fly * 0.3) - fly * 22 - fly * fly * 14;
    ctx.save();
    ctx.globalAlpha *= Math.max(0, 1 - fly);
    ctx.beginPath();
    ctx.arc(bx, by + 1.8, 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, 8, 0, Math.PI * 2);
    ctx.fillStyle = bead;
    ctx.fill();
    ellipse(ctx, bx - 2.4, by - 2.6, 2.6, 1.7, -0.5);
    ctx.fillStyle = alpha(lighten(bead, 0.6), 0.85);
    ctx.fill();
    ctx.restore();
  }
}

function drawEnzFace(ctx, c, col, mood, R) {
  const ink = darken(mix(col, c.bgDeep, 0.62), 0.3);
  const fx = -R * 0.24, fy = -3, er = 5.2;
  ctx.save();
  ctx.lineCap = 'round';
  for (const sg of [-1, 1]) {
    const ex = fx + sg * 13;
    if (mood === 'sleep' || mood === 'strain') {
      ctx.beginPath();
      ctx.moveTo(ex - 5.5, fy + (mood === 'sleep' ? 1 : 3));
      ctx.lineTo(ex + 5.5, fy - (mood === 'sleep' ? 1 : 3));
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ellipse(ctx, ex, fy, er, er * 1.3);
      ctx.fillStyle = lighten(col, 0.88);
      ctx.fill();
      ellipse(ctx, ex + 1.8, fy + 1.4, er * 0.5, er * 0.66);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  if (mood === 'happy' || mood === 'strain') {
    for (const sg of [-1, 1]) {
      ellipse(ctx, fx + sg * 24, fy + 9, 6, 3.4);
      ctx.fillStyle = alpha(lighten(c.s6, 0.2), 0.45);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'shock' || mood === 'strain') {
    ctx.ellipse(fx, fy + 14, 5.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
  } else {
    if (mood === 'sad' || mood === 'sleep') ctx.arc(fx, fy + 20, 7, 1.2 * Math.PI, 1.8 * Math.PI);
    else ctx.arc(fx, fy + 10, mood === 'happy' ? 9 : 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/** A plinth under a gallery bust. */
export function drawPlinth(ctx, c, x, y, w) {
  rr(ctx, x - w / 2 + 3, y + 5, w, 13, 6);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, y, w, 13, 6);
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.4);
  ctx.fill();
  ellipse(ctx, x, y + 4, w / 2 - 10, 2.4);
  ctx.fillStyle = alpha(lighten(c.wood, 0.35), 0.5);
  ctx.fill();
}

// -- Substrates ---------------------------------------------------------------------------

const SUB_COL = { starch: 's2', protein: 'meat' };

/** A bead chain: starch (glucose units in a row) or protein (a coiling chain). */
export function drawChain(ctx, c, kind, x, y, s, o = {}) {
  const n = kind === 'starch' ? 5 : 6;
  const col = c[SUB_COL[kind]];
  const sp = (kind === 'starch' ? 20 : 18) * s;
  const r = (kind === 'starch' ? 11 : 10) * s;
  const amp = (kind === 'starch' ? 3 : 8) * s;
  const cut = o.cut ?? 0;
  const mid = (n - 2) / 2;
  const at = (i) => {
    const u = (i - (n - 1) / 2) * sp;
    const v = Math.sin(i * 1.35) * amp;
    return i <= mid ? [u - cut * 20 * s, v] : [u + cut * 30 * s, v];
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  for (let i = 0; i < n - 1; i++) {
    if (i === mid && cut > 0.05) continue;
    const a = at(i), b = at(i + 1);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.strokeStyle = i === mid ? c.warning : darken(col, 0.3);
    ctx.lineWidth = i === mid ? 6 : 5;
    ctx.stroke();
  }
  if (cut > 0.05) {
    const a = at(mid), b = at(mid + 1);
    for (const p of [a, b]) {
      const dir = p[0] < 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(p[0] + dir * 5, p[1]);
      ctx.lineTo(p[0] - dir * 1, p[1]);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  }
  for (let i = 0; i < n; i++) {
    const [bx, by] = at(i);
    ctx.beginPath();
    ctx.arc(bx, by + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgDeep, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, bx - r * 0.32, by - r * 0.36, r * 0.32, r * 0.2, -0.5);
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.85);
    ctx.fill();
  }
  ctx.restore();
}

/** ATP (n phosphates) or ADP, drawn with paths only so a transform cannot
 *  record a stray panel at its local coordinates. */
export function drawATPx(ctx, c, x, y, n = 3) {
  rpath(ctx, x - 34, y - 12, 26, 24, 8);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * 11, py = y + Math.sin(a) * 11;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = c.s3;
  ctx.fill();
  for (let k = 0; k < n; k++) {
    ctx.beginPath();
    ctx.arc(x + 22 + k * 16, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = k === 2 ? c.warning : darken(c.warning, 0.15);
    ctx.fill();
  }
}

/** One substrate in the dish. o: { cut 0..1, scale } */
export function drawSubstrate(ctx, c, kind, x, y, s = 1, o = {}) {
  if (kind === 'glucose') { drawGlucose(ctx, c, x, y, false); return; }
  if (kind === ATP) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    drawATPx(ctx, c, 0, 0, 3);
    ctx.restore();
    return;
  }
  drawChain(ctx, c, kind, x, y, s, o);
}

/** The little icon on a substrate tile. */
export function drawSubIcon(ctx, c, kind, x, y, s) {
  if (kind === 'glucose') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * 0.66, s * 0.66);
    drawGlucose(ctx, c, 0, 0, false);
    ctx.restore();
    return;
  }
  if (kind === ATP) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * 0.32, s * 0.32);
    drawATPx(ctx, c, 0, 0, 3);
    ctx.restore();
    return;
  }
  drawChain(ctx, c, kind, x, y, s * 0.46, {});
}

/** Glucose and ATP together: the end phosphate flies across to the glucose. */
export function drawPairing(ctx, c, gx, gy, ax, ay, u) {
  drawGlucose(ctx, c, gx, gy, false);
  drawATPx(ctx, c, ax, ay, u >= 0.5 ? 2 : 3);
  if (u > 0.5 && u < 0.95) {
    const v = (u - 0.5) / 0.45;
    const x0 = ax + 54, y0 = ay, x1 = gx + 22, y1 = gy - 14;
    drawPhosphate(ctx, c, x0 + (x1 - x0) * v, y0 + (y1 - y0) * v - Math.sin(v * Math.PI) * 20);
  } else if (u >= 0.95) {
    // the landed tag, ringed so it reads against the glucose's own amber
    ctx.beginPath();
    ctx.arc(gx + 22, gy - 14, 10, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.broth, 0.55);
    ctx.fill();
    drawPhosphate(ctx, c, gx + 22, gy - 14);
  }
}

// -- The test dish -------------------------------------------------------------------------

/** The lab's shallow tray: cushion, flat fill, a lit inner surface and a rim. */
export function drawDish(ctx, c, x0, y0, x1, h, tint) {
  const w = x1 - x0;
  rr(ctx, x0 + 3, y0 + 6, w, h, 14);
  ctx.fillStyle = darken(c.bgSurface, 0.45);
  ctx.fill();
  rr(ctx, x0, y0, w, h, 14);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3);
  ctx.fill();
  rr(ctx, x0 + 9, y0 + 8, w - 18, h - 20, 10);
  ctx.fillStyle = mix(c.bgDeep, tint ?? c.glass, 0.45);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = alpha(lighten(c.glass, 0.45), 0.8);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0 + 20, y0 + 9);
  ctx.lineTo(x0 + 96, y0 + 9);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 18, y0 + h - 7);
  ctx.lineTo(x1 - 18, y0 + h - 7);
  ctx.strokeStyle = alpha(darken(c.glass, 0.3), 0.4);
  ctx.stroke();
  ctx.restore();
}

/** Acid drops falling into the dish. */
export function drawAcid(ctx, c, x, y, u) {
  for (let i = 0; i < 4; i++) {
    const p = u * 1.7 - i * 0.14;
    if (p <= 0 || p >= 1) continue;
    const dx = x - 30 + i * 20, dy = y - 78 + p * 68;
    ctx.beginPath();
    ctx.moveTo(dx, dy + 11);
    ctx.quadraticCurveTo(dx - 8, dy, dx, dy - 9);
    ctx.quadraticCurveTo(dx + 8, dy, dx, dy + 11);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ellipse(ctx, dx - 2, dy + 2, 2, 3, -0.4);
    ctx.fillStyle = alpha(lighten(c.warning, 0.6), 0.8);
    ctx.fill();
  }
}

// -- The dial lab's model ---------------------------------------------------------------------

const TEST_S = 3.0, T_IN = 0.8, T_CLOSE1 = 1.25, T_CUT1 = 1.85, T_OUT1 = 2.5;
const SWEEP_STEP_S = 0.4, ACID_S = 1.5;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (v) => outBack(clamp01(v));

/**
 * The dial lab: which enzyme, which substrate is in the dish, the bath pH, the
 * tail, the sweep curve, the learner's record and the body-map guess.
 * step(d) returns the name of the event that just ended, or null.
 */
export class DialLab {
  constructor(n = 1) { this.reset(n); }

  reset(n = 1) {
    this.n = n;
    this.e = ENZ[n - 1];
    this.sub = null;
    this.atp = false;
    this.ph = 7;
    this.phTarget = 7;
    this.phase = 'idle';
    this.pt = 0;
    this.result = 0;
    this.works = false;
    this.cut = 0;
    this.out = 0;
    this.close = 0;
    this.travel = 0;
    this.tailFly = this.e.tail ? 0 : 1;
    this.tailGone = !this.e.tail;          // the tail is cut once and does not grow back
    this.acidU = 0;
    this.curve = new Array(12).fill(null);
    this.peakPh = null;
    this.peakCuts = 0;
    this.marks = {};
    this.found = { sub: false, ph: false, atp: false, home: false };
    this.home = null;
    this.miss = 0;
  }

  get busy() { return this.phase !== 'idle'; }
  get pocketShut() { return this.e.tail && !this.tailGone; }
  get sweeping() { return this.phase === 'sweep' || this.phase === 'acid'; }

  /** What one substrate in this bath would do right now. */
  would(sub, atp = this.atp) { return cutsAt(this.e, sub, this.ph, atp, this.tailGone); }

  pick(sub) {
    if (this.phase !== 'idle') return false;
    if (sub === ATP) { this.atp = !this.atp; return true; }
    if (sub !== this.sub) this.marks = {};
    this.sub = sub ?? null;
    return true;
  }

  test() {
    if (this.phase !== 'idle' || !this.sub) return false;
    this.result = this.would(this.sub);
    this.works = this.result > 0;
    this.phase = 'test';
    this.pt = 0;
    return true;
  }

  sweep() {
    if (this.phase !== 'idle' || !this.sub) return false;
    this.phase = 'sweep';
    this.pt = 0;
    this.marks = {};
    this.curve = new Array(12).fill(null);
    this.peakPh = null;
    this.peakCuts = 0;
    this.phTarget = 1;
    return true;
  }

  addAcid() {
    if (this.phase !== 'idle' || !this.e.tail) return false;
    this.phase = 'acid';
    this.pt = 0;
    this.acidU = 0;
    this.marks = {};
    this.phTarget = 2;
    return true;
  }

  /** Tap a spot on the body map. Returns 'home' or 'miss'. */
  guess(spot) {
    this.home = spot;
    if (this.e.homes.includes(spot)) { this.found.home = true; return 'home'; }
    this.miss = 1.4;
    return 'miss';
  }

  step(d) {
    if (this.miss > 0) this.miss = Math.max(0, this.miss - d);
    const dp = this.phTarget - this.ph;
    if (Math.abs(dp) > 0.01) this.ph += Math.sign(dp) * Math.min(Math.abs(dp), 7 * d);
    // Pepsin's tail folds over the pocket; only the acid in the dish cuts it, once.
    if (this.phase === 'acid' && !this.tailGone && this.ph <= 5) this.tailGone = true;
    this.tailFly = this.tailGone ? Math.min(1, this.tailFly + d * 2.4) : 0;

    if (this.phase === 'idle') {
      this.cut = 0; this.out = 0; this.close = 0; this.travel = 0; this.acidU = 0;
      return null;
    }
    const t = this.pt + d;
    this.pt = t;

    if (this.phase === 'test') {
      const reach = (this.sub === this.e.sub && !this.pocketShut) ? 1 : 0.86;
      if (t <= T_IN) this.travel = ease(t / T_IN) * reach;
      else if (t <= T_OUT1) this.travel = reach;
      else this.travel = reach * (1 - ease((t - T_OUT1) / (TEST_S - T_OUT1)));
      this.close = !this.works ? 0
        : t < T_CLOSE1 ? ease((t - T_IN) / (T_CLOSE1 - T_IN))
          : Math.max(0, 1 - (t - T_OUT1) / 0.45);
      this.cut = this.works ? clamp01((t - T_CLOSE1) / (T_CUT1 - T_CLOSE1)) : 0;
      this.out = clamp01((t - T_CUT1) / (T_OUT1 - T_CUT1));
      if (t >= TEST_S) {
        this.marks[this.sub] = this.works ? 'y' : 'n';
        if (this.works) { this.found.sub = true; if (this.e.pair) this.found.atp = true; }
        this.phase = 'idle';
        this.pt = 0;
        return 'test';
      }
      return null;
    }

    if (this.phase === 'sweep') {
      const i = Math.min(12, Math.floor(t / SWEEP_STEP_S) + 1);
      this.phTarget = i;
      for (let k = 1; k <= i; k++) {
        if (this.curve[k - 1] == null) this.curve[k - 1] = cutsAt(this.e, this.sub, k, this.atp, this.tailGone);
      }
      if (t >= 12 * SWEEP_STEP_S) {
        let best = -1;
        this.curve.forEach((v, k) => { if (v > best) { best = v; this.peakPh = k + 1; } });
        this.peakCuts = best;
        if (best > 0) this.found.ph = true;        // a shut pocket has not found its optimum yet
        this.phase = 'idle';
        this.pt = 0;
        return 'sweep';
      }
      return null;
    }

    if (this.phase === 'acid') {
      this.acidU = clamp01(t / 0.8);
      if (t >= ACID_S) { this.phase = 'idle'; this.pt = 0; this.acidU = 0; return 'acid'; }
      return null;
    }
    return null;
  }

  /** How the enzyme is feeling, for its face. */
  get mood() {
    if (this.phase === 'acid') return 'shock';
    if (this.phase === 'test') {
      if (this.cut > 0.2) return 'happy';
      if (this.close > 0.05) return 'strain';
      if (this.travel > 0.02) return this.sub === this.e.sub ? 'happy' : 'idle';
      return this.pocketShut ? 'sleep' : 'idle';
    }
    if (this.miss > 0) return 'sad';
    if (this.pocketShut) return 'sleep';
    return this.found.sub && this.found.ph && this.found.home ? 'happy' : 'idle';
  }
}

// -- The pH strip ------------------------------------------------------------------------------

export const PH_STRIP = { x0: 50, x1: 386, yBase: 476, h: 34 };
export const phX = (ph) => PH_STRIP.x0 + ((ph - 1) / 11) * (PH_STRIP.x1 - PH_STRIP.x0);
export const phY = (cuts, max) => PH_STRIP.yBase - (max ? (cuts / max) * PH_STRIP.h : 0);

/** The pH axis with the sweep curve growing across it. */
export function drawPHStrip(ctx, c, lab) {
  const { x0, x1, yBase, h } = PH_STRIP;
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let p = 1; p <= 12; p++) { const x = phX(p); ctx.moveTo(x, yBase + 3); ctx.lineTo(x, yBase + 7); }
  ctx.moveTo(x0, yBase + 1);
  ctx.lineTo(x1, yBase + 1);
  ctx.stroke();
  ctx.restore();
  for (const p of [1, 4, 7, 10, 12]) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${p}`, phX(p), yBase + 11);
  }
  ctx.save();                                   // chart grid: strokes, never thin fillRects
  ctx.strokeStyle = alpha(c.labelMuted, 0.16);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let g = 1; g <= 3; g++) { const gy = yBase - (h * g) / 4; ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); }
  ctx.stroke();
  ctx.restore();
  const drawn = lab.curve
    .map((v, k) => (v == null ? null : [phX(k + 1), phY(v, lab.e.peak)]))
    .filter(Boolean);
  if (drawn.length > 1) {
    ctx.save();
    ctx.strokeStyle = enzCol(c, lab.e);
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    drawn.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.restore();
  }
  const reading = Math.max(1, Math.min(12, lab.phase === 'sweep' ? lab.phTarget : lab.ph));
  const hx = phX(reading);
  ctx.beginPath();
  ctx.moveTo(hx, yBase - h - 6);
  ctx.lineTo(hx - 6, yBase - h - 15);
  ctx.lineTo(hx + 6, yBase - h - 15);
  ctx.closePath();
  ctx.fillStyle = lab.phase === 'sweep' ? c.warning : c.labelMuted;
  ctx.fill();
}

// -- The cartoon body map -----------------------------------------------------------------------

export const BODY_CARD = { x: 430, y: 58, w: 232, h: 268 };
const FIG_X = 546;
export const SPOT_BOX = [
  { key: 'mouth', x: 442, y: 272 },
  { key: 'stomach', x: 556, y: 272 },
  { key: 'gut', x: 442, y: 304 },
  { key: 'cell', x: 546, y: 304 },
];
export const SPOT_LABEL = { mouth: 'mouth', stomach: 'stomach', gut: 'gut', cell: 'every cell' };

/** A child drawn from primitives, with the chosen part lit. */
export function drawBodyMap(ctx, c, o = {}) {
  const lit = o.lit ?? null;
  const hot = o.hot ?? null;
  const t = o.t ?? 0;
  const cx = FIG_X;
  ctx.save();
  ctx.translate(o.ox ?? 0, o.oy ?? 0);
  ctx.scale(o.k ?? 1, o.k ?? 1);
  const skin = mix(c.warning, c.bgSurface, 0.32);
  const cloth = mix(c.s1, c.bgSurface, 0.38);
  const on = (k) => (lit === k || hot === k);
  for (const sg of [-1, 1]) {                                  // legs
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = sg < 0 ? darken(skin, 0.18) : skin;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx + sg * 10, 222);
    ctx.lineTo(cx + sg * 20, 252);
    ctx.stroke();
    ctx.restore();
  }
  rpath(ctx, cx - 22, 160, 44, 68, 16);                       // torso
  ctx.fillStyle = darken(cloth, 0.3);
  ctx.fill();
  rpath(ctx, cx - 22, 156, 44, 68, 16);
  ctx.fillStyle = cloth;
  ctx.fill();
  ellipse(ctx, cx - 12, 167, 11, 5, -0.4);
  ctx.fillStyle = alpha(lighten(cloth, 0.5), 0.6);
  ctx.fill();
  for (const sg of [-1, 1]) {                                  // arms
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = sg < 0 ? darken(skin, 0.18) : skin;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(cx + sg * 20, 166);
    ctx.lineTo(cx + sg * 32, 200);
    ctx.stroke();
    ctx.restore();
  }
  const st = on('stomach') ? c.s2 : mix(cloth, c.bgSurface, 0.35);  // stomach
  ellipse(ctx, cx + 4, 182, 15, 11);
  ctx.fillStyle = darken(st, 0.32);
  ctx.fill();
  ellipse(ctx, cx + 4, 179, 15, 11);
  ctx.fillStyle = st;
  ctx.fill();
  const gu = on('gut') ? c.s6 : mix(cloth, c.bgSurface, 0.35);     // gut
  ctx.save();
  ctx.strokeStyle = darken(gu, 0.24);
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 12, 199);
  ctx.quadraticCurveTo(cx + 4, 207, cx - 8, 215);
  ctx.quadraticCurveTo(cx - 20, 221, cx - 6, 227);
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();                                             // head
  ctx.arc(cx, 128, 30, 0, Math.PI * 2);
  ctx.fillStyle = darken(skin, 0.18);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, 125, 30, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();
  ellipse(ctx, cx - 11, 111, 11, 6, -0.5);
  ctx.fillStyle = alpha(lighten(skin, 0.5), 0.7);
  ctx.fill();
  for (const sg of [-1, 1]) {                                  // eyes
    ellipse(ctx, cx + sg * 10, 119, 4.2, 5.4);
    ctx.fillStyle = darken(c.bgDeep, 0.15);
    ctx.fill();
    ellipse(ctx, cx + sg * 10 - 1.2, 117, 1.5, 1.8);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  const mo = on('mouth') ? 7 : 3.4;                            // mouth
  ellipse(ctx, cx, 132, mo, mo * 0.8);
  ctx.fillStyle = on('mouth') ? darken(c.s6, 0.35) : darken(c.bgDeep, 0.3);
  ctx.fill();
  ctx.save();                                                  // hair
  ctx.beginPath();
  ctx.arc(cx, 121, 30, Math.PI * 1.06, Math.PI * 1.96);
  ctx.strokeStyle = darken(c.bgDeep, 0.42);
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  const cc = on('cell') ? c.s3 : mix(c.s3, c.bgSurface, 0.32);  // one cell, top right
  ctx.beginPath();
  ctx.arc(624, 108, 20, 0, Math.PI * 2);
  ctx.fillStyle = darken(cc, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(624, 105, 20, 0, Math.PI * 2);
  ctx.fillStyle = cc;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(624, 105, 12, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, cc, 0.4);
  ctx.fill();
  ellipse(ctx, 618, 99, 4, 3, -0.4);
  ctx.fillStyle = alpha(lighten(cc, 0.6), 0.8);
  ctx.fill();
  ctx.restore();
  void t;
}

// -- The explained gallery: one script per enzyme -----------------------------------------------

export const SCRIPTS = {
  1: [['slide', 0.9], ['close', 0.5], ['cut', 0.45], ['out', 1.0]],
  2: [['block', 0.6], ['acid', 0.7], ['tail', 0.8], ['slide', 0.6], ['close', 0.45], ['cut', 0.45], ['out', 0.9]],
  3: [['slide', 0.7], ['atp', 0.7], ['close', 0.5], ['move', 0.6], ['out', 0.9]],
};
export const ROLL_CALL = [['one', 0.9], ['two', 0.9], ['three', 0.9], ['all', 0.8]];

/** A step-by-step player for the explain scene. */
export class Replay {
  constructor(script = SCRIPTS[1]) { this.script = script; this.reset(); }

  reset() { this.t = 0; this.i = 0; this._u = 0; this.on = false; this.ended = false; }

  start(script) {
    this.script = script ?? SCRIPTS[1];
    this.reset();
    this.on = true;
  }

  get name() { return this.script[this.i]?.[0] ?? null; }
  /** 0..1 through the current step. */
  get u() { return Math.max(0, Math.min(1, this._u / (this.script[this.i]?.[1] ?? 1))); }

  advance(d) {
    if (!this.on) return null;
    this.t += d;
    this._u += d;
    if (this._u >= (this.script[this.i]?.[1] ?? 1)) {
      this._u = 0;
      this.i += 1;
      if (this.i >= this.script.length) { this.on = false; this.ended = true; return 'end'; }
      return this.script[this.i][0];
    }
    return null;
  }
}

// -- The hexokinase-less cell (the what-if) ----------------------------------------------------

export const CELL = {
  x: 486, y: 262, rx: 150, ry: 142,
  gate: { x: 344, y: 258 },
  hexo: { x: 414, y: 186 },
  nucleus: { x: 582, y: 196, r: 32 },
};
export const BATH = { x: 26, y: 196, w: 234, h: 140 };
export const FULL = 7;
export const TALLY = [
  { key: 'in', label: 'came in', col: 's1' },
  { key: 'out', label: 'went out', col: 's6' },
  { key: 'kept', label: 'kept in', col: 's3' },
];
const CARRY_S = 0.75, IN_S = 0.85, WANDER_S = 0.65, OUT_S = 0.8, TAG_S = 0.34;

function qbez(a, m, b, u) {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * m[0] + u * u * b[0], v * v * a[1] + 2 * v * u * m[1] + u * u * b[1]];
}

/** Glucose walking in through the carrier, and (untagged) straight back out. */
export class StarvingCell {
  constructor() { this.reset(); }

  reset() {
    this.rnd = mulberry32(31);
    this.t = 0;
    this.kept = 0;
    this.inTotal = 0;
    this.outTotal = 0;
    this.cd = 0.5;
    this.flip = 0;
    this.holding = false;
    this.filled = false;
    this.walk = [];
    for (let i = 0; i < FULL; i++) {
      this.walk.push({
        hx: BATH.x + 36 + (i % 4) * 52,
        hy: BATH.y + 44 + Math.floor(i / 4) * 48,
        st: 'bath', p: 0, ph: this.rnd() * 6, tag: 0, slot: -1,
      });
    }
  }

  /** With hexo on every arrival is tagged and stays; without it, it walks back out. */
  step(d, hexo) {
    this.t += d;
    this.flip = Math.max(0, this.flip - d * 2.6);
    this.cd -= d;
    const next = this.walk.find((w) => w.st === 'bath');
    if (this.cd <= 0 && !this.holding && this.kept < FULL && next) {
      this.cd = CARRY_S;
      this.flip = 1;
      this.holding = true;
      next.st = 'in';
      next.p = 0;
    }
    for (const w of this.walk) {
      if (w.st === 'bath') { w.ph += d; continue; }
      w.p += d;
      if (w.st === 'in') {
        w.tag = hexo ? Math.max(0, Math.min(1, (w.p - IN_S * 0.4) / TAG_S)) : 0;
        if (w.p >= IN_S) {
          this.holding = false;
          if (hexo) {
            w.st = 'kept';
            w.slot = this.kept;
            this.kept += 1;
            this.inTotal += 1;
            if (this.kept >= FULL) this.filled = true;
          } else { w.st = 'wander'; w.p = 0; }
        }
      } else if (w.st === 'wander') {
        if (w.p >= WANDER_S) { w.st = 'out'; w.p = 0; this.inTotal += 1; }
      } else if (w.st === 'out' && w.p >= OUT_S) {
        w.st = 'bath';
        w.p = 0;
        w.tag = 0;
        this.outTotal += 1;
      }
    }
  }

  /** Where one walker is right now, in canvas coordinates. */
  place(w, i) {
    const g = CELL.gate;
    const slot = [CELL.x - 84 + (i % FULL) * 28, CELL.y + 74];
    const home = [w.hx + Math.sin(w.ph * 1.4 + i) * 7, w.hy + Math.cos(w.ph * 1.1 + i) * 5];
    if (w.st === 'bath') return home;
    if (w.st === 'kept') return [slot[0], slot[1]];
    if (w.st === 'in') {
      const u = Math.max(0, Math.min(1, w.p / IN_S));
      if (u < 0.45) return qbez(home, [home[0] - 40, home[1] - 40], [g.x, g.y], u / 0.45);
      return qbez([g.x, g.y], [g.x + 30, g.y - 46], slot, (u - 0.45) / 0.55);
    }
    if (w.st === 'wander') {
      return qbez(slot, [slot[0] + 38, slot[1] - 30], [slot[0] + 6, slot[1] - 58], w.p / WANDER_S);
    }
    const u = Math.max(0, Math.min(1, w.p / OUT_S));
    const exit = [CELL.x - CELL.rx + 6, CELL.y + 56];
    if (u < 0.4) return qbez([slot[0] + 6, slot[1] - 58], [slot[0] - 20, slot[1] - 70], exit, u / 0.4);
    return qbez(exit, [exit[0] - 30, exit[1] - 30], home, (u - 0.4) / 0.6);
  }
}

/** The cell: a wall, a membrane, a face. */
export function drawCell(ctx, c, o = {}) {
  const t = o.t ?? 0;
  const col = mix(c.s4, c.bgSurface, 0.52);
  const { x, y, rx, ry } = CELL;
  ctx.save();
  blob(ctx, x, y + 6, rx, ry, 9, 0.03, t * 0.4);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  blob(ctx, x, y, rx, ry, 9, 0.03, t * 0.4);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();                                   // the wall: plant cells have one
  ctx.ellipse(x, y, rx - 3, ry - 3, 0, 0, Math.PI * 2);
  ctx.strokeStyle = mix(c.wood, col, 0.55);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();                                   // the membrane just inside it
  ctx.ellipse(x, y, rx - 16, ry - 15, 0, 0, Math.PI * 2);
  ctx.strokeStyle = mix(col, c.bgDeep, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, x - rx * 0.42, y - ry * 0.52, rx * 0.2, ry * 0.08, -0.35);
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.4);
  ctx.fill();
  drawCellParts(ctx, c, t);
  drawCellFace(ctx, c, x + 14, y - 26, 32, o.mood ?? 'ok', t);
  ctx.restore();
}

/** A nucleus and two mitochondria, so the cytoplasm is not an empty field. */
export function drawCellParts(ctx, c, t) {
  const n = CELL.nucleus;
  ctx.beginPath();
  ctx.arc(n.x, n.y + 3, n.r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s5, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.s5, c.bgSurface, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(n.x, n.y, n.r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.3);
  ctx.fill();
  ellipse(ctx, n.x - 10, n.y - 12, 9, 5, -0.5);
  ctx.fillStyle = alpha(lighten(c.s5, 0.55), 0.65);
  ctx.fill();
  for (const [mx, my, rot] of [[392, 300, -0.3], [616, 302, 0.35]]) {
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 3, 22, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s6, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.s6, c.bgSurface, 0.4);
    ctx.fill();
    ctx.strokeStyle = alpha(darken(c.s6, 0.3), 0.85);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(i * 8, -5);
      ctx.quadraticCurveTo(i * 8 + 4, 0, i * 8, 5);
    }
    ctx.stroke();
    ctx.restore();
  }
  void t;
}

/** mood: 'ok' | 'happy' | 'starving' */
export function drawCellFace(ctx, c, x, y, r, mood, t) {
  const ink = darken(mix(c.s4, c.bgDeep, 0.5), 0.35);
  const blink = Math.sin(t * 1.2) > 0.96 ? 0.18 : 1;
  ctx.save();
  ctx.lineCap = 'round';
  for (const sg of [-1, 1]) {
    if (mood === 'starving') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + sg * r * 0.45 - 6, y - r * 0.24);
      ctx.lineTo(x + sg * r * 0.45 + 6, y + r * 0.1);
      ctx.moveTo(x + sg * r * 0.45 + 6, y - r * 0.24);
      ctx.lineTo(x + sg * r * 0.45 - 6, y + r * 0.1);
      ctx.stroke();
      continue;
    }
    ellipse(ctx, x + sg * r * 0.44, y - r * 0.06, r * 0.2, r * 0.24 * blink);
    ctx.fillStyle = lighten(c.s4, 0.85);
    ctx.fill();
    ellipse(ctx, x + sg * r * 0.44 + r * 0.06, y - r * 0.04, r * 0.1, r * 0.13 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'starving') ctx.arc(x, y + r * 0.66, r * 0.34, 1.16 * Math.PI, 1.84 * Math.PI);
  else ctx.arc(x, y + r * 0.16, mood === 'happy' ? r * 0.36 : r * 0.28, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (mood === 'happy') {
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * r * 0.7, y + r * 0.2, r * 0.15, r * 0.08);
      ctx.fillStyle = alpha(lighten(c.s6, 0.2), 0.45);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The carrier in the wall: a small flipper that takes one glucose at a time. */
export function drawCarrier(ctx, c, x, y, flip, t, full) {
  const col = mix(c.s5, c.bgSurface, 0.1);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.2 - flip * 0.45);
  blob(ctx, 0, 4, 23, 27, 7, 0.05, t * 0.8);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  blob(ctx, 0, 0, 23, 27, 7, 0.05, t * 0.8);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -8, -11, 8, 4.4, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.8);
  ctx.fill();
  ellipse(ctx, 11, 2, 9, 7);
  ctx.fillStyle = mix(c.bgDeep, col, 0.12);
  ctx.fill();
  if (full) {
    ctx.beginPath();
    ctx.arc(12, 2, 7, 0, Math.PI * 2);
    ctx.fillStyle = c.broth;
    ctx.fill();
  }
  ctx.restore();
}

/** A row of stored glucose; the kept ones carry their phosphate bead. */
export function drawStore(ctx, c, kept, n = FULL) {
  for (let i = 0; i < n; i++) {
    const x = CELL.x - 84 + i * 28, y = CELL.y + 74;
    if (i >= kept) {                          // an empty socket, so the count reads
      ctx.save();
      ctx.globalAlpha *= 0.4;
      ctx.strokeStyle = c.labelMuted;
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.6, 0.6);
    drawGlucose(ctx, c, 0, 0, true);
    ctx.restore();
  }
}

/** A shallow tank of sugar, with drifting hexagons. */
export function drawBath(ctx, c, t, hexo) {
  const { x, y, w, h } = BATH;
  rr(ctx, x, y + 5, w, h, 14);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.12);
  ctx.fill();
  rr(ctx, x + 8, y + 8, w - 16, h - 16, 10);
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.2);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = alpha(lighten(c.water, 0.4), 0.4);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 20, y + 14);
  ctx.lineTo(x + w - 40, y + 14);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 13; i++) {
    const px = x + 26 + ((i * 41) % (w - 52));
    const py = y + 30 + ((i * 27) % (h - 56)) + Math.sin(t * 0.9 + i) * 4;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(0.4, 0.4);
    ctx.globalAlpha *= 0.75;
    drawGlucose(ctx, c, 0, 0, false);
    ctx.restore();
  }
  void hexo;
}
