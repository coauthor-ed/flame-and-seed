/**
 * SprintKit - the shared world of the SprintMarathon family (L05-08-03, V.8
 * "Sprint or marathon"): a runner's leg muscle drawn as one box with two
 * pipelines in it, a race the learner runs, and the read-outs the slide asks
 * for. No scene class lives here.
 *
 * The two pipelines (the lesson's own words, V.5):
 *   SHORT  glycolysis + fermentation. 10 steps, 2 coins per glucose, needs no
 *          oxygen, very fast, capped by the muscle's sugar store and by lactate.
 *   LONG   through the powerhouse. Many more steps, 30 coins per glucose, needs
 *          oxygen at the bottom of every staircase, capped by how fast the
 *          blood can bring oxygen - which is how fast you breathe and pump.
 *
 * Model numbers (the scene's own; the 30 : 2 and the 15x are the slide's):
 *   SHORT_STEPS 10     LONG_STEPS 40      rungs drawn per lane, not a quoted
 *                                           step count: glycolysis really is ten
 *                                           reactions and the short lane says so,
 *                                           but no accepted count exists for the
 *                                           whole oxidative route, so the long
 *                                           lane is drawn simply longer and finer
 *   SHORT_COINS  2     LONG_COINS  30     coins per glucose
 *   ANA_RATE  14.0 coins/s at full short pipeline, drawing 7.0 glucose/s
 *   AER_RATE   8.0 coins/s at full long pipeline (blood-limited), 0.27 glucose/s
 *   AER_UNL   10.4 coins/s when oxygen is never short: enzyme-limited, and
 *             still slower than 14.0, which is the what-if's whole point
 *   AER_RAMP   8.0 s for the blood to bring the oxygen supply up
 *   BANK     120      sugar-store units in the muscle (a scene's own unit)
 *   lactate: 1 unit per 14 anaerobic coins, 1 unit cleared per 16 aerobic
 *             coins, ceiling 20 - past it the short pipeline stops
 *   events: 100 m  demand 15.0 coins/s (reference 10 s)
 *           400 m  demand 11.5 coins/s (reference 45 s)
 *           10 km  demand  7.9 coins/s (reference 3000 s = 50 min)
 *   The best mix is 0% long for 100 m, 70% long for 400 m, 100% long for
 *   10 km: sprint on the short pipeline, a long run on the long one, and the
 *   middle distance on a mix - exactly what the slide claims.
 *
 * Every race is planned in full before it is drawn and then played back over
 * RUN_S seconds, so a run always ends, the read-outs are exact, and the loop
 * can park.
 */
import {
  W, H, rr, ellipse, stadium, blob, pill, popAt, font, mix, lighten, darken, alpha,
  drawCard, drawCardBox, drawCoin, drawGlucose, drawWall, drawShelf, leader, outBack,
} from '../shared/WaterKit.js';
import { drawCO2 } from '../L05-07-01/MitoKit.js';
import { drawKabir } from '../shared/CastKit.js';

const TAU = Math.PI * 2;
const DEG = String.fromCharCode(0xb0);   // the font has no escape for the degree sign
const DOT = String.fromCharCode(0x00b7);  // middle dot
const ARROW = String.fromCharCode(0x2192);

// -- The model numbers -------------------------------------------------------------

// Drawn rungs per lane, not a quoted step count. The short lane's ten is real
// (glycolysis is ten reactions) and is printed; the long lane's forty is only
// "longer and finer", because no accepted count covers the whole oxidative
// route, the electron transport chain included. The lane chips below say so.
export const SHORT_STEPS = 10;
export const LONG_STEPS = 40;
export const SHORT_COINS = 2;
export const LONG_COINS = 30;
export const GLUCOSE_RATIO = LONG_COINS / SHORT_COINS;   // 15: fifteen times more per coin
export const ANA_RATE = 14.0;
export const ANA_G = 7.0;
export const AER_RATE = 8.0;
export const AER_UNL = 10.4;
export const AER_RAMP = 8.0;
export const BANK = 120;
export const LACT_PER = 14;
export const LACT_MAX = 20;
export const LACT_CLEAR = 16;
export const RUN_S = 5.5;          // every race lasts this long on screen
export const WIN_TOL = 1.02;       // within 2% of the best counts as found

export const EVENTS = {
  sprint: { key: 'sprint', label: '100 m', dist: 100, ref: 10, vmax: 10.0, demand: 15.0 },
  mid: { key: 'mid', label: '400 m', dist: 400, ref: 45, vmax: 8.89, demand: 11.5 },
  long: { key: 'long', label: '10 km', dist: 10000, ref: 3000, vmax: 3.33, demand: 7.9 },
};
export const EVENT_ORDER = ['sprint', 'mid', 'long'];

/** "all short" / "70% long" / "all long" - short chips, never a sentence. */
export function mixLabel(mix) {
  const pct = Math.round(mix * 100);
  if (pct <= 2) return 'all short';
  if (pct >= 98) return 'all long';
  return `${pct}% long`;
}
export function paceLabel(mix) {
  const pct = Math.round(mix * 100);
  if (pct <= 2) return 'fermentation only';
  if (pct >= 98) return 'powerhouse only';
  return `${pct}% powerhouse`;
}
/** Race time in the units the learner reads: seconds under a minute, then m:ss. */
export function timeLabel(t) {
  if (t < 60) return `${t.toFixed(1)} s`;
  const m = Math.floor(t / 60);
  return `${m} min ${Math.round(t - m * 60)} s`;
}
export function timeShort(t) {
  if (t < 60) return `${t.toFixed(1)} s`;
  const m = Math.floor(t / 60);
  return `${m}:${String(Math.round(t - m * 60)).padStart(2, '0')}`;
}
/** The stall messages the muscle can give, in the learner's words. */
export const STALL = {
  sugar: 'sugar store: empty',
  lactate: 'lactate: full',
  clock: 'the clock ran out',
  none: 'finished',
};

// -- Layout -------------------------------------------------------------------------

export const BOX = { x: 16, y: 40, w: 380, h: 218 };
export const CARD = { x: 408, y: 40, w: 256, h: 218 };
export const TRACK = { x: 16, y: 262, w: 648, h: 138 };
export const REC = { x: 16, y: 410, w: 648, h: 106 };

export const SHORT_Y = 112;     // the short pipeline's wheels: one row of ten
export const LONG_Y = 178;      // the long pipeline's wheels: two rows of twenty
export const LANE_X0 = 104;
export const LANE_X1 = 300;
export const COIN_X = 340;      // where the coins pile up

// -- The race ------------------------------------------------------------------------

/**
 * One race, planned in full and then played back.
 *   phase  'idle' | 'run' | 'done'
 *   start()  plans the race (deterministic, no randomness anywhere)
 *   step(d)  plays it back over RUN_S seconds; returns 'done' on the last frame
 *   frame()  the state at the current point in the playback
 */
export class Race {
  constructor() { this.reset('sprint', 0, 'real'); }

  reset(evKey = 'sprint', mix = 0, world = 'real') {
    this.evKey = evKey;
    this.ev = EVENTS[evKey] || EVENTS.sprint;
    this.mix = Math.max(0, Math.min(1, mix));
    this.world = world === 'free' ? 'free' : 'real';
    this.phase = 'idle';
    this.t = 0;               // seconds of wall time in this phase
    this.u = 0;               // 0..1 through the playback
    this.keys = null;
    this.result = null;
    return this;
  }

  get aerCap() { return this.world === 'free' ? AER_UNL : AER_RATE; }
  get busy() { return this.phase === 'run'; }
  get done() { return this.phase === 'done'; }
  /** How much faster than life the race on screen is: 2x for 100 m, 550x for 10 km. */
  get speedup() { return this.result ? this.result.t / RUN_S : 0; }

  /** The whole race, integrated once. Keyframes, plus the numbers the card wants. */
  plan() {
    const ev = this.ev;
    const m = this.mix;
    const cap = this.aerCap;
    const keys = [];
    let t = 0, d = 0, bank = BANK, lact = 0, shortOn = true, low = 0;
    let coins = 0, glc = 0, peakLact = 0, cause = '';
    const fine = Math.min(0.05, ev.ref / 400);
    let i = 0;
    while (t < ev.ref * 8 + 240) {
      if (shortOn && (bank <= 0 || lact >= LACT_MAX)) {
        shortOn = false;
        cause = bank <= 0 ? 'sugar' : 'lactate';
      }
      const ana = shortOn ? (1 - m) * ANA_RATE : 0;
      const aer = m * cap * Math.min(1, t / AER_RAMP);
      const supply = ana + aer;
      const v = ev.vmax * Math.min(1, supply / ev.demand);
      const dt = t < 70 ? fine : Math.max(fine, 1.0);
      d += v * dt;
      t += dt;
      coins += supply * dt;
      glc += (ana / SHORT_COINS + aer / LONG_COINS) * dt;
      if (shortOn) bank -= (1 - m) * ANA_G * dt;
      lact = Math.max(0, Math.min(LACT_MAX, lact + (ana / LACT_PER - aer / LACT_CLEAR) * dt));
      peakLact = Math.max(peakLact, lact);
      if (i++ % 3 === 0 || d >= ev.dist) {
        keys.push({ t, d, bank: Math.max(0, bank), lact, ana, aer, supply, coins, glc });
      }
      if (d >= ev.dist) { cause = ''; break; }
      if (supply < ev.demand * 0.05) { low += dt; if (low > 3) { cause = cause || 'none'; break; } }
      else low = 0;
    }
    if (d < ev.dist && !cause) cause = 'clock';
    this.keys = keys;
    this.result = {
      ok: d >= ev.dist,
      t, coins, glc, peakLact, cause,
      coinS: t > 0 ? coins / t : 0,
      glcS: t > 0 ? glc / t : 0,
      finish: Math.min(d, ev.dist),
    };
    return this.result;
  }

  start() {
    this.plan();
    this.phase = 'run';
    this.t = 0;
    this.u = 0;
    this.final = this.result;      // the plan, kept for the read-outs while it plays
    this.result = null;            // nothing is read out until the race lands
    return this;
  }

  /** d seconds of wall time. Returns 'done' on the frame the race lands. */
  step(d) {
    if (this.phase === 'run') {
      this.t += d;
      this.u = Math.min(1, this.t / RUN_S);
      if (this.u >= 1) {
        this.phase = 'done';
        this.result = this.final;
        return 'done';
      }
    }
    return null;
  }

  /** The state at the current point in the playback. */
  frame() {
    const ks = this.keys;
    if (!ks || !ks.length) return null;
    if (this.phase === 'idle') return ks[0];
    const v = this.u * (ks.length - 1);
    const i = Math.min(ks.length - 2, Math.floor(v));
    const f = v - i;
    const a = ks[i], b = ks[i + 1];
    const L = (p, q) => p + (q - p) * f;
    return {
      t: L(a.t, b.t), d: L(a.d, b.d), bank: L(a.bank, b.bank), lact: L(a.lact, b.lact),
      ana: L(a.ana, b.ana), aer: L(a.aer, b.aer), supply: L(a.supply, b.supply),
      coins: L(a.coins, b.coins), glc: L(a.glc, b.glc),
    };
  }

  /** The last keyframe, for drawing where the race ended. */
  end() { return this.keys && this.keys.length ? this.keys[this.keys.length - 1] : null; }
}

// -- Small shared pieces ---------------------------------------------------------------

/** A face: big eyes with a sparkle, and a mood mouth. */
export function drawMoodFace(ctx, c, x, y, r, mood, t) {
  const ink = darken(c.bgDeep, 0.05);
  const blink = Math.sin(t * 1.4 + x) > 0.95 ? 0.18 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.4, y - r * 0.12, r * 0.26, r * 0.3 * blink);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, x + s * r * 0.4 + r * 0.1, y - r * 0.08, r * 0.13, r * 0.16 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'run') ctx.arc(x, y + r * 0.42, r * 0.26, 0.08 * Math.PI, 0.92 * Math.PI);
  else if (mood === 'tired') ctx.arc(x, y + r * 0.72, r * 0.34, 1.1 * Math.PI, 1.9 * Math.PI);
  else if (mood === 'wow') ctx.arc(x, y + r * 0.44, r * 0.22, 0, Math.PI * 2);
  else ctx.arc(x, y + r * 0.3, r * 0.28, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (mood === 'wow') {
    ellipse(ctx, x - r * 0.7, y + r * 0.2, r * 0.16, r * 0.1);
    ctx.fillStyle = alpha(c.warning, 0.6);
    ctx.fill();
  }
}

/**
 * The runner: baby proportions, a big head with a face, and a stride that only
 * turns while a race is running (p is the model's own phase, not the clock, so
 * the scene comes to rest).
 */
export function drawRunner(ctx, c, x, y, s, p, t, o = {}) {
  const col = o.col || c.s8;
  const skin = lighten(mix(c.flame, c.warning, 0.45), 0.34);
  const legA = Math.sin(p), legB = Math.sin(p + Math.PI);
  const armA = Math.sin(p + Math.PI), armB = Math.sin(p);
  const hipY = y - 34 * s, shY = y - 60 * s, hdY = y - 82 * s;
  const limb = (x0, y0, x1, y1, x2, y2, w, cc) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = darken(cc, 0.32);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = cc;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  // legs, back one first so the near one reads on top
  limb(x, hipY, x + legB * 9 * s, y - 18 * s, x + legB * 15 * s, y, 2.5, darken(col, 0.28));
  limb(x, hipY, x + legA * 9 * s, y - 18 * s, x + legA * 15 * s, y, 2.5, col);
  // arms
  limb(x, shY + 4 * s, x + armB * 10 * s, shY + 15 * s, x + armB * 14 * s, shY + 8 * s, 2, skin);
  limb(x, shY + 4 * s, x + armA * 10 * s, shY + 15 * s, x + armA * 14 * s, shY + 8 * s, 2, lighten(skin, 0.12));
  // torso
  rr(ctx, x - 9 * s, shY, 18 * s, hipY - shY + 6 * s, 8 * s);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  rr(ctx, x - 9 * s, shY - 3 * s, 18 * s, hipY - shY + 6 * s, 8 * s);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 4 * s, shY + 5 * s, 4 * s, 6 * s, -0.3);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // head
  ctx.beginPath();
  ctx.arc(x, hdY + 3 * s, 13 * s, 0, TAU);
  ctx.fillStyle = darken(skin, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, hdY, 13 * s, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  ellipse(ctx, x - 5 * s, hdY - 5 * s, 4.4 * s, 2.6 * s, -0.5);
  ctx.fillStyle = lighten(skin, 0.55);
  ctx.fill();
  drawMoodFace(ctx, c, x, hdY + 1 * s, 12 * s, o.mood || 'run', t);
  if (o.mood === 'tired') {
    for (let k = 0; k < 2; k++) {
      const u = ((t * 0.8 + k * 0.5) % 1);
      ctx.beginPath();
      ctx.arc(x + (k ? 15 : -15) * s, hdY - 14 * s - u * 12 * s, 2.4 * s, 0, TAU);
      ctx.fillStyle = alpha(c.glass, 0.7 * (1 - u));
      ctx.fill();
    }
  }
}

/** One step of a pipeline: a wheel in the lane's colour, with a face when it is big. */
export function drawStep(ctx, c, x, y, r, ang, col, on, t) {
  const body = on ? col : mix(col, c.bgSurface, 0.55);
  ctx.beginPath();
  ctx.arc(x, y + r * 0.22, r, 0, TAU);
  ctx.fillStyle = darken(body, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = body;
  ctx.fill();
  if (r >= 4) {
    ellipse(ctx, x - r * 0.34, y - r * 0.36, r * 0.3, r * 0.17, -0.5);
    ctx.fillStyle = lighten(body, 0.55);
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = darken(body, 0.5);
  ctx.lineWidth = Math.max(2, r * 0.3);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    const a = ang + (k * TAU) / 3;
    ctx.moveTo(x + Math.cos(a) * r * 0.28, y + Math.sin(a) * r * 0.28);
    ctx.lineTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72);
  }
  ctx.stroke();
  ctx.restore();
  if (r >= 8) drawMoodFace(ctx, c, x, y, r * 0.9, on ? 'happy' : 'tired', t);
}

/** A horizontal gauge: a track, a fill, and a threshold tick. */
export function drawGauge(ctx, c, x, y, w, h, k, col, mark = -1, markCol = null) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
  ctx.fill();
  const f = Math.max(0, Math.min(1, k));
  if (f > 0.005) {
    rr(ctx, x, y, Math.max(h, w * f), h, h / 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  if (mark >= 0) {
    const mx = x + w * Math.max(0, Math.min(1, mark));
    ctx.beginPath();
    ctx.moveTo(mx, y - 4);
    ctx.lineTo(mx, y + h + 4);
    ctx.strokeStyle = markCol || c.label;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** Small round tick / cross for a record row. */
export function drawMark(ctx, c, x, y, r, good) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = good ? c.good : mix(c.bgSurface, c.labelMuted, 0.3);
  ctx.fill();
  if (!good) return;
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y + r * 0.05);
  ctx.lineTo(x - r * 0.1, y + r * 0.45);
  ctx.lineTo(x + r * 0.5, y - r * 0.4);
  ctx.stroke();
}

/** A soft accent ring that pulses around the panel a beat is pointing at. */
export function spotlight(ctx, c, x, y, w, h, t) {
  rr(ctx, x - 5, y - 5, w + 10, h + 10, 14);
  ctx.strokeStyle = alpha(c.accent, 0.35 + 0.28 * Math.sin(t * 4));
  ctx.lineWidth = 3;
  ctx.stroke();
}

// -- The muscle box: the two pipelines --------------------------------------------------

/**
 * The leg muscle as a box with the two pipelines drawn in it. o:
 *   k        the Race frame (may be null)
 *   running  a race is on
 *   litShort / litLong  which lane this beat is about
 *   shortOn  the short pipeline still has sugar and lactate room
 *   anim     0..1 for the glucose's position along a lane (idle decoration)
 */
export function drawMuscleBox(ctx, c, t, o = {}) {
  const k = o.k;
  const box = BOX;
  rr(ctx, box.x, box.y + 5, box.w, box.h, 14);
  ctx.fillStyle = darken(c.bgSurface, 0.42);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 14);
  ctx.fillStyle = mix(c.bgSurface, c.meat, 0.16);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  // muscle fibres, drawn as strokes so they never read as a panel
  ctx.save();
  rr(ctx, box.x + 3, box.y + 3, box.w - 6, box.h - 6, 12);
  ctx.clip();
  ctx.strokeStyle = alpha(mix(c.meat, c.bgSurface, 0.5), 0.34);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const y = box.y + 26 + i * 42;
    ctx.beginPath();
    ctx.moveTo(box.x + 10, y);
    ctx.bezierCurveTo(box.x + box.w * 0.3, y - 9, box.x + box.w * 0.7, y + 9, box.x + box.w - 10, y);
    ctx.stroke();
  }
  ctx.restore();

  drawLane(ctx, c, {
    y: SHORT_Y, rows: [[SHORT_Y, 10]], r: 9, col: c.s8, lit: o.litShort,
    name: `short ${DOT} ${SHORT_STEPS} steps`, coins: SHORT_COINS, k,
    running: o.running, shortOn: o.shortOn !== false, anim: o.anim, t, side: 'short',
  });
  // The short lane's chip prints its ten steps, which is real: glycolysis is
  // ten reactions. The long lane's chip prints no count, because no accepted
  // count covers the whole oxidative route, chain included. Its forty rungs
  // are a length, not a figure, and the stairs are drawn longer to say so.
  drawLane(ctx, c, {
    y: LONG_Y, rows: [[LONG_Y, 20], [LONG_Y + 26, 20]], r: 5, col: c.s7, lit: o.litLong,
    name: 'long', coins: LONG_COINS, k,
    running: o.running, shortOn: o.shortOn !== false, anim: o.anim, t, side: 'long',
  });

  // the sugar store and the lactate, along the bottom of the box
  pill(ctx, c, 'sugar store', 28, 210, { bg: c.broth, size: 14, align: 'left' });
  drawGauge(ctx, c, 28, 224, 168, 12, k ? k.bank / BANK : 1, c.broth);
  pill(ctx, c, 'lactate', 388, 210, { bg: c.s4, size: 14, align: 'right' });
  drawGauge(ctx, c, 216, 224, 172, 12, k ? k.lact / LACT_MAX : 0, c.s4, 1, c.bad);
}

/** One pipeline: a chute, its steps, the glucose walking it, and the coins it makes. */
export function drawLane(ctx, c, o) {
  const { rows, r, col, lit, name, coins, k, running, shortOn, anim, t, side } = o;
  const span = LANE_X1 - LANE_X0;
  const on = lit ? 1 : 0.5;
  const rate = side === 'short' ? ANA_RATE : (o.aerCap || AER_RATE);
  const feed = k ? (side === 'short' ? k.ana : k.aer) / rate : 0;
  const live = running && k;

  ctx.save();
  ctx.globalAlpha *= on;
  // the chutes, one per row
  for (const [ry] of rows) {
    ctx.beginPath();
    ctx.moveTo(LANE_X0 - 12, ry + r + 7);
    ctx.lineTo(LANE_X1 + 14, ry + r + 7);
    ctx.strokeStyle = darken(col, 0.45);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = mix(col, c.bgSurface, 0.35);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  // the steps: ten fat wheels in one row, forty small wheels in two
  for (const [ry, per] of rows) {
    const dx = span / per;
    for (let i = 0; i < per; i++) {
      const x = LANE_X0 + (i + 0.5) * dx;
      drawStep(ctx, c, x, ry, r, live ? t * 2.4 * (i % 2 ? -1 : 1) : 0, col, on, t);
    }
  }
  // the glucose, walking the first chute while a race runs
  const gx = LANE_X0 - 22 + (span - 4) * Math.max(0, Math.min(1, feed));
  if (lit && (live ? feed > 0.02 : anim != null)) {
    drawGlucose(ctx, c, gx, rows[0][0], false, { alpha: on });
  }
  ctx.restore();

  pill(ctx, c, name, 28, rows[0][0] - 24, { bg: lit ? col : mix(col, c.bgSurface, 0.25), size: 14, align: 'left' });
  pill(ctx, c, `${coins} coins`, 388, rows[0][0] - 24, { bg: c.warning, size: 14, align: 'right' });
  if (!lit) return;

  // the coins: a pile that grows with what this lane has made so far
  const tot = k ? k.ana + k.aer : 0;
  const got = k && tot > 0.001 ? k.coins * ((side === 'short' ? k.ana : k.aer) / tot) : 0;
  const pile = Math.min(4, Math.floor(got / 16));
  const py = rows[rows.length - 1][0];
  for (let i = 0; i < pile; i++) {
    drawCoin(ctx, c, COIN_X + 6, py + 40 - i * 13, 6.4, false);
  }

  if (side === 'long') {
    // oxygen in from the blood below, carbon dioxide out of the top
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.4 + i / 5) % 1;
      ctx.beginPath();
      ctx.arc(LANE_X0 + 16 + u * (span - 24), rows[1][0] + r + 18 - u * 22, 3.6, 0, TAU);
      ctx.fillStyle = alpha(c.water, 0.9 * (1 - u * 0.4));
      ctx.fill();
    }
    if (k && k.aer > 0.5) drawCO2(ctx, c, LANE_X1 + 22, rows[rows.length - 1][0] + 2, 0.6, { t });
  } else {
    // lactate dripping into the muscle while the short pipeline runs
    const u = (t * 0.5) % 1;
    ctx.beginPath();
    ctx.arc(LANE_X1 + 26, rows[0][0] + 12 + u * 18, 3.4, 0, TAU);
    ctx.fillStyle = alpha(c.s4, 0.9 * (1 - u));
    ctx.fill();
    if (shortOn === false && k && k.ana <= 0) pill(ctx, c, 'stopped', 260, rows[0][0] + 34, { bg: c.bad, size: 14 });
  }
}

// -- The read-out card -------------------------------------------------------------------

/**
 * The five numbers the slide names: coins per second, glucose per second, lactate,
 * oxygen available, and the time. A null value draws a dash, so nothing ticks
 * under the learner's eyes while a race is running.
 */
export function drawReadout(ctx, c, o = {}) {
  const { x, y, w, h } = CARD;
  drawCardBox(ctx, c, x, y, w, h);
  pill(ctx, c, o.event || 'this race', x + 12, y + 20, { bg: c.s5, size: 14, align: 'left' });
  if (o.mix) pill(ctx, c, o.mix, x + w - 12, y + 20, { bg: c.s6, size: 14, align: 'right' });

  const big = o.time;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (big == null) {
    rr(ctx, x + 58, y + 48, w - 116, 26, 8);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.4);
    ctx.fill();
  } else {
    ctx.fillStyle = o.ran ? c.good : c.bad;
    ctx.font = font(c, 800, 32, true);
    ctx.fillText(big, x + w / 2, y + 62);
  }

  const row = (ry, label, value, col, size = 21) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText(label, x + 14, ry);
    if (value == null) {
      rr(ctx, x + w - 88, ry - 4, 74, 8, 4);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.35);
      ctx.fill();
    } else {
      ctx.textAlign = 'right';
      ctx.fillStyle = col;
      ctx.font = font(c, 800, size, true);
      ctx.fillText(value, x + w - 14, ry + 1);
    }
  };
  row(y + 100, 'coins/s', o.coinS == null ? null : o.coinS.toFixed(1), c.warning);
  row(y + 130, 'glucose/s', o.glcS == null ? null : o.glcS.toFixed(2), c.broth);
  row(y + 160, 'coins so far', o.coins == null ? null : String(Math.round(o.coins)), c.warning);
  const free = o.world === 'free';
  ctx.textAlign = 'left';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.fillText('oxygen', x + 14, y + 192);
  ctx.textAlign = 'right';
  ctx.fillStyle = free ? c.accent : c.water;
  ctx.font = font(c, 800, 14);
  ctx.fillText(free ? 'never short' : 'with the blood', x + w - 14, y + 192);
  drawGauge(ctx, c, x + 14, y + 202, w - 28, 11,
    (o.oxygen == null ? (free ? AER_UNL : AER_RATE) : o.oxygen) / AER_UNL,
    free ? c.accent : c.water);
}

// -- The track -----------------------------------------------------------------------------

/** The lane, its posts and its flag, and the runner at u of the way. */
export function drawTrack(ctx, c, o = {}) {
  const { x, y, w, h } = TRACK;
  drawCard(ctx, c, x, y, w, h);
  const ly = y + 88;
  rr(ctx, x + 28, ly, w - 56, 30, 15);
  ctx.fillStyle = mix(c.bgSurface, c.s3, 0.3);
  ctx.fill();
  ctx.strokeStyle = alpha(lighten(c.s3, 0.3), 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 1; i < 4; i++) {
    const lx = x + 28 + ((w - 56) * i) / 4;
    ctx.moveTo(lx, ly + 4);
    ctx.lineTo(lx, ly + 26);
  }
  ctx.stroke();
  // start post and finish flag
  ctx.beginPath();
  ctx.arc(x + 30, ly - 6, 5, 0, TAU);
  ctx.fillStyle = c.wood;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w - 30, ly - 30);
  ctx.lineTo(x + w - 30, ly + 2);
  ctx.strokeStyle = c.label;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + w - 30, ly - 30);
  ctx.quadraticCurveTo(x + w - 14, ly - 34, x + w - 8, ly - 24);
  ctx.lineTo(x + w - 14, ly - 14);
  ctx.quadraticCurveTo(x + w - 24, ly - 18, x + w - 30, ly - 16);
  ctx.closePath();
  ctx.fillStyle = o.finished ? c.good : c.warning;
  ctx.fill();

  const u = Math.max(0, Math.min(1, o.u || 0));
  const rx = x + 52 + (w - 104) * u;
  drawRunner(ctx, c, rx, ly + 4, 0.72, o.stride || 0, o.t || 0, { mood: o.mood || 'run' });
}

// -- The record of every race ----------------------------------------------------------------

/**
 * One row per event: the fastest time found so far and the mix that got it.
 * log: { sprint: { t, mix, won } | null, ... }
 */
export function drawRecords(ctx, c, log, o = {}) {
  const { x, y, w, h } = REC;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'your records', x + 12, y + 18, { bg: c.s4, size: 14, align: 'left' });
  pill(ctx, c, 'mix that got it', x + 176, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
  pill(ctx, c, 'fastest time', x + w - 12, y + 18, { bg: c.labelMuted, size: 14, align: 'right' });
  EVENT_ORDER.forEach((key, i) => {
    const ry = y + 46 + i * 22;
    const ev = EVENTS[key];
    const r = log[key];
    const live = !!o.highlight && o.highlight === key;
    if (live) {
      rr(ctx, x + 6, ry - 11, w - 12, 22, 8);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.16);
      ctx.fill();
    }
    drawMark(ctx, c, x + 20, ry, 6, !!(r && r.won));
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = live || r ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText(ev.label, x + 34, ry);
    if (r) {
      ctx.fillStyle = r.won ? c.good : c.labelMuted;
      ctx.fillText(mixLabel(r.mix), x + 176, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = r.won ? c.good : c.label;
      ctx.font = font(c, 800, 20, true);
      ctx.fillText(timeShort(r.t), x + w - 14, ry + 1);
    } else {
      rr(ctx, x + 176, ry - 4, 62, 8, 4);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.3);
      ctx.fill();
      rr(ctx, x + w - 78, ry - 4, 64, 8, 4);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.3);
      ctx.fill();
    }
  });
}

// -- The best mix per event, computed once -----------------------------------------------------

const bestCache = new Map();

/** The fastest time the model can manage for an event, and the mix that gets it. */
export function bestFor(evKey, world = 'real') {
  const id = `${evKey}:${world}`;
  if (bestCache.has(id)) return bestCache.get(id);
  let best = null;
  for (let pct = 0; pct <= 100; pct += 2) {
    const r = new Race();
    r.reset(evKey, pct / 100, world);
    const res = r.plan();
    if (!res.ok) continue;
    if (!best || res.t < best.t) best = { t: res.t, mix: pct / 100 };
  }
  if (!best) best = { t: Infinity, mix: 1 };
  bestCache.set(id, best);
  return best;
}

export { drawKabir, drawCoin, drawGlucose, drawCardBox, drawCard, pill, popAt, leader, outBack, W, H, font, rr, ellipse, blob, stadium, mix, lighten, darken, alpha, drawWall, drawShelf, DEG, DOT, ARROW };

// -- The seedling and its waterlogged roots (s03's last beat) ---------------------------

/**
 * The lesson's seedling in a pot of soil. o:
 *   flood 0..1  how waterlogged the soil is
 *   drunk 0..1  how much alcohol the roots have made
 *   happy       the face on the leaves
 */
export function drawSeedlingPot(ctx, c, x, base, t, o = {}) {
  const flood = o.flood || 0;
  const drunk = o.drunk || 0;
  const ph = 46, pw = 40;
  const soil = mix(c.waste, c.bgDeep, 0.45);
  // the pot
  const pot = (dy, col) => {
    ctx.beginPath();
    ctx.moveTo(x - pw, base - ph + dy);
    ctx.lineTo(x + pw, base - ph + dy);
    ctx.lineTo(x + pw - 11, base + dy);
    ctx.lineTo(x - pw + 11, base + dy);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  pot(5, darken(c.wood, 0.4));
  pot(0, mix(c.wood, c.flame, 0.35));
  ctx.beginPath();
  ctx.moveTo(x - pw - 5, base - ph);
  ctx.lineTo(x + pw + 5, base - ph);
  ctx.lineTo(x + pw, base - ph + 11);
  ctx.lineTo(x - pw, base - ph + 11);
  ctx.closePath();
  ctx.fillStyle = lighten(c.wood, 0.28);
  ctx.fill();
  // the soil
  rr(ctx, x - pw + 2, base - ph + 2, (pw - 2) * 2, 13, 6);
  ctx.fillStyle = soil;
  ctx.fill();
  // standing water on the soil, when it is waterlogged
  if (flood > 0.05) {
    rr(ctx, x - pw + 3, base - ph + 2 + 9 * (1 - flood), (pw - 3) * 2, 13, 5);
    ctx.fillStyle = mix(c.water, c.bgSurface, 0.15);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.5 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(x - 22 + i * 22, base - ph + 16 - u * 14, 2.2, 0, TAU);
      ctx.fillStyle = alpha(c.glass, 0.8 * (1 - u));
      ctx.fill();
    }
  }
  // the roots, below the soil line
  const root = (dir, len, droop) => {
    const rx = x + dir * len * 0.5;
    const ry = base - ph + 14 + droop * 12;
    ctx.beginPath();
    ctx.moveTo(x, base - ph + 4);
    ctx.quadraticCurveTo(x + dir * len * 0.3, base - ph + 10, rx, ry);
    ctx.strokeStyle = drunk > 0.4 ? mix(c.mold, c.warning, drunk * 0.8) : c.mold;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (drunk > 0.3) {
      // the alcohol the roots made, going up as bubbles
      for (let i = 0; i < 2; i++) {
        const u = ((t * 0.4 + i * 0.5 + dir) % 1);
        ctx.beginPath();
        ctx.arc(rx + Math.sin(u * 6) * 5, ry - u * 26, 2.6 + i, 0, TAU);
        ctx.fillStyle = alpha(c.s5, 0.8 * (1 - u));
        ctx.fill();
      }
    }
  };
  root(-1, 40, 0.3);
  root(1, 34, 0.55);
  if (drunk > 0.4) {
    drawMoodFace(ctx, c, x, base - ph + 26, 13, 'tired', t);
  }
  // the stem and its two leaves
  const topX = x + Math.sin(t * 1.4) * 1.6;
  const topY = base - ph - 54 + drunk * 16;
  ctx.beginPath();
  ctx.moveTo(x, base - ph + 2);
  ctx.quadraticCurveTo(x + 4, base - ph - 30, topX, topY);
  ctx.strokeStyle = darken(c.mold, 0.34);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = c.mold;
  ctx.lineWidth = 4;
  ctx.stroke();
  for (const dir of [-1, 1]) {
    const len = 30;
    const col = mix(c.mold, c.warning, drunk * 0.75);
    ctx.save();
    ctx.translate(topX, topY);
    ctx.rotate(dir * (0.42 + drunk * 0.9));
    blob(ctx, dir * len * 0.5, 4.5, len * 0.56, len * 0.3, 6, 0.05, t * 1.4 + dir * 2);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    blob(ctx, dir * len * 0.5, 0, len * 0.56, len * 0.3, 6, 0.05, t * 1.4 + dir * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(dir * len * 0.08, 0);
    ctx.lineTo(dir * len * 0.92, 0);
    ctx.strokeStyle = darken(col, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  if (o.face !== false) drawMoodFace(ctx, c, topX, topY, 12, drunk > 0.5 ? 'tired' : o.happy ? 'wow' : 'ok', t);
  return { topX, topY, base, ph };
}

/** A pot of batter or dahi: it bubbles when the microbes burn the sugar clean. */
export function drawPot(ctx, c, x, base, t, o = {}) {
  const s = o.s || 1;
  const bubbly = o.bubbly || 0;
  const sour = o.sour || 0;
  const body = o.body || c.broth;
  const ph = 46 * s, pw = 40 * s;
  const pot = (dy, col) => {
    ctx.beginPath();
    ctx.moveTo(x - pw, base - ph + dy);
    ctx.lineTo(x + pw, base - ph + dy);
    ctx.lineTo(x + pw - 11 * s, base + dy);
    ctx.lineTo(x - pw + 11 * s, base + dy);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  pot(5 * s, darken(c.raised, 0.3));
  pot(0, c.raised);
  ctx.beginPath();
  ctx.moveTo(x - pw - 5 * s, base - ph);
  ctx.lineTo(x + pw + 5 * s, base - ph);
  ctx.lineTo(x + pw, base - ph + 11 * s);
  ctx.lineTo(x - pw, base - ph + 11 * s);
  ctx.closePath();
  ctx.fillStyle = lighten(c.raised, 0.3);
  ctx.fill();
  rr(ctx, x - pw + 2 * s, base - ph + 3 * s, (pw - 2 * s) * 2, 14 * s, 6 * s);
  ctx.fillStyle = mix(body, c.bgSurface, sour * 0.25);
  ctx.fill();
  ellipse(ctx, x - pw * 0.4, base - ph + 8 * s, 9 * s, 3.4 * s, -0.2);
  ctx.fillStyle = lighten(body, 0.45);
  ctx.fill();
  const n = Math.round(2 + bubbly * 4);
  for (let i = 0; i < n; i++) {
    const u = (t * 0.45 + i / n) % 1;
    ctx.beginPath();
    ctx.arc(x - pw * 0.6 + (i * 2 * pw * 0.6) / Math.max(1, n - 1) + Math.sin(u * 5) * 3,
      base - ph + 6 * s - u * 20 * s, (2 + i * 0.5) * s, 0, TAU);
    ctx.fillStyle = alpha(bubbly > 0.4 ? c.glass : c.s5, 0.85 * (1 - u * 0.7));
    ctx.fill();
  }
  if (sour > 0.4) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.5 + i / 3) % 1);
      const bx = x - 12 * s + i * 12 * s;
      const by = base - ph - u * 26 * s;
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 5 * s, by - 5 * s, bx, by - 10 * s);
      ctx.quadraticCurveTo(bx - 5 * s, by - 15 * s, bx, by - 20 * s);
    }
    ctx.strokeStyle = alpha(c.s6, 0.8);
    ctx.lineWidth = 3 * s;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.face !== false) drawMoodFace(ctx, c, x, base - ph * 0.5, 15 * s, sour > 0.4 ? 'tired' : bubbly > 0.4 ? 'wow' : 'ok', t);
}
