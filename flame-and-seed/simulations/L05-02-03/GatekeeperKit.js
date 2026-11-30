/**
 * GatekeeperKit - the sodium-potassium gate shared by the three scenes of
 * L05-02-03 (GatekeeperScene, -labelled, -preview-off): one model, one
 * picture. A dish of outside fluid, the cell's wall across the middle of it
 * with two channels and one pump, the ion crowds either side, a voltmeter
 * added outside on two leads, and the ATP coins the pump spends.
 *
 * Not a scene: nothing here extends StoryScene. Shapes and colours come from
 * shared/StoryKit.js, and the ATP coin is HillKit's drawCoin, so the coin
 * looks the same here as in every Book V scene.
 *
 * Model numbers, all mmol/L, the slide's own ratios:
 *   sodium    12 inside, 120 outside  -> ten times more crowded outside
 *   potassium 150 inside,   5 outside -> thirty times more crowded inside
 *   one pump turn: 3 Na out, 2 K in, 1 ATP, and the inside ends up negative
 *   the held gradient reads -0.07 V across the wall, inside negative. The
 *   pump's own net +1 a turn is only a few millivolts of that; the rest is
 *   the potassium, crowding out down its own thirty-to-one gradient.
 * The two channel pulls are set so the observed gradients (10x, 30x) and the
 * pump's 3:2 are exactly consistent: a pump turning HOLD * leak times a
 * second is the one rate that holds the crowd still.
 */
import {
  rr, ellipse, font, pill, alpha, mix, darken, lighten, mulberry32, leader,
  drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { drawCoin } from '../shared/HillKit.js';

// -- Where everything sits, in the 680x520 design space -------------------------

export const L = {
  shelf: 452,
  slide: { x: 20, y: 436, w: 460, h: 15 },
  dish: { x: 32, y: 108, w: 438, h: 328 },
  cell: { x: 196, y: 124, w: 258, h: 300 },
  band: 16,
  cellIn: { x: 212, y: 140, w: 226, h: 268 },
  bathDots: { x: 44, y: 186, w: 132, h: 226 },
  cellDots: { x: 234, y: 190, w: 182, h: 130 },
  panel: { x: 490, y: 92, w: 178, h: 118 },
  card: { x: 490, y: 222, w: 178, h: 140 },
  wallCard: { x: 490, y: 374, w: 178, h: 70 },
  wallX: 204,               // the centre of the cell's left membrane
  chNaY: 190,
  pumpY: 272,
  chKY: 352,
  wireY: [70, 84],
  probeBath: { x: 150, y: 120 },
  probeCell: { x: 250, y: 150 },
  pile: { x: 230, y: 372 },
};

// -- Model numbers -------------------------------------------------------------

export const NA_IN0 = 12, NA_OUT0 = 120;    // ten times more crowded outside
export const K_IN0 = 150, K_OUT0 = 5;        // thirty times more crowded inside
export const LEAK_NA = 0.2778;              // per second per mmol/L of gradient, leak = 1
export const LEAK_K = 0.1379;               // the potassium channel pulls half as hard
export const HOLD = 10;                     // turns a second that hold the crowd, at leak = 1
export const TURN_S = 2.4;                  // seconds for one drawn turn, 0.27 s a phase
export const PUMP_MAX = 18;                 // the slider's top, turns a second
export const FOOD_MAX = 99;                 // % of your food spent at PUMP_MAX
export const V_HELD = -0.07;                // volts across the wall, inside negative
export const V_FULL = -0.10;                // the meter's left-hand end, a hair past the reading
export const DOTS = 18;                     // ion dots per crowd, at full crowding
export const ION_R = 6.5;
export const NA_COL = 's1', K_COL = 's3', PUMP_COL = 's4';

/** The nine beats of one pump turn, as the slide's paragraph tells them. */
export const TURN = [
  { k: 'naBind', face: 'in', chip: '3 Na bind' },
  { k: 'atp', face: 'in', chip: 'ATP binds' },
  { k: 'phos', face: 'in', chip: 'P comes off' },
  { k: 'flip', face: 'out', chip: 'it flips out' },
  { k: 'naDrop', face: 'out', chip: '3 Na drop' },
  { k: 'kBind', face: 'out', chip: '2 K bind' },
  { k: 'phosOut', face: 'out', chip: 'P drops off' },
  { k: 'flipIn', face: 'in', chip: 'flips back' },
  { k: 'kDrop', face: 'in', chip: '2 K drop' },
];

// -- The crowd's dot slots, fixed once so the crowd only ever changes density --

function makeSlots(box, n, seed) {
  const rnd = mulberry32(seed);
  const out = [];
  for (let guard = 0; out.length < n && guard < 6000; guard++) {
    const x = box.x + ION_R + 2 + rnd() * (box.w - 2 * ION_R - 4);
    const y = box.y + ION_R + 2 + rnd() * (box.h - 2 * ION_R - 4);
    if (out.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < 15 * 15)) continue;
    out.push({ x, y });
  }
  return out;
}

/** Fixed dot slots, so a crowd only ever changes in how many of them are lit. */
export const CROWD = {
  bathNa: makeSlots(L.bathDots, DOTS, 11),
  bathK: makeSlots(L.bathDots, DOTS, 12),
  cellNa: makeSlots(L.cellDots, DOTS, 13),
  cellK: makeSlots(L.cellDots, DOTS, 14),
};

/**
 * Text that changes every frame reads as two labels sitting in one place, so
 * every number on screen is held. A scene builds the string and the Latch
 * swaps it in at most once every `gap` seconds of stage age; the first value
 * it is given is latched straight away, so the swaps land on a fixed grid
 * from the stage's first frame and never inside a check's sampling window.
 * reset() on a beat change or a control change re-arms it, which is also how
 * a new reading is shown the moment the learner asks for it.
 */
export class Latch {
  constructor(gap = 1.2) { this.gap = gap; this.reset(); }
  reset() { this._at = 0; this._v = null; }
  get(age, make) {
    const v = make();
    if (v === this._v) return v;
    if (this._v === null || age - this._at >= this.gap) { this._at = age; this._v = v; return v; }
    return this._v;
  }
}

// -- The gate ------------------------------------------------------------------

/** One cell: the ion crowds, the wall, the pump's turn, and what it costs. */
export class Gate {
  constructor(o = {}) {
    this.paused = !!o.paused;    // the explain scene steps the turn by hand
    this.reset();
  }

  reset() {
    this.naIn = NA_IN0; this.naOut = NA_OUT0;
    this.kIn = K_IN0; this.kOut = K_OUT0;
    this.pump = 0; this.atp = 1; this.leak = 0.6;
    this.t = 0; this.turn = 0;
    this.coins = 0; this.fluxNa = 0; this.fluxK = 0;
  }

  /** Turns a second the pump can actually make, coins on hand. */
  get rate() { return this.pump * this.atp; }
  get phase() { return Math.min(TURN.length - 1, Math.floor(this.turn * TURN.length)); }
  /** 0..1 through the phase the pump is in, for the drawn motion. */
  get q() { return this.turn * TURN.length - this.phase; }
  get awake() { return this.rate > 0.01 && this.pump > 0.01; }
  get naRatio() { return this.naOut / Math.max(0.5, this.naIn); }
  get kRatio() { return this.kIn / Math.max(0.5, this.kOut); }
  /**
   * How much of the measured gradient is left, as the two real differences
   * across the wall: 108 mmol/L of sodium and 145 of potassium when the
   * pump is holding, and nothing at all once the two sides have levelled.
   * The voltage and the water both read off this, so the three numbers on
   * screen fall together and never argue with each other.
   */
  get gradStrength() {
    const a = (this.naOut - this.naIn) / (NA_OUT0 - NA_IN0);
    const b = (this.kIn - this.kOut) / (K_IN0 - K_OUT0);
    return Math.max(0, Math.min(1, (a + b) / 2));
  }
  /** The charge across the wall, inside negative: the slide's -0.07 V. */
  get volts() { return V_HELD * this.gradStrength; }
  get charge() { return this.gradStrength; }
  get coinsPerSec() { return this.rate; }
  get foodPct() { return Math.round((this.rate / PUMP_MAX) * FOOD_MAX); }
  /**
   * How far the cell has swollen, as a percentage of the volume the pump
   * holds it at, and the level the water reaches in the drawn cell. The
   * direction is the salt's: lose the pump and sodium, which is now crowded
   * outside, leaks in - the inside's solute rises, the water follows it in,
   * and the cell fills. Nothing here tracks volume, so the 60% is a model
   * number, not a measurement - see the log.
   */
  get swellPct() { return Math.round(100 + 60 * (1 - this.gradStrength)); }
  /** The level of that water in the drawn cell, 0..1, rising as the cell fills. */
  get waterLevel() { return 0.55 + 0.45 * (1 - this.gradStrength); }
  /** The total positive charge inside, for anything that wants the raw count. */
  get qTotal() { return this.naIn + this.kIn; }
  /**
   * "The ions hold still" is measured, not guessed. The crowd is steady when
   * what the leaks bring in each second is what the pump carries back out:
   * three sodium out and two potassium in against the two fluxes. At the rate
   * the leaks actually demand both differences are zero, and nowhere else are
   * they both small at once, so a pump turning too slowly reads as pumping.
   * (A half-second window on the inside's total cation does not work: that
   * total plateaus and turns back while the two sides are still levelling.)
   */
  get steady() {
    return this.onTarget
      && Math.abs(this.fluxNa - 3 * this.rate) < 0.5
      && Math.abs(this.fluxK - 2 * this.rate) < 0.5;
  }
  /** Is the crowd still the one the slide measured, 10x and 30x, within a fifth? */
  get onTarget() { return this.naRatio < 12.5 && this.kRatio < 37.5; }
  get flat() { return this.gradStrength < 0.15; }
  /** The rate that would hold the crowd still at this leak. */
  get holdRate() { return HOLD * this.leak; }

  /** One step of one drawn turn, by hand (the explain scene's walkthrough). */
  stepTurn() { this.turn = (this.turn + 1 / TURN.length) % 1; }

  step(d) {
    this.t += d;
    this.fluxNa = LEAK_NA * this.leak * Math.max(0, this.naOut - this.naIn);
    this.fluxK = LEAK_K * this.leak * Math.max(0, this.kIn - this.kOut);
    // The pump can only turn as fast as the leak feeds it, plus what its own
    // standing stock of sodium covers for a second and a half. Without the
    // feed term the pump would stall far below the rate that holds the crowd.
    const feed = this.fluxNa / 3;
    const r = Math.min(this.rate, feed + Math.max(0, (this.naIn - 1.5) / 1.5));
    const oNa = 3 * r * d, oK = 2 * r * d;
    this.naIn += this.fluxNa * d - oNa; this.naOut += oNa - this.fluxNa * d;
    this.kIn += oK - this.fluxK * d; this.kOut += this.fluxK * d - oK;
    if (this.naIn < 0) { this.naOut += this.naIn; this.naIn = 0; }
    if (this.kIn < 0) { this.kOut += this.kIn; this.kIn = 0; }
    if (this.naOut < 0) { this.naIn += this.naOut; this.naOut = 0; }
    if (this.kOut < 0) { this.kIn += this.kOut; this.kOut = 0; }
    this.coins += r * d;
    if (!this.paused && this.awake) { this.turn += d / TURN_S; if (this.turn >= 1) this.turn -= 1; }
  }

  /** How many of a crowd's DOTS are lit, 0..DOTS. */
  lit(species, side) {
    const v = side === 'out' ? (species === 'na' ? this.naOut : this.kOut)
                              : (species === 'na' ? this.naIn : this.kIn);
    const ref = species === 'na' ? NA_OUT0 : K_IN0;
    return Math.max(0, Math.min(DOTS, Math.round((DOTS * v) / ref)));
  }
}

// -- Drawing -------------------------------------------------------------------

/** An ion: a flat ball, one darker cushion under it, one lighter highlight. */
export function drawIon(ctx, c, x, y, r, col, sign) {
  ctx.beginPath(); ctx.arc(x, y + r * 0.14, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  if (r >= 5) {
    ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.28, r * 0.16, -0.5);
    ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  }
  if (sign && r >= 6) {
    const s = r * 0.36;
    ctx.strokeStyle = darken(col, 0.62);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
    ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
    ctx.stroke();
  }
}

/** The warm wall, the bench, and the glass slide the dish stands on. */
export function drawBack(ctx, c) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 10, 670, L.shelf);
  const s = L.slide;
  rr(ctx, s.x, s.y + 3, s.w, s.h, 6);
  ctx.fillStyle = darken(mix(c.bgSurface, c.glass, 0.45), 0.3); ctx.fill();
  rr(ctx, s.x, s.y, s.w, s.h, 6);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.45); ctx.fill();
  ctx.strokeStyle = alpha(lighten(c.glass, 0.3), 0.9); ctx.lineWidth = 2; ctx.stroke();
}

/** The dish of outside fluid the cell sits in. */
export function drawDish(ctx, c) {
  const d = L.dish;
  const fluid = mix(c.bgDeep, c.water, 0.24);
  rr(ctx, d.x, d.y + 7, d.w, d.h, 24);
  ctx.fillStyle = darken(fluid, 0.34); ctx.fill();
  rr(ctx, d.x, d.y, d.w, d.h, 24);
  ctx.fillStyle = fluid; ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.9); ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(d.x + 34, d.y + 10); ctx.lineTo(d.x + d.w - 34, d.y + 10);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.4), 0.45); ctx.lineWidth = 3; ctx.stroke();
}

/** A rounded rect as a wobbly outline, for a membrane that can strain. */
export function softRR(ctx, x, y, w, h, r, wob = 0, phase = 0) {
  const pts = rrPolyline(x, y, w, h, r);
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const cx = x + w / 2, cy = y + h / 2;
  const m0 = mid(pts[pts.length - 1], pts[0]);
  ctx.beginPath();
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], m = mid(p, pts[(i + 1) % pts.length]);
    if (wob > 0) {
      const dx = p[0] - cx, dy = p[1] - cy, len = Math.hypot(dx, dy) || 1;
      const k = 1 + wob * Math.sin(phase + i * 0.9);
      p[0] = cx + (dx / len) * len * k;
      p[1] = cy + (dy / len) * len * k;
    }
    ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  ctx.closePath();
}

/** A rounded rect as a fine polyline: the path both the wobble and the beads use. */
function rrPolyline(x, y, w, h, r) {
  const pts = [];
  const line = (x0, y0, x1, y1) => { for (let i = 0; i < 6; i++) pts.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6]); };
  const arc = (cx, cy, a0, a1) => { for (let i = 0; i < 8; i++) { const a = a0 + ((a1 - a0) * i) / 8; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  line(x + r, y, x + w - r, y);
  arc(x + w - r, y + r, -Math.PI / 2, 0);
  line(x + w, y + r, x + w, y + h - r);
  arc(x + w - r, y + h - r, 0, Math.PI / 2);
  line(x + w - r, y + h, x + r, y + h);
  arc(x + r, y + h - r, Math.PI / 2, Math.PI);
  line(x, y + h - r, x, y + r);
  arc(x + r, y + r, Math.PI, Math.PI * 1.5);
  return pts;
}

/** n points at even arc-length spacing around a polyline. */
function resample(pts, n) {
  const seg = [];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seg.push(d); total += d;
  }
  const out = [];
  let k = 0, run = 0;
  for (let i = 0; i < n; i++) {
    const want = (i / n) * total;
    let guard = 0;
    while (run + seg[k] < want && guard++ < pts.length) { run += seg[k]; k = (k + 1) % seg.length; }
    const u = seg[k] ? (want - run) / seg[k] : 0;
    const a = pts[k], b = pts[(k + 1) % pts.length];
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  return out;
}

/** The cell's wall: a bilayer band of head beads and tails around the box. */
export function drawMembrane(ctx, c, wob = 0, phase = 0) {
  const b = L.cell, band = L.band;
  const oily = mix(c.bgSurface, c.stroke, 0.5);
  const head = lighten(oily, 0.5), tail = darken(oily, 0.28);
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  softRR(ctx, b.x + band / 2, b.y + band / 2, b.w - band, b.h - band, 14, wob, phase);
  ctx.strokeStyle = darken(oily, 0.4); ctx.lineWidth = band; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = oily; ctx.lineWidth = band - 7; ctx.stroke();
  // head beads on both faces, tails meeting in the oily middle
  const ring = rrPolyline(b.x + band / 2, b.y + band / 2, b.w - band, b.h - band, 14);
  const pts = resample(ring, Math.max(28, Math.round(2 * (b.w + b.h - 2 * band))));
  ctx.lineCap = 'round';
  for (let i = 0; i < pts.length; i++) {
    const [px0, py0] = pts[i];
    if (Math.abs(px0 - L.wallX) < 24) continue;         // the channels and the pump live here
    const k = 1 + wob * Math.sin(phase + i * 0.9);
    const dx = (px0 - cx) * k, dy = (py0 - cy) * k;
    const nl = Math.hypot(dx, dy) || 1;
    const ux = dx / nl, uy = dy / nl;
    ctx.strokeStyle = tail; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px0 - ux * 4, py0 - uy * 4); ctx.lineTo(px0 + ux * 4, py0 + uy * 4);
    ctx.stroke();
    for (const s of [-1, 1]) {
      const bx = px0 + ux * 5.5 * s, by = py0 + uy * 5.5 * s;
      ctx.beginPath(); ctx.arc(bx, by + 1, 3.9, 0, Math.PI * 2);
      ctx.fillStyle = darken(head, 0.55); ctx.fill();
      ctx.beginPath(); ctx.arc(bx, by, 3.9, 0, Math.PI * 2);
      ctx.fillStyle = s < 0 ? darken(head, 0.3) : head; ctx.fill();
    }
  }
}

/** A channel through the wall: a short tube with a charged lining. */
export function drawChannel(ctx, c, y, col, o = {}) {
  const x = L.wallX, w = 19, h = 34;
  rr(ctx, x - w / 2, y - h / 2 + 3, w, h, 9);
  ctx.fillStyle = darken(mix(c.bgSurface, c.stroke, 0.3), 0.3); ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 9);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3); ctx.fill();
  rr(ctx, x - w / 2 + 3.5, y - h / 2 + 5, w - 7, h - 10, 6);
  ctx.fillStyle = mix(c.bgDeep, col, o.open ? 0.55 : 0.2); ctx.fill();
  ctx.strokeStyle = o.open ? col : darken(col, 0.3); ctx.lineWidth = 2.5; ctx.stroke();
}

/** The stream of ions going the wrong way, through one channel. */
export function drawLeak(ctx, c, y, col, flux, t, dir) {
  const n = Math.max(0, Math.min(8, Math.round(flux / 2.6)));
  const x0 = dir > 0 ? L.wallX - 12 : L.wallX + 12;
  const x1 = dir > 0 ? L.wallX + 13 : L.wallX - 13;
  for (let i = 0; i < n; i++) {
    const u = (t * 0.85 + i / 8) % 1;
    drawIon(ctx, c, x0 + (x1 - x0) * u, y + Math.sin(u * Math.PI) * 2.5, 5, col, false);
  }
}

/**
 * The pump: a protein that bends and flips, with a face. o:
 *   q 0..1 through this phase of the turn, phase index, awake, t
 */
export function drawPump(ctx, c, o) {
  const x = L.wallX, y = L.pumpY;
  const col = c[PUMP_COL];
  const k = TURN[o.phase] || TURN[0];
  const q = Math.max(0, Math.min(1, o.q));
  const flip = k.k === 'flip' || k.k === 'flipIn';
  const rock = flip ? Math.sin(q * Math.PI) : 0;
  const inside = k.face === 'in';

  ctx.save();
  // the protein body: a bean that rocks over and springs back
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.4 * rock * (inside ? 1 : -1));
  ctx.scale(1 - 0.2 * rock, 1 + 0.12 * rock);
  if (!o.awake) ctx.globalAlpha *= 0.78;
  ctx.beginPath();
  blobish(ctx, 0, 4, 28, 22, 9, 0.05, o.t * 1.4);
  ctx.fillStyle = darken(col, 0.32); ctx.fill();
  ctx.beginPath();
  blobish(ctx, 0, 0, 28, 22, 9, 0.05, o.t * 1.4);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, -9, -8, 7.5, 4, -0.5);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  // the pocket, on the side that is open right now
  const px = (inside ? 1 : -1) * 22;
  ctx.beginPath(); ctx.arc(px, 0, 11, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.5); ctx.fill();
  ctx.beginPath(); ctx.arc(px, 0, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, col, 0.3); ctx.fill();
  // a face, squinting while it works
  const strain = Math.max(rock, o.awake ? 0.3 : 0);
  for (const s of [-1, 1]) {
    const ex = s * 6.5, ey = -6;
    if (strain > 0.45) {
      ctx.strokeStyle = darken(col, 0.8); ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey + 2); ctx.lineTo(ex + 4, ey - 2);
      ctx.moveTo(ex - 4, ey - 2); ctx.lineTo(ex + 4, ey + 2);
      ctx.stroke();
    } else if (o.awake) {
      ellipse(ctx, ex, ey, 3.8, 4.2); ctx.fillStyle = lighten(col, 0.92); ctx.fill();
      ellipse(ctx, ex + 1.1, ey + 1, 2, 2.2); ctx.fillStyle = darken(col, 0.8); ctx.fill();
    } else {
      ctx.strokeStyle = darken(col, 0.75); ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - 3.8, ey); ctx.lineTo(ex + 3.8, ey); ctx.stroke();
    }
  }
  ctx.strokeStyle = darken(col, 0.7); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  if (o.awake) ctx.arc(0, 7, 4.2, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(0, 9, 3.8, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.stroke();
  ctx.restore();

  // the cargo: three sodium out, two potassium in, one coin
  const ease = (u) => 1 - (1 - u) * (1 - u);
  const put = (colr, dx, dy) => {
    const px = x + dx, py = y + dy;
    ctx.beginPath(); ctx.arc(px, py, 11.5, 0, Math.PI * 2);
    ctx.strokeStyle = lighten(colr, 0.55); ctx.lineWidth = 2.5; ctx.stroke();
    drawIon(ctx, c, px, py, 9, colr, true);
  };
  const na = c[NA_COL], kk = c[K_COL];
  if (k.k === 'naBind') {
    for (let i = 0; i < 3; i++) put(na, 30 + 26 * (1 - ease(q)), -11 + i * 11);
  } else if (k.k === 'naDrop') {
    for (let i = 0; i < 3; i++) put(na, -18 - 40 * ease(q), -11 + i * 11);
  } else if (k.k === 'kBind') {
    for (let i = 0; i < 2; i++) put(kk, -30 - 26 * (1 - ease(q)), -6 + i * 12);
  } else if (k.k === 'kDrop') {
    for (let i = 0; i < 2; i++) put(kk, 18 + 40 * ease(q), -6 + i * 12);
  }
  // the coin comes in from the cell, gives up its end phosphate onto the pump,
  // and the phosphate is dropped back out into the bath
  const coinY = y + 32;
  if (k.k === 'atp') drawCoin(ctx, c, x + 36 - 14 * ease(q), coinY - 26 * ease(q), 10, false);
  else if (k.k === 'phos') {
    drawCoin(ctx, c, x + 22, coinY - 26, 10, true);
    drawIon(ctx, c, x + 22 - 18 * ease(q), coinY - 26 - 20 * ease(q), 5.5, c.warning, false);
  } else if (k.k === 'flip' || k.k === 'naDrop' || k.k === 'kBind') {
    drawCoin(ctx, c, x + 22, coinY - 26, 10, true);
  } else if (k.k === 'phosOut') {
    drawCoin(ctx, c, x - 22, coinY - 26, 10, true);
    drawIon(ctx, c, x - 4 - 40 * ease(q), coinY - 26 - 12 * ease(q), 5.5, c.warning, false);
  }
  ctx.restore();
}

/** A nine-dot track, so the walkthrough shows where it is in the turn. */
export function drawTurnTrack(ctx, c, x, y, phase, col) {
  for (let i = 0; i < TURN.length; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 12, y, i === phase ? 5 : 3.2, 0, Math.PI * 2);
    ctx.fillStyle = i <= phase ? col : darken(col, 0.55);
    ctx.fill();
  }
}

/** The pile of coins the pump is spending this turn. */
export function drawCoinPile(ctx, c, count) {
  const n = Math.max(0, Math.min(16, Math.round(count)));
  if (!n) return;
  for (let i = 0; i < n; i++) {
    drawCoin(ctx, c, L.pile.x + 12 + (i % 4) * 15, L.pile.y + 8 + ((i / 4) | 0) * 9, 7.5, false);
  }
}

/** A titled card of label / value rows. */
export function drawPanel(ctx, c, box, title, rows) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, title, box.x + 12, box.y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
  rows.forEach((r, i) => {
    const ry = box.y + 46 + i * 24;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(r[0], box.x + 12, ry);
    ctx.fillStyle = r[2] || c.accent;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.fillText(r[1], box.x + box.w - 12, ry);
  });
}

/**
 * A voltmeter on two leads: a needle over a scale, and the reading on a
 * screen. o: volts, text.
 */
export function drawMeter(ctx, c, box, o) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const cx = box.x + box.w / 2, cy = box.y + 56, rad = 40;
  // the scale runs from V_FULL at the left to 0 V at the right
  ctx.strokeStyle = alpha(c.stroke, 0.9); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, rad, Math.PI, Math.PI * 2); ctx.stroke();
  for (let i = 0; i <= 4; i++) {
    const a = Math.PI * (1 + i / 4);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (rad - 6), cy + Math.sin(a) * (rad - 6));
    ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    ctx.stroke();
  }
  // the needle: the held reading of -0.07 V sits seven tenths of the way along
  const v = Math.max(V_FULL, Math.min(0, o.volts));
  const a = Math.PI * (1 + Math.max(0, Math.min(1, (v - 0) / V_FULL)));
  ctx.strokeStyle = c.warning; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * (rad - 4), cy + Math.sin(a) * (rad - 4));
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy + 1, 5, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fillStyle = c.warning; ctx.fill();
  // the two leads, and the probes they end in: the bath lead runs higher and
  // further left than the cell lead, so the two never cross
  const wires = [[L.wireY[0], L.probeBath, box.y + 46], [L.wireY[1], L.probeCell, box.y + 34]];
  ctx.strokeStyle = c.stroke; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  for (const [wy, pr, sy] of wires) {
    ctx.beginPath();
    ctx.moveTo(box.x, sy);
    ctx.lineTo(pr.x + 16, sy);
    ctx.lineTo(pr.x + 16, wy);
    ctx.lineTo(pr.x, wy);
    ctx.lineTo(pr.x, pr.y - 6);
    ctx.stroke();
  }
  for (const pr of [L.probeBath, L.probeCell]) {
    ctx.beginPath(); ctx.arc(pr.x, pr.y + 3, 9, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.accent, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(pr.x, pr.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = c.accent; ctx.fill();
    ellipse(ctx, pr.x - 3, pr.y - 3, 3, 2, -0.5);
    ctx.fillStyle = lighten(c.accent, 0.6); ctx.fill();
  }
  // the reading, on a screen with room for the whole number
  rr(ctx, box.x + 10, box.y + box.h - 40, box.w - 20, 32, 8);
  ctx.fillStyle = c.raised; ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.7); ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = c.accent;
  ctx.font = font(c, 800, 19, true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(o.text, cx, box.y + box.h - 23);
}

/** A wobbling low-poly ball, for the protein's soft outline. */
function blobish(ctx, cx, cy, rx, ry, n, wob, phase) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + wob * Math.sin(phase + i * 2.3);
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const p = pts[i], m = mid(p, pts[(i + 1) % n]);
    ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  ctx.closePath();
}

// -- The whole picture, shared by all three scenes --------------------------------

/**
 * The dish's cell: fluid, wall, crowds, the two channels and the pump, in that
 * order. o: { gate, t, wob, water (0..1 to draw a water level, or null), glow }
 */
export function drawCell(ctx, c, o) {
  const g = o.gate;
  const ci = L.cellIn;
  const fill = mix(c.bgSurface, lighten(c.warning, 0.35), 0.3);
  softRR(ctx, ci.x, ci.y + 5, ci.w, ci.h, 12, o.wob || 0, o.t * 0.9);   // the cushion
  ctx.fillStyle = darken(fill, 0.34); ctx.fill();
  softRR(ctx, ci.x, ci.y, ci.w, ci.h, 12, o.wob || 0, o.t * 0.9);
  ctx.fillStyle = fill; ctx.fill();
  softRR(ctx, ci.x + 6, ci.y + 5, ci.w - 12, 8, 4, o.wob || 0, o.t * 0.9);
  ctx.fillStyle = alpha(lighten(fill, 0.5), 0.5); ctx.fill();          // the top highlight
  // the stored fall: the inside edge of the wall warms up as the charge builds
  if (o.glow > 0.02) {
    softRR(ctx, ci.x + 1, ci.y + 1, ci.w - 2, ci.h - 2, 12, o.wob || 0, o.t * 0.9);
    ctx.strokeStyle = alpha(c.accent, 0.08 + 0.42 * o.glow);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (o.water != null) drawWater(ctx, c, o.water, o.t);
  drawCrowd(ctx, c, g);
  drawMembrane(ctx, c, o.wob || 0, o.t * 0.9);
  drawChannel(ctx, c, L.chNaY, c[NA_COL], { open: g.fluxNa > 0.4 });
  drawChannel(ctx, c, L.chKY, c[K_COL], { open: g.fluxK > 0.4 });
  drawLeak(ctx, c, L.chNaY, c[NA_COL], g.fluxNa, o.t, 1);
  drawLeak(ctx, c, L.chKY, c[K_COL], g.fluxK, o.t, -1);
  drawPump(ctx, c, { q: g.q, phase: g.phase, awake: g.awake, t: o.t });
}

/** The four crowds, each showing how many of its dots are lit. */
export function drawCrowd(ctx, c, g) {
  const set = (slots, n, col) => {
    for (let i = 0; i < n; i++) drawIon(ctx, c, slots[i].x, slots[i].y, ION_R, c[col], true);
  };
  set(CROWD.bathNa, g.lit('na', 'out'), NA_COL);
  set(CROWD.bathK, g.lit('k', 'out'), K_COL);
  set(CROWD.cellK, g.lit('k', 'in'), K_COL);
  set(CROWD.cellNa, g.lit('na', 'in'), NA_COL);
}

/** The water inside the cell, rising as the salt comes in. o: 0..1 of the full. */
export function drawWater(ctx, c, o, t) {
  const ci = L.cellIn;
  const top = ci.y + 10 + (1 - o) * (ci.h - 20);
  softRR(ctx, ci.x + 3, ci.y + 3, ci.w - 6, ci.h - 6, 10, 0, t * 0.9);
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(ci.x + 2, top);
  for (let i = 0; i <= 8; i++) {
    const x = ci.x + 2 + ((ci.w - 4) * i) / 8;
    ctx.lineTo(x, top + Math.sin(t * 1.6 + i * 0.8) * 1.6);
  }
  ctx.lineTo(ci.x + ci.w - 2, ci.y + ci.h);
  ctx.lineTo(ci.x + 2, ci.y + ci.h);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.3); ctx.fill();
  ctx.strokeStyle = alpha(c.water, 0.95); ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  // the seeping in, one droplet at a time, out of the bath and through the wall
  const n = Math.max(0, Math.min(6, Math.round((o - 0.5) * 12)));
  for (let i = 0; i < n; i++) {
    const u = (t * 0.7 + i / 6) % 1;
    drawIon(ctx, c, L.wallX - 44 + 62 * u, L.chKY + 26 + Math.sin(u * Math.PI) * 4, 5, c.water, false);
  }
}

export { drawCoin, leader };

/** The voltmeter, on its two leads, with the reading on the card. */
export function drawMeterCard(ctx, c, g, age, o = {}) {
  drawMeter(ctx, c, L.panel, {
    volts: g.volts,
    text: o.volt || `${g.volts.toFixed(2)} V`,
  });
}

/** The wall card: what the two channels and the pump are each doing. */
export function drawWallCard(ctx, c) {
  const wc = L.wallCard;
  drawCard(ctx, c, wc.x, wc.y, wc.w, wc.h);
  let px = wc.x + 12;
  px += pill(ctx, c, 'Na in', px, wc.y + 14, { bg: c[NA_COL], size: 14, align: 'left' }).w + 8;
  pill(ctx, c, 'K out', px, wc.y + 14, { bg: c[K_COL], size: 14, align: 'left' });
  let qx = wc.x + 12;
  qx += pill(ctx, c, '3 Na out', qx, wc.y + 52, { bg: c[NA_COL], size: 14, align: 'left' }).w + 8;
  pill(ctx, c, '2 K in', qx, wc.y + 52, { bg: c[K_COL], size: 14, align: 'left' });
}

/** The voltmeter, the ledger and the wall card, the same in all three scenes. */
export function drawReadouts(ctx, c, g, age, o = {}) {
  drawMeterCard(ctx, c, g, age, o);
  drawPanel(ctx, c, L.card, o.title || 'the cell says', o.rows || [
    ['sodium', `${g.naRatio.toFixed(1)}\u00d7 out`, c[NA_COL]],
    ['potassium', `${g.kRatio.toFixed(1)}\u00d7 in`, c[K_COL]],
    ['ATP spent', `${g.coinsPerSec.toFixed(1)} /s`, c.warning],
    ['of your food', `${g.foodPct}%`, c.accent],
  ]);
  drawWallCard(ctx, c);
}
