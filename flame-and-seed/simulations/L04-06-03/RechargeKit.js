/**
 * RechargeKit - L04-06-03 "Spend and recharge": the coin (ATP), the till (a
 * cell's ATP pool), the charger (whatever pushes the third phosphate back on)
 * and the shop that spends them. Every scene in this folder draws from here and
 * runs on the Shop model below, so the observe run, the labelled explain and
 * Kabir's what-if are plainly the same shop.
 *
 * The lesson's own numbers:
 *   s02  "Start with a hundred coins, all charged" -> the till holds 100
 *   s03  "a few hundred coins in the till at any moment ... spend it for a
 *        small uphill step, recharge it with a bigger fall" -> 30.5 kJ/mol out,
 *        61 kJ/mol back in, so a recharge is exactly twice the coin
 *   s05  "bankrupt in four seconds. He tries a larger till. Twelve seconds."
 *        -> 32 coins and 96 coins at the normal 8 jobs a shop second
 *   s02  "job rate (slow, normal, sprint)" -> 4, 8 and 16 jobs a shop second
 *
 * The numbers this kit adds, because no slide states them (all in the log):
 *   30.5 kJ/mol is the course's own ATP fall (shared/WaterKit ATP_FALL), so one
 *   coin pays for one small uphill step, and a recharge costs 61 kJ/mol: the
 *   bigger fall, and the reason the charger's bar is twice the jobs' bar. The
 *   step's own size is never stated by the lesson, so it is drawn without a
 *   number and the part of the fall it does not use is shown as heat, which is
 *   what coupling wastes (III.8).
 *   The rates are 4, 8 and 16 jobs a shop second, so 100 coins empty in 12.5 s
 *   at normal with the charger off, 32 in 4.0 s and 96 in 12.0 s: the four and
 *   twelve seconds s05 states. The first job actually fails one job after the
 *   till empties, so the scene reports the two numbers and keeps them apart -
 *   "till empty" and "first fail".
 *   One million coin cycles a shop second is the pool rate s03 states, drawn as
 *   a counter that reaches 1,000,000. It is a TURNOVER RATE, not a headcount: a
 *   cell holds of the order of a billion ATP and cycles them many millions of
 *   times a second, so no scene here labels the 1,000,000 as a number of coins.
 *
 * Time on screen: a run is at most RUN_S shop seconds and always ends, so the
 * loop can park (busy() in each scene).
 *
 * Glyphs are built from code points, so every file here stays plain ASCII.
 */
import {
  W, H, rr, ellipse, blob, stadium, mix, alpha, lighten, darken, font, mulberry32,
  pill, popAt, leader, sparkle, drawWall, drawShelf, drawCard, drawCoin, drawClockIcon,
} from '../shared/HillKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';

export const ARROW = String.fromCharCode(0x2192);
export const UP = String.fromCharCode(0x2191);
export const DOT = String.fromCharCode(0xb7);
export const TIMES = String.fromCharCode(0x00d7);
export const DEG = String.fromCharCode(0x00b0);

// -- the numbers ----------------------------------------------------------------

/** kJ per mole one ATP coin pays for one small uphill step (the course's own). */
export const ATP_FALL = 30.5;
/** kJ per mole a recharge costs: the bigger fall the charger runs on. */
export const CHARGE_KJ = 61;
/** Jobs a shop second, at each of the three rates s02 names. */
export const JOB_RATES = { slow: 4, normal: 8, sprint: 16 };
export const RATE_LABEL = { slow: 'slow', normal: 'normal', sprint: 'sprint' };
/** Till sizes: s02's hundred, s03's "a few hundred", and Kabir's two (s05). */
export const TILL_LABEL = { hundred: '100 coins', threeHundred: '300 coins', k32: '32 coins', k96: '96 coins' };
export const SMALL_TILL = 32, BIG_TILL = 96;
export const RUN_S = 20;                 // a run never lasts longer than this
export const KABIR_RUN_S = 14;           // 12.0 s to empty the big till, then the dead shop
export const EXPLAIN_RUN_S = 7.5;        // the till, at sprint, in the explain scene
export const FLIGHT = 0.36;              // a coin's flight from the till to a job
export const GRACE = 1.2;                // the dead shop is shown this long, then the run ends
export const KJ_MAX = CHARGE_KJ * 20;    // 1220 kJ/s: the longest bar on the panel
export const BAYS = 3;                   // lift, build, pump
export const BAY_LABEL = ['lift', 'build', 'pump'];

/** Drawn coins per till, and what one of them stands for. */
export const DRAW_SLOTS = 16;
export function slotsFor(total) { return (total === 100 || total === 300) ? 20 : DRAW_SLOTS; }
export function eachDrawn(total) { return total / slotsFor(total); }
/** "20 drawn: 5 each", "16 drawn: 2 each": the till is drawn, not counted. */
export function scaleNote(total) {
  const e = eachDrawn(total);
  return `${slotsFor(total)} drawn: ${Number.isInteger(e) ? e : e.toFixed(1)} each`;
}

// -- layout: the shop -----------------------------------------------------------

export const L = {
  top: 28,
  till: { x: 24, y: 70, w: 204, h: 126 },
  shelf: 196,
  charger: { x: 268, y: 58, w: 130, h: 138 },
  bayX: [24, 148, 272],
  bayW: 116,
  counter: 356,
  led: { x: 400, y: 62, w: 264, h: 114 },
  run: { x: 400, y: 188, w: 264, h: 114 },
  falls: { x: 400, y: 314, w: 264, h: 114 },
  chipFront: 400,
  chipFront2: 442,
  chipHint: 484,
  chipRight: 462,
};

/** A colour per job bay, so the three machines are told apart at a glance. */
export const BAY_COL = ['s1', 's6', 's7'];

/** Shop hours: the small till in Kabir's world, at the normal rate, empties in 4.0 s. */
export function emptySeconds(total, rateKey) { return total / JOB_RATES[rateKey]; }

// -- the model ------------------------------------------------------------------

/**
 * One shop. The till holds `total` coins; `charged` of them still carry their
 * third phosphate and `total - charged` are spent (two phosphates). A job takes
 * one charged coin and counts when its coin lands in a bay; with no charged
 * coin the job fails. The charger is a RATE of coins a second, and it can only
 * move coins the jobs are actually spending - so with the till empty nothing
 * moves and the shop stays dead, which is the whole of s05.
 *
 * `chargerOn` false is Kabir's world: the switch is off and nothing recharges.
 */
export class Shop {
  constructor(o = {}) {
    this.rate = o.rate ?? 'normal';
    this.total = o.total ?? 100;
    this.charger = o.charger ?? 0;
    this.chargerOn = o.chargerOn ?? true;
    this.runS = o.runS ?? RUN_S;
    this.grace = o.grace ?? GRACE;
    this.reset();
  }

  reset() {
    this.charged = this.total;
    this.t = 0;
    this.done = 0;
    this.failed = 0;
    this.firstFail = null;
    this.emptyAt = null;
    this.bankruptAt = null;
    this.on = false;
    this.finished = false;
    this._acc = 0;
    this._bay = 0;
    this._flights = [];
    this._work = [0, 0, 0];
    this._dry = [0, 0, 0];
    return this;
  }

  run() {
    if (this.finished || this.bankruptAt != null) this.reset();
    this.on = true;
    this.finished = false;
    return this;
  }

  stop() { this.on = false; this.finished = true; }

  get jobRate() { return JOB_RATES[this.rate]; }
  get spent() { return Math.max(0, this.total - this.charged); }
  /** Coins in flight from the till to a bay, newest last. */
  get flights() { return this._flights; }
  /** Seconds each bay has been working, and how long its dry flash lasts. */
  get bayWork() { return this._work; }
  get bayDry() { return this._dry; }
  /** Coins a second the charger can move while the shop has work to pay for. */
  get chargeRate() { return this.chargerOn ? Math.min(this.charger, this.jobRate) : 0; }
  /** Coins a second the till gains (negative: it is falling). */
  get net() { return this.chargeRate - this.jobRate; }
  /** The rate that keeps up exactly: the coin costs twice what a job spends. */
  get exact() { return this.chargerOn && this.charger === this.jobRate; }
  get dry() { return this.charged <= 1e-6; }
  get inKJ() { return this.dry ? 0 : CHARGE_KJ * this.chargeRate; }
  get outKJ() { return ATP_FALL * this.jobRate; }
  /** The part of the charger's fall it can never use: there is nothing spent. */
  get overKJ() { return this.chargerOn ? CHARGE_KJ * Math.max(0, this.charger - this.jobRate) : 0; }
  /** Seconds until the till is empty at the present rates; null when it keeps up. */
  get estEmptyS() { return this.net < 0 ? this.total / -this.net : null; }
  get leftS() { return Math.max(0, this.runS - this.t); }

  step(d) {
    if (!this.on || this.finished) return;
    this.t += d;
    const rate = this.jobRate;
    this._acc += rate * d;
    let n = Math.floor(this._acc);
    this._acc -= n;
    while (n-- > 0) {
      const b = this._bay;
      if (this.charged >= 1) {
        this.charged -= 1;
        this.done += 1;
        this._flights.push({ b, u: 0 });
        this._work[b] = 0;
      } else {
        this.failed += 1;
        this._dry[b] = 0.5;
        if (this.firstFail == null) this.firstFail = this.t;
        if (this.bankruptAt == null) this.bankruptAt = this.t;
      }
      this._bay = (b + 1) % BAYS;
    }
    for (const f of this._flights) f.u += d / FLIGHT;
    this._flights = this._flights.filter((f) => f.u < 1);
    for (let i = 0; i < BAYS; i++) {
      this._work[i] += d;
      if (this._dry[i] > 0) this._dry[i] -= d;
    }
    // The charger is a rate, and it can only move what the jobs are spending.
    if (this.chargerOn && this.charged > 0) {
      const move = Math.min(this.charger * d, Math.min(rate, this.charged) * d, this.spent);
      this.charged += move;
    }
    if (this.dry && this.emptyAt == null) this.emptyAt = this.t;
    if (this.t >= this.runS) this.finished = true;
    else if (this.bankruptAt != null && this.t >= this.bankruptAt + this.grace) this.finished = true;
    if (this.finished) this.on = false;
  }
}

/** One coin per ten numbers, so a count never shows a decimal. */
export function whole(v) { return Math.max(0, Math.round(v)); }
/** Seconds to one decimal, the way every clock in this course reads. */
export function secs(v) { return `${(Math.round(v * 10) / 10).toFixed(1)} s`; }

// -- the shop counter -----------------------------------------------------------

/** The counter the whole shop stands on: a plank with a cushion and a highlight,
 *  then a front board whose seams are strokes (a thin fillRect under a chip
 *  reads as that chip's container to the legibility check). */
export function drawCounter(ctx, c, y = L.counter) {
  const wood = darken(c.wood, 0.44);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fillRect(0, y + 5, 396, 14);
  ctx.fillStyle = wood;
  ctx.fillRect(0, y, 396, 14);
  ctx.fillStyle = lighten(wood, 0.24);
  ctx.fillRect(0, y + 1, 396, 4);
  const front = darken(wood, 0.16);
  ctx.fillStyle = darken(front, 0.35);
  ctx.fillRect(0, y + 18, 396, 520 - y - 18);
  ctx.fillStyle = front;
  ctx.fillRect(0, y + 14, 396, 520 - y - 14);
  ctx.strokeStyle = darken(front, 0.3);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const sx of [66, 198, 330]) { ctx.moveTo(sx, y + 16); ctx.lineTo(sx, 520); }
  ctx.stroke();
}

/** The shelf the till drawer sits on. */
export function drawTillShelf(ctx, c) {
  drawShelf(ctx, c, 16, 240, L.shelf);
}

// -- the till: an open drawer of coins -------------------------------------------

/**
 * The till, drawn as a drawer with slotsFor(total) coins in two rows. The coins
 * show the PROPORTION charged (gold) against spent (dim), and the note under the
 * title says how many real coins one drawn coin stands for, so nothing here is
 * silently miscounted. o: { box, total, charged, title, note }
 */
export function drawTill(ctx, c, o) {
  const { x, y, w, h } = o.box ?? L.till;
  const wood = darken(c.wood, 0.3);
  const slots = slotsFor(o.total);
  const cols = slots / 2;
  rr(ctx, x, y + 5, w, h, 10);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = wood;
  ctx.fill();
  // the well the coins sit in
  rr(ctx, x + 8, y + 26, w - 16, h - 34, 8);
  ctx.fillStyle = darken(wood, 0.5);
  ctx.fill();
  rr(ctx, x + 8, y + 26, w - 16, 5, 2.5);
  ctx.fillStyle = lighten(wood, 0.3);
  ctx.fill();
  // the drawer front and its pull
  rr(ctx, x + 6, y + h - 6, w - 12, 16, 6);
  ctx.fillStyle = darken(wood, 0.2);
  ctx.fill();
  rr(ctx, x + w / 2 - 26, y + h - 3, 52, 9, 4.5);
  ctx.fillStyle = mix(c.warning, c.bgSurface, 0.3);
  ctx.fill();

  pill(ctx, c, o.title, x + 14, y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
  if (o.note) {
    // the note sits on the dark well inside the drawer, so it is brightened
    // labelMuted rather than the muted token itself
    ctx.fillStyle = lighten(c.labelMuted, 0.45);
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.note, x + 14, y + 44);
  }
  // two rows: charged first, then spent
  const dx = (w - 44) / (cols - 1), r = cols > 8 ? 7 : 8;
  const rowY = [y + 70, y + 98];
  const drawn = Math.round((o.charged / o.total) * slots);
  for (let i = 0; i < slots; i++) {
    const cx = x + 22 + (i % cols) * dx;
    const cy = rowY[Math.floor(i / cols)];
    drawCoin(ctx, c, cx, cy, r, i >= drawn);
  }
  // the level bar under the coins: charged gold, spent dim
  const bw = w - 32, by = y + h - 22;
  rr(ctx, x + 16, by, bw, 10, 5);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.6);
  ctx.fill();
  const u = Math.max(0, Math.min(1, o.charged / o.total));
  if (u > 0.001) {
    rr(ctx, x + 16, by, Math.max(5, bw * u), 10, 5);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
}

// -- the charger and Kabir's switch -----------------------------------------------

/** A sagging cable with a plug at each end, drawn as strokes so the sag never
 *  reads as a panel. */
export function drawCable(ctx, c, x1, y1, x2, y2, col, sag = 16) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2);
  ctx.stroke();
  for (const [px, py] of [[x1, y1], [x2, y2]]) {
    rr(ctx, px - 7, py - 3, 14, 12, 3);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, px - 6, py - 6, 12, 11, 3);
    ctx.fillStyle = mix(c.stroke, col, 0.45);
    ctx.fill();
  }
  ctx.restore();
}

/** The charger: a steel box on the wall with a big rate dial, a lamp and a
 *  socket. o: { box, rate, max, live } */
export function drawCharger(ctx, c, o) {
  const { x, y, w, h } = o.box ?? L.charger;
  const steel = mix(c.labelMuted, c.bgSurface, 0.12);
  rr(ctx, x, y + 5, w, h, 11);
  ctx.fillStyle = darken(steel, 0.42);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, x + 7, y + 5, w - 14, 6, 3);
  ctx.fillStyle = lighten(steel, 0.4);
  ctx.fill();
  pill(ctx, c, 'the charger', x + w / 2, y + 18, { bg: c.s5, size: 14 });
  const cx = x + w / 2, cy = y + 76, r = 32;
  // the dial track
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
  ctx.strokeStyle = darken(steel, 0.4);
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();
  const u = Math.max(0, Math.min(1, (o.rate ?? 0) / (o.max || 1)));
  if (u > 0.004) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * u);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 8;
    ctx.stroke();
  }
  // the needle
  const a = Math.PI * 0.75 + Math.PI * 1.5 * u;
  ctx.save();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  // the reading, untransformed so the legibility check can place it
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 22, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(whole(o.rate ?? 0)), cx, cy - 14);
  // the lamp: lit only when the charger is actually moving coins
  const lit = o.live !== false && (o.rate ?? 0) > 0;
  ctx.beginPath();
  ctx.arc(x + w - 20, y + h - 22, 8, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.6);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w - 20, y + h - 22, 5, 0, Math.PI * 2);
  ctx.fillStyle = lit ? c.warning : mix(c.warning, c.bgSurface, 0.72);
  ctx.fill();
}

/** Kabir's switch: the same wall plate, with a rocker that stands up when the
 *  charger is on and lies down when it is off. o: { box, on } */
export function drawSwitch(ctx, c, o) {
  const { x, y, w, h } = o.box ?? L.charger;
  const steel = mix(c.labelMuted, c.bgSurface, 0.12);
  rr(ctx, x, y + 5, w, h, 11);
  ctx.fillStyle = darken(steel, 0.42);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, x + 7, y + 5, w - 14, 6, 3);
  ctx.fillStyle = lighten(steel, 0.4);
  ctx.fill();
  pill(ctx, c, "Kabir's switch", x + w / 2, y + 18, { bg: c.s4, size: 14 });
  const cx = x + w / 2, cy = y + 78;
  // the rocker
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(o.on ? -0.42 : 0.42);
  rr(ctx, -26, -32, 52, 64, 9);
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  rr(ctx, -24, -34, 48, 62, 9);
  ctx.fillStyle = o.on ? mix(c.good, c.bgSurface, 0.2) : mix(c.bad, c.bgSurface, 0.2);
  ctx.fill();
  rr(ctx, -18, -28, 36, 21, 6);
  ctx.fillStyle = lighten(o.on ? c.good : c.bad, 0.45);
  ctx.fill();
  ctx.restore();
  // ON beside the rocker and OFF below it, so the plate names its own states
  pill(ctx, c, 'ON', cx - 44, cy - 30, { bg: c.good, size: 14 });
  pill(ctx, c, 'OFF', cx - 44, cy + 30, { bg: c.bad, size: 14 });
  const lit = !!o.on;
  ctx.beginPath();
  ctx.arc(x + w - 20, y + h - 22, 8, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.6);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w - 20, y + h - 22, 5, 0, Math.PI * 2);
  ctx.fillStyle = lit ? c.warning : mix(c.warning, c.bgSurface, 0.72);
  ctx.fill();
}

// -- panels, bars and rows --------------------------------------------------------

/** A card with a title chip on its top-left edge. o: { x, y, w, h, titleBg, tint, line } */
export function drawPanel(ctx, c, title, o = {}) {
  const { x, y, w, h } = o;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = o.tint ? mix(c.bgSurface, o.tint, 0.22) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = o.line ?? alpha(c.stroke, 0.85);
  ctx.lineWidth = o.line ? 3 : 2;
  ctx.stroke();
  if (title) pill(ctx, c, title, x + 14, y, { bg: o.titleBg ?? c.labelMuted, size: 14, align: 'left' });
  return { x, y, w, h };
}

export function drawTick(ctx, x, y, r, col) {
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.6, y);
  ctx.lineTo(x - r * 0.15, y + r * 0.5);
  ctx.lineTo(x + r * 0.65, y - r * 0.5);
  ctx.stroke();
  ctx.restore();
}

export function drawCross(ctx, x, y, r, col) {
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
  ctx.stroke();
  ctx.restore();
}

/** A bar: the track, the pale capacity behind it and the solid part of it. */
export function drawBar(ctx, c, x, y, w, h, o) {
  const u = Math.max(0, Math.min(1, (o.value ?? 0) / (o.max || 1)));
  const cap = Math.max(0, Math.min(1, (o.cap ?? 0) / (o.max || 1)));
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.7);
  ctx.fill();
  if (cap > u + 0.001) {
    rr(ctx, x, y, Math.max(h, w * cap), h, h / 2);
    ctx.fillStyle = mix(c.bgSurface, o.col, 0.22);
    ctx.fill();
  }
  if (u > 0.002) {
    rr(ctx, x, y, Math.max(h, w * u), h, h / 2);
    ctx.fillStyle = o.col;
    ctx.fill();
  }
  if (o.mark != null && o.mark > 0) {
    const mu = Math.max(0, Math.min(1, o.mark / (o.max || 1)));
    ctx.save();
    ctx.strokeStyle = o.markCol ?? c.label;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x + w * mu, y - 4);
    ctx.lineTo(x + w * mu, y + h + 4);
    ctx.stroke();
    ctx.restore();
  }
}

/** kJ with one decimal only when it needs one: 30.5 stays 30.5, 61 stays 61. */
export function kj(v) {
  const n = Math.round(v * 10) / 10;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/** One labelled rate row: the label and its number on one line, the bar under.
 *  o: { label, value, max, cap, col, mark, markCol, unit, showValue } */
export function drawRateRow(ctx, c, x, y, w, o) {
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.label, x, y);
  if (o.showValue !== false) {
    ctx.fillStyle = o.col;
    ctx.font = font(c, 800, 18, true);
    ctx.textAlign = 'right';
    ctx.fillText(`${o.text ?? kj(o.value)} ${o.unit ?? 'kJ/s'}`, x + w, y);
  }
  drawBar(ctx, c, x, y + 10, w, 14, o);
}

/** One labelled count row: the label left, the number right, nothing under. */
export function drawNumRow(ctx, c, x, y, w, label, value, col, size = 20) {
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y);
  if (value === '' || value == null) return;
  ctx.fillStyle = col ?? c.label;
  ctx.font = font(c, 800, size, true);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w, y);
}

/** Two labelled numbers side by side, each label over a big figure, with a split
 *  bar under them. o: { rows: [{ label, value, col }], u, colA, colB, note } */
export function drawTallPair(ctx, c, x, y, w, o) {
  const cw = w / o.rows.length;
  o.rows.forEach((r, i) => {
    const cx = x + i * cw;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.label, cx, y);
    ctx.fillStyle = r.col;
    ctx.font = font(c, 800, 26, true);
    ctx.fillText(r.value, cx, y + 26);
  });
  const u = Math.max(0, Math.min(1, o.u ?? 0));
  rr(ctx, x, y + 46, w, 12, 6);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.7);
  ctx.fill();
  if (u > 0.002) {
    rr(ctx, x, y + 46, Math.max(6, w * u), 12, 6);
    ctx.fillStyle = o.colA;
    ctx.fill();
  }
  if (u < 0.998) {
    const sw = Math.max(6, w * (1 - u) - 2);
    rr(ctx, x + w * u + 1, y + 46, sw, 12, 6);
    ctx.fillStyle = o.colB;
    ctx.fill();
  }
  if (o.note) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.note, x, y + 74);
  }
}

// -- the three jobs ---------------------------------------------------------------

/**
 * One job bay's machine: a plinth, a body with a face, and a moving part that is
 * what the job actually is. The cycle is driven by `u` (0..1) so a bot that is
 * being fed coins works continuously and a bot with no coin stops with x-eyes.
 * o: { u, kind, dry, t, col, s }
 */
export function drawJobBot(ctx, c, cx, base, o) {
  const s = o.s ?? 1;
  ctx.save();
  if (s !== 1) {
    ctx.translate(cx, base);
    ctx.scale(s, s);
    ctx.translate(-cx, -base);
  }
  const u = o.u < 0 ? 0 : o.u;
  const busy = o.u >= 0;
  const col = o.col ?? c.s1;
  const skin = lighten(mix(c.flame, c.warning, 0.42), 0.3);
  const ink = darken(skin, 0.66);
  // plinth
  stadium(ctx, cx - 38, base - 12, 76, 14);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  stadium(ctx, cx - 36, base - 14, 72, 14);
  ctx.fillStyle = mix(col, c.bgSurface, 0.45);
  ctx.fill();
  // body: narrow, so the lane to its right is free for the job's own moving part
  rr(ctx, cx - 24, base - 88, 48, 74, 15);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  rr(ctx, cx - 22, base - 90, 44, 72, 15);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, cx - 9, base - 78, 10, 5, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.75);
  ctx.fill();
  // the face
  const ey = base - 66, er = 6.2, ex = 8.5;
  for (const sg of [-1, 1]) {
    if (!busy) {
      ctx.beginPath();
      ctx.moveTo(cx + sg * ex - er * 0.85, ey - er * 0.85);
      ctx.lineTo(cx + sg * ex + er * 0.85, ey + er * 0.85);
      ctx.moveTo(cx + sg * ex + er * 0.85, ey - er * 0.85);
      ctx.lineTo(cx + sg * ex - er * 0.85, ey + er * 0.85);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, cx + sg * ex, ey, er, er * 1.15);
      ctx.fillStyle = lighten(skin, 0.9);
      ctx.fill();
      ellipse(ctx, cx + sg * ex + er * 0.3, ey + er * 0.35, er * 0.55, er * 0.6);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (busy) ctx.arc(cx, base - 50, 7.5, 0.16 * Math.PI, 0.84 * Math.PI);
  else ctx.arc(cx, base - 43, 7.5, 1.16 * Math.PI, 1.84 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (busy) {
    for (const sg of [-1, 1]) {
      ellipse(ctx, cx + sg * 17, base - 44, 5, 3);
      ctx.fillStyle = alpha(c.s4, 0.4);
      ctx.fill();
    }
  }
  // arms: the left one swings free, the right one reaches into the prop lane
  for (const sg of [-1, 1]) {
    const sw = busy ? Math.sin(u * Math.PI * 2 + sg) * 5 : 0;
    ctx.beginPath();
    ctx.moveTo(cx + sg * 19, base - 62);
    ctx.lineTo(cx + sg * 28, base - 46 + sw);
    ctx.strokeStyle = darken(skin, 0.24);
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.kind === 0) drawLift(ctx, c, cx, base, u, busy);
  else if (o.kind === 1) drawBuild(ctx, c, cx, base, u, busy);
  else drawPump(ctx, c, cx, base, u, busy);
  // the plinth lamp: green while it has work, red while it has none
  ctx.beginPath();
  ctx.arc(cx, base - 8, 6, 0, Math.PI * 2);
  ctx.fillStyle = busy ? c.good : c.bad;
  ctx.fill();
  ctx.restore();
}

/** The lift: a jib, a rope, and a crate that goes up. */
function drawLift(ctx, c, cx, base, u, busy) {
  const mast = darken(c.waste, 0.1);
  ctx.beginPath();
  ctx.moveTo(cx - 36, base - 14);
  ctx.lineTo(cx - 36, base - 124);
  ctx.strokeStyle = mast;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 36, base - 120);
  ctx.lineTo(cx + 40, base - 120);
  ctx.strokeStyle = darken(mast, 0.25);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 36, base - 104);
  ctx.lineTo(cx - 16, base - 120);
  ctx.strokeStyle = darken(mast, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
  const y = busy ? base - 44 - 54 * u : base - 44;
  ctx.beginPath();
  ctx.moveTo(cx + 38, base - 120);
  ctx.lineTo(cx + 38, y);
  ctx.strokeStyle = mast;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const wood = c.wood;
  rr(ctx, cx + 22, y, 32, 24, 5);
  ctx.fillStyle = darken(wood, 0.45);
  ctx.fill();
  rr(ctx, cx + 24, y - 3, 28, 22, 5);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 30, y - 2); ctx.lineTo(cx + 46, y - 2);
  ctx.moveTo(cx + 30, y + 7); ctx.lineTo(cx + 46, y + 7);
  ctx.strokeStyle = darken(wood, 0.4);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The builder: a stack that grows by one brick over the cycle. */
function drawBuild(ctx, c, cx, base, u, busy) {
  const brick = mix(c.s6, c.bgDeep, 0.08);
  const n = busy ? Math.min(3, Math.floor(u * 3.4)) : 1;
  for (let i = 0; i < n; i++) {
    const by = base - 24 - i * 15;
    rr(ctx, cx + 22, by, 30, 14, 3);
    ctx.fillStyle = darken(brick, 0.4);
    ctx.fill();
    rr(ctx, cx + 24, by - 2, 26, 14, 3);
    ctx.fillStyle = brick;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 37, by - 2); ctx.lineTo(cx + 37, by + 12);
    ctx.strokeStyle = darken(brick, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (busy && u > 0.68) {
    const k = (u - 0.68) / 0.32;
    const top = base - 24 - 3 * 15;
    rr(ctx, cx + 24 + 16 * k, top - 22 * (1 - k), 24, 12, 3);
    ctx.fillStyle = mix(brick, c.bgSurface, 0.4);
    ctx.fill();
  }
}

/** The pump: a bellows that squashes and a bead of water that climbs. */
function drawPump(ctx, c, cx, base, u, busy) {
  const hose = darken(c.labelMuted, 0.2);
  const sy = busy ? Math.sin(u * Math.PI) : 0;
  const bh = 26 - sy * 14;
  rr(ctx, cx + 22, base - 24 - bh, 30, bh, 7);
  ctx.fillStyle = darken(c.waste, 0.35);
  ctx.fill();
  rr(ctx, cx + 24, base - 27 - bh, 26, bh, 7);
  ctx.fillStyle = mix(c.waste, c.bgSurface, 0.22);
  ctx.fill();
  ctx.beginPath();
  for (let i = 1; i < 3; i++) {
    const ry = base - 27 - bh + (bh / 3) * i;
    ctx.moveTo(cx + 27, ry); ctx.lineTo(cx + 47, ry);
  }
  ctx.strokeStyle = darken(c.waste, 0.3);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 37, base - 27 - bh);
  ctx.lineTo(cx + 37, base - 78);
  ctx.strokeStyle = hose;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (busy) {
    for (let i = 0; i < 2; i++) {
      const k = (u * 2 + i * 0.5) % 1;
      ctx.beginPath();
      ctx.arc(cx + 37, base - 84 - k * 22, 4.5 - k * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.water, 1 - k * 0.8);
      ctx.fill();
    }
  }
  // the spout and its jet
  rr(ctx, cx + 27, base - 96, 20, 12, 5);
  ctx.fillStyle = darken(hose, 0.2);
  ctx.fill();
  rr(ctx, cx + 29, base - 98, 16, 11, 5);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3);
  ctx.fill();
  if (busy) {
    const k = (u * 2) % 1;
    ctx.beginPath();
    ctx.moveTo(cx + 37, base - 102);
    ctx.lineTo(cx + 37, base - 102 - 13 * Math.sin(k * Math.PI));
    ctx.strokeStyle = alpha(c.water, 0.85);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A coin in flight from the till to a bay: it shrinks in the middle of the arc,
 *  so it never sits at the same size twice and reads as being handed over. */
export function drawFlyingCoin(ctx, c, x0, y0, x1, y1, u, spent) {
  const e = u * u * (3 - 2 * u);
  const x = x0 + (x1 - x0) * e;
  const y = y0 + (y1 - y0) * e - Math.sin(u * Math.PI) * 46;
  drawCoin(ctx, c, x, y, 9 * (1 - 0.32 * Math.sin(u * Math.PI)), spent);
}

// -- the molecule, the water and the seed -------------------------------------------

/** One phosphate bead: a ring of three dots inside a disc, the tail of ATP. */
function phosphate(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.16, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.34, r * 0.2, -0.4);
  ctx.fillStyle = alpha(lighten(c.warning, 0.7), 0.8);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, r * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.warning, 0.6);
    ctx.fill();
  }
}

/** A ring of n sides at (x, y), radius r: the base and the sugar. */
function polyRing(ctx, c, x, y, r, n, rot, col) {
  const pt = (i) => {
    const a = rot + (i / n) * Math.PI * 2;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  };
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const [px, py] = pt(i);
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const [px, py] = pt(i);
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const [px, py] = pt(i);
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/**
 * The nucleotide: adenine (two fused rings), the sugar (a pentagon) and n
 * phosphates on a stick. `free` flies the last phosphate away (0 = joined,
 * 1 = gone into the water). o: { n, free, baseCol, sugarCol }
 */
export function drawNucleotide(ctx, c, x, y, s, o) {
  const n = o.n ?? 3;
  const free = o.free ?? 0;
  const baseCol = o.baseCol ?? c.s5;
  const sugarCol = o.sugarCol ?? c.s1;
  const px = (i) => 16 + i * 21;
  // the stick between the parts
  ctx.beginPath();
  ctx.moveTo(x - 44 * s, y);
  ctx.lineTo(x + (px(n - 1) + 12) * s, y);
  ctx.strokeStyle = darken(c.labelMuted, 0.35);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // adenine: a six ring fused to a five ring
  polyRing(ctx, c, x - 56 * s, y, 17 * s, 6, -Math.PI / 2, baseCol);
  polyRing(ctx, c, x - 34 * s, y - 3 * s, 12 * s, 5, -Math.PI / 2, mix(baseCol, c.bgSurface, 0.18));
  polyRing(ctx, c, x - 14 * s, y, 15 * s, 5, -Math.PI / 2 + 0.2, sugarCol);
  for (let i = 0; i < n - 1; i++) phosphate(ctx, c, x + px(i) * s, y, 10 * s);
  if (n === 3) {
    const fx = px(2) + 74 * free;
    const fy = 30 * free;
    phosphate(ctx, c, x + fx * s, y + fy * s, 10 * s * (1 - 0.2 * free));
  }
}

/** One water molecule: an oxygen with two small hydrogens. */
export function drawWater(ctx, c, x, y, s = 1) {
  const o = lighten(c.water, 0.25);
  ctx.beginPath();
  ctx.arc(x, y + 2 * s, 7 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.water, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 7 * s, 0, Math.PI * 2);
  ctx.fillStyle = o;
  ctx.fill();
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sg * 2 * s, y + 5 * s);
    ctx.lineTo(x + sg * 9 * s, y + 12 * s);
    ctx.strokeStyle = darken(c.water, 0.3);
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + sg * 9 * s, y + 13 * s, 3.4 * s, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.glass, 0.4);
    ctx.fill();
  }
}

/** A field of water molecules, seeded so it never shimmers between frames. */
export function drawWaterField(ctx, c, x, y, w, h, n, seed) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    drawWater(ctx, c, x + 16 + rnd() * (w - 32), y + 12 + rnd() * (h - 24), 0.7 + rnd() * 0.5);
  }
}

/** One shelf: a flat slab with a lit top edge and a cushion underneath, so it
 *  reads as a block the molecule can sit on and not a grey rectangle. */
export function drawLedge(ctx, c, x, y, w, drop, col) {
  const hi = { x, y, w: w * 0.45, h: 40 };
  const lo = { x: x + w * 0.45, y: y + drop, w: w * 0.55, h: 40 };
  for (const b of [hi, lo]) {
    rr(ctx, b.x, b.y + 5, b.w, b.h, 8);
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, b.x + 6, b.y + 4, b.w - 12, 6, 3);
    ctx.fillStyle = lighten(col, 0.28);
    ctx.fill();
  }
  return { hi: hi.y + 20, lo: lo.y + 20, hiBox: hi, loBox: lo };
}

/** A moong seed from L00-01-03, so the seed is the same seed the course has used
 *  since the first lesson. o: { root, shoot, boiled, swell } */
export function drawMoong(ctx, c, x, y, s, t, o = {}) {
  drawSeed(ctx, c, x, y, s, t, o);
}

/** Thousands separators, so a million reads as a million. */
export function grouped(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** A curved arrow from (x0,y0) to (x1,y1), bending by `bend` px at its middle. */
export function arcArrow(ctx, x0, y0, x1, y1, bend, col, w = 5) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len, ny = dx / len;
  const cx = mx + nx * bend, cy = my + ny * bend;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
  // the head, pointing along the curve as it arrives
  const t = 0.82;
  const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
  const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
  const a = Math.atan2(y1 - py, x1 - px);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(a - 0.42) * 14, y1 - Math.sin(a - 0.42) * 14);
  ctx.lineTo(x1 - Math.cos(a + 0.42) * 14, y1 - Math.sin(a + 0.42) * 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A big arrow: up for a lift, down for a fall. */
export function drawArrow(ctx, c, x, y, h, up, col, w = 6) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const tip = up ? y - h : y + h;
  ctx.beginPath();
  ctx.moveTo(x, up ? y : y);
  ctx.lineTo(x, tip);
  ctx.stroke();
  const back = up ? tip + w * 1.7 : tip - w * 1.7;
  ctx.beginPath();
  ctx.moveTo(x, tip);
  ctx.lineTo(x - w * 1.4, back);
  ctx.lineTo(x + w * 1.4, back);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}


