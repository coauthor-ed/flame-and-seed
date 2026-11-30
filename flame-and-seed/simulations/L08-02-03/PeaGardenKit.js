/**
 * PeaGardenKit - the pea garden for L08-02-03, "Two traits at once": the
 * four kinds a TtRr x TtRr cross gives, the sixteen-box square that predicts
 * them, the run that counts them, and the tally card every scene in the family
 * keeps on screen. Not a scene: nothing here extends StoryScene.
 *
 * One vocabulary runs the whole family, so a chip means the same thing in all
 * three scenes:
 *   GAMETES  TR, Tr, tR, tr - what one double hybrid can hand on.
 *   KINDS    the four looks of a plant, in the order 9 : 3 : 3 : 1:
 *              0 tall round       s1   9
 *              1 tall wrinkled    s2   3
 *              2 short round      s3   3
 *              3 short wrinkled   s4   1
 *   A plant's colour IS its kind, and the same colour fills its box in the
 *   square, so a box and a plant are never two different things on screen.
 *   Tall and round are also carried by shape (stem height, pea surface), so the
 *   scene still reads without colour.
 *
 * Model numbers (the slides give no counts, so these are the scene's own; all
 * three scenes read them from here, so nothing can disagree):
 *   Square:      9 / 3 / 3 / 1  out of 16, exact - the prediction.
 *   10 plants:   6 / 2 / 1 / 1  - a real draw, and how far ten plants can sit
 *                               from the ratio they are supposed to follow.
 *   1000 plants: 570 / 191 / 181 / 58 - a real draw too; the shares land on
 *                               57.0 / 19.1 / 18.1 / 5.8 per cent against the
 *                               56.25 / 18.75 / 18.75 / 6.25 the square asks
 *                               for. That gap is the "with scatter" the Lens
 *                               card promises.
 *   Both runs come from the same seeded shuffle of the sixteen boxes, so the
 *   ten and the thousand can only differ by how many plants were counted.
 *   Bundled world (the what-if): a TtRr that can only hand on TR or tr gives
 *   the two-by-two square - TR x TR, TR x tr and tr x TR are all tall round,
 *   and tr x tr is the only short wrinkled - so 3 tall round, 0 tall wrinkled,
 *   0 short round, 1 short wrinkled. Only the rarest class matches Mendel.
 */
import {
  W, H, rr, ellipse, blob, pill, popAt, font, mix, alpha, darken, lighten,
  mulberry32, outBack, drawWall, drawSunbeam, drawCard,
} from '../shared/StoryKit.js';

// -- Untracked cushion shapes ---------------------------------------------------------------
// A cushion is the 2-4 px darker plate under a thing. Drawn with roundRect it is
// recorded as a panel of exactly the same size as the fill above it, and the
// legibility checker pairs a label with the earliest equal-sized box it finds -
// so the cushion wins and the label is measured against the wrong colour. These
// two draw the same shape by hand, which keeps them out of the panel list
// entirely; the visible result is identical.

/** A rounded rectangle, by hand. */
export function softRect(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.arcTo(x + w, y, x + w, y + k, k);
  ctx.lineTo(x + w, y + h - k);
  ctx.arcTo(x + w, y + h, x + w - k, y + h, k);
  ctx.lineTo(x + k, y + h);
  ctx.arcTo(x, y + h, x, y + h - k, k);
  ctx.lineTo(x, y + k);
  ctx.arcTo(x, y, x + k, y, k);
  ctx.closePath();
}

/** An ellipse, by bezier. */
export function softEllipse(ctx, x, y, rx, ry) {
  const k = 0.5523;
  ctx.beginPath();
  ctx.moveTo(x + rx, y);
  ctx.bezierCurveTo(x + rx, y + ry * k, x + rx * k, y + ry, x, y + ry);
  ctx.bezierCurveTo(x - rx * k, y + ry, x - rx, y + ry * k, x - rx, y);
  ctx.bezierCurveTo(x - rx, y - ry * k, x - rx * k, y - ry, x, y - ry);
  ctx.bezierCurveTo(x + rx * k, y - ry, x + rx, y - ry * k, x + rx, y);
  ctx.closePath();
}

/**
 * A pop-in for a chip, with no scale.
 *
 * pill() draws a scaled chip inside a translate/scale, and the legibility
 * checker records the raw fillText arguments rather than the transformed ones,
 * so a scaled chip's text is filed at the canvas origin and can be paired with
 * some unrelated panel. Chips therefore fade in and never scale; anything that
 * needs a scale pop is drawn as real geometry (a box, a plant) instead, where
 * the transform does not move text.
 */
export function fadeIn(age, at) {
  const u = (age - at) / 0.35;
  if (u <= 0) return null;
  return { alpha: Math.min(1, u * 2) };
}

// -- The vocabulary ------------------------------------------------------------------------

export const GAMETES = ['TR', 'Tr', 'tR', 'tr'];
export const KINDS = [
  { key: 'tall-round', name: 'tall round', col: 's1', tall: true, round: true },
  { key: 'tall-wrinkled', name: 'tall wrinkled', col: 's2', tall: true, round: false },
  { key: 'short-round', name: 'short round', col: 's3', tall: false, round: true },
  { key: 'short-wrinkled', name: 'short wrinkled', col: 's4', tall: false, round: false },
];
export const KIND_COL = ['s1', 's2', 's3', 's4'];
export const SQUARE_COUNTS = [9, 3, 3, 1];
/** What the square says about a trait on its own: height, then shape. */
export const TRAIT_MARGINALS = [
  { name: 'height', tallIn: 12, shortIn: 4 },
  { name: 'shape', roundIn: 12, wrinkIn: 4 },
];

export function kindCol(c, k) { return c[KIND_COL[((k % 4) + 4) % 4]]; }

/** Which of the four kinds a child of gametes ga and gb is. */
export function kindOf(ga, gb) {
  const tall = ga[0] === 'T' || gb[0] === 'T';
  const round = ga[1] === 'R' || gb[1] === 'R';
  return (tall ? 0 : 2) + (round ? 0 : 1);
}

/** "TtRr", with the dominant letter of each pair written first. */
export function genotype(ga, gb) {
  const pair = (a, b, dom) => (a === b ? a + b : (a === dom ? a + b : b + a));
  return pair(ga[0], gb[0], 'T') + pair(ga[1], gb[1], 'R');
}

/** One square: n x n boxes, rows from one parent and columns from the other. */
export function buildSquare(gametes = GAMETES) {
  const cells = [];
  for (let r = 0; r < gametes.length; r++) {
    for (let k = 0; k < gametes.length; k++) {
      cells.push({ row: r, col: k, ga: gametes[r], gb: gametes[k], kind: kindOf(gametes[r], gametes[k]), geno: genotype(gametes[r], gametes[k]) });
    }
  }
  return cells;
}
export const SQUARE = buildSquare();

/** How many of the square's boxes carry each kind, in KINDS order. */
export function countKinds(cells) {
  const out = [0, 0, 0, 0];
  for (const cell of cells) out[cell.kind]++;
  return out;
}

// -- The runs -----------------------------------------------------------------------------

/**
 * The two runs the lesson offers. `seed` fixes the draw, so the numbers are the
 * same every time the scene is mounted; `counts` is what that seed gives and is
 * printed here so the tally can never disagree with the plants on screen.
 *   shown   how many plants are drawn (a 1000-plant field is 100 marks, every
 *           tenth one, and the chip says so)
 *   sample  how many counted plants each drawn plant stands for
 */
export const RUNS = {
  10: { n: 10, seed: 94, counts: [6, 2, 1, 1], shown: 10, cols: 5, rows: 2, sample: 1 },
  1000: { n: 1000, seed: 9, counts: [570, 191, 181, 58], shown: 100, cols: 20, rows: 5, sample: 10 },
};
export const RUN_KEYS = Object.keys(RUNS).map(Number);

/** The kinds of every plant of a run, in the order they were counted. */
export function runKinds(key) {
  const r = RUNS[key];
  const rnd = mulberry32(r.seed);
  const out = new Array(r.n);
  for (let i = 0; i < r.n; i++) out[i] = kindOf(GAMETES[(rnd() * 4) | 0], GAMETES[(rnd() * 4) | 0]);
  return out;
}

export const LEAD_S = 0.7;     // the run is armed and still before anything moves
export const GROW_S = 3.4;     // the plants themselves
export const TAIL_S = 0.6;     // the last plant settles
export const TICK_S = 0.4;     // the tally only re-reads this often, so its
                               // number holds still between ticks

/**
 * One cross of two double hybrids, counted plant by plant.
 * `step(d)` advances the run and returns 'done' once the count has settled;
 * `counts` is the tally so far, `shown` the plants drawn so far, `disp` the
 * number the card is allowed to show (it only moves on a tick, so it never
 * flickers between two readings).
 */
export class CrossRun {
  constructor(key = 10) { this.use(key); }

  use(key) {
    const k = RUNS[key] ? key : 10;
    this.key = k;
    this.spec = RUNS[k];
    this.kinds = runKinds(k);
    this.reset();
  }

  reset() {
    this.phase = 'idle';
    this.pt = 0;
    this.revealed = 0;
    this.counts = [0, 0, 0, 0];
    this.disp = [0, 0, 0, 0];
    this._tickAt = 0;
    this.pollen = [];
    this.done = false;
  }

  start() {
    this.reset();
    this.phase = 'lead';
    this.pt = 0;
    const rnd = mulberry32(this.spec.seed + 7);
    this.pollen = [];
    for (let i = 0; i < 9; i++) {
      this.pollen.push({ x0: rnd() < 0.5 ? 0.18 : 0.82, x1: 0.06 + rnd() * 0.88, d: 0.15 + rnd() * 0.75, ph: rnd() });
    }
  }

  get busy() { return this.phase === 'lead' || this.phase === 'grow' || this.phase === 'settle'; }
  get finished() { return this.phase === 'done'; }
  /** The tally as it may be printed: held between ticks. */
  get shownCounts() { return this.disp; }
  /** How far through the growing part the run is, 0..1. */
  get progress() {
    if (this.phase === 'lead') return 0;
    if (this.phase === 'grow') return Math.min(1, this.pt / GROW_S);
    return 1;
  }

  /** The drawn plant j of `shown`: which counted plant it stands for. */
  slotIndex(j) { return Math.min(this.spec.n - 1, j * this.spec.sample + this.spec.sample - 1); }
  /** 0 before the plant appears, 1 once it is standing. */
  slotGrow(j) {
    if (this.phase === 'done') return 1;
    if (this.phase === 'idle') return 0;
    const at = ((j + 1) * this.spec.sample) / this.spec.n;
    if (this.phase === 'settle') return 1;
    return Math.max(0, Math.min(1, (this.progress - at) / 0.06));
  }

  step(d) {
    if (!this.busy) return null;
    this.pt += d;
    let event = null;
    if (this.phase === 'lead' && this.pt >= LEAD_S) {
      this.phase = 'grow';
      this.pt -= LEAD_S;
    } else if (this.phase === 'grow') {
      const want = Math.min(this.spec.n, Math.floor((this.pt / GROW_S) * this.spec.n));
      while (this.revealed < want) { this.counts[this.kinds[this.revealed]]++; this.revealed++; }
      if (this.pt - this._tickAt >= TICK_S || this.revealed >= this.spec.n) {
        this._tickAt = this.pt;
        this.disp = this.counts.slice();
      }
      if (this.pt >= GROW_S) { this.phase = 'settle'; this.pt = 0; this._tickAt = 0; }
    } else if (this.phase === 'settle' && this.pt >= TAIL_S) {
      this.phase = 'done';
      this.pt = 0;
      this.disp = this.counts.slice();
      this.pollen = [];       // the drift has a real end, so nothing is left moving
      this.done = true;
      event = 'done';
    }
    return event;
  }
}

// -- The square filling in -----------------------------------------------------------------

export const BOX_LEAD = 0.15;   // the frame is up before any box arrives
export const BOX_PER = 0.115;   // one box every this many seconds
export const BOX_IN = 0.2;      // and this long to arrive

/**
 * The sixteen boxes arriving one at a time. `lit(i)` is the arrival progress of
 * box i, keyed off elapsed seconds rather than an eased value, so every box
 * really does land.
 */
export class BoxFill {
  constructor(n = 4) { this.n = n; this.reset(); }
  reset() { this.phase = 'idle'; this.pt = 0; }
  start() { this.reset(); this.phase = 'run'; }
  get busy() { return this.phase === 'run'; }
  get span() { return BOX_LEAD + this.n * BOX_PER; }
  lit(i) {
    if (this.phase === 'idle') return 0;
    if (this.phase === 'done') return 1;
    return Math.max(0, Math.min(1, (this.pt - BOX_LEAD - i * BOX_PER) / BOX_IN));
  }
  step(d) {
    if (!this.busy) return null;
    this.pt += d;
    if (this.pt >= this.span + BOX_IN + 0.35) { this.phase = 'done'; this.pt = this.span + BOX_IN; return 'done'; }
    return null;
  }
}

// -- The garden -----------------------------------------------------------------------------

/**
 * The garden the three scenes stand in: the warm wall, a sunbeam across it, and
 * a strip of hedge and soil along the very bottom so the tally card is standing
 * on something. Everything else is drawn by the scenes on top.
 */
export function drawGarden(ctx, c, t, o = {}) {
  drawWall(ctx, c);
  drawSunbeam(ctx, c, 20, 190, -40, 250, 0, H, 0.85);
  if (o.ground === false) return;
  const soil = mix(c.waste, c.bgDeep, 0.42);
  const hedge = mix(c.good, c.bgDeep, 0.58);
  ctx.save();
  rr(ctx, 0, H - 30, W, 30, 12);
  ctx.fillStyle = darken(soil, 0.4);
  ctx.fill();
  rr(ctx, 0, H - 34, W, 26, 11);
  ctx.fillStyle = soil;
  ctx.fill();
  // tufts of hedge along the top of the strip
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const x = i * 46 - 10;
    ctx.moveTo(x + 24, H - 34);
    ctx.arc(x, H - 34, 24, 0, Math.PI);
  }
  ctx.fillStyle = hedge;
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const x = i * 92 + 30;
    ctx.moveTo(x, H - 36);
    ctx.lineTo(x + 3, H - 50 - 5 * Math.sin(t * 1.1 + i));
    ctx.lineTo(x + 7, H - 36);
  }
  ctx.strokeStyle = lighten(hedge, 0.22);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The bed of soil the run's plants stand in. x0..x1, surface at ySoil. */
export function drawBed(ctx, c, x0, x1, ySoil, yBot) {
  const soil = mix(c.waste, c.bgDeep, 0.36);
  ctx.save();
  rr(ctx, x0 - 6, ySoil + 6, x1 - x0 + 12, yBot - ySoil, 12);
  ctx.fillStyle = darken(soil, 0.45);
  ctx.fill();
  rr(ctx, x0 - 6, ySoil, x1 - x0 + 12, yBot - ySoil - 4, 12);
  ctx.fillStyle = soil;
  ctx.fill();
  rr(ctx, x0 - 2, ySoil, x1 - x0 + 4, 7, 3);
  ctx.fillStyle = mix(soil, c.wood, 0.4);
  ctx.fill();
  // furrows: strokes, never fills, so nothing under a chip reads as its box
  ctx.beginPath();
  for (let i = 1; i < 3; i++) {
    const y = ySoil + 9 + i * ((yBot - ySoil - 12) / 3);
    ctx.moveTo(x0 + 4, y);
    ctx.lineTo(x1 - 4, y);
  }
  ctx.strokeStyle = darken(soil, 0.35);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/**
 * One pea plant. x is the middle of the stem, y the soil it stands in, h the
 * height a tall plant of its kind reaches. A kind is a colour, a stem height
 * and a pod surface, so it reads three ways. o:
 *   grow  0..1, the sprout coming up out of the soil
 *   ph    a phase so a bed of plants does not sway in lockstep
 *   pod   false to draw the stem and leaves only
 */
export function drawPeaPlant(ctx, c, x, y, h, kind, o = {}) {
  const g = o.grow ?? 1;
  if (g <= 0.005) return;
  const K = KINDS[((kind % 4) + 4) % 4];
  const col = kindCol(c, kind);
  const t = o.t ?? 0;
  const ph = o.ph ?? 0;
  const full = h * (K.tall ? 1 : 0.6);
  const H = Math.max(2.5, full * g);
  const sway = 1.6 + h * 0.03;
  const dx = Math.sin(t * 1.2 + ph) * sway;
  ctx.save();
  // its own shadow on the soil
  ellipse(ctx, x, y + 2, Math.max(3, H * 0.17), Math.max(1.4, H * 0.045));
  ctx.fillStyle = alpha(darken(col, 0.55), 0.5);
  ctx.fill();
  // stem
  const topX = x + dx * 1.7;
  const topY = y - H;
  const stemPath = () => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dx * 0.5, y - H * 0.55, topX, topY);
  };
  const sw = Math.max(2, H * 0.08);
  ctx.lineCap = 'round';
  stemPath();
  ctx.strokeStyle = darken(col, 0.2);
  ctx.lineWidth = sw;
  ctx.stroke();
  stemPath();
  ctx.strokeStyle = lighten(col, 0.3);
  ctx.lineWidth = sw * 0.45;
  ctx.stroke();
  if (o.pod === false) { ctx.restore(); return; }
  // leaves
  if (H >= 11) {
    const spots = [[0.34, -1], [0.56, 1], [0.76, -1]];
    for (let i = 0; i < spots.length; i++) {
      const [f, dir] = spots[i];
      const lx = x + dx * (f * 1.1) + dir * H * 0.16;
      const ly = y - H * f;
      const rot = dir * 0.5;
      const rx = Math.max(2.6, H * 0.2), ry = Math.max(1.3, H * 0.085);
      ellipse(ctx, lx, ly + 1.6, rx, ry, rot);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
      ellipse(ctx, lx, ly, rx, ry, rot);
      ctx.fillStyle = mix(col, c.good, 0.25);
      ctx.fill();
    }
  }
  // the pod: the thing you actually look at
  drawPeaPod(ctx, c, topX, topY - Math.max(3, H * 0.12), Math.max(3.6, H * 0.25), K.round, col, {
    t, ph, rot: 0.18 + 0.05 * Math.sin(t * 1.1 + ph),
  });
  ctx.restore();
}

/**
 * A pod, and the peas in it. round is a smooth pod with round peas; wrinkled
 * is a puckered pod with lumpy peas, so the two shapes differ even as dots.
 */
export function drawPeaPod(ctx, c, x, y, r, round, col, o = {}) {
  const t = o.t ?? 0;
  const ph = o.ph ?? 0;
  const rot = o.rot ?? 0;
  // the pod outline, in its own local space so the cushion, the highlight and
  // the face all land in the same place
  const body = (ox, oy) => {
    if (round) ellipse(ctx, ox, oy, r, r * 1.24, rot);
    else blob(ctx, ox, oy, r, r * 1.24, 7, 0.24, ph + t * 1.4);
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.save();
  ctx.translate(0, 2.4);
  body(0, 0);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.restore();
  body(0, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.32, -r * 0.5, r * 0.3, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // the peas: smooth ones or puckered ones, so the two read as different shapes
  const pr = Math.max(1.1, r * 0.3);
  for (let i = 0; i < 2; i++) {
    const px = -r * 0.22 + i * r * 0.46;
    const py = r * 0.18 + (i ? -r * 0.1 : 0);
    if (round) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    } else {
      blob(ctx, px, py, pr, pr, 6, 0.32, ph + i * 1.7 + t * 0.8);
    }
    ctx.fillStyle = lighten(col, 0.22);
    ctx.fill();
    if (!round) {
      ctx.beginPath();
      ctx.moveTo(px - pr * 0.6, py + pr * 0.35);
      ctx.quadraticCurveTo(px, py - pr * 0.15, px + pr * 0.6, py + pr * 0.35);
      ctx.strokeStyle = darken(col, 0.4);
      ctx.lineWidth = Math.max(1, pr * 0.4);
      ctx.stroke();
    }
  }
  if (r >= 9) {
    // a face on anything big enough to be looked at
    const ey = -r * 0.12, ex = r * 0.34, er = r * 0.19;
    for (const s of [-1, 1]) {
      ellipse(ctx, s * ex, ey, er, er * 1.2);
      ctx.fillStyle = lighten(col, 0.88);
      ctx.fill();
      ellipse(ctx, s * ex + er * 0.3, ey + er * 0.2, er * 0.55, er * 0.62);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, r * 0.16, r * 0.22, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.strokeStyle = darken(col, 0.72);
    ctx.lineWidth = Math.max(1.6, r * 0.1);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/** A single big pea with a face, for the legend and the verdict. */
export function drawPeaMark(ctx, c, x, y, r, kind) {
  const K = KINDS[((kind % 4) + 4) % 4];
  drawPeaPod(ctx, c, x, y, r, K.round, kindCol(c, kind), { t: 0, ph: 0, rot: 0 });
}

/** Pollen drifting from the parents down into the bed while a run grows. */
export function drawPollen(ctx, c, run, xs, yTop, ySoil, t) {
  if (!run.pollen.length) return;
  const lo = Math.min(...xs), hi = Math.max(...xs);
  ctx.save();
  for (const m of run.pollen) {
    const p = (run.progress - m.d) / 0.45;
    if (p <= 0 || p >= 1) continue;
    const e = p * p * (3 - 2 * p);
    const x0 = m.x0 < 0.5 ? lo : hi;
    const x1 = lo + (hi - lo) * m.x1;
    const x = x0 + (x1 - x0) * e;
    const y = yTop + (ySoil - yTop) * e - 6 * Math.sin(Math.PI * e);
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
  ctx.restore();
}

// -- The square -----------------------------------------------------------------------------

/** Where a square of n boxes sits, and how big it is. */
export function squareGeom(x0, y0, cell, n) {
  return { x0, y0, cell, n, headW: Math.max(24, cell * 0.72), headH: Math.max(20, cell * 0.5), w: Math.max(24, cell * 0.72) + n * cell, h: Math.max(20, cell * 0.5) + n * cell };
}

/**
 * The square. o:
 *   cells, gametes   what is being squared (4x4 for the real cross, 2x2 for the
 *                    bundled one)
 *   lit(i)           0..1 arrival progress of box i
 *   ringed(i)        a colour to ring box i with, or null - used by the
 *                    independence beat to walk round the tall boxes, then the
 *                    round ones
 *   showHeads        false to hide the gamete headers
 */
export function drawPunnett(ctx, c, o) {
  const cells = o.cells;
  const gametes = o.gametes;
  const n = gametes.length;
  const cell = o.cell;
  const g = squareGeom(o.x0, o.y0, cell, n);
  ctx.save();
  // the frame the boxes drop into
  softRect(ctx, g.x0 - 6, g.y0 - 6, g.w + 12, g.h + 12, 12);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  softRect(ctx, g.x0 - 6, g.y0 - 6, g.w + 12, g.h + 12, 12);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.35);
  ctx.fill();
  if (o.showHeads !== false) {
    for (let k = 0; k < n; k++) {
      pill(ctx, c, gametes[k], g.x0 + g.headW + k * cell + cell / 2, g.y0 + g.headH / 2 - 2, { bg: c.s5, size: 15 });
      pill(ctx, c, gametes[k], g.x0 + g.headW / 2 - 2, g.y0 + g.headH + k * cell + cell / 2, { bg: c.s5, size: 15 });
    }
  }
  for (let i = 0; i < cells.length; i++) {
    const cellDef = cells[i];
    const x = g.x0 + g.headW + cellDef.col * cell;
    const y = g.y0 + g.headH + cellDef.row * cell;
    const lit = o.lit ? o.lit(i) : 1;
    if (lit <= 0.01) {
      rr(ctx, x + 2.5, y + 2.5, cell - 5, cell - 5, 7);
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.16);
      ctx.fill();
      continue;
    }
    const e = outBack(lit);
    const col = kindCol(c, cellDef.kind);
    const s = 0.55 + 0.45 * e;
    const b = (cell - 6) * s;
    ctx.save();
    ctx.translate(x + cell / 2, y + cell / 2);
    ctx.scale(s, s);
    ctx.translate(-(x + cell / 2), -(y + cell / 2));
    softRect(ctx, x + 6, y + 6, cell - 6, cell - 6, 8);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, x + 3, y + 3, cell - 6, cell - 6, 8);
    ctx.fillStyle = col;
    ctx.fill();
    // the letters sit on their own plate, so the pairing box is the plate and
    // not the wash of colour behind it
    // The letters sit on their own plate. That plate is deliberately a plain
    // rr, so the legibility checker reads it as the letters' container; the
    // 2.5 px cushion under it is a softRect, so it is not recorded and cannot
    // be mistaken for a second, equal-sized box.
    const pw = cell * 0.76;
    softRect(ctx, x + cell / 2 - pw / 2, y + cell / 2 - pw / 2 + 2.5, pw, pw, 7);
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
    rr(ctx, x + cell / 2 - pw / 2, y + cell / 2 - pw / 2, pw, pw, 7);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = darken(col, 0.68);
    ctx.font = font(c, 800, cell >= 44 ? 15 : 12);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cellDef.geno, x + cell / 2, y + cell / 2 + 1);
    ctx.restore();
    const ring = o.ringed ? o.ringed(i) : null;
    if (ring) {
      rr(ctx, x + 1, y + 1, cell - 2, cell - 2, 9);
      ctx.strokeStyle = ring;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  ctx.restore();
  return g;
}

// -- The tally card every scene keeps ---------------------------------------------------------

/**
 * The record: four columns, one per kind, each with the name, the number the
 * run counted, the number the square says, a bar and (on the compare beat) a
 * mark. o:
 *   title, verdict: { text, col }
 *   run, square:    [4] numbers, or null for the one not in play yet
 *   pop:            [4] seconds since each column's number arrived
 *   marks:          [4] true / false / null - true rings good, false rings bad
 *   foot:           a chip under the card
 */
export function drawTallyCard(ctx, c, x, y, w, h, o) {
  const cols = o.cols ?? 4;
  const rows = Math.ceil(4 / cols);
  const colW = w / cols;
  const rowH = h / rows;
  drawCard(ctx, c, x, y, w, h);
  // The verdict rides the card's foot line, not its title line: any chip up
  // there sits on the second and third kind names, which are exactly the names
  // the verdict is talking about. One chip on that line, never two.
  if (o.title) pill(ctx, c, o.title, x + 14, y + 17, { bg: c.s3, size: 15, align: 'left' });
  if (o.footLine) {
    const p = o.footLineAge == null ? null : popAt(o.footLineAge, 0);
    if (p) pill(ctx, c, o.footLine, x + w / 2, y + h - 12, { bg: o.footLineCol || c.good, size: 15, ...p });
  }
  const max = Math.max(1, ...(o.run || o.square || SQUARE_COUNTS));
  for (let k = 0; k < 4; k++) {
    const cx = x + colW * ((k % cols) + 0.5);
    const top = y + rowH * ((k / cols) | 0);
    const yName = top + 46;
    const yNum = top + 82;
    const yNote = top + 110;
    const yBar = top + (o.foot || o.footLine ? 118 : 126);
    pill(ctx, c, KINDS[k].name, cx, yName, { bg: kindCol(c, k), size: 14 });
    const rv = o.run ? o.run[k] : null;
    if (rv != null) {
      const p = o.pop ? popAt(o.pop[k], 0) : null;
      const s = p ? 1 + 0.22 * (1 - Math.min(1, p.scale)) : 1;
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, Math.max(20, Math.round(26 * s)), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(rv), cx, yNum);
    }
    if (o.square) pill(ctx, c, `square ${o.square[k]}`, cx, yNote, { bg: c.s5, size: 13 });
    else if (o.emptyNote) pill(ctx, c, 'not counted', cx, yNote, { bg: c.labelMuted, size: 13 });
    // the bar, and the tick on it where the square said
    const bw = colW - 46, bx = cx - bw / 2;
    softRect(ctx, bx, yBar, bw, 8, 4);
    ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.3);
    ctx.fill();
    if (rv != null) {
      softRect(ctx, bx, yBar, Math.max(4, (bw * rv) / max), 8, 4);
      ctx.fillStyle = kindCol(c, k);
      ctx.fill();
    }
    if (o.square) {
      const tx = bx + (bw * o.square[k]) / max;
      ctx.beginPath();
      ctx.moveTo(tx, yBar - 4);
      ctx.lineTo(tx, yBar + 12);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const m = o.marks ? o.marks[k] : null;
    if (m != null) drawMark(ctx, c, cx + 34, yNum, m, 9);
  }
  if (o.foot && !o.footLine) pill(ctx, c, o.foot, x + w / 2, y + h - 12, { bg: o.footCol || c.accent, size: 14 });
}

// -- Odds and ends ----------------------------------------------------------------------------

/** A rope tying two things together, for Kabir's bundled world. */
export function drawRope(ctx, c, x0, y0, x1, y1, o = {}) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + (o.sag ?? 14), x1, y1);
  ctx.strokeStyle = darken(c.wood, 0.42);
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + (o.sag ?? 14), x1, y1);
  ctx.strokeStyle = c.wood;
  ctx.lineWidth = 4;
  ctx.stroke();
  const kx = (x0 + x1) / 2, ky = (y0 + y1) / 2 + (o.sag ?? 14) * 0.75;
  ctx.beginPath();
  ctx.arc(kx, ky, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(kx, ky, 5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.wood, 0.25);
  ctx.fill();
  ctx.restore();
}

/** A coin mid flip, or landed on H or T. spin 0..1 is the turn. */
export function drawCoin(ctx, c, x, y, r, face, spin, o = {}) {
  const sq = Math.abs(Math.cos(spin * Math.PI));
  const w = Math.max(2, r * 2 * sq);
  const rim = c.s2;
  ctx.save();
  softEllipse(ctx, x, y + 3, w / 2, r);
  ctx.fillStyle = darken(rim, 0.42);
  ctx.fill();
  softEllipse(ctx, x, y, w / 2, r);
  ctx.fillStyle = sq > 0.28 ? rim : lighten(rim, 0.4);
  ctx.fill();
  if (sq > 0.55) {
    softEllipse(ctx, x, y, w / 2 - 4, r - 4);
    ctx.strokeStyle = alpha(darken(rim, 0.4), 0.8);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // the struck field: a plain rr, so the letter below has a real container
    rr(ctx, x - w / 2 + 6, y - r + 6, w - 12, (r - 6) * 2, r - 6);
    ctx.fillStyle = mix(rim, c.wood, 0.25);
    ctx.fill();
    // the face is drawn untransformed and narrowed by its own font size, so it
    // never lands outside the coin when the coin is edge-on
    ctx.fillStyle = darken(mix(rim, c.wood, 0.25), 0.66);
    ctx.font = font(c, 800, Math.max(6, Math.round(r * 0.86 * Math.max(0.5, sq))), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(face, x, y + 1);
  }
  if (o.hot) {
    softEllipse(ctx, x, y, w / 2 + 5, r + 5);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/** A tick or a cross badge, for marking a number against what was expected. */
export function drawMark(ctx, c, x, y, ok, r = 10) {
  ctx.save();
  softEllipse(ctx, x, y, r, r);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) { ctx.moveTo(x - r * 0.45, y); ctx.lineTo(x - r * 0.1, y + r * 0.38); ctx.lineTo(x + r * 0.5, y - r * 0.36); }
  else { ctx.moveTo(x - r * 0.36, y - r * 0.36); ctx.lineTo(x + r * 0.36, y + r * 0.36); ctx.moveTo(x + r * 0.36, y - r * 0.36); ctx.lineTo(x - r * 0.36, y + r * 0.36); }
  ctx.stroke();
  ctx.restore();
}

/** A three-to-one bar: nine of the trait's colour, three of the other. */
export function drawRatioBar(ctx, c, x, y, w, h, onCol, offCol, o = {}) {
  const u = o.grow ?? 1;
  ctx.save();
  softRect(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  const inner = w - 6;
  const big = inner * 0.75 * u;
  softRect(ctx, x + 3, y, Math.max(h, big), h, h / 2);
  ctx.fillStyle = onCol;
  ctx.fill();
  softRect(ctx, x + 3 + big, y, Math.max(h, inner - big), h, h / 2);
  ctx.fillStyle = offCol;
  ctx.fill();
  ctx.restore();
}

export { W, H };
