/**
 * BookKit - the shared model and the shared drawing for L06-06-06 "BookScene":
 * four samples on a table, the five readouts the Ledger asks of each, and the
 * probe that tests a sample while its column fills in. Not a scene: no scene
 * class, and nothing out of the slide prose.
 *
 * The one idea: the same five questions are put to all four samples, and the
 * only column with five ticks is the live seed's. The cookbook carries and
 * nothing more; the boiled seed carries the very same tape and still does
 * nothing with it; the flame carries none, and is the control that shows how
 * much a flame can do without ever reading anything.
 *
 * has[k] is whether the mechanism for readout k is drawn and works; ans[k] is
 * the tick the cell records. They differ once, on purpose: the cookbook has a
 * copier (a printer does it) but the cell is a cross, because a copy of a book
 * is still only paper. The boiled seed draws the same tape as the live seed -
 * the slide's "letter for letter" - and differs only in its readers.
 *
 * Reused rather than redrawn (the same world, the same props):
 *   L00-01-03/SeedKit.js       - drawSeed, the moong seed with root and shoot.
 *   L06-02-02/TranscribeKit.js - drawCopyist, the little cart that rides the tape.
 *   shared/StoryKit.js         - chips, the wall, the maths.
 *
 * Numbers (this scene's own; every one is logged in GENERATION-LOG.md):
 *   4 samples x 5 readouts = 20 cells, and a whole run is 4.2 s (RUN_LEAD
 *   0.55 s, STEP_S 0.66 s a question, RUN_TAIL 0.35 s), so a run always sits
 *   inside a busy() window and never leans on the 8 s beat budget.
 */
import {
  mix, alpha, darken, lighten, font, rr, ellipse, blob, pill,
  drawCard, drawWall, sparkle, outBack, mulberry32,
} from '../shared/StoryKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';
import { drawCopyist } from '../L06-02-02/TranscribeKit.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, u) => a + (b - a) * clamp01(u);

/** The five questions, in the order the Ledger puts them. Labels only. */
export const READOUTS = [
  { id: 'carry', label: 'carries info' },
  { id: 'read', label: 'reads unaided' },
  { id: 'build', label: 'builds from it' },
  { id: 'copy', label: 'copies it' },
  { id: 'answer', label: 'responds' },
];
export const N_Q = READOUTS.length;
export const READ_ROW = 1;              // the row the whole Book turns on

/**
 * The four samples. col keys are theme keys only. has is the drawing, ans is
 * the tick: cookbook [1,0,0,1,0] has / [1,0,0,0,0] ans, so the printer really
 * does make a copy and it is still not the sample itself doing it.
 */
export const SAMPLES = [
  { id: 'book', label: 'cookbook', col: 's2', has: [1, 0, 0, 1, 0], ans: [1, 0, 0, 0, 0] },
  { id: 'seed', label: 'live seed', col: 's3', has: [1, 1, 1, 1, 1], ans: [1, 1, 1, 1, 1] },
  { id: 'boiled', label: 'boiled seed', col: 's6', has: [1, 0, 0, 0, 0], ans: [1, 0, 0, 0, 0] },
  { id: 'flame', label: 'flame', col: 'flame', has: [0, 0, 0, 0, 0], ans: [0, 0, 0, 0, 0] },
];
export const N_S = SAMPLES.length;
export const LIVE = 1;                   // the live seed's index
export const sampleOf = (id) => Math.max(0, SAMPLES.findIndex((s) => s.id === id));
export const sCol = (c, k) => c[SAMPLES[k].col];
export const sampleOptions = () => SAMPLES.map((s) => ({ value: s.id, label: s.label }));

// -- Numbers -----------------------------------------------------------------

export const RUN_LEAD = 0.55;            // the sample wakes up and the probe flies in
export const STEP_S = 0.66;              // one question, asked and answered
export const RUN_TAIL = 0.35;            // the probe packs up
export const RUN_S = RUN_LEAD + N_Q * STEP_S + RUN_TAIL;
export const GROW_S = 1.2;               // the live seed's shoot after it has been run
export const POP_S = 0.35;               // a cell popping in
export const N_CELLS = N_S * N_Q;        // 20
/** The probe's stage, above the sample being run. */
export const PROBE_R = 27;

// -- Layout (design space 680 x 520) -----------------------------------------

export const LAY = {
  headY: 16,                              // the scene's own chips along the top
  slots: [97, 259, 421, 583],             // the four samples' centres on the table
  ground: 156,                            // the table top the samples stand on
  slabY: 156, slabH: 18,                  // the wooden top
  apronY: 172, apronH: 28,                // the front edge the name chips sit on
  nameY: 186,
  dotY: 163,                              // five tally marks on each sample's mat
  probeY: 60,                             // where the probe plays, above its sample
  card: { x: 14, y: 216, w: 652, h: 284 },
  headRowY: 240,                          // the card title and the four column tabs
  sepY: 260,
  bandTop: 270,
  rowY: [290, 330, 370, 410, 450],        // one per readout
  colX: 160, colW: 123,                   // the four sample columns
  centre: 340,
};
/** Centre of sample column k in the Ledger card. */
export const colCx = (k) => LAY.colX + LAY.colW * (k + 0.5);

const cellKey = (s, k) => `${s}.${k}`;

// -- The model ---------------------------------------------------------------

/**
 * The Ledger's record and the run. filled is a Set of "sample.question"; sel is
 * the column the learner is reading; t counts the run. grow is the live seed's
 * shoot, which stays after the run - it is the one piece of evidence on the
 * table that cannot be talked back out of.
 */
export class Ledger {
  constructor() { this.reset(); }

  reset() {
    this.filled = new Set();
    this.sel = 0;
    this.active = false;
    this.t = 0;
    this.q = -1;              // the question being asked right now
    this.justFilled = -1;     // the question whose cell popped this frame
    this.grow = 0;
    this.popAge = new Array(N_Q).fill(99);
  }

  /** Has this sample been run? One cell is proof enough. */
  ran(k) { return this.filled.has(cellKey(k, 0)); }
  has(s, q) { return this.filled.has(cellKey(s, q)); }
  get count() { return this.filled.size; }
  get complete() { return this.filled.size >= N_CELLS; }

  pick(id) {
    const k = sampleOf(id);
    if (k === this.sel) return false;
    this.sel = k;
    return true;
  }

  run() {
    if (this.active) return false;
    this.active = true;
    this.t = 0;
    this.q = -1;
    this.popAge.fill(99);
    return true;
  }

  /** Advance by d seconds. Returns 'end' on the frame the run finishes. */
  step(d) {
    this.justFilled = -1;
    if (!this.active) return null;
    this.t += d;
    if (this.sel === LIVE) this.grow = Math.min(1, this.grow + d / GROW_S);
    for (let q = 0; q < N_Q; q++) if (this.filled.has(cellKey(this.sel, q))) this.popAge[q] += d;
    if (this.t >= RUN_LEAD) this.q = Math.min(N_Q - 1, Math.floor((this.t - RUN_LEAD) / STEP_S));
    const closed = Math.floor((this.t - RUN_LEAD) / STEP_S + 1e-6);
    if (closed >= 1 && closed <= N_Q) {
      const key = cellKey(this.sel, closed - 1);
      if (!this.filled.has(key)) {
        this.filled.add(key);
        this.popAge[closed - 1] = 0;
        this.justFilled = closed - 1;
      }
    }
    if (this.t < RUN_S) return null;
    this.active = false;
    this.q = -1;
    return 'end';
  }
}

// -- Small pieces ------------------------------------------------------------

/** A tick, a cross, or the hollow ring an unanswered cell wears. */
export function drawBadge(ctx, c, x, y, on, s = 1) {
  if (on == null) {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.labelMuted, 0.42);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    return;
  }
  const col = on ? c.good : c.bad;
  const r = 15 * s;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.34, r * 0.19, -0.5);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3.6 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (on) {
    ctx.moveTo(x - r * 0.46, y + r * 0.04);
    ctx.lineTo(x - r * 0.13, y + r * 0.4);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.36, y - r * 0.36); ctx.lineTo(x + r * 0.36, y + r * 0.36);
    ctx.moveTo(x + r * 0.36, y - r * 0.36); ctx.lineTo(x - r * 0.36, y + r * 0.36);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * The reader: a little machine with a lamp, a gripper and a face. This is the
 * thing that turns a tape into an action, and the thing a boiled seed cannot
 * do. o: { work 0..1, grip 0..1, mood, col, alpha }
 */
export function drawBot(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s5;
  const work = o.work ?? 0;
  const grip = o.grip ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const g = r * 0.3 * (1 - grip);
  for (const s of [-1, 1]) {
    rr(ctx, x + s * g - r * 0.13, y + r * 0.62, r * 0.26, r * 0.38, 4);
    ctx.fillStyle = darken(col, 0.3); ctx.fill();
  }
  rr(ctx, x - r * 0.16, y + r * 0.5, r * 0.32, r * 0.26, 4);
  ctx.fillStyle = darken(col, 0.25); ctx.fill();
  blob(ctx, x, y + 3, r, r * 0.92, 6, 0.05, t * 1.1);
  ctx.fillStyle = darken(col, 0.36); ctx.fill();
  blob(ctx, x, y, r, r * 0.92, 6, 0.05, t * 1.1);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.44, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.58); ctx.lineTo(x, y - r * 0.82);
  ctx.strokeStyle = darken(col, 0.2); ctx.lineWidth = 3; ctx.stroke();
  sparkle(ctx, x, y - r * 0.92, r * (0.2 + 0.08 * work), work > 0.05 ? c.warning : mix(col, c.bgDeep, 0.45));
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.34, y - r * 0.06, r * 0.21, r * 0.24);
    ctx.fillStyle = lighten(col, 0.9); ctx.fill();
    ellipse(ctx, x + s * r * 0.34 + r * 0.06, y - r * 0.04, r * 0.11, r * 0.13);
    ctx.fillStyle = darken(col, 0.82); ctx.fill();
  }
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (o.mood === 'stuck') {
    ctx.moveTo(x - r * 0.16, y + r * 0.32); ctx.lineTo(x + r * 0.16, y + r * 0.32);
  } else if (work > 0.05) {
    ctx.arc(x, y + r * 0.2, r * 0.2, 0.16 * Math.PI, 0.84 * Math.PI);
  } else {
    ctx.arc(x, y + r * 0.44, r * 0.19, 1.16 * Math.PI, 1.84 * Math.PI);
  }
  ctx.stroke();
  ctx.restore();
}

/** The tape: one coil for a seed, a written page for a book. */
export function drawTape(ctx, c, x, y, r, u, t, o = {}) {
  const col = o.col ?? c.s1;
  if (o.page) {
    const w = r * 2.1, h = r * 1.6;
    rr(ctx, x - w / 2 + 2, y - h / 2 + 3, w, h, 6);
    ctx.fillStyle = darken(mix(c.bgDeep, c.label, 0.82), 0.3); ctx.fill();
    rr(ctx, x - w / 2, y - h / 2, w, h, 6);
    ctx.fillStyle = mix(c.bgDeep, c.label, 0.82);
    ctx.fill();
    const n = Math.max(1, Math.round(4 * clamp01(u)));
    for (let i = 0; i < n; i++) {
      const ly = y - h / 2 + 6 + i * 8;
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + 6, ly);
      ctx.lineTo(x - w / 2 + 6 + (w - 14) * (i === 3 ? 0.5 : 0.86), ly);
      ctx.strokeStyle = darken(c.labelMuted, 0.05);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    return;
  }
  ctx.save();
  ctx.lineCap = 'round';
  const n = Math.max(3, Math.round(52 * clamp01(u)));
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const uu = (i / 52) * clamp01(u);
    const a = uu * Math.PI * 2 * 2.1 + t * 0.2;
    const rad = r * (0.16 + 0.84 * uu);
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad * 0.92;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.strokeStyle = col; ctx.lineWidth = 4.4; ctx.stroke();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.34, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  ctx.restore();
}

/** A knot of tape, drawn once and kept: the boiled seed's readers, tangled. */
function drawTangle(ctx, x, y, r, col) {
  ctx.beginPath();
  const rnd = mulberry32(41);
  let px = x, py = y;
  ctx.moveTo(px, py);
  for (let i = 0; i < 24; i++) {
    const a = rnd() * Math.PI * 2;
    px += Math.cos(a) * r * 0.3;
    py += Math.sin(a) * r * 0.24;
    ctx.lineTo(px, py);
  }
  ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.stroke();
}

/** The cook who never arrives: a hat, a face, and a lot of waiting. */
function drawCook(ctx, c, x, y, r, t) {
  const col = c.label;
  const bob = Math.sin(t * 2.2) * 1.6;
  ctx.save();
  ctx.translate(0, bob);
  rr(ctx, x - r * 0.62, y + r * 0.16, r * 1.24, r * 0.5, 5);
  ctx.fillStyle = mix(c.bgDeep, c.label, 0.7); ctx.fill();
  for (const [dx, dy, rr2] of [[-0.4, -0.1, 0.44], [0.06, -0.26, 0.5], [0.44, -0.06, 0.42]]) {
    ctx.beginPath();
    ctx.arc(x + r * dx, y + r * dy + 2.5, r * rr2, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.25); ctx.fill();
    ctx.beginPath();
    ctx.arc(x + r * dx, y + r * dy, r * rr2 - 2.5, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
  }
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.2, y + r * 0.1, r * 0.075, r * 0.095);
    ctx.fillStyle = darken(c.label, 0.6); ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x - r * 0.16, y + r * 0.34);
  ctx.lineTo(x + r * 0.16, y + r * 0.34);
  ctx.strokeStyle = darken(c.label, 0.6); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A two-tone flame with a face, its base at (x, y). */
function drawFlame(ctx, c, x, y, k, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  const f = 1 + 0.08 * Math.sin(t * 23) + 0.05 * Math.sin(t * 37);
  ctx.scale(1, f);
  ctx.beginPath();
  ctx.arc(0, -8, 16, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.flame, 0.16);
  ctx.fill();
  const tear = (w, h) => {
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.quadraticCurveTo(w, -h * 0.35, w * 0.8, -h * 0.1);
    ctx.arc(0, -h * 0.1, w * 0.8, 0, Math.PI);
    ctx.quadraticCurveTo(-w, -h * 0.35, 0, -h);
    ctx.closePath();
  };
  tear(9, 26);
  ctx.fillStyle = c.flame; ctx.fill();
  tear(5, 15);
  ctx.fillStyle = c.warning; ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, s * 2.6, -3, 1.7, 2.3);
    ctx.fillStyle = darken(c.warning, 0.82); ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 1.2, 2.8, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.strokeStyle = darken(c.warning, 0.82); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The brass diya from the first night, with a live flame. */
function drawDiya(ctx, c, x, gy, s, t) {
  const rx = 24 * s, ry = 7.5 * s;
  ellipse(ctx, x, gy + 3, rx, ry);
  ctx.fillStyle = darken(c.s2, 0.48); ctx.fill();
  ellipse(ctx, x, gy, rx, ry);
  ctx.fillStyle = c.s2; ctx.fill();
  ellipse(ctx, x, gy - 1.5, rx * 0.76, ry * 0.54);
  ctx.fillStyle = darken(c.s2, 0.2); ctx.fill();
  ellipse(ctx, x, gy - 2.5, rx * 0.62, ry * 0.36);
  ctx.fillStyle = c.warning; ctx.fill();
  ellipse(ctx, x - rx * 0.42, gy - 3.4, rx * 0.2, ry * 0.2, -0.4);
  ctx.fillStyle = lighten(c.s2, 0.5); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, gy - ry * 0.3);
  ctx.lineTo(x, gy - 15 * s);
  ctx.strokeStyle = darken(c.bgDeep, 0.25);
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  drawFlame(ctx, c, x + Math.sin(t * 3.1) * 1.4 * s, gy - 15 * s, s * 0.85, t);
}

/** Ajji's cookbook, open at the dosa page, seen from just above. */
function drawCookbook(ctx, c, x, gy, s, t, o = {}) {
  const pw = 28 * s, ph = 27 * s;
  const open = o.open ?? 1;
  const paper = mix(c.bgSurface, c.broth, 0.5);
  const ink = darken(paper, 0.55);
  const w = pw * 1.06 * (0.24 + 0.76 * open);
  // spine top, outer top, outer bottom, spine bottom
  const quad = (side) => [
    [x, gy - ph],
    [x + side * w, gy - ph * 0.74],
    [x + side * w * 0.94, gy - ph * 0.1],
    [x, gy - ph * 0.36],
  ];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w * 0.94, gy - ph * 0.1);
  ctx.lineTo(x + w * 0.94, gy - ph * 0.1);
  ctx.lineTo(x + w * 0.88, gy + 1);
  ctx.lineTo(x - w * 0.88, gy + 1);
  ctx.closePath();
  ctx.fillStyle = darken(paper, 0.45);
  ctx.fill();
  for (const side of [-1, 1]) {
    const q = quad(side);
    ctx.beginPath();
    ctx.moveTo(q[0][0], q[0][1] + 3.5);
    for (const p of q) ctx.lineTo(p[0], p[1] + 3.5);
    ctx.closePath();
    ctx.fillStyle = darken(paper, 0.36);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(q[0][0], q[0][1]);
    for (const p of q) ctx.lineTo(p[0], p[1]);
    ctx.closePath();
    ctx.fillStyle = paper;
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const v = 0.14 + i * 0.16;
      const ao = [lerp(q[1][0], q[2][0], v), lerp(q[1][1], q[2][1], v)];
      const as = [lerp(q[0][0], q[3][0], v), lerp(q[0][1], q[3][1], v)];
      ctx.beginPath();
      ctx.moveTo(lerp(as[0], ao[0], 0.12), as[1]);
      ctx.lineTo(lerp(as[0], ao[0], i === 4 ? 0.48 : 0.86), ao[1]);
      ctx.strokeStyle = i === 0 && o.hot ? c.s6 : ink;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(q[0][0] + side * 2, q[0][1] + 1.5);
    ctx.lineTo(q[1][0] - side * 2, q[1][1] + 1.5);
    ctx.strokeStyle = lighten(paper, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x, gy - ph + 2);
  ctx.lineTo(x, gy - ph * 0.3);
  ctx.strokeStyle = darken(paper, 0.52);
  ctx.lineWidth = 3.4;
  ctx.stroke();
  // the ribbon marking the dosa page
  ctx.beginPath();
  ctx.moveTo(x - 1.8 * s, gy - ph * 0.35);
  ctx.lineTo(x + 1.8 * s, gy - ph * 0.35);
  ctx.lineTo(x + 1.8 * s, gy - ph * 0.1);
  ctx.lineTo(x - 1.8 * s, gy - ph * 0.1);
  ctx.closePath();
  ctx.fillStyle = c.s6;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, gy - ph * 0.1);
  ctx.lineTo(x + 2.8 * s, gy - ph * 0.1 + 15 * s);
  ctx.strokeStyle = c.s6;
  ctx.lineWidth = 3.6 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** One sample standing on the table, its base on the table top at gy. */
export function drawSample(ctx, c, k, x, gy, s, t, o = {}) {
  const S = SAMPLES[k];
  const a = o.alpha ?? 1;
  const sc = s * (k === 3 ? 1.5 : k === 0 ? 1.5 : 1.6);
  ctx.save();
  ctx.globalAlpha *= a;
  if (k === 0) {
    drawCookbook(ctx, c, x, gy, sc, t, { open: o.open ?? 1, hot: o.hot });
  } else if (k === 3) {
    drawDiya(ctx, c, x, gy, sc, t);
  } else {
    const boiled = k === 2;
    const sprout = boiled ? 0 : o.grow ?? 0;
    const cy = gy - 11 * sc;
    drawSeed(ctx, c, x, cy, sc, t, {
      ang: boiled ? 0.3 : -0.25,
      swell: boiled ? 0.9 : 0.85,
      boiled,
      squash: boiled ? 0.28 : 0,
      crack: 0.85,
      root: boiled ? 0 : 0.2 + 0.2 * sprout,
      shoot: sprout * 0.75,
    });
    const fr = 13 * sc * (boiled ? 1.306 * 1.154 : 1.204) * 0.3;
    if (boiled) {
      for (const sg of [-1, 1]) {
        ctx.beginPath();
        const bx0 = x + sg * fr * 0.5, by0 = cy + fr * 0.1, e = fr * 0.3;
        ctx.moveTo(bx0 - e, by0 - e);
        ctx.lineTo(bx0 + e, by0 + e);
        ctx.moveTo(bx0 + e, by0 - e);
        ctx.lineTo(bx0 - e, by0 + e);
        ctx.strokeStyle = darken(c.bgDeep, 0.05); ctx.lineWidth = 2.8; ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, cy + fr * 0.72, fr * 0.36, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.strokeStyle = darken(c.bgDeep, 0.05); ctx.lineWidth = 2.8; ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      for (const sg of [-1, 1]) {
        ellipse(ctx, x + sg * fr * 0.56, cy + fr * 0.1, fr * 0.42, fr * 0.54);
        ctx.fillStyle = lighten(c.bgDeep, 0.78); ctx.fill();
        ellipse(ctx, x + sg * fr * 0.56 + fr * 0.13, cy + fr * 0.12, fr * 0.2, fr * 0.26);
        ctx.fillStyle = darken(c.bgDeep, 0.05); ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(x, cy + fr * 0.62, fr * 0.4, 0.16 * Math.PI, 0.84 * Math.PI);
      ctx.strokeStyle = darken(c.bgDeep, 0.05); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  ctx.restore();
}

// -- The probe: one question put to one sample --------------------------------

/**
 * The probe plays above the sample that is being run, at (x, y) with radius r.
 * kind is a READOUTS index, id the sample's id, u how far that question has got.
 * A mechanism the sample has not got is drawn in the same place, pale and
 * dashed and stuck at a third of the way - the shape that is not there.
 */
export function drawProbe(ctx, c, x, y, r, kind, id, u, t) {
  const S = SAMPLES[sampleOf(id)];
  const on = !!S.has[kind];
  const k = S.id;
  const uu = on ? clamp01(u) : 0.3;
  if (READOUTS[kind].id === 'read') { probeRead(ctx, c, x, y, r, k, uu, t, on); return; }
  ctx.save();
  if (!on) {
    ctx.globalAlpha *= 0.3;
    ghostRing(ctx, c, x, y, r);
  }
  switch (READOUTS[kind].id) {
    case 'carry': drawTape(ctx, c, x, y, r * 0.82, uu, t, { col: c.s1, page: k === 'book' }); break;
    case 'build': probeBuild(ctx, c, x, y, r, uu, on); break;
    case 'copy': probeCopy(ctx, c, x, y, r, uu, t, k, on); break;
    default: probeAnswer(ctx, c, x, y, r, uu, t, on); break;
  }
  ctx.restore();
}

/** The lit disc the probe plays on: the sample under the lens. */
export function probeStage(ctx, c, x, y, r) {
  const d = r + 5;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 4, d, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, d, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.62); ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ellipse(ctx, x - d * 0.34, y - d * 0.5, d * 0.3, d * 0.16, -0.5);
  ctx.fillStyle = alpha(c.label, 0.07);
  ctx.fill();
  ctx.restore();
}

/** The dashed ring that says: this is the shape the sample does not have. */
function ghostRing(ctx, c, x, y, r) {
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = alpha(c.labelMuted, 0.55);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * The reader grips the tape and runs along it. The tape, the tangle and the
 * waiting cook are drawn in full: they are really there. Only the reader
 * itself is the thing a boiled seed is missing, so only it fades.
 */
function probeRead(ctx, c, x, y, r, k, u, t, on) {
  if (k === 'flame') {
    ctx.save();
    ctx.globalAlpha *= 0.3;
    ghostRing(ctx, c, x, y, r);
    drawBot(ctx, c, x - r * 0.3, y - r * 0.16, r * 0.5, t, { work: 0, grip: 0, mood: 'stuck' });
    ctx.restore();
    return;
  }
  drawTape(ctx, c, x, y, r * 0.78, 1, t, { col: c.s1, page: k === 'book' });
  if (k === 'book') {
    drawCook(ctx, c, x + r * 0.62, y + r * 0.16, r * 0.56, t);
    return;
  }
  if (k === 'boiled') {
    drawTangle(ctx, x + r * 0.12, y + r * 0.06, r * 0.8, darken(c.s1, 0.1));
    drawBot(ctx, c, x - r * 0.58, y - r * 0.16, r * 0.5, t, {
      work: 0, grip: 0, mood: 'stuck', alpha: 0.5, col: mix(c.s5, c.bgDeep, 0.25),
    });
    return;
  }
  const slide = lerp(-r * 0.62, r * 0.42, u);
  drawBot(ctx, c, x + slide, y - r * 0.16, r * 0.5, t, { work: u, grip: clamp01(u * 2.4) });
  if (on && u > 0.55) {
    const k2 = (u - 0.55) / 0.45;
    sparkle(ctx, x + slide + r * 0.6, y - r * 0.16, r * (0.18 + 0.2 * k2) * (1 + 0.3 * Math.sin(t * 9)), c.good);
  }
}

/** Beads dropped onto a chain: proteins, one after another. */
function probeBuild(ctx, c, x, y, r, u, on) {
  const n = on ? Math.max(1, Math.round(5 * clamp01(u))) : 1;
  const w = r * 1.62;
  const br = r * 0.26;
  // the line the chain is being built along
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - br, y + 0.5);
  ctx.lineTo(x + w / 2 + br, y + 0.5);
  ctx.strokeStyle = alpha(c.meat, 0.28);
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const bx = n > 1 ? x - w / 2 + (i * w) / (n - 1) : x;
    const by = lerp(y - r * 0.6, y, clamp01(u * 5 - i));
    if (i < n - 1) {
      ctx.beginPath();
      ctx.moveTo(bx + br, y);
      ctx.lineTo(bx + w / (n - 1) - br, y);
      ctx.strokeStyle = alpha(c.meat, 0.8); ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(bx, by + 2.5, br, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.meat, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = c.meat; ctx.fill();
    ellipse(ctx, bx - br * 0.34, by - br * 0.38, br * 0.34, br * 0.22, -0.5);
    ctx.fillStyle = lighten(c.meat, 0.6); ctx.fill();
  }
  if (on && u >= 0.98) {
    const bw = r * 0.42, bh = r * 0.3;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) {
        const bxx = x - bw * 1.5 + i * bw, byy = y - r * 0.72 - j * bh - bh;
        rr(ctx, bxx, byy + 2, bw - 3, bh - 3, 3);
        ctx.fillStyle = darken(mix(c.bgSurface, c.broth, 0.7), 0.35); ctx.fill();
        rr(ctx, bxx, byy, bw - 3, bh - 3, 3);
        ctx.fillStyle = mix(c.bgSurface, c.broth, 0.7); ctx.fill();
      }
    }
  }
}

/** A copy of the tape, and whatever did the copying. */
function probeCopy(ctx, c, x, y, r, u, t, k, on) {
  const page = k === 'book';
  drawTape(ctx, c, x - r * 0.56, y, r * 0.5, 1, t, { col: c.s1, page });
  const made = on ? clamp01((u - 0.25) / 0.6) : 0;
  if (made <= 0) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, made * 2.2);
  drawTape(ctx, c, x + r * 0.56, y, r * 0.5, 1, t, { col: c.s1, page });
  ctx.restore();
  if (!on) return;
  if (page) {
    rr(ctx, x - r * 0.28, y + r * 0.2, r * 0.56, r * 0.32, 5);
    ctx.fillStyle = darken(c.labelMuted, 0.4); ctx.fill();
    rr(ctx, x - r * 0.28, y + r * 0.1, r * 0.56, r * 0.32, 5);
    ctx.fillStyle = c.labelMuted; ctx.fill();
    rr(ctx, x - r * 0.15, y - r * 0.12, r * 0.3, r * 0.22, 3);
    ctx.fillStyle = mix(c.bgDeep, c.label, 0.82); ctx.fill();
  } else {
    drawCopyist(ctx, c, x, y + r * 0.56, r * 0.46, t, { working: made });
  }
}

/** A signal arrives, and a switch on the tape throws. */
function probeAnswer(ctx, c, x, y, r, u, t, on) {
  const base = y + r * 0.66;
  rr(ctx, x - r * 0.62, base - r * 0.02, r * 1.24, r * 0.36, 7);
  ctx.fillStyle = darken(c.s1, 0.55); ctx.fill();
  rr(ctx, x - r * 0.62, base - r * 0.12, r * 1.24, r * 0.36, 7);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.55); ctx.fill();
  rr(ctx, x - r * 0.48, base - r * 0.06, r * 0.96, r * 0.1, 4);
  ctx.fillStyle = darken(c.bgDeep, 0.1); ctx.fill();
  const arrive = clamp01(u / 0.5);
  const flip = on ? clamp01((u - 0.42) / 0.42) : 0;
  const ang = lerp(-0.7, 0.74, flip);
  const hx = x, hy = base - r * 0.1;
  const len = r * 0.92;
  const tipX = hx + Math.cos(ang) * len, tipY = hy - Math.sin(ang) * len;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(tipX, tipY);
  ctx.strokeStyle = mix(c.bgSurface, c.label, 0.7); ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath(); ctx.arc(tipX, tipY + 2.5, r * 0.24 + 2, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.05); ctx.fill();
  ctx.beginPath(); ctx.arc(tipX, tipY, r * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = flip > 0.5 ? c.good : c.warning; ctx.fill();
  ellipse(ctx, tipX - r * 0.09, tipY - r * 0.1, r * 0.09, r * 0.055, -0.5);
  ctx.fillStyle = lighten(flip > 0.5 ? c.good : c.warning, 0.6); ctx.fill();
  ctx.beginPath(); ctx.arc(hx, hy, r * 0.1, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.05); ctx.fill();
  if (on) {
    const sx = lerp(x - r * 1.1, x - r * 0.3, arrive);
    for (let i = 0; i < 3; i++) {
      const tx = sx - i * r * 0.2;
      ctx.beginPath(); ctx.arc(tx, y - r * 0.5, r * (0.11 - i * 0.025), 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.accent, 0.75 - i * 0.22);
      ctx.fill();
    }
    ctx.beginPath(); ctx.arc(sx, y - r * 0.5, r * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = c.accent; ctx.fill();
    ctx.beginPath(); ctx.arc(sx - r * 0.05, y - r * 0.55, r * 0.05, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.accent, 0.6); ctx.fill();
    if (flip > 0.05) {
      ctx.beginPath();
      ctx.arc(tipX, tipY, r * (0.24 + 0.6 * flip), 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.good, 0.5 * (1 - flip));
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}

// -- The table ----------------------------------------------------------------

/** Ajji's table: a wooden top, a front apron with the labels on it, two feet. */
export function drawTable(ctx, c) {
  const wood = darken(c.wood, 0.24);
  const x0 = LAY.card.x, x1 = LAY.card.x + LAY.card.w, w = x1 - x0;
  for (const lx of [x0 + 14, x1 - 42]) {
    rr(ctx, lx, LAY.apronY + LAY.apronH - 2, 28, 24, 5);
    ctx.fillStyle = darken(wood, 0.45); ctx.fill();
    rr(ctx, lx, LAY.apronY + LAY.apronH - 6, 28, 24, 5);
    ctx.fillStyle = darken(wood, 0.32); ctx.fill();
  }
  rr(ctx, x0 + 6, LAY.apronY + 4, w - 12, LAY.apronH, 7);
  ctx.fillStyle = darken(wood, 0.5); ctx.fill();
  rr(ctx, x0 + 6, LAY.apronY, w - 12, LAY.apronH, 7);
  ctx.fillStyle = darken(wood, 0.36); ctx.fill();
  rr(ctx, x0, LAY.slabY + 4, w, LAY.slabH, 8);
  ctx.fillStyle = darken(wood, 0.52); ctx.fill();
  rr(ctx, x0, LAY.slabY, w, LAY.slabH, 8);
  ctx.fillStyle = wood; ctx.fill();
  ctx.fillStyle = lighten(wood, 0.3);
  ctx.fillRect(x0 + 10, LAY.slabY + 3, w - 20, 3);
}

/** The bench: the wall, the table, four samples, their names and tallies. */
export function drawBench(ctx, c, led, o = {}) {
  drawWall(ctx, c);
  for (let i = 0; i < 8; i++) {
    ellipse(ctx, LAY.centre, LAY.ground - 44, 130 + i * 38, 56 + i * 22);
    ctx.fillStyle = alpha(c.warning, 0.022);
    ctx.fill();
  }
  drawTable(ctx, c);
  const wood = darken(c.wood, 0.24);
  for (let k = 0; k < N_S; k++) {
    const x = LAY.slots[k];
    const on = k === o.sel;
    const col = sCol(c, k);
    const pulse = 0.5 + 0.5 * Math.sin(o.t * 4);
    ellipse(ctx, x, LAY.ground + 6, 46, 11);
    ctx.fillStyle = on ? mix(wood, col, 0.25 + 0.4 * pulse) : darken(wood, 0.5);
    ctx.fill();
    const bob = on && led.active ? Math.sin(o.t * 5) * 2.2 : 0;
    drawSample(ctx, c, k, x, LAY.ground - bob, on ? 1 : 0.84, o.t, {
      alpha: on ? 1 : 0.6,
      grow: led.grow,
      open: on ? 1 : 0.55,
    });
    if (on) {
      const p = led.active ? 1 + 0.04 * Math.sin(o.t * 6) : 1;
      pill(ctx, c, SAMPLES[k].label, x, LAY.nameY, { bg: col, size: 15, scale: p });
    } else {
      pill(ctx, c, SAMPLES[k].label, x, LAY.nameY, {
        bg: mix(c.bgSurface, col, 0.3), ink: c.label, size: 15,
      });
    }
    drawTally(ctx, c, led, k, x, LAY.dotY);
  }
}

// -- The Ledger page ----------------------------------------------------------

/** Five tally marks under a sample's name, filling in as its cells land. */
export function drawTally(ctx, c, led, k, x, y) {
  for (let q = 0; q < N_Q; q++) {
    const dx = x - (N_Q - 1) * 8 + q * 16;
    if (led.has(k, q)) {
      ctx.beginPath(); ctx.arc(dx, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = SAMPLES[k].ans[q] ? c.good : c.bad; ctx.fill();
      ctx.beginPath(); ctx.arc(dx, y, 2, 0, Math.PI * 2);
      ctx.fillStyle = lighten(SAMPLES[k].ans[q] ? c.good : c.bad, 0.6); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(dx, y, 4.5, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.labelMuted, 0.5);
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  }
}

/**
 * Ajji's page: the five readout names down the left, the four samples across
 * the top, and a tick or a cross in every cell. Cells arrive one at a time as
 * a sample is run; nothing on the page is ever rewritten.
 * o: { sel, q (the question being asked now), pop (age per question) }
 */
export function drawLedger(ctx, c, led, o = {}) {
  const K = LAY.card;
  drawCard(ctx, c, K.x, K.y, K.w, K.h);
  pill(ctx, c, 'column by column', K.x + 18, LAY.headRowY, { bg: c.labelMuted, size: 14, align: 'left' });

  const selCx = colCx(o.sel);
  const bandH = LAY.rowY[4] - LAY.bandTop + 42;
  ctx.save();
  rr(ctx, selCx - LAY.colW / 2 + 6, LAY.bandTop - 6, LAY.colW - 12, bandH, 10);
  ctx.fillStyle = mix(c.bgSurface, sCol(c, o.sel), 0.13);
  ctx.fill();
  rr(ctx, selCx - LAY.colW / 2 + 6, LAY.bandTop - 6, 5, bandH, 2.5);
  ctx.fillStyle = sCol(c, o.sel);
  ctx.fill();
  if (o.q >= 0) {
    const ry = LAY.rowY[o.q];
    rr(ctx, K.x + 8, ry - 19, K.w - 16, 38, 8);
    ctx.fillStyle = mix(c.bgSurface, sCol(c, o.sel), 0.26);
    ctx.fill();
  }
  ctx.restore();

  for (let k = 0; k < N_S; k++) {
    const cx = colCx(k);
    const name = SAMPLES[k].label;
    ctx.font = font(c, 800, 15);
    const bw = Math.max(78, ctx.measureText(name).width + 26);
    rr(ctx, cx - bw / 2, LAY.headRowY - 15, bw, 30, 9);
    ctx.fillStyle = k === o.sel ? sCol(c, k) : mix(c.bgSurface, sCol(c, k), 0.3);
    ctx.fill();
    ctx.strokeStyle = alpha(sCol(c, k), 0.8);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = k === o.sel ? c.bgDeep : c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, cx, LAY.headRowY + 1);
  }

  // Ruled lines, as strokes so they never read as a chip's box.
  ctx.beginPath();
  ctx.moveTo(K.x + 10, LAY.sepY);
  ctx.lineTo(K.x + K.w - 10, LAY.sepY);
  ctx.strokeStyle = alpha(c.stroke, 0.6);
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let k = 0; k < N_S; k++) {
    const cx = colCx(k);
    ctx.beginPath();
    ctx.moveTo(cx - LAY.colW / 2 + 12, LAY.bandTop - 6);
    ctx.lineTo(cx - LAY.colW / 2 + 12, LAY.bandTop + bandH - 6);
    ctx.strokeStyle = alpha(c.stroke, 0.32);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  for (let q = 0; q < N_Q; q++) {
    const ry = LAY.rowY[q];
    ctx.fillStyle = q === READ_ROW ? c.accent : c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(READOUTS[q].label, K.x + 20, ry);
    if (q === READ_ROW) {
      rr(ctx, K.x + 9, ry - 13, 5, 26, 2.5);
      ctx.fillStyle = c.accent; ctx.fill();
    }
    for (let k = 0; k < N_S; k++) {
      const cx = colCx(k);
      if (!led.has(k, q)) { drawBadge(ctx, c, cx, ry, null); continue; }
      const pop = outBack(clamp01((o.pop?.[q] ?? 99) / POP_S));
      drawBadge(ctx, c, cx, ry, !!SAMPLES[k].ans[q], 0.72 + 0.28 * pop);
    }
  }
}
