/**
 * BatterLabKit - Ajji's bowl of idli batter and the microbe inside it, for the
 * L05-08-01 family (BatterLabScene, -labelled, -no-fermentation). Not a scene:
 * nothing here has a setup(), and no class here extends StoryScene.
 *
 * Two models and the art they need:
 *
 *   Ferment   one bowl left overnight. How far the gas, the sourness and the
 *             glucose get in `hours` of wall clock, at a warmth, with or without
 *             salt. Everything it shows is DERIVED from two scalars (h, e), so
 *             a parked loop and a running one hold identical state.
 *
 *   Microbe   one microbe's cytosol: the V.6 ten-step pipeline, run with the
 *             buckets emptied onto pyruvate (handOn), or with nothing to empty
 *             them into, which jams at step six.
 *
 * The pipeline art and the pipeline's own numbers are imported read-only from
 * V.6, so the wheels, the pips, the coins and the sugar pieces here are the same
 * ones the learner met in L05-06:
 *   ../L05-06-04/GlycolysisKit.js  the rail, the wheels, the pips, the coins, the
 *                                 sugar pieces and the Pipeline model
 *   ../L05-06-03/GlycolysisKit.js  the panel and tray furniture, the big reading,
 *                                 and the small bowl of batter
 */
import {
  rr, ellipse, blob, pill, font, mix, alpha, darken, lighten, mulberry32, leader,
} from '../shared/StoryKit.js';
import {
  FILL_WHEEL, STEP_NUM, drawRail, drawWheel, drawStation, drawGlucose, drawTriose,
  drawPyruvate, drawPip, drawPipRack, drawCoin, rrPath, Pipeline,
} from '../L05-06-04/GlycolysisKit.js';
import { drawReading, drawTray, popScale, drawBowl as drawSmallBowl } from '../L05-06-03/GlycolysisKit.js';

// -- The numbers (S11.4) ---------------------------------------------------------

/** Warmth of the bowl. Rate is the scene's own, in ferment-hours per wall hour. */
export const TEMPS = {
  fridge: { label: 'fridge', degC: 4, rate: 0.15, col: 's1' },
  room: { label: 'room', degC: 30, rate: 1.0, col: 's2' },
  warm: { label: 'warm', degC: 38, rate: 1.35, col: 's5' },
};
/** A spoon of salt pulls water out of the microbes by osmosis and slows them. */
export const SALTS = {
  none: { label: 'no salt', rate: 1.0 },
  spoon: { label: 'a spoon of salt', rate: 0.6 },
};
/** The time dial, in hours of wall clock. */
export const HOURS = [5, 10, 14];
/** A run always takes this many seconds on screen, whatever it is doing. */
export const RUN_S = 7.5;
/** The night: set at 9 p.m., wanted at 7 a.m. */
export const NIGHT_H = 10;

/** Ajji's three targets, read off the gauges. */
export const TARGET = {
  // "has doubled" means the batter really is at 2x, which is where the bowl's
  // own scale is marked. riseAt tops out at 2.02, so 2.0 is reachable but only
  // just: a reading of 1.94 beside a 2x mark is not a doubled batter.
  rise: 2.0,
  sourLo: 0.4,      // "pleasantly sour"
  sourHi: 0.85,
  hours: NIGHT_H,   // "ready at seven in the morning"
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
function smooth(u) { const k = clamp01(u); return k * k * (3 - 2 * k); }

/** Batter volume against ferment-hours: flat for half an hour, then 1x -> 2x. */
export function riseAt(e) { return 1 + 1.02 * smooth((e - 0.5) / 7.5); }
/** Sourness against ferment-hours, 0 -> a little over 1 when it is left too long. */
export function sourAt(e) { return 1.05 * smooth((e - 1.2) / 13); }
/** Glucose left in the batter, as a fraction of the start. */
export function glucoseAt(e) { return 1 - 0.72 * smooth((e - 0.4) / 8.6); }

// -- The bowl --------------------------------------------------------------------

/** One bowl of batter, left for a while. See the note at the top: all derived. */
export class Ferment {
  constructor(cfg = {}) { this.configure(cfg); }

  configure(cfg = {}) {
    this.temp = cfg.temp ?? 'room';
    this.salt = cfg.salt ?? 'none';
    this.hours = cfg.hours ?? NIGHT_H;
    this.reset();
  }

  reset() {
    this.h = 0;            // wall-clock hours so far
    this.going = false;
    this.done = false;
  }

  /** Warmth and salt together: ferment-hours earned per wall hour. */
  get rate() { return TEMPS[this.temp].rate * SALTS[this.salt].rate; }
  /** Ferment-hours so far: what the microbes have actually lived through. */
  get e() { return this.h * this.rate; }
  get rise() { return riseAt(this.e); }
  get sour() { return sourAt(this.e); }
  get glucose() { return glucoseAt(this.e); }
  /** How far along the run is, 0..1, on the wall clock. */
  get progress() { return this.hours > 0 ? clamp01(this.h / this.hours) : 1; }
  get busy() { return this.going && this.h < this.hours - 1e-6; }

  /** The three targets, and whether each is met. */
  get met() {
    return {
      doubled: this.rise >= TARGET.rise,
      sour: this.sour >= TARGET.sourLo && this.sour <= TARGET.sourHi,
      ready: this.hours <= TARGET.hours,
    };
  }

  begin() { this.reset(); this.going = true; }
  runToEnd() { this.begin(); let g = 0; while (this.busy && g++ < 4000) this.step(0.02); }
  stop() { this.going = false; }

  step(d) {
    if (!this.busy) return null;
    this.h = Math.min(this.hours, this.h + (d / RUN_S) * this.hours);
    if (!this.busy) { this.done = true; this.going = false; return 'end'; }
    return null;
  }
}

// -- One microbe ----------------------------------------------------------------

/** Seconds one bucket takes to cross to the pyruvate and come back empty. */
export const HAND_S = 0.45;

/**
 * The ten-step pipeline inside one microbe. handOn: the microbes can empty a
 * full bucket onto pyruvate (fermentation). handOn false: nothing empties them,
 * so the pipeline fills its last bucket and jams at step six.
 */
export class Microbe {
  constructor(cfg = {}) {
    this.handOn = cfg.handOn !== false;
    this.buckets = cfg.buckets ?? 8;
    this.feed = cfg.feed ?? 2;
    this.stepS = cfg.stepS ?? 0.45;
    this.inS = cfg.inS ?? 1.4;
    this.pipe = new Pipeline({
      buckets: this.buckets, feed: this.feed, stepS: this.stepS, inS: this.inS,
      start: 4, tillCap: 40, recycle: this.handOn,
    });
    this.reset();
  }

  reset() {
    this.pipe.reset();
    this.hand = 1;        // 0..1 progress of the bucket in flight
    this.flying = false;
    this.emptied = 0;     // buckets handed onto pyruvate
    this.spent = 0;
    this.made = 0;
  }

  begin() { this.pipe.begin(); }
  get busy() { return this.pipe.busy || this.flying; }
  /** Net ATP coins made, which for glycolysis is two a glucose. */
  get net() { return this.made - this.spent; }
  get jamStep() { return this.pipe.jam < 0 ? 0 : this.pipe.jam + 1; }

  advance(d) {
    this.pipe.advance(d);
    for (const ev of this.pipe.events) {
      if (ev.t === 'spend') this.spent += 1;
      else if (ev.t === 'earn') this.made += 1;
      else if (ev.t === 'recycle' && !this.flying) { this.flying = true; this.hand = 0; this.emptied += 1; }
    }
    if (this.flying) {
      this.hand += d / HAND_S;
      if (this.hand >= 1) { this.hand = 1; this.flying = false; }
    }
  }

  runToEnd() {
    this.begin();
    let g = 0;
    while (this.busy && g++ < 4000) this.advance(0.05);
  }
}

// -- Layout ----------------------------------------------------------------------

/** BatterLabScene (observe): the bowl on the left, the cell panel on the right. */
export const LAB = {
  headY: 20,
  hintY: 100,
  hintX: 162,
  shelfY: 350,
  bowl: { x: 30, y: 132, w: 272, h: 218 },   // the batter surface grows up from bowl.y + h
  panel: { x: 316, y: 44, w: 348, h: 300 },
  gaugesY: 362,
  gaugeH: 78,
  gaugeW: 148,
  gaugeX: [16, 178, 340, 502],
  log: { x: 16, y: 452, w: 648, h: 56 },
};

/** The four gauge cards of the observe scene, left to right. */
export const GAUGES = [
  { key: 'gas', label: 'gas', goal: 'doubled' },
  { key: 'sour', label: 'sour', goal: 'pleasantly sour' },
  { key: 'sugar', label: 'glucose', goal: '' },
  { key: 'clock', label: 'clock', goal: 'ready at 7 a.m.' },
];

/** BatterLabScene-labelled (explain): the full ten-wheel rail across the top. */
export const EXPLAIN = {
  headY: 22,
  railY: 106,
  wheelX0: 56,
  wheelDx: 56,
  wheelR: 19,
  handY: 232,
  laneX: [150, 508],
  cardsY: 330,
  cardH: 100,
  cardX: [16, 236, 456],
  cardW: 210,
  chipsY: 452,
  hintY: 486,
  shelfY: 502,
};
/** Centre of wheel i (0..9) on the explain rail. */
export function railX(i) { return EXPLAIN.wheelX0 + i * EXPLAIN.wheelDx; }

/**
 * The full ten-step rail, with the glucose walking it. o: { m, t, plain, blocked }
 * `plain` leaves the number plates off (for a frame the Lens card is about).
 */
export function drawFullRail(ctx, c, o = {}) {
  const m = o.m;
  const t = o.t ?? 0;
  drawRail(ctx, c, EXPLAIN.railY, railX(0) - 20, railX(9) + 20);
  for (let i = 0; i < 10; i++) {
    let state = 'idle';
    if (i === FILL_WHEEL && o.blocked) state = 'blocked';
    else if (m) {
      for (const mote of m.pipe.motes) if (mote.s === i && mote.u > 0.7) state = 'busy';
    }
    drawWheel(ctx, c, railX(i), EXPLAIN.railY, EXPLAIN.wheelR, o.plain ? null : STEP_NUM[i], state, t);
  }
  if (m) {
    for (const mote of m.pipe.motes) {
      const u = Math.min(1, mote.u);
      const x = railX(mote.s) - (1 - u) * 44;
      const bob = Math.sin(t * 3 + mote.ph) * 1.4;
      const y = EXPLAIN.railY + (mote.c === 6 ? bob : (mote.lane === 0 ? -13 : 13) + bob);
      if (mote.c === 6) drawGlucose(ctx, c, x, y, 0.95);
      else drawTriose(ctx, c, x, y, 0.92);
    }
    if (m.pipe.throughPieces > 0) {
      for (let i = 0; i < Math.min(3, m.pipe.throughPieces); i++) {
        drawPyruvate(ctx, c, 640, EXPLAIN.railY + (i - 1) * 0, 0.85, { alpha: 1 - i * 0.3 });
      }
    }
  }
  return { railY: EXPLAIN.railY, fillX: railX(FILL_WHEEL) };
}

/** One gauge card of the observe scene. */
export function gaugeBox(i) {
  return { x: LAB.gaugeX[i], y: LAB.gaugesY, w: LAB.gaugeW, h: LAB.gaugeH };
}

/** What a gauge should read, given a bowl. */
export function gaugeValue(key, f) {
  if (key === 'gas') return `${f.rise.toFixed(2)}x`;
  if (key === 'sour') return `${Math.round(f.sour * 100)}%`;
  return `${Math.round(f.glucose * 100)}%`;
}

/** The chip under a gauge: what Ajji's target says about this reading. */
export function gaugeVerdict(key, f) {
  if (key === 'gas') {
    return f.rise >= TARGET.rise
      ? { ok: true, text: 'has doubled' }
      : { ok: false, text: `${f.rise.toFixed(2)}x, not doubled` };
  }
  if (key === 'sour') {
    if (f.sour < TARGET.sourLo) return { ok: false, text: `${Math.round(f.sour * 100)}%, too little sour` };
    if (f.sour > TARGET.sourHi) return { ok: false, text: `${Math.round(f.sour * 100)}%, too sour` };
    return { ok: true, text: 'pleasantly sour' };
  }
  if (key === 'sugar') return { ok: null, text: 'falling as it ferments' };
  return f.hours <= TARGET.hours
    ? { ok: true, text: 'ready at 7 a.m.' }
    : { ok: false, text: 'still going at 7 a.m.' };
}

/**
 * A tick or a cross drawn as marks beside a chip, never as a glyph: the course
 * font has no tick, and a tofu box in a verdict is worse than no mark at all.
 */
export function verdictPill(ctx, c, text, x, y, ok, o = {}) {
  const bg = ok === true ? c.good : ok === false ? c.warning : c.labelMuted;
  const r = pill(ctx, c, text, x + 13, y, { bg, ...o });
  const mx = r.x0 - 12;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (ok === true) {
    ctx.beginPath();
    ctx.moveTo(mx - 6, y + 1);
    ctx.lineTo(mx - 1.5, y + 5.5);
    ctx.lineTo(mx + 7, y - 5.5);
    ctx.strokeStyle = darken(c.good, 0.4);
    ctx.lineWidth = 4;
    ctx.stroke();
  } else if (ok === false) {
    ctx.beginPath();
    ctx.moveTo(mx - 6, y - 6); ctx.lineTo(mx + 6, y + 6);
    ctx.moveTo(mx + 6, y - 6); ctx.lineTo(mx - 6, y + 6);
    ctx.strokeStyle = darken(c.warning, 0.4);
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.restore();
  return r;
}

/** A clock face with a hand that sweeps from 9 p.m. to the end of the run. */
export function drawClock(ctx, c, x, y, r, u) {
  const face = mix(c.raised, c.label, 0.25);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(face, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = face;
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = alpha(darken(face, 0.5), 0.9);
    ctx.fill();
  }
  // the hand: 9 p.m. at u = 0, the end of the night at u = 1
  const a = -Math.PI / 2 + u * Math.PI * 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = c.s6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.restore();
}

// -- The bowl, drawn --------------------------------------------------------------

const MICROBE_SEED = 20260927;

/**
 * The batter's own colour: pale cream going grey and dull as it sours. Built by
 * LIGHTENING a token rather than mixing toward one, because the two themes
 * invert: a mix toward --sim-label is a dark brown in the light theme.
 */
export function batterCol(c, sour) {
  return mix(lighten(c.s2, 0.58), c.waste, 0.2 * clamp01(sour));
}

/** One bacterium: a rod with a face, swimming in the batter. */
export function drawBacterium(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.mold;
  const lean = Math.sin(t * 1.7 + (o.ph ?? 0)) * 0.5 + (o.spin ?? 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  const w = r * 2.5, h = r * 1.7;
  // cushion
  rr(ctx, -w / 2, -h / 2 + 3.5, w, h, h / 2);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  rr(ctx, -w / 2, -h / 2, w, h, h / 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -w * 0.16, -h * 0.26, w * 0.2, h * 0.16, -0.3);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // eyes
  for (const s of [-1, 1]) {
    ellipse(ctx, s * w * 0.16, -h * 0.05, r * 0.19, r * 0.22);
    ctx.fillStyle = lighten(col, 0.9);
    ctx.fill();
    ellipse(ctx, s * w * 0.16 + r * 0.06, -h * 0.02, r * 0.1, r * 0.12);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  // a mouth that goes flat as the batter sours
  ctx.beginPath();
  const m = o.sour ?? 0;
  if (m > 0.5) { ctx.moveTo(-r * 0.28, h * 0.26); ctx.lineTo(r * 0.28, h * 0.24); }
  else ctx.arc(0, h * 0.12, r * 0.3, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** One yeast: a round bud with a face, and the bud it is growing. */
export function drawYeast(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s2;
  const ph = o.ph ?? 0;
  const wob = 0.09 + 0.04 * Math.sin(t * 2.4 + ph);
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  blob(ctx, x, y + r * 0.18, r, r * 0.94, 6, wob, ph + t * 1.6);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 6, wob, ph + t * 1.6);
  ctx.fillStyle = col;
  ctx.fill();
  // the bud, off to one side
  ctx.beginPath();
  ctx.arc(x + r * 0.98, y + r * 0.42, r * 0.36, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.28);
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.26, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.3, y - r * 0.04, r * 0.17, r * 0.2);
    ctx.fillStyle = lighten(col, 0.9);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.3 + r * 0.05, y - r * 0.01, r * 0.09, r * 0.11);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  if ((o.sour ?? 0) > 0.5) { ctx.moveTo(x - r * 0.26, y + r * 0.34); ctx.lineTo(x + r * 0.26, y + r * 0.32); }
  else ctx.arc(x, y + r * 0.2, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A folded cloth lying on the counter, ready to go over the bowl. */
export function drawCloth(ctx, c, x, y, w, h, t) {
  const col = mix(c.label, c.broth, 0.3);
  ctx.save();
  rrPath(ctx, x, y + 4, w, h, 8);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = alpha(darken(col, 0.3), 0.8);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 1; i < 4; i++) {
    ctx.moveTo(x + (w / 4) * i, y + 4);
    ctx.lineTo(x + (w / 4) * i + Math.sin(t * 0.8 + i) * 1.2, y + h - 4);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * The bowl of batter. o: { rise (1..2), sour 0..1, gas 0..1, t, busy, microbes,
 * count, sourFace }. The batter surface sits at box.y + h - riseFrac * dome.
 */
export function drawBowl(ctx, c, box, o = {}) {
  const t = o.t ?? 0;
  const rise = o.rise ?? 1;
  const sour = o.sour ?? 0;
  const riseFrac = Math.max(0, Math.min(1, (rise - 1) / 1.02));
  const cx = box.x + box.w / 2;
  const rimY = box.y + 0.30 * box.h;      // where the bowl's mouth is
  const start = box.y + 0.60 * box.h;     // the batter's surface when it is mixed
  const full = box.y + 0.36 * box.h;      // and where it stands once doubled
  const bottom = box.y + box.h + 4;       // the outside of the bowl, on the shelf
  const top = start - riseFrac * (start - full);
  const steel = mix(c.glass, c.bgSurface, 0.55);
  const rim = mix(c.glass, c.label, 0.3);
  const shell = (inset) => {
    ctx.beginPath();
    ctx.moveTo(box.x + inset, rimY);
    ctx.quadraticCurveTo(cx, bottom - 4 - inset, box.x + box.w - inset, rimY);
    ctx.closePath();
  };

  // the bowl: a cushion, then the flat fill
  ctx.save();
  shell(-3);
  ctx.fillStyle = darken(steel, 0.45);
  ctx.fill();
  shell(0);
  ctx.fillStyle = steel;
  ctx.fill();

  // the batter, clipped inside the bowl
  ctx.save();
  shell(7);
  ctx.clip();
  const dough = batterCol(c, sour);
  ctx.fillStyle = dough;
  ctx.fillRect(box.x, top - 6, box.w, bottom - top + 10);
  // the surface: a wide ellipse, with a lighter lip along the front of it
  ctx.beginPath();
  ctx.ellipse(cx, top, (box.w - 16) / 2, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(dough, c.waste, 0.16);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, top - 2, (box.w - 16) / 2, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = lighten(dough, 0.22);
  ctx.fill();
  // gas: bubbles climbing to the surface and popping
  const gas = Math.max(0, Math.min(1, o.gas ?? 0));
  for (let i = 0; i < 16; i++) {
    const seed = mulberry32(MICROBE_SEED + i * 37);
    const sx = seed(), sp = 0.5 + seed() * 0.8, sz = 0.6 + seed() * 0.7;
    const u = (t * sp * (0.4 + gas * 1.7) + seed()) % 1;
    if (u > 0.25 + gas * 0.8) continue;
    const depth = bottom - 22 - top;
    const bu = 1 - u;
    const hw = (box.w / 2 - 22) * (1 - 0.42 * (1 - bu) * (1 - bu));
    const bx = cx + (sx * 2 - 1) * hw;
    const by = bottom - 22 - u * depth * 0.94;
    const r = (3 + sz * 4) * (0.55 + u * 0.65);
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.glass, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(darken(dough, 0.35), 0.5);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx - r * 0.32, by - r * 0.34, r * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.glass, 0.7), 0.9);
    ctx.fill();
  }
  // the microbes, more of them the longer it has been going
  if (o.microbes !== false) {
    const n = Math.round((o.count ?? 18) * Math.min(1, 0.35 + riseFrac * 0.9));
    const rateK = o.busy ? 2.2 : 1;
    const depth = bottom - 22 - top;
    for (let i = 0; i < n; i++) {
      const seed = mulberry32(MICROBE_SEED + i * 91);
      const sx = seed(), sy = seed(), sp = 0.25 + seed() * 0.5, ph = seed() * 6;
      // the batter is wider than it is deep, and the bowl narrows with depth,
      // so each microbe is placed across the width that is left at its depth
      const mu = Math.max(0, Math.min(1, sy + 0.06 * Math.sin(t * sp * 0.7 * rateK + ph * 2)));
      const hw = (box.w / 2 - 26) * (1 - 0.42 * (1 - mu) * (1 - mu));
      const mx = cx + (sx * 2 - 1) * hw + Math.sin(t * sp * rateK + ph) * 9;
      const my = bottom - 22 - mu * depth * 0.92;
      const mm = { ph, sour, busy: o.busy };
      if (i % 3 === 2) drawYeast(ctx, c, mx, my, 9, t, mm);
      else drawBacterium(ctx, c, mx, my, 7.5, t, mm);
    }
  }
  ctx.restore();

  // the rim, drawn over the batter so the bowl reads as a bowl
  ctx.beginPath();
  ctx.moveTo(box.x, rimY);
  ctx.quadraticCurveTo(cx, bottom - 4, box.x + box.w, rimY);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, rimY, (box.w - 4) / 2, 10, 0, 0, Math.PI * 2);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 3;
  ctx.stroke();
  // a highlight down the left of the bowl, run ALONG the glass rather than as a
  // free curve: the bowl is a quadratic lens whose lowest point sits well above
  // `bottom`, so a curve aimed at `bottom` leaves the bowl and ends in the wall
  const hi = 10;                                   // the streak, inset from the rim
  const hdy = bottom - 4 - hi - rimY;
  const hx = (t) => box.x + hi + (box.w - 2 * hi) * t;
  const hy = (t) => rimY + 2 * t * (1 - t) * hdy;
  const ha = 0.06, hb = 0.44, hh = hb - ha;
  ctx.beginPath();
  ctx.moveTo(hx(ha), hy(ha));
  // the same quadratic, re-cut between ha and hb: its control point is the
  // one at ha, carried hh of the way towards the lens control
  ctx.quadraticCurveTo(
    hx(ha) + hh * (cx - box.x - hi), hy(ha) + hh * (1 - 2 * ha) * hdy, hx(hb), hy(hb),
  );
  ctx.strokeStyle = alpha(lighten(steel, 0.55), 0.85);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // the rise scale on the left: 1x where it was mixed, 2x where it doubles
  const sx0 = box.x - 6;
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.9);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(sx0, full);
  ctx.lineTo(sx0, start);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(sx0 - 4, full); ctx.lineTo(sx0 + 5, full);
  ctx.moveTo(sx0 - 4, start); ctx.lineTo(sx0 + 5, start);
  ctx.stroke();
  ctx.restore();
  return { cx, top, bottom, rimY, start, full };
}

/** A sour face for the sourness gauge: the mouth flattens as it climbs. */
export function drawSourFace(ctx, c, x, y, r, sour, t) {
  const col = mix(c.label, c.warning, 0.25);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.26, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.3, y - r * 0.06, r * 0.15, r * 0.18);
    ctx.fillStyle = darken(col, 0.75);
    ctx.fill();
  }
  ctx.beginPath();
  if (sour > 0.55) {
    const k = (sour - 0.55) / 0.45;
    ctx.moveTo(x - r * 0.34, y + r * (0.2 - 0.16 * k));
    ctx.quadraticCurveTo(x, y + r * (0.34 - 0.4 * k), x + r * 0.34, y + r * (0.2 - 0.16 * k));
  } else {
    ctx.arc(x, y + r * 0.06, r * 0.3, 0.2 * Math.PI, 0.8 * Math.PI);
  }
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

// -- The microbe view ------------------------------------------------------------

/** Geometry of the five-wheel cell panel, for a card of this size. */
export function cellGeom(box) {
  const railY = box.y + 72;
  const dx = (box.w - 96) / 4;
  const x = (i) => box.x + 30 + i * dx;
  return {
    railY,
    dx,
    r: 14,
    x,
    x0: box.x + 16,
    x1: x(4) + 20,
    from: { x: x(2), y: railY },              // the wheel that fills the bucket
    pyr: { x: box.x + 84, y: box.y + 162 },   // where the electrons are handed over
    prod: { x: box.x + 214, y: box.y + 162 },
    pipsY: box.y + 224,
    coinsY: box.y + 262,
    pipLabelX: box.x + 232,
  };
}

/**
 * The cell panel: five wheels, the bucket that has just filled, the pyruvate it
 * is handed to, and what that pyruvate becomes. In the yeast branch a carbon
 * leaves the pyruvate as a gas puff before the electrons arrive. o: { m (a
 * Microbe), kind, t, open, jammed }.
 */
export function drawCellPanel(ctx, c, box, o = {}) {
  const m = o.m;
  const t = o.t ?? 0;
  const g = cellGeom(box);
  drawRail(ctx, c, g.railY, g.x0, g.x1);
  const steps = [0, 3, FILL_WHEEL, 6, 9];
  for (let i = 0; i < 5; i++) {
    let state = 'idle';
    const w = steps[i];
    if (w === FILL_WHEEL && o.jammed) state = 'blocked';
    else if (m) {
      for (const mote of m.pipe.motes) if (mote.s === w && mote.u > 0.7) state = 'busy';
    }
    drawWheel(ctx, c, g.x(i), g.railY, g.r, STEP_NUM[w], state, t);
  }
  if (!o.open) return g;

  // the route the full bucket takes, drawn under everything else
  leader(ctx, g.from.x, g.from.y + g.r + 6, g.pyr.x + 12, g.pyr.y - 16, c.s4, 0.75);

  const u = m.flying ? m.hand : 1;
  const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const acid = (o.kind ?? 'acid') === 'acid';
  const bx = g.from.x + (g.pyr.x - g.from.x) * ease;
  const by = g.from.y + (g.pyr.y - g.from.y) * ease - Math.sin(u * Math.PI) * 16;
  const taken = u >= 0.8;

  // the pyruvate waiting at the end of the bucket's journey
  drawPyruvate(ctx, c, g.pyr.x, g.pyr.y, 1.5, {});
  if (taken) {
    // the pyruvate that took the electrons, and what it has become
    leader(ctx, g.pyr.x + 22, g.pyr.y, g.prod.x - 34, g.prod.y, c.s4, 0.55);
    if (acid) drawAcid(ctx, c, g.prod.x, g.prod.y + 2, t);
    else {
      drawAlcohol(ctx, c, g.prod.x, g.prod.y, t);
      drawGasPop(ctx, c, g.prod.x + 34, g.prod.y - 26, t);
    }
    const p = PRODUCTS[acid ? 'acid' : 'alcohol'];
    pill(ctx, c, p.name, box.x + box.w / 2, g.prod.y + 30, { bg: c[p.col], size: 14 });
  } else {
    // the bucket, with the pair of electrons under it, in flight
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(bx - 5 + i * 10, by + 15, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = c.s4;
      ctx.fill();
    }
    drawPip(ctx, c, bx - 11, by - 26, 22, true);
    if (!acid) {
      // a yeast knocks a carbon off the pyruvate BEFORE the electrons land, and
      // that carbon is the gas: it does not come out of the reduction
      drawGasPop(ctx, c, g.pyr.x + 28, g.pyr.y - 14, t);
      pill(ctx, c, 'CO2', g.pyr.x + 58, g.pyr.y - 28, { bg: c.labelMuted, size: 13 });
    }
  }
  if (o.jammed) {
    pill(ctx, c, 'no empty bucket', g.x(2), g.railY - 30, { bg: c.bad, size: 13 });
  }
  return g;
}

/** Lactic acid: the pyruvate that took the electrons, gone sour. */
export function drawAcid(ctx, c, x, y, t) {
  const col = c.s5;
  ctx.save();
  blob(ctx, x, y + 3, 17, 14, 6, 0.1, t * 1.4);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  blob(ctx, x, y, 17, 14, 6, 0.1, t * 1.4);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 4, y - 4, 4, 2.4, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 6, y + 1.5, 2.4, 0, Math.PI * 2);
  ctx.arc(x + 6, y + 1.5, 2.4, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.75);
  ctx.fill();
  ctx.restore();
}

/** Ethanol: a smaller bead with two stubby carbons, and the gas it sends up. */
export function drawAlcohol(ctx, c, x, y, t) {
  const col = c.s7;
  ctx.save();
  for (let i = 0; i < 2; i++) {
    const bx = x - 15 + i * 30;
    ctx.beginPath();
    ctx.arc(bx, y + 3, 10, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, bx - 3.2, y - 3.6, 3.2, 2, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x + 6, y);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = lighten(col, 0.3);
  ctx.stroke();
  ctx.restore();
}

/** A carbon dioxide puff on its way up out of the batter. */
export function drawGasPop(ctx, c, x, y, t) {
  const u = (t * 0.7) % 1;
  const r = 9 - u * 4;
  ctx.save();
  ctx.globalAlpha = 1 - u;
  ctx.beginPath();
  ctx.arc(x, y - u * 26, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.glass, c.label, 0.4);
  ctx.fill();
  ctx.restore();
}

/** The two nets a microbe can make, as a name chip and what it does. */
export const PRODUCTS = {
  acid: { name: 'lactic acid', tag: 'sour', col: 's5' },
  alcohol: { name: 'ethanol + CO2', tag: 'holes', col: 's7' },
};

export {
  drawSmallBowl, drawReading, drawTray, drawPip, drawPipRack, drawCoin, drawTriose,
  drawPyruvate, drawStation, rrPath,
};
