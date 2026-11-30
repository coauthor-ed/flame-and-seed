/**
 * BurnAllKit - the model and the drawings behind BurnItAllScene (L01-05-05 s02,
 * "Ledger duel I"). Ajji's three samples wait on the shelf: a dry moong seed, a
 * boiled moong seed dried out again, and a few drops of diya oil in a tiny dish.
 * The learner burns one at a time on a porcelain dish that sits on her balance,
 * and the record fills in: what left as gas, what stayed as ash, and what the
 * elements readout reports.
 *
 * The course look (palette, chips, flame, confetti) comes from
 * ../shared/StoryKit.js; the balance and the tile from ../shared/LabKit.js;
 * the moong seed from L00-01-03/SeedKit.js. Not a scene: no class export.
 */
import {
  alpha, mix, lighten, darken, font, rr, ellipse, mulberry32, pill, drawFlame,
} from '../shared/StoryKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';

// -- The three samples -------------------------------------------------------------
// Masses are the scene's own. `raw` is the elements readout by mass (wt%) over
// the elements the analyser reports; the display normalises them, so the four
// big ones and the trace slice always add to 100%. `gases` are what the burn
// drives off: the seeds' nitrogen leaves as nitrogen oxides, the one brown puff
// on the Lens colour key. `trace` spells out what the pinch of ash holds, so
// the volatile S sits in the readout but not in the name under the bar.

export const SAMPLES = {
  live: {
    id: 'live',
    name: 'live seed',
    mass: 0.26,
    ash: 0.01,
    gases: ['CO2', 'H2O', 'NOx'],
    raw: { C: 45.0, H: 7.0, O: 38.0, N: 4.0, K: 1.2, S: 0.5, P: 0.5, Ca: 0.3, Mg: 0.3, Fe: 0.05 },
    trace: 'K P Ca Mg Fe',
  },
  boiled: {
    id: 'boiled',
    name: 'boiled seed',
    mass: 0.26,
    ash: 0.01,
    gases: ['CO2', 'H2O', 'NOx'],
    raw: { C: 45.0, H: 7.0, O: 38.0, N: 4.0, K: 1.2, S: 0.5, P: 0.5, Ca: 0.3, Mg: 0.3, Fe: 0.05 },
    trace: 'K P Ca Mg Fe',
  },
  oil: {
    id: 'oil',
    name: 'diya oil',
    mass: 0.30,
    ash: 0.0,
    gases: ['CO2', 'H2O'],
    raw: { C: 77.4, H: 11.0, O: 11.6 },
    trace: 'C H O only',
  },
};
export const SAMPLE_IDS = ['live', 'boiled', 'oil'];

/** The empty porcelain dish, on the balance. */
export const DISH_G = 5.0;
export const RUN_S = 4.6;
export const T_LIGHT = 0.55, T_BURN = 2.9, T_ASH = 3.7, T_READ = 4.6;
/** Past here the flame is guttering and the dish is ash. */
export const T_OUT = 3.4;
/** Seconds the beat-2 comparison takes to draw itself in. */
export const CMP_GROW = 1.3;

/** Where the apparatus stands, in the 680 x 520 design space. */
export const BENCH = { cx: 176, dishY: 398, scaleY: 412, puffY: 380 };
/** The three shelf cards. */
export const CARDS = [8, 124, 240].map((x) => ({ x0: x, x1: x + 108, y0: 20, y1: 110, w: 108, h: 90 }));

export function g2(v) {
  return `${(Math.round(v * 100) / 100).toFixed(2)} g`;
}

// -- The elements readout ------------------------------------------------------------

/** The readout split into the four big elements and one trace slice (both in %). */
export function elemShares(s) {
  const raw = s.raw;
  const tot = Object.keys(raw).reduce((a, k) => a + raw[k], 0);
  const big = ['C', 'H', 'O', 'N'].filter((k) => raw[k] != null)
    .map((k) => ({ sym: k, pct: (raw[k] / tot) * 100, col: { C: 's2', H: 's7', O: 's1', N: 's4' }[k] }));
  const used = big.reduce((a, b) => a + b.pct, 0);
  return { big, trace: Math.max(0, 100 - used) };
}

/** "C46.5 H7.2 O39.2 N4.1" for the numbers line under a bar; dp 0 drops the decimal. */
export function elemLine(s, dp = 1) {
  return elemShares(s).big.map((b) => `${b.sym}${b.pct.toFixed(dp)}`).join(' ');
}

const elemCol = (c, sym) => (sym === 'C' ? c.s2 : sym === 'H' ? c.s7 : sym === 'O' ? c.s1 : sym === 'N' ? c.s4 : c.s5);

/** The empty slot a readout will be drawn into: a dashed outline, not a blank box. */
export function emptyBar(ctx, c, x, y, w, h) {
  rr(ctx, x, y, w, h, 4);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
  ctx.fill();
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = alpha(c.labelMuted, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * Stacked bar of the readout. grow 0..1 draws it in from the left. The trace
 * slice is drawn wider than life (with a break mark) so it can be seen at all;
 * the numbers line below gives the true sizes.
 */
export function drawElemBar(ctx, c, x, y, w, h, s, grow = 1) {
  const sh = elemShares(s);
  const traceW = sh.trace > 0 ? Math.min(26, w * 0.12) : 0;
  const bigW = w - (traceW ? traceW + 10 : 0);
  const total = sh.big.reduce((a, b) => a + b.pct, 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  let cx = x;
  for (const b of sh.big) {
    const bw = (b.pct / total) * bigW * grow;
    ctx.fillStyle = darken(elemCol(c, b.sym), 0.3);
    ctx.fillRect(cx, y + 3, bw, h);
    ctx.fillStyle = elemCol(c, b.sym);
    ctx.fillRect(cx, y, bw, h - 3);
    if (bw >= 18 && h >= 20) {
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.sym, cx + bw / 2, y + h / 2 - 1);
    }
    cx += bw;
  }
  if (traceW) {
    const tx = x + w - traceW;
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const yy = y + (h * i) / 4;
      if (i === 0) ctx.moveTo(tx - 7, yy); else ctx.lineTo(tx - 7, yy + h / 8);
    }
    ctx.stroke();
    ctx.fillStyle = darken(c.s5, 0.3);
    ctx.fillRect(tx, y + 3, traceW, h);
    ctx.fillStyle = c.s5;
    ctx.fillRect(tx, y, traceW, h - 3);
  }
  ctx.restore();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 4);
  ctx.stroke();
}

// -- Gases -----------------------------------------------------------------------------

export function gasColor(c, kind) {
  if (kind === 'h2o') return lighten(c.water, 0.5);
  if (kind === 'ns') return mix(c.s8, c.waste, 0.45);
  return mix(c.labelMuted, c.bgSurface, 0.25);
}

/** Coloured puffs rising off the dish. Seeded, so a rerun looks the same. */
class Puffs {
  constructor() { this.list = []; }
  clear() { this.list.length = 0; }
  emit(x, y, kind, n, rnd) {
    for (let i = 0; i < n; i++) {
      this.list.push({
        x: x + (rnd() - 0.5) * 20, y: y - rnd() * 8, vx: (rnd() - 0.5) * 14, vy: -32 - rnd() * 24,
        r: 3 + rnd() * 4, kind, ph: rnd() * 6.3, life: 0, max: 1.4 + rnd() * 0.7,
      });
    }
  }
  update(dt) {
    for (const p of this.list) {
      p.life += dt;
      p.x += (p.vx + Math.sin(p.life * 3 + p.ph) * 15) * dt;
      p.y += p.vy * dt;
      p.r += 6 * dt;
    }
    this.list = this.list.filter((p) => p.life < p.max);
  }
  draw(ctx, c) {
    for (const p of this.list) {
      const u = 1 - p.life / p.max;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = alpha(gasColor(c, p.kind), 0.12 + u * 0.6);
      ctx.fill();
    }
  }
}

// -- Faces -------------------------------------------------------------------------------

/** A face on a moong seed: happy, flat (boiled), or squinting (burning). */
export function drawSeedFace(ctx, c, x, y, r, mood, t) {
  const ink = darken(c.bgDeep, 0.15);
  for (const s of [-1, 1]) {
    if (mood === 'burning') {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.42, y - r * 0.42);
      ctx.lineTo(x + s * r * 0.42 + s * 3, y + r * 0.2);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else if (mood === 'flat') {
      ellipse(ctx, x + s * r * 0.4, y - r * 0.1, r * 0.13, r * 0.07);
    } else {
      ellipse(ctx, x + s * r * 0.4, y - r * 0.12, r * 0.17, r * 0.21);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, x + s * r * 0.4 + r * 0.06, y - r * 0.04, r * 0.09, r * 0.11);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'burning') {
    ctx.ellipse(x, y + r * 0.36, r * 0.16, r * 0.2, 0, 0, Math.PI * 2);
  } else if (mood === 'flat') {
    ctx.moveTo(x - r * 0.2, y + r * 0.34);
    ctx.lineTo(x + r * 0.2, y + r * 0.34);
  } else {
    ctx.arc(x, y + r * 0.14, r * 0.22, 0.18 * Math.PI, 0.82 * Math.PI);
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (mood === 'happy') {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.66, y + r * 0.22, r * 0.16, r * 0.09);
      ctx.fillStyle = alpha(c.warning, 0.5);
      ctx.fill();
    }
  }
}

/** A droplet character: the diya oil. */
export function drawDropChar(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? c.s2;
  const bob = Math.sin(t * 2.6) * 2 * s;
  const top = y - 26 * s + bob;
  const teardrop = (px, py, ss) => {
    ctx.beginPath();
    ctx.moveTo(px, py - 16 * ss);
    ctx.quadraticCurveTo(px + 11 * ss, py - 2 * ss, px + 9 * ss, py + 5 * ss);
    ctx.arc(px, py + 5 * ss, 9 * ss, 0, Math.PI);
    ctx.quadraticCurveTo(px - 11 * ss, py - 2 * ss, px, py - 16 * ss);
    ctx.closePath();
  };
  teardrop(x, y + 4, s);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  teardrop(x, y, s);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 3.4 * s, y - 1 * s, 2.6 * s, 3.4 * s, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  drawSeedFace(ctx, c, x, y + 2 * s, 6 * s, o.mood ?? 'happy', t);
}

// -- The sample drawings -------------------------------------------------------------------

/** One sample, drawn in a shelf card or sitting in the dish. */
export function drawSample(ctx, c, id, x, y, s, t, o = {}) {
  const char = o.char ?? 0;              // 0 fresh .. 1 burnt to charcoal
  const mood = o.mood ?? (id === 'boiled' ? 'flat' : 'happy');
  if (id === 'oil') {
    const pool = mix(c.s2, c.warning, 0.35);
    ellipse(ctx, x, y + 3, 22 * s, 6 * s);
    ctx.fillStyle = darken(pool, 0.35);
    ctx.fill();
    ellipse(ctx, x, y, 22 * s, 6 * s);
    ctx.fillStyle = mix(pool, c.bgDeep, char * 0.6);
    ctx.fill();
    if (char < 0.4) {
      ctx.beginPath();
      ctx.ellipse(x - 7 * s, y - 1, 6 * s, 1.8 * s, -0.2, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(pool, 0.6), 0.9);
      ctx.fill();
    }
    if (char < 0.5) drawDropChar(ctx, c, x, y - 16 * s, s * 0.62, t, { mood, col: pool });
    return;
  }
  const boiled = id === 'boiled';
  drawSeed(ctx, c, x, y, s, t, {
    swell: boiled ? 1 : 0.15,
    boiled,
    squash: boiled ? 0.6 : 0.15 * char,
  });
  if (char > 0.05) {
    // Char: a dark wash over the coat, growing from the middle out.
    ctx.save();
    ctx.globalAlpha = Math.min(0.9, char);
    ellipse(ctx, x, y, 15 * s * (1 - 0.3 * char), 11 * s * (1 - 0.3 * char));
    ctx.fillStyle = mix(c.bgDeep, c.waste, 0.45);
    ctx.fill();
    ctx.restore();
  }
  if (char < 0.7) drawSeedFace(ctx, c, x, y - 1, 9 * s, char > 0.05 ? 'burning' : mood, t);
}

/** The porcelain dish, its contents and the ash it is left with. */
export function drawDish(ctx, c, x, y, rx, ash) {
  // Pale in either theme: a mid tone lifted toward white, so the dish reads as
  // porcelain over the balance in the dark theme and on a white card in the light.
  const por = lighten(mix(c.labelMuted, c.bgSurface, 0.5), 0.55);
  ellipse(ctx, x, y + 5, rx + 3, rx * 0.3);
  ctx.fillStyle = darken(por, 0.45);
  ctx.fill();
  ellipse(ctx, x, y, rx + 3, rx * 0.3);
  ctx.fillStyle = por;
  ctx.fill();
  ellipse(ctx, x, y - 4, rx - 3, rx * 0.24);
  ctx.fillStyle = darken(por, 0.16);
  ctx.fill();
  if (ash > 0) {
    const a = Math.min(1, ash);
    ellipse(ctx, x, y - 4, (rx - 6) * a, rx * 0.22 * a);
    ctx.fillStyle = darken(por, 0.28);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const ax = x - 12 * a + i * 8 * a, ay = y - 6 - (i % 2) * 3;
      ctx.beginPath();
      ctx.arc(ax, ay, 1.6, 0, Math.PI * 2);
      ctx.fillStyle = lighten(por, 0.25);
      ctx.fill();
    }
  }
  // A short highlight inside the well, not an arc floating over the rim.
  ctx.beginPath();
  ctx.ellipse(x - 6, y - 5, (rx - 10) / 2, rx * 0.1, -0.25, Math.PI * 1.15, Math.PI * 1.55);
  ctx.strokeStyle = lighten(por, 0.5);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * Ajji's balance with the dish on it, reading to a hundredth of a gram. The
 * shared drawBalance prints one decimal, which cannot show 0.01 g of ash, so
 * this is the same bench balance drawn here with the two-decimal display.
 * Platform top at y, centred on x; s scales it. Returns the display box.
 */
export function drawScale(ctx, c, x, y, reading, o = {}) {
  const s = o.s ?? 0.72;
  const steel = mix(c.labelMuted, c.bgSurface, 0.15);
  const bw = 230 * s, bh = 64 * s;
  rr(ctx, x - bw / 2, y + 14 * s + 5, bw, bh, 11);
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  rr(ctx, x - bw / 2, y + 14 * s, bw, bh, 11);
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, x - bw / 2 + 10, y + 14 * s + 4, bw - 20, 5, 3);
  ctx.fillStyle = lighten(steel, 0.35);
  ctx.fill();
  rr(ctx, x - 104 * s, y, 208 * s, 14 * s, 7);
  ctx.fillStyle = darken(steel, 0.15);
  ctx.fill();
  rr(ctx, x - 104 * s, y, 208 * s, 5 * s, 3);
  ctx.fillStyle = lighten(steel, 0.3);
  ctx.fill();
  // LCD: the hundredth-of-a-gram reading. Pop by font size, never by transform.
  const dw = 132 * s, dh = 38 * s, dx = x - dw / 2 - 10 * s, dy = y + 26 * s;
  rr(ctx, dx, dy, dw, dh, 8);
  ctx.fillStyle = mix(c.bgDeep, c.good, 0.14);
  ctx.fill();
  const pop = o.pop ?? 0;
  ctx.fillStyle = c.good;
  ctx.font = font(c, 700, Math.round(25 * s * (1 + pop * 0.15)), true);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(g2(reading), dx + dw - 12 * s, dy + dh / 2 + 1);
  ctx.beginPath();
  ctx.arc(x + 88 * s, y + 45 * s, 8 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(steel, 0.25);
  ctx.fill();
  return { x: dx, y: dy, w: dw, h: dh };
}

// -- The model -------------------------------------------------------------------------------

export class BurnApp {
  constructor() { this.reset(); }

  reset() {
    this.sample = 'live';
    this.picked = false;
    this.runId = null;
    this.rt = 0;
    this.live = DISH_G + SAMPLES.live.mass;
    this.puffs = new Puffs();
    this.origin = { x: BENCH.cx, y: BENCH.puffY };   // where the gas comes off, per beat
    this.rnd = mulberry32(41);
    this.results = {};
    for (const id of SAMPLE_IDS) this.results[id] = { gases: false, ash: false, read: false };
    this.burnt = 0;
    this.emitAt = 0;
    this.popAt0 = -1;
  }

  result(id) { return this.results[id || this.sample]; }
  isBurnt(id) { return !!this.results[id].read; }
  allDone() { return SAMPLE_IDS.every((id) => this.results[id].read); }
  /** A burn is under way: the learner may not start another one. */
  get going() { return this.runId != null; }
  /** Busy = a run plus the smoke still drifting off it: this is what busy() parks on. */
  get busy() { return this.going || this.puffs.list.length > 0; }

  /** Contents of the dish, in grams: whole before a burn, ash after. */
  dishMass(id) {
    const r = this.results[id];
    if (r && r.ash) return SAMPLES[id].ash;
    return SAMPLES[id].mass;
  }

  pick(id) {
    if (this.going || !SAMPLES[id] || this.isBurnt(id)) return false;
    this.sample = id;
    this.picked = true;
    return true;
  }

  run() {
    if (this.going || this.isBurnt(this.sample)) return false;
    this.runId = this.sample;
    this.rt = 0;
    this.rnd = mulberry32(41 + SAMPLE_IDS.indexOf(this.sample) * 7);
    this.emitAt = 0;
    this.results[this.sample].started = true;
    return true;
  }

  /** Advance d seconds. Returns the name of the phase that just ended, or null. */
  step(d) {
    if (this.runId == null) {
      this.puffs.update(d);
      return null;
    }
    const id = this.runId;
    const r = this.results[id];
    const prev = this.rt;
    this.rt += d;
    const t = this.rt;
    if (t >= T_LIGHT) {
      if (prev < T_LIGHT) {
        r.gases = true;
        this.emitAt = t;
      }
      // Coloured gas off the dish while the thing burns, grey smoke after.
      if (t - this.emitAt > 0.12) {
        this.emitAt = t;
        this.puffs.emit(this.origin.x, this.origin.y, 'co2', 1, this.rnd);
        if (t < T_BURN) {
          this.puffs.emit(this.origin.x, this.origin.y, 'h2o', 1, this.rnd);
          if (SAMPLES[id].gases.length > 2) this.puffs.emit(this.origin.x, this.origin.y, 'ns', 1, this.rnd);
        }
      }
    }
    if (t >= T_ASH && !r.ash) { r.ash = true; }
    if (t >= T_READ) {
      r.read = true;
      this.burnt = SAMPLE_IDS.filter((k) => this.results[k].read).length;
      this.runId = null;
      this.live = Math.round((DISH_G + this.dishMass(id)) * 100) / 100;
      return 'read';
    }
    // The mass leaves the dish steadily while it burns.
    const u = Math.max(0, Math.min(1, (t - T_LIGHT) / (T_ASH - T_LIGHT)));
    const from = DISH_G + SAMPLES[id].mass, to = DISH_G + SAMPLES[id].ash;
    this.live = Math.round((from + (to - from) * (u * u * (3 - 2 * u))) * 100) / 100;
    this.puffs.update(d);
    return null;
  }

  /** What is in the dish on screen right now. */
  display() {
    if (this.runId == null) return SAMPLES[this.sample];
    return SAMPLES[this.runId];
  }

  /** 0..1 how far the current burn has got, for the char and the flame. */
  get char() {
    if (this.runId == null) return 0;
    return Math.max(0, Math.min(1, (this.rt - T_LIGHT) / (T_BURN - T_LIGHT)));
  }

  /** Hit-test a shelf card. */
  hitCard(p, cards) {
    for (const card of cards) {
      if (p.x >= card.x0 && p.x <= card.x1 && p.y >= card.y0 && p.y <= card.y1) return card.id;
    }
    return null;
  }
}

// -- The record card ---------------------------------------------------------------------------

const CARD = { x: 358, y: 32, w: 310, h: 452 };
const ROWS = [76, 202, 328];
const ROW_H = 118;
const CARD_COL = [c => c.s1, c => c.s4, c => c.s2];

/** The right-hand record: one row per sample, filling in as the burn reports. */
export function drawRecord(ctx, c, app, t) {
  const { x, y, w, h } = CARD;
  rr(ctx, x, y + 5, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, 'your lists', x + w / 2, y + 24, { bg: c.accent, size: 15 });
  // Line 4 of every row carries the amounts and the name of the pinch of ash.
  // Both are measured, and the card drops to whole numbers if the pair cannot
  // fit at one decimal - one precision for the whole card, so the three rows
  // read alike. The ash name is the point of the row, so it is never dropped.
  // The bound is the row's own inner margin (26 in from each side of the card),
  // not the card's: that is the line the right-aligned name actually ends on.
  ctx.font = font(c, 700, 14);
  const dp = SAMPLE_IDS.every((id) => {
    const s2 = SAMPLES[id];
    return 26 + ctx.measureText(elemLine(s2)).width + 14 + ctx.measureText(s2.trace).width <= w - 26;
  }) ? 1 : 0;
  SAMPLE_IDS.forEach((id, i) => {
    const ry = ROWS[i];
    const r = app.results[id];
    const s = SAMPLES[id];
    rr(ctx, x + 10, ry + 4, w - 20, ROW_H, 9);
    ctx.fillStyle = darken(c.raised, 0.4);
    ctx.fill();
    rr(ctx, x + 10, ry, w - 20, ROW_H, 9);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);   // keeps the row apart from the card in the light theme
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, s.name, x + 26, ry + 18, { bg: CARD_COL[i](c), size: 14, align: 'left' });
    if (r.read) tickMark(ctx, c, x + w - 30, ry + 18, 11, c.good);
    else if (!r.started) pill(ctx, c, '?', x + w - 30, ry + 18, { bg: c.labelMuted, size: 14 });
    if (!r.gases) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('not burnt yet', x + 26, ry + 46);
      emptyBar(ctx, c, x + 26, ry + 66, w - 52, 14);
      return;
    }
    // Line 2: what came off, and what the dish was left with.
    pill(ctx, c, s.gases.join(' + '), x + 26, ry + 46, { bg: c.flame, size: 14, align: 'left' });
    pill(ctx, c, r.ash ? `ash ${s.ash.toFixed(2)} g` : 'no ash yet', x + w - 26, ry + 46,
      { bg: r.ash ? (s.ash > 0 ? c.warning : c.good) : c.labelMuted, size: 14, align: 'right' });
    // Line 3: the readout.
    drawElemBar(ctx, c, x + 26, ry + 66, w - 52, 14, s, 1);
    // Line 4: the amounts, then the trace slice named - chained by measured
    // width at the card's one precision, so the pair can never collide.
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(elemLine(s, dp), x + 26, ry + 96);
    ctx.textAlign = 'right';
    ctx.fillText(s.trace, x + w - 26, ry + 96);
  });
  // Footer: how many lists are filled in.
  const n = app.burnt;
  pill(ctx, c, n === 3 ? 'all three burnt' : `${n} of 3 burnt`, CARD.x + CARD.w / 2, CARD.y + CARD.h - 24,
    { bg: n === 3 ? c.good : c.labelMuted, size: 15 });
  return CARD;
}

/** A green tick in a circle, the way the record marks a finished list. */
export function tickMark(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y);
  ctx.lineTo(x - r * 0.1, y + r * 0.36);
  ctx.lineTo(x + r * 0.5, y - r * 0.34);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// -- The comparison, beat 2 -------------------------------------------------------------------------

export const CMP = { x: 58, w: 292, top: 100, pitch: 118 };

/** y of the comparison row for one sample. */
export function cmpY(id) { return CMP.top + SAMPLE_IDS.indexOf(id) * CMP.pitch; }

/**
 * Three big bars, one per sample, with the two seed bars marked as the same.
 * grow 0..1 draws the comparison in. A sample burning on this beat gets a dish
 * and a flame on its own row, so a lesson resumed here can still be played.
 */
export function drawCompare(ctx, c, app, t, grow) {
  const u = Math.min(1, Math.max(0, grow));
  const done = app.allDone();
  SAMPLE_IDS.forEach((id, i) => {
    const s = SAMPLES[id];
    const y = CMP.top + i * CMP.pitch;
    const q = Math.max(0, Math.min(1, u * 3 - i));
    if (q <= 0) return;
    const live = app.runId === id;
    ctx.save();
    ctx.globalAlpha *= q;
    pill(ctx, c, s.name, CMP.x + 4, y - 22, { bg: CARD_COL[i](c), size: 14, align: 'left' });
    if (live) {
      const ch = app.char;
      drawDish(ctx, c, CMP.x + 78, y + 12, 30, app.results[id].ash ? 1 : 0);
      if (!app.results[id].ash) drawSample(ctx, c, id, CMP.x + 78, y + 8, 0.95 * (1 - 0.4 * ch), t, { char: ch });
      app.puffs.draw(ctx, c);
      drawFlame(ctx, c, app.origin.x, y - 2, (id === 'oil' ? 0.8 : 0.6) * (app.rt > T_OUT ? 0.5 : 1), t);
      pill(ctx, c, 'burning', CMP.x + 200, y + 13, { bg: c.warning, size: 14 });
    } else if (!app.isBurnt(id)) {
      emptyBar(ctx, c, CMP.x, y, CMP.w, 26);
      pill(ctx, c, 'not burnt', CMP.x + CMP.w / 2, y + 13, { bg: c.labelMuted, size: 14 });
    } else {
      drawElemBar(ctx, c, CMP.x, y, CMP.w, 26, s, Math.min(1, q * 2));
      // The amounts, then the ash - placed by measured width, never overlapping.
      const nums = elemLine(s);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(nums, CMP.x, y + 44);
      const nw = ctx.measureText(nums).width;
      if (nw + 12 + 108 < CMP.w) {
        pill(ctx, c, s.ash > 0 ? `ash ${s.ash.toFixed(2)} g` : 'no ash', CMP.x + CMP.w, y + 44,
          { bg: s.ash > 0 ? c.warning : c.good, size: 14, align: 'right' });
      }
      // The trace slice gets its names spelled out here, where there is room.
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.fillText(s.trace === 'C H O only' ? 'nothing else above a trace' : `a pinch of ${s.trace}`, CMP.x, y + 68);
    }
    ctx.restore();
  });
  if (!done) return null;
  // The mark: the two seed bars are the same list.
  const y0 = CMP.top, y1 = CMP.top + CMP.pitch;
  const q = Math.max(0, Math.min(1, (u - 0.7) / 0.3));
  if (q <= 0) return null;
  ctx.save();
  ctx.globalAlpha *= q;
  const my = (y0 + y1) / 2;
  ctx.strokeStyle = c.good;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, my - 7);
  ctx.lineTo(42, my - 7);
  ctx.moveTo(14, my + 7);
  ctx.lineTo(42, my + 7);
  ctx.stroke();
  ctx.restore();
  return { x: 28, y: my, q };
}
