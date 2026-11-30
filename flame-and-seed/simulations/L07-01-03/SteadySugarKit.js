/**
 * SteadySugarKit - the L07-01-03 model and the shared drawings for the Steady
 * Sugar family: SteadySugarScene (observe: hold a whole day in the band),
 * -labelled (explain: the two clusters, the two hormones) and -preview-broken
 * (what-if: the two ways to break it). Not a scene: no class is exported that
 * extends a base simulation, and this file exports no scene.
 *
 * Numbers are ours, and they are the real ones where it matters: blood glucose
 * in mg/dL as a home meter reads it, a band of 70 to 140 mg/dL around a resting
 * 90, a liver with 100 g of glycogen capacity and 42 g of it at dawn, and a
 * whole day in two minutes. Colours come from the theme only: c.broth IS the
 * palette's glucose token, c.s5 is insulin, c.s8 is glucagon.
 */
import {
  pill, rr, ellipse, blob, font, mix, lighten, darken, alpha, outBack, mulberry32, drawCard,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = (v) => clamp(v, 0, 1);
export const lerp = (a, b, u) => a + (b - a) * u;

// -- Numbers ----------------------------------------------------------------

/** The safe band a meter and a textbook agree on, mg/dL. */
export const BAND_LO = 70, BAND_HI = 140;
/** Where the line rests between meals, mg/dL. Below this glucagon starts up. */
export const SETPOINT = 90;
/** Litres of glucose-carrying fluid (plasma plus what it trades with). */
export const BLOOD_L = 5;
/** Grams of glucose per mg/dL in that fluid. */
export const TO_G = BLOOD_L * 0.01;
/** Liver glycogen, grams, and what it holds at dawn. */
export const LIVER_CAP = 100, LIVER_START = 42;
/** The muscle + fat reserve this scene can show, grams. */
export const MUSCLE_CAP = 50;
/** What the brain, kidney and red cells burn with no asking, g/h. */
export const BASAL_G = 1.7;
/**
 * Left alone the liver puts out a little less than the body burns, so a fast
 * drifts the line down: 0.75 of the need, and the line falls about 8 mg/dL/h.
 */
export const LIVER_IDLE = 0.75;
/** Insulin: muscle and fat take the surplus in, per hour, per mg/dL above 90. */
export const K_INS = 1.2;
/** Glucagon: the liver pushes back, per hour, per mg/dL below 90. */
export const K_GLU = 1.8;
/**
 * Insulin also tells the liver to stop putting out, and it does so in step with
 * the glucose it is clearing: so a surplus is removed 1 + this times over.
 * The two dials therefore meet at 90 and cannot push past each other, which is
 * the whole point of the lesson.
 */
export const LIVER_STOP = 0.9;
/** Of the glucose insulin clears, the share the liver banks. */
export const LIVER_SHARE = 0.4;
/** While the muscles work the liver puts out more, but never the whole extra. */
export const WORK_CATCH = 0.6;
/** The chart's vertical range, mg/dL. */
export const V_LO = 48, V_HI = 182;
/** The clock on the chart, and the two minutes a day takes. */
export const DAY_START = 6, DAY_END = 24, HOUR_S = 5;

/** Three meals: hour, peak mg/dL/h into the blood, and the width in hours. */
const MEALS = [
  { at: 7.6, peak: 62, sigma: 0.72 },
  { at: 14.2, peak: 58, sigma: 0.55 },
  { at: 19.7, peak: 66, sigma: 0.55 },
];
/**
 * Cricket: two hours of muscle work. The liver pushes more while the muscles
 * burn (adrenaline and glucagon, both real), and the muscles take their fuel
 * from the blood faster than at rest, insulin or not.
 */
const CRICKET = { from: 16.5, to: 18.5, hard: 17.4, hardG: 2.7, easyG: 0.9 };

/** The day in five parts; the last one is the night the pancreas holds alone. */
export const PARTS = [
  { key: 'breakfast', name: 'breakfast', from: 7, to: 11, note: 'the line climbs', col: 's2' },
  { key: 'midmorning', name: 'mid-morning', from: 11, to: 14, note: 'nothing eaten', col: 's1' },
  { key: 'cricket', name: 'cricket', from: 16, to: 18.5, note: 'muscle burns it', col: 's8' },
  { key: 'evening', name: 'evening', from: 19, to: 22, note: 'in the band?', col: 's5' },
  { key: 'night', name: 'overnight', from: 22, to: 24, note: 'the pancreas alone', col: 's7' },
];

// -- The day model -----------------------------------------------------------

/**
 * A whole day of blood glucose. Glucose is accounted for in grams: what the
 * meals put in, what the body burned, what the liver banks and what the muscle
 * and fat took. blood + liver + muscle + spent - fed never moves from its
 * first value, so nothing is conjured or lost.
 *
 * brk: 'none' | 'noinsulin' (the pancreas makes none) | 'blind' (the cell
 * walls ignore the hormone that is there).
 */
export class Day {
  constructor() { this.reset(0); }

  reset(part, o = {}) {
    this.part = part;
    this.brk = o.brk ?? 'none';
    this.auto = !!o.auto;
    this.g = SETPOINT;
    this.liver = LIVER_START;
    this.muscle = 7;
    this.spent = 0;
    this.fed = 0;
    this.hour = DAY_START;
    this.A = 0;
    this.B = 0;
    this.running = false;
    this.runT = 0;
    this.usedA = false;
    this.usedB = false;
    this.toHour = PARTS[part].to;
    this.trace = [[DAY_START, SETPOINT]];
    this.partOk = [null, null, null, null, null];
    this.low = SETPOINT;
    this.high = SETPOINT;
    this.done = false;
    this.hand = false;
    this.handT = 0;
    this.seen = [];          // the breaks that have been run, for the what-if
    this.swept = 0;
    // Everything before this beat is the day the pancreas held on its own, so
    // a beat mounted on its own (a resumed lesson) still shows a whole morning.
    for (let p = 0; p < part; p++) this._sweep(this.hour, PARTS[p].to, p);
    if (this.hour < PARTS[part].from - 1e-9) this._sweep(this.hour, PARTS[part].from, -1);
    this.A = 0;
    this.B = 0;
    this.g = clamp(this.g, 20, 200);
    this.low = this.g;
    this.high = this.g;
    return this;
  }

  /** Fast-forward with the pancreas driving, recording the trace. */
  _sweep(from, to, p) {
    if (to - from < 1e-9) return this;
    this.low = this.g;
    this.high = this.g;
    let h = from;
    while (h < to - 1e-9) {
      this.A = this.pancreasA();
      this.B = this.pancreasB();
      const step = Math.min(0.05, to - h);
      this._advance(step, h);
      h += step;
      this._push();
    }
    if (p >= 0) this.partOk[p] = this.low >= BAND_LO && this.high <= BAND_HI;
    return this;
  }

  /** The pancreas, as the lesson says: each hormone in proportion to the error. */
  pancreasA() { return clamp01((SETPOINT - this.g) / 25) * 0.9; }
  pancreasB() { return clamp01((this.g - SETPOINT) / 45) * 0.9; }

  /** Grams of glucose a meal is putting into the blood at hour h. */
  food(h) {
    let v = 0;
    for (const m of MEALS) {
      const d = (h - m.at) / m.sigma;
      v += m.peak * TO_G * Math.exp(-0.5 * d * d);
    }
    return v;
  }
  /** Grams of extra use an activity is taking at hour h. */
  work(h) {
    if (h < CRICKET.from || h > CRICKET.to) return 0;
    return h < CRICKET.hard ? CRICKET.hardG : CRICKET.easyG;
  }

  _advance(dh, atHour = null) {
    let left = dh;
    while (left > 1e-9) {
      const s = Math.min(left, 0.02);
      this._tick(s, atHour == null ? null : atHour + (dh - left));
      left -= s;
    }
  }

  _tick(dh, atHour) {
    const h = atHour == null ? this.hour : atHour;
    const g = this.g;
    // What the cell walls actually hear, once a break is in the way.
    const B = this.brk === 'noinsulin' ? 0 : this.brk === 'blind' ? this.B * 0.15 : this.B;
    // Insulin clears the surplus above where the line rests, and tells the
    // liver to stop putting out while it does. Glucagon does the reverse below.
    const clrGph = K_INS * B * Math.max(0, g - SETPOINT) * TO_G;
    const gluGph = K_GLU * this.A * Math.max(0, SETPOINT - g) * TO_G;
    const workG = this.work(h);
    const outGph = Math.max(0.1 * BASAL_G,
      BASAL_G * LIVER_IDLE - LIVER_STOP * clrGph + gluGph + WORK_CATCH * workG);
    const relG = Math.min(outGph * dh, this.liver);
    this.liver -= relG;
    this.g += relG / TO_G;
    // Muscle and fat take the surplus in; the liver banks its share of it.
    const clrG = clrGph * dh;
    const putL = Math.min(clrG * LIVER_SHARE, Math.max(0, LIVER_CAP - this.liver));
    const putM = Math.min(clrG * (1 - LIVER_SHARE), Math.max(0, MUSCLE_CAP - this.muscle));
    this.liver += putL;
    this.muscle += putM;
    this.spent += clrG - putL - putM;
    this.g -= clrG / TO_G;
    // The body's own use, and the day's work on top of it.
    const use = (BASAL_G + workG) * dh;
    this.spent += use;
    this.g -= use / TO_G;
    // The meals.
    const food = this.food(h) * dh;
    this.fed += food;
    this.g += food / TO_G;
    if (this.g < 20) { this.spent += (20 - this.g) * TO_G; this.g = 20; }   // the floor of what a meter reads
    if (this.g < this.low) this.low = this.g;
    if (this.g > this.high) this.high = this.g;
    this.hour += dh;
  }

  _push() { this.trace.push([this.hour, this.g]); }

  /** Start a live run to `toHour` (default: the end of this part). */
  run(toHour) {
    if (this.running) return this;
    this.toHour = toHour == null ? PARTS[this.part].to : toHour;
    this.running = true;
    this.runT = 0;
    this.done = false;
    this.usedA = false;
    this.usedB = false;
    this.low = this.g;
    this.high = this.g;
    this.nextPush = Math.floor(this.hour / 0.05 + 1.5) * 0.05;
    this._push();
    return this;
  }

  /** The evening is done: the knobs swing to wherever the gland would put them. */
  handOver() {
    if (this.running) return this;
    this.part = 4;
    this.hand = true;
    this.handT = 0;
    this._a0 = this.A;
    this._b0 = this.B;
    return this.run(PARTS[4].to);
  }

  step(d) {
    if (this.hand && this.handT < 1) this.handT = Math.min(1, this.handT + d / 1.2);
    if (this.auto) {
      this.A = this.pancreasA();
      this.B = this.pancreasB();
    } else if (this.hand) {
      const aT = this.pancreasA(), bT = this.pancreasB();
      if (this.handT < 1) {
        const u = outBack(this.handT);
        this.A = clamp01(lerp(this._a0, aT, u));
        this.B = clamp01(lerp(this._b0, bT, u));
      } else {
        this.A = aT;
        this.B = bT;
      }
    }
    if (this.B > 0.03) this.usedB = true;
    if (this.A > 0.03) this.usedA = true;
    if (!this.running) return;
    this.runT += d;
    this._advance(d / HOUR_S);
    while (this.hour >= this.nextPush - 1e-9) { this._push(); this.nextPush += 0.05; }
    if (this.hour >= this.toHour - 1e-9) {
      this.hour = this.toHour;
      this._push();
      this.running = false;
      this.done = true;
      this.partOk[this.part] = this.low >= BAND_LO && this.high <= BAND_HI;
      if (this.brk !== 'none' && !this.seen.includes(this.brk)) this.seen.push(this.brk);
    }
  }

  /** True only while something that matters is still moving. */
  get busy() { return this.running || (this.hand && this.handT < 1); }
  /** mg/dL -> grams in the blood. */
  get bloodG() { return this.g * TO_G; }
  /** Everything the model has, added up: it must not move. */
  balance() { return this.bloodG + this.liver + this.muscle + this.spent - this.fed; }
  /** How far out of the band the line went, mg/dL (0 when it stayed in). */
  get offBy() {
    if (this.low < BAND_LO) return Math.round(BAND_LO - this.low);
    if (this.high > BAND_HI) return Math.round(this.high - BAND_HI);
    return 0;
  }
  get inBand() { return this.low >= BAND_LO && this.high <= BAND_HI; }
}

// -- The explain model: the two clusters -------------------------------------

/** A release, drawn as a function of progress: nothing is stored but `p`. */
export const RELEASE_S = 3.4;

/**
 * The pancreas scene: two clusters, the hormone each one lets out, the cells it
 * lands on, and the line. Everything is a pure function of p, so a run always
 * ends and always ends in the same place.
 */
export class Gland {
  constructor() { this.reset(0, 'insulin'); }

  /** Where the line sits when each paragraph's moment begins, mg/dL. */
  static START = [90, 132, 66, 90, 90];

  reset(stage, which) {
    this.stage = stage;
    this.which = which;
    this.g = Gland.START[stage] ?? SETPOINT;
    this.g0 = this.g;
    this.g1 = SETPOINT;
    this.liver = LIVER_START;
    this.inside = 0.3;
    this.carriers = 0;
    this.bound = 0;
    this.insulin = 0;
    this.glucagon = 0;
    this.relay = 0;
    this.p = 0;
    this.running = false;
    this.plays = 0;
    this.rnd = mulberry32(4211);
    this.jitter = Array.from({ length: 26 }, () => this.rnd());
    return this;
  }

  /**
   * Which hormone this beat releases: the paragraph decides on beats 1 and 2,
   * the learner chooses on the two-sided beats.
   */
  get hormone() {
    if (this.stage === 1) return 'insulin';
    if (this.stage === 2) return 'glucagon';
    return this.which;
  }

  /** The line each beat plays: down for insulin, up for glucagon, both for the thermostat. */
  play() {
    const st = this.stage;
    if (st === 0) { this.g0 = SETPOINT; this.g1 = SETPOINT; }
    else if (st === 3 || st === 4) { this.g0 = SETPOINT; this.g1 = SETPOINT; }
    else if (this.hormone === 'insulin') { this.g0 = Gland.START[1]; this.g1 = 82; }
    else { this.g0 = Gland.START[2]; this.g1 = 114; }
    this.g = this.g0;
    this.p = 0;
    this.running = true;
    this.plays++;
    return this;
  }

  /** The line on the two-sided beats: up and down and back, each answering the error. */
  lineAt(p) {
    if (this.stage === 3 || this.stage === 4) {
      return SETPOINT + 38 * Math.sin(p * Math.PI * 4) * (1 - 0.35 * p);
    }
    return lerp(this.g0, this.g1, clamp01(p));
  }

  step(d) {
    if (!this.running) return;          // nothing moves until the learner asks
    const p = (this.p = Math.min(1, this.p + d / RELEASE_S));
    const up = (k, at, len) => clamp01((p - at) / len);
    this.g = this.lineAt(p);
    const err = (this.g - SETPOINT) / 50;
    if (this.stage === 3 || this.stage === 4) {
      this.insulin = clamp01(err) * 0.9 * up(0, 0, 0.12);
      this.glucagon = clamp01(-err) * 0.9 * up(0, 0, 0.12);
    } else if (this.hormone === 'insulin' && this.stage === 1) {
      this.insulin = 0.85 * up(0, 0.02, 0.16);
      this.glucagon = 0;
    } else if (this.hormone === 'glucagon' && this.stage === 2) {
      this.glucagon = 0.85 * up(0, 0.02, 0.16);
      this.insulin = 0;
    } else {
      this.insulin = 0.3 * up(0, 0.1, 0.3);
      this.glucagon = 0.3 * up(0, 0.25, 0.3);
    }
    this.bound = this.stage === 1 ? up(0, 0.42, 0.16) : this.stage === 2 ? up(0, 0.42, 0.16) : up(0, 0.42, 0.2);
    this.relay = this.stage === 1 ? up(0, 0.34, 0.14) : this.stage === 2 ? up(0, 0.34, 0.14) : up(0, 0.36, 0.2);
    this.carriers = (this.stage === 1 ? up(0, 0.5, 0.2) : 0) * this.bound;
    const target = this.stage === 1 ? 0.85 : this.stage === 2 ? 0.3 : 0.5;
    const from = this.stage === 1 ? 0.3 : this.stage === 2 ? 0.55 : 0.4;
    this.inside = lerp(from, target, up(0, 0.62, 0.34));
    this.liver = this.stage === 1
      ? LIVER_START + 16 * up(0, 0.6, 0.4)
      : this.stage === 2 ? LIVER_START - 14 * up(0, 0.6, 0.4) : LIVER_START;
    if (p >= 1) this.running = false;
  }

  get busy() { return this.running; }
}

// -- Sugar, hormones, marks --------------------------------------------------

/** A glucose bead: the sugar as a ring, in the palette's own glucose colour. */
export function drawBead(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.broth;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (o.rot) { ctx.translate(x, y); ctx.rotate(o.rot); ctx.translate(-x, -y); }
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const px = x + Math.cos(a) * r * 0.78, py = y + Math.sin(a) * r * 0.78;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

/** A hormone on the move: a bean with a shine, so it reads as a molecule. */
export function drawHormone(ctx, c, x, y, r, col, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.2, r, r * 0.85, 0, 0, TAU);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.85, 0, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.3, r * 0.32, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.restore();
}

/** A glucose bead travelling along a curve from one place to another. */
export function drawTravel(ctx, c, x1, y1, x2, y2, u, col, r, bend = 0) {
  const p = clamp01(u);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - bend;
  const a = 1 - p;
  const x = a * a * x1 + 2 * a * p * mx + p * p * x2;
  const y = a * a * y1 + 2 * a * p * my + p * p * y2;
  drawHormone(ctx, c, x, y, r, col, { alpha: p < 0.06 || p > 0.96 ? 0.35 : 1 });
  return { x, y };
}

/** Sugar dots streaming into (or out of) a cell, purely from progress. */
export function drawStream(ctx, c, x, y, r, u, dir, n, seed, o = {}) {
  const p = clamp01(u);
  for (let i = 0; i < n; i++) {
    const ph = (seed[i % seed.length] + i * 0.37) % 1;
    const uu = clamp01((p - ph * 0.55) / 0.45);
    if (uu <= 0 || uu >= 1) continue;
    const a = -0.9 + (i / Math.max(1, n - 1)) * 1.8 + (seed[(i + 3) % seed.length] - 0.5) * 0.5;
    const d = r * 1.5;
    const sx = x + Math.cos(a) * d * dir, sy = y + Math.sin(a) * d * dir;
    drawBead(ctx, c, lerp(sx, x + Math.cos(a) * r * 0.45, uu), lerp(sy, y + Math.sin(a) * r * 0.45, uu), 4.2, {
      alpha: Math.sin(uu * Math.PI) * 0.95,
    });
  }
  if (o.face) { /* face drawn by the caller */ }
}

export function crossMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
  ctx.stroke();
  ctx.restore();
}

export function tickMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 0.2, y + r * 0.8);
  ctx.lineTo(x + r, y - r * 0.8);
  ctx.stroke();
  ctx.restore();
}

/** A small face on a body, for the organs. */
function face(ctx, c, x, y, r, mood, col) {
  const ink = darken(col, 0.72);
  for (const s of [-1, 1]) {
    if (mood === 'oops') {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.3 - 4, y - 4); ctx.lineTo(x + s * r * 0.3 + 4, y);
      ctx.moveTo(x + s * r * 0.3 + 4, y - 4); ctx.lineTo(x + s * r * 0.3 - 4, y);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * r * 0.3, y, r * 0.12, r * 0.16);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'oops') ctx.arc(x, y + r * 0.42, r * 0.2, Math.PI * 1.15, Math.PI * 1.85);
  else if (mood === 'strain') ctx.arc(x, y + r * 0.34, r * 0.18, 0.1 * Math.PI, 0.9 * Math.PI);
  else ctx.arc(x, y + r * 0.16, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// -- The apparatus -----------------------------------------------------------

/**
 * The line a real meter reads: the day's trace, the real band behind it, the
 * part of the day being run now, and the dot where the line is.
 * o: { x, y, w, h, day, part, g, t, live, showHours }
 */
export function drawChart(ctx, c, o) {
  const { x, y, w, h } = o;
  const day = o.day;
  const yOf = (v) => y + h - ((clamp(v, V_LO, V_HI) - V_LO) / (V_HI - V_LO)) * h;
  const xOf = (hr) => x + ((hr - DAY_START) / (DAY_END - DAY_START)) * w;
  // the band, opaque so text over it keeps its contrast
  ctx.fillStyle = mix(c.bgSurface, c.good, 0.15);
  ctx.fillRect(x, yOf(BAND_HI), w, yOf(BAND_LO) - yOf(BAND_HI));
  ctx.strokeStyle = alpha(c.good, 0.55);
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(x, yOf(BAND_HI)); ctx.lineTo(x + w, yOf(BAND_HI));
  ctx.moveTo(x, yOf(BAND_LO)); ctx.lineTo(x + w, yOf(BAND_LO));
  ctx.stroke();
  ctx.setLineDash([]);
  // the shape of the day: every part marked, the one in hand lit
  for (let i = 0; i < 4; i++) {
    const p = PARTS[i];
    const p0 = xOf(p.from), p1 = xOf(p.to);
    const now = o.part === i;
    ctx.fillStyle = now ? alpha(c.warning, 0.12) : alpha(c.stroke, 0.14);
    ctx.fillRect(p0, y, p1 - p0, h);
    ctx.strokeStyle = now ? alpha(c.warning, 0.6) : alpha(c.stroke, 0.35);
    ctx.lineWidth = 2;
    ctx.strokeRect(p0, y, p1 - p0, h);
    drawProp(ctx, c, p.key, (p0 + p1) / 2, y + 20, 10, now ? c[p.col] : mix(c.labelMuted, c.bgSurface, 0.42));
  }
  // the trace
  const tr = day ? day.trace : [];
  if (tr.length > 1) {
    ctx.strokeStyle = alpha(c.s1, 0.75);
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    tr.forEach((p, i) => (i ? ctx.lineTo(xOf(p[0]), yOf(p[1])) : ctx.moveTo(xOf(p[0]), yOf(p[1]))));
    ctx.stroke();
    if (o.part != null) {
      const from = PARTS[o.part].from;
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 4;
      ctx.beginPath();
      let started = false;
      for (const p of tr) {
        if (p[0] < from - 1e-9) continue;
        const px = xOf(p[0]), py = yOf(p[1]);
        if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
      }
      if (o.g != null) { ctx.lineTo(xOf(day.hour), yOf(o.g)); }
      ctx.stroke();
    }
  }
  // the dot on the line
  if (o.g != null) {
    const px = xOf(day ? day.hour : DAY_START), py = yOf(o.g);
    ctx.beginPath();
    ctx.arc(px, py + 3, 9, 0, TAU);
    ctx.fillStyle = darken(c.warning, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 2.5, py - 2.5, 3, 0, TAU);
    ctx.fillStyle = lighten(c.warning, 0.6);
    ctx.fill();
  }
  // the scale
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const v of [BAND_LO, BAND_HI]) ctx.fillText(String(v), x - 8, yOf(v));
  const ticks = [[6, '6 am', 'left'], [12, 'noon', 'center'], [18, '6 pm', 'center'], [24, 'midnight', 'right']];
  for (const [hr, text, align] of ticks) {
    ctx.textAlign = align;
    const px = align === 'left' ? xOf(hr) - 2 : align === 'right' ? xOf(hr) + 2 : xOf(hr);
    ctx.fillText(text, px, y + h + 16);
  }
  // the unit sits inside the plot, top left: at x - 8 it hangs off the left edge
  // on the narrower charts, and there is clear space above the band
  ctx.textAlign = 'left';
  ctx.fillStyle = c.labelMuted;
  ctx.fillText('mg/dL', x + 6, y + 14);
}

/** A hormone dial: a knob the learner turns. o: { frac, col, hot, t, tval } */
export function drawDial(ctx, c, x, y, r, o) {
  const frac = clamp01(o.frac ?? 0);
  const col = o.col ?? c.accent;
  // the plate the knob sits on
  ctx.beginPath();
  ctx.arc(x, y, r + 7, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, col, 0.12);
  ctx.fill();
  ctx.strokeStyle = alpha(col, o.hot ? 0.9 : 0.35);
  ctx.lineWidth = o.hot ? 4 : 2.5;
  ctx.stroke();
  // the sweep
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  ctx.beginPath();
  ctx.arc(x, y, r - 4, a0, a1);
  ctx.strokeStyle = alpha(c.labelMuted, 0.55);
  ctx.lineWidth = 3;
  ctx.setLineDash([3, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  const a = a0 + (a1 - a0) * frac;
  ctx.beginPath();
  ctx.arc(x, y, r - 4, a0, Math.max(a0 + 0.01, a));
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.stroke();
  // the knob, with a mark on its rim where the dial is turned to
  ctx.beginPath();
  ctx.arc(x, y + 4, r * 0.56, 0, TAU);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.56, 0, TAU);
  ctx.fillStyle = mix(col, c.bgSurface, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + Math.cos(a) * (r * 0.4), y + Math.sin(a) * (r * 0.4), 4.5, 0, TAU);
  ctx.fillStyle = c.label;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.15, r * 0.09, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // the reading, in the middle of the knob
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 18, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.round(frac * 100)), x, y + 1);
}

/** The meter card: what a real meter would read, in a big number. */
export function drawMeter(ctx, c, x, y, w, h, o) {
  const ok = o.ok;
  drawCard(ctx, c, x, y, w, h, 0.97);
  const cx = x + w / 2;
  pill(ctx, c, ok ? 'in the band' : o.high ? 'too high' : 'too low', cx, y + 19, {
    bg: ok ? c.good : c.bad, size: 14,
  });
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 36, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.round(o.mgdl)), cx, y + 60);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 15);
  ctx.fillText('mg/dL blood glucose', cx, y + 96);
}

/** The liver, with its bank drawn as a gauge inside it. o: { grams, flow, mood } */
export function drawLiver(ctx, c, x, y, s, o = {}) {
  const grams = clamp(o.grams ?? LIVER_START, 0, LIVER_CAP);
  const col = c.s6;
  const shape = (dy, colr) => {
    blob(ctx, x, y + dy, 60, 37, 7, 0.05, 0.6);
    ctx.fillStyle = colr;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 44, y + dy - 10, 24, 17, 0.5, 0, TAU);
    ctx.fillStyle = colr;
    ctx.fill();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.translate(-x, -y);
  shape(5, darken(col, 0.36));
  shape(0, mix(col, c.bgSurface, 0.12));
  ellipse(ctx, x - 30, y - 19, 12, 5, -0.42);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  // the bank gauge, filling from the left
  const gw = 74, gh = 15, gx = x - 37, gy = y + 8;
  rr(ctx, gx, gy, gw, gh, 7.5);
  ctx.fillStyle = mix(col, c.bgDeep, 0.5);
  ctx.fill();
  const fill = (grams / LIVER_CAP) * gw;
  if (fill > 5) {
    rr(ctx, gx + 2.5, gy + 2.5, fill - 5, gh - 5, 5);
    ctx.fillStyle = o.flow > 0 ? c.good : c.warning;
    ctx.fill();
  }
  rr(ctx, gx, gy, gw, gh, 7.5);
  ctx.strokeStyle = alpha(c.label, 0.4);
  ctx.lineWidth = 2;
  ctx.stroke();
  // which way the bank is moving
  if (o.flow) {
    const up = o.flow > 0;
    const ax = gx + gw + 9, ay = gy + gh / 2;
    ctx.beginPath();
    ctx.moveTo(ax, ay + (up ? -6 : 6));
    ctx.lineTo(ax - 5, ay + (up ? 3 : -3));
    ctx.lineTo(ax + 5, ay + (up ? 3 : -3));
    ctx.closePath();
    ctx.fillStyle = up ? c.good : c.warning;
    ctx.fill();
  }
  face(ctx, c, x - 2, y - 18, 14, o.mood ?? 'happy', col);
  ctx.restore();
}

/**
 * A muscle or fat cell: a wall with receptors and carriers, sugar inside, and a
 * face. o: { col, bound, carriers, inside, mood, t, blind }
 */
export function drawTargetCell(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.s4;
  const bound = clamp01(o.bound ?? 0);
  const carriers = clamp01(o.carriers ?? 0);
  const inside = clamp01(o.inside ?? 0.3);
  const mood = o.mood ?? 'happy';
  const t = o.t ?? 0;
  const hCol = o.hormone ?? c.s5;
  // cushion, then body
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.95, 7, 0.04, t * 0.6);
  ctx.fillStyle = mix(col, c.bgSurface, 0.1);
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.42, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  // sugar inside
  const n = 3 + Math.round(inside * 4);
  for (let i = 0; i < n; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawBead(ctx, c, x + (col - 0.5) * r * 0.46 + (row - 0.5) * r * 0.14,
      y - r * 0.2 + row * r * 0.3, r * 0.13, { alpha: 0.55 + 0.45 * inside, rot: 0.3 });
  }
  // the wall
  blob(ctx, x, y, r, r * 0.95, 7, 0.04, t * 0.6);
  ctx.strokeStyle = mix(col, c.glass, 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
  // receptors (notches) with the hormone on some of them
  for (let i = 0; i < 4; i++) {
    const a = -2.55 + i * 0.52 + Math.PI;
    const wx = x + Math.cos(a) * r, wy = y + Math.sin(a) * r * 0.95;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(a);
    rr(ctx, -4.5, -7, 9, 14, 4);
    ctx.fillStyle = mix(c.bgDeep, c.glass, 0.5);
    ctx.fill();
    ctx.restore();
    if (i < Math.round(bound * 4)) {
      drawHormone(ctx, c, wx + Math.cos(a) * 9, wy + Math.sin(a) * 9, r * 0.14, hCol);
    }
  }
  // carriers: doors in the wall
  for (let i = 0; i < 6; i++) {
    const a = -2.9 + i * 0.44;
    const wx = x + Math.cos(a) * r, wy = y + Math.sin(a) * r * 0.95;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(a);
    rr(ctx, -4, -5, 8, 10, 3.5);
    ctx.fillStyle = i < Math.round(carriers * 6) ? c.good : mix(c.bgDeep, c.glass, 0.3);
    ctx.fill();
    ctx.restore();
  }
  face(ctx, c, x, y + r * 0.42, r * 0.5, mood, col);
}

/** The pancreas: two clusters of cells, and what each one is letting out. */
export function drawPancreas(ctx, c, x, y, s, o = {}) {
  const t = o.t ?? 0;
  const ins = clamp01(o.insulin ?? 0);
  const glu = clamp01(o.glucagon ?? 0);
  const col = c.s4;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.translate(-x, -y);
  blob(ctx, x, y + 5, 62, 42, 8, 0.06, t * 0.5);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  blob(ctx, x, y, 62, 42, 8, 0.06, t * 0.5);
  ctx.fillStyle = mix(col, c.bgSurface, 0.16);
  ctx.fill();
  ellipse(ctx, x - 24, y - 18, 13, 6, -0.5);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  ctx.restore();
  return { top: { x: x - 22, y: y - 12 }, bottom: { x: x + 20, y: y + 13 } };
}

/** A cluster of a few cells, glowing by how much hormone it is letting out. */
export function drawCluster(ctx, c, x, y, r, o = {}) {
  const amount = clamp01(o.amount ?? 0);
  const col = o.col ?? c.s5;
  const t = o.t ?? 0;
  const pulse = 1 + 0.07 * Math.sin(t * 6) * amount;
  const cells = [[-0.55, -0.2], [0.1, -0.42], [0.58, 0.05], [-0.15, 0.5]];
  // a nest for the cluster, so the group reads as one island of cells
  ctx.beginPath();
  ctx.arc(x, y + 2, r * 1.62, 0, TAU);
  ctx.fillStyle = alpha(darken(col, 0.55), 0.5);
  ctx.fill();
  for (const [dx, dy] of cells) {
    const cx = x + dx * r * 1.5, cy = y + dy * r * 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy + 3, r * 0.44, 0, TAU);
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.44 * pulse, 0, TAU);
    ctx.fillStyle = mix(col, c.bgSurface, 0.2 - 0.2 * amount);
    ctx.fill();
    ellipse(ctx, cx - r * 0.14, cy - r * 0.15, r * 0.12, r * 0.08, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
  }
  if (amount > 0.05) {
    ctx.beginPath();
    ctx.arc(x, y, r * 1.5 * pulse, 0, TAU);
    ctx.strokeStyle = alpha(col, 0.35 * amount);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

// -- The day's props ---------------------------------------------------------

/** Small icons for the record rows: a paratha, a clock, a bat, a plate, a moon. */
export function drawProp(ctx, c, key, x, y, r, col) {
  ctx.save();
  ctx.fillStyle = col;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  if (key === 'breakfast' || key === 'evening') {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = mix(col, c.bgSurface, 0.15);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = 0.6 + i * 2.1;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46, r * 0.24, 0, TAU);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
    }
  } else if (key === 'midmorning') {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = mix(col, c.bgSurface, 0.15);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + r * 0.5, y - r * 0.45);
    ctx.stroke();
  } else if (key === 'cricket') {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y + r * 0.8);
    ctx.lineTo(x + r * 0.55, y - r * 0.8);
    ctx.lineTo(x + r * 0.8, y - r * 0.55);
    ctx.lineTo(x - r * 0.45, y + r);
    ctx.closePath();
    ctx.fillStyle = mix(col, c.bgSurface, 0.15);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = mix(col, c.bgSurface, 0.15);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + r * 0.28, y - r * 0.28, r * 0.75, 0.6, 4.2);
    ctx.fillStyle = mix(c.bgSurface, col, 0.55);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The running record: one row per part of the day, with a tick, a cross or a
 * dot. rows: [{ key, name, state }] with state 'todo' | 'now' | 'ok' | 'out'.
 */
export function drawDayRows(ctx, c, x, y, w, h, rows) {
  drawCard(ctx, c, x, y, w, h, 0.97);
  const rh = (h - 12) / rows.length;
  rows.forEach((row, i) => {
    const cy = y + 6 + rh * (i + 0.5);
    const col = row.state === 'ok' ? c.good : row.state === 'out' ? c.bad : row.state === 'now' ? c.warning : c.labelMuted;
    drawProp(ctx, c, row.key, x + 20, cy, 9, col);
    ctx.fillStyle = row.state === 'todo' ? c.labelMuted : c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(row.name, x + 38, cy);
    if (row.state === 'ok') tickMark(ctx, x + w - 18, cy, 7, c.good);
    else if (row.state === 'out') crossMark(ctx, x + w - 18, cy, 6, c.bad);
    else {
      ctx.beginPath();
      ctx.arc(x + w - 18, cy, row.state === 'now' ? 6 : 4, 0, TAU);
      ctx.fillStyle = col;
      ctx.fill();
    }
  });
}

/** A flat bench to stand the apparatus on. */
export function drawBench(ctx, c, x, y, w, h, tint) {
  rr(ctx, x, y + 5, w, h, 16);
  ctx.fillStyle = darken(mix(c.bgSurface, tint ?? c.wood, 0.2), 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = mix(c.bgSurface, tint ?? c.wood, 0.14);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 18, y + h - 14);
  ctx.lineTo(x + w - 18, y + h - 14);
  ctx.strokeStyle = alpha(c.wood, 0.28);
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

export { clamp, clamp01 };
