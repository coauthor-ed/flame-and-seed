/**
 * FeedbackKit - the feedback factory (Book V.4, L05-04-05). Five enzyme
 * characters in a row, each with its pocket; the first also carries a second
 * pocket, the allosteric notch, that the pipeline's own product docks in. The
 * rest of the workshop: a substrate hopper, the product crate (a crate of gold
 * balls, so "the product is a ball" is literally true), the row of ATP coins
 * the cell spends, the builder that takes the product away, and the Factory
 * model that drives all of them.
 *
 * The model is the scene's own numbers, in product units per second:
 *   enzyme 1 is the bottleneck, 12/s; enzymes 2..5 run at 16/s so the first one
 *   always sets the pace. The product takes DELAY seconds to reach the notch
 *   (binding is not instant), which is why a too-strong feedback flickers
 *   instead of settling. One coin per ball made.
 *
 * Also here: the stomach-lining cell that pepsin eats if it wakes early.
 * Not a scene: nothing in this file extends StoryScene.
 */
import {
  W, H, blob, ellipse, rr, pill, alpha, mix, darken, lighten, font, mulberry32,
  drawWall, drawSunbeam, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { drawCoin } from '../shared/HillKit.js';

// -- the numbers ------------------------------------------------------------------

export const CELL = {
  V1: 12,          // enzyme 1's ceiling, product units per second
  VR: 16,          // enzymes 2..5 are faster: the first is the bottleneck
  K: 10,           // product at which the notch is half full
  DELAY: 1.0,      // s for the product to travel from the crate to the notch
  TAU: 0.25,       // s for the notch to fill and empty
  START: 8,        // the crate starts part full (two balls)
  RUN_S: 13,       // one run of the factory
  BALL: 4,         // product units in one drawn ball
  CAP: 16,         // balls the crate holds before it will not take more
  ZONE: [2, 10],   // the balls a steady factory keeps: the green band
  WASTE_MAX: 4,    // balls a good run may waste
  LO_MIN: 4,       // product units the level must never fall below (one ball)
  CARGO_V: 190,    // px/s a ball takes to cross the bench
};
export const NEED = { low: 4, high: 30, vary: 0 };
export const NEED_LABEL = { low: 'a little', high: 'a lot', vary: 'it varies' };
export const NEED_SHORT = { low: 'little', high: 'lot', vary: 'varies' };
/** The varying day: [from second, product units per second the cell is asking for]. */
export const VARY = [[0, 4], [3, 9], [5, 3], [8, 8], [10.5, 5]];

export function needAt(kind, t) {
  if (kind === 'high') return NEED.high;
  if (kind === 'vary') {
    let v = VARY[0][1];
    for (const [s, r] of VARY) if (t >= s) v = r;
    return v;
  }
  return NEED.low;
}

// -- where everything sits on the 680 x 520 bench ---------------------------------

export const LINE = {
  y: 214,          // the enzyme row
  x0: 132,         // enzyme 1
  dx: 78,          // spacing
  r: 30,           // enzyme radius
  n: 5,
  bench: 272,      // the wooden shelf the line stands on
  hopper: { x: 12, y: 140, w: 58, h: 92 },
  crate: { x: 508, y: 146, w: 120, h: 120 },
  builder: { x: 556, y: 344 },
  cardsY: 330,
  cardH: 148,
};

/** Enzyme i's centre x (0-based, 0 = the allosteric one). */
export function ex(i) { return LINE.x0 + LINE.dx * i; }

// -- the enzyme character --------------------------------------------------------

/** A socket bitten out of a body's rim: cushion rim, dark throat, light lip. */
function socket(ctx, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.68);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.82);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r + 1, 2.5, 3.9);
  ctx.strokeStyle = lighten(col, 0.4);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * One enzyme. o:
 *   bend 0..1   how hard the allosteric notch is pulling the fold shut
 *   open 0..1   the active site's own width (multiplied down by the bend)
 *   fill 0..1   how full the notch is (gold product balls dock there)
 *   sub          colour of a substrate ball chewing in the active site
 *   face         'idle' | 'strain' | 'happy' | 'x' | 'flat'
 *   asleep       draw the blocking tail over the active site (pepsinogen)
 *   label        chip under the enzyme
 *   col          body colour
 */
export function drawEnzyme(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.s5;
  const bend = Math.max(0, Math.min(1, o.bend ?? 0));
  const open = (o.open ?? 1) * (1 - 0.5 * bend);
  const fill = Math.max(0, Math.min(1, o.fill ?? 0));
  const ph = o.ph ?? 0;
  const strain = bend > 0.35;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.10 * bend);
  ctx.scale(1 - 0.09 * bend, 1 + 0.03 * bend);
  blob(ctx, 0, 5, r, r * 0.92, 9, 0.05, ph);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, 0, 0, r, r * 0.92, 9, 0.05, ph);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.16, -r * 0.58, r * 0.34, r * 0.15, -0.15);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // two sockets bitten out of the rim: the active site (right) and the
  // allosteric notch (far side, left). The bend squeezes the active one shut.
  const ar = r * (0.17 + 0.15 * open);
  socket(ctx, r * 0.86, 0, ar, col);
  socket(ctx, -r * 0.86, 0, r * 0.19, col);
  // product balls docked in the notch
  const docked = Math.min(2, Math.round(fill * 2.2));
  for (let i = 0; i < docked; i++) ball(ctx, -r * 0.86, (i - (docked - 1) / 2) * r * 0.3, r * 0.15, c.warning);
  // a substrate ball in the active site
  if (o.sub) ball(ctx, r * 0.8, 0, ar * 0.8, o.sub);
  if (o.asleep) {
    ctx.save();
    ctx.rotate(0.10 * bend);
    rr(ctx, r * 0.34, -r * 0.36, r * 0.72, r * 0.72, 7);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.strokeStyle = darken(c.warning, 0.4);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
  // face
  const exr = r * 0.17, eyr = r * 0.22;
  for (const s of [-1, 1]) {
    if (o.face === 'x') {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.24 - exr * 0.7, -r * 0.22 - eyr * 0.7);
      ctx.lineTo(s * r * 0.24 + exr * 0.7, -r * 0.22 + eyr * 0.7);
      ctx.moveTo(s * r * 0.24 + exr * 0.7, -r * 0.22 - eyr * 0.7);
      ctx.lineTo(s * r * 0.24 - exr * 0.7, -r * 0.22 + eyr * 0.7);
      ctx.strokeStyle = darken(col, 0.72);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else if (o.face === 'sleep') {
      ctx.beginPath();
      ctx.arc(s * r * 0.24, -r * 0.16, exr * 1.1, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = darken(col, 0.72);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else if (strain && o.face !== 'happy') {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.24 - exr, -r * 0.22 + eyr * 0.4);
      ctx.lineTo(s * r * 0.24 + exr, -r * 0.22 - eyr * 0.4);
      ctx.strokeStyle = darken(col, 0.72);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, s * r * 0.24, -r * 0.22, exr, eyr);
      ctx.fillStyle = lighten(col, 0.92);
      ctx.fill();
      ellipse(ctx, s * r * 0.24 + exr * 0.3, -r * 0.18, exr * 0.55, eyr * 0.6);
      ctx.fillStyle = darken(col, 0.75);
      ctx.fill();
    }
  }
  const face = o.face ?? 'idle';
  ctx.beginPath();
  if (face === 'sleep') {
    ctx.arc(0, r * 0.26, r * 0.14, 0.18 * Math.PI, 0.82 * Math.PI);
  } else if (face === 'x' || face === 'flat' || strain) {
    ctx.moveTo(-r * 0.13, r * 0.32);
    ctx.lineTo(r * 0.13, r * 0.32);
  } else {
    ctx.arc(0, r * 0.2, r * 0.2, 0.18 * Math.PI, 0.82 * Math.PI);
  }
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  // the z's of a sleeping enzyme, drawn untransformed
  if (o.asleep) {
    for (let i = 0; i < 2; i++) {
      const zx = x + r * 0.9 + i * 13, zy = y - r * 0.5 - i * 12, s = 5 + i * 2.5;
      ctx.beginPath();
      ctx.moveTo(zx - s, zy - s);
      ctx.lineTo(zx + s, zy - s);
      ctx.lineTo(zx - s, zy + s);
      ctx.lineTo(zx + s, zy + s);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }
  if (o.label) pill(ctx, c, o.label, x, o.labelY ?? y + r + 20, { bg: o.labelBg ?? darken(col, 0.1), size: 14 });
}

/** A ball: cushion shade, flat fill, one highlight. */
export function ball(ctx, x, y, r, col, o = {}) {
  if (o.alpha != null) { ctx.save(); ctx.globalAlpha *= o.alpha; }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.22, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 5) {
    ellipse(ctx, x - r * 0.32, y - r * 0.34, r * 0.3, r * 0.2, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  if (o.alpha != null) ctx.restore();
}

// -- the workshop furniture -------------------------------------------------------

/** Warm wall, a soft sunbeam, and the shelf the line stands on. */
export function drawBench(ctx, c) {
  drawWall(ctx, c);
  drawSunbeam(ctx, c, 30, 200, 130, 330, 0, LINE.bench + 10, 0.7);
  drawShelf(ctx, c, 10, 500, LINE.bench);
  rr(ctx, 16, LINE.bench + 15, 478, 9, 4);
  ctx.fillStyle = darken(c.wood, 0.45);
  ctx.fill();
}

/** The substrate hopper: a chute of blue balls pouring in at the left. */
export function drawHopper(ctx, c, box) {
  const { x, y, w, h } = box;
  rr(ctx, x, y + 5, w, h, 9);
  ctx.fillStyle = darken(c.wood, 0.5);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = darken(c.wood, 0.1);
  ctx.fill();
  ctx.fillStyle = darken(c.bgSurface, 0.1);
  rr(ctx, x + 7, y + 20, w - 14, h - 40, 6);
  ctx.fill();
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3; i++) {
      ball(ctx, x + 17 + i * 15 + (row % 2) * 6, y + 34 + row * 17, 7, c.s1);
    }
  }
  // the spout
  ctx.beginPath();
  ctx.moveTo(x + w - 6, y + h - 26);
  ctx.lineTo(x + w + 20, y + h - 10);
  ctx.lineTo(x + w - 6, y + h + 2);
  ctx.closePath();
  ctx.fillStyle = darken(c.wood, 0.25);
  ctx.fill();
}

/**
 * The product crate: a wooden box with `n` gold balls packed from the floor,
 * and the green band a steady factory keeps its level inside (ZONE).
 */
export function drawCrate(ctx, c, box, n) {
  const { x, y, w, h } = box;
  rr(ctx, x, y + 6, w, h, 10);
  ctx.fillStyle = darken(c.wood, 0.55);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = darken(c.wood, 0.18);
  ctx.fill();
  ctx.fillStyle = lighten(darken(c.wood, 0.3), 0.25);
  rr(ctx, x + 4, y + 4, w - 8, 10, 5);
  ctx.fill();
  const ix = x + 14, iy = y + 16, iw = w - 28, ih = h - 30;
  ctx.fillStyle = mix(c.bgSurface, darken(c.wood, 0.25), 0.45);
  rr(ctx, ix, iy, iw, ih, 7);
  ctx.fill();
  const cols = 4, dx = 22, dy = 22, r = 9;
  const rowY = (k) => iy + ih - 11 - k * dy;
  const zTop = rowY(Math.floor((CELL.ZONE[1] - 1) / cols));
  const zBot = rowY(Math.floor((CELL.ZONE[0] - 1) / cols));
  ctx.fillStyle = mix(mix(c.bgSurface, darken(c.wood, 0.25), 0.45), c.good, 0.3);
  rr(ctx, ix + 2, zTop, iw - 4, zBot - zTop + r * 1.4, 6);
  ctx.fill();
  ctx.strokeStyle = alpha(c.good, 0.55);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(ix + 2, zTop + 0.5); ctx.lineTo(ix + iw - 2, zTop + 0.5);
  ctx.moveTo(ix + 2, zBot + r * 1.4 - 0.5); ctx.lineTo(ix + iw - 2, zBot + r * 1.4 - 0.5);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < Math.min(CELL.CAP, n); i++) {
    const cx = ix + 11 + (i % cols) * dx;
    const cy = rowY(Math.floor(i / cols));
    if (cy < iy + 8) break;
    ball(ctx, cx, cy, r, c.warning);
  }
  // the out-chute the used balls leave by
  ctx.beginPath();
  ctx.moveTo(x + w - 48, y + h - 4);
  ctx.lineTo(x + w - 14, y + h - 4);
  ctx.lineTo(x + w - 22, y + h + 15);
  ctx.lineTo(x + w - 40, y + h + 15);
  ctx.closePath();
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
}

/** The cell's builder: takes the product away and stacks it as protein. */
export function drawBuilder(ctx, c, x, y, beads, t, o = {}) {
  const col = o.col ?? c.s3;
  const mood = o.mood ?? 'idle';
  blob(ctx, x, y + 4, 30, 28, 8, 0.05, 1.7);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, x, y, 30, 28, 8, 0.05, 1.7);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 11, y - 12, 9, 5, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const s of [-1, 1]) {
    if (mood === 'x') {
      ctx.beginPath();
      ctx.moveTo(x + s * 9 - 5, y - 4 - 5);
      ctx.lineTo(x + s * 9 + 5, y - 4 + 5);
      ctx.moveTo(x + s * 9 + 5, y - 4 - 5);
      ctx.lineTo(x + s * 9 - 5, y - 4 + 5);
      ctx.strokeStyle = darken(col, 0.75);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * 9, y - 4, 5.5, 6.5);
      ctx.fillStyle = lighten(col, 0.92);
      ctx.fill();
      ellipse(ctx, x + s * 9 + 1.6, y - 3, 3, 3.6);
      ctx.fillStyle = darken(col, 0.75);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'x') {
    ctx.moveTo(x - 7, y + 13);
    ctx.lineTo(x + 7, y + 13);
  } else if (mood === 'happy') {
    ctx.arc(x, y + 6, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  } else {
    ctx.arc(x, y + 8, 7, 0.15 * Math.PI, 0.7 * Math.PI);
  }
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the tray of built protein beside it
  rr(ctx, x + 40, y - 4, 62, 34, 7);
  ctx.fillStyle = darken(c.wood, 0.15);
  ctx.fill();
  const n = Math.min(6, beads);
  for (let i = 0; i < n; i++) {
    ball(ctx, x + 52 + (i % 3) * 19, y + 4 + Math.floor(i / 3) * 15, 7, c.s4);
  }
  void t;
}

/** A tick or a cross in a filled disc, for the run log. */
export function drawMark(ctx, c, x, y, r, ok) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(ok ? c.good : c.bad, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y + r * 0.05);
    ctx.lineTo(x - r * 0.1, y + r * 0.42);
    ctx.lineTo(x + r * 0.5, y - r * 0.42);
  } else {
    ctx.moveTo(x - r * 0.4, y - r * 0.4);
    ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4);
    ctx.lineTo(x - r * 0.4, y + r * 0.4);
  }
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** A panel with a heading, for the coins card and the run log. */
export function drawPanel(ctx, c, x, y, w, h, title) {
  drawCard(ctx, c, x, y, w, h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 14, y + 18);
}

// -- the model --------------------------------------------------------------------

/**
 * The factory. o: { feedback, strength, need }.
 *   run()      start a fresh run of RUN_S seconds
 *   step(d)    advance; returns 'end' on the frame a run finishes
 *   verdict()  'waste' | 'short' | 'held' for the run that just finished
 *   moving()   true while anything that matters is still moving
 */
export class Factory {
  constructor(o = {}) {
    this.rnd = mulberry32(4105);
    this.feedback = false;
    this.strength = 0.3;
    this.need = 'low';
    this.hist = [];
    this.cargo = [];
    this.out = [];
    this.fresh();
    if (o.feedback != null) this.feedback = o.feedback;
    if (o.strength != null) this.strength = o.strength;
    if (o.need != null) this.need = o.need;
  }

  /** A fresh store, fresh counters, no balls in flight. Keeps the settings. */
  fresh(start) {
    const from = start == null ? CELL.START : Math.max(0, start);
    this.running = false;
    this.t = 0;
    this.chompT = 0;
    this.startStore = from;
    this.pools = [1e4, 0, 0, 0, 0, from];
    this.store = from;
    this.made = 0;
    this.used = 0;
    this.starvedT = 0;
    this.lo = from;
    this.hi = from;
    this.coins = 0;
    this.bend = 0;
    this.n = 0;
    this.rate = 0;
    this.demand = needAt(this.need, 0);
    this.hist = [[0, from]];
    this.cargo = [];
    this.out = [];
    this.spawn = 0;
    this.spawnOut = 0;
    this._lastMade = 0;
  }

  run() {
    this.fresh();
    this.running = true;
  }

  /** How full the notch is right now: what the store looked like DELAY ago. */
  _seen() {
    const back = this.t - CELL.DELAY;
    for (let i = this.hist.length - 1; i >= 0; i--) if (this.hist[i][0] <= back) return this.hist[i][1];
    return this.hist[0][1];
  }

  step(d) {
    this.t += d;
    if (this.chompT > 0) this.chompT = Math.max(0, this.chompT - d);
    if (this.running) {
      this.hist.push([this.t, this.store]);
      while (this.hist.length > 2 && this.hist[1][0] < this.t - CELL.DELAY - 0.5) this.hist.shift();
      this._advance(d);
    }
    // the notch fills and empties at a finite rate; when nothing is running it
    // is simply wherever the store says it is, so the scene can come to rest
    const target = Math.min(1, this._seen() / CELL.K);
    if (this.running) this.n += (target - this.n) * Math.min(1, d / CELL.TAU);
    else this.n = target;
    this.bend = this.feedback ? this.n * this.strength : 0;
    this._ship(d);
    if (this.running && this.t >= CELL.RUN_S) {
      this.running = false;
      return 'end';
    }
    return null;
  }

  _advance(d) {
    const thr = this.feedback ? Math.min(1, this.n * this.strength) : 0;
    for (let i = 0; i < LINE.n; i++) {
      const v = (i === 0 ? CELL.V1 * (1 - thr) : CELL.VR);
      const m = Math.min(this.pools[i], v * d);
      this.pools[i] -= m;
      this.pools[i + 1] += m;
      if (i === LINE.n - 1) this.made += m;
    }
    this.rate = (this.made - this._lastMade) / Math.max(d, 1e-6);
    this._lastMade = this.made;
    this.store = this.pools[LINE.n];
    this.coins = Math.round(this.made / CELL.BALL);
    if (this.t > 0.6) {
      this.lo = Math.min(this.lo, this.store);
      this.hi = Math.max(this.hi, this.store);
    }
    this.demand = needAt(this.need, this.t);
    const ask = this.demand * d;
    const u = Math.min(this.store, ask);
    this.store -= u;
    this.pools[LINE.n] = this.store;
    this.used += u;
    if (ask - u > 1e-6) this.starvedT += d;
  }

  /** Balls crossing the bench, and balls leaving the crate for the builder. */
  _ship(d) {
    for (const p of this.cargo) {
      p.x += CELL.CARGO_V * d;
      if (p.x >= ex(p.stage)) { p.stage = Math.min(LINE.n, p.stage + 1); this.chompT = 0.22; }
    }
    this.cargo = this.cargo.filter((p) => p.x < LINE.crate.x - 4);
    for (const p of this.out) {
      p.u += d / 0.9;
      p.x = LINE.crate.x + 88 - p.u * 22;
      p.y = LINE.crate.y + LINE.crate.h + 14 + p.u * 46;
    }
    this.out = this.out.filter((p) => p.u < 1);
    if (!this.running) return;
    this.spawn += Math.min(8, this.rate * 0.55) * d;
    while (this.spawn >= 1 && this.cargo.length < 20) {
      this.spawn -= 1;
      this.cargo.push({ x: LINE.hopper.x + LINE.hopper.w + 26, y: LINE.y - 12, stage: 0 });
    }
    this.spawnOut += Math.min(7, this.demand * 0.7) * d;
    while (this.spawnOut >= 1 && this.out.length < 14) {
      this.spawnOut -= 1;
      if (this.store > 0.5) this.out.push({ u: 0, x: LINE.crate.x + 88, y: LINE.crate.y + LINE.crate.h + 14 });
      else this.spawnOut = 0;
    }
  }

  /** The balls the crate should show, and the stack the builder should hold. */
  balls() { return Math.floor(this.store / CELL.BALL); }
  /** Balls the crate cannot take: they are made, paid for, and wasted. */
  spill() { return Math.max(0, this.balls() - CELL.CAP); }
  beads() { return Math.min(9, Math.floor(this.used / CELL.BALL)); }
  /** Product made and never used, in balls. */
  get waste() { return Math.max(0, Math.floor((this.made - this.used - this.startStore) / CELL.BALL)); }

  verdict() {
    if (this.starvedT > 0.25) return { kind: 'short', starved: this.starvedT };
    if (this.lo < CELL.LO_MIN) return { kind: 'low', lo: this.lo };
    if (this.waste > CELL.WASTE_MAX) return { kind: 'waste', waste: this.waste };
    return { kind: 'held', lo: this.lo, hi: this.hi };
  }

  moving() { return this.running || this.chompT > 0 || this.cargo.length > 0 || this.out.length > 0; }

  draw(ctx, c, t) {
    drawBench(ctx, c);
    drawHopper(ctx, c, LINE.hopper);
    for (let i = 0; i < LINE.n; i++) {
      const chew = this.chompT > 0 ? 1 - this.chompT / 0.22 : 0;
      drawEnzyme(ctx, c, ex(i), LINE.y, LINE.r, {
        col: c.s5,
        ph: i * 1.3,
        bend: i === 0 ? this.bend : 0,
        fill: i === 0 ? this.bend : 0,
        open: 1 - chew * 0.5,
        sub: chew > 0.05 ? (i === LINE.n - 1 ? c.warning : c.s1) : null,
        face: i === 0 ? (this.bend > 0.5 ? 'strain' : 'idle') : 'idle',
        label: i === 0 ? 'enzyme 1' : String(i + 1),
        labelY: LINE.bench + 36,
        labelBg: i === 0 ? c.warning : darken(c.s5, 0.15),
      });
    }
    drawCrate(ctx, c, LINE.crate, this.balls());
    drawBuilder(ctx, c, LINE.builder.x, LINE.builder.y, this.beads(), t);
    // balls crossing the bench
    for (const p of this.cargo) {
      const col = p.stage >= LINE.n ? c.warning : c.s1;
      ball(ctx, p.x, p.y + Math.sin(t * 6 + p.x * 0.05) * 2, 7, col);
    }
    for (const p of this.out) {
      ctx.save();
      ctx.globalAlpha = 1 - p.u * p.u;
      ball(ctx, p.x, p.y, 7, c.warning);
      ctx.restore();
    }
  }
}

export { mix, alpha, darken, lighten, font, mulberry32, pill, rr, ellipse, blob, W, H, drawCoin };

// -- the two-pocket enzyme, big (the explain scene) -----------------------------

/** Where the explain scene's parts sit. */
export const STAGE = {
  enzyme: { x: 200, y: 250, r: 82 },
  small: { x: 176, y: 232, r: 54 },
  hopper: { x: 20, y: 214, w: 54, h: 86 },
  line: { y: 250, x0: 356, dx: 92, n: 3, r: 28 },
  crate: { x: 596, y: 186, w: 66, h: 128 },
  card: { x: 20, y: 396, w: 236, h: 100 },
  // the path the product takes back from the crate to the notch
  back: { x0: 630, y0: 194, cx: 452, cy: 96, x1: 292, y1: 232 },
};

/** A point on the product's way back from the crate to the notch. */
export function backAt(u) {
  const b = STAGE.back;
  const v = 1 - u;
  return {
    x: v * v * b.x0 + 2 * v * u * b.cx + u * u * b.x1,
    y: v * v * b.y0 + 2 * v * u * b.cy + u * u * b.y1,
  };
}

/**
 * The one-pocket story, blown up: how full the notch is, how hard the fold is
 * bent, how fast the line still runs, and the balls in flight. The level is set
 * by the learner (slider) or by a scripted cycle (the summary beat).
 */
export class Notch {
  constructor() {
    this.rnd = mulberry32(7311);
    this.fresh();
  }

  fresh() {
    this.t = 0;
    this.level = 0;      // 0..1, how full the notch is
    this.want = 0;
    this.bend = 0;
    this.rate = 1;
    this.docked = 0;
    this.flow = [];      // balls crossing the bench
    this.back = [];      // gold balls on their way back to the notch
    this.spawn = 0;
    this.spawnBack = 0;
    this.pulse = 0;      // seconds of ball flow still to come
    this.made = 0;       // balls the line has made while it runs
  }

  /** The learner (or the script) sets the level; balls keep coming for `forS`. */
  set(want, forS = 3.2) {
    this.want = Math.max(0, Math.min(1, want));
    this.pulse = Math.max(this.pulse, forS);
  }

  step(d, dt) {
    this.t += d;
    if (this.pulse > 0) this.pulse = Math.max(0, this.pulse - d);
    if (this.pulse > 0) this.level += (this.want - this.level) * Math.min(1, d * 1.4);
    else this.level = this.want;
    this.bend = this.level;
    this.rate = 1 - 0.82 * this.bend;
    this.docked = Math.min(2, Math.round(this.level * 2.4));
    for (const b of this.flow) {
      b.u += d / 1.5;
      b.x = 70 + b.u * (STAGE.crate.x - 76);
      b.y = STAGE.line.y + Math.sin(b.u * 7 + b.ph) * 4;
    }
    this.flow = this.flow.filter((b) => b.u < 1);
    for (const b of this.back) {
      b.u += d / 1.35;
      Object.assign(b, backAt(Math.min(1, b.u)));
    }
    this.back = this.back.filter((b) => b.u < 1);
    if (this.pulse <= 0) return;
    this.made += this.rate * 4 * d;
    this.spawn += 3.4 * this.rate * d;
    while (this.spawn >= 1 && this.flow.length < 12) {
      this.spawn -= 1;
      this.flow.push({ u: 0, x: 70, y: STAGE.line.y, ph: this.rnd() * 6 });
    }
    this.spawnBack += 2.2 * d;
    while (this.spawnBack >= 1 && this.back.length < 6) {
      this.spawnBack -= 1;
      this.back.push({ u: 0, ...backAt(0) });
    }
    void dt;
  }

  moving() { return this.pulse > 0 || this.flow.length > 0 || this.back.length > 0; }
}

/** A small line of enzymes for the explain scene, drawn at (x0, y). */
export function drawLine(ctx, c, t, o = {}) {
  const n = o.n ?? STAGE.line.n;
  const r = o.r ?? STAGE.line.r;
  const x0 = o.x0 ?? STAGE.line.x0;
  const dx = o.dx ?? STAGE.line.dx;
  for (let i = 0; i < n; i++) {
    const chew = o.chew > 0 ? (Math.sin(t * 6 + i * 2) > 0 ? 1 : 0.4) : 0;
    drawEnzyme(ctx, c, x0 + dx * i, o.y ?? STAGE.line.y, r, {
      col: c.s5, ph: 2 + i, open: 1 - chew * 0.4,
      sub: chew > 0.05 ? c.s1 : null, label: null,
    });
  }
}

/** A small crate of product for the explain scene. */
export function drawMiniCrate(ctx, c, box, n) {
  rr(ctx, box.x, box.y + 5, box.w, box.h, 9);
  ctx.fillStyle = darken(c.wood, 0.5);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 9);
  ctx.fillStyle = darken(c.wood, 0.2);
  ctx.fill();
  ctx.fillStyle = mix(c.bgSurface, darken(c.wood, 0.25), 0.45);
  rr(ctx, box.x + 9, box.y + 9, box.w - 18, box.h - 18, 6);
  ctx.fill();
  const cols = 2, dx = 24, dy = 24;
  for (let i = 0; i < Math.min(8, n); i++) {
    ball(ctx, box.x + 18 + (i % cols) * dx, box.y + box.h - 18 - Math.floor(i / cols) * dy, 9, c.warning);
  }
}

/** A thermometer with a green band across it, for the thermostat beat. */
export function drawThermoTube(ctx, c, x, y, w, h, u, band) {
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.2);
  ctx.fill();
  ctx.fillStyle = mix(c.bgSurface, c.good, 0.28);
  rr(ctx, x, y + h * (1 - band[1]), w, h * (band[1] - band[0]), 4);
  ctx.fill();
  ctx.fillStyle = c.s6;
  rr(ctx, x + w * 0.22, y + h * (1 - u), w * 0.56, h * u, w * 0.28);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + h, w * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + h, w * 0.42, 0, Math.PI * 2);
  ctx.strokeStyle = darken(c.s6, 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 10);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A dial with a needle, for the thermostat beat. */
export function drawDial(ctx, c, x, y, r, a, col) {
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i <= 6; i++) {
    const t = -2.3 + (i / 6) * 4.6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(t) * r * 0.82, y + Math.sin(t) * r * 0.82);
    ctx.lineTo(x + Math.cos(t) * r * 0.62, y + Math.sin(t) * r * 0.62);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7);
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.13, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
}

// -- the stomach-lining cell (the pepsin what-if) ---------------------------------

export const CELLBOX = { x: 210, y: 150, w: 260, h: 250 };

/** The wobbly outline of a cell, as a closed path on the context. */
function cellPath(ctx, box) {
  const { x, y, w, h } = box;
  const cx = x + w / 2, cy = y + h / 2;
  ctx.beginPath();
  for (let i = 0; i <= 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const k = 1 + 0.03 * Math.sin(a * 3 + 1) + 0.018 * Math.sin(a * 5);
    const px = cx + Math.cos(a) * (w / 2) * k;
    const py = cy + Math.sin(a) * (h / 2) * k;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

/** A part inside the cell: a labelled machine the pepsin can cut. */
export function drawPart(ctx, c, x, y, kind, o = {}) {
  const dead = o.dead ?? 0;
  const col = dead > 0.5 ? c.waste : (o.col ?? c.s3);
  rr(ctx, x - 22, y - 15, 44, 30, 8);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x - 22, y - 18, 44, 30, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 9, y - 13, 8, 3.4, -0.2);
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.75);
  ctx.fill();
  ctx.fillStyle = mix(col, c.bgDeep, 0.35);
  if (kind === 'pump') {
    for (let i = 0; i < 2; i++) {
      rr(ctx, x - 15 + i * 14, y - 12, 8, 18, 3);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 3);
    ctx.lineTo(x + 15, y - 3);
    ctx.moveTo(x + 10, y - 8);
    ctx.lineTo(x + 15, y - 3);
    ctx.lineTo(x + 10, y + 2);
    ctx.strokeStyle = mix(col, c.bgDeep, 0.35);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  } else if (kind === 'floor') {
    for (let i = 0; i < 3; i++) {
      rr(ctx, x - 18, y - 12 + i * 9, 36, 6, 3);
      ctx.fill();
    }
  } else {
    ellipse(ctx, x - 3, y - 4, 12, 7, -0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 9, y - 4, 5, -1.1, 1.1);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.16);
    ctx.fill();
  }
  if (dead > 0.15 && dead < 0.9) {
    ctx.save();
    ctx.globalAlpha = dead;
    ctx.beginPath();
    ctx.moveTo(x - 24, y - 20); ctx.lineTo(x + 24, y + 14);
    ctx.moveTo(x + 24, y - 20); ctx.lineTo(x - 24, y + 14);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }
}

/** A cut flying off a part the pepsin is eating. */
export function drawBit(ctx, c, x, y, r, col, t, seed) {
  const a = t * 5 + seed;
  ctx.save();
  ctx.translate(x + Math.cos(a) * 14, y + Math.sin(a * 1.3) * 12);
  ctx.rotate(a * 2);
  ctx.fillStyle = col;
  ctx.fillRect(-r, -r * 0.6, r * 2, r * 1.2);
  ctx.restore();
}

/** The stomach lining: a row of these cells, the live one first. */
export function drawStomach(ctx, c, o = {}) {
  const { x, y, w, h } = CELLBOX;
  const eaten = o.eaten ?? 0;
  // the wall of the cell, as a thick two-tone ring
  cellPath(ctx, { x, y, w, h });
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.16);
  ctx.fill();
  ctx.lineWidth = 11;
  ctx.strokeStyle = mix(darken(c.glass, 0.15), c.s6, eaten);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = mix(lighten(c.glass, 0.25), c.s6, eaten * 0.8);
  ctx.stroke();
}

/**
 * One of the cells beside it: the same wobbly outline as the big cell, at a
 * third of the size, so "the ones beside it after" is visibly more cells and not
 * three more of the machines inside one. `dead` 0..1 turns its wall to the
 * digested colour and opens a gap in it.
 */
export function drawNeighbour(ctx, c, cx, cy, r, dead = 0) {
  const w = r * 2, h = r * 1.7;
  cellPath(ctx, { x: cx - w / 2, y: cy - h / 2, w, h });
  ctx.fillStyle = mix(mix(c.bgSurface, c.glass, 0.16), c.s6, dead * 0.5);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = mix(darken(c.glass, 0.15), c.s6, dead);
  ctx.stroke();
  if (dead > 0.02) {
    // the gap it leaves, in the wall's own colour
    ctx.save();
    ctx.globalAlpha = Math.min(1, dead * 1.2);
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.35 * dead, cy, r * (0.2 + 0.4 * dead), h * 0.22 * dead, 0, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.s6, 0.3);
    ctx.fill();
    ctx.restore();
  }
}
