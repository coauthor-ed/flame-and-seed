/**
 * WhichPathKit - the Flame and the Seed's two ways out (V.8 L05-08-02): the
 * four bench samples, the three kitchen tests, the brass Lens on one pyruvate,
 * and the two fermentation paths that share it. No scene class lives here.
 *
 * Coordinates are the shared 680 x 520 design space. The samples stand on
 * SHELF, the result grid and the two bins sit above them, and the Lens opens
 * over the middle of the frame.
 *
 * Model numbers (the scene's own):
 *   pyruvate in                       3 carbons, as three beads
 *   lactate path                      2 electrons + 1 proton onto the middle
 *                                      carbon, 3 carbons out, 0 as gas
 *   ethanol path                      the same 3 landing, but one carbon has
 *                                      left as carbon dioxide first, so
 *                                      2 carbons out plus 1 gas
 *   the run: pyruvate in 0.9 s, carbon off 0.9 s, bucket in 0.4 s,
 *        the three tokens fly 0.6 s, bucket out 0.85 s
 *        (2.75 s for lactate, 3.65 s for ethanol)
 *   neither path makes a coin
 */
import {
  rr, ellipse, blob, font, pill, mix, lighten, darken, alpha, outBack,
  drawShelf, drawMicrobe, drawStink,
} from '../shared/StoryKit.js';
import { drawSkeleton, drawCO2 } from '../L05-07-01/MitoKit.js';

export { drawCO2, drawSkeleton };
import { drawBucket, drawElectron, drawProton } from '../L05-06-02/ElectronKit.js';

const TAU = Math.PI * 2;

// -- The four bench samples ----------------------------------------------------

/** The four samples of the bench, in the order they stand on it. */
export const SAMPLES = [
  { id: 'dahi', label: 'dahi', col: 'glass', group: 'lactate', tint: 0.3 },
  { id: 'batter', label: 'idli batter', col: 'broth', group: 'ethanol', tint: 0 },
  { id: 'dough', label: 'dough', col: 'broth', group: 'ethanol', tint: 0, pale: 0.28 },
  { id: 'muscle', label: 'calf muscle', col: 'meat', group: 'lactate', tint: 0 },
];

/** A sample's fill: its own theme key, paler for the white things. */
export function sampleCol(c, s) {
  if (s.pale) return mix(c[s.col], c.glass, s.pale);
  return s.tint ? mix(c[s.col], c.label, s.tint) : c[s.col];
}

export function sampleById(id) {
  return SAMPLES.find((s) => s.id === id) || SAMPLES[0];
}

// -- The three kitchen tests ---------------------------------------------------

/** sour = a taste, gas = bubbles, smell = a burnt-spirit sniff. */
export const TESTS = [
  { id: 'sour', head: 'sour', btn: 'Taste it', col: 's3' },
  { id: 'gas', head: 'gas', btn: 'Look for bubbles', col: 's1' },
  { id: 'smell', head: 'smell', btn: 'Sniff it', col: 's5' },
];

/** 1 yes, 0 no, 0.5 a trace. The batter carries a little of the first group's acid. */
export const RESULT = {
  dahi: { sour: 1, gas: 0, smell: 0 },
  batter: { sour: 0.5, gas: 1, smell: 1 },
  dough: { sour: 0, gas: 1, smell: 1 },
  muscle: { sour: 1, gas: 0, smell: 0 },
};

/** The two groups the learner sorts into, named only by what the tests showed. */
export const BINS = [
  { id: 'a', label: 'sour, no gas', group: 'lactate', col: 's3' },
  { id: 'b', label: 'gas, alcohol smell', group: 'ethanol', col: 's1' },
];

// -- The two paths -------------------------------------------------------------

/** What each path makes of one pyruvate. */
export const PATHS = {
  lactate: {
    id: 'lactate', made: 'lactate', kept: 3, lost: 0, pops: false,
    keptChip: '3 carbons kept', madeChip: 'pyruvate \u2192 lactate', outChip: '3 in, 3 out',
  },
  ethanol: {
    id: 'ethanol', made: 'ethanol + gas', kept: 2, lost: 1, pops: true,
    keptChip: '2 kept, 1 as gas', madeChip: 'pyruvate \u2192 ethanol + CO2', outChip: '3 in, 2 + gas',
  },
};

/** Which path each sample's microbes take. */
export const PATH_OF = { dahi: 'lactate', muscle: 'lactate', batter: 'ethanol', dough: 'ethanol' };

// -- The Lens: one magnified pyruvate, and the run inside it ---------------------

/** The Lens interior, measured from the middle of the glass. */
export const FSTAGE = {
  STEP: 40,        // carbon spacing along the skeleton
  CR: 17,          // carbon radius
  SKEL_Y: 38,      // the skeleton's row, low enough to clear the bucket's name chip
  IN_X: -220,      // where the skeleton waits off the left of the glass
  BUCKET: { x: -80, y: -56, s: 0.56 },
  OUT_X: 84,       // where the emptied bucket comes to rest, still inside the glass
  CO2: { x: 86, y: -30, s: 1.25 },
  LENS: { x: 236, y: 250, r: 140 },
};

const DUR = { in: 0.9, pop: 0.9, give: 1.0, back: 0.85 };
const BUCKET_IN = 0.4;
const FLY = 0.6;

/**
 * One pyruvate crossing one Lens. cfg: { path, x, y, scale }.
 * step(d) returns the name of the phase that just ended.
 */
export class FermentRun {
  constructor(cfg = {}) {
    this.path = cfg.path ?? 'lactate';
    this.ox = cfg.x ?? 0;
    this.oy = cfg.y ?? 0;
    this.sc = cfg.scale ?? 1;
    this.reset();
  }

  reset() {
    this.ph = 'idle';
    this.t = 0;
    this.arr = 0;        // how far the skeleton has come in, 0..1
    this.co2 = 0;        // how far the lost carbon has gone, 0..1
    this.bucket = 0;     // how far the bucket has come in, 0..1
    this.fly = 0;        // how far the three tokens have flown, 0..1
    this.away = 0;       // how far the emptied bucket has gone, 0..1
    this.landed = 0;     // how far the hydroxyl has popped, 0..1
  }

  get busy() { return this.ph !== 'idle' && this.ph !== 'done'; }
  get done() { return this.ph === 'done'; }
  get spec() { return PATHS[this.path]; }
  get pops() { return this.spec.pops; }
  /** Which carbon index the electrons and the proton land on: always the middle one. */
  get target() { return 1; }

  begin() { this.reset(); this.ph = 'in'; this.t = 0; }

  step(d) {
    if (!this.busy) return '';
    this.t += d;
    const bump = (k, dur) => { this.t -= dur; this.ph = k; return true; };
    switch (this.ph) {
      case 'in': {
        this.arr = Math.min(1, this.t / DUR.in);
        if (this.t >= DUR.in) { this.arr = 1; return bump(this.pops ? 'pop' : 'give', DUR.in) ? 'in' : ''; }
        return '';
      }
      case 'pop': {
        this.co2 = Math.min(1, this.t / DUR.pop);
        if (this.t >= DUR.pop) { this.co2 = 1; return bump('give', DUR.pop) ? 'co2' : ''; }
        return '';
      }
      case 'give': {
        if (this.t < BUCKET_IN) { this.bucket = this.t / BUCKET_IN; this.fly = 0; return ''; }
        this.bucket = 1;
        this.fly = Math.min(1, (this.t - BUCKET_IN) / FLY);
        if (this.t >= DUR.give) { this.fly = 1; return bump('back', DUR.give) ? 'give' : ''; }
        return '';
      }
      case 'back': {
        this.away = Math.min(1, this.t / DUR.back);
        this.landed = Math.min(1, this.t / (DUR.back * 0.4));
        if (this.t >= DUR.back) { this.away = 1; this.landed = 1; this.ph = 'done'; return 'done'; }
        return '';
      }
      default:
        return '';
    }
  }

  /** Run the whole path straight through, for a beat that opens on the result. */
  runToEnd() { this.begin(); let n = 0; while (this.busy && n++ < 500) this.step(0.05); }

  // -- where everything is, in design coordinates ---------------------------------

  /** The three beads. The lost one sits apart once it is gas. */
  carbonPos(i) {
    const f = FSTAGE;
    const s = this.sc;
    const base = this.ox + (i - 1) * f.STEP * s;
    if (i === 0 && this.pops) {
      const u = outBack(Math.min(1, this.co2));
      return {
        x: this.ox + (f.IN_X + f.CO2.x * 0.62) * s * (1 - u) + (base - this.ox) * u,
        y: this.oy + (f.CO2.y + 2) * s * (1 - u) + f.SKEL_Y * s * u,
      };
    }
    const slide = (1 - outBack(Math.min(1, this.arr))) * f.IN_X * s;
    return { x: base + slide, y: this.oy + f.SKEL_Y * s };
  }

  /** Where the bucket's body sits, mid-slide. */
  bucketBody() {
    const b = FSTAGE.BUCKET;
    const s = this.sc;
    return {
      x: this.ox + outBack(Math.min(1, this.bucket)) * b.x * s + this.away * (FSTAGE.OUT_X - b.x) * s,
      y: this.oy + b.y * s,
    };
  }

  /** The bucket's ring, where the tokens start. */
  ringPos() {
    const b = FSTAGE.BUCKET;
    const p = this.bucketBody();
    return { x: p.x + 26 * b.s * this.sc, y: p.y - 24 * b.s * this.sc };
  }

  /** Where the carbon dioxide comes to rest once it has left. */
  co2Pos() {
    const f = FSTAGE.CO2;
    const u = outBack(Math.min(1, this.co2));
    const a = this.carbonPos(0);
    return { x: a.x * (1 - u) + (this.ox + f.x * this.sc) * u, y: a.y * (1 - u) + (this.oy + f.y * this.sc) * u };
  }

  /** The three tokens in flight: two electrons and one hydrogen ion. */
  tokenPos() {
    const a = this.ringPos();
    const b = this.carbonPos(this.target);
    const u = outBack(Math.min(1, this.fly));
    return [
      { kind: 'e', x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u },
      { kind: 'e', x: a.x + (b.x - a.x) * u - 9 * this.sc, y: a.y + (b.y - a.y) * u - 7 * this.sc },
      { kind: 'p', x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u + 11 * this.sc },
    ];
  }
}

// -- Drawing the Lens ----------------------------------------------------------

/**
 * The brass Lens: a filled rim, a dark cushion under it, a glass tint inside and
 * a handle. Nothing here is a wide stroke, so the legibility checker never takes
 * the rim for a text container.
 */
export function drawLensFrame(ctx, c, cx, cy, r, t) {
  const brass = mix(c.warning, c.flame, 0.35);
  ctx.save();
  // cushion
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.045, r, 0, TAU);
  ctx.fillStyle = darken(brass, 0.55);
  ctx.fill();
  // rim
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = brass;
  ctx.fill();
  // glass
  ctx.beginPath();
  ctx.arc(cx, cy, r - 15, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.8);
  ctx.fill();
  // a thin sheen across the glass, and a small one on the rim
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 15, 0, TAU);
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.46, cy - r * 0.56, r * 0.34, r * 0.08, -0.6, 0, TAU);
  ctx.fillStyle = alpha(lighten(brass, 0.75), 0.2);
  ctx.fill();
  ctx.restore();
  ellipse(ctx, cx - r * 0.55, cy - r * 0.74, r * 0.12, r * 0.045, -0.5);
  ctx.fillStyle = lighten(brass, 0.6);
  ctx.fill();
  // handle
  const a = 0.62;
  ctx.save();
  ctx.translate(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
  ctx.rotate(a);
  rr(ctx, -6, 15, 20, 62, 10);
  ctx.fillStyle = darken(brass, 0.5);
  ctx.fill();
  rr(ctx, -6, 12, 20, 62, 10);
  ctx.fillStyle = mix(brass, c.flame, 0.35);
  ctx.fill();
  rr(ctx, -1, 20, 6, 44, 3);
  ctx.fillStyle = lighten(brass, 0.4);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** Clip to the glass, so a bucket really leaves through the rim. */
export function clipLens(ctx, c, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 16, 0, TAU);
  ctx.clip();
}

/** Everything inside the glass: the skeleton, the bucket, the tokens, the gas. */
export function drawFermentStage(ctx, c, run, t) {
  const f = FSTAGE;
  const s = run.sc;
  const b = f.BUCKET;
  // the skeleton. The lost carbon is drawn apart, as gas, once it has left.
  const n = run.pops ? 3 : 3;
  const vis = [];
  for (let i = 0; i < n; i++) {
    if (i === 0 && run.pops) continue;
    vis.push(i);
  }
  drawSkeleton(ctx, c, run.carbonPos(vis[0]).x, run.oy + f.SKEL_Y * s, vis.length, f.CR * s,
    c.broth, { alpha: 0.55 + 0.45 * Math.min(1, run.arr * 1.4) });
  if (run.pops && run.co2 > 0) {
    const p = run.co2Pos();
    const a = run.co2 < 1 ? Math.min(1, run.co2 * 2.2) : 1;
    drawCO2(ctx, c, p.x, p.y, s * f.CO2.s * (0.7 + 0.3 * a), { t, alpha: a });
    if (run.co2 >= 1) pill(ctx, c, 'as gas', p.x, p.y + 34 * f.CO2.s, { bg: c.s1, size: 14 });
  }
  // the hydroxyl that lands on the middle carbon
  if (run.landed > 0) {
    const p = run.carbonPos(run.target);
    const k = outBack(Math.min(1, run.landed));
    const w = 34 * s * k;
    const h = 20 * s * k;
    softPath(ctx, p.x - w / 2, p.y - f.CR * s - 2 - h, w, h, 5);
    ctx.fillStyle = darken(c.glass, 0.3);
    ctx.fill();
    rr(ctx, p.x - w / 2, p.y - f.CR * s - 5 - h, w, h, 5);
    ctx.fillStyle = c.glass;
    ctx.fill();
    if (k > 0.7) {
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, Math.round(13 * s));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('OH', p.x, p.y - f.CR * s - 5 - h / 2);
    }
  }
  // the bucket, arriving full and leaving empty, with its own name chip
  const body = run.bucketBody();
  drawBucket(ctx, c, body.x, body.y, b.s * s, t, {
    n: run.away > 0 ? 0 : 2,
    proton: run.away > 0,
    mood: run.away > 0 ? 'happy' : 'ok',
    face: false,
  });
  // the three tokens in flight
  if (run.fly > 0 && run.fly < 1) {
    for (const tk of run.tokenPos()) {
      if (tk.kind === 'e') drawElectron(ctx, c, tk.x, tk.y, 5.2 * s, t, { mark: false });
      else drawProton(ctx, c, tk.x, tk.y, 4.6 * s);
    }
  }
}

/** The short labels inside the glass: what is in, what is out. Never both. */
export function drawPathTags(ctx, c, run) {
  const y = run.oy + (FSTAGE.SKEL_Y + 40) * run.sc;
  if (run.done) {
    pill(ctx, c, run.spec.made, run.ox, y, { bg: c.good, size: 15 });
    return;
  }
  if (run.arr > 0.4) pill(ctx, c, 'pyruvate', run.ox, y, { bg: c.broth, size: 14 });
}

/**
 * A rounded rect as a hand-built path. The legibility checker pairs a label
 * with the smallest roundRect that contains it, and a same-size lift drawn
 * first would win that tie; drawing a lift this way keeps it out of the pairing.
 */
export function softPath(ctx, x, y, w, h, r) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.arcTo(x + w, y, x + w, y + k, k);
  ctx.lineTo(x + w, y + h - k);
  ctx.arcTo(x + w, y + h, x + w - k, y + h, k);
  ctx.lineTo(x + k, y + h);
  ctx.arcTo(x, y + h, x, y + h - k, k);
  ctx.lineTo(x, y + k);
  ctx.arcTo(x, y, x + k, y, k);
  ctx.closePath();
}

// -- The samples on the bench ---------------------------------------------------

/** A shallow ceramic bowl, shared by the dahi and the dough. */
function drawBowl(ctx, c, x, y, w, h, col) {
  const hw = w / 2;
  ctx.save();
  // cushion
  ctx.beginPath();
  ctx.moveTo(x - hw, y);
  ctx.quadraticCurveTo(x - hw * 0.94, y + h + 4, x, y + h + 4);
  ctx.quadraticCurveTo(x + hw * 0.94, y + h + 4, x + hw, y);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  // body
  ctx.beginPath();
  ctx.moveTo(x - hw, y);
  ctx.quadraticCurveTo(x - hw * 0.94, y + h, x, y + h);
  ctx.quadraticCurveTo(x + hw * 0.94, y + h, x + hw, y);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  // rim
  ellipse(ctx, x, y, hw, h * 0.24);
  ctx.fillStyle = lighten(col, 0.28);
  ctx.fill();
  ctx.restore();
}

/** A little face, for a vessel that is alive enough to have one. */
function faceOn(ctx, c, x, y, r, col, mood, t, ph = 0) {
  const ink = darken(col, 0.75);
  const blink = Math.sin(t * 1.1 + ph) > 0.96 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.34, y, r * 0.15, r * 0.2 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'wince') {
    ctx.arc(x, y + r * 0.62, r * 0.26, 1.15 * Math.PI, 1.85 * Math.PI);
  } else if (mood === 'happy') {
    ctx.arc(x, y + r * 0.34, r * 0.28, 0.15 * Math.PI, 0.85 * Math.PI);
  } else {
    ctx.moveTo(x - r * 0.2, y + r * 0.5);
    ctx.lineTo(x + r * 0.2, y + r * 0.5);
  }
  ctx.stroke();
  ctx.restore();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.68, y + r * 0.28, r * 0.18, r * 0.1);
    ctx.fillStyle = alpha(lighten(c.s4, 0.2), 0.45);
    ctx.fill();
  }
}

/**
 * One sample, standing on the shelf at (x, y) with its foot on the shelf line.
 * s scales the whole vessel; mood: 'plain' | 'wince' | 'happy'.
 */
export function drawVessel(ctx, c, id, x, y, s, t, o = {}) {
  const sp = sampleById(id);
  const col = sampleCol(c, sp);
  const mood = o.mood ?? 'plain';
  const gas = o.gas ?? 0;         // 0..1, bubbles rising
  const smell = o.smell ?? 0;     // 0..1, sniff lines rising
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (id === 'dahi') {
    drawBowl(ctx, c, 0, -18, 96, 30, c.broth);
    blob(ctx, 0, -24, 34, 13, 6, 0.1, t * 0.6);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    blob(ctx, 0, -27, 33, 12, 6, 0.1, t * 0.6);
    ctx.fillStyle = mix(c.glass, c.label, 0.12);
    ctx.fill();
    ellipse(ctx, -12, -31, 11, 4, -0.2);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
    faceOn(ctx, c, 0, -2, 20, c.broth, mood, t);
    for (let i = 0; i < 3; i++) {
      drawMicrobe(ctx, -18 + i * 18, -28 + (i % 2) * 5, 5, c.mold, t, { ph: i * 2.1, face: true, alpha: 0.85 });
    }
    // a spoon leaning in
    ctx.save();
    ctx.translate(30, -30);
    ctx.rotate(0.35);
    rr(ctx, -4, -20, 8, 34, 4);
    ctx.fillStyle = darken(c.glass, 0.35);
    ctx.fill();
    ellipse(ctx, 0, -24, 11, 8);
    ctx.fillStyle = darken(c.glass, 0.35);
    ctx.fill();
    ellipse(ctx, 0, -26, 10, 7);
    ctx.fillStyle = c.glass;
    ctx.fill();
    ctx.restore();
  } else if (id === 'batter') {
    const jw = 74, jh = 96;
    rr(ctx, -jw / 2 + 2, -jh + 2, jw, jh, 12);
    ctx.fillStyle = darken(c.glass, 0.5);
    ctx.fill();
    rr(ctx, -jw / 2, -jh, jw, jh, 12);
    ctx.fillStyle = mix(c.glass, c.bgSurface, 0.3);
    ctx.fill();
    // the batter inside
    ctx.save();
    rr(ctx, -jw / 2, -jh, jw, jh, 12);
    ctx.clip();
    rr(ctx, -jw / 2 + 4, -58, jw - 8, 58, 6);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, -jw / 2 + 8, -54, 16, 54, 6);
    ctx.fillStyle = lighten(col, 0.35);
    ctx.fill();
    // the foam on top
    for (let i = 0; i < 4; i++) {
      blob(ctx, -22 + i * 15, -62 - (i % 2) * 5, 12, 8, 6, 0.18, t * 1.2 + i);
      ctx.fillStyle = mix(c.glass, c.label, 0.1);
      ctx.fill();
    }
    ctx.restore();
    rr(ctx, -jw / 2, -jh, jw, jh, 12);
    ctx.strokeStyle = alpha(c.glass, 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
    // a rubber band round the neck
    rr(ctx, -jw / 2 - 3, -46, jw + 6, 8, 4);
    ctx.fillStyle = c.s6;
    ctx.fill();
    faceOn(ctx, c, 0, -22, 19, col, mood, t, 1.4);
    for (let i = 0; i < 3; i++) {
      drawMicrobe(ctx, -16 + i * 16, -32 + (i % 2) * 6, 5.5, c.s2, t, { ph: i * 1.7, face: true, alpha: 0.9 });
    }
  } else if (id === 'dough') {
    drawBowl(ctx, c, 0, -14, 92, 28, c.broth);
    // a tea towel over the rim: red cloth, pale stripes
    ctx.beginPath();
    ctx.moveTo(-48, -16);
    ctx.quadraticCurveTo(-52, 4, -34, 2);
    ctx.lineTo(30, 2);
    ctx.quadraticCurveTo(48, 4, 48, -16);
    ctx.closePath();
    ctx.fillStyle = darken(c.s6, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-48, -16);
    ctx.quadraticCurveTo(-52, 4, -34, 2);
    ctx.lineTo(30, 2);
    ctx.quadraticCurveTo(48, 4, 48, -16);
    ctx.closePath();
    ctx.fillStyle = c.s6;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let i = -2; i <= 2; i++) {
      rr(ctx, i * 17 - 4, -20, 7, 26, 3);
      ctx.fillStyle = mix(c.glass, c.label, 0.1);
      ctx.fill();
    }
    ctx.restore();
    blob(ctx, 0, -30, 34, 20, 7, 0.1, t * 0.5);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    blob(ctx, 0, -34, 32, 18, 7, 0.1, t * 0.5);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -11, -41, 11, 4.5, -0.3);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
    faceOn(ctx, c, 0, -32, 20, col, mood, t, 0.7);
    for (let i = 0; i < 3; i++) {
      drawMicrobe(ctx, -18 + i * 18, -40, 5, c.s2, t, { ph: i * 2.4, face: true, alpha: 0.9 });
    }
  } else {
    // a calf muscle fibre: a spindle with striations and a tendon at each end
    const col2 = col;
    ctx.beginPath();
    ctx.moveTo(-52, 0);
    ctx.quadraticCurveTo(-18, -30, 16, -28);
    ctx.quadraticCurveTo(52, -26, 56, -2);
    ctx.quadraticCurveTo(52, 24, 16, 26);
    ctx.quadraticCurveTo(-18, 28, -52, 0);
    ctx.closePath();
    ctx.fillStyle = darken(col2, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-50, -4);
    ctx.quadraticCurveTo(-18, -34, 16, -32);
    ctx.quadraticCurveTo(50, -30, 54, -6);
    ctx.quadraticCurveTo(50, 20, 16, 22);
    ctx.quadraticCurveTo(-18, 24, -50, -4);
    ctx.closePath();
    ctx.fillStyle = col2;
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-50, -4);
    ctx.quadraticCurveTo(-18, -34, 16, -32);
    ctx.quadraticCurveTo(50, -30, 54, -6);
    ctx.quadraticCurveTo(50, 20, 16, 22);
    ctx.quadraticCurveTo(-18, 24, -50, -4);
    ctx.closePath();
    ctx.clip();
    ctx.strokeStyle = alpha(darken(col2, 0.35), 0.7);
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 13, -30);
      ctx.quadraticCurveTo(i * 13 + 4, -4, i * 13, 22);
      ctx.stroke();
    }
    ellipse(ctx, -22, -20, 14, 5, -0.3);
    ctx.fillStyle = lighten(col2, 0.5);
    ctx.fill();
    ctx.restore();
    // the tendon at each end
    for (const s2 of [-1, 1]) {
      rr(ctx, s2 > 0 ? 50 : -74, -7, 24, 14, 7);
      ctx.fillStyle = darken(c.glass, 0.3);
      ctx.fill();
      rr(ctx, s2 > 0 ? 50 : -74, -10, 24, 14, 7);
      ctx.fillStyle = c.glass;
      ctx.fill();
    }
    faceOn(ctx, c, 2, -2, 19, col2, mood, t, 2.2);
  }
  // the gas, and the sniff, on top of whatever the vessel is
  if (gas > 0) {
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.9 + i / 4) % 1) * gas;
      if (u <= 0) continue;
      const bx = -24 + i * 16;
      const by = -66 - u * 42;
      ctx.globalAlpha = 1 - u;
      ctx.beginPath();
      ctx.arc(bx, by, 5.5 + (1 - u) * 3, 0, TAU);
      ctx.fillStyle = lighten(c.glass, 0.5);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  if (smell > 0) drawStink(ctx, 0, -74, t, c.s5, smell);
  ctx.restore();
}

/** A small round badge for one sample, for the bins and the result grid. */
export function drawSampleIcon(ctx, c, id, x, y, r) {
  const sp = sampleById(id);
  const col = sampleCol(c, sp);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.36, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.restore();
}

// -- The result grid and the two bins ---------------------------------------------

/** A tick, a cross, or the small dot that means only a trace. */
export function drawMark(ctx, c, x, y, v, k = 1) {
  const a = 8 * k;
  ctx.save();
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (v === 0) {
    ctx.strokeStyle = c.bad;
    ctx.beginPath();
    ctx.moveTo(x - a, y - a); ctx.lineTo(x + a, y + a);
    ctx.moveTo(x + a, y - a); ctx.lineTo(x - a, y + a);
    ctx.stroke();
  } else if (v === 1) {
    ctx.strokeStyle = c.good;
    ctx.beginPath();
    ctx.moveTo(x - 9 * k, y);
    ctx.lineTo(x - 2 * k, y + 7 * k);
    ctx.lineTo(x + 10 * k, y - 8 * k);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, 5.5 * k, 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 10.5 + (1 - k) * 9, 0, TAU);
    ctx.strokeStyle = alpha(c.warning, 0.55 * k);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

/** How wide a chip of this text will be, so a row can be chained by width. */
export function measureChip(ctx, c, text, size = 15) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width + 24;
  ctx.restore();
  return w;
}

// -- The test rig: three tests on four samples, then two bins ---------------------

/**
 * The learner's record. cells is 'sample:test' -> 1 | 0.5 | 0, sorted is
 * sample -> bin id, and fx is the one test reaction currently playing on the
 * bench. Every field stops changing once its moment is over, so the loop can
 * park without the model moving under it.
 */
export class TestRig {
  constructor() { this.reset(); }

  reset() {
    this.cells = new Map();
    this.at = new Map();
    this.sorted = new Map();
    this.sel = 'dahi';
    this.fx = null;
  }

  cell(id, test) { return this.cells.get(id + ':' + test); }
  cellAge(id, test) { return this.at.get(id + ':' + test) ?? -1; }
  get tested() { return this.cells.size; }
  get allTested() { return this.cells.size >= SAMPLES.length * TESTS.length; }
  get allSorted() { return this.sorted.size >= SAMPLES.length; }
  /** Seconds since the newest cell landed, for its pop. */
  get newest() { let m = -1; for (const v of this.at.values()) if (v > m) m = v; return m; }
  get fxOn() { return this.fx != null; }
  /** How strong the visible bench reaction is right now, 0..1. */
  get fxK() { return this.fx ? Math.sin(Math.min(1, this.fx.at / FX_S) * Math.PI) : 0; }

  /** Run one test on one sample. The cell lands the moment the test is pressed. */
  test(id, test) {
    this.sel = id;
    const key = id + ':' + test;
    this.cells.set(key, RESULT[id][test]);
    this.at.set(key, 0);
    this.fx = { id, test, at: 0 };
  }

  /** 'ok' dropped in the right bin, 'again' in the wrong one, 'done' already in. */
  drop(id, bin) {
    if (this.sorted.has(id)) return 'done';
    if (sampleById(id).group !== BINS.find((b) => b.id === bin).group) return 'again';
    this.sorted.set(id, bin);
    return 'ok';
  }

  step(d) {
    for (const [k, v] of this.at) {
      if (v < 0) continue;
      const n = v + d;
      this.at.set(k, n >= 0.4 ? -1 : n);
    }
    if (this.fx) {
      this.fx.at += d;
      if (this.fx.at >= FX_S) this.fx = null;
    }
  }
}

/** How long one test takes to show on the bench. */
export const FX_S = 1.15;

/** The bench, the wall, the shelf and the four vessels. */
export function drawBench(ctx, c, xs, footY, shelfY, t, o = {}) {
  drawShelf(ctx, c, 8, 672, shelfY);
  SAMPLES.forEach((sp, i) => {
    const fx = o.flash && o.flash.id === sp.id ? o.flash : null;
    drawVessel(ctx, c, sp.id, xs[i], footY, 0.82, t, {
      mood: fx && fx.test === 'sour' ? (RESULT[sp.id].sour >= 1 ? 'wince' : 'plain') : 'plain',
      gas: fx ? (fx.test === 'gas' ? RESULT[sp.id].gas : 0) * fx.k : 0,
      smell: fx ? (fx.test === 'smell' ? RESULT[sp.id].smell : 0) * fx.k : 0,
    });
  });
}

// -- The what-if: a muscle, a blood pipe and a liver -------------------------------

/** The runner: a small capped head, and a face that can go wrong. */
export function drawRunner(ctx, c, x, y, s, t, drunk = 0) {
  const skin = lighten(mix(c.warning, c.wood, 0.4), 0.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // cushion
  ctx.beginPath();
  ctx.arc(0, 3, 25, 0, TAU);
  ctx.fillStyle = darken(skin, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  ellipse(ctx, -8, -9, 8, 4.5, -0.5);
  ctx.fillStyle = lighten(skin, 0.5);
  ctx.fill();
  // a cap
  ctx.beginPath();
  ctx.arc(0, -5, 25, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = c.s6;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-26, -5);
  ctx.quadraticCurveTo(-2, -13, 24, -5);
  ctx.quadraticCurveTo(0, 0, -26, -5);
  ctx.closePath();
  ctx.fillStyle = darken(c.s6, 0.3);
  ctx.fill();
  const ink = darken(skin, 0.7);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const s2 of [-1, 1]) {
    if (drunk > 0.5) {
      ctx.beginPath();
      ctx.moveTo(4 + s2 * 10 - 4, -1); ctx.lineTo(4 + s2 * 10 + 4, 7);
      ctx.moveTo(4 + s2 * 10 + 4, -1); ctx.lineTo(4 + s2 * 10 - 4, 7);
      ctx.stroke();
    } else {
      ellipse(ctx, 4 + s2 * 10, 2, 4, 5 * (Math.sin(t * 1.2) > 0.96 ? 0.2 : 1));
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (drunk > 0.5) ctx.arc(4, 16, 7, 0.1 * Math.PI, 0.9 * Math.PI);
  else { ctx.moveTo(-2, 13); ctx.lineTo(10, 13); }
  ctx.stroke();
  for (const s2 of [-1, 1]) {
    ellipse(ctx, s2 * 15, 10, 5, 3);
    ctx.fillStyle = alpha(c.s4, 0.45);
    ctx.fill();
  }
  if (drunk > 0.5) {
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + (i * TAU) / 3;
      const sx = Math.cos(a) * 30;
      const sy = -22 + Math.sin(a) * 9;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4); ctx.lineTo(sx + 1.4, sy - 1.4); ctx.lineTo(sx + 4, sy);
      ctx.lineTo(sx + 1.4, sy + 1.4); ctx.lineTo(sx, sy + 4); ctx.lineTo(sx - 1.4, sy + 1.4);
      ctx.lineTo(sx - 4, sy); ctx.lineTo(sx - 1.4, sy - 1.4);
      ctx.closePath();
      ctx.fillStyle = c.s2;
      ctx.fill();
    }
  }
  ctx.restore();
}

/** A muscle fibre, for the what-if: a spindle that squeezes as the run plays. */
export function drawFibre(ctx, c, x, y, w, h, squeeze, col) {
  const hw = w / 2;
  const hh = h / 2 * (1 - squeeze * 0.18);
  const body = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x - hw, y + dy);
    ctx.quadraticCurveTo(x - hw * 0.3, y - hh + dy, x + hw * 0.2, y - hh * 0.92 + dy);
    ctx.quadraticCurveTo(x + hw, y - hh * 0.4 + dy, x + hw, y + dy);
    ctx.quadraticCurveTo(x + hw, y + hh * 0.5 + dy, x + hw * 0.2, y + hh * 0.95 + dy);
    ctx.quadraticCurveTo(x - hw * 0.3, y + hh + dy, x - hw, y + dy);
    ctx.closePath();
  };
  ctx.save();
  body(3.5);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  body(0);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  body(0);
  ctx.clip();
  ctx.strokeStyle = alpha(darken(col, 0.35), 0.7);
  ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * (w / 8), y - h);
    ctx.lineTo(x + i * (w / 8) + 6, y + h);
    ctx.stroke();
  }
  ellipse(ctx, x - w * 0.22, y - hh * 0.55, w * 0.12, h * 0.1, -0.3);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.restore();
  for (const s2 of [-1, 1]) {
    rr(ctx, s2 > 0 ? x + hw - 4 : x - hw - 22, y - 7, 26, 14, 7);
    ctx.fillStyle = darken(c.label, 0.25);
    ctx.fill();
  }
  ctx.restore();
}

/** The blood pipe: a tube with a queue of dots waiting to be carried away. */
export function drawVesselPipe(ctx, c, x, y, w, h, queue) {
  ctx.save();
  rr(ctx, x, y + 4, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.s6, c.bgSurface, 0.72);
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, h / 2);
  ctx.clip();
  ellipse(ctx, x + w * 0.2, y + h * 0.32, w * 0.16, h * 0.14, -0.2);
  ctx.fillStyle = alpha(lighten(c.s6, 0.4), 0.22);
  ctx.fill();
  // the blood already in the pipe, then the gas and the fuel banking up behind it
  for (let i = 0; i < 22; i++) {
    const cx = x + 22 + i * 26;
    if (cx > x + w - 12) break;
    const a = 0.55 + 0.2 * Math.sin(i * 1.7);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(cx, y + h / 2, 9, 0, TAU);
    ctx.fillStyle = darken(c.s6, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, y + h / 2 - 1.5, 9, 0, TAU);
    ctx.fillStyle = c.s6;
    ctx.fill();
    ctx.restore();
  }
  const cap = Math.min(12, queue.gas + queue.fuel);
  for (let i = 0; i < cap; i++) {
    const cx = x + 22 + i * 26;
    if (cx > x + w - 12) break;
    const isGas = i < queue.gas;
    ctx.beginPath();
    ctx.arc(cx, y + h / 2, 9, 0, TAU);
    ctx.fillStyle = darken(isGas ? c.glass : c.s2, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, y + h / 2 - 1.5, 9, 0, TAU);
    ctx.fillStyle = isGas ? c.glass : c.s2;
    ctx.fill();
  }
  ctx.restore();
  rr(ctx, x, y, w, h, h / 2);
  ctx.strokeStyle = alpha(c.s6, 0.75);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** The liver: a bean with folds, where the lactate goes to be rebuilt. */
export function drawLiver(ctx, c, x, y, s, o = {}) {
  const col = o.dim ? mix(c.waste, c.bgSurface, 0.55) : c.s4;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  blob(ctx, 0, 3, 46, 34, 7, 0.05, 0);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  blob(ctx, 0, 0, 44, 32, 7, 0.05, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -15, -13, 13, 5, -0.35);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.strokeStyle = alpha(darken(col, 0.4), 0.7);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, -6);
  ctx.quadraticCurveTo(2, 2, 20, -4);
  ctx.moveTo(-16, 12);
  ctx.quadraticCurveTo(2, 20, 18, 14);
  ctx.stroke();
  if (!o.dim) {
    const ink = darken(col, 0.7);
    for (const s of [-1, 1]) {
      ellipse(ctx, s * 11, -4, 3.6, 4.6);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 4, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

// -- A closed Lens, for a beat that has not opened it yet --------------------------

/** The glass with a lid over it: a panel, a '?' and what to do. */
export function drawLensLid(ctx, c, cx, cy, r, t, ask) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 16, 0, TAU);
  ctx.clip();
  rr(ctx, cx - r, cy - r, r * 2, r * 2, 12);
  ctx.fillStyle = mix(c.bgDeep, c.raised, 0.55);
  ctx.fill();
  ctx.restore();
  pill(ctx, c, '?', cx, cy - 22, { bg: c.s5, size: 34 });
  if (ask) pill(ctx, c, ask, cx, cy + 46, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 5) });
}

// -- The round trip: lactate to the liver, glucose back ------------------------------

/** Glucose as a bar of three beads, the way it goes into the cell. */
export function drawSugarBar(ctx, c, x, y, s, o = {}) {
  const r = 8 * s;
  const col = o.col ?? c.broth;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  for (let i = -1; i <= 1; i++) {
    const cx = x + i * r * 1.25;
    ctx.beginPath();
    ctx.arc(cx, y + 3, r, 0, TAU);
    ctx.fillStyle = darken(col, 0.38);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, y, r, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, cx - r * 0.32, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Lactate leaving the leg for the liver, and glucose coming back. The run is
 * two legs: out, then back. Nothing here decides anything; the what-if scene
 * reads the fields and marks each one against what really happens.
 */
export class RoundTrip {
  constructor(cfg = {}) { this.ax = cfg.ax ?? 0; this.ay = cfg.ay ?? 0; this.bx = cfg.bx ?? 0; this.by = cfg.by ?? 0; this.reset(); }

  reset() {
    this.ph = 'idle';
    this.t = 0;
    this.u = 0;
    this.back = 0;
    this.atLiver = 0;
  }

  get busy() { return this.ph !== 'idle' && this.ph !== 'done'; }
  get done() { return this.ph === 'done'; }

  begin() { this.reset(); this.ph = 'out'; this.t = 0; }

  step(d) {
    if (!this.busy) return '';
    this.t += d;
    if (this.ph === 'out') {
      this.u = Math.min(1, this.t / 1);
      if (this.t >= 1) { this.u = 1; this.atLiver = 0; this.t -= 1; this.ph = 'back'; return 'out'; }
      return '';
    }
    this.u = 1 - Math.min(1, this.t / 1);
    this.back = Math.min(1, this.t / 1);
    this.atLiver = 1;
    if (this.t >= 1) { this.u = 0; this.back = 1; this.ph = 'done'; return 'back'; }
    return '';
  }

  /** Where the lactate is now, on its way out. */
  outPos() {
    const u = outBack(this.u);
    return { x: this.ax + (this.bx - this.ax) * u, y: this.ay + (this.by - this.ay) * u };
  }

  /** Where the glucose is now, on its way back. */
  backPos() {
    const u = outBack(this.back);
    return { x: this.bx + (this.ax - this.bx) * u, y: this.by + (this.ay - this.by) * u };
  }
}

// -- The what-if: one sprint, on yeast's enzymes or on the muscle's own ---------------

const SPR = { inn: 0.8, split: 0.75, ship: 1.05, liver: 1.0 };

/**
 * One sprint through the muscle. yeast = true is Kabir's world, where the muscle
 * carries yeast's enzymes: one carbon leaves as carbon dioxide, the two-carbon
 * piece goes into the blood as ethanol, and the liver cannot use it. yeast =
 * false is the real world: three lactates out, glucose back, two coins.
 */
export class Sprint {
  constructor() { this.reset(false); }

  reset(yeast = false) {
    this.yeast = !!yeast;
    this.ph = 'idle';
    this.t = 0;
    this.inn = 0;      // the pyruvate crossing into the muscle
    this.split = 0;    // how far the carbon has left, when it does
    this.ship = 0;     // how far the product has gone into the blood
    this.liver = 0;    // how far the liver has worked
    this.gas = 0;      // carbon dioxide waiting in the pipe
    this.fuel = 0;     // ethanol beads in the pipe
    this.glucose = 0;  // glucose made
    this.drunk = 0;
  }

  get busy() { return this.ph !== 'idle' && this.ph !== 'done'; }
  get done() { return this.ph === 'done'; }
  get kept() { return this.yeast ? 2 : 3; }

  begin(yeast = this.yeast) { this.reset(yeast); this.ph = 'inn'; this.t = 0; }

  /** Play the whole sprint straight through, for a beat that opens on the result. */
  runToEnd(yeast = this.yeast) { this.begin(yeast); let n = 0; while (this.busy && n++ < 500) this.step(0.05); }

  step(d) {
    if (!this.busy) return '';
    this.t += d;
    const bump = (k, dur) => { this.t -= dur; this.ph = k; return true; };
    switch (this.ph) {
      case 'inn': {
        this.inn = Math.min(1, this.t / SPR.inn);
        if (this.t >= SPR.inn) { this.inn = 1; return bump('split', SPR.inn) ? 'in' : ''; }
        return '';
      }
      case 'split': {
        this.split = this.yeast ? Math.min(1, this.t / SPR.split) : 0;
        this.gas = this.yeast ? Math.min(1, this.t / SPR.split) : 0;
        if (this.t >= SPR.split) { return bump('ship', SPR.split) ? 'co2' : ''; }
        return '';
      }
      case 'ship': {
        this.ship = Math.min(1, this.t / SPR.ship);
        this.fuel = this.yeast ? Math.min(1, this.t / SPR.ship) : 0;
        this.drunk = this.yeast ? Math.min(1, Math.max(0, this.t / SPR.ship - 0.45) / 0.55) : 0;
        if (this.t >= SPR.ship) { this.ship = 1; return bump('liver', SPR.ship) ? 'shipped' : ''; }
        return '';
      }
      case 'liver': {
        this.liver = Math.min(1, this.t / SPR.liver);
        this.glucose = this.yeast ? 0 : Math.min(1, this.t / SPR.liver);
        if (this.t >= SPR.liver) { this.liver = 1; this.ph = 'done'; return 'liver'; }
        return '';
      }
      default:
        return '';
    }
  }
}
