/**
 * AntTrailKit - L07-04-04, "A trail that never fades": the pheromone floor whose
 * eraser has been taken away, the maize panel whose alarm plume never disperses,
 * and the erase-rate ladder the explainer reads. Shared by the two AntTrailScene
 * presets in this folder. Not a scene: no simulation class lives here.
 *
 * THE COLONY (the VII.4 L01 floor again, with the eraser off). The floor is a
 * 50 x 27 grid of 12 px cells, seen from above. Every ant follows three rules and
 * nothing else:
 *
 *   - a searching ant reads the smell at three points ahead (left, straight,
 *     right). If the strongest is above SENSE it turns that way, unless this is
 *     one of its WANDER steps, when it keeps searching instead.
 *   - a searching ant that touches the food picks it up.
 *   - a carrying ant lays DEPOSIT of pheromone in every cell it leaves, and
 *     walks straight for the nest - which is what an ant really does, it carries
 *     the vector home rather than re-reading the trail - and drops the food there.
 *
 * "Keeps searching" means an ant holds a heading out of the nest (a0) which
 * drifts, so the colony fans out and sweeps the floor instead of milling about the
 * nest. The trail overrules the fan the moment there is a smell worth following,
 * and an ant that is on a trail stays on it until the trail falls under SENSE. So
 * the trail is what holds the colony: as long as the first trail is above the
 * sense threshold, the ants locked to it never come off, and the floor stops being
 * searched at all. That is the whole trouble with a trail that never fades.
 *
 * That is the whole model. The eraser is one line: in the real world the field is
 * spread a little each step and multiplied by exp(-EVAP_PER_HOUR * hours), so its
 * half-life is about 6 minutes and it is gone inside the hour. With the dial at
 * OFF both terms are zero, so the first trail the colony ever laid stays at full
 * strength for ever, and a fresh trail can never beat it: a handful of wanderers
 * cannot lay as much as the whole colony laid in one go.
 *
 * THE PLANTS (VII.4 L02's maize, with the plume held). Three pots on one bench: A
 * is wounded once, B is its neighbour downwind, C stands behind a glass screen so
 * nothing reaches it. A real plume of small volatiles is gone in about 30 seconds
 * of wind; here it is either gone in PLUME_LIFE seconds of screen time or, with
 * the dial at OFF, it keeps leaving the wound for the whole week and never thins.
 *
 * Every number here is the sim's own; they are listed in the folder's log entry.
 */
import {
  pill, popAt, rr, ellipse, alpha, mix, lighten, darken, font,
  mulberry32, outBack, leader, drawWall, sparkle,
} from '../shared/StoryKit.js';

// -- The floor -----------------------------------------------------------------------

export const FLOOR = { x: 40, y: 124, w: 600, h: 324, cell: 12 };
export const COLS = 50;
export const ROWS = 27;
export const NEST = { cx: 2, cy: 14 };
export const FOOD_OLD = { cx: 46, cy: 14 };
export const FOOD_NEW = { cx: 40, cy: 24 };

export const N_ANTS = 44;
export const SPEED = 300;          // px per second, a brisk ant
export const DEPOSIT = 0.5;        // pheromone laid per cell crossed, carrying
export const CAP = 1;              // the strongest a cell can get
export const SENSE = 0.06;         // below this an ant will not follow
export const WANDER = 0.05;        // share of searching steps that change their heading
export const SWEEP = 0.02;         // how fast a searching ant's heading drifts
export const FOOD_SENSE = 45;       // px within which a searching ant smells the food
export const PATIENCE = 2.6;        // seconds of empty searching before an ant walks home
export const SNIFF = 28;            // px: how far ahead an ant reads the trail
export const DIFFUSE = 0.1;        // real world: spread per step
export const EVAP_PER_HOUR = 6.5;  // real world: half-life about 6 minutes, so the
                                 // first trail drops under the sense threshold
                                 // about half an hour in, and is gone inside the hour
export const HOUR_S = 11;          // an hour of the floor, in seconds
export const FIND_S = 12;          // the first run, until a trail has formed
export const MOVE_S = 1.1;         // the food sliding to its new place
export const WATCH_S = 7;          // a bounded spell of walking, for the posing beats
export const FLOOR_SEED = 20404;

export const floorX = (cx) => FLOOR.x + (cx + 0.5) * FLOOR.cell;
export const floorY = (cy) => FLOOR.y + (cy + 0.5) * FLOOR.cell;
export const clampX = (x) => Math.max(FLOOR.x + 12, Math.min(FLOOR.x + FLOOR.w - 12, x));
export const clampY = (y) => Math.max(FLOOR.y + 12, Math.min(FLOOR.y + FLOOR.h - 12, y));
export const cellAt = (x, y) => ({
  cx: Math.max(0, Math.min(COLS - 1, Math.floor((x - FLOOR.x) / FLOOR.cell))),
  cy: Math.max(0, Math.min(ROWS - 1, Math.floor((y - FLOOR.y) / FLOOR.cell))),
});

/** Turn towards an angle by at most `step` radians. */
export function turnToward(from, to, step) {
  let diff = to - from;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return from + Math.max(-step, Math.min(step, diff));
}

// -- The floor, the nest, the food -----------------------------------------------------

/** The soil bed, seen from above: a tray with a cushion rim, grain and pebbles. */
export function drawFloor(ctx, c) {
  const { x, y, w, h } = FLOOR;
  rr(ctx, x, y + 7, w, h, 14);
  ctx.fillStyle = darken(c.bgDeep, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = darken(mix(c.bgDeep, c.wood, 0.3), 0.3);
  ctx.fill();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 10);
  ctx.fillStyle = darken(mix(c.bgDeep, c.wood, 0.24), 0.42);
  ctx.fill();
  ctx.strokeStyle = alpha(c.wood, 0.13);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 15; i++) {
    const gy = y + 18 + i * 21;
    ctx.moveTo(x + 14, gy);
    ctx.lineTo(x + w - 14, gy + (i % 2 ? 5 : -5));
  }
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const px = x + 30 + ((i * 137) % (w - 60));
    const py = y + 24 + ((i * 211) % (h - 48));
    ellipse(ctx, px, py, 3.5, 2.6, i);
    ctx.fillStyle = alpha(lighten(c.wood, 0.2), 0.13);
    ctx.fill();
  }
  rr(ctx, x, y, w, h, 14);
  ctx.strokeStyle = mix(c.bgDeep, c.wood, 0.5);
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, x + 4, y + 3, w - 8, 5, 3);
  ctx.fillStyle = lighten(mix(c.bgDeep, c.wood, 0.55), 0.2);
  ctx.fill();
}

/** The nest: a dark crater with a ring of spilled crumbs. */
export function drawNest(ctx, c) {
  const x = floorX(NEST.cx), y = floorY(NEST.cy);
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 22, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, 21, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.waste, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 13, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - 5, y - 4, 6, 3, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.wood, 0.22);
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.4;
    ellipse(ctx, x + Math.cos(a) * 26, y + Math.sin(a) * 19, 2.6, 1.8, a);
    ctx.fillStyle = alpha(c.s2, 0.45);
    ctx.fill();
  }
  return { x, y };
}

/**
 * A food heap. amount 1 is a full mound; below AMOUNT_EMPTY it is only the crumbs
 * a colony leaves behind, ringed in dashes: bare floor with a memory of food.
 */
export const AMOUNT_EMPTY = 0.22;

export function drawFood(ctx, c, at, amount) {
  const x = floorX(at.cx), y = floorY(at.cy);
  if (amount < AMOUNT_EMPTY) {
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.labelMuted, 0.5);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 8; i++) {
      const a = i * 1.7;
      const d = 6 + (i % 3) * 6;
      ellipse(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, 2.4, 1.7, a);
      ctx.fillStyle = alpha(c.s2, 0.5);
      ctx.fill();
    }
    return { x, y };
  }
  const k = Math.max(0.3, amount);
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 26 * k + 6, 17 * k + 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, 26 * k + 5, 16 * k + 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.s2, c.wood, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - 5, y - 4, 12 * k, 7 * k, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = c.s2;
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const a = i * 1.7;
    const d = (10 + (i % 3) * 7) * k;
    ellipse(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, 3, 2.2, a);
    ctx.fillStyle = i % 2 ? lighten(c.s2, 0.35) : c.wood;
    ctx.fill();
  }
  return { x, y };
}

// -- The ant -----------------------------------------------------------------------------

/** An ant from above: three body segments, six legs, two antennae, two eyes. */
export function drawAnt(ctx, c, x, y, ang, o = {}) {
  const col = o.col ?? darken(c.bgDeep, 0.1);
  const s = o.s ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s);
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const lx = -3 + i * 4.5;
    for (const side of [-1, 1]) {
      const k = Math.sin(x * 0.11 + i * 2 + y * 0.07) * 1.7;
      ctx.moveTo(lx, side * 2);
      ctx.lineTo(lx - 2.5, side * 7 + k);
      ctx.lineTo(lx - 1, side * 9.5 + k);
    }
  }
  ctx.moveTo(5, -2.5);
  ctx.lineTo(11, -5.5);
  ctx.moveTo(5, 2.5);
  ctx.lineTo(11, 5.5);
  ctx.stroke();
  const seg = [[-5.5, 6, 4.4], [0.5, 4.6, 3.6], [5.4, 4, 3.4]];
  for (const [sx, rx, ry] of seg) {
    ellipse(ctx, sx, 1.2, rx, ry, 0);
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
    ellipse(ctx, sx, 0, rx, ry, 0);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, sx - rx * 0.3, -ry * 0.45, rx * 0.42, ry * 0.3, -0.5);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
  }
  for (const side of [-1, 1]) {
    ellipse(ctx, 6.4, side * 1.7, 1.5, 1.2, 0);
    ctx.fillStyle = lighten(col, 0.7);
    ctx.fill();
    ellipse(ctx, 6.9, side * 1.7, 0.8, 0.7, 0);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  if (o.carry) {
    ellipse(ctx, 11, 0, 3.4, 2.8, 0.3);
    ctx.fillStyle = darken(c.s2, 0.3);
    ctx.fill();
    ellipse(ctx, 11, -0.6, 2.8, 2.1, 0.3);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
  ctx.restore();
}

// -- The colony -----------------------------------------------------------------------------

/**
 * The colony on the floor. prepare(state) builds any of the four situations the
 * slides need - fresh | trail | moved | starved - by running the same seeded model
 * fast, so a beat the learner lands on directly looks exactly like a beat that was
 * played through. step(d) advances one run and returns the name of the phase that
 * just ended; watch(s) is a bounded spell of walking with nothing else going on.
 */
export class Colony {
  constructor(o = {}) {
    this.seed = o.seed ?? FLOOR_SEED;
    // the two numbers the whole lesson turns on, per colony so they can be swept
    this.evap = o.evap ?? EVAP_PER_HOUR;   // e-folds per hour of floor time
    this.speed = o.speed ?? SPEED;         // px per second
    this.findS = o.findS ?? FIND_S;       // seconds of searching before the trail has formed
    this.p = new Float32Array(COLS * ROWS);
    this.tmp = new Float32Array(COLS * ROWS);
    this.mask = new Uint8Array(COLS * ROWS);
    this.fade = false;
    this.ants = [];
    this.prepare('fresh');
  }

  prepare(state) {
    const rand = mulberry32(this.seed);
    this.p.fill(0);
    this.mask.fill(0);
    this.ants = [];
    for (let i = 0; i < N_ANTS; i++) {
      const a0 = rand() * Math.PI * 2;
      const r0 = 18 + rand() * 86;
      const a1 = rand() * Math.PI * 2;
      this.ants.push({
        x: clampX(floorX(NEST.cx) + Math.cos(a1) * r0),
        y: clampY(floorY(NEST.cy) + Math.sin(a1) * r0 * 0.72),
        a: a0,
        a0,
        bored: 0,
        going: false,
        carry: false,
      });
    }
    this.rand = rand;
    this.food = { ...FOOD_OLD };
    this.oldFood = { ...FOOD_OLD };
    this.moved = false;
    this.phase = 'idle';
    this.t = 0;
    this.watchT = 0;
    this.running = false;
    this.deliv = 0;
    this._lastDeliv = 0;
    this.rate = 0;
    this.fed = 0;
    this.onOld = 0;
    this.atNew = 0;
    this.amount = 1;
    this.served = 0;
    if (state !== 'fresh') { this.run(); this._ff(this.findS); }
    if (state === 'moved' || state === 'starved') { this.moveFood(); this._ff(MOVE_S); }
    if (state === 'starved') { this.run(); this._ff(HOUR_S); }
  }

  /** Run the model forward without drawing it, to pose a beat. */
  _ff(seconds) {
    this.running = true;
    const n = Math.round(seconds * 60) + 2;
    for (let i = 0; i < n; i++) this._tick(1 / 60);
    this.running = false;
  }

  setFade(on) { this.fade = on; }

  /** The food slides to its new place; the trail it leaves does not move. */
  moveFood() {
    if (this.moved) return;
    this.snapshotOld();
    this.moved = true;
    this.phase = 'move';
    this.t = 0;
    this.watchT = 0;
    this.running = true;
  }

  /** Start the run the floor is waiting for: the search, or the hour. */
  run() {
    if (this.phase === 'idle') this.phase = this.moved ? 'hour' : 'find';
    this.t = 0;
    this.watchT = 0;
    this.running = true;
  }

  /** A bounded spell of walking, so a posed beat still breathes. */
  watch(seconds) {
    this.watchT = seconds;
    this.running = true;
  }

  /**
   * True while a real run (the search, the slide of the heap, the hour) is going.
   * A watch is only the colony breathing, so it never locks the controls.
   */
  get inRun() {
    return this.phase === 'find' || this.phase === 'move' || this.phase === 'hour';
  }

  /** How far through the hour we are, 0..1. */
  get hourK() {
    if (this.phase !== 'hour') return 0;
    return Math.max(0, Math.min(1, this.t / HOUR_S));
  }

  step(d) {
    if (!this.running) return null;
    if (this.phase === 'idle' && this.watchT > 0) {
      this.watchT -= d;
      this._tick(d);
      if (this.watchT <= 0) { this.running = false; return 'rested'; }
      return null;
    }
    const ended = this._tick(d);
    if (ended) this.running = false;
    return ended;
  }

  _tick(d) {
    this.t += d;
    if (this.moved && this.phase === 'move') {
      const u = Math.max(0, Math.min(1, this.t / MOVE_S));
      const e = outBack(u);
      this.food.cx = this.oldFood.cx + (FOOD_NEW.cx - this.oldFood.cx) * e;
      this.food.cy = this.oldFood.cy + (FOOD_NEW.cy - this.oldFood.cy) * e;
    }
    const fx = floorX(this.food.cx), fy = floorY(this.food.cy);
    const laid = DEPOSIT * ((this.speed * d) / FLOOR.cell);
    for (const a of this.ants) {
      const hx = floorX(NEST.cx) - a.x, hy = floorY(NEST.cy) - a.y;
      const home = Math.hypot(hx, hy) < 11;
      if (a.carry) {
        a.a = turnToward(a.a, Math.atan2(hy, hx), d * 8) + (this.rand() - 0.5) * 0.015;
        if (home) { a.carry = false; this.deliv += 1; this._emerge(a); } else {
          const cell = cellAt(a.x, a.y);
          const i = cell.cy * COLS + cell.cx;
          this.p[i] = Math.min(CAP, this.p[i] + laid);
        }
      } else if (home) {
        this._emerge(a);
      } else if (this.phase !== 'move' && Math.hypot(fx - a.x, fy - a.y) < 14) {
        a.carry = true;
        this.served += 1;
        const cell = cellAt(fx, fy);
        const i = cell.cy * COLS + cell.cx;
        this.p[i] = Math.min(CAP, this.p[i] + 0.45);
      } else {
        this._sense(a, d, fx, fy);
      }
      a.x += Math.cos(a.a) * this.speed * d;
      a.y += Math.sin(a.a) * this.speed * d;
      if (a.x < FLOOR.x + 7) { a.x = FLOOR.x + 7; a.a = Math.PI - a.a; }
      if (a.x > FLOOR.x + FLOOR.w - 7) { a.x = FLOOR.x + FLOOR.w - 7; a.a = Math.PI - a.a; }
      if (a.y < FLOOR.y + 7) { a.y = FLOOR.y + 7; a.a = -a.a; }
      if (a.y > FLOOR.y + FLOOR.h - 7) { a.y = FLOOR.y + FLOOR.h - 7; a.a = -a.a; }
    }
    this._field(d);
    if (!this.moved) this.snapshotOld();
    // the heap the colony is working is eaten down, and never quite gone
    const want = Math.max(0.28, 1 - this.served * 0.008);
    this.amount += (want - this.amount) * Math.min(1, d * 1.5);
    // Colony fed: what the colony has actually brought home since the heap
    // moved, per hour, against what a colony that never stopped would bring
    // home over the same trip. Averaged over the whole stretch, not smoothed
    // frame to frame, so the number a learner reads is the number that happened.
    // Colony fed: what the colony is bringing home per second, against what a
    // colony that never stopped would bring home over the same trip. Smoothed
    // over about four seconds, because a handful of carriers arrive in bursts
    // and a number that flickers every frame is not a number anyone can read.
    const perSec = (this.deliv - this._lastDeliv) * 60;
    this._lastDeliv = this.deliv;
    this.rate += (perSec - this.rate) * Math.min(1, d * 0.25);
    const trip = (2 * Math.hypot(fx - floorX(NEST.cx), fy - floorY(NEST.cy))) / this.speed;
    this.fed = Math.max(0, Math.min(1, this.rate / (N_ANTS / trip)));
    this._count();
    if (this.phase === 'move' && this.t >= MOVE_S) {
      this.food = { ...FOOD_NEW };
      this.phase = 'idle';
      return 'moved';
    }
    if (this.phase === 'find' && this.t >= this.findS) return 'find';
    if (this.phase === 'hour' && this.t >= HOUR_S) return 'hour';
    return null;
  }

  /** Out of the nest again, on a fresh heading, ready for another trip. */
  _emerge(a) {
    a.bored = 0;
    a.going = false;
    a.a0 = this.rand() * Math.PI * 2;
    a.a = a.a0;
  }

  _sense(a, d, fx, fy) {
    // the smell cone: five points across a little more than a radian
    let bestA = a.a, bestP = -1;
    for (const off of [-1.3, -0.65, 0, 0.65, 1.3]) {
      const ang = a.a + off;
      const cell = cellAt(a.x + Math.cos(ang) * SNIFF, a.y + Math.sin(ang) * SNIFF);
      const v = this.p[cell.cy * COLS + cell.cx];
      if (v > bestP) { bestP = v; bestA = ang; }
    }
    if (bestP > SENSE) {
      a.a = turnToward(a.a, bestA, d * 10);
      a.bored = 0;
      a.going = false;
      return;
    }
    // nothing to follow and nothing found: an ant that has searched long enough
    // gives up and walks home, which is what keeps a fruitless trip a loop
    a.bored += d;
    if (a.bored > PATIENCE) {
      a.going = true;
      a.a = turnToward(a.a, Math.atan2(floorY(NEST.cy) - a.y, floorX(NEST.cx) - a.x), d * 8);
      return;
    }
    // searching: hold a heading out of the nest, drifting, so the colony fans out
    // and sweeps the floor instead of milling about the entrance
    a.a0 += (this.rand() - 0.5) * SWEEP;
    a.a = turnToward(a.a, a.a0, d * 3) + (this.rand() - 0.5) * 0.06;
    // food has a smell of its own, so an ant this close is pulled off its heading
    if (Math.hypot(fx - a.x, fy - a.y) < FOOD_SENSE) {
      a.a = turnToward(a.a, Math.atan2(fy - a.y, fx - a.x), d * 0.8);
    }
  }

  /** Spread and take away: the two halves of the eraser, both zeroed by the dial. */
  _field(d) {
    if (!this.fade) return;
    const p = this.p, tmp = this.tmp;
    const k = Math.min(0.5, DIFFUSE);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = y * COLS + x;
        const l = x > 0 ? p[i - 1] : p[i];
        const r = x < COLS - 1 ? p[i + 1] : p[i];
        const u = y > 0 ? p[i - COLS] : p[i];
        const v = y < ROWS - 1 ? p[i + COLS] : p[i];
        tmp[i] = p[i] + k * ((l + r + u + v) * 0.25 - p[i]);
      }
    }
    const kk = Math.exp(-this.evap * (d / HOUR_S));
    for (let i = 0; i < p.length; i++) tmp[i] *= kk;
    this.p.set(tmp);
  }

  /**
   * Remember the corridor the first trail ever covered, cell by cell, as it is
   * laid. That corridor is what the readout counts: "how many ants keep walking
   * it" is a question about where the ants are, not about how bright the colour
   * still is.
   */
  snapshotOld() {
    for (let i = 0; i < this.p.length; i++) if (this.p[i] > 0.2) this.mask[i] = 1;
  }

  _count() {
    let onOld = 0, atNew = 0;
    const fx = floorX(this.food.cx), fy = floorY(this.food.cy);
    for (const a of this.ants) {
      const c = cellAt(a.x, a.y);
      if (this.mask[c.cy * COLS + c.cx]) onOld += 1;
      if (this.moved && Math.hypot(a.x - fx, a.y - fy) < 80) atNew += 1;
    }
    this.onOld = onOld;
    this.atNew = atNew;
  }

  /** Mean strength along the remembered trail, 0..1, for the trail card. */
  trailStrength() {
    let n = 0, sum = 0;
    for (let i = 0; i < this.p.length; i++) {
      if (this.mask[i]) { sum += this.p[i]; n += 1; }
    }
    return n ? sum / n : 0;
  }

  /**
   * The haze. Every second cell is drawn as a soft disc, bucketed into four
   * strengths and filled in four batches, so the trail reads as a glow and the
   * frame stays cheap. Drawn as discs rather than an offscreen bitmap on
   * purpose: the headless checks read the canvas the scene draws on, and a
   * second canvas would quietly take that over.
   */
  drawField(ctx, c) {
    const BUCKETS = 4;
    for (let b = 0; b < BUCKETS; b++) {
      ctx.beginPath();
      let any = false;
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const v = this.p[y * COLS + x];
          if (v <= 0.05) continue;
          if (Math.min(BUCKETS - 1, Math.floor(v * BUCKETS)) !== b) continue;
          ctx.moveTo(FLOOR.x + (x + 1) * FLOOR.cell, FLOOR.y + (y + 1) * FLOOR.cell);
          ctx.arc(FLOOR.x + x * FLOOR.cell, FLOOR.y + y * FLOOR.cell, 10, 0, Math.PI * 2);
          any = true;
        }
      }
      if (!any) continue;
      ctx.fillStyle = alpha(c.s2, 0.09 + 0.15 * b);
      ctx.fill();
    }
  }

  drawAnts(ctx, c) {
    for (const a of this.ants) {
      const col = a.carry ? mix(c.bgDeep, c.waste, 0.6) : mix(c.bgDeep, c.waste, 0.92);
      drawAnt(ctx, c, a.x, a.y, a.a, { carry: a.carry, col, s: 1.05 });
    }
  }
}

// -- The maize panel ------------------------------------------------------------------------

export const POTS = { a: 132, b: 322, c: 540 };
export const BENCH_Y = 462;
export const PLANT_H = 244;
export const WEEK_DAYS = 7;
export const WEEK_S = 8;
export const BITE_S = 1.2;
export const PLUME_PER_SEC = 7;
export const PLUME_LIFE = 2.2;   // a real plume is gone in 30 s of wind; slowed to watch
export const GROWTH_B = 0.5;     // a warned plant whose alarm never switches off
export const GROWTH_B_REAL = 0.92;
export const DEFENCE_ON_DAY = 0.4;
export const DEFENCE_OFF_DAY = 2.1;

/** Three maize seedlings in pots, with a plume that either hangs or blows away. */
export class PlantPanel {
  constructor(o = {}) {
    this.seed = o.seed ?? 40404;
    this.motes = [];
    this.fade = false;
    this.prepare('fresh');
  }

  prepare(state) {
    this.rand = mulberry32(this.seed);
    this.motes = [];
    this._emitT = 0;
    this.bite = 0;
    this.bitten = false;
    this.day = 0;
    this.t = 0;
    this.phase = 'idle';
    this.watchT = 0;
    this.running = false;
    if (state !== 'fresh') {
      this.wound();
      this._ff(BITE_S);
    }
    if (state === 'done' || state === 'week') {
      this.run();
      this._ff(WEEK_S);
    }
  }

  _ff(seconds) {
    this.running = true;
    const n = Math.round(seconds * 60) + 2;
    for (let i = 0; i < n; i++) this._tick(1 / 60);
    this.running = false;
  }

  setFade(on) { this.fade = on; }

  wound() {
    if (this.bitten || this.phase === 'bite') return;
    this.phase = 'bite';
    this.t = 0;
    this.running = true;
  }

  run() {
    if (!this.bitten) this.wound();
    this.phase = 'week';
    this.t = 0;
    this.running = true;
  }

  step(d) {
    if (!this.running) return null;
    if (this.phase === 'idle' && this.watchT > 0) {
      this.watchT -= d;
      this._tick(d);
      if (this.watchT <= 0) { this.running = false; return 'rested'; }
      return null;
    }
    const ended = this._tick(d);
    if (ended) this.running = false;
    return ended;
  }

  _tick(d) {
    this.t += d;
    if (this.phase === 'bite') {
      this.bite = Math.min(1, this.t / BITE_S);
      if (this.bite >= 1) { this.bitten = true; this.phase = 'idle'; this.running = true; return 'bitten'; }
      return null;
    }
    if (this.phase === 'week') {
      this.day = Math.min(WEEK_DAYS, (this.t / WEEK_S) * WEEK_DAYS);
      if (this.t >= WEEK_S) { this.day = WEEK_DAYS; this.phase = 'done'; this.running = true; return 'week'; }
    }
    if (this.bitten) this._emit(d);
    for (const m of this.motes) {
      m.life -= d;
      m.x += m.vx * d;
      m.y += m.vy * d;
      m.vy -= 5 * d;
      m.vx *= 1 - 0.35 * d;
    }
    this.motes = this.motes.filter((m) => m.life > 0);
    return null;
  }

  _emit(d) {
    this._emitT += d;
    while (this._emitT > 1 / PLUME_PER_SEC) {
      this._emitT -= 1 / PLUME_PER_SEC;
      const held = !this.fade;
      this.motes.push({
        x: POTS.a + 4 + this.rand() * 16,
        y: BENCH_Y - PLANT_H * 0.8,
        vx: held ? 19 + this.rand() * 14 : 34 + this.rand() * 30,
        vy: -18 - this.rand() * 12,
        life: held ? 1e6 : PLUME_LIFE,
        max: PLUME_LIFE,
        r: 2.6 + this.rand() * 2.4,
      });
    }
  }

  /** 0, 1: are B's defences switched on right now? */
  defences() {
    if (!this.bitten || this.day < DEFENCE_ON_DAY) return 0;
    return this.fade && this.day >= DEFENCE_OFF_DAY ? 0 : 1;
  }

  /** How much of a full week's growth B managed. */
  growthB() {
    if (!this.bitten) return 0;
    return this.fade ? GROWTH_B_REAL : GROWTH_B;
  }

  /** Drawn height: a seedling on day 0, so the panel is never three empty pots. */
  height(key) {
    const k = Math.max(0, Math.min(1, this.day / WEEK_DAYS));
    const full = key === 'b' ? PLANT_H * this.growthB() : PLANT_H;
    return 24 + full * k;
  }

  dayLabel() { return `day ${Math.round(this.day)}`; }
  /** How many bitter droplets B is carrying, for the readout row. */
  drops() {
    return this.defences() ? Math.min(6, Math.round(this.day * 1.7)) : 0;
  }
  defLabel() { return this.defences() ? 'on' : 'off'; }
  growthLabel() {
    const k = Math.round(this.day) / WEEK_DAYS;
    return `${(k * this.growthB()).toFixed(1)}x`;
  }

  /** Pot, stem and leaves; bite cuts a notch in A's top leaf. */
  drawPlant(ctx, c, key, h, o = {}) {
    const x = POTS[key];
    const base = BENCH_Y - 4;
    const top = base - h;
    const leaf = o.leaf ?? c.s3;
    ctx.beginPath();
    ctx.moveTo(x - 40, base - 52);
    ctx.lineTo(x + 40, base - 52);
    ctx.lineTo(x + 31, base);
    ctx.lineTo(x - 31, base);
    ctx.closePath();
    ctx.fillStyle = darken(c.bgDeep, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 38, base - 56);
    ctx.lineTo(x + 38, base - 56);
    ctx.lineTo(x + 30, base - 4);
    ctx.lineTo(x - 30, base - 4);
    ctx.closePath();
    ctx.fillStyle = mix(c.wood, c.bgDeep, 0.45);
    ctx.fill();
    rr(ctx, x - 34, base - 52, 26, 34, 4);
    ctx.fillStyle = lighten(mix(c.wood, c.bgDeep, 0.4), 0.18);
    ctx.fill();
    rr(ctx, x - 42, base - 62, 84, 14, 5);
    ctx.fillStyle = darken(c.wood, 0.2);
    ctx.fill();
    rr(ctx, x - 42, base - 66, 84, 13, 5);
    ctx.fillStyle = mix(c.wood, c.bgDeep, 0.28);
    ctx.fill();
    rr(ctx, x - 34, base - 64, 30, 4, 2);
    ctx.fillStyle = lighten(c.wood, 0.2);
    ctx.fill();
    if (h < 14) return { x, top, base };
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, base - 8);
    ctx.quadraticCurveTo(x + 3, base - h * 0.6, x, top + 6);
    ctx.strokeStyle = darken(leaf, 0.3);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.stroke();
    const n = 7;
    for (let i = 0; i < n; i++) {
      const u = 0.3 + (i / n) * 0.66;
      const ly = base - 6 - h * u;
      const side = i % 2 ? 1 : -1;
      const len = 34 * (1 - u * 0.55) + 10;
      const droop = 16 + u * 10;
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.quadraticCurveTo(x + side * len * 0.7, ly - droop, x + side * len, ly + droop * 0.4);
      ctx.quadraticCurveTo(x + side * len * 0.55, ly + droop * 0.5, x, ly + 5);
      ctx.closePath();
      ctx.fillStyle = darken(leaf, 0.34);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, ly - 2);
      ctx.quadraticCurveTo(x + side * len * 0.7, ly - droop - 2, x + side * len, ly + droop * 0.4);
      ctx.quadraticCurveTo(x + side * len * 0.55, ly + droop * 0.5, x, ly + 2);
      ctx.closePath();
      ctx.fillStyle = i % 3 === 0 ? lighten(leaf, 0.2) : leaf;
      ctx.fill();
      if (o.bite && i === n - 1 && side === 1) {
        ctx.beginPath();
        ctx.ellipse(x + len * 0.6, ly - droop * 0.3 + 4, 9, 7, 0.5, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.wood, c.bgDeep, 0.2);
        ctx.fill();
      }
    }
    return { x, top, base };
  }

  /** The glass screen that keeps the plume off plant C. */
  drawScreen(ctx, c) {
    const top = BENCH_Y - PLANT_H - 26;
    const h = BENCH_Y - top;
    rr(ctx, 414, top, 32, h, 7);
    ctx.fillStyle = mix(c.glass, c.bgDeep, 0.62);
    ctx.fill();
    rr(ctx, 418, top + 4, 24, h - 8, 5);
    ctx.fillStyle = alpha(c.glass, 0.26);
    ctx.fill();
    rr(ctx, 422, top + 10, 5, h - 22, 3);
    ctx.fillStyle = alpha(lighten(c.glass, 0.55), 0.6);
    ctx.fill();
    rr(ctx, 434, top + 10, 3, h - 30, 2);
    ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.35);
    ctx.fill();
    rr(ctx, 410, top - 8, 40, 12, 5);
    ctx.fillStyle = mix(c.glass, c.bgDeep, 0.45);
    ctx.fill();
    rr(ctx, 410, BENCH_Y - 6, 40, 12, 5);
    ctx.fillStyle = mix(c.glass, c.bgDeep, 0.55);
    ctx.fill();
  }

  draw(ctx, c, t) {
    this.drawScreen(ctx, c);
    for (const key of ['a', 'b', 'c']) {
      this.drawPlant(ctx, c, key, this.height(key), { bite: key === 'a' && this.bitten });
      if (key === 'a' && this.bitten) this._drawCaterpillar(ctx, c, t);
      // B's shields and bitter drops go on top of its leaves, not behind them
      if (key === 'b' && this.bitten) this._drawDefences(ctx, c);
    }
    this._drawPlume(ctx, c);
  }

  _drawPlume(ctx, c) {
    for (const m of this.motes) {
      const k = this.fade ? Math.max(0, Math.min(1, m.life / m.max)) : 1;
      if (k <= 0.02) continue;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 2.6, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s6, 0.12 * k);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 1.3, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s6, 0.4 * k);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 0.7, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s6, 0.8 * k);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(m.x - m.r * 0.25, m.y - m.r * 0.3, m.r * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.label, 0.45 * k);
      ctx.fill();
    }
  }

  /** Bitter chemicals on B: shields, and the drops they make. */
  _drawDefences(ctx, c) {
    for (let i = 0; i < 5; i++) {
      const k = Math.max(0, Math.min(1, (this.day - DEFENCE_ON_DAY * 0.4) * 2.4 - i * 0.12));
      if (k <= 0) continue;
      ctx.save();
      ctx.translate(POTS.b - 44 + i * 22, BENCH_Y - 6 - this.height('b') * 0.86);
      ctx.scale(k, k);
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(8, -4);
      ctx.lineTo(8, 3);
      ctx.quadraticCurveTo(8, 8, 0, 11);
      ctx.quadraticCurveTo(-8, 8, -8, 3);
      ctx.lineTo(-8, -4);
      ctx.closePath();
      ctx.fillStyle = darken(c.s3, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(8, -6);
      ctx.lineTo(8, 1);
      ctx.quadraticCurveTo(8, 6, 0, 9);
      ctx.quadraticCurveTo(-8, 6, -8, 1);
      ctx.lineTo(-8, -6);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? c.s3 : lighten(c.s3, 0.22);
      ctx.fill();
      ctx.restore();
    }
    const n = this.drops();
    const hb = this.height('b');
    for (let i = 0; i < n; i++) {
      const x = POTS.b - 22 + (i % 3) * 24;
      const y = BENCH_Y - 26 - (i + 1) * (hb / 7.5);
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 7.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s7, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x, y - 1, 5, 6, 0, 0, Math.PI * 2);
      ctx.fillStyle = c.s7;
      ctx.fill();
      ellipse(ctx, x - 1.4, y - 2.4, 1.4, 1.8, 0);
      ctx.fillStyle = lighten(c.s7, 0.5);
      ctx.fill();
    }
  }

  /** The caterpillar that made the bite, sitting on A's top leaf. */
  _drawCaterpillar(ctx, c, t) {
    const u = Math.min(1, this.bite || 1);
    ctx.save();
    ctx.translate(POTS.a + 12 + u * 10, BENCH_Y - 6 - this.height('a') * 0.82);
    ctx.rotate(-0.22);
    for (let i = 4; i >= 0; i--) {
      const px = -i * 7;
      const r = 7.5 - i * 0.7;
      const wy = Math.sin(i * 1.3 + t * 2) * 1.6;
      ctx.beginPath();
      ctx.arc(px, wy + 1, r, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s3, 0.32);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, wy, r - 1, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? c.s3 : lighten(c.s3, 0.24);
      ctx.fill();
    }
    ctx.strokeStyle = darken(c.s3, 0.4);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -5);
    ctx.lineTo(9, -12);
    ctx.moveTo(2, 4);
    ctx.lineTo(9, 10);
    ctx.stroke();
    for (const dy of [-3.5, 2.5]) {
      ellipse(ctx, 1, dy, 1.7, 1.9, 0);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
    ctx.restore();
  }
}

// -- The erase ladder (the explainer) --------------------------------------------------------

export const AXIS = { t0: -3, t1: 3.9, x0: 262, x1: 500 };
export const SWEEP_S = 4;
export const LADDER = [
  { key: 'neuro', name: 'neurotransmitter', gone: 1e-3, life: '1 ms', by: 'pulled back up', glyph: 'nerve', eraser: 'uptake' },
  { key: 'camp', name: 'cyclic AMP', gone: 8, life: '8 s', by: 'an enzyme cuts it', glyph: 'cell', eraser: 'cut' },
  { key: 'plume', name: 'plant plume', gone: 40, life: '40 s', by: 'the wind takes it', glyph: 'leaf', eraser: 'wind' },
  { key: 'trail', name: 'ant trail', gone: 3600, life: '1 hour', by: 'it evaporates', glyph: 'ant', eraser: 'evaporate' },
  { key: 'mrna', name: 'mRNA copy', gone: 1200, life: '20 min', by: 'enzymes chew it from the end', glyph: 'strand', eraser: 'chew' },
];
export const ROW_Y0 = 162;
export const ROW_DY = 58;

export const axisX = (sec) =>
  AXIS.x0 + ((Math.log10(sec) - AXIS.t0) / (AXIS.t1 - AXIS.t0)) * (AXIS.x1 - AXIS.x0);

export const goneK = (gone) => (Math.log10(gone) - AXIS.t0) / (AXIS.t1 - AXIS.t0);

/** The five signals and their erasers, with a play head that takes them away. */
export class EraseLadder {
  constructor() {
    this.erasers = true;
    this.sweeps = 0;
    this.sweepT = 0;
    this.hold = 0;
    this.back = 0;
    this.running = false;
  }

  /** The dial: false means no signal in the Book has an eraser. */
  setErasers(on) {
    this.erasers = on;
    this.run();
  }

  run() {
    this.sweeps = 2;
    this.sweepT = 0;
    this.hold = 0;
    this.back = 0;
    this.running = true;
  }

  step(d) {
    if (!this.running) return;
    this.sweepT += d / SWEEP_S;
    if (this.sweepT < 1) return;
    this.sweepT = 1;
    this.hold += d;
    if (this.hold <= 0.8) return;
    this.back += d;
    if (this.back <= 0.4) return;
    this.back = 0;
    this.sweeps -= 1;
    if (this.sweeps <= 0) { this.running = false; this.sweepT = 0; return; }
    this.sweepT = 0;
  }

  /** The play head across the whole axis, 0..1. */
  get head() { return Math.max(0, Math.min(1, this.sweepT)); }

  passed(gone) { return this.head >= goneK(gone); }
}

/** The little character at the start of a signal's bar. */
export function drawSignalGlyph(ctx, c, kind, x, y) {
  ctx.save();
  ctx.translate(x, y);
  const col = c.s1;
  if (kind === 'nerve') {
    ctx.strokeStyle = darken(col, 0.2);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, 7);
    ctx.quadraticCurveTo(-3, 7, 0, 0);
    ctx.quadraticCurveTo(3, -7, 13, -7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -1.6, -2, 2.4, 1.8, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    ellipse(ctx, -1, 0, 1.3, 1.7, 0);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  } else if (kind === 'cell') {
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, col, 0.35);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 10, Math.sin(a) * 10, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.3);
      ctx.fill();
    }
  } else if (kind === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(-11, 7);
    ctx.quadraticCurveTo(-2, -9, 11, -6);
    ctx.quadraticCurveTo(2, 5, -11, 7);
    ctx.closePath();
    ctx.fillStyle = darken(c.s3, 0.28);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.quadraticCurveTo(-2, -8, 10, -5);
    ctx.quadraticCurveTo(2, 3, -10, 4);
    ctx.closePath();
    ctx.fillStyle = c.s3;
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(3 + i * 4, -9 - i * 3, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = c.s6;
      ctx.fill();
    }
  } else if (kind === 'ant') {
    drawAnt(ctx, c, 0, 0, -0.3, { col: mix(c.bgDeep, c.waste, 0.35), s: 0.85 });
  } else {
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9, 8);
    ctx.bezierCurveTo(2, 4, -4, -4, 9, -8);
    ctx.stroke();
    for (const [dx, dy] of [[-9, 8], [9, -8], [0, 0]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 3, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The eraser waiting at the end of a signal's bar; crossed out when there is none. */
export function drawEraser(ctx, c, kind, x, y, on) {
  ctx.save();
  ctx.translate(x, y);
  const col = on ? c.s2 : c.labelMuted;
  if (kind === 'uptake') {
    ctx.beginPath();
    ctx.moveTo(-10, -7);
    ctx.lineTo(10, -7);
    ctx.lineTo(4, 9);
    ctx.lineTo(-4, 9);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(8, -10);
    ctx.lineTo(3, 6);
    ctx.lineTo(-3, 6);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  } else if (kind === 'cut') {
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, -7);
    ctx.lineTo(6, 6);
    ctx.moveTo(6, -7);
    ctx.lineTo(-7, 6);
    ctx.stroke();
    for (const [dx, dy] of [[-9, -9], [7, -9], [-9, 7], [7, 7]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
  } else if (kind === 'wind') {
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const yy = -7 + i * 7;
      const len = 11 - i * 2;
      ctx.beginPath();
      ctx.moveTo(-len - 3, yy);
      ctx.quadraticCurveTo(-len * 0.2, yy - 4, len, yy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(11, -1);
    ctx.lineTo(16, 1);
    ctx.lineTo(11, 3);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 9, 10, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, col, 0.45);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-4 + i * 4, 4 - i * 7, 2.6 - i * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
  }
  if (!on) {
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -12);
    ctx.lineTo(12, 12);
    ctx.moveTo(12, -12);
    ctx.lineTo(-12, 12);
    ctx.stroke();
  }
  ctx.restore();
}

// -- Small shared bits -----------------------------------------------------------------------

/** A dashed tag pointing at the thing it names; pops in `delay` seconds into the beat. */
export function drawTag(ctx, c, text, x, y, tx, ty, col, age, delay, align = 'left') {
  const p = popAt(age, delay);
  leader(ctx, x, y, tx, ty, col, p ? p.alpha * 0.85 : 0.85);
  pill(ctx, c, text, x, y, { bg: col, size: 14, align, ...(p || {}) });
}

/** A row of chips chained by measured width, so no two can ever overlap. */
export function chipRow(ctx, c, items, x, y, o = {}) {
  let px = x;
  for (const it of items) {
    if (!it) continue;
    const r = pill(ctx, c, it.text, px, y, { bg: it.bg, size: it.size ?? 14, align: 'left', ...(it.pop || {}) });
    px += r.w + (o.gap ?? 8);
  }
  return px;
}

export { pill, popAt, rr, ellipse, alpha, mix, lighten, darken, font, outBack, leader, drawWall, sparkle, mulberry32 };
