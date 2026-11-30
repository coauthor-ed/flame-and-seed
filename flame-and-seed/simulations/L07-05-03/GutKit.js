/**
 * GutKit - the model and the drawings for the three BuildABodyScene presets of
 * L07-05-03 ("Staff a gut"), all three of which stand the same gut wall:
 *
 *   BuildABodyScene-gut          (observe)  staff the wall, one tissue a beat
 *   BuildABodyScene-gut-labelled (explain)  name the four, then organ, then system
 *   BuildABodyScene-no-nerve-net (what-if)  the nerve net OFF: force with no direction
 *
 * Not a scene: no class here extends a base simulation, and this file exports no
 * scene. Three things live here:
 *
 *   1. the WALL geometry and the drawing of each layer, so the same epithelial
 *      sheet, connective mesh, muscle layers and nerve net appear in all three
 *      scenes at the same place, at the same size;
 *   2. GutWall, the model: which layers are staffed, a meal, a peristaltic wave
 *      (timed when the nerve net is in, random when it is not), nutrient beads
 *      and the blood glucose they add to;
 *   3. Digest, the organ chain: mouth to stomach to small gut to large gut, the
 *      meal running through it, and the sim's animal beside it.
 *
 * Anatomy is the slide's, and it is the textbook order. Inside the lumen and
 * out: the epithelial lining, the connective layer beneath it carrying the blood
 * vessels, the inner muscle layer, the nerve net, the outer muscle layer, the
 * serosa. The nerve net sits BETWEEN the two muscle layers because that is where
 * the myenteric plexus sits, and the slide puts it there. The inner muscle layer
 * is drawn as a row of circles (we cut across its fibres) and the outer one as
 * long bars (we cut along them), so the two layers look different on purpose.
 *
 * Numbers (the model's own, all logged in GENERATION-LOG.md):
 *   GLUCOSE_0   90  mg/dL, the resting value, the course's own (L07-01-03).
 *   GLUCOSE_PEAK 125 mg/dL, where a fully absorbed meal of this size leaves it.
 *                Inside the 70 to 140 band a meter and a textbook agree on.
 *   NUTRIENTS   10  beads of a meal, the count the run accounts for.
 *   ABSORBED     8  of them, the rest too big or too fast to cross the lining.
 *   MEAL_G      60  grams of food in the drawn stretch of gut.
 *   RUN_S        6  seconds for a peristaltic wave to cross the drawn tube. The
 *                real wave in a six-metre gut walks about a centimetre a second,
 *                so this is about 1500x compressed; the Lens card says so.
 *   SPREAD      0.16  how far behind the wave head a column stays squeezed, in
 *                fractions of the tube, and so how wide the pinch looks.
 *   SWALLOW_S   0.9  seconds for the meal to be pushed in and reach the middle
 *                of the tube, before the untimed contractions take over.
 *   STUCK       0.30  where the untimed gut's meal comes to rest, in fractions
 *                of the tube: the far end never sees it.
 *   BAND_P      0.50  in the untimed gut, the share of contractions that push
 *                backwards. A gut stripped of its nerve net contracts without
 *                polarity, so the two directions are a fair coin: "as often
 *                backward as forward" is the model's own, and it is what the
 *                slide says. The meal still never reaches the end, because the
 *                pull towards STUCK below is what holds it there.
 *
 * Every colour is a theme token out of the `c` that StoryKit resolves, or a mix
 * of two of them. There is no hex, no rgb() and no new token in this file.
 */
import {
  W, H, pill, popAt, rr, stadium, ellipse, blob, font, mix, alpha, lighten, darken,
  mulberry32, outBack, leader, sparkle, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = (v) => clamp(v, 0, 1);
const lerp = (a, b, u) => a + (b - a) * u;

// -- Numbers -----------------------------------------------------------------

export const GLUCOSE_0 = 90;         // mg/dL, resting
export const GLUCOSE_PEAK = 125;      // mg/dL, after this meal is absorbed
export const NUTRIENTS = 10;          // beads in the meal
export const ABSORBED = 8;            // of them, they cross the lining
export const MEAL_G = 60;             // grams in the drawn stretch of gut
export const RUN_S = 6;               // seconds for one wave to cross
export const SPREAD = 0.16;           // how wide the pinch is, in tube fractions
export const BAND_P = 0.5;            // share of contractions that push backwards
export const SLOW = 1500;             // how many times the transit is compressed
export const SWALLOW_S = 0.9;         // seconds for the meal to go in
export const STUCK = 0.30;             // where the untimed gut's meal settles
export const STUCK_LO = 0.06;          // the two walls the random walk rebounds
export const STUCK_HI = 0.58;          // between; the end of the tube is never reached
const PULSE_S = 0.55;                 // seconds between random contractions
const BEAD_S = 0.34;                  // seconds for a bead to cross one layer
const VESSEL_S = 0.30;                // seconds for a bead to run to the far end
const WAVE_S = 0.45;                  // seconds a single squeeze is replayed for

// -- Colours: one categorical token per tissue --------------------------------

export const colEpi = (c) => c.s1;      // the epithelial lining
export const colConn = (c) => c.s3;     // connective tissue and its fibres
export const colMuscle = (c) => c.s4;   // both muscle layers
export const colNerve = (c) => c.s5;    // the nerve net
export const colFood = (c) => c.s8;     // the meal
export const colNutrient = (c) => c.s2;// a nutrient bead
export const colBlood = (c) => c.s6;    // the blood vessel and what it carries
export const colSerosa = (c) => mix(c.bgSurface, c.labelMuted, 0.42);
export const colLumen = (c) => mix(c.bgDeep, c.water, 0.18);
export const colWalls = (c) => mix(c.bgSurface, c.labelMuted, 0.2);

/** The four tissue bins, in the order the lesson names them. */
export const TISSUES = [
  { key: 'lining', name: 'lining', col: colEpi, where: 'gut lining, skin, lung' },
  { key: 'connective', name: 'connective', col: colConn, where: 'gut wall, bone, blood' },
  { key: 'muscle', name: 'muscle', col: colMuscle, where: 'gut wall, heart' },
  { key: 'nerve', name: 'nerve', col: colNerve, where: 'gut wall, brain, cord' },
];
export const tissueOf = (key) => TISSUES.find((t) => t.key === key);

// -- The wall's geometry ------------------------------------------------------

/** The drawn length of the gut tube, and the bands from the lumen outwards. */
export const WALL = {
  x0: 44, x1: 452,
  lumenY0: 118, lumenY1: 168,
  bands: [
    { key: 'lining', y: 170, h: 24 },
    { key: 'connective', y: 196, h: 40 },
    { key: 'muscleIn', y: 238, h: 28 },
    { key: 'nerve', y: 268, h: 24 },
    { key: 'muscleOut', y: 294, h: 28 },
    { key: 'serosa', y: 324, h: 10 },
  ],
};
WALL.midY = (WALL.lumenY0 + WALL.lumenY1) / 2;
WALL.len = WALL.x1 - WALL.x0;
/** Which tissue each drawn band is staffed by, so a gap can be found again. */
export const BAND_TISSUE = {
  lining: 'lining', connective: 'connective', muscleIn: 'muscle', nerve: 'nerve', muscleOut: 'muscle',
};
/** How strongly a column at x is squeezed, 0..1, from a wave head at head. */
export function squeezeAt(head, xn) {
  if (head == null || head < 0) return 0;
  const behind = head - xn;
  if (behind < 0 || behind > SPREAD) return 0;
  return Math.sin((behind / SPREAD) * Math.PI);
}
/** The lumen half-height at a column, narrowed by the squeeze. */
export const lumenH = (s) => (WALL.lumenY1 - WALL.lumenY0) / 2 - s * 12;

/** The four bin cards along the bottom, and the two readouts on the right. */
export const BIN = { y: 356, h: 96, n: 4, gap: 8, cw: 96 };
BIN.x0 = WALL.x0;
BIN.cw = (WALL.x1 - WALL.x0 - BIN.gap * (BIN.n - 1)) / BIN.n;
export const READ = { x: 468, y: 44, w: 196 };
export const LOG = { x: 468, y: 300, w: 196, h: 152 };

// -- GutWall: the model -------------------------------------------------------

/**
 * The gut wall under the learner's hands.
 *
 *   layers        which tissues are staffed, as a Set
 *   t             seconds into the run, -1 when nothing is running
 *   head          the peristaltic wave head, 0..1.2 along the tube (timed guts)
 *   pulses        random contraction fronts {x, dir, born} (untimed guts)
 *   bolus         the meal, 0..1 along the tube
 *   beads         nutrient beads on their way out {x, y, leg, s, done}
 *   crossed       beads that got through the lining
 *   inBlood       of those, how many reached a vessel (0 without connective)
 *   glucose       mg/dL, held between updates so a readout never flickers
 *   squeezes      contraction fronts that have fired
 */
export class GutWall {
  constructor() { this.reset(); }

  reset() {
    this.layers = new Set();
    this.t = -1;
    this.head = -1;
    this.pulses = [];
    this.bolus = 0;
    this.beads = [];
    this.crossed = 0;
    this.pooled = 0;
    this.inBlood = 0;
    this.glucose = GLUCOSE_0;
    this.pulsesFired = 0;
    this.done = false;
    this.doneAt = -1;
    this._rnd = mulberry32(20260927);
    this._pulseT = 0;
    this._hold = 0;
    this._shownG = GLUCOSE_0;
    this._shownB = 0;
    this._shownW = 0;
  }

  has(key) { return this.layers.has(key); }
  /** Staff one layer. Returns true the first time only. */
  place(key) {
    if (this.layers.has(key)) return false;
    this.layers.add(key);
    this.resetRun();
    return true;
  }
  resetRun() {
    this.t = -1; this.head = -1; this.pulses = []; this.bolus = 0; this.beads = [];
    this.crossed = 0; this.pooled = 0; this.inBlood = 0; this.glucose = GLUCOSE_0;
    this.pulsesFired = 0; this.done = false; this.doneAt = -1;
    this._pulseT = 0; this._hold = 0;
    // the shown values latch here, not on the next step, so the very first
    // frame of a stage already shows this wall's state and not the last one's
    this._shownG = GLUCOSE_0; this._shownB = 0; this._shownW = this.word;
  }
  /** True while the two muscle layers are there, timed or not. */
  get muscular() { return this.has('muscle'); }
  get timed() { return this.has('nerve') && this.has('muscle'); }
  get busy() { return this.t >= 0 && !this.done; }
  get fed() { return this.inBlood >= ABSORBED; }
  /** How far the meal got, in fractions of the tube. */
  get progress() { return this.done && this.timed ? 1 : this.bolus; }
  /** The contractions that have fired: one wave when timed, else each pulse. */
  get squeezes() { return this.timed ? Math.floor(this.t / (RUN_S / 6)) : this.pulsesFired; }

  /** A meal, dropped in at the top of the tube. */
  run() {
    this.resetRun();
    this.t = 0;
    this.bolus = 0.02;
    this.head = this.timed ? 0 : -1;
  }

  /** A single squeeze, replayed along the wall (the explain scene's control). */
  squeeze(from = 0) {
    this.head = from;
    this._squeezeUntil = from + WAVE_S * 2;
  }

  step(d) {
    // the readout holds for a second, so a number never flickers on screen; the
    // hold is a countdown that settles at zero, so a settled wall has a
    // settled model and the scene can come to rest
    if (this._hold > 0) this._hold = Math.max(0, this._hold - d);
    else if (this._shownG !== this.glucose || this._shownB !== this.bolus || this._shownW !== this.word) {
      this._shownG = this.glucose;
      this._shownB = this.bolus;
      this._shownW = this.word;
      this._hold = 1;
    }
    // the standalone squeeze the explain scene plays
    if (this._squeezeUntil != null) {
      if (this.head >= 0) this.head += d / WAVE_S;
      if (this.head > this._squeezeUntil) { this.head = -1; this._squeezeUntil = null; }
    }
    if (this.t < 0 || this.done) return null;   // the run clock stops at its end
    this.t += d;
    let event = null;
    if (this.timed) {
      this.head = (this.t / RUN_S) * 1.2;
      this.bolus = clamp01(this.head - 0.10);
    } else if (this.muscular) {
      // The meal is pushed in first, then the untimed contractions take it
      // both ways at random between two walls well short of the end.
      if (this.t < SWALLOW_S) {
        this.bolus = STUCK * clamp01(this.t / SWALLOW_S);
      } else {
        this._pulseT += d;
        while (this._pulseT >= PULSE_S) {
          this._pulseT -= PULSE_S;
          const back = this._rnd() < BAND_P;
          this.pulses.push({ x: clamp(this.bolus + (this._rnd() - 0.5) * 0.2, 0.02, 0.98), dir: back ? -1 : 1, born: 0 });
          this.pulsesFired++;
          let next = this.bolus + (back ? -0.07 : 0.07);
          next += (STUCK - next) * 0.3;            // the loop keeps pulling it back
          this.bolus = clamp(next, STUCK_LO, STUCK_HI);
        }
      }
      for (const p of this.pulses) p.born += d;
      this.pulses = this.pulses.filter((p) => p.born < SPREAD * RUN_S);
    }
    // nutrients leave the meal, cross the lining, and run to a vessel if there is one
    if (this.has('lining') && this.crossed + this.beads.length < ABSORBED) {
      if (this.t > 0.35 && Math.random() < d * 9) {
        this.beads.push({ x: this.bolus, leg: 0, s: 0, blood: false });
      }
    }
    const hasVessel = this.has('connective');
    for (const b of this.beads) {
      b.s += d;
      const legLen = b.blood ? VESSEL_S : BEAD_S;
      while (b.s >= legLen && b.leg < 2) {
        b.s -= legLen;
        b.leg++;
        if (b.leg === 1) {
          b.x = clamp01(b.x + 0.06);
          this.crossed++;
          // with no connective tissue and no vessel, the nutrient has crossed
          // the sheet and stopped: it pools in the wall and never reaches blood
          if (!hasVessel) { this.pooled++; b.leg = 2; b.pooled = true; }
        } else {
          b.x = 1.02;
          this.inBlood++;
          b.blood = true;
        }
      }
    }
    this.beads = this.beads.filter((b) => !(b.leg >= 2 && (b.pooled || b.s >= VESSEL_S)));
    // the blood glucose only moves when a bead has actually arrived
    const want = this.inBlood > 0
      ? Math.round(lerp(GLUCOSE_0, GLUCOSE_PEAK, this.inBlood / ABSORBED) / 5) * 5
      : GLUCOSE_0;
    if (Math.abs(want - this.glucose) >= 5) this.glucose = want;
    if (this.t >= RUN_S + 0.9) {
      this.done = true;
      this.doneAt = this.t;
      this.beads = [];
      this.glucose = this.inBlood > 0 ? GLUCOSE_PEAK : GLUCOSE_0;
      this._shownG = this.glucose;
      this._shownB = this.bolus;
      this._hold = 0;
      event = 'done';
    }
    return event;
  }

  /**
   * Which of four words the food-moving readout shows. It is a held value, so
   * it turns over once when a run starts, not on every frame.
   *   0 still  1 not yet  2 in order  3 out of step
   */
  get word() {
    if (!this.muscular) return 0;
    if (this.t < 0) return 1;
    return this.timed ? 2 : 3;
  }
  /** The reading to put on screen: the held one, so it never flickers. */
  shown() { return { g: this._shownG, bolus: this._shownB, w: this._shownW }; }
}

// -- Digest: the organ chain --------------------------------------------------

/** The four organs, in the order the meal meets them. */
export const ORGANS = [
  { key: 'mouth', name: 'mouth', col: (c) => c.s8 },
  { key: 'stomach', name: 'stomach', col: (c) => c.s4 },
  { key: 'small', name: 'small gut', col: (c) => c.s1 },
  { key: 'large', name: 'large gut', col: (c) => c.s6 },
];
export const LEG_S = 1.5;              // seconds per organ, the sim's clock
export const CHAIN_S = LEG_S * ORGANS.length;

/** Where each organ sits on the drawn chain, and the torso it hangs inside. */
export const CHAIN = {
  mouth: { x: 118, y: 168, r: 20 },
  stomach: { x: 198, y: 268, r: 38 },
  small: { x: 300, y: 316, r: 36 },
  large: { x: 392, y: 274, r: 40 },
};
/** The torso the organs are assembled into: a body, with a head and a face. */
export const TORSO = { x: 238, y: 270, rx: 178, ry: 178, head: { x: 96, y: 152, r: 46 } };

/** The sim's animal, the one that gets the meal. */
export class Digest {
  constructor() { this.reset(); }
  reset() {
    this.t = -1;
    this.i = 0;          // which organ the meal is in
    this.u = 0;          // how far through that organ
    this.fed = false;
    this.bloat = 0;
    this.doneAt = -1;
  }
  get busy() { return this.t >= 0 && !this.fed; }
  get reached() { return this.t < 0 ? 0 : clamp01(this.t / CHAIN_S); }
  /** How full the gut is: the meal never leaves, so it stays full. */
  get full() { return this.fed ? 0 : clamp01(0.35 + this.reached * 0.65); }
  run() { this.reset(); this.t = 0; }
  step(d) {
    if (this.t < 0) return null;
    this.t += d;
    if (this.fed) return null;
    const leg = Math.min(ORGANS.length - 1, Math.floor(this.t / LEG_S));
    this.i = leg;
    this.u = clamp01((this.t - leg * LEG_S) / LEG_S);
    if (this.t >= CHAIN_S) {
      this.fed = true;
      this.doneAt = this.t;
      this.bloat = 0;
      return 'done';
    }
    this.bloat = this.full;
    return null;
  }
}

// -- Drawing: small parts -----------------------------------------------------

/** A bead: cushion, flat fill, one highlight. */
export function bead(ctx, c, x, y, r, col, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.24, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 3.4) {
    ellipse(ctx, x - r * 0.3, y - r * 0.32, r * 0.3, r * 0.2, -0.6);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  ctx.restore();
}

/** A tick or a cross, drawn as strokes so no glyph is needed. */
export function drawMark(ctx, c, x, y, s, ok, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - s, y);
    ctx.lineTo(x - s * 0.25, y + s * 0.7);
    ctx.lineTo(x + s, y - s * 0.75);
  } else {
    ctx.moveTo(x - s * 0.7, y - s * 0.7);
    ctx.lineTo(x + s * 0.7, y + s * 0.7);
    ctx.moveTo(x + s * 0.7, y - s * 0.7);
    ctx.lineTo(x - s * 0.7, y + s * 0.7);
  }
  ctx.stroke();
  ctx.restore();
}

/** Epithelial tissue: cells packed edge to edge in a sheet, each with a nucleus. */
export function drawEpithelium(ctx, c, x, y, w, h, o = {}) {
  const col = o.col ?? colEpi(c);
  const n = Math.max(3, Math.round(w / 22));
  const cw = w / n;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const cx = x + i * cw + cw / 2;
    const wob = 1 + 0.03 * Math.sin((o.t ?? 0) * 2.4 + i * 1.3);
    rr(ctx, cx - cw * 0.46, y + 2, cw * 0.92 * wob, h - 4, Math.min(6, cw * 0.42));
    ctx.fillStyle = i % 2 ? col : lighten(col, 0.16);
    ctx.fill();
    // the nucleus
    ctx.beginPath();
    ctx.arc(cx, y + h * 0.62, Math.min(3.4, cw * 0.2), 0, TAU);
    ctx.fillStyle = darken(col, 0.5);
    ctx.fill();
  }
  // the top edge the lumen touches, one lighter line
  ctx.strokeStyle = lighten(col, 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 2.5);
  ctx.lineTo(x + w - 3, y + 2.5);
  ctx.stroke();
  ctx.restore();
}

/** Connective tissue: fibres crossing, cells scattered between them. */
export function drawConnective(ctx, c, x, y, w, h, o = {}) {
  const col = o.col ?? colConn(c);
  const t = o.t ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x, y, w, h, 6);
  ctx.fillStyle = mix(c.bgSurface, col, 0.16);
  ctx.fill();
  ctx.strokeStyle = alpha(darken(col, 0.3), 0.85);
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const yy = y + 5 + (i * (h - 10)) / 3;
    ctx.beginPath();
    ctx.moveTo(x + 2, yy);
    for (let k = 1; k <= 5; k++) {
      const px = x + 2 + ((w - 4) * k) / 5;
      ctx.quadraticCurveTo(px - (w - 4) / 10, yy + (i % 2 ? 3 : -3), px, yy);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = alpha(lighten(col, 0.3), 0.5);
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const xx = x + 6 + (i * (w - 12)) / 2;
    ctx.moveTo(xx, y + 3);
    ctx.lineTo(xx + (i % 2 ? 7 : -7), y + h - 3);
  }
  ctx.stroke();
  // the scattered cells
  const n = Math.max(3, Math.round(w / 46));
  for (let i = 0; i < n; i++) {
    const cx = x + 14 + ((w - 28) * i) / Math.max(1, n - 1);
    const cy = y + h * (0.32 + 0.36 * ((i % 2) ? 1 : 0));
    const r = 4.2 + 0.6 * Math.sin(t * 1.6 + i);
    bead(ctx, c, cx, cy, r, col);
  }
  ctx.restore();
}

/**
 * The inner muscle layer, seen across its fibres: a row of cells that squash
 * when the wave passes. squeezeAt(x) is 0..1.
 */
export function drawMuscleInner(ctx, c, x, y, w, h, o = {}) {
  const col = o.col ?? colMuscle(c);
  const head = o.head ?? -1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  const n = Math.max(8, Math.round(w / 13));
  for (let i = 0; i < n; i++) {
    const cx = x + (w * (i + 0.5)) / n;
    const xn = (cx - WALL.x0) / WALL.len;
    const s = squeezeAt(head, xn);
    const rx = 6.4 * (1 - 0.42 * s);
    const ry = (h / 2 - 2.4) * (1 + 0.16 * s);
    ctx.beginPath();
    ctx.ellipse(cx, y + h / 2 + 1, rx + 1.2, ry + 1.2, 0, 0, TAU);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, y + h / 2, rx, ry, 0, 0, TAU);
    ctx.fillStyle = s > 0.3 ? lighten(col, 0.25) : col;
    ctx.fill();
    if (rx > 3) {
      ellipse(ctx, cx - rx * 0.3, y + h / 2 - ry * 0.3, rx * 0.34, ry * 0.2, -0.5);
      ctx.fillStyle = lighten(col, 0.55);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The outer muscle layer, seen along its fibres: long bars, in step. */
export function drawMuscleOuter(ctx, c, x, y, w, h, o = {}) {
  const col = o.col ?? colMuscle(c);
  const head = o.head ?? -1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  const n = Math.max(3, Math.round(w / 34));
  for (let i = 0; i < n; i++) {
    const bx = x + 3 + ((w - 6) * i) / n;
    const bw = (w - 6) / n - 1.5;
    let s = 0;
    for (let k = 0; k < 3; k++) {
      const xn = (bx + bw * (k + 0.5) / 3 - WALL.x0) / WALL.len;
      s = Math.max(s, squeezeAt(head, xn));
    }
    const bh = (h - 8) * (1 - 0.4 * s);
    rr(ctx, bx, y + (h - bh) / 2, bw, bh, 4);
    ctx.fillStyle = darken(col, 0.28);
    ctx.fill();
    rr(ctx, bx, y + (h - bh) / 2 - 1.6, bw, bh, 4);
    ctx.fillStyle = s > 0.3 ? lighten(col, 0.25) : col;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The nerve net between the muscle layers: neuron bodies with a process each
 * way, joined into a net. A spark runs along the net when the wave is timed.
 */
export function drawNerveNet(ctx, c, x, y, w, h, o = {}) {
  const col = o.col ?? colNerve(c);
  const head = o.head ?? -1;
  const t = o.t ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = mix(c.bgDeep, col, 0.14);
  ctx.fill();
  const n = Math.max(4, Math.round(w / 26));
  const cy = y + h / 2;
  const body = [];
  for (let i = 0; i < n; i++) body.push(x + 12 + ((w - 24) * i) / Math.max(1, n - 1));
  // the processes, drawn first so the bodies sit on top
  ctx.strokeStyle = alpha(lighten(col, 0.2), 0.7);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < n - 1; i++) {
    ctx.beginPath();
    ctx.moveTo(body[i], cy);
    ctx.quadraticCurveTo((body[i] + body[i + 1]) / 2, cy + (i % 2 ? 7 : -7), body[i + 1], cy);
    ctx.stroke();
  }
  for (let i = 0; i < n; i++) {
    for (const row of [-1, 1]) {
      const by = cy + row * (h * 0.24);
      const xn = (body[i] - WALL.x0) / WALL.len;
      const st = squeezeAt(head, xn);
      const r = 4 + 2.4 * st;
      ctx.beginPath();
      ctx.moveTo(body[i] - r - 4, by - 3);
      ctx.lineTo(body[i] - r, by);
      ctx.lineTo(body[i] - r - 4, by + 3);
      ctx.moveTo(body[i] + r + 4, by - 3);
      ctx.lineTo(body[i] + r, by);
      ctx.lineTo(body[i] + r + 4, by + 3);
      ctx.stroke();
      bead(ctx, c, body[i], by, r, st > 0.3 ? lighten(col, 0.3) : col);
    }
    // the short link between the two rows
    ctx.beginPath();
    ctx.moveTo(body[i], cy - h * 0.2);
    ctx.lineTo(body[i] + 5, cy + h * 0.2);
    ctx.stroke();
  }
  // the spark: a bright bead running the net when a wave is passing
  if (head >= 0 && head <= 1.1) {
    const sx = x + 6 + (w - 12) * clamp01(head);
    bead(ctx, c, sx, cy, 3.6, c.warning, { alpha: 0.9 });
  }
  ctx.restore();
}

/**
 * The villi: fingers of the gut's lining standing into the lumen. The slide's
 * "absorbing lining folded into fingers for surface area", and the reason a
 * vessel is worth having in the wall just under them.
 */
export function drawVilli(ctx, c, x, yBase, w, a = 1) {
  const col = colEpi(c);
  const h = 15;
  const n = Math.max(8, Math.round(w / 30));
  const step = w / n;
  ctx.save();
  ctx.globalAlpha *= a;
  for (let i = 0; i < n; i++) {
    const cx = x + step * (i + 0.5);
    const hx = step * 0.34;
    ctx.beginPath();
    ctx.moveTo(cx - hx, yBase);
    ctx.quadraticCurveTo(cx - hx * 0.8, yBase - h * 0.7, cx, yBase - h);
    ctx.quadraticCurveTo(cx + hx * 0.8, yBase - h * 0.7, cx + hx, yBase);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.22);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - hx * 0.55, yBase - 1);
    ctx.quadraticCurveTo(cx - hx * 0.5, yBase - h * 0.7, cx, yBase - h + 2.5);
    ctx.quadraticCurveTo(cx + hx * 0.5, yBase - h * 0.7, cx + hx * 0.55, yBase - 1);
    ctx.closePath();
    ctx.fillStyle = lighten(col, 0.18);
    ctx.fill();
  }
  ctx.restore();
}

// -- Drawing: the gut wall ----------------------------------------------------

/** The gut wall with whichever layers are staffed, and the wave if one is running. */
export function drawGutWall(ctx, c, wall, o = {}) {
  const t = o.t ?? 0;
  const dim = o.dim ?? null;              // a tissue key to hold back to 0.3
  // the two muscle bands are one tissue, so the band key is resolved to its
  // tissue first: a dim on 'muscle' must not dim 'muscleIn' and 'muscleOut'
  const alphaFor = (k) => (dim && dim !== BAND_TISSUE[k] ? 0.3 : 1);
  const x0 = WALL.x0, x1 = WALL.x1;
  // the whole wall as a ghost first, so an unstaffed band reads as not built
  rr(ctx, x0 - 3, WALL.bands[0].y - 3, x1 - x0 + 6, WALL.bands[5].y + WALL.bands[5].h - WALL.bands[0].y + 6, 8);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.75);
  ctx.fill();
  // the lumen, drawn as a tube: a shaded floor, a lit ceiling, rounded ends
  ctx.save();
  rr(ctx, x0, WALL.lumenY0, x1 - x0, WALL.lumenY1 - WALL.lumenY0, 16);
  ctx.fillStyle = colLumen(c);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = alpha(darken(colLumen(c), 0.5), 0.55);
  ctx.fillRect(x0, WALL.lumenY1 - 14, x1 - x0, 14);
  ctx.fillStyle = alpha(lighten(colLumen(c), 0.5), 0.35);
  ctx.fillRect(x0, WALL.lumenY0, x1 - x0, 6);
  ctx.restore();
  ctx.strokeStyle = alpha(darken(colWalls(c), 0.2), 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  // each band, in the textbook order
  for (const b of WALL.bands) {
    if (b.key === 'serosa') {
      rr(ctx, x0, b.y, x1 - x0, b.h, 4);
      ctx.fillStyle = colSerosa(c);
      ctx.fill();
      continue;
    }
    if (b.key === 'lining' && !wall.has('lining')) continue;
    if (b.key === 'connective' && !wall.has('connective')) continue;
    if ((b.key === 'muscleIn' || b.key === 'muscleOut') && !wall.has('muscle')) continue;
    if (b.key === 'nerve' && !wall.has('nerve')) continue;
    const a = alphaFor(b.key);
    if (b.key === 'lining') {
      drawVilli(ctx, c, x0, WALL.lumenY1, x1 - x0, a);
      drawEpithelium(ctx, c, x0, b.y, x1 - x0, b.h, { t, alpha: a });
    }
    else if (b.key === 'connective') drawConnective(ctx, c, x0, b.y, x1 - x0, b.h, { t, alpha: a });
    else if (b.key === 'muscleIn') drawMuscleInner(ctx, c, x0, b.y, x1 - x0, b.h, { head: wall.head, alpha: a });
    else if (b.key === 'muscleOut') drawMuscleOuter(ctx, c, x0, b.y, x1 - x0, b.h, { head: wall.head, alpha: a });
    else drawNerveNet(ctx, c, x0, b.y, x1 - x0, b.h, { head: wall.head, t, alpha: a });
  }
  // the empty slots, drawn as a recess so a gap reads as "not staffed yet"
  for (const b of WALL.bands) {
    if (b.key === 'serosa' || wall.has(BAND_TISSUE[b.key])) continue;
    ctx.save();
    ctx.globalAlpha = 0.5;
    rr(ctx, x0 + 1, b.y, x1 - x0 - 2, b.h, 5);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.6);
    ctx.fill();
    ctx.restore();
  }
  if (wall.has('connective')) drawVessel(ctx, c, wall, t);
  if (o.bolus !== false) drawBolus(ctx, c, wall, t);
  drawBeads(ctx, c, wall, t);
  if (o.pulses) drawPulses(ctx, c, wall);
}

/** The blood vessel that runs in the connective layer. */
export function drawVessel(ctx, c, wall, t) {
  const b = WALL.bands[1];
  const y = b.y + b.h * 0.5;
  const x0 = WALL.x0 + 8, x1 = WALL.x1 + 16;
  ctx.save();
  // the vessel wall, then the blood inside it
  ctx.strokeStyle = darken(colBlood(c), 0.3);
  ctx.lineWidth = 11;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  ctx.strokeStyle = colBlood(c);
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = lighten(colBlood(c), 0.4);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0 + 2, y - 2);
  ctx.lineTo(x1 - 2, y - 2);
  ctx.stroke();
  // the little branches that reach up into each villus
  ctx.strokeStyle = alpha(darken(colBlood(c), 0.1), 0.75);
  ctx.lineWidth = 2;
  for (let x = x0 + 26; x < x1 - 20; x += 52) {
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x - 5, y - 13);
    ctx.stroke();
  }
  ctx.restore();
}

/** The meal: a lump of food in the lumen, squashed by the pinch it is in. */
export function drawBolus(ctx, c, wall, t) {
  if (wall.bolus <= 0.001) return;
  const xn = clamp(wall.bolus, 0, 1);
  const x = WALL.x0 + 8 + xn * (WALL.len - 16);
  const s = squeezeAt(wall.head, xn) + Math.max(0, ...wall.pulses.map((p) => Math.abs(p.x - xn) < SPREAD * 0.6 ? 0.5 : 0));
  const hh = lumenH(clamp01(s)) - 3;
  const col = colFood(c);
  ctx.save();
  ctx.beginPath();
  blob(ctx, x, WALL.midY, 17 * (1 + 0.05 * s), Math.max(6, hh * 0.86), 7, 0.07, t * 1.6 + xn * 4);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, x, WALL.midY - 2, 17 * (1 + 0.05 * s), Math.max(5, hh * 0.8), 7, 0.07, t * 1.6 + xn * 4);
  ctx.fillStyle = col;
  ctx.fill();
  // two eyes, so the learner can see the food being pushed
  const ey = WALL.midY - 4;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + sgn * 5, ey, 2.6, 0, TAU);
    ctx.fillStyle = darken(col, 0.62);
    ctx.fill();
  }
  ctx.restore();
}

/** The nutrient beads on their way out of the meal. */
export function drawBeads(ctx, c, wall, t) {
  const b = WALL.bands[0];
  const v = WALL.bands[1];
  for (const d of wall.beads) {
    const xn = clamp(d.x, 0, 1);
    const x = WALL.x0 + 8 + xn * (WALL.len - 16);
    if (d.blood) {
      // running to the far end of the vessel, which leaves the wall
      const u = clamp01(d.s / VESSEL_S);
      bead(ctx, c, lerp(WALL.x0 + 12, WALL.x1 + 10, u), v.y + v.h * 0.5, 3.4, colBlood(c));
    } else if (d.pooled) {
      // crossed the sheet, and with no vessel to carry it, stopped in the wall
      bead(ctx, c, x, b.y + b.h + 8, 3.4, colNutrient(c), { alpha: 0.75 });
    } else {
      const u = clamp01(d.s / BEAD_S);
      const to = d.leg === 0 ? b.y + b.h * 0.5 : v.y + v.h * 0.5;
      bead(ctx, c, x, lerp(WALL.midY + 4, to, u), 3.4, colNutrient(c));
    }
  }
}

/** The random contraction fronts of an untimed gut, as arrows on the wall. */
export function drawPulses(ctx, c, wall) {
  for (const p of wall.pulses) {
    const a = 1 - clamp01(p.born / (SPREAD * RUN_S));
    if (a <= 0.02) continue;
    const y = WALL.bands[2].y + WALL.bands[2].h / 2;
    const x = WALL.x0 + 8 + p.x * (WALL.len - 16);
    const col = p.dir > 0 ? c.warning : c.bad;
    const ty = p.dir > 0 ? y + 15 : y - 15;
    const from = p.dir > 0 ? y - 12 : y + 12;
    // a dark backing stroke first, so the arrow reads on the muscle band
    for (const pass of [0, 1]) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, a * 1.4) * (pass ? 1 : 0.75);
      ctx.strokeStyle = pass ? col : c.bgDeep;
      ctx.lineWidth = pass ? 4 : 8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 8, from);
      ctx.lineTo(x - 8, ty);
      ctx.moveTo(x + 8, from);
      ctx.lineTo(x + 8, ty);
      ctx.moveTo(x, from);
      ctx.lineTo(x, ty);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 8, ty);
      ctx.lineTo(x, ty + p.dir * 9);
      ctx.lineTo(x + 8, ty);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// -- Drawing: the bin, the readouts, the log ---------------------------------

/** One tissue in the bin: a card with the tissue drawn in it and a name plate. */
export function drawBinCard(ctx, c, tissue, placed, o = {}) {
  const x = o.x, y = o.y, w = o.w, h = o.h;
  const col = tissue.col(c);
  const a = placed ? 1 : 0.72;
  ctx.save();
  ctx.globalAlpha *= a;
  rr(ctx, x + 2, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = placed ? mix(c.bgSurface, col, 0.12) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = placed ? col : alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  // the tissue itself, drawn in the card's own window
  const iw = w - 18, ih = h - 40;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.beginPath();
  ctx.rect(x + 9, y + 9, iw, ih);
  ctx.clip();
  if (tissue.key === 'lining') drawEpithelium(ctx, c, x + 9, y + 12, iw, ih - 6, { t: o.t });
  else if (tissue.key === 'connective') drawConnective(ctx, c, x + 9, y + 9, iw, ih, { t: o.t });
  else if (tissue.key === 'muscle') drawMuscleOuter(ctx, c, x + 9, y + 9, iw, ih, { head: -1 });
  else drawNerveNet(ctx, c, x + 9, y + 9, iw, ih, { head: -1, t: o.t });
  ctx.restore();
  pill(ctx, c, tissue.name, x + w / 2, y + h - 14, { bg: placed ? col : c.labelMuted, size: 14 });
  if (placed) drawMark(ctx, c, x + w - 15, y + 15, 5, true, c.good);
}

/**
 * The three readouts the Lens line names: does food move, do nutrients arrive,
 * what happens to blood glucose. Each is a small card, label above, value on a
 * plate. The value is the held reading, so it never flickers.
 */
export function drawReadouts(ctx, c, wall) {
  const sh = wall.shown();
  const rows = [
    { label: 'food moving', value: ['still', 'not yet', 'in order', 'out of step'][sh.w], ok: sh.w === 2, bg: colFood(c) },
    { label: 'nutrients out', value: `${wall.crossed} of ${NUTRIENTS}`, ok: wall.crossed > 0, bg: colNutrient(c) },
    { label: 'blood glucose', value: `${sh.g} mg/dL`, ok: wall.inBlood > 0, bg: colBlood(c) },
  ];
  rows.forEach((r, i) => {
    const y = READ.y + 6 + i * 78;
    drawCard(ctx, c, READ.x, y, READ.w, 70);
    ctx.save();
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.label, READ.x + 14, y + 20);
    ctx.restore();
    const vw = plateWidth(ctx, c, r.value, 17);
    const vx = READ.x + (READ.w - vw) / 2;
    rr(ctx, vx, y + 32, vw, 30, 7);
    ctx.fillStyle = mix(c.bgDeep, r.ok ? r.bg : c.bgSurface, r.ok ? 0.22 : 0.5);
    ctx.fill();
    ctx.save();
    ctx.font = font(c, 800, 17);
    ctx.fillStyle = r.ok ? r.bg : c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.value, vx + vw / 2, y + 48);
    ctx.restore();
  });
}

/** A plate wide enough for a piece of text, measured before it is drawn. */
export function plateWidth(ctx, c, text, size) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width + 22;
  ctx.restore();
  return w;
}

/** The running record: one line per thing that has happened this build. */
export function drawLog(ctx, c, lines, empty = 'nothing yet', h = LOG.h) {
  const x = LOG.x, y = LOG.y, w = LOG.w;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'the record', x + 14, y + 2, { bg: c.labelMuted, size: 14, align: 'left' });
  const rows = lines.slice(-Math.max(1, Math.floor((h - 34) / 23)));
  if (!rows.length) {
    ctx.save();
    ctx.font = font(c, 700, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(empty, x + 16, y + 34);
    ctx.restore();
    return;
  }
  rows.forEach((r, i) => {
    const line = typeof r === 'string' ? { text: r } : r;
    ctx.save();
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = line.ok === false ? c.bad : line.ok === true ? c.good : c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(line.text, x + 16, y + 30 + i * 23);
    ctx.restore();
  });
}

/** Chips chained by measured width, so a long label never lands on its neighbour. */
export function chipRow(ctx, c, items, x, y, o = {}) {
  let px = x;
  for (const it of items) {
    const r = pill(ctx, c, it.text, px + 1, y, { bg: it.bg ?? c.labelMuted, size: o.size ?? 14, align: 'left', ...(it.pop ?? {}) });
    px += r.w + (o.gap ?? 8);
  }
  return px;
}

// -- Drawing: the sim's animal and the organ chain ---------------------------

/** The animal's body: a rounded blob with a face, arms, and a belly that swells. */
export function drawAnimal(ctx, c, x, y, w, h, o = {}) {
  const mood = o.mood ?? 'ok';
  const t = o.t ?? 0;
  const bloat = clamp01(o.bloat ?? 0);
  const bob = Math.sin(t * 1.8) * 1.6;
  const col = mix(c.s2, c.warning, 0.35);
  const bodyW = w * (1 + 0.07 * bloat);
  const bodyH = h * (1 + 0.10 * bloat);
  const cx = x + w / 2, cy = y + h / 2 + bob;
  ctx.save();
  // cushion, body, highlight
  blob(ctx, cx, cy + 5, bodyW / 2, bodyH / 2, 9, 0.03, t * 0.6);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  blob(ctx, cx, cy, bodyW / 2, bodyH / 2, 9, 0.03, t * 0.6);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, cx - bodyW * 0.22, cy - bodyH * 0.26, bodyW * 0.13, bodyH * 0.07, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // ears
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + sgn * bodyW * 0.3, cy - bodyH * 0.4, 11, 13, sgn * 0.5, 0, TAU);
    ctx.fillStyle = darken(col, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + sgn * bodyW * 0.3, cy - bodyH * 0.4, 5.5, 7, sgn * 0.5, 0, TAU);
    ctx.fillStyle = mix(col, c.s4, 0.5);
    ctx.fill();
  }
  // arms
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - bodyW * 0.42, cy - bodyH * 0.02);
  ctx.lineTo(cx - bodyW * 0.52, cy + bodyH * 0.14);
  ctx.moveTo(cx + bodyW * 0.42, cy - bodyH * 0.02);
  ctx.lineTo(cx + bodyW * 0.52, cy + bodyH * 0.14);
  ctx.stroke();
  // the belly, which is what fills
  ellipse(ctx, cx, cy + bodyH * 0.2, bodyW * (0.26 + 0.15 * bloat), bodyH * (0.15 + 0.1 * bloat));
  ctx.fillStyle = mix(col, c.warning, 0.1 + 0.45 * bloat);
  ctx.fill();
  // the face
  const ey = cy - bodyH * 0.14;
  for (const sgn of [-1, 1]) {
    ellipse(ctx, cx + sgn * bodyW * 0.13, ey, 8, 9.4);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, cx + sgn * bodyW * 0.13 + 2, ey + 1.4, 4.4, 5);
    ctx.fillStyle = darken(col, 0.75);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + sgn * bodyW * 0.13 + 3, ey - 0.4, 1.6, 0, TAU);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  ctx.strokeStyle = darken(col, 0.6);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const my = cy + bodyH * 0.02;
  if (mood === 'sad') {
    ctx.beginPath();
    ctx.arc(cx, my + 7, 9, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
    // worried brows
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + sgn * bodyW * 0.13 - sgn * 8, ey - 13);
      ctx.lineTo(cx + sgn * bodyW * 0.13 + sgn * 8, ey - 9);
      ctx.stroke();
    }
  } else if (mood === 'happy') {
    ctx.beginPath();
    ctx.arc(cx, my - 2, 10, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 8, my);
    ctx.lineTo(cx + 8, my);
    ctx.stroke();
  }
  for (const sgn of [-1, 1]) {
    ellipse(ctx, cx + sgn * bodyW * 0.2, my + 5, 7, 4);
    ctx.fillStyle = alpha(lighten(c.s4, 0.2), 0.4);
    ctx.fill();
  }
  ctx.restore();
}

/** The organ chain: the four organs drawn in a row, wired by the gullet. */
export function drawOrganChain(ctx, c, o = {}) {
  const t = o.t ?? 0;
  // the gullet, from the mouth down to the stomach
  ctx.save();
  ctx.strokeStyle = darken(colSerosa(c), 0.15);
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(CHAIN.mouth.x + 6, CHAIN.mouth.y + 12);
  ctx.quadraticCurveTo(CHAIN.mouth.x + 26, 226, CHAIN.stomach.x - 10, CHAIN.stomach.y - 16);
  ctx.stroke();
  ctx.strokeStyle = colSerosa(c);
  ctx.lineWidth = 13;
  ctx.stroke();
  ctx.restore();
  // a warm glow along the gullet, so the route reads at a glance
  ctx.save();
  ctx.strokeStyle = alpha(c.warning, 0.28);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(CHAIN.mouth.x + 6, CHAIN.mouth.y + 12);
  ctx.quadraticCurveTo(CHAIN.mouth.x + 26, 226, CHAIN.stomach.x - 10, CHAIN.stomach.y - 16);
  ctx.stroke();
  ctx.restore();
  // mouth
  drawMouth(ctx, c, CHAIN.mouth.x, CHAIN.mouth.y, t, o.here === 0);
  drawStomach(ctx, c, t, o.here === 1);
  drawSmallGut(ctx, c, t, o.here === 2);
  drawLargeGut(ctx, c, t, o.here === 3);
  // every organ named where it is drawn, the one the meal is in picked out
  ORGANS.forEach((o, i) => {
    const p = CHAIN_POS[i];
    const on = o.here === i;
    pill(ctx, c, o.name, p.x + NAME_AT[i][0], p.y + NAME_AT[i][1],
      { bg: o.here == null ? c.labelMuted : on ? o.col(c) : mix(c.bgSurface, o.col(c), 0.55),
        size: 14, ink: o.here == null || on ? c.bgDeep : c.label });
  });
}

/** Where each organ's name sits, clear of the organ it names. */
const NAME_AT = [[-30, 46], [0, 54], [0, 48], [-30, 60]];
const CHAIN_POS = [
  { x: CHAIN.mouth.x, y: CHAIN.mouth.y },
  { x: CHAIN.stomach.x, y: CHAIN.stomach.y },
  { x: CHAIN.small.x, y: CHAIN.small.y },
  { x: CHAIN.large.x, y: CHAIN.large.y },
];

/** Where the meal is on the chain, 0..4, so the beat knows where to point. */
export function chainPoint(u) {
  const f = clamp(u, 0, 1) * ORGANS.length;
  const i = Math.min(ORGANS.length - 1, Math.floor(f));
  const k = f - i;
  const a = CHAIN_POS[i], b = CHAIN_POS[Math.min(ORGANS.length - 1, i + 1)];
  if (i === 0) return { x: lerp(CHAIN.mouth.x + 4, CHAIN.stomach.x - 8, k), y: lerp(CHAIN.mouth.y + 8, CHAIN.stomach.y - 14, k) };
  if (i === 1) return { x: CHAIN.stomach.x + 30, y: CHAIN.stomach.y + 30 + k * 40 };
  if (i === 2) return { x: CHAIN.small.x - 34 + k * 68, y: CHAIN.small.y + Math.sin(k * Math.PI * 2) * 27 };
  return { x: CHAIN.large.x + 30, y: CHAIN.large.y - 44 + k * 78 };
}

function drawMouth(ctx, c, x, y, t, hot) {
  const col = hot ? c.warning : colFood(c);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 20, 16, 0, 0, TAU);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, 19, 15, 0, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 10, 8, 0, 0, TAU);
  ctx.fillStyle = darken(col, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 6, 4, 0, 0, TAU);
  ctx.fillStyle = lighten(c.s4, 0.1);
  ctx.fill();
  ellipse(ctx, x - 7, y - 7, 5, 3, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.restore();
}

function drawStomach(ctx, c, t, hot) {
  const { x, y, r } = CHAIN.stomach;
  const col = hot ? c.warning : colMuscle(c);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - r, y - r * 0.5);
  ctx.quadraticCurveTo(x - r * 1.15, y + r * 1.1, x, y + r);
  ctx.quadraticCurveTo(x + r * 1.15, y + r * 1.05, x + r, y - r * 0.55);
  ctx.quadraticCurveTo(x, y - r * 0.95, x - r, y - r * 0.5);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ctx.save();
  ctx.translate(0, 3);
  ctx.beginPath();
  ctx.moveTo(x - r, y - r * 0.5);
  ctx.quadraticCurveTo(x - r * 1.15, y + r * 1.1, x, y + r);
  ctx.quadraticCurveTo(x + r * 1.15, y + r * 1.05, x + r, y - r * 0.55);
  ctx.quadraticCurveTo(x, y - r * 0.95, x - r, y - r * 0.5);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
  ellipse(ctx, x - r * 0.32, y - r * 0.1, r * 0.2, r * 0.1, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.restore();
}

function drawSmallGut(ctx, c, t, hot) {
  const { x, y } = CHAIN.small;
  const col = hot ? c.warning : colEpi(c);
  ctx.save();
  ctx.strokeStyle = darken(col, 0.32);
  ctx.lineWidth = 21;
  ctx.lineCap = 'round';
  const path = () => {
    ctx.beginPath();
    for (let i = 0; i <= 44; i++) {
      const u = i / 44;
      const px = x - 40 + u * 80;
      const py = y + Math.sin(u * Math.PI * 2) * 27;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
  };
  path();
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 16;
  ctx.stroke();
  // the folds that make the surface area
  ctx.strokeStyle = alpha(darken(col, 0.3), 0.75);
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9;
    const px = x - 40 + u * 80;
    const py = y + Math.sin(u * Math.PI * 2) * 27;
    ctx.beginPath();
    ctx.moveTo(px - 4, py - 7);
    ctx.lineTo(px + 4, py + 7);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLargeGut(ctx, c, t, hot) {
  const { x, y } = CHAIN.large;
  const col = hot ? c.warning : colBlood(c);
  ctx.save();
  ctx.strokeStyle = darken(col, 0.32);
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x - 30, y + 44);
    ctx.lineTo(x - 36, y - 4);
    ctx.quadraticCurveTo(x - 30, y - 48, x, y - 48);
    ctx.quadraticCurveTo(x + 30, y - 48, x + 36, y - 4);
    ctx.lineTo(x + 30, y + 38);
  };
  path();
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 18;
  path();
  ctx.stroke();
  ctx.restore();
}

/**
 * The torso the organs are assembled into: a body with a head, a face and two
 * arms, drawn behind the chain so the organs read as being inside somebody.
 */
export function drawTorso(ctx, c, t, o = {}) {
  const { x, y, rx, ry, head } = TORSO;
  const breath = 1 + 0.012 * Math.sin(t * 1.5);
  const skin = mix(c.s2, c.bgSurface, 0.3);
  ctx.save();
  // arms first, so they sit behind the body
  ctx.strokeStyle = darken(skin, 0.16);
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sgn * rx * 0.88, y - ry * 0.1);
    ctx.quadraticCurveTo(x + sgn * rx * 1.14, y + ry * 0.24, x + sgn * rx * 0.98, y + ry * 0.56);
    ctx.stroke();
  }
  // neck
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.moveTo(x - rx * 0.42, y - ry * 0.72);
  ctx.lineTo(head.x + head.r * 0.5, head.y + head.r * 0.7);
  ctx.stroke();
  // body: cushion, then fill, then one highlight
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 7, rx, ry * breath, 0, 0, TAU);
  ctx.fillStyle = darken(skin, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry * breath, 0, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  ellipse(ctx, x - rx * 0.3, y - ry * 0.46, rx * 0.24, ry * 0.1, -0.35);
  ctx.fillStyle = lighten(skin, 0.4);
  ctx.fill();
  // the belly: a lighter field so the organs read against it
  ctx.beginPath();
  ctx.ellipse(x + 6, y + ry * 0.12, rx * 0.74, ry * 0.62, 0, 0, TAU);
  ctx.fillStyle = lighten(skin, 0.24);
  ctx.fill();
  ctx.strokeStyle = alpha(darken(skin, 0.3), 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  // two ribs, so the body reads as a body and not a balloon
  ctx.strokeStyle = alpha(darken(skin, 0.3), 0.4);
  ctx.beginPath();
  for (const k of [0, 1]) {
    ctx.moveTo(x - rx * 0.52, y - ry * 0.3 + k * 16);
    ctx.quadraticCurveTo(x - rx * 0.2, y - ry * 0.34 + k * 18, x + rx * 0.06, y - ry * 0.24 + k * 16);
  }
  ctx.stroke();
  // the head
  ctx.beginPath();
  ctx.arc(head.x + 4, head.y + 5, head.r, 0, TAU);
  ctx.fillStyle = darken(skin, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(head.x, head.y, head.r, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  ellipse(ctx, head.x - head.r * 0.3, head.y - head.r * 0.42, head.r * 0.2, head.r * 0.1, -0.4);
  ctx.fillStyle = lighten(skin, 0.45);
  ctx.fill();
  const mood = o.mood ?? 'ok';
  for (const sgn of [-1, 1]) {
    ellipse(ctx, head.x + sgn * head.r * 0.34, head.y - head.r * 0.1, 9, 10.5);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ellipse(ctx, head.x + sgn * head.r * 0.34 + 2, head.y - head.r * 0.1 + 2, 3.6, 4);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  ctx.strokeStyle = darken(skin, 0.45);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'sad') ctx.arc(head.x, head.y + head.r * 0.42, 9, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === 'happy') ctx.arc(head.x, head.y + head.r * 0.2, 11, 0.15 * Math.PI, 0.85 * Math.PI);
  else { ctx.moveTo(head.x - 8, head.y + head.r * 0.32); ctx.lineTo(head.x + 8, head.y + head.r * 0.32); }
  ctx.stroke();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, head.x + sgn * head.r * 0.55, head.y + head.r * 0.16, 8, 5);
    ctx.fillStyle = alpha(lighten(c.s4, 0.2), 0.35);
    ctx.fill();
  }
  ctx.restore();
}

/** The backdrop every view in this lesson stands on. */
export function drawBench(ctx, c) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 20, W - 20, 486);
}

export { W, H, pill, popAt, rr, font, mix, alpha, lighten, darken, drawCard, drawMark as mark, clamp01, lerp };
