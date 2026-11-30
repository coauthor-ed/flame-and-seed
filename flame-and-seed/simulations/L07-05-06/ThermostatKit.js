/**
 * ThermostatKit - the L07-05-06 rig behind ThermostatScene. One bench runs the
 * four samples of the Ledger duel, and asks the same six questions of each: the
 * geyser's bimetal thermostat, a pancreas cell, a boiled moong seed, a candle
 * flame. Not a scene: no class is exported that extends a base simulation.
 *
 * The six questions and every answer are the lesson's own (blk-l07-05-06-s03).
 * Each run fires six pieces of evidence in order, and the moment one lands the
 * matching row of the record is marked. A run is a pure function of its own
 * clock, so it always ends, and always ends in the same place.
 *
 * The numbers are ours, and the real ones where it matters. The water is held at
 * 60 C, the number Kabir says out loud on the slide; the cell's glucose falls
 * from 130 to 92 mg/dL, the band and the setpoint the Steady Sugar scenes use; a
 * cell wall is a lipid bilayer, so the carriers are drawn as doors in it; a
 * bimetal strip is two metals of different expansion stuck together, so it is
 * drawn as two strips that bend as one.
 */
import {
  pill, rr, ellipse, blob, sparkle, font, mix, alpha, lighten, darken,
  drawWall, drawShelf, drawCard, drawFlame, drawStink,
} from '../shared/StoryKit.js';
import { drawBead, drawHormone, tickMark, crossMark, clamp, clamp01, lerp } from '../L07-01-03/SteadySugarKit.js';
import { drawCandle } from '../L01-01-01/BurnKit.js';

const TAU = Math.PI * 2;

// -- The layout ----------------------------------------------------------------
// The apparatus is the left of the canvas; the record is the right, in two cards,
// the way Ajji's numbers are written down beside the bench.
export const BOX = { x: 12, y: 76, w: 412, h: 354 };
export const METER = { x: 146, y: 16, w: 268, h: 60 };
export const TALLY = { x: 436, y: 44, w: 232, h: 150 };
export const READ = { x: 436, y: 222, w: 232, h: 274 };
export const BENCH_Y = 430;
export const CUE_Y = 468;                       // the evidence chip, and the hint chip

// -- The six questions ---------------------------------------------------------

export const READOUTS = [
  { q: 'senses' },
  { q: 'responds' },
  { q: 'holds a line' },
  { q: 'made its own sensor' },
  { q: 'replaces it when worn' },
  { q: 'copies itself' },
];

/** The four samples, in the order the lesson runs them. */
export const ORDER = ['thermo', 'cell', 'boiled', 'flame'];

export const SAMPLES = {
  thermo: { name: 'thermostat', col: 's2', seconds: 8.8, marks: [1, 1, 1, 0, 0, 0] },
  cell: { name: 'pancreas cell', col: 's4', seconds: 10.2, marks: [1, 1, 1, 1, 1, 1] },
  boiled: { name: 'boiled seed', col: 's6', seconds: 5.6, marks: [0, 0, 0, 0, 0, 0] },
  flame: { name: 'candle flame', col: 'flame', seconds: 6.6, marks: [0, 1, 0, 0, 0, 0] },
};

/** What the instrument card can show for each sample. */
export const METER_OF = {
  thermo: { kind: 'temp', unit: '\u00b0C', lo: 59.4, hi: 60.6, band: [59.6, 60.4], set: 60 },
  cell: { kind: 'sugar', unit: 'mg/dL', lo: 86, hi: 134, band: [88, 94], set: 90 },
  boiled: { kind: 'none' },
  flame: { kind: 'none' },
};

// -- The thermostat's own numbers ---------------------------------------------
// Water starts cold, the element warms it, the strip bends, the contact opens at
// 60 C, and the water cools until the strip is straight enough to close it again.
export const T_START = 58.6;
export const TRIP_HOT = 60.4;
export const TRIP_COLD = 59.6;
export const HEAT = 1.8;        // degrees C a second with the element on
export const COOL = 1.2;        // and the rate it loses them with it off
export const BEND_K = 0.55;     // radians of strip bend per degree past the cold trip

// The cell's own numbers, for the same reason: the same band and setpoint the
// Steady Sugar scenes run on, so the two scenes agree.
export const G_START = 130;
export const G_FLOOR = 92;
export const G_RATE = 4.4;      // mg/dL a second while the carriers work
export const VESICLES = 9;      // insulin stores in the cell at the start
export const VES_STEP = 0.85;   // seconds between two releases

/**
 * The six pieces of evidence each run produces, in the order it produces them.
 * row: the question being answered. at: seconds into the run. chip: the label
 * that pops in when that answer lands. spot: the thing in the apparatus the chip
 * names, so a ring can go round it.
 */
export const EVENTS = {
  thermo: [
    { row: 0, at: 1.2, chip: 'the strip bends', spot: [320, 176] },
    { row: 1, at: 2.4, chip: 'the contact opens', spot: [348, 152] },
    { row: 2, at: 4.0, chip: '60\u00b0C, all day', spot: [280, 46] },
    { row: 3, at: 5.2, chip: 'a factory made it', spot: [286, 168] },
    { row: 4, at: 6.6, chip: 'no new strip' },
    { row: 5, at: 7.8, chip: 'no copies' },
  ],
  cell: [
    { row: 0, at: 1.2, chip: 'glucose on a carrier', spot: [119, 192] },
    { row: 1, at: 2.5, chip: 'insulin released', spot: [263, 296] },
    { row: 2, at: 3.9, chip: 'a partner pushes back', spot: [342, 350] },
    { row: 3, at: 5.3, chip: 'built from its own tape', spot: [166, 232] },
    { row: 4, at: 6.9, chip: 'worn ones swapped', spot: [256, 320] },
    { row: 5, at: 8.5, chip: 'it copies itself', spot: [300, 264] },
  ],
  boiled: [
    { row: 0, at: 0.8, chip: 'nothing sensed', spot: [218, 386] },
    { row: 1, at: 1.5, chip: 'no signal' },
    { row: 2, at: 2.2, chip: 'no line held' },
    { row: 3, at: 2.9, chip: 'no new parts' },
    { row: 4, at: 3.7, chip: 'nothing replaced' },
    { row: 5, at: 4.5, chip: 'no copies' },
  ],
  flame: [
    { row: 0, at: 0.9, chip: 'pushed by air', spot: [96, 230] },
    { row: 1, at: 2.0, chip: 'it leans, it rights', spot: [218, 244] },
    { row: 2, at: 3.0, chip: 'no line held' },
    { row: 3, at: 4.0, chip: 'no sensor' },
    { row: 4, at: 4.9, chip: 'no new parts' },
    { row: 5, at: 5.8, chip: 'no copies' },
  ],
};

/** A card's title chip: light on the card in the dark theme, dark in the light. */
export function chipBg(c) { return mix(c.bgSurface, c.label, 0.8); }

// -- The model -----------------------------------------------------------------

/**
 * The rig. One sample in hand at a time; a run plays it out, marks the six rows
 * as the evidence lands, and leaves the score on the tally for good.
 *
 * Everything is a function of `t`, the run's own clock, which stops when the run
 * does, so a scene that has come to rest is a scene whose model is at rest too.
 */
export class Probe {
  constructor() {
    this.scores = {};                  // sample id -> yes answers, kept across beats
    this.pick('thermo');
  }

  /** Put a different sample on the bench. The tally is not cleared. */
  pick(id) {
    this.sample = SAMPLES[id] ? id : 'thermo';
    this.t = 0;
    this.running = false;
    this.done = false;
    this.marks = new Array(6).fill(null);
    this.at = new Array(6).fill(-1);   // when each mark landed, for its pop-in
    this.trace = [];
    this._next = 0;
    this._push = 0;
    this.chip = '';
    this.chipAt = -1;
    this.spot = null;
    // the thermostat
    this.temp = T_START;
    this.on = true;
    this.bend = 0;
    // the cell
    this.g = G_START;
    this.ves = VESICLES;
    this.made = 0;
    this.bud = 0;
    // the seed: how much steam is still coming off it
    this.cool = 0;
    // the flame
    this.lean = 0;
    return this;
  }

  /** The learner asks for a run. */
  start() {
    this.pick(this.sample);
    this.running = true;
    return this;
  }

  get busy() { return this.running; }
  /** How many of the six have been answered so far. */
  get read() { return this.marks.filter((m) => m != null).length; }
  get score() { return SAMPLES[this.sample].marks.filter(Boolean).length; }
  /** The big number on the instrument card. */
  get value() {
    const m = METER_OF[this.sample];
    if (m.kind === 'temp') return Math.round(this.temp);
    if (m.kind === 'sugar') return Math.round(this.g);
    return 0;
  }

  /** Bang-bang control of one element on one strip, degrees C. */
  _thermo(d) {
    if (this.temp >= TRIP_HOT) this.on = false;
    if (this.temp <= TRIP_COLD) this.on = true;
    this.temp += (this.on ? HEAT : -COOL) * d;
    this.bend = clamp((this.temp - TRIP_COLD) * BEND_K, 0, 0.7);
  }

  _cell(d) {
    this.g = Math.max(G_FLOOR, this.g - G_RATE * d);
    this.ves = Math.max(0, VESICLES - Math.floor(Math.max(0, this.t - 0.9) / VES_STEP));
    this.made = clamp01((this.t - 4.6) / 3.0);
    this.bud = clamp01((this.t - 8.2) / 1.9);
  }

  _flame() {
    const u = clamp01(this.t / SAMPLES.flame.seconds);
    // a draught arrives in gusts; the flame leans over and rights itself
    this.lean = Math.pow(0.5 + 0.5 * Math.sin(u * TAU * 1.5 - 0.6), 2) * 0.42;
  }

  /** Advance the run. Returns 'end' on the frame the run finishes. */
  step(d) {
    if (!this.running) return null;
    this.t += d;
    if (this.sample === 'thermo') this._thermo(d);
    else if (this.sample === 'cell') this._cell(d);
    else if (this.sample === 'boiled') this.cool = clamp01(this.t / 1.6);   // and then nothing
    else this._flame();
    const evs = EVENTS[this.sample];
    while (this._next < evs.length && this.t >= evs[this._next].at) {
      const e = evs[this._next++];
      this.marks[e.row] = SAMPLES[this.sample].marks[e.row];
      this.at[e.row] = this.t;
      this.chip = e.chip;
      this.chipAt = this.t;
      this.spot = e.spot ?? null;
    }
    if (this.t - this._push >= 0.2) {
      this._push = this.t;
      const m = METER_OF[this.sample];
      if (m.kind !== 'none') {
        this.trace.push(m.kind === 'temp' ? this.temp : this.g);
        if (this.trace.length > 44) this.trace.shift();
      }
    }
    if (this.t >= SAMPLES[this.sample].seconds) {
      this.t = SAMPLES[this.sample].seconds;
      this.running = false;
      this.done = true;
      this.scores[this.sample] = this.score;
      return 'end';
    }
    return null;
  }
}

// -- Small drawing helpers ----------------------------------------------------

/** A point u along a polyline, u in 0..1. */
function along(pts, u) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let want = clamp01(u) * total;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (want <= d || i === pts.length - 1) {
      const k = d > 0 ? want / d : 0;
      return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)];
    }
    want -= d;
  }
  return pts[pts.length - 1];
}

function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
}

// -- The instrument card --------------------------------------------------------

/** The reading: a big number and, where there is one, the line that got there. */
export function drawMeter(ctx, c, rig) {
  const { x, y, w, h } = METER;
  drawCard(ctx, c, x, y, w, h, 0.97);
  const m = METER_OF[rig.sample];
  const cy = y + h / 2 + 1;
  if (!m || m.kind === 'none') {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 20);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('no reading', x + w / 2, cy);
    return;
  }
  const val = String(rig.value);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = font(c, 800, 23, true);
  const vw = ctx.measureText(val).width;
  ctx.fillStyle = c.label;
  ctx.fillText(val, x + 14, cy);
  ctx.font = font(c, 800, 15);
  ctx.fillStyle = c.labelMuted;
  ctx.fillText(m.unit, x + 20 + vw, cy + 1);
  // the trace, and the band it is held inside
  const tx = x + 126, tw = w - 126 - 14, ty = y + 12, th = h - 24;
  const yOf = (v) => ty + th - (clamp(v, m.lo, m.hi) - m.lo) / (m.hi - m.lo) * th;
  const line = m.kind === 'temp' ? c.warning : c.s1;
  ctx.fillStyle = mix(c.bgSurface, c.good, 0.22);
  ctx.fillRect(tx, yOf(m.band[1]), tw, yOf(m.band[0]) - yOf(m.band[1]));
  ctx.strokeStyle = alpha(c.good, 0.6);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(tx, yOf(m.set));
  ctx.lineTo(tx + tw, yOf(m.set));
  ctx.stroke();
  ctx.setLineDash([]);
  const tr = rig.trace;
  if (tr.length > 1) {
    ctx.strokeStyle = line;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    tr.forEach((v, i) => {
      const px = tx + (i / (tr.length - 1)) * tw, py = yOf(v);
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    });
    ctx.stroke();
    const lx = tx + tw, ly = yOf(tr[tr.length - 1]);
    ctx.beginPath();
    ctx.arc(lx, ly + 2.5, 5.5, 0, TAU);
    ctx.fillStyle = darken(line, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lx, ly, 5.5, 0, TAU);
    ctx.fillStyle = line;
    ctx.fill();
  }
}

// -- The record: the tally and the six rows ------------------------------------

/** Four rows, one per sample, each carrying its six answers as pips. */
export function drawTally(ctx, c, rig) {
  const { x, y, w, h } = TALLY;
  drawCard(ctx, c, x, y, w, h, 0.97);
  ORDER.forEach((id, i) => {
    const s = SAMPLES[id];
    const cy = y + 38 + 32 * i;
    const cur = id === rig.sample;
    if (cur) {
      rr(ctx, x + 8, cy - 15, w - 16, 30, 8);
      ctx.fillStyle = mix(c.bgSurface, c[s.col], 0.2);
      ctx.fill();
    }
    const n = rig.scores[id];
    ctx.fillStyle = cur ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.name, x + 16, cy);
    for (let k = 0; k < 6; k++) {
      const px = x + 142 + 13 * k, py = cy;
      ctx.beginPath();
      ctx.arc(px, py, 4.6, 0, TAU);
      if (n == null) {
        ctx.strokeStyle = alpha(c.labelMuted, 0.6);
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = k < n ? c.good : alpha(c.labelMuted, 0.45);
        ctx.fill();
      }
    }
  });
  pill(ctx, c, 'all four, so far', x + w / 2, y, { bg: chipBg(c), size: 15 });
}

/** The six questions, with the answers that have landed so far. */
export function drawReadouts(ctx, c, rig, now) {
  const { x, y, w, h } = READ;
  drawCard(ctx, c, x, y, w, h, 0.97);
  const n = rig.read;
  pill(ctx, c, n ? `${n} of 6 read` : 'the six questions', x + w / 2, y, { bg: chipBg(c), size: 15 });
  READOUTS.forEach((r, i) => {
    const cy = y + 47 + 42 * i;
    const mark = rig.marks[i];
    if (mark != null) {
      const age = now - rig.at[i];
      const pop = age < 0.45 ? 1 + 0.3 * Math.sin(clamp01(age / 0.45) * Math.PI) : 1;
      const col = mark ? c.good : c.bad;
      ctx.beginPath();
      ctx.arc(x + 212, cy + 2, 14 * pop, 0, TAU);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 212, cy, 14 * pop, 0, TAU);
      ctx.fillStyle = col;
      ctx.fill();
      if (mark) tickMark(ctx, x + 212, cy, 7 * pop, c.bgDeep);
      else crossMark(ctx, x + 212, cy, 6 * pop, c.bgDeep);
    } else {
      ctx.beginPath();
      ctx.arc(x + 212, cy, 12, 0, TAU);
      ctx.strokeStyle = alpha(c.labelMuted, 0.6);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.fillStyle = mark == null ? c.labelMuted : c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.q, x + 16, cy);
  });
}

// -- Sample 1: the geyser's thermostat ------------------------------------------

const TANK = { x: 96, y: 84, w: 176, h: 314 };
const COIL = { x: 112, y: 352, w: 144, h: 30 };
const PIVOT = [292, 168];
const STRIP_L = 56;
const WIRE = [[362, 192], [374, 234], [352, 300], [300, 340], [256, 362]];

function drawWire(ctx, c, t, live) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  poly(ctx, WIRE);
  ctx.strokeStyle = darken(c.stroke, 0.25);
  ctx.lineWidth = 4;
  ctx.stroke();
  poly(ctx, WIRE);
  ctx.strokeStyle = mix(c.labelMuted, c.bgSurface, 0.25);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (!live) return;
  for (let i = 0; i < 4; i++) {
    const [px, py] = along(WIRE, (t * 0.55 + i / 4) % 1);
    ctx.beginPath();
    ctx.arc(px, py, 3.4, 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
}

function drawTank(ctx, c, rig, t) {
  const { x, y, w, h } = TANK;
  const level = y + h - h * 0.54 + (rig.temp - T_START) * 3.2;   // water expands as it warms
  rr(ctx, x, y + 6, w, h, 20);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 20);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.16);
  ctx.fill();
  // the water, and the heat coming off the element through it
  ctx.save();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 15);
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.34);
  ctx.fillRect(x + 6, level, w - 12, y + h - level);
  ctx.fillStyle = mix(c.water, c.label, 0.3);
  ctx.fillRect(x + 6, level - 3, w - 12, 3);
  for (let i = 0; i < 9; i++) {
    const ph = (i * 0.137) % 1;
    const u = (t * 0.5 + ph) % 1;
    const bx = x + 22 + ((i * 41) % (w - 46)) + Math.sin(u * 7 + i) * 3;
    const by = COIL.y - 6 - u * (COIL.y - 20 - level);
    if (by < level) continue;
    ctx.beginPath();
    ctx.arc(bx, by, 2.6 + (i % 3) * 1.3, 0, TAU);
    ctx.fillStyle = alpha(lighten(c.water, 0.55), Math.sin(u * Math.PI) * (rig.on ? 0.85 : 0.14));
    ctx.fill();
  }
  if (rig.on) {
    // the heat in the water is light, so it earns a soft gradient
    const g = ctx.createLinearGradient(0, COIL.y + 20, 0, COIL.y - 70);
    g.addColorStop(0, alpha(c.flame, 0.26 + 0.05 * Math.sin(t * 7)));
    g.addColorStop(1, alpha(c.flame, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x + 6, COIL.y - 70, w - 12, 90);
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.45 + i / 3) % 1;
      const ay = 340 - u * 96;
      ctx.globalAlpha = 0.5 * Math.sin(u * Math.PI);
      ctx.beginPath();
      ctx.moveTo(x + 54, ay);
      ctx.lineTo(x + 54, ay - 12);
      ctx.moveTo(x + 49, ay - 6);
      ctx.lineTo(x + 54, ay - 12);
      ctx.lineTo(x + 59, ay - 6);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  ctx.restore();
  // the element, in the water at the bottom
  for (let i = 0; i < 4; i++) {
    const cy2 = COIL.y + 4 + i * 7;
    ctx.beginPath();
    ctx.moveTo(COIL.x, cy2);
    ctx.quadraticCurveTo(COIL.x + COIL.w * 0.25, cy2 - 7, COIL.x + COIL.w * 0.5, cy2);
    ctx.quadraticCurveTo(COIL.x + COIL.w * 0.75, cy2 + 7, COIL.x + COIL.w, cy2);
    ctx.lineCap = 'round';
    ctx.strokeStyle = rig.on ? c.flame : c.waste;
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }
  // the glass: rim, highlight, a lid
  rr(ctx, x, y, w, h, 20);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, x + 16, y - 12, w - 32, 16, 7);
  ctx.fillStyle = darken(c.labelMuted, 0.25);
  ctx.fill();
  rr(ctx, x + 16, y - 15, w - 32, 14, 6);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.2);
  ctx.fill();
  rr(ctx, x + 14, y + 20, 8, h * 0.4, 4);
  ctx.fillStyle = alpha(lighten(c.glass, 0.5), 0.45);
  ctx.fill();
}

function drawStrip(ctx, c, rig, t) {
  const a = rig.bend;
  // the bracket it is screwed to
  rr(ctx, PIVOT[0] - 12, PIVOT[1] - 26, 14, 52, 5);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PIVOT[0] - 5, PIVOT[1], 4, 0, TAU);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  // two metals, one arm
  const tip = [PIVOT[0] + STRIP_L * Math.cos(a), PIVOT[1] + STRIP_L * Math.sin(a)];
  const bendAt = (k) => [
    PIVOT[0] + STRIP_L * k * Math.cos(a * k * 0.6),
    PIVOT[1] + STRIP_L * k * Math.sin(a * k),
  ];
  const band = (off, wd, col) => {
    const pts = [bendAt(0), bendAt(0.33), bendAt(0.66), bendAt(1)];
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [grow, cc] of [[3, darken(col, 0.32)], [0, col]]) {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] + off) : ctx.moveTo(p[0], p[1] + off)));
      ctx.strokeStyle = cc;
      ctx.lineWidth = wd + grow;
      ctx.stroke();
    }
  };
  band(3.5, 4, c.s6);
  band(0, 4, c.s2);
  // the two brass terminals it works against
  for (const ty of [PIVOT[1] - 38, PIVOT[1] + 14]) {
    rr(ctx, 334, ty, 28, 14, 4);
    ctx.fillStyle = darken(c.labelMuted, 0.3);
    ctx.fill();
    rr(ctx, 334, ty - 2, 28, 12, 4);
    ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.12);
    ctx.fill();
  }
  // the plunger on the tip of the strip: it bridges the gap, or it does not
  const top = rig.on ? PIVOT[1] - 24 : PIVOT[1] - 4;
  ctx.beginPath();
  ctx.moveTo(tip[0] - 2, tip[1]);
  ctx.lineTo(348, top);
  ctx.strokeStyle = mix(c.labelMuted, c.bgSurface, 0.1);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (rig.on) {
    ctx.beginPath();
    ctx.arc(348, top, 5.5, 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
    if (Math.sin(t * 11) > 0.55) sparkle(ctx, 348, top, 11, c.warning);
  } else {
    ctx.beginPath();
    ctx.arc(348, top, 5, 0, TAU);
    ctx.strokeStyle = alpha(c.labelMuted, 0.6);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function drawThermostat(ctx, c, rig, t) {
  drawWire(ctx, c, t, rig.on);
  drawTank(ctx, c, rig, t);
  drawStrip(ctx, c, rig, t);
  pill(ctx, c, rig.on ? 'element: on' : 'element: off', TANK.x + TANK.w / 2, 414, {
    bg: rig.on ? c.flame : chipBg(c), size: 14,
  });
}

// -- Sample 2: a pancreas cell -------------------------------------------------

const CELL = { x: 190, y: 246, r: 88 };
const PARTNER = { x: 342, y: 350, r: 42 };
const DOORS = 10;
const doorA = (i) => -2.5 + (i / DOORS) * 4.6;

function drawBeta(ctx, c, rig, t) {
  const { x, y, r } = CELL;
  // the body
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, TAU);
  ctx.fillStyle = darken(c.s4, 0.36);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.96, 8, 0.02, t * 0.4);
  ctx.fillStyle = mix(c.s4, c.bgSurface, 0.3);
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.42, r * 0.26, r * 0.15, -0.5);
  ctx.fillStyle = alpha(lighten(c.s4, 0.5), 0.55);
  ctx.fill();
  // the nucleus, with the tape it builds everything from
  ctx.beginPath();
  ctx.arc(x - 24, y - 14, 34, 0, TAU);
  ctx.fillStyle = darken(c.s4, 0.28);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 24, y - 17, 32, 0, TAU);
  ctx.fillStyle = mix(c.s4, c.bgDeep, 0.35);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x - 24, y - 17, 28, 0, TAU);
  ctx.clip();
  ctx.strokeStyle = c.s7;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, a = u * TAU * 2.4;
    const rad = 4 + u * 22;
    const px = x - 24 + Math.cos(a) * rad, py = y - 17 + Math.sin(a) * rad * 0.8;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  // the vesicle stores, a bunch in the corner, emptying as the run goes on
  const store = [[0, 0], [19, 0], [38, 0], [9.5, 16], [28.5, 16], [-9.5, 16], [9.5, 32], [28.5, 32], [48, 16]];
  for (let i = 0; i < rig.ves; i++) {
    const px = x + 16 + store[i][0], py = y + 12 + store[i][1];
    ctx.beginPath();
    ctx.arc(px, py + 2, 8.5, 0, TAU);
    ctx.fillStyle = darken(c.s5, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 8.5, 0, TAU);
    ctx.fillStyle = c.s5;
    ctx.fill();
    ellipse(ctx, px - 3, py - 3, 3.2, 1.9, -0.5);
    ctx.fillStyle = lighten(c.s5, 0.55);
    ctx.fill();
  }
  // the maker, and the chain of parts it has just finished
  const mkx = x + 40, mky = y - 40;
  blob(ctx, mkx, mky + 3, 15, 11, 6, 0.05, t);
  ctx.fillStyle = darken(c.s3, 0.35);
  ctx.fill();
  blob(ctx, mkx, mky, 15, 11, 6, 0.05, t);
  ctx.fillStyle = c.s3;
  ctx.fill();
  ellipse(ctx, mkx - 5, mky - 4, 5, 2.6, -0.4);
  ctx.fillStyle = lighten(c.s3, 0.5);
  ctx.fill();
  for (let i = 0; i < Math.round(rig.made * 4); i++) {
    const u = i / 4;
    ctx.beginPath();
    ctx.arc(mkx + 16 + u * 24, mky - 2 + u * 26, 5, 0, TAU);
    ctx.fillStyle = i < Math.round(rig.made * 3) ? c.warning : alpha(c.warning, 0.55);
    ctx.fill();
  }
  // the wall, and the doors in it
  blob(ctx, x, y, r, r * 0.96, 8, 0.02, t * 0.4);
  ctx.strokeStyle = mix(c.s4, c.glass, 0.4);
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let i = 0; i < DOORS; i++) {
    const a = doorA(i);
    ctx.save();
    ctx.translate(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.96);
    ctx.rotate(a);
    rr(ctx, -6, -12, 12, 24, 5);
    const open = i % 2 === 0;
    ctx.fillStyle = open ? c.good : mix(c.bgDeep, c.glass, 0.35);
    ctx.fill();
    if (open) {
      rr(ctx, -2.5, -9, 5, 18, 2.5);
      ctx.fillStyle = mix(c.bgDeep, c.good, 0.25);
      ctx.fill();
    }
    ctx.restore();
  }
  // the worn door, on its way out
  const worn = clamp01((rig.t - 6.2) / 1.1);
  if (worn > 0) {
    const a = doorA(7);
    ctx.save();
    ctx.translate(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.96 + 4 + worn * 32);
    ctx.rotate(a + worn * 0.5);
    rr(ctx, -6, -12, 12, 24, 5);
    ctx.fillStyle = c.waste;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, -6); ctx.lineTo(3, 2);
    ctx.moveTo(3, -6); ctx.lineTo(-4, 2);
    ctx.strokeStyle = darken(c.waste, 0.4);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
  // glucose coming in through the doors on the upper left
  for (let i = 0; i < 6; i++) {
    const u = (rig.t - 0.4 - i * 0.55) / 1.5;
    if (u <= 0 || u >= 1) continue;
    const a = -2.42 + i * 0.13;
    const k = 46 + (r * 0.42 - 46) * u;
    drawBead(ctx, c, x + Math.cos(a) * k, y + Math.sin(a) * k, 6, { alpha: Math.sin(u * Math.PI) });
  }
  // insulin going out through the doors on the lower right
  for (let i = 0; i < 8; i++) {
    const u = (rig.t - 1.0 - i * VES_STEP) / 1.4;
    if (u <= 0 || u >= 1) continue;
    const a = 0.4 + (i % 4) * 0.3;
    const k = r * 0.6 + (r + 44 - r * 0.6) * u;
    drawHormone(ctx, c, x + Math.cos(a) * k, y + Math.sin(a) * k, 7, c.s5, {
      alpha: Math.sin(u * Math.PI),
    });
  }
  // the bud it finishes with
  if (rig.bud > 0) {
    const a = 0.15;
    const bx = x + Math.cos(a) * (r + 26 * rig.bud), by = y + Math.sin(a) * (r + 26 * rig.bud);
    const br = 12 + 26 * rig.bud;
    ctx.beginPath();
    ctx.arc(bx, by + 3, br, 0, TAU);
    ctx.fillStyle = darken(c.s4, 0.36);
    ctx.fill();
    blob(ctx, bx, by, br, br * 0.96, 7, 0.03, t * 0.5);
    ctx.fillStyle = mix(c.s4, c.bgSurface, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - br * 0.24, by - br * 0.2, br * 0.32, 0, TAU);
    ctx.fillStyle = mix(c.s4, c.bgDeep, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.strokeStyle = mix(c.s4, c.glass, 0.4);
    ctx.lineWidth = 4;
    ctx.stroke();
    pill(ctx, c, '2 cells', bx, by - br - 18, { bg: c.s4, size: 14 });
  }
}

function drawPartner(ctx, c, rig) {
  const { x, y, r } = PARTNER;
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, TAU);
  ctx.fillStyle = darken(c.s8, 0.36);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 7, 0.03, rig.t * 0.5);
  ctx.fillStyle = mix(c.s8, c.bgSurface, 0.32);
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.24, r * 0.13, -0.5);
  ctx.fillStyle = alpha(lighten(c.s8, 0.5), 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = mix(c.s8, c.glass, 0.4);
  ctx.lineWidth = 4;
  ctx.stroke();
  // a face, because it is a cell doing a job
  const ink = darken(c.s8, 0.7);
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.3, y - r * 0.05, r * 0.1, r * 0.14);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.16, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // glucagon, pushed the other way
  for (let i = 0; i < 5; i++) {
    const u = (rig.t - 1.6 - i * 1.05) / 1.7;
    if (u <= 0 || u >= 1) continue;
    drawHormone(ctx, c, x - 22 - u * 34, y - r - 4 - u * 88, 6, c.s8, {
      alpha: Math.sin(u * Math.PI),
    });
  }
  pill(ctx, c, 'the other way', x, y + r + 20, { bg: c.s8, size: 14 });
}

function drawCell(ctx, c, rig, t) {
  drawBeta(ctx, c, rig, t);
  drawPartner(ctx, c, rig);
  let px = 20;
  for (const [text, col] of [['glucose carriers', c.good], ['insulin vesicles', c.s5]]) {
    px += pill(ctx, c, text, px, 100, { bg: col, size: 14, align: 'left' }).w + 8;
  }
}

// -- Sample 3: a boiled moong seed ---------------------------------------------

const DISH = { x: 218, y: 392, rx: 96, ry: 28 };

function drawBoiled(ctx, c, rig, t) {
  const { x, y, rx, ry } = DISH;
  ellipse(ctx, x, y + 8, rx + 6, ry + 4);
  ctx.fillStyle = darken(c.labelMuted, 0.35);
  ctx.fill();
  ellipse(ctx, x, y + 4, rx, ry);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.15);
  ctx.fill();
  ellipse(ctx, x, y, rx - 8, ry - 5);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, rx - 8, ry - 5);
  ctx.strokeStyle = alpha(lighten(c.labelMuted, 0.5), 0.55);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the seed, swollen and dull, its receptors lying flat on the coat
  const sx = x, sy = y - 8;
  const coat = mix(c.mold, c.waste, 0.55);
  ellipse(ctx, sx, sy + 6, 38, 24);
  ctx.fillStyle = darken(coat, 0.35);
  ctx.fill();
  ellipse(ctx, sx, sy, 38, 24);
  ctx.fillStyle = coat;
  ctx.fill();
  ellipse(ctx, sx - 14, sy - 10, 13, 6, -0.3);
  ctx.fillStyle = lighten(coat, 0.45);
  ctx.fill();
  rr(ctx, sx + 3, sy + 14, 20, 6, 3);
  ctx.fillStyle = lighten(coat, 0.7);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = -1.9 + i * 1.1;
    ctx.save();
    ctx.translate(sx + Math.cos(a) * 22, sy + Math.sin(a) * 13);
    ctx.rotate(a);
    rr(ctx, -5, -9, 10, 18, 4);
    ctx.fillStyle = darken(coat, 0.4);
    ctx.fill();
    rr(ctx, -5, -9, 10, 18, 4);
    ctx.fillStyle = lighten(c.labelMuted, 0.25);
    ctx.fill();
    ctx.restore();
  }
  // x eyes: nothing is being sensed
  const ink = darken(coat, 0.65);
  for (const s of [-1, 1]) {
    const ex = sx + s * 12, ey = sy - 3;
    ctx.beginPath();
    ctx.moveTo(ex - 5, ey - 5); ctx.lineTo(ex + 5, ey + 5);
    ctx.moveTo(ex + 5, ey - 5); ctx.lineTo(ex - 5, ey + 5);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(sx, sy + 9, 7, Math.PI * 1.12, Math.PI * 1.88);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  pill(ctx, c, 'boiled 20 min', x, 296, { bg: c.s6, size: 14 });
  drawStink(ctx, x - 22, y - 30, t, c.labelMuted, 0.85 - 0.45 * rig.cool);
  drawStink(ctx, x + 22, y - 30, t + 0.4, c.labelMuted, 0.6 - 0.3 * rig.cool);
  // glucose drifts past, and does not go in
  for (let i = 0; i < 5; i++) {
    const u = (t * 0.16 + i * 0.21) % 1;
    drawBead(ctx, c, 30 + u * 380, 150 + Math.sin(u * 7 + i) * 26, 5, { alpha: 0.5 });
  }
}

// -- Sample 4: a candle flame --------------------------------------------------

const CANDLE = { x: 218, y: 400 };

function drawFlameSample(ctx, c, rig, t) {
  const { x, y } = CANDLE;
  // the pool of light a lit candle throws on the wall: light earns a gradient
  const top0 = y - (26 + 70) * 1.5;
  const gl = ctx.createRadialGradient(x, top0 - 16, 8, x, top0 - 16, 132);
  gl.addColorStop(0, alpha(c.flame, 0.3));
  gl.addColorStop(1, alpha(c.flame, 0));
  ctx.fillStyle = gl;
  ctx.beginPath();
  ctx.arc(x, top0 - 16, 132, 0, TAU);
  ctx.fill();
  // the draught, arriving in gusts from the left
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.6 + i / 4) % 1;
    const ax = 20 + u * 112, ay = 198 + i * 22;
    ctx.save();
    ctx.globalAlpha = 0.34 + 0.5 * Math.sin(u * Math.PI) * (0.3 + rig.lean);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + 24, ay);
    ctx.moveTo(ax + 16, ay - 7);
    ctx.lineTo(ax + 24, ay);
    ctx.lineTo(ax + 16, ay + 7);
    ctx.strokeStyle = c.glass;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }
  // the candle, then its flame, leaning about the wick as the draught hits it
  const { top } = drawCandle(ctx, c, x, y, 1, 0, t, 1.5);
  const wick = top - 10;
  ctx.save();
  ctx.translate(x, wick);
  ctx.rotate(rig.lean);
  ctx.translate(-x, -wick);
  drawFlame(ctx, c, x, wick, 1.7, t);
  ctx.restore();
  pill(ctx, c, rig.lean > 0.14 ? 'leaning' : 'upright', x, 176, {
    bg: rig.lean > 0.14 ? c.warning : chipBg(c), size: 14,
  });
}

// -- The stage -----------------------------------------------------------------

/** Warm wall, the bench, and whichever sample is in hand. */
export function drawStage(ctx, c, rig, t) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 8, 428, BENCH_Y);
  if (rig.sample === 'thermo') drawThermostat(ctx, c, rig, t);
  else if (rig.sample === 'cell') drawCell(ctx, c, rig, t);
  else if (rig.sample === 'boiled') drawBoiled(ctx, c, rig, t);
  else drawFlameSample(ctx, c, rig, t);
}

/**
 * A ring round the thing the current chip names, so the word finds its mark.
 * `now` is the scene's clock measured from the start of the run.
 */
export function drawSpot(ctx, c, rig, now) {
  if (!rig.spot || rig.chipAt < 0) return;
  const age = now - rig.chipAt;
  if (age < 0 || age > 1.7) return;
  const k = clamp01(age / 1.7);
  const [x, y] = rig.spot;
  ctx.save();
  ctx.lineWidth = 3;
  for (const [r, a] of [[20 + k * 16, (1 - k) * 0.9], [20 + k * 30, (1 - k) * 0.35]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = alpha(c.accent, a);
    ctx.stroke();
  }
  ctx.restore();
}
