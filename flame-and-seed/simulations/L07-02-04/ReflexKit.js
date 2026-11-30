/**
 * ReflexKit - the reflex arc of L07-02-04 ("The gap"), the synapse at each of
 * its two junctions, and the cartoon apparatus both are drawn on. Not a scene:
 * it exports two model classes and the drawing functions that the three
 * BuildTheReflexScene presets share.
 *
 *   Arc      - the whole circuit: fingertip -> spinal cord -> arm muscle, with
 *              the branch up to the brain. A stopwatch times it, not a clock.
 *   Synapse  - one gap, zoomed: the arriving wave, calcium, exocytosis, the
 *              molecule crossing, the receptors, the new wave.
 *
 * Numbers (the slide's, or the model's own; all logged in GENERATION-LOG.md):
 *   PULL_MS  30  touch to the hand off the flame. The slide says "about thirty
 *                 milliseconds" (s03). The fastest reflex in the body, the
 *                 monosynaptic stretch reflex, is about 25-30 ms, and a
 *                 withdrawal from a fingertip is slower than that, so the old
 *                 20 was below anything measured.
 *   FEEL_MS 150  touch to the brain reporting the hurt. The slide gives no
 *                 number, only "the brain takes longer"; 150 ms is the model's
 *                 own and sits in the real 100-200 ms band for pain felt.
 *   GAP_NM   20  the synaptic gap, a fiftieth of a micrometre (the slide).
 *   SYN_MS  0.5  the delay at one synapse, drawn SYN_SLOW times slower.
 *
 * The on-screen leg lengths are compressed, so the release is watchable and the
 * muscle is seen to bulge; the numbers on the stopwatch are the real ones, which
 * is what the Lens line promises ("timings are real").
 *
 * Every colour comes from the theme tokens in the `c` that StoryKit resolves.
 */
import {
  W, H, rr, pill, font, ellipse, blob, mix, alpha, lighten, darken,
  mulberry32, leader, drawWall, drawCard, drawFlame,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;

// -- Numbers the scenes show -------------------------------------------------

export const PULL_MS = 30;
export const FEEL_MS = 150;
export const GAP_NM = 20;
export const SYN_MS = 0.5;
export const SYN_SLOW = 12600;          // 0.5 ms of synapse drawn over 6.3 s
                                        // (SYN_AT.wave + SYN_SEG.wave, below)

// -- Colours: one categorical token per part of the circuit --------------------

export const colNeuron = (c) => c.s1;     // the sensory neuron and its tip
export const colMotor = (c) => c.s3;      // the motor neuron
export const colGap = (c) => c.s4;        // the synapse and its transmitter
export const colWave = (c) => c.s2;       // a wave travelling
export const colCa = (c) => c.s8;         // calcium
export const colMuscle = (c) => c.s5;     // the muscle
export const colBrain = (c) => c.s6;      // the brain and its branch
export const colSpine = (c) => mix(c.bgSurface, c.labelMuted, 0.34);
export const colSpineHi = (c) => mix(c.bgSurface, c.label, 0.30);
export const colMembrane = (c) => mix(c.bgSurface, c.s1, 0.22);

// -- Small shared helpers -----------------------------------------------------

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** A pop tail is still moving until it has run its course. */
const tail = (age) => age >= 0 && age < 1.8;
const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

/** A dot with a cushion shade and one highlight: the course's bead scale. */
export function bead(ctx, c, x, y, r, col, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.22, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 4) {
    ellipse(ctx, x - r * 0.32, y - r * 0.34, r * 0.3, r * 0.18, -0.6);
    ctx.fillStyle = lighten(col, 0.62);
    ctx.fill();
  }
  ctx.restore();
}

/** A happy / strained face, used on the brain, the muscle and the next neuron. */
function face(ctx, c, x, y, r, col, mood) {
  const ex = r * 0.34, ey = -r * 0.06, er = r * 0.14;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * ex, y + ey, er, er * 1.2);
    ctx.fillStyle = lighten(col, 0.92);
    ctx.fill();
    ellipse(ctx, x + s * ex + er * 0.3, y + ey + er * 0.3, er * 0.45, er * 0.5);
    ctx.fillStyle = darken(col, 0.82);
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'strain') ctx.arc(x, y + r * 0.46, r * 0.2, 1.1 * Math.PI, 1.9 * Math.PI);
  else if (mood === 'ouch') ctx.arc(x, y + r * 0.34, r * 0.16, 0, TAU);
  else ctx.arc(x, y + r * 0.26, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.74);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const s of [-1, 1]) {
    if (mood !== 'ouch') break;
    ellipse(ctx, x + s * r * 0.62, y + r * 0.28, r * 0.13, r * 0.09);
    ctx.fillStyle = alpha(lighten(col, 0.35), 0.55);
    ctx.fill();
  }
}

/** The travelling action potential: a bright bead with a comet tail. */
export function waveBead(ctx, c, x, y, dir, col, o = {}) {
  const r = o.r ?? 10;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (let k = 1; k <= 3; k++) {
    ctx.beginPath();
    ctx.arc(x - dir * k * 12, y, r * (1 - k * 0.24), 0, TAU);
    ctx.fillStyle = alpha(col, 0.24 / k);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.2, r * 1.2, 0, TAU);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 1.2, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.36, r * 0.36, r * 0.22, -0.6);
  ctx.fillStyle = lighten(col, 0.7);
  ctx.fill();
  ctx.restore();
}

/** A chip with a dashed leader from its edge to the thing it names. */
export function tag(ctx, c, text, x, y, col, to, o = {}) {
  const b = pill(ctx, c, text, x, y, { bg: col, size: o.size ?? 14, align: o.align ?? 'left' });
  if (to) {
    const ax = o.align === 'right' ? b.x0 : o.align === 'left' ? b.x0 + b.w : b.x0 + b.w / 2;
    leader(ctx, ax, b.y0 + b.h / 2, to[0], to[1], col, 0.8);
  }
  return b;
}

/** The backdrop: the warm kitchen wall every scene in this course hangs on. */
export function drawBackdrop(ctx, c) {
  drawWall(ctx, c);
}

// =============================================================================
// The Synapse model: one gap, zoomed in
// =============================================================================

/** The eight steps of a release, in screen seconds. A real one takes SYN_MS. */
export const SYN_ORDER = ['arrive', 'calcium', 'fuse', 'spill', 'cross', 'dock', 'open', 'wave'];
export const SYN_AT = { arrive: 0, calcium: 0.9, fuse: 1.8, spill: 2.6, cross: 3.3, dock: 4.2, open: 4.8, wave: 5.5 };
export const SYN_SEG = { arrive: 0.9, calcium: 0.9, fuse: 0.8, spill: 0.7, cross: 0.9, dock: 0.6, open: 0.7, wave: 0.8 };
/** The last step to finish before a given block stops the sequence. */
const STOPS = { none: null, nocross: 'arrive', release: 'fuse', gap: 'cross', receptor: 'dock' };

/** Presets the "which step does a drug hit" select offers, in lesson order. */
export const BLOCKS = [
  { value: 'none', label: 'nothing blocked' },
  { value: 'release', label: 'vesicles emptied' },
  { value: 'gap', label: 'the gap blocked' },
  { value: 'receptor', label: 'receptors kept shut' },
];

/** Layout of the zoomed gap, in the 680x520 design space. */
export const SYN_L = {
  cy: 262,
  bulb: { x: 202, rx: 116, ry: 118 },
  axon: { y: 196, w: 40 },
  wall: 318,
  post: { x: 410, w: 20 },
  nerve: { x: 546, r: 108, ry: 132 },
  rec: [190, 240, 288, 334],
  gate: [[162, 151], [202, 144], [242, 151]],
  measureY: 402,
  measureChipY: 426,
  promptY: 460,
  stepsY: 500,
  stepsY2: 470,
};

/**
 * A running record of the release steps, chained by measured width across two
 * rows so all eight fit whatever the labels are.
 * o: { x0, y0, y1, size, on(text) -> 0..1 | 0 }
 */
export function stepChips(ctx, c, items, o) {
  const x0 = o.x0 ?? 24;
  const limit = o.limit ?? 540;
  const rows = [o.y0 ?? SYN_L.stepsY2, o.y1 ?? SYN_L.stepsY];
  let x = x0;
  let r = 0;
  for (const it of items) {
    const u = o.on(it);
    if (u <= 0) continue;
    if (x > limit) { r += 1; x = x0; if (r >= rows.length) break; }
    const b = pill(ctx, c, it.text, x, rows[r], {
      bg: u >= 1 ? c.good : (it.col ?? colWave(c)), size: o.size ?? 14, align: 'left',
      alpha: 0.5 + 0.5 * u,
    });
    x = b.x0 + b.w + 8;
  }
}

export class Synapse {
  constructor(seed = 7) {
    this.seed = seed;
    this.reset('none');
  }

  /** Start again from the beginning. `block` is one of the BLOCKS values. */
  reset(block = 'none') {
    this.block = block;
    this.t = 0;
    this.i = -1;              // index into SYN_ORDER; -1 is "not started"
    this.started = false;
    this.done = false;
    this.ended = null;        // the step that finished on the last step()
    this.stopped = null;      // the step a block stopped the sequence at
    const rnd = mulberry32(this.seed);
    // nine vesicles, seeded so every replay is the same picture
    this.ves = [];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU + rnd() * 0.5;
      const d = (k % 3 === 0 ? 0.14 : 0.4) + rnd() * 0.42;
      this.ves.push({
        x: SYN_L.bulb.x + Math.cos(a) * d * SYN_L.bulb.rx,
        y: SYN_L.cy + Math.sin(a) * d * SYN_L.bulb.ry,
        r: 13 + rnd() * 5,
        n: 3 + Math.floor(rnd() * 3),      // transmitter dots it holds
        ph: rnd() * TAU,
        toY: SYN_L.cy + (k % 2 ? 46 : -44),
      });
    }
    this.ves.sort((p, q) => p.x - q.x);
    // eight molecules spat into the cleft, and twelve ions behind the receptors
    this.mol = [];
    for (let k = 0; k < 8; k++) this.mol.push({ k, ph: rnd() * TAU, sp: 0.8 + rnd() * 0.45 });
    this.ions = [];
    for (let k = 0; k < 12; k++) this.ions.push({ k, ph: rnd() * TAU, sp: 0.9 + rnd() * 0.4 });
    return this;
  }

  /** Arm the sequence. Nothing at a gap moves until the wave arrives. */
  fire() { this.started = true; return this; }
  /** True only while the sequence is actually playing. */
  get busy() { return this.started && !this.done; }
  get phase() { return this.i < 0 ? 'idle' : SYN_ORDER[this.i]; }
  /** 0..1 progress through step `name`; 0 before it, 1 after. */
  seg(name) {
    const k = SYN_ORDER.indexOf(name);
    if (k < 0 || !this.started) return 0;
    if (this.i > k) return 1;
    if (this.i < k) return 0;
    return clamp01(this.t / SYN_SEG[name]);
  }
  /** Did a new wave start in the next neuron? */
  get passed() { return this.block === 'none' && this.started && this.t >= SYN_AT.wave; }
  /** The step a block stopped the sequence at, or null. */
  get stuckAt() { return this.done && STOPS[this.block] ? STOPS[this.block] : null; }
  /** How much transmitter made it across: 0 none, 1 all the way to a receptor. */
  get crossed() {
    if (this.block === 'nocross' || this.block === 'release') return 0;
    return this.seg('cross');
  }
  /** Progress of the new wave in the next neuron, 0..1, or -1 before it starts. */
  get newWave() {
    if (!this.started || this.t < SYN_AT.wave) return -1;
    return clamp01((this.t - SYN_AT.wave) / SYN_SEG.wave);
  }

  /** Advance. Returns the name of the step that finished, or null. */
  step(d) {
    if (this.done || !this.started) return null;
    if (this.i < 0) this.i = 0;
    this.t += d;
    let ended = null;
    while (this.i < SYN_ORDER.length && this.t >= SYN_SEG[SYN_ORDER[this.i]]) {
      ended = SYN_ORDER[this.i];
      this.t -= SYN_SEG[ended];
      this.i += 1;
      const stop = STOPS[this.block];
      if (stop && ended === stop) { this.stopped = stop; this.done = true; break; }
      // The last step ran off the end: park on it at full progress and stop.
      // (Resetting i and t without breaking would satisfy the while's own
      // condition again and spin for ever.)
      if (this.i >= SYN_ORDER.length) {
        this.i = SYN_ORDER.length - 1;
        this.t = SYN_SEG.wave;
        this.done = true;
        break;
      }
    }
    this.ended = ended;
    return ended;
  }
}

// =============================================================================
// Drawing the gap
// =============================================================================

const UM = '\u00b5m';
export const GAP_LABEL = `1/50 ${UM}`;

/** A cell body: flat fill, a cushion shade under it, one rim, one highlight. */
function cellBody(ctx, c, x, y, rx, ry, col, t, o = {}) {
  const w = o.wob ?? 0.03;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  blob(ctx, x + 4, y + 7, rx, ry, 9, w, t * 0.4);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  blob(ctx, x, y, rx, ry, 9, w, t * 0.4);
  ctx.fillStyle = col;
  ctx.fill();
  // the rim: a darker membrane line all the way round
  ctx.beginPath();
  blob(ctx, x, y, rx, ry, 9, w, t * 0.4);
  ctx.strokeStyle = darken(col, 0.45);
  ctx.lineWidth = 4;
  ctx.stroke();
  ellipse(ctx, x - rx * 0.42, y - ry * 0.56, rx * 0.26, ry * 0.12, -0.45);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.4);
  ctx.fill();
  ctx.restore();
}

/** A mitochondrion, so the inside of a tip is not an empty blue field. */
function mito(ctx, c, x, y, r, rot, col, t, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha *= o.alpha ?? 0.9;
  ellipse(ctx, 1.5, 2, r, r * 0.5);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ellipse(ctx, 0, 0, r, r * 0.5);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = alpha(darken(col, 0.4), 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let k = -1; k <= 1; k++) {
    ctx.moveTo(-r * 0.6, k * r * 0.14);
    ctx.quadraticCurveTo(-r * 0.2, k * r * 0.14 + r * 0.16, 0, k * r * 0.14);
    ctx.quadraticCurveTo(r * 0.2, k * r * 0.14 - r * 0.16, r * 0.6, k * r * 0.14);
  }
  ctx.stroke();
  ctx.restore();
}

/** The post-synaptic membrane: a bar, with a bright inner face. */
function drawMembrane(ctx, c, x, w, y0, y1) {
  rr(ctx, x - w / 2 + 3, y0, w, y1 - y0, 10);
  ctx.fillStyle = darken(colMembrane(c), 0.35);
  ctx.fill();
  rr(ctx, x - w / 2, y0, w, y1 - y0, 10);
  ctx.fillStyle = colMembrane(c);
  ctx.fill();
  ctx.fillStyle = alpha(lighten(colMembrane(c), 0.45), 0.75);
  ctx.fillRect(x - w / 2 + 3, y0 + 10, 4, y1 - y0 - 20);
}

/**
 * One receptor: a hinged plug in the pore. Shut, it fills the hole; open, it
 * has swung aside on its hinge and the ions go through.
 */
export function drawReceptor(ctx, c, x, y, open, col, o = {}) {
  const pore = 24;
  ctx.save();
  rr(ctx, x - pore / 2, y - pore / 2, pore, pore, 6);
  ctx.fillStyle = mix(c.bgDeep, col, 0.14);
  ctx.fill();
  const a = open * 1.2;
  ctx.translate(x - pore / 2 - 2, y - pore / 2);
  ctx.rotate(-a);
  const pw = pore + 8, ph = pore;
  rr(ctx, 0, 3, pw, ph, 6);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  rr(ctx, 0, 0, pw, ph, 6);
  ctx.fillStyle = open > 0.5 ? lighten(col, 0.25) : col;
  ctx.fill();
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.7);
  ctx.fillRect(2, 4, 4, ph - 8);
  // a small dark hinge at the outer end
  ctx.beginPath();
  ctx.arc(0, ph / 2, 4, 0, TAU);
  ctx.fillStyle = darken(col, 0.55);
  ctx.fill();
  ctx.restore();
  if (o.fitted > 0.02) {
    ctx.save();
    ctx.globalAlpha *= clamp01(o.fitted);
    bead(ctx, c, x - pore / 2 - 11, y, 7, colGap(c));
    ctx.restore();
  }
}

/** The next neuron: a body with a face, filling the right edge. */
function drawNextNeuron(ctx, c, t, lit) {
  const N = SYN_L.nerve;
  const base = mix(c.bgSurface, colMotor(c), 0.34);
  const col = lit > 0.02 ? mix(base, colWave(c), 0.4 * clamp01(lit)) : base;
  cellBody(ctx, c, N.x, SYN_L.cy, N.r, N.ry, col, t);
  // its own dendrites reaching back toward the receptors
  ctx.save();
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const y0 = SYN_L.cy - 70 + k * 70;
    ctx.beginPath();
    ctx.moveTo(N.x - N.r + 24, y0);
    ctx.quadraticCurveTo(N.x - N.r - 18, y0 - 10 + k * 6, N.x - N.r + 6, y0 + 26);
    ctx.strokeStyle = darken(col, 0.32);
    ctx.lineWidth = 15;
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 11;
    ctx.stroke();
  }
  ctx.restore();
  face(ctx, c, N.x + 10, SYN_L.cy - 26, 30, darken(col, 0.1), lit > 0.5 ? 'happy' : 'rest');
  if (lit > 0.02) {
    ctx.save();
    ctx.globalAlpha *= clamp01(lit) * 0.85;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + t * 1.3;
      bead(ctx, c, N.x + Math.cos(a) * 54, SYN_L.cy + 40 + Math.sin(a) * 60, 6, colWave(c));
    }
    ctx.restore();
  }
}

/** The muscle as the receiving end: a striated fibre that bunches when it fires. */
function drawMuscleEnd(ctx, c, t, fire) {
  const k = 1 - 0.2 * fire;
  ctx.save();
  ctx.translate(SYN_L.nerve.x, SYN_L.cy);
  const col = fire > 0.02 ? mix(colMuscle(c), colWave(c), 0.28 * clamp01(fire)) : colMuscle(c);
  ctx.beginPath();
  ctx.ellipse(4, 7, SYN_L.nerve.r * k, SYN_L.nerve.ry, 0, 0, TAU);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, SYN_L.nerve.r * k, SYN_L.nerve.ry, 0, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, SYN_L.nerve.r * k, SYN_L.nerve.ry, 0, 0, TAU);
  ctx.strokeStyle = darken(col, 0.45);
  ctx.lineWidth = 4;
  ctx.stroke();
  // striations bunch up as it shortens, so the contraction is visible
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, SYN_L.nerve.r * k, SYN_L.nerve.ry, 0, 0, TAU);
  ctx.clip();
  ctx.strokeStyle = alpha(darken(col, 0.36), 0.55);
  ctx.lineWidth = 4;
  for (let i = -3; i <= 3; i++) {
    const x = i * 30 * k;
    ctx.beginPath();
    ctx.moveTo(x, -SYN_L.nerve.ry);
    ctx.lineTo(x, SYN_L.nerve.ry);
    ctx.stroke();
  }
  ctx.restore();
  ellipse(ctx, -52, -92, 32, 14, -0.45);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.4);
  ctx.fill();
  face(ctx, c, 0, -6, 30, darken(col, 0.1), fire > 0.5 ? 'strain' : 'rest');
  if (fire > 0.02) {
    ctx.globalAlpha *= clamp01(fire);
    for (let k2 = 0; k2 < 6; k2++) {
      const a = (k2 / 6) * TAU + t * 1.4;
      bead(ctx, c, Math.cos(a) * (SYN_L.nerve.r + 16), Math.sin(a) * (SYN_L.nerve.ry + 8), 6, colWave(c));
    }
  }
  ctx.restore();
}

/** The terminal bulb: the sending end, with its wall and its calcium gates. */
function drawTerminal(ctx, c, t, syn) {
  const B = SYN_L.bulb, y = SYN_L.cy, A = SYN_L.axon;
  const ca = syn.seg('calcium');
  // the axon that brings the wave in, from off the left edge
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, A.y);
  ctx.lineTo(110, A.y);
  ctx.strokeStyle = darken(colNeuron(c), 0.34);
  ctx.lineWidth = A.w + 6;
  ctx.stroke();
  ctx.strokeStyle = colNeuron(c);
  ctx.lineWidth = A.w;
  ctx.stroke();
  ctx.restore();
  cellBody(ctx, c, B.x, y, B.rx, B.ry, colNeuron(c), t);
  // organelles, so the inside of the tip reads as a cell
  mito(ctx, c, B.x - 64, y + 46, 31, 0.4, c.warning, t, { alpha: 0.85 });
  mito(ctx, c, B.x + 12, y - 66, 25, -0.5, c.warning, t, { alpha: 0.75 });
  // calcium gates in the upper wall: shut, and open as calcium comes in
  for (let k = 0; k < SYN_L.gate.length; k++) {
    drawReceptor(ctx, c, SYN_L.gate[k][0], SYN_L.gate[k][1], ca, colCa(c));
  }
}

/** Vesicles waiting at the tip, then fusing with the wall, then emptying. */
function drawVesicles(ctx, c, t, syn) {
  const fuse = syn.seg('fuse');
  const spill = syn.seg('spill');
  // Only a drug that empties the vesicles shows empty ones. The 'nocross' preset
  // stops the wave at the wall, and the tip is still loaded - that is the point.
  const empty = syn.block === 'release';
  for (const v of syn.ves) {
    const k = fuse * fuse;
    const x = lerp(v.x, SYN_L.wall - 26, k);
    const y0 = lerp(v.y, v.toY, k);
    const rx = lerp(v.r, 24, k);
    const ry = lerp(v.r, 10, k);
    ctx.beginPath();
    ctx.ellipse(x + 2, y0 + 3, rx, ry, 0, 0, TAU);
    ctx.fillStyle = darken(colGap(c), 0.34);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y0, rx, ry, 0, 0, TAU);
    ctx.fillStyle = empty ? mix(c.bgSurface, colGap(c), 0.3) : colGap(c);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y0, rx, ry, 0, 0, TAU);
    ctx.strokeStyle = darken(colGap(c), 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
    if (rx > 14) {
      ellipse(ctx, x - rx * 0.3, y0 - ry * 0.4, rx * 0.26, ry * 0.24, -0.5);
      ctx.fillStyle = alpha(lighten(colGap(c), 0.6), 0.5);
      ctx.fill();
    }
    const hold = empty ? 0 : (1 - spill) * (1 - k * 0.9);
    for (let d = 0; d < v.n; d++) {
      if (d / v.n > hold) continue;
      const a = v.ph + d * 2.1;
      bead(ctx, c, x + Math.cos(a) * rx * 0.42, y0 + Math.sin(a) * ry * 0.42, 4, colWave(c));
    }
  }
  // the row of vesicles that has fused: one bright seam along the wall
  if (fuse > 0.3) {
    ctx.save();
    ctx.globalAlpha *= clamp01((fuse - 0.3) / 0.7) * (empty ? 0.45 : 1);
    rr(ctx, SYN_L.wall - 32, SYN_L.cy - 58, 12, 116, 6);
    ctx.fillStyle = lighten(colGap(c), 0.3);
    ctx.fill();
    ctx.restore();
  }
}

/** The transmitter crossing the cleft and fitting a receptor. */
function drawMolecules(ctx, c, t, syn) {
  const spill = syn.seg('spill');
  const cross = syn.seg('cross');
  const dock = syn.seg('dock');
  if (spill <= 0) return;
  const wall = SYN_L.wall, post = SYN_L.post.x;
  for (const m of syn.mol) {
    const ry = SYN_L.rec[m.k % 4];
    const bob = Math.sin(t * 3 + m.ph) * 3;
    const x = lerp(wall, post - 8, easeInOut(clamp01((cross - 0.12) + m.k * 0.05)));
    const y0 = lerp(SYN_L.cy, ry, easeInOut(clamp01(cross * 1.2)));
    bead(ctx, c, x, y0 + bob, 7, colGap(c), { alpha: spill * clamp01(0.4 + cross * 1.6) });
  }
  if (spill > 0 && spill < 1) {
    ctx.save();
    ctx.globalAlpha *= Math.sin(spill * Math.PI) * 0.9;
    for (let k = 0; k < 5; k++) {
      const a = -1.2 + k * 0.6;
      bead(ctx, c, wall + 5 + Math.cos(a) * 15, SYN_L.cy + Math.sin(a) * 13, 4.5, colGap(c));
    }
    ctx.restore();
  }
  if (dock > 0.4) {
    ctx.save();
    ctx.globalAlpha *= clamp01((dock - 0.4) / 0.6);
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(SYN_L.post.x - 24, SYN_L.rec[k], 5, 0, TAU);
      ctx.fillStyle = c.good;
      ctx.fill();
    }
    ctx.restore();
  }
}

/** Calcium pouring in through the open gates, and the ions that answer. */
function drawIons(ctx, c, t, syn) {
  const ca = syn.seg('calcium');
  const open = syn.seg('open');
  if (ca > 0 && ca < 1) {
    for (let k = 0; k < 9; k++) {
      const g = SYN_L.gate[k % 3];
      const a = (k / 9) * TAU;
      const d = (1 - ca) * 50 + 8;
      bead(ctx, c, g[0] + Math.cos(a) * 7, g[1] - d, 5, colCa(c), { alpha: 0.35 + 0.65 * ca });
    }
  }
  if (open > 0) {
    for (const io of syn.ions) {
      const ry = SYN_L.rec[io.k % 4];
      const d = (t * 140 * io.sp + io.ph * 90) % 124;
      bead(ctx, c, SYN_L.post.x + d * 0.9, ry + Math.sin(t * 4 + io.ph) * 4, 5.5, colWave(c),
        { alpha: open * (1 - d / 136) });
    }
  }
}

/** The new wave leaving along the next neuron. */
function drawNewWave(ctx, c, syn) {
  const u = syn.newWave;
  if (u < 0) return;
  ctx.save();
  ctx.globalAlpha *= 1 - Math.max(0, u - 0.72) * 2.2;
  waveBead(ctx, c, lerp(SYN_L.nerve.x - 100, 720, u), SYN_L.cy, 1, colWave(c), { r: 16 });
  ctx.restore();
}

/** Everything on the receiving side stays to the right of its own wall. */
function clipReceiving(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(SYN_L.post.x + SYN_L.post.w / 2, 40, W - SYN_L.post.x, 440);
  ctx.clip();
}

/**
 * The whole zoomed gap, at whatever the Synapse model has reached. `muscle`
 * swaps the receiving cell for a muscle fibre, which is the second synapse of
 * the arc. Labels: only the two ends and the gap's own scale.
 */
export function drawSynapse(ctx, c, t, syn, o = {}) {
  const y = SYN_L.cy;
  const open = syn.seg('open');
  clipReceiving(ctx);
  if (o.muscle) drawMuscleEnd(ctx, c, t, o.fire ?? open);
  else drawNextNeuron(ctx, c, t, open);
  ctx.restore();
  drawTerminal(ctx, c, t, syn);
  drawMembrane(ctx, c, SYN_L.post.x, SYN_L.post.w, y - 108, y + 108);
  for (let k = 0; k < 4; k++) {
    drawReceptor(ctx, c, SYN_L.post.x, SYN_L.rec[k], clamp01(open * 2 - k * 0.12), colMotor(c),
      { fitted: syn.seg('dock') });
  }
  drawVesicles(ctx, c, t, syn);
  drawMolecules(ctx, c, t, syn);
  drawIons(ctx, c, t, syn);
  drawNewWave(ctx, c, syn);

  // the wave arriving down the axon
  const arr = syn.seg('arrive');
  if (arr > 0 && arr < 1) {
    waveBead(ctx, c, lerp(-8, 106, arr), SYN_L.axon.y, 1, colWave(c), { r: 14 });
  }
  if (syn.stuckAt === 'arrive' && arr >= 1) {
    // the wave is here, and the wall in front of it is the far side of a gap
    const a = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.save();
    ctx.globalAlpha *= 0.55 + 0.35 * a;
    ctx.beginPath();
    ctx.moveTo(SYN_L.wall - 4, y - 28);
    ctx.lineTo(SYN_L.wall + 18, y);
    ctx.lineTo(SYN_L.wall - 4, y + 28);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }
  // the gap's own width, measured under the cleft
  const gx0 = SYN_L.wall, gx1 = SYN_L.post.x, my = SYN_L.measureY;
  ctx.save();
  ctx.strokeStyle = alpha(c.label, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx0, my);
  ctx.lineTo(gx1, my);
  ctx.moveTo(gx0, my - 7);
  ctx.lineTo(gx0, my + 7);
  ctx.moveTo(gx1, my - 7);
  ctx.lineTo(gx1, my + 7);
  ctx.stroke();
  ctx.restore();
  pill(ctx, c, GAP_LABEL, (gx0 + gx1) / 2, SYN_L.measureChipY, { bg: c.labelMuted, size: 14 });
  // the two ends, named
  pill(ctx, c, 'sending end', SYN_L.bulb.x - 8, 88, { bg: colNeuron(c), size: 15 });
  pill(ctx, c, o.muscle ? 'muscle' : 'receiving end', 566, 88, { bg: o.muscle ? colMuscle(c) : colMotor(c), size: 15 });
  if (o.veil) {
    ctx.save();
    ctx.globalAlpha *= 1 - clamp01(o.veil);
    ctx.fillStyle = c.bgDeep;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// =============================================================================
// The Arc model: fingertip -> spinal cord -> muscle, and the branch to the brain
// =============================================================================

/** On-screen seconds at which each leg of the run reaches its landmark. */
export const ARC_T = { touch: 0, sens: 0.62, gap: 1.15, mot: 1.62, pull: 1.70 };
/** The branch is added by the learner, so its leg is timed from that moment. */
export const BR_S = 2.6;            // the branch wave takes this long to climb
                                    // Deliberately longer than ARC_T.pull (1.7):
                                    // at 1.7 the pull and the pain latched on the
                                    // same frame, which is the one thing the
                                    // slide says does not happen.
export const TAIL = 3;              // how long a landed reading keeps its pop

export const ARC_L = {
  brain: { x: 210, y: 92, r: 34 },
  cord: { x: 210, y0: 128, y1: 400, w: 22 },
  syn: { x: 238, y: 233 },
  shoulder: { x: 240, y: 196 },
  elbow: { x: 384, y: 252 },
  wrist: { x: 306, y: 356 },
  tip: { x: 292, y: 372 },
  diya: { x: 294, y: 452 },
  flame: { x: 294, y: 428 },
  muscle: { x: 318, y: 209 },
  branch: { x: 210, y: 206 },
  card: { x: 452, y: 44, w: 212, h: 214 },
  log: { x: 452, y: 306, w: 212, h: 128 },
};

/** The three cables, as cubic beziers so a wave can be placed exactly on one. */
export const CABLE = {
  sensory: { p0: { x: 298, y: 362 }, c0: { x: 294, y: 310 }, c1: { x: 306, y: 250 }, p1: { x: 240, y: 226 } },
  motor: { p0: { x: 240, y: 250 }, c0: { x: 262, y: 248 }, c1: { x: 282, y: 222 }, p1: { x: 312, y: 214 } },
  branch: { p0: { x: 210, y: 206 }, c0: { x: 182, y: 178 }, c1: { x: 238, y: 154 }, p1: { x: 210, y: 130 } },
};

export function bez(b, u) {
  const v = 1 - u, a = v * v * v, b2 = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u;
  return { x: a * b.p0.x + b2 * b.c0.x + c * b.c1.x + d * b.p1.x, y: a * b.p0.y + b2 * b.c0.y + c * b.c1.y + d * b.p1.y };
}

export class Arc {
  constructor() { this.reset(); }

  /** `empty` is Kabir's world: the vesicles hold no transmitter. */
  reset(o = {}) {
    this.empty = !!o.empty;
    this.sensory = false;         // has the learner placed the sensory neuron
    this.motor = false;
    this.t = 0;
    this.running = false;
    this.branchOn = false;
    this.brT = 0;
    this.pulled = false;
    this.felt = false;
    this.pullAge = -1;
    this.feelAge = -1;
    this.pullMs = null;
    this.feelMs = null;
    this.ended = null;            // the landmark reached on the last step()
    this.gapDone = false;
    return this;
  }

  /**
   * True while a leg of the circuit is still running, plus its short pop tail.
   * The latched ages alone are NOT the run: once the pull has landed, pullAge
   * is >= 0 for ever, and using it here meant busy() never went false and the
   * loop never parked.
   */
  get busy() {
    if (this.running || (this.branchOn && !this.felt)) return true;
    return tail(this.pullAge) || tail(this.feelAge);
  }
  /** Progress of the wave on each cable, -1 when nothing is on it. */
  get sensU() { return !this.running ? -1 : clamp01((this.t - 0.12) / (ARC_T.sens - 0.12)); }
  get motU() { return !this.running || this.empty ? -1 : clamp01((this.t - ARC_T.gap) / (ARC_T.mot - ARC_T.gap)); }
  get brU() { return this.branchOn ? clamp01(this.brT / BR_S) : -1; }
  /** 0..1 progress of the gap at the cord, over its slot of the run. */
  get gapU() { return !this.running ? 0 : clamp01((this.t - ARC_T.sens) / (ARC_T.gap - ARC_T.sens)); }
  get joined() { return this.sensory && this.motor; }

  place(which) {
    if (which === 'sensory') this.sensory = true;
    else if (which === 'motor') this.motor = true;
    return this;
  }

  /** Touch the diya. Nothing runs until the circuit has both neurons. */
  fire() {
    if (!this.joined) return this;
    this.t = 0;
    this.running = true;
    this.branchOn = false;
    this.brT = 0;
    this.pulled = false;
    this.felt = false;
    this.pullMs = null;
    this.feelMs = null;
    this.pullAge = -1;
    this.feelAge = -1;
    this.gapDone = false;
    return this;
  }

  /** The learner adds the branch to the brain. */
  addBranch() {
    if (!this.joined || this.felt) return this;
    this.branchOn = true;
    this.brT = 0;
    return this;
  }

  /** Advance. Returns the name of the landmark reached, or null. */
  step(d) {
    let ended = null;
    if (this.running) {
      const was = this.t;
      this.t += d;
      for (const [name, at] of [['sens', ARC_T.sens], ['gap', ARC_T.gap], ['mot', ARC_T.mot], ['pull', ARC_T.pull]]) {
        if (this.empty && (name === 'mot' || name === 'pull')) continue;
        if (was < at && this.t >= at) {
          ended = name;
          if (name === 'gap') this.gapDone = true;
          if (name === 'pull') { this.pulled = true; this.pullAge = 0; this.pullMs = PULL_MS; }
        }
      }
      const stop = this.empty ? ARC_T.mot + 0.9 : ARC_T.pull + 0.9;
      if (this.t >= stop) this.running = false;
    }
    if (this.branchOn && !this.felt) {
      this.brT += d;
      if (this.brT >= BR_S) { this.felt = true; this.feelAge = 0; this.feelMs = FEEL_MS; ended = 'feel'; }
    }
    // The latched ages feed the verdict pops. They stop at TAIL so the model
    // is still when busy() goes false and the loop is allowed to park.
    if (this.pullAge >= 0 && this.pullAge < TAIL) this.pullAge += d;
    if (this.feelAge >= 0 && this.feelAge < TAIL) this.feelAge += d;
    this.ended = ended;
    return ended;
  }
}

// =============================================================================
// Drawing the whole circuit
// =============================================================================

/** The slot a neuron will go into: a dashed rope in a muted tone. */
function ghostCable(ctx, c, b) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(b.p0.x, b.p0.y);
  ctx.bezierCurveTo(b.c0.x, b.c0.y, b.c1.x, b.c1.y, b.p1.x, b.p1.y);
  ctx.strokeStyle = alpha(c.labelMuted, 0.55);
  ctx.lineWidth = 12;
  ctx.setLineDash([10, 12]);
  ctx.stroke();
  ctx.restore();
}

/** A nerve cable: a dark rope, a coloured core, a highlight, and a wave on it. */
function cable(ctx, c, b, col, o = {}) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(b.p0.x, b.p0.y);
  ctx.bezierCurveTo(b.c0.x, b.c0.y, b.c1.x, b.c1.y, b.p1.x, b.p1.y);
  ctx.strokeStyle = darken(col, 0.36);
  ctx.lineWidth = (o.w ?? 14) + 6;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = o.w ?? 14;
  ctx.stroke();
  ctx.restore();
  if (o.u >= 0 && o.u <= 1) {
    const p = bez(b, o.u);
    ctx.save();
    ctx.globalAlpha *= 1 - Math.max(0, o.u - 0.84) * 4;
    waveBead(ctx, c, p.x, p.y, b === CABLE.sensory ? -1 : 1, colWave(c), { r: 11 });
    ctx.restore();
  }
}

/** A limb segment: a rounded taper from a to b, with a cushion and a highlight. */
function limb(ctx, c, ax, ay, bx, by, w0, w1, col) {
  const a = Math.atan2(by - ay, bx - ax) + Math.PI / 2;
  const cx = Math.cos(a), cy = Math.sin(a);
  const pt = (x, y, w) => [x + cx * w, y + cy * w, x - cx * w, y - cy * w];
  ctx.save();
  ctx.beginPath();
  let p = pt(ax, ay, w0 / 2);
  ctx.moveTo(p[0], p[1]);
  p = pt(ax, ay, -w0 / 2);
  ctx.lineTo(p[0], p[1]);
  p = pt(bx, by, -w1 / 2);
  ctx.lineTo(p[0], p[1]);
  p = pt(bx, by, w1 / 2);
  ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.42);
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // one highlight along the top of the limb
  ctx.beginPath();
  p = pt(ax, ay, -w0 * 0.24);
  ctx.moveTo(p[0], p[1]);
  p = pt(bx, by, -w1 * 0.24);
  ctx.lineTo(p[0], p[1]);
  ctx.strokeStyle = alpha(lighten(col, 0.5), 0.4);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The spinal cord: a column of vertebrae with a bright cord inside it. */
function drawSpine(ctx, c, t) {
  const S = ARC_L.cord;
  rr(ctx, S.x - 13, S.y0 - 6, 26, S.y1 - S.y0 + 12, 13);
  ctx.fillStyle = darken(colSpine(c), 0.3);
  ctx.fill();
  rr(ctx, S.x - 13, S.y0, 26, S.y1 - S.y0, 13);
  ctx.fillStyle = colSpine(c);
  ctx.fill();
  rr(ctx, S.x - 6, S.y0 + 4, 12, S.y1 - S.y0 - 8, 6);
  ctx.fillStyle = alpha(colSpineHi(c), 0.55);
  ctx.fill();
  for (let y = S.y0 + 10; y < S.y1 - 12; y += 24) {
    rr(ctx, S.x - 22, y + 3, 44, 12, 6);
    ctx.fillStyle = darken(colSpineHi(c), 0.26);
    ctx.fill();
    rr(ctx, S.x - 22, y, 44, 12, 6);
    ctx.fillStyle = colSpineHi(c);
    ctx.fill();
  }
}

/** The brain, with a face that lights when the hurt arrives. */
function drawBrain(ctx, c, t, lit) {
  const B = ARC_L.brain;
  const col = mix(c.bgSurface, colBrain(c), 0.44 + 0.38 * lit);
  cellBody(ctx, c, B.x, B.y, B.r, B.r * 0.88, col, t);
  ctx.save();
  ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    ctx.moveTo(B.x - 20 + k * 3, B.y - 10 + k * 11);
    ctx.quadraticCurveTo(B.x - 2, B.y - 6 + k * 11, B.x + 13, B.y - 12 + k * 11);
  }
  ctx.strokeStyle = alpha(darken(col, 0.4), 0.85);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  face(ctx, c, B.x, B.y + 2, 15, darken(col, 0.1), lit > 0.5 ? 'ouch' : 'rest');
  if (lit > 0.02) {
    ctx.save();
    ctx.globalAlpha *= clamp01(lit);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + t;
      bead(ctx, c, B.x + Math.cos(a) * (B.r + 12), B.y + Math.sin(a) * (B.r * 0.8 + 8), 5.5, colWave(c));
    }
    ctx.restore();
  }
}

/** The arm: shoulder, upper arm, elbow, forearm, and a hand with a face. */
function drawArm(ctx, c, t, o = {}) {
  const A = ARC_L;
  const jerk = o.jerk ?? 0;
  const wrist = { x: A.wrist.x + jerk * 30, y: A.wrist.y - jerk * 20 };
  const tip = { x: A.tip.x + jerk * 34, y: A.tip.y - jerk * 24 };
  const skin = c.meat;
  limb(ctx, c, A.shoulder.x, A.shoulder.y, A.elbow.x, A.elbow.y, 38, 28, skin);
  limb(ctx, c, A.elbow.x, A.elbow.y, wrist.x, wrist.y, 28, 21, skin);
  // the elbow, drawn over the joint so the bend is unmistakable
  ctx.beginPath();
  ctx.arc(A.elbow.x, A.elbow.y, 15, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(A.elbow.x, A.elbow.y, 15, 0, TAU);
  ctx.strokeStyle = darken(skin, 0.42);
  ctx.lineWidth = 4;
  ctx.stroke();
  ellipse(ctx, A.elbow.x - 6, A.elbow.y - 7, 7, 4, -0.5);
  ctx.fillStyle = alpha(lighten(skin, 0.6), 0.45);
  ctx.fill();
  // the shoulder cap, so the arm reads as attached rather than floating
  ctx.beginPath();
  ctx.arc(A.shoulder.x, A.shoulder.y, 21, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(A.shoulder.x, A.shoulder.y, 21, 0, TAU);
  ctx.strokeStyle = darken(skin, 0.42);
  ctx.lineWidth = 4;
  ctx.stroke();
  ellipse(ctx, A.shoulder.x - 8, A.shoulder.y - 9, 9, 5, -0.5);
  ctx.fillStyle = alpha(lighten(skin, 0.6), 0.45);
  ctx.fill();
  // the hand: a mitt with a face
  ctx.beginPath();
  ctx.ellipse(tip.x, tip.y, 25, 21, 0, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(tip.x, tip.y, 25, 21, 0, 0, TAU);
  ctx.strokeStyle = darken(skin, 0.42);
  ctx.lineWidth = 4;
  ctx.stroke();
  ellipse(ctx, tip.x - 9, tip.y - 10, 9, 5, -0.5);
  ctx.fillStyle = alpha(lighten(skin, 0.65), 0.5);
  ctx.fill();
  face(ctx, c, tip.x, tip.y - 1, 12, skin, jerk > 0.35 ? 'ouch' : 'rest');
  return { tip, wrist };
}

/** The muscle: a spindle on the upper arm that bulges when it fires. */
function drawMuscle(ctx, c, t, fire) {
  const M = ARC_L.muscle;
  const k = 0.88 + 0.22 * fire;
  ctx.save();
  ctx.translate(M.x, M.y);
  ctx.rotate(0.37);
  blob(ctx, 3, 4, 36 * k, 21 * k, 7, 0.07, t * 1.3);
  ctx.fillStyle = darken(colMuscle(c), 0.3);
  ctx.fill();
  blob(ctx, 0, 0, 36 * k, 21 * k, 7, 0.07, t * 1.3);
  ctx.fillStyle = colMuscle(c);
  ctx.fill();
  ellipse(ctx, -13, -8, 12, 5, -0.4);
  ctx.fillStyle = alpha(lighten(colMuscle(c), 0.6), 0.45);
  ctx.fill();
  ctx.strokeStyle = alpha(darken(colMuscle(c), 0.32), 0.6);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let k2 = -1; k2 <= 1; k2++) {
    ctx.moveTo(-21 + Math.abs(k2) * 5, k2 * 8);
    ctx.quadraticCurveTo(0, k2 * 12, 21 - Math.abs(k2) * 5, k2 * 8);
  }
  ctx.stroke();
  face(ctx, c, 0, 2, 9, darken(colMuscle(c), 0.14), fire > 0.5 ? 'strain' : 'rest');
  if (fire > 0.02) {
    ctx.globalAlpha *= clamp01(fire);
    for (let k2 = 0; k2 < 5; k2++) {
      const a = (k2 / 5) * TAU + t * 1.2;
      bead(ctx, c, Math.cos(a) * 50, Math.sin(a) * 36, 5, colWave(c));
    }
  }
  ctx.restore();
}

/** The diya on its saucer, with a real flame. */
export function drawDiya(ctx, c, t, o = {}) {
  const D = ARC_L.diya;
  ctx.save();
  ellipse(ctx, D.x, D.y + 7, 32, 12);
  ctx.fillStyle = darken(c.wood, 0.34);
  ctx.fill();
  ellipse(ctx, D.x, D.y + 2, 32, 12);
  ctx.fillStyle = c.wood;
  ctx.fill();
  blob(ctx, D.x, D.y - 5, 22, 14, 8, 0.06, 0);
  ctx.fillStyle = darken(c.flame, 0.3);
  ctx.fill();
  blob(ctx, D.x, D.y - 8, 22, 14, 8, 0.06, 0);
  ctx.fillStyle = mix(c.wood, c.flame, 0.38);
  ctx.fill();
  ellipse(ctx, D.x - 7, D.y - 13, 9, 4, -0.4);
  ctx.fillStyle = alpha(lighten(c.wood, 0.5), 0.5);
  ctx.fill();
  ctx.restore();
  if (o.lit !== false) drawFlame(ctx, c, ARC_L.flame.x, ARC_L.flame.y, 0.95, t);
}

/**
 * The whole circuit: the arm on the wall, the spine, the brain, the three
 * cables, the waves on them, and the two ends at the cord that do not touch.
 * `o.labels` is false on the beats that name nothing; `o.parts` adds the part
 * chips with leaders.
 */
export function drawArc(ctx, c, t, arc, o = {}) {
  const S = ARC_L.syn;
  const jerk = arc.pulled ? clamp01(arc.pullAge / 0.45) : 0;
  const fire = arc.pulled
    ? clamp01(arc.pullAge / 0.3) * (1 - clamp01((arc.pullAge - 1.2) / 0.8))
    : 0;
  const felt = arc.felt ? clamp01(arc.feelAge / 0.4) : 0;
  drawBackdrop(ctx, c);
  drawSpine(ctx, c, t);
  drawArm(ctx, c, t, { jerk });
  drawMuscle(ctx, c, t, fire);
  drawDiya(ctx, c, t, { lit: !arc.empty || !arc.pulled });
  if (arc.sensory) cable(ctx, c, CABLE.sensory, colNeuron(c), { u: arc.sensU });
  else if (o.ghosts) ghostCable(ctx, c, CABLE.sensory);
  if (arc.motor) cable(ctx, c, CABLE.motor, colMotor(c), { u: arc.motU });
  else if (o.ghosts) ghostCable(ctx, c, CABLE.motor);
  if (arc.branchOn) cable(ctx, c, CABLE.branch, colBrain(c), { u: arc.brU });
  drawBrain(ctx, c, t, felt);
  // the two ends at the cord, and the gap that stays between them
  if (arc.sensory || arc.motor) {
    for (const [ex, ey, on, col] of [
      [ARC_L.cord.x, S.y - 13, arc.sensory, colNeuron(c)],
      [S.x, S.y + 13, arc.motor, colMotor(c)],
    ]) {
      ctx.beginPath();
      ctx.arc(ex + 2, ey + 3, 8, 0, TAU);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, ey, 8, 0, TAU);
      ctx.fillStyle = on ? col : alpha(c.labelMuted, 0.55);
      ctx.fill();
    }
    if (arc.gapU > 0 && arc.gapU < 1) {
      ctx.save();
      ctx.globalAlpha *= Math.sin(arc.gapU * Math.PI);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        bead(ctx, c, S.x + Math.cos(a) * 10, S.y + Math.sin(a) * 9, 4.5, colGap(c));
      }
      ctx.restore();
    }
  }
  if (o.parts) drawParts(ctx, c, t, arc);
}

/**
 * Every part named, each chip in the free margin with a leader to the thing,
 * so nothing sits on top of the evidence it names.
 */
export function drawParts(ctx, c, t, arc) {
  const L = [
    { text: 'brain', at: { x: 24, y: 70, a: 'left' }, to: [ARC_L.brain.x - 32, ARC_L.brain.y - 6], col: colBrain(c) },
    { text: 'spinal cord', at: { x: 24, y: 174, a: 'left' }, to: [ARC_L.cord.x - 24, 188], col: c.labelMuted },
    { text: 'motor neuron', at: { x: 24, y: 226, a: 'left' }, to: [268, 240], col: colMotor(c) },
    { text: 'sensory neuron', at: { x: 24, y: 462, a: 'left' }, to: [292, 292], col: colNeuron(c) },
    { text: 'muscle', at: { x: 330, y: 96, a: 'center' }, to: [ARC_L.muscle.x + 8, ARC_L.muscle.y - 24], col: colMuscle(c) },
    { text: 'branch to the brain', at: { x: 24, y: 122, a: 'left' }, to: [212, 168], col: colBrain(c) },
    { text: 'gap', at: { x: 330, y: 500, a: 'center' }, to: [S_ARC_GAP.x + 2, S_ARC_GAP.y + 12], col: colGap(c) },
    { text: 'fingertip', at: { x: 440, y: 400, a: 'right' }, to: [318, 380], col: c.meat },
    { text: 'diya', at: { x: 440, y: 462, a: 'right' }, to: null, col: c.wood },
  ];
  for (const p of L) {
    if (p.text === 'motor neuron' && !arc.motor) continue;
    if (p.text === 'sensory neuron' && !arc.sensory) continue;
    if (p.text === 'branch to the brain' && !arc.branchOn) continue;
    tag(ctx, c, p.text, p.at.x, p.at.y, p.col, p.to, { align: p.at.a });
  }
}
const S_ARC_GAP = { x: ARC_L.syn.x, y: ARC_L.syn.y };

// =============================================================================
// The two readouts
// =============================================================================

/**
 * Ajji's stopwatch on a bench card. `pullMs` and `feelMs` are the latched
 * readings; null means that landmark has not been reached. Each reading is a
 * solid chip, so the number is ink on a fill and reads in both themes.
 */
export function drawStopwatch(ctx, c, o = {}) {
  const { x, y, pullMs, feelMs, running } = o;
  const w = o.w ?? 212, h = o.h ?? 214;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'the stopwatch', x + w / 2, y + 20, { bg: c.labelMuted, size: 14 });
  const cx = x + w / 2, cy = y + 82, r = 44;
  // the dial
  ctx.beginPath();
  ctx.arc(cx + 2, cy + 5, r, 0, TAU);
  ctx.fillStyle = darken(c.bgDeep, 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.12);
  ctx.fill();
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7));
    ctx.lineTo(cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13));
    ctx.strokeStyle = k % 3 === 0 ? c.label : alpha(c.label, 0.5);
    ctx.lineWidth = k % 3 === 0 ? 3 : 2;
    ctx.stroke();
  }
  const hand = running ? clamp01(o.hand ?? 0) : (pullMs != null ? 1 : 0);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 2 + hand * TAU * 0.62);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.lineTo(0, -r + 13);
  ctx.strokeStyle = running ? colWave(c) : c.label;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, TAU);
  ctx.fillStyle = c.label;
  ctx.fill();
  // the two readings, one per row
  [{ name: 'to pull', ms: pullMs, col: colMuscle(c) }, { name: 'to feel', ms: feelMs, col: colBrain(c) }]
    .forEach((row, i) => {
      const ry = y + 154 + i * 34;
      const live = row.ms != null;
      pill(ctx, c, row.name, x + 66, ry, { bg: live ? row.col : alpha(row.col, 0.32), size: 14 });
      if (live) pill(ctx, c, `${row.ms} ms`, x + 152, ry, { bg: c.good, size: 16, display: true });
      else pill(ctx, c, '-', x + 152, ry, { bg: c.labelMuted, size: 16 });
    });
}
