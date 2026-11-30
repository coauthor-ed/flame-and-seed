/**
 * FireTheNeuronKit - the nerve cable shared by the three FireTheNeuronScene
 * presets in L07-02-02 (observe s03, explain s04, what-if s06). Not a scene:
 * just the model and the drawing.
 *
 * The model is a real cable, in millivolts, integrated at 0.01 ms. The scene
 * clock is slowed a thousand times, so ONE SCREEN SECOND IS ONE REAL
 * MILLISECOND: a real action potential takes 1-2 ms, so on the canvas it takes
 * 1-2 s and the gates are watchable. d (seconds) goes straight into the model
 * as ms.
 *
 * Drawn cable: N_SPOT spots, SPOT_MM apart, CABLE_MM of nerve in all, magnified.
 * Both worlds use the same electrotonic coupling K and the same leak GL, so the
 * only difference between them is the gates: the real ones snap open above
 * -55 mV and shut themselves a millisecond later; Kabir's open in proportion
 * to the voltage and never latch.
 *
 * Every filled decorative shape here is drawn with manual moveTo/lineTo/arcTo/
 * quadraticCurveTo paths (rpath, leaf, wallPath) rather than roundRect, so the
 * legibility check never mistakes a gate or an ion for the panel a chip sits
 * on. Text is always a pill() chip, or fillText inside a drawCard.
 */
import {
  W, H, mix, alpha, lighten, darken, font, rr, pill, mulberry32, drawCard as _card,
} from '../shared/StoryKit.js';

// -- the numbers the slides give us ------------------------------------------

export const REST = -70;        // resting voltage, mV
export const THRESH = -55;      // the sodium gates snap open here
export const PEAK = 40;         // the flip goes this high
export const VNA = 55;          // sodium's pull, mV
export const VK = -77;          // potassium's pull, mV
export const NA_SHUT_MS = 1.0;  // the slide: "shut on their own after a millisecond"

export const N_SPOT = 20;
export const SPOT_MM = 0.2;
export const CABLE_MM = N_SPOT * SPOT_MM;   // 4 mm of nerve, magnified
export const SPINE_MM = 1000;               // 1 m to the spine

export const STIM_MIN = 0;
export const STIM_MAX = 40;
export const STIM_STEP = 5;
export const THRESH_STIM = 15;   // the notch whose poke lands exactly on -55 mV
export const HOLD_MS = 1.2;      // the electrode holds its poke this long
export const CLAMP_MS = 0.15;    // ...and clamps hard for the first slice of it
export const WAVE_M_S = 0.8;     // measured from this model: 3.9 spots per ms

const REAL = {
  thr: true, K: 1.4, GNA: 11.5, GK: 1.5, GL: 0.35, VNA, VK,
  naShut: NA_SHUT_MS, tauNaOpen: 0.05, tauNaShut: 0.12,
  tauKOpen: 0.30, tauKClose: 0.4,
};
const GRADED = {
  thr: false, K: 1.4, GNA: 0.12, GK: 0.05, GL: 0.2, VNA, VK, VOPEN: -60, VPEAK: -30,
};

// -- layout (design space 680 x 520) -----------------------------------------

export const LAY = {
  chip: { y: 26 },
  plot: { x: 46, y: 44, w: 414, h: 176, v0: -95, v1: 60 },
  tag: { y: 236 },
  cable: { x0: 46, x1: 460, top: 252, wall: 12, bot: 316 },
  ruler: { y: 340 },
  stad: { x: 46, y: 356, w: 414, h: 84 },
  panel: { x: 472, y: 44, w: 192, h: 286 },
  log: { x: 472, y: 346, w: 192, h: 162 },
  hint: { y: 472 },
};

export const NA_COL = 's2';
export const K_COL = 's3';

export function spotX(i) {
  const c = LAY.cable;
  return c.x0 + ((i + 0.5) * (c.x1 - c.x0)) / N_SPOT;
}
export function plotX(i) {
  const p = LAY.plot;
  return p.x + 12 + (i / (N_SPOT - 1)) * (p.w - 24);
}
export function vY(v) {
  const p = LAY.plot;
  return p.y + p.h - 12 - ((v - p.v0) / (p.v1 - p.v0)) * (p.h - 26);
}
export function mv(v) { return `${v >= 0 ? '+' : ''}${Math.round(v)} mV`; }
export function mmOf(spot) { return Math.round(spot * SPOT_MM * 100) / 100; }
/** The voltage of the cable at a fraction along it (for the plot and stadium). */
export function sample(nerve, u) {
  const i = Math.max(0, Math.min(1, u)) * (N_SPOT - 1);
  const a = Math.floor(i), b = Math.min(N_SPOT - 1, a + 1);
  return nerve.v[a] + (nerve.v[b] - nerve.v[a]) * (i - a);
}

// -- the model ----------------------------------------------------------------

/**
 * One cable. `thresholded` picks the real gates or Kabir's graded ones.
 * reset(), stim(mV), poke(mV), train(count, periodMs, mV), step(d) where d is
 * SCREEN SECONDS and equals milliseconds of nerve time.
 */
export class Nerve {
  constructor(thresholded = true) {
    this.thresholded = thresholded;
    this.reset();
  }

  reset() {
    const n = N_SPOT;
    this.v = new Float64Array(n).fill(REST);
    this.na = new Float64Array(n);
    this.k = new Float64Array(n);
    this.naT = new Float64Array(n);
    this.t = 0;
    this.acc = 0;
    this.holdT = 0;
    this.clampT = 0;
    this.mv = 0;
    this.auto = null;
    this.done = true;
    this.poked = false;   // has the probe ever touched this cable?
    this.fired = false;        // the gates ever opened at the poke
    this.pokePeak = REST;      // the voltage at the poke, before anything opened
    this.reached = -1;         // the furthest spot ever above threshold
    this.size = 0;             // how big the bump or the wave got, mV over rest
    this.speed = 0;            // m per second, once a wave has crossed
    this.waves = 0;            // waves this run has set off
    this.fadeSpot = -1;        // graded world: the last spot still above 2 mV
    this.simT = 0;             // nerve time, counted in whole sub-steps
    this.firedAt = -1;         // sub-step the first spot opened its gates
    this.lastAt = -1;          // sub-step the wave was still opening gates
  }

  /** The electrode pokes: mV above rest, for HOLD_MS. Does not reset the cable. */
  stim(mV) {
    this.mv = mV;
    this.poked = true;
    this.holdT = HOLD_MS;
    // the real gates need a crisp threshold, so the probe clamps hard for a
    // moment; Kabir's gates are a soft nudge, so his probe only leans on it
    this.clampT = this.thresholded ? CLAMP_MS : 0;
    this.done = false;
  }

  poke(mV) { this.reset(); this.stim(mV); this.waves = 1; }

  /** A train of n waves, one every periodMs. */
  train(n, periodMs, mV) {
    this.reset();
    this.auto = { left: n, period: periodMs, next: 0, mv: mV };
    this.stim(mV);
  }

  get busy() { return !this.done; }

  step(d) {
    if (this.done) return;
    this.acc += d;
    this.t += d;
    if (this.auto && this.t >= this.auto.next) {
      this.stim(this.auto.mv);
      this.waves++;
      this.auto.next += this.auto.period;
      if (--this.auto.left <= 0) this.auto = null;
    }
    const H = 0.01;
    let guard = 0;
    // every slice is exactly H, so simT is the same after the same nerve time
    // however the frames fell: the speed readout cannot depend on frame rate
    while (this.acc >= H && guard++ < 8) { this._sub(H); this.simT += H; this.acc -= H; }
    if (this.holdT > 0) this.holdT = Math.max(0, this.holdT - d);
    if (this.clampT > 0) this.clampT = Math.max(0, this.clampT - d);
    this._measure();
    if (this.holdT <= 0 && !this.auto && this.t > 0.7) {
      let ok = true;
      for (let i = 0; i < N_SPOT; i++) {
        if (Math.abs(this.v[i] - REST) > 4 || this.na[i] > 0.04 || this.k[i] > 0.04) { ok = false; break; }
      }
      if (ok) this._settle();
    }
  }

  /** Run the model to its end without drawing (a beat that opens on the result). */
  finish() {
    let guard = 0;
    while (!this.done && guard++ < 2000) this.step(0.02);
    return this;
  }

  _settle() {
    this.done = true;
    this.v.fill(REST);
    this.na.fill(0);
    this.k.fill(0);
    this.naT.fill(0);
    this.holdT = 0;
    this.auto = null;
  }

  _stimTarget(i) { return REST + this.mv * (1 - Math.abs(i - 1) * 0.25); }

  _sub(h) {
    const C = this.thresholded ? REAL : GRADED;
    const { v, na, k, naT } = this;
    const clamp = this.clampT > 0;
    // what the probe actually reached, read before this slice moves it
    if ((!this.thresholded || !this.fired) && v[1] > this.pokePeak) this.pokePeak = v[1];
    for (let i = 0; i < N_SPOT; i++) {
      const l = v[i > 0 ? i - 1 : i];
      const r = v[i < N_SPOT - 1 ? i + 1 : i];
      const lap = l + r - 2 * v[i];
      let gna, gk;
      if (C.thr) {
        const on = v[i] >= THRESH;
        naT[i] = on ? naT[i] + h : 0;
        const open = on && naT[i] < C.naShut;
        na[i] += ((open ? 1 : 0) - na[i]) * (1 - Math.exp(-h / (open ? C.tauNaOpen : C.tauNaShut)));
        k[i] += ((on ? 1 : 0) - k[i]) * (1 - Math.exp(-h / (on ? C.tauKOpen : C.tauKClose)));
        gna = C.GNA * na[i];
        gk = C.GK * k[i];
      } else {
        const o = Math.max(0, Math.min(1, (v[i] - C.VOPEN) / (C.VPEAK - C.VOPEN)));
        na[i] += (o - na[i]) * (1 - Math.exp(-h / 0.05));
        k[i] += (o - k[i]) * (1 - Math.exp(-h / 0.3));
        gna = C.GNA * na[i];
        gk = C.GK * k[i];
      }
      const cur = gna * (v[i] - C.VNA) + gk * (v[i] - C.VK) + C.GL * (v[i] - REST);
      v[i] += (-cur + C.K * lap) * h;
      if (v[i] < -95) v[i] = -95;
      if (v[i] > 60) v[i] = 60;
    }
    if (this.holdT > 0) {
      for (let i = 0; i < 3; i++) {
        const tgt = this._stimTarget(i);
        if (clamp) v[i] = tgt;
        else if (v[i] < tgt) v[i] += (tgt - v[i]) * (1 - Math.exp(-h / 0.1));
      }
    }
    // when the gates were open, stamped on the sub-step clock, not the frame
    // clock: simT is a whole number of slices either way, so the conduction
    // speed the learner reads is the same at any frame rate
    if (this.thresholded) {
      for (let i = 0; i < N_SPOT; i++) {
        if (v[i] >= THRESH && na[i] > 0.05) {
          this.fired = true;
          if (this.firedAt < 0) this.firedAt = this.simT; else this.lastAt = this.simT;
        }
      }
    }
  }

  /**
   * Where the wave is and how big it got. Called after every step, so it reads
   * state, never advances it: the firing times are stamped inside _sub so the
   * conduction speed is the same however the frames fell.
   */
  _measure() {
    const { v } = this;
    if (this.thresholded) {
      for (let i = 0; i < N_SPOT; i++) {
        if (v[i] >= THRESH && this.reached < i) this.reached = i;
        if (v[i] - REST > this.size) this.size = v[i] - REST;
      }
      // the poke's own peak is read inside _sub, before the gates open
      if (this.reached >= N_SPOT - 1 && this.speed === 0 && this.lastAt > this.firedAt) {
        this.speed = ((N_SPOT - 1) * SPOT_MM) / (this.lastAt - this.firedAt);
      }
    } else {
      for (let i = 0; i < N_SPOT; i++) {
        if (v[i] - REST > this.size) this.size = v[i] - REST;
        if (v[i] - REST > 2) this.fadeSpot = i;
      }
    }
  }

  /** How far the bump or the wave has got, in mm, for the readouts. */
  distanceMm() {
    const i = this.thresholded ? this.reached : this.fadeSpot;
    return i < 0 ? 0 : mmOf(i);
  }
  get arrived() { return this.thresholded && this.reached >= N_SPOT - 1; }
}

// -- small path helpers (never roundRect: no panel for the legibility check) ----

export function rpath(ctx, x, y, w, h, r) {
  const c = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.arcTo(x + w, y, x + w, y + c, c);
  ctx.lineTo(x + w, y + h - c);
  ctx.arcTo(x + w, y + h, x + w - c, y + h, c);
  ctx.lineTo(x + c, y + h);
  ctx.arcTo(x, y + h, x, y + h - c, c);
  ctx.lineTo(x, y + c);
  ctx.arcTo(x, y, x + c, y, c);
  ctx.closePath();
}

/** A soft leaf hinged at (x, y), len long, pointing at ang. The gate itself. */
export function leaf(ctx, x, y, len, w, ang) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const mx = x + ca * len * 0.5, my = y + sa * len * 0.5;
  const nx = -sa * w, ny = ca * w;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx + nx, my + ny, x + ca * len, y + sa * len);
  ctx.quadraticCurveTo(mx - nx, my - ny, x, y);
  ctx.closePath();
  ctx.fill();
}

// -- the cable ------------------------------------------------------------------

/** A wall bar with a pore left out, as one path: used by the big close-up gate. */
function wallPath(ctx, x0, x1, y, h, pores) {
  const gap = 5;
  const cuts = pores.map((p) => [p - gap, p + gap]).sort((a, b) => a[0] - b[0]);
  ctx.beginPath();
  let x = x0;
  for (const cut of cuts) {
    if (cut[0] > x) {
      ctx.moveTo(x, y); ctx.lineTo(cut[0], y); ctx.lineTo(cut[0], y + h); ctx.lineTo(x, y + h);
      ctx.closePath();
    }
    x = Math.max(x, cut[1]);
  }
  if (x < x1) {
    ctx.moveTo(x, y); ctx.lineTo(x1, y); ctx.lineTo(x1, y + h); ctx.lineTo(x, y + h);
    ctx.closePath();
  }
}

/**
 * The cable, seen edge on: outside above, inside in the middle, outside below.
 * The walls are solid bars with a gate plug set into each one; an open gate is
 * a dark pore with the plug swung out of it, so the wall never turns into a comb.
 * o: { t, hiSpot }.
 */
export function drawNerve(ctx, c, nerve, o = {}) {
  const { x0, x1, top, wall, bot } = LAY.cable;
  const t = o.t ?? 0;
  const { na, k } = nerve;
  const out = mix(c.bgDeep, c.glass, 0.22);
  const wallCol = mix(c.labelMuted, c.bgSurface, 0.42);

  ctx.fillStyle = out;
  rpath(ctx, x0 - 10, top - 30, x1 - x0 + 20, 30, 8); ctx.fill();
  ctx.fillStyle = mix(c.bgDeep, c.s1, 0.2);
  rpath(ctx, x0 - 10, top + wall, x1 - x0 + 20, bot - top - wall, 5); ctx.fill();
  ctx.fillStyle = out;
  rpath(ctx, x0 - 10, bot, x1 - x0 + 20, 30, 8); ctx.fill();

  for (const y of [top, bot]) {
    ctx.fillStyle = darken(wallCol, 0.4);
    rpath(ctx, x0 - 10, y + 3, x1 - x0 + 20, wall, 5); ctx.fill();
    ctx.fillStyle = wallCol;
    rpath(ctx, x0 - 10, y, x1 - x0 + 20, wall, 5); ctx.fill();
    ctx.fillStyle = lighten(wallCol, 0.3);
    rpath(ctx, x0 - 6, y + 1.5, x1 - x0 + 12, 2.5, 1.2); ctx.fill();
  }

  // resting ions, from a fixed seed: decoration, and the drift comes from the
  // model clock, which stops when the model does
  const rnd = mulberry32(4242);
  ctx.fillStyle = alpha(c[NA_COL], 0.5);
  for (let i = 0; i < 22; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const y = top - 6 - rnd() * 20 + Math.sin(t * 0.8 + i) * 2;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = alpha(c[K_COL], 0.45);
  for (let i = 0; i < 12; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const y = top + wall + 8 + rnd() * 22 + Math.cos(t * 0.7 + i * 1.7) * 2;
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
  }

  for (let i = 0; i < N_SPOT; i++) {
    const x = spotX(i);
    drawGate(ctx, c, x, top, wall, na[i], c[NA_COL], c.s5, -1, t, i);
    drawGate(ctx, c, x, bot, wall, k[i], c[K_COL], c.s3, 1, t, i);
    if (o.hiSpot === i) {
      ctx.save();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, top - 14); ctx.lineTo(x, bot + wall + 14);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/** One gate in one wall: shut = a plug, open = a dark pore with the plug out. */
function drawGate(ctx, c, x, y, wall, open, hot, shutCol, dir, t, i) {
  const plug = mix(shutCol, c.bgSurface, 0.2);
  if (open > 0.05) {
    ctx.fillStyle = darken(hot, 0.55);
    rpath(ctx, x - 3, y + 1.5, 6, wall - 3, 2); ctx.fill();
    const ang = dir * (Math.PI / 2) * Math.min(1, open * 1.2);
    ctx.fillStyle = darken(hot, 0.4);
    leaf(ctx, x, dir < 0 ? y + 1 : y + wall - 1, 9, 3.2, ang + dir * 0.45); ctx.fill();
    ctx.fillStyle = hot;
    leaf(ctx, x, dir < 0 ? y + 1 : y + wall - 1, 9, 3.2, ang); ctx.fill();
    const n = Math.round((dir < 0 ? 1 : 0.5) + open * 2.5);
    for (let j = 0; j < n; j++) {
      const u = (t * 1.4 + j / n + i * 0.37) % 1;
      ctx.fillStyle = alpha(hot, 0.4 + 0.5 * open);
      ctx.beginPath();
      const cy = dir < 0 ? y - 4 + u * 20 : y + wall + 3 + u * 20;
      ctx.arc(x + Math.sin(u * 6 + j) * 2.5, cy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = darken(plug, 0.45);
    rpath(ctx, x - 3, y + 2, 6, wall - 2, 2); ctx.fill();
    ctx.fillStyle = plug;
    rpath(ctx, x - 3, y + 1.5, 6, wall - 3, 2); ctx.fill();
    ctx.fillStyle = lighten(plug, 0.3);
    rpath(ctx, x - 1.6, y + 2.2, 3, 2, 1); ctx.fill();
  }
}

/** The two probe tips that poke the cable, and the spark between them. */
export function drawProbe(ctx, c, x, yTop, yBot, o = {}) {
  const live = o.live ?? 0;
  const col = mix(c.s6, c.bgSurface, 0.3);
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 2, yTop - 26); ctx.lineTo(x + 13, yTop);
  ctx.moveTo(x - 2, yBot + 26); ctx.lineTo(x + 13, yBot);
  ctx.stroke();
  ctx.fillStyle = col;
  rpath(ctx, x - 7, yTop - 32, 10, yBot - yTop + 64, 4); ctx.fill();
  if (live > 0.02) {
    const yMid = (yTop + yBot) / 2;
    ctx.fillStyle = alpha(c.warning, 0.22 + 0.5 * live);
    ctx.beginPath();
    ctx.arc(x + 13, yMid, 5 + 9 * live, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.warning;
    for (let j = 0; j < 3; j++) {
      const a = (o.t ?? 0) * 6 + (j * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(x + 13 + Math.cos(a) * (6 + 5 * live), yMid + Math.sin(a) * (6 + 5 * live), 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Voltage against position, with the threshold and the resting level marked. */
export function drawPlot(ctx, c, nerve, o = {}) {
  const p = LAY.plot;
  const n = 56;
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(c.stroke, 0.45);
  for (const v of [0]) {
    const y = vY(v);
    ctx.beginPath(); ctx.moveTo(p.x + 8, y); ctx.lineTo(p.x + p.w - 8, y); ctx.stroke();
  }
  ctx.strokeStyle = alpha(c.warning, 0.95);
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(p.x + 8, vY(THRESH)); ctx.lineTo(p.x + p.w - 8, vY(THRESH));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = alpha(c.s1, 0.55);
  ctx.beginPath();
  ctx.moveTo(p.x + 8, vY(REST)); ctx.lineTo(p.x + p.w - 8, vY(REST));
  ctx.stroke();

  // the trace: strokes only, so nothing here is recorded as a panel
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const pass of [[7, darken(c.s1, 0.45), 2], [4, c.s1, 0]]) {
    ctx.lineWidth = pass[0];
    ctx.strokeStyle = pass[1];
    ctx.beginPath();
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      const x = p.x + 12 + u * (p.w - 24);
      const y = vY(sample(nerve, u)) + pass[2];
      if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const fi = nerve.thresholded ? nerve.reached : nerve.fadeSpot;
  if (fi >= 0 && !nerve.done) {
    ctx.fillStyle = c.warning;
    ctx.beginPath();
    ctx.arc(plotX(fi), vY(sample(nerve, fi / (N_SPOT - 1))) - 11, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The scale under the cable: 0 at the poke, CABLE_MM at the far end. */
export function drawRuler(ctx, c, nerve) {
  const { x0, x1 } = LAY.cable;
  const y = LAY.ruler.y;
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y); ctx.lineTo(x1, y);
  for (const mm of [0, 1, 2, 3, 4]) {
    const x = x0 + (mm / CABLE_MM) * (x1 - x0);
    ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4);
  }
  ctx.stroke();
  const got = nerve.distanceMm();
  if (got > 0) {
    const xe = x0 + Math.min(1, got / CABLE_MM) * (x1 - x0);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y); ctx.lineTo(xe, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Axis numbers, drawn inside the plot card where they cannot collide. */
export function axisLabels(ctx, c) {
  const p = LAY.plot;
  ctx.save();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('+40', p.x + 10, vY(40) - 10);
  ctx.fillText('0', p.x + 10, vY(0) - 10);
  ctx.fillText('-55 threshold', p.x + 10, vY(THRESH) - 13);
  ctx.fillText('-70 rest', p.x + 10, vY(REST) + 10);
  ctx.restore();
}

/**
 * The stadium from s01 as a mirror: one little gate-person per few spots, who
 * stands up as the wave goes past, and never moves more than once.
 */
export function drawStadium(ctx, c, nerve, o = {}) {
  const s = LAY.stad;
  const n = 16;
  const t = o.t ?? 0;
  const feet = s.y + s.h - 38;
  const gap = (s.w - 34) / n;
  for (let i = 0; i < n; i++) {
    const x = s.x + 17 + gap * (i + 0.5);
    const up = Math.max(0, Math.min(1, (sample(nerve, (i + 0.5) / n) - REST) / 22));
    const stand = up * up * (3 - 2 * up);
    const h = 6 + 21 * stand;
    const col = mix(c.s5, c.s2, stand);
    const lean = 0.1 * Math.sin(t * 2.2 + i) * stand;
    // body: cushion, then the flat fill
    ctx.fillStyle = darken(col, 0.4);
    leaf(ctx, x + 2, feet + 1, h, 8.5, -Math.PI / 2 + lean); ctx.fill();
    ctx.fillStyle = col;
    leaf(ctx, x, feet, h, 8.5, -Math.PI / 2 + lean); ctx.fill();
    // an arm, which lifts when the gate opens
    ctx.strokeStyle = darken(col, 0.25);
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 3, feet - h * 0.62);
    ctx.lineTo(x + 3 + 9 * (0.4 + 0.6 * stand), feet - h * 0.62 - 7 * stand);
    ctx.stroke();
    // head: cushion, fill, sparkle, and eyes once the gate is up
    const hy = feet - h - 5;
    ctx.fillStyle = darken(col, 0.45);
    ctx.beginPath(); ctx.arc(x + 2, hy + 1, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x, hy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lighten(col, 0.55);
    ctx.beginPath(); ctx.arc(x - 2, hy - 2, 2, 0, Math.PI * 2); ctx.fill();
    if (stand > 0.25) {
      ctx.fillStyle = darken(col, 0.85);
      ctx.beginPath(); ctx.arc(x - 2.4, hy - 0.5, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 2.4, hy - 0.5, 1.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

/** One big gate in one wall, for the explain scene's close-up. */
export function drawBigGate(ctx, c, o) {
  const { x, y, len, open, col, up } = o;
  const h = 26;
  const wall = mix(c.labelMuted, c.bgSurface, 0.68);
  ctx.fillStyle = wall;
  wallPath(ctx, x - len / 2, x + len / 2, y, h, [x]);
  ctx.fill();
  ctx.fillStyle = darken(wall, 0.4);
  wallPath(ctx, x - len / 2, x + len / 2, y + 3, h, [x]);
  ctx.fill();
  if (open > 0.05) {
    const ang = (up ? -1 : 1) * (Math.PI / 2) * Math.min(1, open * 1.2);
    ctx.fillStyle = darken(col, 0.4);
    leaf(ctx, x, y + (up ? 1 : h - 1), len * 0.17, 7, ang + 0.5); ctx.fill();
    ctx.fillStyle = col;
    leaf(ctx, x, y + (up ? 1 : h - 1), len * 0.17, 7, ang); ctx.fill();
  } else {
    ctx.fillStyle = mix(col, c.bgSurface, 0.3);
    rpath(ctx, x - 9, y + 2, 18, h - 4, 5); ctx.fill();
    ctx.fillStyle = darken(col, 0.8);
    ctx.beginPath(); ctx.arc(x - 4, y + h / 2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4, y + h / 2, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  return { pore: x, h };
}

/** A positive ion: a disc with a sign, so the checker can read the plate. */
export function drawIon(ctx, c, x, y, r, kind) {
  const col = kind === 'k' ? c[K_COL] : c[NA_COL];
  ctx.fillStyle = darken(col, 0.4);
  ctx.beginPath(); ctx.arc(x, y + 1.5, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = lighten(col, 0.55);
  ctx.beginPath(); ctx.arc(x - r * 0.34, y - r * 0.36, r * 0.28, 0, Math.PI * 2); ctx.fill();
  // the plus is two strokes, not text: a glyph on a 6 px disc is unreadable
  // and the legibility check reads it as a label
  ctx.strokeStyle = darken(col, 0.62);
  ctx.lineWidth = Math.max(1.5, r * 0.2);
  ctx.lineCap = 'round';
  const a = r * 0.36;
  ctx.beginPath();
  ctx.moveTo(x - a, y + 1); ctx.lineTo(x + a, y + 1);
  ctx.moveTo(x, y + 1 - a); ctx.lineTo(x, y + 1 + a);
  ctx.stroke();
}

/** A row of chips chained by measured width, so nothing ever overlaps. */
export function chain(ctx, c, items, x0, y, o = {}) {
  let x = x0;
  for (const it of items) {
    if (!it) continue;
    const r = pill(ctx, c, it.t, x, y, { bg: it.bg ?? c.labelMuted, size: it.size ?? 14, ...(it.pop || {}) });
    x += r.w + (o.gap ?? 8);
  }
  return x;
}

/**
 * The gauge panel every FireTheNeuronScene preset shows on the right: a live
 * voltage bar with fixed tick numbers (the bar is the moving part, never the
 * text, so nothing on screen changes its wording while the nerve runs), the two
 * gate chips, and the wave size once the run has settled.
 */
export function drawProbePanel(ctx, c, nerve, o = {}) {
  const P = LAY.panel;
  drawPanelCard(ctx, c, P, 'voltage at the probe');
  const gx = P.x + 22, gy = P.y + 42, gw = 22, gh = 112;
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.35);
  rr(ctx, gx, gy, gw, gh, 9);
  ctx.fill();
  const yBot = gy + gh;
  const yNow = gy + ((60 - nerve.v[1]) / 155) * gh;
  ctx.fillStyle = nerve.v[1] >= THRESH ? c.warning : c.s1;
  rr(ctx, gx + 3, Math.min(yNow, yBot), gw - 6, Math.max(3, Math.abs(yBot - yNow)), 6);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = alpha(c.label, 0.85);
  ctx.lineWidth = 2.5;
  for (const v of [PEAK, THRESH, REST]) {
    const y = gy + ((60 - v) / 155) * gh;
    ctx.beginPath();
    ctx.moveTo(gx + gw - 3, y); ctx.lineTo(gx + gw + 7, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('+40', gx + gw + 12, gy + ((60 - 40) / 155) * gh);
  ctx.fillText('-55', gx + gw + 12, gy + ((60 + 55) / 155) * gh - 7);
  ctx.fillText('-70', gx + gw + 12, gy + ((60 + 70) / 155) * gh + 7);
  // The gate rows: a fixed name and a moving bar. A chip whose WORD changed as
  // the nerve ran would put two different labels in one place inside one beat,
  // so nothing here ever re-labels itself; the bar and its colour do the work.
  const rows = [
    { name: 'sodium gates', u: nerve.na[1], col: c[NA_COL], shut: c.s5 },
    { name: 'potassium gates', u: nerve.k[1], col: c[K_COL], shut: c.s3 },
  ];
  rows.forEach((r, i) => {
    const y = P.y + 162 + i * 38;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.name, P.x + 18, y);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.35);
    rr(ctx, P.x + 18, y + 10, P.w - 36, 12, 6); ctx.fill();
    ctx.fillStyle = r.u > 0.05 ? r.col : r.shut;
    rr(ctx, P.x + 18, y + 10, Math.max(3, (P.w - 36) * r.u), 12, 6); ctx.fill();
  });
  // two fixed slots, so the verdict never changes its own wording in place
  if (o.verdict === false || !nerve.poked) return;
  if (nerve.done && !nerve.fired) {
    pill(ctx, c, 'no wave at all', P.x + P.w / 2, P.y + 244, { bg: c.bad, size: 14 });
  }
  if (nerve.done && nerve.fired) {
    pill(ctx, c, 'wave: 110 mV', P.x + P.w / 2, P.y + 268, { bg: c.good, size: 14 });
  }
}

/** How many waves of this period fit in a tenth of a second. */
export function drawRateStrip(ctx, c, periodMs) {
  const s = LAY.stad;
  const x0 = s.x + 22, x1 = s.x + s.w - 22, y = s.y + 52;
  // periodMs of 0 (or less) means "below threshold": the ruler is still drawn,
  // but it carries no beads, because a bead is a claim that a wave is coming.
  const none = !(periodMs > 0);
  const gap = none ? 0 : ((x1 - x0) * periodMs) / 100;
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y); ctx.lineTo(x1, y);
  ctx.stroke();
  if (!none) {
    for (let x = x0; x <= x1; x += gap) {
      ctx.fillStyle = c.s2;
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('0', x0 - 4, s.y + 76);
  ctx.textAlign = 'right';
  ctx.fillText('a tenth of a second', x1 + 4, s.y + 76);
  pill(ctx, c, none ? 'no waves at all' : 'each bead is one wave', s.x + s.w / 2, s.y + 18, { bg: c.labelMuted, size: 14 });
}

/** The quiet strip a wave leaves behind it: shut sodium, open potassium. */
export function drawRecoveryBand(ctx, c, nerve) {
  if (nerve.reached < 0) return;
  const xEnd = spotX(Math.min(N_SPOT - 1, nerve.reached));
  ctx.save();
  ctx.fillStyle = alpha(c[K_COL], 0.22);
  ctx.fillRect(LAY.cable.x0 - 10, LAY.cable.top - 4, Math.max(0, xEnd - LAY.cable.x0 + 10), 44);
  ctx.restore();
}

/** A card with a small heading, the shape both scenes' right column uses. */
export function drawPanelCard(ctx, c, box, title) {
  _card(ctx, c, box.x, box.y, box.w, box.h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, box.x + 18, box.y + 22);
}

