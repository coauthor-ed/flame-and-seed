/**
 * GlycolysisKit - the ten-step pipeline of L05-06-03: ten enzyme wheels in a
 * row, the sugars and their tags, the cell's till of ATP coins, the rack of
 * NAD+ buckets and the pyruvate that walks out. Shared by
 * GlycolysisPipelineScene, -labelled and -preview-no-nad. Not a scene: no class
 * here has a setup().
 *
 * The model, in one line: a glucose walks the ten wheels, spends a coin at
 * step one and a coin at step three, splits in two at step four, and each
 * three-carbon piece fills a bucket at step six and hands a tag to ADP at steps
 * seven and ten.
 *
 *   per glucose   2 ATP spent, 4 ATP earned, 2 NADH, 2 pyruvate, net +2 ATP
 *   per hundred   200 spent, 400 earned, 200 NADH, 200 pyruvate, net +200
 *
 * Colours come from theme tokens only (the closed set StoryKit.loadColors
 * reads). Flat fill, one darken() cushion 3-5 px under, one lighten() highlight.
 */
import {
  pill, mix, alpha, lighten, darken, font, rr, ellipse, blob, drawCard, leader,
  mulberry32, outBack,
} from '../shared/StoryKit.js';
import { drawCoin } from '../shared/HillKit.js';          // the course's ATP coin

// -- The numbers (S11.4) --------------------------------------------------------

export const SPEND = 2;            // ATP spent per glucose: one at step 1, one at step 3
export const EARN = 4;             // ATP earned per glucose: one per piece at 7 and at 10
export const NADH_MADE = 2;        // buckets filled per glucose: one per piece at step 6
export const PYRUVATE = 2;         // three-carbon pieces out per glucose
export const TILL_REST = 20;       // coins in the till at rest (the waterwheel scene's till)
export const TILL_HUNDRED = 260;   // a hundred glucoses spend 200
export const BUCKETS_ONE = 4;      // empty NAD+ at rest for one glucose
export const BUCKETS_HUNDRED = 220;
export const STEP_S = 0.55;        // seconds one watched step takes
export const PASS_S = 0.05;        // seconds per glucose in the hundred run (5.0 s)
export const HOLD_AT = [1, 3, 4];  // the steps the observe run waits at, for the learner

/** What each of the ten wheels does. Names the lesson has introduced, no more. */
export const STEPS = [
  'hexokinase', 'shift', 'tag it', 'split in two', 'both ready',
  'fill a bucket', 'earn a coin', 'shift', 'shift', 'earn a coin',
];

// -- The layout (design space 680 x 520) ----------------------------------------

export const ROOM = { x: 16, y: 52, w: 648, h: 252 };   // the open water
export const RAIL_Y = 170;                               // the wheels sit on this line
export const WHEEL_R = 24;
export const WHEEL_DX = 63.5;
export const POCKET_D = 25;                              // pocket mouth, out from the hub
export const LANE_Y = 238;                               // where a waiting piece stands
export const TILL = { x: 16, y: 316, w: 180, h: 84 };
export const RACK = { x: 208, y: 316, w: 196, h: 84 };
export const RECORD = { x: 416, y: 316, w: 248, h: 196 };
export const LOG_Y = 436;                                 // the running record's chips
export const STATE_Y = 478;                               // the state / verdict chip
export const LOG_X = 250;                                 // where that chip is centred

/** Centre of wheel i (0..9), left to right. */
export const wheelX = (i) => 46 + i * WHEEL_DX;

// -- Small layout helpers --------------------------------------------------------

/** Pop-in for a chip that appeared `since` seconds ago. */
export function popScale(since, delay = 0) {
  const u = (since - delay) / 0.35;
  if (u <= 0) return null;
  return { scale: outBack(u), alpha: Math.min(1, u * 2) };
}

/** A card with a title chip. */
export function drawPanel(ctx, c, box, title, bg) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  if (title) pill(ctx, c, title, box.x + 10, box.y + 20, { bg: bg ?? c.labelMuted, size: 14, align: 'left' });
}

/** A record row: a label chip on the left, a value chip on the right. */
export function drawRow(ctx, c, box, y, label, value, valueBg) {
  pill(ctx, c, label, box.x + 14, y, { bg: c.s5, size: 14, align: 'left' });
  pill(ctx, c, value, box.x + box.w - 14, y, { bg: valueBg ?? c.accent, size: 15, align: 'right' });
}

/** A big number on its own opaque plate. */
export function drawReading(ctx, c, x, y, w, h, text, col, o = {}) {
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(mix(c.bgSurface, col, 0.25), 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(c.bgSurface, col, 0.25);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col;
  ctx.font = font(c, 800, o.size ?? 22, true);
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
}

/** Progress of a token flight started at `at`: -1 before, 0..1 while, then over 1. */
export function flightU(t, at, dur = 0.55) {
  return at == null ? -1 : (t - at) / dur;
}

/** A token arcing from a to b while u runs 0..1. */
export function drawFlight(ctx, draw, ax, ay, bx, by, u) {
  if (!(u >= 0) || u > 1) return;
  const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  draw(ax + (bx - ax) * e, ay + (by - ay) * e - Math.sin(u * Math.PI) * 24);
}

/**
 * Scale of a tag that appeared at `at`, for a bead that pops into place. No
 * clock means no arrival to wait for: a tag already on the molecule when the
 * beat opened - an entry state - is drawn at full size.
 */
export function tagK(t, at, dur = 0.4) {
  if (at == null) return 1;
  const u = (t - at) / dur;
  return u <= 0 ? 0 : u >= 1 ? 1 : outBack(u);
}

// -- The model -------------------------------------------------------------------

/**
 * The pipeline. Two run kinds share one set of numbers:
 *   supply 1    one glucose, watched step by step, with holds at HOLD_AT
 *   supply > 1  the hundred run: one pass every PASS_S, counters only
 * options:
 *   till, buckets   what the cell starts with (0 till stalls at step one, 0 buckets
 *                   jams at step six)
 *   from, stopAt    the window a replay shows
 *   state           what the pocket holds on entry (a split piece by default at step 5)
 *   spent           coins the window starts already having spent, for a replay
 *                   whose card still speaks for a whole glucose
 *   holdAt          the step numbers the run waits at until the learner says go
 *   after          extra glucoses that queue up behind a jam
 * The scene reads: phase, stepN, mol, the counters, waiting, at (event clocks for
 * the flights) and shown (the readouts, refreshed about once a second).
 */
export class Pipeline {
  constructor(o = {}) { this.reset(o); }

  reset(o = {}) {
    this.supply = o.supply ?? 1;
    this.startTill = o.till ?? (this.supply > 1 ? TILL_HUNDRED : TILL_REST);
    this.startSpent = o.spent ?? 0;
    this.startBuckets = o.buckets ?? (this.supply > 1 ? BUCKETS_HUNDRED : BUCKETS_ONE);
    this.holdAt = o.holdAt ?? [];
    this.from = o.from ?? 1;
    this.stopAt = o.stopAt ?? 10;
    this.after = o.after ?? 0;
    this.rackGone = o.rackGone ?? false;
    this.stepS = o.stepS ?? STEP_S;      // seconds a watched step takes in this run
    this.entry = o.state ?? (this.from >= 5 ? { split: true, tags: 1 } : { carb: 6, tags: 0 });
    this._restock();
    return this;
  }

  _restock() {
    this.t = 0;                 // the run clock; the model only moves while it runs,
                               // but the clock itself never stops (see step())
    this.acc = 0;               // hundred-run accumulator
    this.stepN = this.from - 1; // the step in progress
    this.stepT = 0;
    this.phase = 'idle';        // idle | run | held | done | stall | jam
    this.why = '';
    this.till = this.startTill;
    this.empty = this.rackGone ? 0 : this.startBuckets;
    this.full = 0;
    this.pyr = 0;
    this.spent = this.startSpent;
    this.earned = 0;
    this.fed = 0;
    this.finished = 0;
    this.waiting = [];
    this.mol = { ...this.entry };
    this.at = {};               // event clocks, for the flights and the tag pops
    this._shownAt = -9;
    this.shown = this._read();
  }

  _read() {
    return {
      till: this.till, empty: this.empty, full: this.full, pyr: this.pyr,
      spent: this.spent, earned: this.earned, fed: this.fed,
    };
  }

  get busy() { return this.phase === 'run'; }
  get done() { return this.phase === 'done'; }
  get net() { return this.earned - this.spent; }
  /** The wheel the watch is on right now, 1..10. */
  get live() { return Math.max(1, Math.min(10, this.stepN || this.from)); }
  /** How far the current step has run, 0..1. */
  get u() { return this.stepN >= this.from ? Math.min(1, this.stepT / this.stepS) : 0; }
  /** True when the run has stopped short: no coin, or no empty bucket. */
  get stuck() { return this.phase === 'stall' || this.phase === 'jam'; }

  /** Put a glucose in. False when one is already on the track. */
  go() {
    if (this.phase === 'run' || this.phase === 'held') return false;
    this.phase = 'run';
    this.acc = 0;
    this.stepN = this.from;
    this.stepT = 0;
    this.at.enter = this.t;
    return true;
  }

  /** Release a held step. */
  resume() {
    if (this.phase !== 'held') return false;
    this.phase = 'run';
    this.stepT = 0;
    return true;
  }

  step(d) {
    // The clock runs whatever the phase. A step that ends also holds or stops
    // the run, and a tag or a coin that has just left must still finish
    // arriving - otherwise it freezes at its first frame for as long as the
    // learner is left looking at the hold.
    this.t += d;
    if (this.phase !== 'run') return;
    if (this.supply > 1) this._batch(d);
    else this._single(d);
    if (this.t - this._shownAt >= 1) { this._shownAt = this.t; this.shown = this._read(); }
  }

  _single(d) {
    this.stepT += d;
    if (this.stepT < this.stepS) return;
    this.stepT = this.stepS;
    this._endStep();
  }

  _endStep() {
    const n = this.stepN;
    if (n === 1 || n === 3) {
      if (this.till < 1) { this._stuck('stall', n === 1 ? 'no coin to spend' : 'no second coin'); return; }
      this.till -= 1;
      this.spent += 1;
      this.mol.tags = (this.mol.tags ?? 0) + 1;
      // The clock for this coin's flight out of the till and this tag's pop-in.
      this.at[n === 1 ? 'spend0' : 'spend1'] = this.t;
    } else if (n === 4) {
      this.mol = { split: true, tags: 1 };
      this.at.split = this.t;
    } else if (n === 6) {
      if (this.empty < NADH_MADE) { this._stuck('jam', 'no empty bucket'); return; }
      this.empty -= NADH_MADE;
      this.full += NADH_MADE;
      this.mol.tags = 2;                 // each piece takes a phosphate from the water
      this.at.fill = this.t;
    } else if (n === 7) {
      this.till += 2; this.earned += 2; this.mol.tags = 1;
      this.at.earn1 = this.t;
    } else if (n === 10) {
      this.till += 2; this.earned += 2; this.pyr += PYRUVATE;
      this.mol = { split: true, tags: 0, done: true };
      this.at.earn2 = this.t;
      this.at.out = this.t;
    }
    if (n >= this.stopAt) { this.phase = 'done'; this.at.done = this.t; this._snap(); return; }
    this.stepN = n + 1;
    this.stepT = 0;
    if (this.holdAt.includes(n) && n < this.stopAt) { this.phase = 'held'; this._snap(); }
  }

  _stuck(phase, why) {
    this.phase = phase;
    this.why = why;
    this.at[phase] = this.t;
    for (let i = 0; i < this.after; i++) this.waiting.push({ at: this.t + i * 0.18, k: i });
    this._snap();
  }

  /**
   * The readouts the record shows. A watched run refreshes them at every event,
   * so the numbers are never behind what the till is doing; the hundred run
   * refreshes once a second, so its numbers do not change every frame.
   */
  _snap() {
    if (this.supply > 1 && this.phase === 'run') return;
    this._shownAt = this.t;
    this.shown = this._read();
  }

  _batch(d) {
    this.acc += d;
    while (this.acc >= PASS_S) {
      this.acc -= PASS_S;
      this._one();
      if (this.phase !== 'run') return;
    }
  }

  _one() {
    if (this.fed >= this.supply) { this.phase = 'done'; this.at.done = this.t; this._snap(); return; }
    if (this.till < SPEND) { this._stuck('stall', 'the till ran out'); return; }
    if (this.empty < NADH_MADE) { this._stuck('jam', 'no empty bucket'); return; }
    this.fed += 1;
    this.spent += SPEND;
    this.till -= SPEND;
    this.empty -= NADH_MADE;
    this.full += NADH_MADE;
    this.earned += EARN;
    this.till += EARN;
    this.pyr += PYRUVATE;
    this.finished += 1;
    this.at.gain = this.t;
    if (this.fed >= this.supply) { this.phase = 'done'; this.at.done = this.t; this._snap(); }
  }

  /**
   * Put the pipeline in its finished state without running it, for the beat that
   * summarises a whole glucose: two spent, four earned, two buckets, two out.
   */
  finish() {
    this.fed = this.supply;
    this.finished = this.supply;
    this.spent = SPEND;
    this.earned = EARN;
    this.full = NADH_MADE;
    this.pyr = PYRUVATE;
    this.till = this.startTill + (EARN - SPEND);
    this.stepN = this.stopAt;
    this.phase = 'done';
    this.mol = { split: true, tags: 0, done: true };
    this.at = {};
    this._snap();
    return this;
  }

  /** Feed the next glucose once the last one is out, for the run that keeps going. */
  more() {
    if (this.fed < this.supply) return false;
    if (this.phase !== 'done' && this.phase !== 'run') return false;
    this.fed -= 1;
    this.finished -= 1;
    this.phase = 'run';
    return true;
  }
}

// -- The open room (the cytosol) -------------------------------------------------

const rnd = mulberry32(23);
const SPECKS = Array.from({ length: 18 }, () => ({
  x: rnd(), y: rnd(), r: 1.5 + rnd() * 2.2, s: 0.35 + rnd() * 0.5, ph: rnd() * 6.28,
}));
const MOLECULES = Array.from({ length: 7 }, () => ({
  x: rnd(), y: rnd(), s: 0.2 + rnd() * 0.3, ph: rnd() * 6.28, k: Math.floor(rnd() * 3),
}));

/** The open water the pipeline floats in, with the cell's floor drawn edge on. */
export function drawRoom(ctx, c, box, o = {}) {
  const t = o.t ?? 0;
  const water = mix(c.water, c.bgSurface, 0.85);
  rr(ctx, box.x, box.y + 5, box.w, box.h, 18);
  ctx.fillStyle = darken(water, 0.45);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 18);
  ctx.fillStyle = water;
  ctx.fill();
  // a lighter shelf of light along the top of the water
  rr(ctx, box.x + 4, box.y + 4, box.w - 8, 26, 12);
  ctx.fillStyle = mix(water, c.glass, 0.28);
  ctx.fill();
  // things drifting in the open room
  for (const s of SPECKS) {
    const x = box.x + 16 + s.x * (box.w - 32) + Math.sin(t * s.s + s.ph) * 7;
    const y = box.y + 20 + s.y * (box.h - 44) + Math.cos(t * s.s * 0.8 + s.ph) * 5;
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.glass, 0.3);
    ctx.fill();
  }
  // a few molecules drifting in the open room
  for (const m of MOLECULES) {
    const x = box.x + 40 + m.x * (box.w - 80) + Math.sin(t * m.s + m.ph) * 9;
    const y = box.y + 26 + m.y * (box.h - 60) + Math.cos(t * m.s * 0.7 + m.ph) * 6;
    const col = m.k === 0 ? c.glass : m.k === 1 ? c.mold : c.meat;
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 11, y - 4, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.38);
    ctx.fill();
  }
  // the floor: the cell's own membrane, seen edge on
  const fh = o.floor ?? 20;
  const fy = box.y + box.h - fh;
  rr(ctx, box.x + 8, fy, box.w - 16, fh, 9);
  ctx.fillStyle = mix(c.mold, c.bgSurface, 0.55);
  ctx.fill();
  for (let x = box.x + 22; x < box.x + box.w - 22; x += 22) {
    ctx.beginPath();
    ctx.arc(x, fy + 4, 5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(mix(c.mold, c.bgSurface, 0.55), 0.3);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(box.x + 12, fy);
  ctx.lineTo(box.x + box.w - 12, fy);
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(lighten(c.mold, 0.4), 0.5);
  ctx.stroke();
}

// -- The ten wheels --------------------------------------------------------------

/**
 * One enzyme as a wheel: a C-shaped rim with knobs turning on it, a hub, and a
 * pocket cut into its right. o: { state 'wait'|'done'|'live'|'stop'|'jam', spin, col }
 */
export function drawWheel(ctx, c, x, y, r, o = {}) {
  const state = o.state ?? 'wait';
  const base = o.col ?? c.s5;
  const col = state === 'wait' ? mix(base, c.bgSurface, 0.62)
    : state === 'live' ? c.accent
      : state === 'stop' || state === 'jam' ? c.bad
        : base;
  const spin = o.spin ?? 0;
  ctx.save();
  ctx.lineCap = 'round';
  // cushion
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  // the rim, open on the right so the pocket reads
  ctx.lineWidth = r * 0.34;
  ctx.strokeStyle = col;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.74, 0.5, Math.PI * 2 - 0.5);
  ctx.stroke();
  // the two lips of the pocket, at the open end of the rim
  for (const a of [0.55, -0.55]) {
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.76, y + Math.sin(a) * r * 0.76, r * 0.19, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.22);
    ctx.fill();
  }
  // knobs on the rim, turning
  for (let i = 0; i < 4; i++) {
    const a = 0.95 + i * 1.57 + spin;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.76, y + Math.sin(a) * r * 0.76, r * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.2);
    ctx.fill();
  }
  // hub
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.32);
  ctx.fill();
  // the pocket: a hollow the substrate sits down into
  ctx.beginPath();
  ctx.arc(x + r * 0.62, y, r * 0.46, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, col, 0.24);
  ctx.fill();
  if (state === 'done') {
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 1);
    ctx.lineTo(x - 3, y + 8);
    ctx.lineTo(x + 11, y - 9);
    ctx.lineWidth = 4;
    ctx.strokeStyle = c.bgDeep;
    ctx.stroke();
  } else if (state === 'stop' || state === 'jam') {
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 8);
    ctx.lineTo(x + 8, y + 8);
    ctx.moveTo(x + 8, y - 8);
    ctx.lineTo(x - 8, y + 8);
    ctx.lineWidth = 4;
    ctx.strokeStyle = c.bgDeep;
    ctx.stroke();
  }
  ctx.restore();
}

/** The rail and the ten wheels. o: { x0, y, dx, r, states[10], spin[10] } */
export function drawTrack(ctx, c, o = {}) {
  const x0 = o.x0 ?? 46;
  const y = o.y ?? RAIL_Y;
  const dx = o.dx ?? WHEEL_DX;
  const r = o.r ?? WHEEL_R;
  ctx.save();
  ctx.strokeStyle = mix(c.stroke, c.bgSurface, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0 - 10, y);
  ctx.lineTo(x0 + 9 * dx + 10, y);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 10; i++) {
    drawWheel(ctx, c, x0 + i * dx, y, r, {
      state: o.states?.[i] ?? 'wait',
      spin: (o.spin?.[i] ?? 0),
    });
  }
}

/** The ten wheel states, from where the run has got to. */
export function wheelStates(k) {
  const s = new Array(10).fill('wait');
  if (k.supply > 1) {
    const lit = Math.min(10, Math.round(((k.fed + (k.phase === 'run' ? 1 : 0)) / Math.max(1, k.supply)) * 10) + 1);
    for (let i = 0; i < 10; i++) s[i] = i < lit - 1 ? 'done' : i === lit - 1 ? 'live' : 'wait';
    if (k.phase === 'done') for (let i = 0; i < k.stopAt; i++) s[i] = 'done';
    if (k.phase === 'stall' || k.phase === 'jam') s[k.live - 1] = 'jam';
    return s;
  }
  if (k.phase === 'idle') { s[0] = 'live'; return s; }
  if (k.phase === 'done') { for (let i = 0; i < 10; i++) s[i] = i < k.stopAt ? 'done' : 'wait'; return s; }
  const here = Math.max(1, Math.min(10, k.stepN));
  for (let i = 0; i < here - 1; i++) s[i] = 'done';
  if (k.phase === 'stall' || k.phase === 'jam') {
    s[here - 1] = 'jam';
  } else if (k.phase === 'run') {
    s[here - 1] = 'live';                       // the wheel the sugar is on now
  } else {
    s[here - 1] = 'done';                       // held: it is done, and the next one waits
    s[Math.min(9, here)] = 'live';
  }
  return s;
}

/** The wheel that is turning, so its knobs spin. */
export function wheelSpin(k, t) {
  const sp = new Array(10).fill(0);
  if (k.phase !== 'run') return sp;
  const here = k.supply > 1
    ? Math.max(0, Math.round((k.fed / Math.max(1, k.supply)) * 10))
    : Math.max(0, k.stepN - 1);
  sp[Math.min(9, here)] = t * 2.4;
  return sp;
}

/** Chips laid out in rows inside a box, chained by measured width. */
export function chipRows(ctx, c, box, items, o = {}) {
  const size = o.size ?? 15;
  const gap = o.gap ?? 10;
  const rowH = size + 24;
  const inner = box.w - 24;
  let x = box.x + 12;
  let y = box.y + (o.top ?? 50);
  let last = y;
  for (const it of items) {
    const text = typeof it === 'string' ? it : it.text;
    const bg = typeof it === 'string' ? (o.bg ?? c.accent) : (it.bg ?? o.bg ?? c.accent);
    const w = text.length * size * 0.55 + 24;
    if (x + w > box.x + inner && x > box.x + 12) { x = box.x + 12; y += rowH; }
    pill(ctx, c, text, x, y, { bg, size, align: 'left' });
    x += w + gap;
    last = y;
  }
  return last;
}

// -- Sugars, tags and pieces -----------------------------------------------------

function ring6(ctx, x, y, r) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

function ring3(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.92, y + r * 0.72);
  ctx.lineTo(x - r * 0.92, y + r * 0.72);
  ctx.closePath();
}

/**
 * A phosphate tag: a little gold square with a dark rim, so it never merges with
 * the gold sugar it sits on.
 */
function drawTag(ctx, c, x, y, r) {
  const w = r * 1.9;
  rr(ctx, x - w / 2, y - w / 2 + 2, w, w, r * 0.7);
  ctx.fillStyle = darken(c.warning, 0.45);
  ctx.fill();
  rr(ctx, x - w / 2, y - w / 2, w, w, r * 0.7);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(c.bgDeep, 0.15);
  ctx.stroke();
  rr(ctx, x - w * 0.32, y - w * 0.34, w * 0.34, w * 0.3, r * 0.2);
  ctx.fillStyle = lighten(c.warning, 0.65);
  ctx.fill();
}

const TAG_A = -0.75, TAG_B = Math.PI - 0.75;

/**
 * A six-carbon sugar: a hexagon with its phosphate tags on two opposite corners.
 * o: { col, tags, pop: [k, k] } - pop scales each tag in as it arrives.
 */
export function drawSugar(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? mix(c.broth, c.waste, 0.2);
  const tags = o.tags ?? 0;
  const pop = o.pop ?? [1, 1];
  ring6(ctx, x, y + 3, r);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ring6(ctx, x, y, r);
  ctx.fillStyle = col;
  ctx.fill();
  ring6(ctx, x, y, r);
  ctx.lineWidth = 3;
  ctx.strokeStyle = darken(col, 0.45);
  ctx.stroke();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (let i = 0; i < Math.min(2, tags); i++) {
    const a = i === 0 ? TAG_A : TAG_B;
    const k = Math.max(0.02, pop[i] ?? 1);
    ctx.save();
    ctx.translate(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
    ctx.scale(k, k);
    drawTag(ctx, c, 0, 0, r * 0.46);
    ctx.restore();
  }
}

/**
 * A three-carbon piece: a rounded triangle, one tag, and a small score mark once
 * its carbons have been scored a little higher. o: { col, tags, pop, up }
 */
export function drawPiece(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.s1;
  const tags = o.tags ?? 0;
  const pop = o.pop ?? [1, 1];
  ring3(ctx, x, y + 3, r);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ring3(ctx, x, y, r);
  ctx.fillStyle = col;
  ctx.fill();
  ring3(ctx, x, y, r);
  ctx.lineWidth = 3;
  ctx.strokeStyle = darken(col, 0.45);
  ctx.stroke();
  ellipse(ctx, x - r * 0.24, y - r * 0.2, r * 0.26, r * 0.14, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  for (let i = 0; i < Math.min(2, tags); i++) {
    const a = i === 0 ? -0.4 : Math.PI + 0.3;
    const k = Math.max(0.02, pop[i] ?? 1);
    ctx.save();
    ctx.translate(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82);
    ctx.scale(k, k);
    drawTag(ctx, c, 0, 0, r * 0.42);
    ctx.restore();
  }
  if (o.up) {
    ctx.beginPath();
    ctx.moveTo(x + r * 0.42, y - r * 0.72);
    ctx.lineTo(x + r * 0.72, y - r * 0.42);
    ctx.lineTo(x + r * 0.42, y - r * 0.12);
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.good;
    ctx.stroke();
  }
}

// -- The till, the rack and the outlet -------------------------------------------

/** A wooden tray the furniture sits in. */
export function drawTray(ctx, c, box, o = {}) {
  const wood = darken(c.wood, 0.3);
  rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = wood;
  ctx.fill();
  rr(ctx, box.x + 5, box.y + 5, box.w - 10, box.h - 10, 8);
  ctx.fillStyle = darken(wood, 0.22);
  ctx.fill();
  if (o.title) pill(ctx, c, o.title, box.x + 12, box.y + 20, { bg: o.bg ?? c.labelMuted, size: 14, align: 'left' });
}

/**
 * The cell's till: a tray of ATP coins. o: { count, t, spendAt, earnAt, gone }
 * A coin flies up to the track when one is spent, and two fly back when two are
 * earned; the drawn stack is the count the record shows.
 */
export function drawTill(ctx, c, box, o = {}) {
  const n = o.count ?? 0;
  drawTray(ctx, c, box, { title: o.title ?? 'till', bg: c.s2 });
  pill(ctx, c, String(o.shown ?? n), box.x + box.w - 14, box.y + 20,
    { bg: c.warning, size: 14, align: 'right' });
  const y = box.y + 56;
  const room = Math.floor((box.w - 30) / 23);
  const drawn = Math.min(room, n);
  for (let i = 0; i < drawn; i++) drawCoin(ctx, c, box.x + 20 + i * 23, y, 10, false);
  if (n === 0) pill(ctx, c, 'empty', box.x + box.w / 2, y, { bg: c.bad, size: 15 });
  const since = o.t - (o.spendAt ?? -9);
  if (o.spendAt != null && since < 0.5) {
    const q = popScale(since);
    pill(ctx, c, 'one coin gone', box.x + box.w / 2, box.y + box.h - 16, { bg: c.warning, size: 14, ...(q ?? {}) });
  }
}

/** One NAD+ bucket: empty and waiting, or full with two electrons in it. */
export function drawBucket(ctx, c, x, y, w, full, o = {}) {
  const col = full ? c.s1 : c.glass;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - w * 0.5);
  ctx.lineTo(x + w / 2, y - w * 0.5);
  ctx.lineTo(x + w * 0.34, y + w * 0.55);
  ctx.quadraticCurveTo(x, y + w * 0.72, x - w * 0.34, y + w * 0.55);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.32);
  ctx.save();
  ctx.translate(0, 3);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - w * 0.5 - 3);
  ctx.lineTo(x + w / 2, y - w * 0.5 - 3);
  ctx.lineTo(x + w * 0.34, y + w * 0.55 - 3);
  ctx.quadraticCurveTo(x, y + w * 0.72 - 3, x - w * 0.34, y + w * 0.55 - 3);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  if (full) {
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(x - 5 + i * 10, y + 2, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.water, 0.35);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(x, y - w * 0.18);
    ctx.lineTo(x, y + w * 0.12);
    ctx.moveTo(x - w * 0.14, y - w * 0.03);
    ctx.lineTo(x + w * 0.14, y - w * 0.03);
    ctx.lineWidth = 3;
    ctx.strokeStyle = darken(col, 0.35);
    ctx.stroke();
  }
  // the handle, so it reads as a bucket and not a glass
  ctx.beginPath();
  ctx.arc(x + w * 0.44, y - w * 0.02, w * 0.3, -1.1, 1.1);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = full ? darken(col, 0.2) : darken(col, 0.1);
  ctx.stroke();
}

/**
 * The rack of buckets: how many are empty, how many are full. o: { empty, full, t,
 * fillAt, gone } - a bucket flies to the track at fillAt and the full count ticks
 * when it lands.
 */
export function drawRack(ctx, c, box, o = {}) {
  const empty = o.gone ? 0 : (o.empty ?? 0);
  const full = o.full ?? 0;
  drawTray(ctx, c, box, { title: o.title ?? 'buckets', bg: c.s7 });
  pill(ctx, c, `${o.shown ?? full} full`, box.x + box.w - 14, box.y + 20,
    { bg: c.s1, size: 14, align: 'right' });
  const y = box.y + 56;
  const room = Math.max(1, Math.floor((box.w - 30) / 26));
  let x = box.x + 22;
  let i = 0;
  for (; i < Math.min(room, empty); i++, x += 26) drawBucket(ctx, c, x, y, 18, false);
  for (; i < Math.min(room, empty + full); i++, x += 26) drawBucket(ctx, c, x, y, 18, true);
  if (empty + full === 0) {
    pill(ctx, c, o.gone ? 'taken away' : 'none', box.x + box.w / 2, y, { bg: o.gone ? c.bad : c.warning, size: 14 });
  }
  const since = o.t - (o.fillAt ?? -9);
  if (o.fillAt != null && since < 0.6) {
    const q = popScale(since);
    pill(ctx, c, 'two buckets full', box.x + box.w / 2, box.y + box.h - 16, { bg: c.s1, size: 14, ...(q ?? {}) });
  }
}

/** The outlet tray where the pyruvate lands. o: { count, pile, t } */
export function drawOutlet(ctx, c, box, o = {}) {
  drawTray(ctx, c, box, { title: o.title ?? 'out', bg: c.accent });
  const n = Math.min(o.pile ?? 0, 8);
  for (let i = 0; i < n; i++) {
    const col = i % 2 === 0 ? c.s1 : c.s4;
    drawPiece(ctx, c, box.x + 16 + (i % 4) * 22, box.y + 46 + Math.floor(i / 4) * 20, 9, { col, tags: 0 });
  }

}

/** A bowl of idli batter, for the preview's last beat. */
export function drawBowl(ctx, c, x, y, s, t) {
  const dough = mix(c.s2, c.bgSurface, 0.42);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  blob(ctx, 0, -6, 34, 14, 7, 0.08, t * 0.6);
  ctx.fillStyle = darken(dough, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-38, -6);
  ctx.quadraticCurveTo(0, 24, 38, -6);
  ctx.closePath();
  ctx.fillStyle = darken(c.wood, 0.2);
  ctx.fill();
  blob(ctx, 0, -8, 33, 12, 7, 0.09, t * 0.6 + 1);
  ctx.fillStyle = dough;
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = t * 0.5 + i * 2.1;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 14, -10 - ((i * 7) % 9), 2.4, 0, Math.PI * 2);
    ctx.fillStyle = lighten(dough, 0.5);
    ctx.fill();
  }
  ctx.restore();
}

// -- The record ------------------------------------------------------------------

/** The record card: the four numbers the stub asks to read, and the net. */
export function drawRecord(ctx, c, box, o = {}) {
  const s = o.shown ?? {};
  drawPanel(ctx, c, box, o.title ?? 'the record', c.accent);
  const cells = [
    ['coins spent', s.spent ?? 0, c.warning],
    ['coins earned', s.earned ?? 0, c.good],
    ['buckets full', s.full ?? 0, c.s1],
    ['pyruvate out', s.pyr ?? 0, c.s4],
  ];
  cells.forEach(([label, v, col], i) => {
    const y = box.y + 52 + i * 29;
    pill(ctx, c, label, box.x + 14, y, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, String(v), box.x + box.w - 14, y, { bg: v ? col : c.labelMuted, size: 15, align: 'right' });
  });
  const net = (s.earned ?? 0) - (s.spent ?? 0);
  drawReading(ctx, c, box.x + 16, box.y + 152, box.w - 32, 36,
    net > 0 ? `+${net} coins` : net < 0 ? `${net} coins` : 'nothing yet',
    net > 0 ? c.good : net < 0 ? c.bad : c.labelMuted, { size: 20 });
}
