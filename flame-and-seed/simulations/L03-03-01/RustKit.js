/**
 * RustKit - the model and the drawings behind the three RustDialScene scenes
 * of L03-03-01, "The apple and the gate": iron, water, air, rust, and a cut
 * apple. Not a scene: no class export; the scenes import these plus StoryKit.
 *
 *   NAILS, TRUE_RANK, rustFrac  the four nails of the bench and how much of
 *                               each shaft is rust after the Lens's thirty days
 *   dialModel                  the same model behind the oxygen / moisture /
 *                               salt dials of the one-nail bench
 *   RustRun, RankTape, Readout  the little models the scenes drive
 *   drawStation, drawNail, drawWater, drawAirDots, drawLid
 *   drawCutaway                the Lens's 100,000,000x view: iron atoms leaving
 *                               the nail, oxygen joining them
 *   drawApple, drawAppleHalf, drawCloche, drawKnife, drawBrowning
 *   drawRustGauge, drawBar, drawTick
 *
 * Colours come from StoryKit (closed palette) and mixes of its tokens. Model
 * numbers, thirty days on one 5 cm nail: dry air 2% of the shaft, fully under
 * still water 9%, half in half out 55%, salt water 80%.
 */
import {
  alpha, mix, lighten, darken, rr, ellipse, blob, font, pill, mulberry32, outBack, drawCard,
} from '../shared/StoryKit.js';
import { jarBox, drawJar } from '../shared/LabKit.js';

export const DAY_S = 10;                 // the Lens: thirty days pass in ten seconds
export const BIG = '100 million\u00d7';  // how much bigger the cut-away is drawn
export const RUST = 's8';                // rust is drawn brighter orange than life

// -- the four nails -------------------------------------------------------------

export const NAILS = [
  { id: 'dry',  name: 'dry air',            short: 'dry',   tag: 'dry air',           jar: false, level: 0,    salt: false, lidded: false, rust30: 0.02, sh: 2.4 },
  { id: 'sub',  name: 'under still water',  short: 'under', tag: 'still water',       jar: true,  level: 0.80, salt: false, lidded: true,  rust30: 0.09, sh: 1.15 },
  { id: 'half', name: 'half in, half out',  short: 'half',  tag: 'half in, half out', jar: true,  level: 0.45, salt: false, lidded: false, rust30: 0.55, sh: 0.85 },
  { id: 'salt', name: 'salt water',         short: 'salt',  tag: 'salt water',        jar: true,  level: 0.80, salt: true,  lidded: false, rust30: 0.80, sh: 0.65 },
];

/** Most rust first, as the slide's paragraph 1 reads down the bench. */
export const TRUE_RANK = ['salt', 'half', 'sub', 'dry'];

/** Kabir's oxygen-only rule: the driest nail has the most air and nothing in the way. */
export const RULE_RANK = ['dry', 'half', 'salt', 'sub'];

export function nail(id) { return NAILS.find((n) => n.id === id) ?? NAILS[0]; }

/** Fraction of the shaft that is rust after u of the month, u in 0..1. */
export function rustFrac(n, u) {
  return Math.max(0, Math.min(1, n.rust30 * Math.pow(Math.max(0, u), n.sh)));
}

export const MOISTURES = [
  { value: 'dry', label: 'dry' },
  { value: 'damp', label: 'damp' },
  { value: 'submerged', label: 'under water' },
  { value: 'half', label: 'half in, half out' },
];

export const MOISTURE_TAG = {
  dry: 'dry', damp: 'damp', submerged: 'under water', half: 'half in, half out',
};

const DIAL_BASE = { dry: 0.01, damp: 0.05, submerged: 0.09, half: 0.55 };
const DIAL_SH = { dry: 2.4, damp: 1.6, submerged: 1.15, half: 0.85 };
const SALT_BOOST = 1.45;      // salt water carries current, so the month runs faster

/** The one-nail bench: rust needs oxygen AND water, and salt helps. */
export function dialModel({ oxygen, moisture, salt }) {
  const base = DIAL_BASE[moisture] ?? DIAL_BASE.dry;
  const sh = DIAL_SH[moisture] ?? 1.2;
  if (oxygen !== 'air') return { rust30: 0, sh: 1 };
  if (salt !== 'some') return { rust30: base, sh };
  return { rust30: Math.min(0.85, base * SALT_BOOST), sh: Math.max(0.5, sh - 0.2) };
}

/** The condition a dial setting draws, as a nail-shaped object. */
export function dialNail({ oxygen, moisture, salt }) {
  const m = dialModel({ oxygen, moisture, salt });
  return {
    id: `${oxygen}-${moisture}-${salt}`,
    jar: true,
    level: moisture === 'dry' ? 0 : moisture === 'damp' ? 0.10 : moisture === 'submerged' ? 0.80 : 0.45,
    salt: salt === 'some',
    lidded: oxygen !== 'air',
    air: oxygen === 'air',
    rust30: m.rust30,
    sh: m.sh,
  };
}

// -- the little models -----------------------------------------------------------

/** One month of rusting: start it, step it, it reports 'done' when the month ends. */
export class RustRun {
  constructor(models = [NAILS[0]]) { this.reset(models); }
  reset(models) {
    this.models = models;
    this.u = 0;
    this.running = false;
    this.done = false;
    this.paused = false;         // the what-if holds the month until the dial is turned
  }
  start() {
    if (this.done) this.reset(this.models);
    this.u = 0;
    this.running = true;
    this.done = false;
  }
  step(d) {
    if (!this.running || this.paused) return null;
    this.u = Math.min(1, this.u + d / DAY_S);
    if (this.u >= 1) { this.running = false; this.done = true; return 'done'; }
    return null;
  }
  frac(i) { return rustFrac(this.models[i], this.u); }
  busy() { return this.running && !this.paused; }
}

/** The apple's cut face: minutes pass, and an open face browns as it does. */
export class Browning {
  constructor() { this.reset(); }
  reset() { this.u = 0; this.running = false; this.done = false; }
  start() { this.u = 0; this.running = true; this.done = false; }
  step(d) {
    if (!this.running) return null;
    this.u = Math.min(1, this.u + d / 10);
    if (this.u >= 1) { this.running = false; this.done = true; return 'done'; }
    return null;
  }
  busy() { return this.running; }
}

/** The learner's ranking: tap the nails from most rust to least. */
export class RankTape {
  constructor() { this.reset(); }
  reset() {
    this.pick = [];
    this.done = false;
    this.hits = 0;
  }
  /** Tapping the last pick takes it back; tapping any nail after a finished try starts a new one. */
  tap(id) {
    const k = this.pick.indexOf(id);
    if (k >= 0) {
      if (k === this.pick.length - 1) this.pick.pop();
      if (!this.pick.length) { this.done = false; this.hits = 0; }
      return true;
    }
    if (this.done) { this.pick = [id]; this.done = false; this.hits = 0; return true; }
    if (this.pick.length >= TRUE_RANK.length) return false;
    this.pick.push(id);
    if (this.pick.length === TRUE_RANK.length) {
      this.done = true;
      this.hits = this.pick.filter((id2, i) => id2 === TRUE_RANK[i]).length;
    }
    return true;
  }
  right() { return this.done && this.hits === TRUE_RANK.length; }
  mark(i) { return this.pick[i] === TRUE_RANK[i]; }
  /** Where a nail really sits, 1 = most rust. */
  place(id) { return TRUE_RANK.indexOf(id) + 1; }
  rulePlace(id) { return RULE_RANK.indexOf(id) + 1; }
}

/** A number that only changes value a few times a second, so the drawn figure is
 *  stable within a beat (a figure that redraws every frame reads as a flicker). */
export class Readout {
  constructor(step = 0.05, hold = 0.45) { this.step = step; this.hold = hold; this.t = 0; this.v = 0; }
  push(v, d) {
    this.t += d;
    if (this.t >= this.hold) {
      this.t = 0;
      const q = Math.round(Math.max(0, v) / this.step) * this.step;
      if (q !== this.v) this.v = q;
    }
    return this.v;
  }
  set(v) {
    this.v = Math.round(Math.max(0, v) / this.step) * this.step;
    this.t = 0;
    return this.v;
  }
}

// -- colours ---------------------------------------------------------------------

export function steelCol(c) { return mix(c.label, c.bgSurface, 0.5); }
export function rustCol(c) { return c[RUST]; }
export function fleshCol(c) { return lighten(c.s2, 0.55); }
export function brownCol(c) { return mix(c.s2, c.waste, 0.62); }

// -- the nail, the water, the air --------------------------------------------------

/**
 * One iron nail standing on yBot, its head at the top. o:
 *   rust  0..1 how much of the shaft is rust now
 *   band  [yTop, yBot] the part of the shaft the water reaches, or null for all
 *   face  false to leave the head blank
 * A rusty nail squints.
 */
export function drawNail(ctx, c, x, yBot, h, o = {}) {
  const rust = o.rust ?? 0;
  const w = o.w ?? 10;
  const steel = steelCol(c);
  const top = yBot - h;
  const rnd = mulberry32(o.seed ?? 7);
  rr(ctx, x - w / 2 + 2, top + 4, w, h - 2, 5);
  ctx.fillStyle = darken(steel, 0.45);
  ctx.fill();
  rr(ctx, x - w / 2, top, w, h, 5);
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, x - w / 2 + 2, top + 3, 3, Math.max(4, h - 9), 2);
  ctx.fillStyle = lighten(steel, 0.45);
  ctx.fill();
  // rust: patches inside the wet band, so the waterline is where rust starts
  const band = o.band ?? [top + 8, yBot - 6];
  const n = rust > 0.04 ? Math.max(1, Math.round(rust * 13)) : 0;
  for (let i = 0; i < n; i++) {
    const fy = band[0] + rnd() * Math.max(2, band[1] - band[0]);
    const fx = x + (rnd() - 0.5) * (w - 3);
    const r = 4.1 + rnd() * 2.8;
    blob(ctx, fx + 2, fy + 3, r, r * 0.85, 6, 0.2, i);
    ctx.fillStyle = darken(rustCol(c), 0.45);
    ctx.fill();
    blob(ctx, fx, fy, r, r * 0.85, 6, 0.2, i);
    ctx.fillStyle = rustCol(c);
    ctx.fill();
    ellipse(ctx, fx - r * 0.3, fy - r * 0.35, r * 0.3, r * 0.18, -0.5);
    ctx.fillStyle = lighten(rustCol(c), 0.4);
    ctx.fill();
  }
  // head
  rr(ctx, x - w * 0.95 + 2, top - 9, w * 1.9, 11, 4);
  ctx.fillStyle = darken(steel, 0.45);
  ctx.fill();
  rr(ctx, x - w * 0.95, top - 12, w * 1.9, 11, 4);
  ctx.fillStyle = steel;
  ctx.fill();
  if (o.face !== false) {
    const ink = darken(steel, 0.82);
    for (const s of [-1, 1]) {
      if (rust > 0.35) {
        ctx.beginPath();
        ctx.moveTo(x + s * 4.8, top - 9);
        ctx.lineTo(x + s * 2.2, top - 5.4);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        ellipse(ctx, x + s * 3.7, top - 7, 1.9, 2.3);
        ctx.fillStyle = ink;
        ctx.fill();
      }
    }
    ctx.beginPath();
    if (rust > 0.35) ctx.arc(x, top - 2.6, 2.2, Math.PI * 1.12, Math.PI * 1.88);
    else ctx.arc(x, top - 8, 2.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  return { top, bottom: yBot };
}

/** Water in a jar box, to `level` (0..1 of the jar's height). Salt motes drift. */
export function drawWater(ctx, c, box, level, salt, t) {
  if (level <= 0) return;
  const top = box.y1 - (box.y1 - box.y0) * level;
  const x0 = box.x0 + 3, x1 = box.x1 - 3;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, box.y1 - 1);
  ctx.lineTo(x0, top);
  ctx.lineTo(x1, top);
  ctx.lineTo(x1, box.y1 - 1);
  ctx.closePath();
  ctx.fillStyle = alpha(c.water, 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0, top);
  ctx.lineTo(x1, top);
  ctx.strokeStyle = mix(c.water, c.label, 0.4);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (salt) {
    const rnd = mulberry32(21);
    const span = Math.max(6, box.y1 - top - 8);
    for (let i = 0; i < 9; i++) {
      const bx = x0 + 6 + rnd() * (x1 - x0 - 12);
      const by = box.y1 - 5 - ((rnd() * span + t * 7) % span);
      ctx.beginPath();
      ctx.arc(bx, by, 1.9, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.label, c.water, 0.45);
      ctx.fill();
    }
  }
  ctx.restore();
  return top;
}

/** Faint air dots in a box (the Lens draws air; real air has no colour). */
export function drawAirDots(ctx, c, box, n, t, seed = 5) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const bx = rnd(), by = rnd(), ph = rnd() * 6.3;
    const x = box.x0 + 8 + bx * (box.x1 - box.x0 - 16) + 3 * Math.sin(t * 0.7 + ph);
    const y = box.y0 + 8 + by * (box.y1 - box.y0 - 16) + 3 * Math.cos(t * 0.6 + ph);
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s1, 0.5);
    ctx.fill();
  }
}

/** A tin lid on a jar mouth. */
export function drawLid(ctx, c, box) {
  const w = box.x1 - box.x0 + 14, x = box.x0 - 7, y = box.y0 - 9;
  const col = darken(steelCol(c), 0.18);
  rr(ctx, x + 2, y + 4, w, 13, 5);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, 13, 5);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x + 5, y + 2, w - 10, 3, 2);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
}

/**
 * A whole bench station: the nail, its water, its air, and the glass over them.
 * o: { nail, rust, t, jw, jh, nailH, seed, nw, air }  (nail carries jar/level/salt/lidded)
 * Returns the jar box (null for the dry nail).
 */
export function drawStation(ctx, c, x, yBot, o = {}) {
  const n = o.nail;
  const t = o.t ?? 0;
  const nh = o.nailH ?? 118;
  const rust = o.rust ?? 0;
  let box = null;
  let band = null;
  if (n.jar) {
    box = jarBox(x, yBot, o.jw ?? 104, o.jh ?? 150);
    drawWater(ctx, c, box, n.level, n.salt, t);
    if (n.air !== false) drawAirDots(ctx, c, box, o.airDots ?? 9, t, (o.seed ?? 5) * 3 + 1);
  }
  const top = yBot - nh;
  if (box && n.level > 0) {
    const wtop = box.y1 - (box.y1 - box.y0) * n.level;
    band = n.level > 0.2 && n.level < 0.7
      ? [Math.max(top + 5, wtop - 24), Math.min(yBot - 4, wtop + 26)]
      : [top + 8, yBot - 6];
  } else if (box) band = null;
  else band = [top + 8, yBot - 6];
  drawNail(ctx, c, x, yBot, nh, { rust, band, seed: o.seed ?? 7, w: o.nw ?? 10 });
  if (box) {
    drawJar(ctx, c, box, o.haze ?? 0, {});
    // the lid goes on AFTER the glass: painted under it, the jar's own rim cuts
    // a bright line across the tin and the jar keeps reading as open, which is
    // the one thing this lid has to say - the nail under it gets no fresh air
    if (n.lidded) drawLid(ctx, c, box);
  }
  return box;
}

// -- the magnified cut-away ---------------------------------------------------------

// The dish's contents, as fractions of the dish radius. drawCutaway clips
// everything to r - 1, and a ball parked at or past the rim is sliced in half
// by the clip, which reads as a rendering fault rather than as the edge of a
// magnified field. Two radii of budget come off the top: the ball's own radius
// and its 1.5 x 2 px drop shadow, which is 0.057r at the smallest dish these
// three scenes draw (44 px). So a ball's CENTRE has to sit at
//   hypot(x, y) <= 1 - ballRadius - 0.057
// which is 0.77 for a 0.17r iron atom. The oxygen pairs lose more: each ball of
// a pair is 0.138r off the pair's centre, so the pair centre needs
//   hypot(|x| + 0.138, y) <= 1 - 0.12 - 0.057 = 0.82
// Both bounds are distance-from-the-centre, not per-axis: a ball at (0.8, -0.3)
// is 0.85r out even though neither coordinate is near 1.
const IRON_BALLS = [
  [-0.6, 0.4], [-0.3, 0.4], [0, 0.4], [0.3, 0.4], [0.6, 0.4],
  [-0.44, 0.62], [-0.15, 0.62], [0.15, 0.62], [0.44, 0.62],
];
const O2_START = [[-0.56, -0.30], [-0.28, -0.58], [0.04, -0.70], [0.36, -0.58], [0.56, -0.34]];
const FLESH_BALLS = [[-0.44, -0.10], [-0.44, 0.16], [-0.44, 0.42], [-0.06, -0.24], [-0.06, 0.1], [0.26, 0.3]];
const FLESH_O2 = [[0.54, -0.40], [0.62, -0.10], [0.54, 0.24], [0.28, -0.66], [0.30, -0.26], [0.42, 0.54]];

function mote(ctx, x, y, r, col, lift = 0.35) {
  ctx.beginPath();
  ctx.arc(x + 1.5, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, lift);
  ctx.fill();
}

function o2Pair(ctx, c, x, y, r, joined, pop) {
  const col = joined ? rustCol(c) : c.s1;
  const gap = r * 2.3;
  const s = joined ? 1 + 0.12 * pop : 1;
  ctx.beginPath();
  ctx.moveTo(x - gap / 2, y);
  ctx.lineTo(x + gap / 2, y);
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = r * 0.9;
  ctx.lineCap = 'round';
  ctx.stroke();
  mote(ctx, x - gap / 2, y, r * s, col, 0.45);
  mote(ctx, x + gap / 2, y, r * s, col, 0.45);
}

/**
 * The Lens's magnified view, in a dish of radius r at (cx, cy).
 * o: { kind: 'iron' | 'apple', bond: 0..1, t }
 * bond drives oxygen molecules onto the metal (or into the apple's flesh): the
 * ones that have arrived turn rust-orange (or tan), and iron atoms drift up off
 * the nail.
 */
export function drawCutaway(ctx, c, cx, cy, r, o = {}) {
  const bond = Math.max(0, Math.min(1, o.bond ?? 0));
  const apple = o.kind === 'apple';
  const steel = steelCol(c);
  const pale = fleshCol(c);
  const tan = brownCol(c);
  const stage = (i, n, span) => Math.max(0, Math.min(1, (bond - i * (1 - span) / n) / span));
  ctx.beginPath();
  ctx.arc(cx, cy + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.6);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
  ctx.clip();
  if (!apple) {
    IRON_BALLS.forEach((p, i) => {
      const eaten = i < 5 ? stage(i, 5, 0.4) : 0;
      mote(ctx, cx + p[0] * r, cy + p[1] * r, r * 0.17, mix(steel, darken(steel, 0.55), eaten), 0.5);
    });
  } else {
    FLESH_BALLS.forEach((p, i) => {
      const bonded = stage(i, 6, 0.4);
      mote(ctx, cx + p[0] * r, cy + p[1] * r, r * 0.18, mix(pale, tan, bonded), 0.5);
    });
  }
  const starts = apple ? FLESH_O2 : O2_START;
  const targets = apple ? FLESH_BALLS : IRON_BALLS;
  for (let i = 0; i < starts.length; i++) {
    const p = stage(i, starts.length, 0.4);
    const tx = targets[i][0], ty = targets[i][1] - 0.36;
    const x = cx + r * (starts[i][0] + (tx - starts[i][0]) * p);
    const y = cy + r * (starts[i][1] + (ty - starts[i][1]) * p);
    o2Pair(ctx, c, x, y, r * 0.12, p >= 1, p >= 1 ? outBack(Math.min(1, p * 1.3)) : 0);
  }
  if (!apple) {
    // iron atoms leaving the nail, drifting up out of the view
    const q = Math.max(0, Math.min(1, (bond - 0.45) / 0.55));
    for (let i = 0; i < 3; i++) {
      const p = Math.max(0, Math.min(1, q * 1.3 - i * 0.22));
      if (p <= 0) continue;
      const x = cx + r * (-0.5 + i * 0.5) + 6 * Math.sin(p * 6 + i);
      const y = cy + r * (0.5 - p * 1.45);
      ctx.globalAlpha = 1 - p * 0.75;
      mote(ctx, x, y, r * 0.13, steel, 0.5);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.accent, 0.7);
  ctx.lineWidth = 3;
  ctx.stroke();
  return { cx, cy, r };
}

// -- the apple -----------------------------------------------------------------------

/** A whole apple with a stem, a leaf and a face. Kabir cut one of these. */
export function drawApple(ctx, c, x, y, r, o = {}) {
  const t = o.t ?? 0;
  const skin = c.s6;
  const squash = 1 + 0.02 * Math.sin(t * 1.6);
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.22, r * 1.02 * squash, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(skin, 0.4);
  ctx.fill();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + s * r * 0.4 * squash, y, r * 0.62, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fillStyle = skin;
    ctx.fill();
  }
  ellipse(ctx, x - r * 0.34, y - r * 0.3, r * 0.24, r * 0.34, -0.45);
  ctx.fillStyle = lighten(skin, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.72);
  ctx.quadraticCurveTo(x + 3, y - r * 1.06, x + 1, y - r * 1.2);
  ctx.strokeStyle = darken(c.waste, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x + 15, y - r * 1.06, 13, 7, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = c.s3;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 4, y - r * 1.14);
  ctx.quadraticCurveTo(x + 15, y - r * 1.06, x + 26, y - r * 1.0);
  ctx.strokeStyle = darken(c.s3, 0.35);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (o.face !== false) {
    const ink = darken(skin, 0.7);
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.22, y - r * 0.08, r * 0.07, r * 0.1);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.16, r * 0.15, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.4, y + r * 0.14, r * 0.12, r * 0.07);
      ctx.fillStyle = alpha(lighten(skin, 0.3), 0.55);
      ctx.fill();
    }
  }
  return { top: y - r * 0.78, bottom: y + r * 0.72 };
}

/**
 * A cut half of the apple, cut face towards the viewer. brown 0..1 is how far
 * the cut face has gone brown; the face on the cut looks worried as it does.
 */
export function drawAppleHalf(ctx, c, x, y, r, brown = 0, o = {}) {
  const skin = c.s6;
  const face = mix(fleshCol(c), brownCol(c), brown);
  // the far half of the apple, seen edge-on behind the cut face
  ellipse(ctx, x, y + r * 0.2, r * 1.0, r * 0.62);
  ctx.fillStyle = darken(skin, 0.42);
  ctx.fill();
  ellipse(ctx, x, y + r * 0.15, r * 0.97, r * 0.58);
  ctx.fillStyle = skin;
  ctx.fill();
  // the cut face
  ellipse(ctx, x, y, r * 0.8, r * 0.74);
  ctx.fillStyle = face;
  ctx.fill();
  ellipse(ctx, x, y, r * 0.8, r * 0.74);
  ctx.strokeStyle = darken(skin, 0.22);
  ctx.lineWidth = 5;
  ctx.stroke();
  ellipse(ctx, x - r * 0.28, y - r * 0.36, r * 0.2, r * 0.14, -0.5);
  ctx.fillStyle = lighten(face, 0.3);
  ctx.fill();
  if (o.pips !== false) {
    for (let i = -1; i <= 1; i += 2) {
      ellipse(ctx, x + i * r * 0.24, y + r * 0.06, r * 0.1, r * 0.07, i * 0.5);
      ctx.fillStyle = darken(c.waste, 0.25);
      ctx.fill();
    }
  }
  if (brown > 0.02) {
    const rnd = mulberry32(31);
    const n = Math.round(brown * 12);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
      const bx = x + Math.cos(a) * d * r * 0.66;
      const by = y + Math.sin(a) * d * r * 0.6;
      ctx.beginPath();
      ctx.arc(bx, by, 1.4 + rnd() * 2.2, 0, Math.PI * 2);
      ctx.fillStyle = mix(brownCol(c), darken(c.waste, 0.3), rnd() * 0.6);
      ctx.fill();
    }
  }
  if (o.face !== false) {
    const ink = darken(face, 0.72);
    for (const s2 of [-1, 1]) {
      ellipse(ctx, x + s2 * r * 0.3, y - r * 0.12, r * 0.075, r * 0.1);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    if (brown > 0.35) ctx.arc(x, y + r * 0.18, r * 0.11, Math.PI * 1.12, Math.PI * 1.88);
    else ctx.arc(x, y + r * 0.1, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  return { top: y - r * 0.74, bottom: y + r * 0.78 };
}

/** A glass cloche over a cut half: base resting at yBase, the air shut out. */
export function drawCloche(ctx, c, cx, yBase, r) {
  const top = yBase - 2 * r;
  ctx.beginPath();
  ctx.moveTo(cx - r, yBase);
  ctx.lineTo(cx - r, top + r);
  ctx.arc(cx, top + r, r, Math.PI, 0);
  ctx.lineTo(cx + r, yBase);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.2);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - r * 0.44, top + r * 1.1, r * 0.36, Math.PI * 1.08, Math.PI * 1.52);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.85);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, top + 4, 7, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.glass, 0.95);
  ctx.fill();
  return { top };
}

/** A kitchen knife, mid-cut: a pointed steel blade and a wooden handle. */
export function drawKnife(ctx, c, x, y, s, a = -0.7) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const steel = steelCol(c);
  ctx.beginPath();
  ctx.moveTo(56 * s, 0);
  ctx.lineTo(40 * s, -9 * s);
  ctx.lineTo(-10 * s, -9 * s);
  ctx.lineTo(-10 * s, 8 * s);
  ctx.lineTo(40 * s, 8 * s);
  ctx.closePath();
  ctx.fillStyle = darken(steel, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(52 * s, -1 * s);
  ctx.lineTo(38 * s, -12 * s);
  ctx.lineTo(-10 * s, -12 * s);
  ctx.lineTo(-10 * s, 5 * s);
  ctx.lineTo(38 * s, 5 * s);
  ctx.closePath();
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6 * s, -12 * s);
  ctx.lineTo(36 * s, -12 * s);
  ctx.lineTo(30 * s, -8 * s);
  ctx.lineTo(-6 * s, -8 * s);
  ctx.closePath();
  ctx.fillStyle = lighten(steel, 0.5);
  ctx.fill();
  rr(ctx, -12 * s, -13 * s, 24 * s, 27 * s, 6);
  ctx.fillStyle = darken(c.wood, 0.42);
  ctx.fill();
  rr(ctx, -14 * s, -15 * s, 24 * s, 27 * s, 6);
  ctx.fillStyle = darken(c.wood, 0.24);
  ctx.fill();
  rr(ctx, -10 * s, -12 * s, 5 * s, 20 * s, 3);
  ctx.fillStyle = lighten(c.wood, 0.3);
  ctx.fill();
  ctx.restore();
}

// -- readouts --------------------------------------------------------------------------

/** A flat bar with a cushion, its fill in the colour of what it measures. */
export function drawBar(ctx, c, x, y, w, h, v, o = {}) {
  const col = o.col ?? rustCol(c);
  rr(ctx, x + 1, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.3);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, v)) * w;
  if (fw > h * 0.9) {
    rr(ctx, x, y, fw, h, h / 2);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x + 3, y + 2, Math.max(2, fw - 6), Math.max(2, h * 0.3), h * 0.15);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fill();
  }
  return { x, y, w, h };
}

/** A tick or a cross in a disc, drawn with strokes so no glyph font is needed. */
export function drawTick(ctx, c, x, y, ok, r = 11) {
  const col = ok ? c.good : c.bad;
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y);
    ctx.lineTo(x - r * 0.1, y + r * 0.36);
    ctx.lineTo(x + r * 0.5, y - r * 0.36);
  } else {
    ctx.moveTo(x - r * 0.36, y - r * 0.36);
    ctx.lineTo(x + r * 0.36, y + r * 0.36);
    ctx.moveTo(x + r * 0.36, y - r * 0.36);
    ctx.lineTo(x - r * 0.36, y + r * 0.36);
  }
  ctx.stroke();
}

/** A card with a rust bar and a big percentage: the scene's "rust" readout. */
export function drawRustGauge(ctx, c, x, y, w, h, v, o = {}) {
  drawCard(ctx, c, x, y, w, h);
  const cx = x + w / 2;
  pill(ctx, c, o.label ?? 'rust after 30 days', cx, y + 20, { bg: c.labelMuted, size: 14 });
  drawBar(ctx, c, x + 16, y + 38, w - 32, 16, v, { col: o.col });
  const big = Math.round(v * 100);
  const pop = o.pop ? 1 + 0.15 * o.pop : 1;
  ctx.fillStyle = big === 0 ? c.labelMuted : c.label;
  ctx.font = font(c, 800, Math.round(30 * pop), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${big}%`, cx, y + h - 26);
  return { x, y, w, h };
}

/** A short label on its own opaque plate, so it stays readable over anything. */
export function plate(ctx, c, text, x, y, o = {}) {
  const size = o.size ?? 14;
  ctx.font = font(c, 800, size);
  const tw = ctx.measureText(text).width;
  const w = tw + 18, h = size + 10;
  rr(ctx, x - w / 2 + 1, y - h / 2 + 2, w, h, h / 2);
  ctx.fillStyle = darken(mix(c.bgDeep, c.bgSurface, 0.6), 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.6);
  ctx.fill();
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  return { x0: x - w / 2, y0: y - h / 2, w, h };
}

/** A dashed ring, for marking one spot on the apparatus (the waterline). */
export function drawRing(ctx, c, x, y, r, col, a = 1, w = 15) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.42, 0, 0, Math.PI * 2);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.setLineDash(w === 15 ? [7, 6] : []);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
