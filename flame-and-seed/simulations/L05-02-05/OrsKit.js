/**
 * OrsKit - the ORS designer's bench. One gut-lining cell, the gut on its left and
 * the blood on its right, and the three proteins the slide names: the sodium-
 * potassium pump on the blood side, the sodium-glucose carrier on the gut side,
 * and water channels. One model (OrsRun) and one drawing (drawBench) serve all
 * three scenes in L05-02-05. Not a scene: no class export.
 *
 * Everything the learner watches is scaled from real gut, and the Lens says so:
 * one litre of drink per glass, and only sodium and glucose are drawn, so the
 * blood side is drawn at 200 mmol per litre of those two solutes.
 */
import {
  rr, pill, popAt, font, mix, alpha, darken, lighten, drawWall, drawShelf, drawCard, ellipse,
  mulberry32, sparkle,
} from '../shared/StoryKit.js';

// -- Layout (design space 680 x 520) --------------------------------------------

export const L = {
  chY0: 104, chY1: 350,          // the gut | cell | blood strip
  gutX0: 34, gutX1: 228,
  cellX0: 228, cellX1: 452, wall: 22,
  bloodX0: 452, bloodX1: 646,
  shelfY: 356,
  verdictY: 388,
  readY: 404, readH: 68,
  recordY: 494,
  centreX: 340,
};
export const CAR_Y = 210;        // the sodium-glucose carrier, gut side
export const PUMP_Y = 210;       // the sodium-potassium pump, blood side
export const EXIT_Y = 252;       // where the cell's cargo goes out to the blood
export const CH_A_Y = 292, CH_B_Y = 330;   // water channels, both walls

const IN_X0 = L.cellX0 + L.wall;   // 250, the cell's inner left face
const IN_X1 = L.cellX1 - L.wall;   // 430, the cell's inner right face
export const readX = (i) => L.gutX0 + i * 204;
export const READ_W = 204;

// -- The five drinks (one litre each) -----------------------------------------

export const DRINKS = {
  water:  { id: 'water', name: 'water only',    tag: 'water',  na: 0,  gl: 0,   water: 1000 },
  salt:   { id: 'salt', name: 'salt only',     tag: 'salt',   na: 50, gl: 0,   water: 985 },
  sugar:  { id: 'sugar', name: 'sugar only',   tag: 'sugar',  na: 0,  gl: 111, water: 985 },
  both:   { id: 'both', name: 'salt and sugar', tag: 'both', na: 50, gl: 111, water: 950 },
  double: { id: 'double', name: 'double sugar', tag: 'double', na: 50, gl: 222, water: 950 },
  // the drink Kabir's question is about (q-l05-02-05-s05): three times the sugar,
  // a fifth of the salt
  sports: { id: 'sports', name: 'a sports drink', tag: 'sports', na: 10, gl: 333, water: 990 },
};
export const DRINK_IDS = ['water', 'salt', 'sugar', 'both', 'double', 'sports'];

// -- The model's own numbers ---------------------------------------------------

export const M = {
  naG: 0.0584,     // g of salt for each mmol of sodium that reaches the blood
  glG: 0.1802,     // g of sugar for each mmol of glucose that reaches the blood
  kWater: 9.5,     // mL of water that follow each mmol of solute that crosses
  kReverse: 12,    // mL pushed back out per mmol/L the gut is over the blood
  kTrickle: 22,    // mL through the water channels alone, when the gut is dilute
  bloodMol: 200,   // mmol per litre on the blood side, sodium + glucose as drawn
  carrier: 50,     // mmol the sodium-glucose carrier moves in one run
  leakNa: 1.5,     // mmol of sodium that slips in with no carrier to work
  slowGl: 7,       // mmol of glucose through its own slow carrier
  cellNa: 15,      // mmol the pump holds inside the cell while it runs
};

export function gutMolPerL(drink) {
  const d = DRINKS[drink];
  return (d.na + d.gl) / d.water * 1000;
}

/**
 * What reaches the blood for one drink, with the pumps on or off.
 * The slide's own rule: water follows the solute that crosses; nothing crosses,
 * nothing follows; and a gut sweeter than the blood pushes the water back out.
 */
export function resultFor(drink, pumps = true) {
  const d = DRINKS[drink];
  const cg = gutMolPerL(drink);
  let na = 0, gl = 0;
  if (pumps) {
    if (d.na > 0 && d.gl > 0) { na = Math.min(d.na, M.carrier); gl = na; }   // the coupled carrier
    else if (d.na > 0) na = M.leakNa;                                          // the wall stops the rest
    else if (d.gl > 0) gl = M.slowGl;                                          // glucose's own slow carrier
  }
  const cross = na + gl;
  const water = pumps
    ? M.kWater * cross + M.kTrickle * Math.max(0, 1 - cg / M.bloodMol) - M.kReverse * Math.max(0, cg - M.bloodMol)
    : 0;
  const coupled = d.na > 0 && d.gl > 0;
  return {
    na, gl, cross, cg,
    naG: na * M.naG, glG: gl * M.glG, water,
    coupled,                                   // the sodium-glucose carrier is at work
    slow: pumps && d.na === 0 && d.gl > 0,     // glucose's own carrier, on its own
    cycles: coupled && pumps ? 6 : 0,           // carrier cycles in one run
  };
}

export const VERDICTS = {
  water: { text: 'a trickle', col: 'warning' },
  salt: { text: 'stopped by the wall', col: 'bad' },
  sugar: { text: 'too slow', col: 'warning' },
  both: { text: 'all three: in', col: 'good' },
  double: { text: 'water: out into the gut', col: 'bad' },
  sports: { text: 'the patient gets worse', col: 'bad' },
  dead: { text: 'nothing crosses', col: 'bad' },
  burst: { text: 'the cell bursts', col: 'bad' },
};

export const grams = (v) => `${v.toFixed(1)} g`;
export const millis = (v) => `${v < 0 ? '-' : ''}${Math.abs(Math.round(v))} mL`;

// -- The model ----------------------------------------------------------------

const POUR_S = 1.0;
const MOVE_S = 3.0;
const DEAD_S = 1.2;
const SWELL_S = 1.5;
const BURST_S = 0.8;
const CYCLE_T = 0.5;     // one carrier cycle, and they come back to back

export class OrsRun {
  constructor(o = {}) { this.reset(o); }

  reset(o = {}) {
    this.drink = o.drink ?? 'both';
    this.pumps = o.pumps ?? true;
    this.rnd = mulberry32(0x51a5 + 17);
    this.phase = 'idle';
    this.t = 0;
    this.gutLevel = 0;
    this.swell = 0;
    this.burst = 0;
    this.flip = 0;
    this.flipping = 0;
    this.pour = 0;
    this.move = 0;
    this.pops = 0;
    this.result = resultFor(this.drink, this.pumps);
    this.shown = { na: 0, gl: 0, water: 0 };
    this._dispAt = -9;
    this.row = Array.from({ length: 5 }, () => 0);
    this._pourDots = this._makePourDots();
    this._bloodDots = this._makeBloodDots();
    this._rowDots = this._makeRowDots();
    return this;
  }

  get busy() { return this.phase !== 'idle' && this.phase !== 'done'; }
  get done() { return this.phase === 'done'; }
  get dead() { return !this.pumps; }
  get cycles() { return this.result.cycles; }
  get flipU() { return this.move / CYCLE_T - Math.floor(this.move / CYCLE_T); }

  start() { if (this.phase === 'idle') { this.phase = 'pour'; this.t = 0; } }

  /** Advance; returns the name of the phase that just ended, or null. */
  step(d) {
    if (!this.busy) return null;
    this.t += d;
    const ended = this.phase;
    if (this.phase === 'pour') {
      this.pour = Math.min(1, this.pour + d / POUR_S);
      this.gutLevel = this.pour;
      if (this.pour >= 1) { this.phase = 'move'; this.move = 0; }
    } else if (this.phase === 'move') {
      const span = this.dead ? DEAD_S : MOVE_S;
      this.move = Math.min(span, this.move + d);
      if (this.dead) {
        this.swell = Math.min(1, Math.max(0, (this.move - DEAD_S * 0.5) / (span * 0.5)));
      } else {
        this.flip = this._flipAt(this.move);
        this.flipping = this._flippingAt(this.move);
      }
      if (this.move >= span) this.phase = this.dead ? 'swell' : 'done';
    } else if (this.phase === 'swell') {
      this.swell = Math.min(1, this.swell + d / SWELL_S);
      if (this.swell >= 1) this.phase = 'burst';
    } else if (this.phase === 'burst') {
      this.burst = Math.min(1, this.burst + d / BURST_S);
      this.row = this.row.map((v, i) => Math.max(v, Math.min(1, this.burst * 5 - i * 0.7)));
      if (this.burst >= 1) { this.phase = 'done'; for (let i = 0; i < 5; i++) this.row[i] = 1; }
    }
    this._display(d);
    return this.phase !== ended ? ended : null;
  }

  /** The readouts count up, but the held value is only refreshed about once a second. */
  _display(d) {
    const p = this.phase === 'pour' ? 0.04
      : this.phase === 'move' ? 0.04 + 0.96 * (this.dead ? this.move / DEAD_S : this.move / MOVE_S)
      : 1;
    if (this.t - this._dispAt < 0.85 && this.phase !== 'done') return;
    this._dispAt = this.t;
    this.shown = { na: this.result.naG * p, gl: this.result.glG * p, water: this.result.water * p };
  }

  /** Carrier rotation and the bound pair, both pure functions of the run clock. */
  _flipAt(mv) {
    if (!this.cycles) return 0;
    const u = this.flipU;
    if (this.drink === 'sugar') return 0;
    return u < 0.22 ? 0 : u > 0.52 ? 1 : (u - 0.22) / 0.3;
  }

  _flippingAt(mv) {
    if (!this.cycles) return 0;
    const u = this.flipU;
    return u > 0.22 && u < 0.52 ? 1 : 0;
  }

  /** Where the kth carrier cycle's sodium and glucose are right now. */
  cycleAt(k) {
    const mv = this.move - k * CYCLE_T;
    if (mv < 0) return null;
    const u = Math.min(1, mv / CYCLE_T);
    if (u >= 0.88) return null;
    return u;
  }

  _makePourDots() {
    const d = DRINKS[this.drink];
    const out = [];
    const nNa = Math.round(d.na / 5), nGl = Math.round(d.gl / 8);
    for (let i = 0; i < nNa + nGl; i++) {
      const kind = i < nNa ? 'na' : 'gl';
      out.push({
        kind,
        x0: 60 + this.rnd() * 140,
        y0: L.chY0 - 30 - this.rnd() * 46,
        x1: 52 + this.rnd() * 152,
        y1: L.chY1 - 26 - this.rnd() * 96,
        d0: this.rnd() * 0.45,
        d1: 0.45 + this.rnd() * 0.5,
      });
    }
    return out;
  }

  _makeBloodDots() {
    const out = [];
    for (let i = 0; i < 20; i++) {
      out.push({ kind: i % 2 ? 'na' : 'gl', x: 470 + this.rnd() * 164, y: L.chY0 + 40 + this.rnd() * 200, ph: this.rnd() * 6 });
    }
    return out;
  }

  _makeRowDots() {
    return Array.from({ length: 5 }, () => Array.from({ length: 3 }, () => ({ x: this.rnd(), y: this.rnd(), ph: this.rnd() * 6 })));
  }
}

// -- Motes: sodium, glucose, water --------------------------------------------

export function drawNa(ctx, c, x, y, r = 7) {
  ctx.beginPath(); ctx.arc(x, y + 1.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s5, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s5; ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.36, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(c.s5, 0.62); ctx.fill();
  ctx.strokeStyle = darken(c.s5, 0.72);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.34, y + r * 0.06); ctx.lineTo(x + r * 0.34, y + r * 0.06);
  ctx.moveTo(x, y - r * 0.28); ctx.lineTo(x, y + r * 0.4);
  ctx.stroke();
}

export function drawGlucoseDot(ctx, c, x, y, r = 7) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 3;
    const px = x + Math.cos(a) * r, py = y + 1.6 + Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = darken(c.s2, 0.42); ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 3;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = c.s2; ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.26, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.s2, 0.62); ctx.fill();
}

export function drawWaterDot(ctx, c, x, y, r = 3.4) {
  ctx.beginPath(); ctx.arc(x, y + 1, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.water, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.water; ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.water, 0.7); ctx.fill();
}

const motes = { na: drawNa, gl: drawGlucoseDot, water: drawWaterDot };
export function drawMote(ctx, c, kind, x, y, r) { motes[kind](ctx, c, x, y, r); }

// -- Membrane, wall, cytoplasm ------------------------------------------------

function membrane(ctx, c, x, w, y0, y1) {
  rr(ctx, x - 2, y0 + 4, w, y1 - y0, 9);
  ctx.fillStyle = darken(mix(c.bgDeep, c.s1, 0.55), 0.45); ctx.fill();
  rr(ctx, x - 2, y0, w, y1 - y0, 9);
  ctx.fillStyle = mix(c.bgDeep, c.s1, 0.55); ctx.fill();
  ctx.fillStyle = lighten(mix(c.bgDeep, c.s1, 0.55), 0.3);
  ctx.fillRect(x - 1, y0 + 7, 4, y1 - y0 - 14);
  ctx.fillStyle = alpha(lighten(c.s2, 0.2), 0.75);
  for (let y = y0 + 12; y < y1 - 6; y += 13) {
    ctx.beginPath(); ctx.arc(x - 2 + w / 2, y, 3.2, 0, Math.PI * 2); ctx.fill();
  }
}

/**
 * The cell's face. mood: 'calm' (a small smile), 'strain' (a tight o, eyes
 * wide) or 'burst' (a wide-open mouth and sweat). Primitives only.
 */
function face(ctx, c, fx, fy, mood) {
  const wide = mood === 'strain' ? 1.16 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, fx + s * 21, fy, 11, 12 * wide, 0);
    ctx.fillStyle = lighten(mix(c.bgDeep, c.s4, 0.34), 0.8);
    ctx.fill();
    const px = fx + s * 21 + (mood === 'strain' ? 2.5 : 1), py = fy + 1.5;
    ellipse(ctx, px, py, 5.4, 6.2, 0);
    ctx.fillStyle = darken(mix(c.bgDeep, c.s4, 0.34), 0.75);
    ctx.fill();
    ellipse(ctx, px - 1.6, py - 2, 1.8, 1.8, 0);
    ctx.fillStyle = lighten(mix(c.bgDeep, c.s4, 0.34), 0.95);
    ctx.fill();
  }
  ctx.strokeStyle = darken(mix(c.bgDeep, c.s4, 0.34), 0.65);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'strain') ctx.arc(fx, fy + 27, 7, 0, Math.PI * 2);
  else if (mood === 'burst') ctx.arc(fx, fy + 22, 12, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(fx, fy + 17, 13, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, fx + s * 37, fy + 15, 8, 4.5, 0);
    ctx.fillStyle = alpha(mix(c.s4, c.bad, 0.4), 0.5);
    ctx.fill();
  }
  if (mood === 'burst') {
    ctx.strokeStyle = c.water;
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 0.55;
      ctx.beginPath();
      ctx.moveTo(fx + Math.cos(a) * 30, fy + Math.sin(a) * 30);
      ctx.lineTo(fx + Math.cos(a) * 46, fy + Math.sin(a) * 46);
      ctx.stroke();
    }
  }
}

function cytplasm(ctx, c, x0, x1, y0, y1, swell, burst, t, o = {}) {
  const mid = (x0 + x1) / 2;
  const w = (x1 - x0) * (1 + 0.09 * swell);
  const bulge = 5 * swell;
  const path = () => {
    ctx.beginPath();
    if (burst >= 1) {
      const rnd = mulberry32(99);
      ctx.moveTo(x0, y0 + 4);
      for (let i = 1; i <= 10; i++) {
        const yy = y0 + (y1 - y0) * (i / 10);
        const xx = x0 + 4 + rnd() * 14;
        ctx.lineTo(xx, yy);
      }
      ctx.lineTo(x1 - 5, y1 - 6); ctx.lineTo(mid, y1 + 2); ctx.lineTo(x0 + 5, y1 - 8);
      ctx.closePath();
    } else {
      ctx.moveTo(x0 + 12, y0 - bulge);
      ctx.quadraticCurveTo(mid, y0 - bulge - 4, x1 - 12, y0 - bulge);
      ctx.quadraticCurveTo(x1 + bulge, y0 + 30, x1 - bulge, y0 + 60);
      ctx.quadraticCurveTo(x1 - bulge, mid, x1, y1 - 40);
      ctx.quadraticCurveTo(x1 + bulge, y1 - 6, x1 - 14, y1 + bulge);
      ctx.quadraticCurveTo(mid, y1 + bulge + 5, x0 + 14, y1 + bulge);
      ctx.quadraticCurveTo(x0 - bulge, y1 - 6, x0, y1 - 44);
      ctx.quadraticCurveTo(x0 - bulge, y0 + 30, x0 + 12, y0 - bulge);
      ctx.closePath();
    }
  };
  path();
  ctx.fillStyle = darken(mix(c.bgDeep, c.s4, 0.34), burst >= 1 ? 0.5 : 0.32);
  ctx.save(); ctx.translate(0, 5); path(); ctx.fill(); ctx.restore();
  path();
  ctx.fillStyle = burst >= 1 ? mix(c.bgDeep, c.waste, 0.42) : mix(c.bgDeep, c.s4, 0.34);
  ctx.fill();
  if (burst < 1) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    for (const [ex, ey, rot] of [[x0 + 36, y0 + 150, -0.5], [x1 - 40, y0 + 152, 0.5], [x0 + 62, y1 - 44, 0.3]]) {
      ellipse(ctx, ex, ey, 19, 10, rot);
      ctx.fillStyle = mix(c.bgDeep, c.s8, 0.4);
      ctx.fill();
      ctx.strokeStyle = alpha(c.s8, 0.6);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 10, 4.5, rot, 0, Math.PI * 1.6);
      ctx.stroke();
    }
    // the nucleus, tucked under the face
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(mid - 40, y1 - 46, 27, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.s5, 0.34);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mid - 48, y1 - 54, 9, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.s5, 0.55);
    ctx.fill();
    face(ctx, c, mid + 4, y0 + 62, o.mood || 'calm');
    ctx.restore();
  }
  return w;
}

function fluid(ctx, c, x, w, y0, y1, level, t, seed) {
  const h = Math.max(0, (y1 - y0 - 8) * Math.min(1, level));
  if (h <= 1) return;
  const top = y1 - h;
  const col = mix(c.bgDeep, c.water, 0.4);
  rr(ctx, x + 4, top, w - 8, h, 7);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = lighten(c.water, 0.25);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    const px = x + 5 + (w - 10) * (i / 6);
    const py = top + Math.sin(t * 2 + i * 1.3 + seed) * 1.6;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
  return top;
}

// -- The three proteins --------------------------------------------------------

/** The sodium-glucose carrier: binds sodium and glucose, then flips (the real one takes two Na per glucose; one is drawn). */
export function drawCarrier(ctx, c, x, y, o = {}) {
  const flip = o.flip ?? 0;
  const bound = o.bound ?? false;
  const dead = o.dead ?? false;
  const body = dead ? mix(c.bgDeep, c.waste, 0.55) : c.s3;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(flip * Math.PI);
  // cushion, then the body
  rr(ctx, -18, -30, 36, 62, 13);
  ctx.fillStyle = darken(body, 0.36);
  ctx.fill();
  rr(ctx, -16, -32, 32, 60, 13);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -14, 9, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = lighten(body, 0.42);
  ctx.fill();
  // two binding pockets, gut side then blood side
  for (const py of [-13, 13]) {
    ctx.beginPath(); ctx.arc(-11, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(body, 0.45); ctx.fill();
    ctx.beginPath(); ctx.arc(11, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(body, 0.3); ctx.fill();
  }
  if (bound && !dead) {
    drawNa(ctx, c, -11, -13, 6.2);
    drawGlucoseDot(ctx, c, -11, 13, 6.2);
  }
  ctx.restore();
  if (dead) cross(ctx, x, y, 21, c.bad);
}

/** The sodium-potassium pump: spends a coin a cycle to push sodium out. */
export function drawPump(ctx, c, x, y, o = {}) {
  const on = o.on ?? true;
  const spin = o.spin ?? 0;
  const coin = o.coin ?? 0;
  const body = on ? c.s8 : mix(c.bgDeep, c.waste, 0.55);
  ctx.save();
  ctx.translate(x, y);
  rr(ctx, -19, -32, 38, 64, 14);
  ctx.fillStyle = darken(body, 0.36);
  ctx.fill();
  rr(ctx, -17, -34, 34, 62, 14);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -18, 10, 0, Math.PI * 2);
  ctx.fillStyle = lighten(body, 0.4);
  ctx.fill();
  // the rotor turns; nothing on it is a label
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 8, 17, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate(spin);
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(15, -6); ctx.lineTo(15, 6);
    ctx.closePath();
    ctx.fillStyle = darken(body, 0.28);
    ctx.fill();
  }
  ctx.restore();
  if (on && coin > 0) {
    const a = Math.min(1, coin);
    ctx.beginPath();
    ctx.arc(0, -18, 6 * a, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
    ctx.strokeStyle = darken(c.s2, 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
  if (!on) cross(ctx, x, y, 24, c.bad);
}

/** A water channel: a pore the water alone goes through. */
export function drawChannel(ctx, c, x, y, o = {}) {
  const dead = o.dead ?? false;
  const col = dead ? mix(c.bgDeep, c.waste, 0.55) : mix(c.glass, c.s7, 0.4);
  ctx.save();
  ctx.translate(x, y);
  rr(ctx, -15, -11, 30, 22, 8);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  rr(ctx, -13, -13, 26, 20, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -3, 8, 3.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.restore();
  if (dead) cross(ctx, x, y, 14, c.bad);
}

export function cross(ctx, x, y, r, col) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const [cc, dy, w] of [[darken(col, 0.35), 3, 4], [col, 0, 4]]) {
    ctx.strokeStyle = cc;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.72, y - r * 0.72 + dy); ctx.lineTo(x + r * 0.72, y + r * 0.72 + dy);
    ctx.moveTo(x + r * 0.72, y - r * 0.72 + dy); ctx.lineTo(x - r * 0.72, y + r * 0.72 + dy);
    ctx.stroke();
  }
  ctx.restore();
}

export function tick(ctx, c, x, y, r) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const [cc, dy, w] of [[darken(c.good, 0.35), 3, 4], [c.good, 0, 4]]) {
    ctx.strokeStyle = cc;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y + dy); ctx.lineTo(x - r * 0.12, y + r * 0.52 + dy);
    ctx.lineTo(x + r * 0.66, y - r * 0.55 + dy);
    ctx.stroke();
  }
  ctx.restore();
}

// -- The whole bench -----------------------------------------------------------

export function drawBench(ctx, c, t) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 20, 660, L.shelfY);
}

/**
 * The gut | cell | blood strip. o: { run, glass, showTags, label, squeeze }
 * Returns the cell's inner box so callers can hang labels off it.
 */
export function drawCell(ctx, c, t, o = {}) {
  const run = o.run;
  const y0 = L.chY0, y1 = L.chY1;
  const gw = L.gutX1 - L.gutX0, bw = L.bloodX1 - L.bloodX0;
  // the two outer fluids
  fluid(ctx, c, L.gutX0, gw, y0, y1, run ? run.gutLevel : 0, t, 0);
  fluid(ctx, c, L.bloodX0, bw, y0, y1, run ? 0.3 + 0.55 * Math.max(0, Math.min(1, run.result.water / 1000)) : 0, t, 2);
  // chamber rims
  for (const [x, w] of [[L.gutX0, gw], [L.bloodX0, bw]]) {
    rr(ctx, x - 5, y0 - 5, w + 10, y1 - y0 + 10, 13);
    ctx.fillStyle = alpha(c.bgSurface, 0.55);
    ctx.fill();
  }
  // the cell, its membranes and its organelles
  const swell = run ? run.swell : 0;
  const burst = run ? run.burst : 0;
  cytplasm(ctx, c, L.cellX0, L.cellX1, y0, y1, swell, burst, t, {
    mood: burst > 0 ? 'burst' : swell > 0.1 ? 'strain' : 'calm',
  });
  const wallShift = 11 * swell;
  if (burst >= 1) {
    for (const mx of [L.cellX0, L.cellX1 - L.wall]) {
      membrane(ctx, c, mx, L.wall, y0, y0 + 74);
      membrane(ctx, c, mx, L.wall, y1 - 62, y1);
    }
    ctx.save();
    ctx.strokeStyle = mix(c.bgDeep, c.waste, 0.7);
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 8]);
    rr(ctx, L.cellX0 + 8, y0 + 8, L.cellX1 - L.cellX0 - 16, y1 - y0 - 16, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    const rnd = mulberry32(57);
    for (let i = 0; i < 9; i++) {
      const dx = L.cellX0 + 10 + rnd() * (L.cellX1 - L.cellX0 - 20);
      const dy2 = y0 + 16 + rnd() * (y1 - y0 - 32);
      const r2 = 3 + rnd() * 5;
      ctx.beginPath(); ctx.arc(dx, dy2 + 1.5, r2, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.waste, 0.35); ctx.fill();
      ctx.beginPath(); ctx.arc(dx, dy2, r2, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.waste, 0.62); ctx.fill();
    }
    ctx.restore();
  } else {
    membrane(ctx, c, L.cellX0 + wallShift, L.wall, y0, y1);
    membrane(ctx, c, L.cellX1 - wallShift - L.wall, L.wall, y0, y1);
  }
  if (burst < 1) {
    const ex = L.cellX1 - wallShift - L.wall / 2;
    rr(ctx, ex - 15, EXIT_Y - 12, 30, 24, 9);
    ctx.fillStyle = darken(c.bgDeep, 0.25);
    ctx.fill();
    rr(ctx, ex - 13, EXIT_Y - 10, 26, 20, 8);
    ctx.fillStyle = mix(c.bgDeep, c.s1, 0.3);
    ctx.fill();
  }
  // proteins
  const dead = run ? run.dead : false;
  const carX = L.cellX0 + wallShift + L.wall / 2;
  const pumX = L.cellX1 - wallShift - L.wall / 2;
  drawCarrier(ctx, c, carX, CAR_Y, {
    flip: run ? run.flip : 0,
    bound: run ? !!run.cycles && run.flipping > 0 : false,
    dead,
  });
  drawPump(ctx, c, pumX, PUMP_Y, {
    on: run ? run.pumps : true,
    spin: run && run.pumps ? (run.busy ? run.move * 5.2 : 0) : 0,
    coin: run && run.pumps && run.busy ? Math.max(0, 1 - ((run.move * 3) % 1)) : 0,
  });
  for (const y of [CH_A_Y, CH_B_Y]) {
    drawChannel(ctx, c, carX, y, { dead: false });
    drawChannel(ctx, c, pumX, y, { dead: false });
  }
  return { carX, pumX };
}

export function drawChamberTags(ctx, c, t, dy = 0) {
  pill(ctx, c, 'gut', (L.gutX0 + L.gutX1) / 2, 88 + dy, { bg: c.s2, size: 14 });
  pill(ctx, c, 'gut-lining cell', L.centreX, 88 + dy, { bg: c.s4, size: 14 });
  pill(ctx, c, 'blood', (L.bloodX0 + L.bloodX1) / 2, 88 + dy, { bg: c.s6, size: 14 });
}

/** The two concentration chips, so the osmosis rule can be read off the picture. */
export function drawMolChips(ctx, c, drink, pumps, dy = 0) {
  const r = resultFor(drink, pumps);
  pill(ctx, c, `gut: ${Math.round(r.cg)}`, (L.gutX0 + L.gutX1) / 2, 138 + dy, { bg: c.s2, size: 14 });
  pill(ctx, c, `blood: ${M.bloodMol}`, (L.bloodX0 + L.bloodX1) / 2, 138 + dy, { bg: c.s6, size: 14 });
}

/**
 * The glass the learner drinks from, standing in the gut until they press the
 * button. o: { tilt, fill, stream, dropTo } - stream is the pour, 0..1.
 */
export function drawGlass(ctx, c, x, y, o = {}) {
  const tilt = o.tilt ?? 0;
  const fill = o.fill ?? 0;
  if (o.stream > 0) {
    const lx = -18 * Math.cos(tilt) + 58 * Math.sin(tilt);
    const ly = -18 * Math.sin(tilt) - 58 * Math.cos(tilt);
    const sx = x + lx, sy = y + ly;
    const to = o.dropTo ?? y;
    ctx.save();
    ctx.strokeStyle = c.water;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy + 2);
    ctx.quadraticCurveTo(sx + 4, (sy + to) / 2, sx + 2, to - 4);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  rr(ctx, -20, -54, 40, 54, 6);
  ctx.fillStyle = darken(c.glass, 0.4);
  ctx.fill();
  rr(ctx, -18, -58, 36, 54, 6);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.34);
  ctx.fill();
  if (fill > 0.02) {
    const h = 46 * fill;
    ctx.save();
    rr(ctx, -18, -58, 36, 54, 6);
    ctx.clip();
    rr(ctx, -16, -4 - h, 32, h + 6, 4);
    ctx.fillStyle = mix(c.bgDeep, c.water, 0.42);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-16, -4 - h); ctx.lineTo(16, -4 - h);
    ctx.strokeStyle = c.water;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.strokeStyle = lighten(c.glass, 0.2);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-13, -50); ctx.lineTo(-13, -8);
  ctx.moveTo(13, -50); ctx.lineTo(13, -8);
  ctx.stroke();
  ctx.restore();
}

// -- Running solute and water, drawn from the model -----------------------------

/** The dots that fall in while the drink is poured. */
export function drawPour(ctx, c, run, t) {
  if (!run.gutLevel) return;
  const top = L.chY1 - (L.chY1 - L.chY0 - 8) * run.gutLevel;
  for (const p of run._pourDots) {
    const u = (run.pour - p.d0) / (p.d1 - p.d0);
    if (u < 0) continue;
    let x, y;
    if (u >= 1) {
      x = p.x1 + Math.sin(t * 1.3 + p.d0 * 9) * 1.6;
      y = Math.max(p.y1, top + 14);
    } else {
      x = p.x0 + (p.x1 - p.x0) * u;
      y = p.y0 + (p.y1 - p.y0) * (u * u * 0.35 + u * 0.65);
    }
    drawMote(ctx, c, p.kind, x, y, 6.2);
  }
}

/** The pair the carrier is carrying right now, plus the ones already through. */
export function drawCarrierRun(ctx, c, run, t) {
  if (run.dead) return;
  const r = run.result;
  const top = L.chY1 - Math.max(0, (L.chY1 - L.chY0 - 8) * run.gutLevel) + 12;
  const y = CAR_Y;
  const path = (u) => {
    if (u < 0.25) return [140 + (250 - 140) * (u / 0.25), Math.min(y + 4, top + (y + 4 - top) * (u / 0.25))];
    if (u < 0.55) return [250 + (L.centreX - 250) * ((u - 0.25) / 0.3), y];
    if (u < 0.85) return [L.centreX + (L.bloodX0 + 26 - L.centreX) * ((u - 0.55) / 0.3), y + (EXIT_Y - y) * ((u - 0.55) / 0.3)];
    return [L.bloodX0 + 26 + (u - 0.85) * 60, EXIT_Y];
  };
  const cycles = run.cycles;
  for (let k = 0; k < cycles; k++) {
    const u = run.cycleAt(k);
    if (u == null) break;
    const [x, y2] = path(u);
    drawNa(ctx, c, x, y2 - 7, 6.4);
    drawGlucoseDot(ctx, c, x, y2 + 8, 6.4);
  }
  if (run.done && !run.dead) {
    const n = Math.min(16, Math.round(cycles * 2.6));
    for (let i = 0; i < n; i++) {
      const d = run._bloodDots[i];
      if (d.kind !== (i % 2 ? 'na' : 'gl')) continue;
      drawMote(ctx, c, d.kind, d.x, d.y, 6.4);
    }
  }
}

/** Salt with no carrier to ride on: a few slip in, the rest runs back out. */
export function drawLeak(ctx, c, run, t) {
  if (run.dead || !run.result.na || run.result.coupled || !run.busy) return;
  const u = Math.min(1, run.move / (DEAD_S * 0.6));
  for (let i = 0; i < 3; i++) {
    const k = Math.max(0, Math.min(1, u * 1.4 - i * 0.2));
    if (k <= 0 || k >= 1) continue;
    drawNa(ctx, c, L.centreX - (L.centreX - 200) * k, CAR_Y + 16 + i * 22, 6.2);
  }
  if (run.move > DEAD_S * 0.5) cross(ctx, L.cellX0 + 11, CAR_Y, 22, c.bad);
}

/** Glucose's own carrier: one molecule, and it crawls. */
export function drawSlowGlucose(ctx, c, run) {
  if (!run.result.slow || !run.busy) return;
  const u = Math.min(1, run.move / (MOVE_S * 0.85));
  if (u <= 0 || u >= 1) return;
  const x = 150 + (L.centreX + 30 - 150) * u;
  drawGlucoseDot(ctx, c, x, CAR_Y + 20, 6.4);
}

/** Water through the channels. dir = 1 gut to blood, -1 the other way. */
export function drawWater(ctx, c, run, t) {
  if (!run.busy || run.phase !== 'move') return;
  // Nothing crosses, so nothing is drawn. The sign test below has only two
  // branches, and with the pumps off resultFor returns water: 0 - a zero, not
  // a negative - which used to fall into the inward branch and stream water
  // into the blood while the read-out said "nothing crosses".
  const w = run.result.water;
  if (Math.abs(w) < 0.5) return;
  const dir = w < 0 ? -1 : 1;
  const n = 7;
  const rate = 0.6;
  for (const y of [CH_A_Y, CH_B_Y]) {
    for (let i = 0; i < n; i++) {
      const u = (run.move * rate + i / n) % 1;
      const x = dir > 0 ? L.cellX0 + 20 + u * (L.bloodX1 - L.cellX0 - 40) : L.cellX1 - 20 - u * (L.bloodX1 - L.cellX0 - 40);
      const jy = y + Math.sin(t * 4 + i) * 2.5;
      drawWaterDot(ctx, c, x, jy, 3.6);
      const a = dir > 0 ? 0 : Math.PI;
      ctx.save();
      ctx.translate(x + (dir > 0 ? 7 : -7), jy - 11);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-4.5, -4); ctx.lineTo(4.5, 0); ctx.lineTo(-4.5, 4);
      ctx.closePath();
      ctx.fillStyle = dir > 0 ? c.water : c.bad;
      ctx.fill();
      ctx.restore();
    }
  }
}

/** The cell filling with sodium and the water that follows it. */
export function drawSwell(ctx, c, run, t) {
  if (run.swell <= 0) return;
  const n = Math.round(run.swell * 9);
  const rnd = mulberry32(31);
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, rr2 = 26 + rnd() * 62;
    drawNa(ctx, c, L.centreX + Math.cos(a) * rr2, L.chY0 + 130 + Math.sin(a) * rr2 * 0.9, 6.4);
  }
  if (run.burst > 0) {
    const b = run.burst;
    ctx.save();
    ctx.globalAlpha = 1 - b;
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(L.centreX, (L.chY0 + L.chY1) / 2, 90 + 150 * b, 100 + 130 * b, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// -- The three readouts --------------------------------------------------------

const READ = [
  { title: 'sodium to blood', unit: 'g', max: 3, good: 2.4 },
  { title: 'glucose to blood', unit: 'g', max: 20, good: 8 },
  { title: 'water to blood', unit: 'mL', max: 1000, good: 400 },
];

function tier(v, goodAt) {
  if (v >= goodAt) return 'good';
  if (v > 0.5) return 'warning';
  return 'labelMuted';
}

/**
 * The three result cards. o: { shown, flash } - the numbers are the ones the
 * model is holding right now, never a value that changes every frame.
 */
export function drawReadouts(ctx, c, o = {}) {
  const s = o.shown || { na: 0, gl: 0, water: 0 };
  const vals = [s.na, s.gl, s.water];
  for (let i = 0; i < 3; i++) {
    const x = readX(i), y = L.readY, w = READ_W, h = L.readH;
    drawCard(ctx, c, x, y, w, h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(READ[i].title, x + 16, y + 16);
    const v = vals[i];
    const neg = v < -0.5;
    const key = neg ? 'bad' : tier(Math.abs(v), READ[i].good);
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c[key];
    ctx.textAlign = 'center';
    const txt = i === 2 ? millis(v) : grams(v);
    ctx.fillText(txt, x + w / 2, y + 44);
    // a bar, so the size of the result is read at a glance
    const bx = x + 16, bw = w - 32, by = y + h - 8;
    const frac = Math.max(-1, Math.min(1, v / READ[i].max));
    ctx.fillStyle = alpha(c.stroke, 0.5);
    rr(ctx, bx, by - 3, bw, 6, 3);
    ctx.fill();
    const fw = Math.abs(frac) * (i === 2 ? bw / 2 : bw);
    const fx = i === 2 ? (frac < 0 ? bx + bw / 2 - fw : bx + bw / 2) : bx;
    ctx.fillStyle = c[key];
    rr(ctx, fx, by - 3, Math.max(3, fw), 6, 3);
    ctx.fill();
    if (i === 2) {
      ctx.fillStyle = c.labelMuted;
      ctx.fillRect(bx + bw / 2 - 1, by - 7, 2, 14);
    }
  }
}

/** The running record along the bottom: each drink, and what it brought. */
export function drawRecord(ctx, c, results) {
  let x = 24;
  const head = pill(ctx, c, 'drunk', x, L.recordY, { bg: c.labelMuted, size: 14, align: 'left' });
  x = head.x0 + head.w + 10;
  for (const id of DRINK_IDS) {
    const got = results[id];
    const txt = got ? `${DRINKS[id].tag} ${Math.round(got.water)}` : DRINKS[id].tag;
    const key = !got ? 'empty' : got.water < 0 ? 'bad' : got.water > 400 ? 'good' : 'warning';
    const r = pill(ctx, c, txt, x, L.recordY, { bg: got ? c[key] : mix(c.bgDeep, c.labelMuted, 0.8), size: 14, align: 'left' });
    if (got && got.water > 400) sparkle(ctx, r.x0 + r.w + 6, L.recordY, 5, c.good);
    x = r.x0 + r.w + 8;
  }
}

// -- A row of gut-lining cells, for "every gut cell goes the same way" ----------

export function drawCellRow(ctx, c, o = {}) {
  const n = o.n ?? 5;
  const w = 56, h = 54, gap = 22;
  const total = n * w + (n - 1) * gap;
  const x0 = o.x ?? (L.centreX - total / 2);
  const y = o.y ?? 0;
  const row = o.row || [];
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (w + gap);
    const b = row[i] || 0;
    if (b >= 1) {
      const rnd = mulberry32(11 + i);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 2);
      for (let k = 1; k <= 6; k++) ctx.lineTo(x + 3 + rnd() * (w - 6), y + 2 + rnd() * 9);
      ctx.lineTo(x + w - 3, y + h * 0.55);
      ctx.lineTo(x + w - 8, y + h - 4);
      ctx.quadraticCurveTo(x + w / 2, y + h + 2, x + 7, y + h - 6);
      ctx.lineTo(x + 3, y + h * 0.6);
      ctx.closePath();
      ctx.fillStyle = darken(mix(c.bgDeep, c.waste, 0.5), 0.3);
      ctx.fill();
      ctx.strokeStyle = mix(c.bgDeep, c.waste, 0.72);
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      rr(ctx, x + 3, y + 4, w - 6, h - 9, 8);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k < 3; k++) {
        const px = x + 8 + rnd() * (w - 16), py = y + 8 + rnd() * (h - 18);
        ctx.beginPath(); ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.bgDeep, c.waste, 0.85); ctx.fill();
      }
      ctx.restore();
      continue;
    }
    const s = 1 + 0.12 * b;
    const hh = h * s;
    rr(ctx, x, y + (h - hh) + 4, w, hh, 9);
    ctx.fillStyle = darken(mix(c.bgDeep, c.s4, 0.26), 0.3);
    ctx.fill();
    rr(ctx, x, y + (h - hh), w, hh, 9);
    ctx.fillStyle = mix(c.bgDeep, c.s4, 0.26);
    ctx.fill();
    ctx.fillStyle = mix(c.bgDeep, c.s1, 0.55);
    ctx.fillRect(x + 2, y + (h - hh) + 4, 5, hh - 8);
    ctx.fillRect(x + w - 7, y + (h - hh) + 4, 5, hh - 8);
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, 11, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.s5, 0.34);
    ctx.fill();
  }
  return { x0, total, h, w, gap };
}

// -- A dial, in the course's shape ---------------------------------------------

/** A small right-pointing arrow, for chaining two chips together. */
export function chainArrow(ctx, c, x, y, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 8, y); ctx.lineTo(x + 6, y);
  ctx.moveTo(x + 6, y - 6); ctx.lineTo(x + 12, y); ctx.lineTo(x + 6, y + 6);
  ctx.stroke();
  ctx.restore();
}

export function drawDial(ctx, c, x, y, r, on, name, angle, hint, t, goodOn = false) {
  const good = on === goodOn;
  const ring = good ? c.good : c.bad;
  ctx.beginPath(); ctx.arc(x, y + 4, r + 8, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r + 8, 0, Math.PI * 2);
  ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = ring;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y + 3, r - 6, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.raised, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r - 6, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.raised, c.labelMuted, 0.25); ctx.fill();
  const a = -Math.PI / 2 + angle * 0.9;
  ctx.strokeStyle = ring;
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5);
  ctx.lineTo(x + Math.cos(a) * (r - 12), y + Math.sin(a) * (r - 12));
  ctx.stroke();
  pill(ctx, c, name, x, y - r - 30, { bg: c.labelMuted, size: 14 });
  pill(ctx, c, 'OFF', x - 32, y + r + 28, { bg: !on ? c.bad : c.labelMuted, size: 14 });
  pill(ctx, c, 'ON', x + 30, y + r + 28, { bg: on ? c.good : c.labelMuted, size: 14 });
  if (hint) pill(ctx, c, 'turn the dial', x - 60, y + r + 28, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
}

// -- A compact three-chamber cell, for the three-drink comparison --------------

export function drawMini(ctx, c, x, y, w, h, drink, t, o = {}) {
  const r = resultFor(drink, true);
  const gw = w * 0.34, cw = w * 0.32, bwid = w * 0.34;
  const gutX = x, cellX = x + gw, bloodX = x + gw + cw;
  drawCard(ctx, c, x, y, w, h, o.dim ? 0.7 : 1);
  fluid(ctx, c, gutX, gw, y + 8, y + h - 8, 0.82, t, 0);
  const prog = o.prog ?? 1;
  fluid(ctx, c, bloodX, bwid, y + 8, y + h - 8, 0.18 + Math.max(0, r.water) / 1000 * 0.7 * prog, t, 1);
  const col = mix(c.bgDeep, c.s4, 0.26);
  rr(ctx, cellX + 4, y + 8, cw - 8, h - 16, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = mix(c.bgDeep, c.s1, 0.55);
  ctx.fillRect(cellX + 4, y + 8, 6, h - 16);
  ctx.fillRect(cellX + cw - 10, y + 8, 6, h - 16);
  const d = DRINKS[drink];
  const rnd = mulberry32(drink.length * 7 + 3);
  const spot = () => [gutX + 12 + rnd() * (gw - 24), y + h - 20 - rnd() * (h - 44)];
  for (let i = 0, n = Math.min(4, Math.round(d.na / 12)); i < n; i++) { const [px, py] = spot(); drawNa(ctx, c, px, py, 5); }
  for (let i = 0, n = Math.min(4, Math.round(d.gl / 20)); i < n; i++) { const [px, py] = spot(); drawGlucoseDot(ctx, c, px, py, 5); }
  // the same three proteins, small
  const carX = cellX + 7, pumX = cellX + cw - 7;
  rr(ctx, carX - 5, y + h / 2 - 20, 10, 40, 5);
  ctx.fillStyle = c.s3; ctx.fill();
  rr(ctx, pumX - 6, y + h / 2 - 20, 12, 40, 6);
  ctx.fillStyle = c.s8; ctx.fill();
  for (const py of [y + h / 2 - 20, y + h / 2 + 20]) {
    rr(ctx, carX - 4, py - 4, 8, 8, 3);
    ctx.fillStyle = mix(c.glass, c.s7, 0.4); ctx.fill();
    rr(ctx, pumX - 4, py - 4, 8, 8, 3);
    ctx.fillStyle = mix(c.glass, c.s7, 0.4); ctx.fill();
  }
  const got = (r.na + r.gl) * prog;
  for (let i = 0; i < Math.min(5, Math.round(got / 20)); i++) {
    const px = bloodX + 12 + rnd() * (bwid - 22), py = y + h - 20 - rnd() * (h - 40);
    drawMote(ctx, c, i % 2 ? 'na' : 'gl', px, py, 5);
  }
  for (let i = 0; i < Math.round(3 * prog); i++) drawWaterDot(ctx, c, bloodX + 12 + rnd() * (bwid - 22), y + h - 18 - rnd() * (h - 36), 3);
  pill(ctx, c, 'gut', gutX + 30, y + 18, { bg: c.s2, size: 14 });
  pill(ctx, c, 'blood', x + w - 34, y + 18, { bg: c.s6, size: 14 });
  if (o.hot) {
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 13);
    ctx.stroke();
  }
}

// -- History: the recipe, and the number ---------------------------------------

export function drawRecipeCard(ctx, c, x, y, w, h, which, age) {
  const q = popAt(age, 0.15 + which * 0.22) || { scale: 1, alpha: 1 };
  ctx.save();
  ctx.globalAlpha *= q.alpha;
  drawCard(ctx, c, x, y, w, h);
  const cx = x + w / 2, cy = y + 40;
  if (which === 0) {
    rr(ctx, cx - 26, cy - 26, 52, 60, 9);
    ctx.fillStyle = darken(c.glass, 0.4); ctx.fill();
    rr(ctx, cx - 23, cy - 30, 46, 60, 9);
    ctx.fillStyle = mix(c.bgDeep, c.glass, 0.22); ctx.fill();
    ctx.save();
    rr(ctx, cx - 23, cy - 30, 46, 60, 9);
    ctx.clip();
    rr(ctx, cx - 20, cy - 2, 40, 30, 5);
    ctx.fillStyle = mix(c.bgDeep, c.water, 0.45); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = c.water; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx - 20, cy - 2); ctx.lineTo(cx + 20, cy - 2); ctx.stroke();
    ctx.strokeStyle = c.glass; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx - 13, cy - 22); ctx.lineTo(cx - 13, cy - 6); ctx.stroke();
  } else {
    ctx.save();
    ctx.translate(cx, cy - 4);
    ctx.rotate(which === 1 ? -0.3 : 0.3);
    rr(ctx, -28, -6, 60, 13, 6);
    ctx.fillStyle = darken(c.waste, 0.3); ctx.fill();
    rr(ctx, -30, -9, 60, 13, 6);
    ctx.fillStyle = mix(c.bgDeep, c.waste, 0.55); ctx.fill();
    ellipse(ctx, -32, -2, 13, 9, 0);
    ctx.fillStyle = darken(c.waste, 0.2); ctx.fill();
    ellipse(ctx, -32, -4, 11, 7, 0);
    ctx.fillStyle = which === 1 ? mix(c.bgDeep, c.s2, 0.4) : mix(c.bgDeep, c.glass, 0.4);
    ctx.fill();
    const grain = which === 1 ? c.s2 : lighten(c.glass, 0.3);
    for (const [dx, dy] of [[-37, -7], [-30, -3], [-39, 0]]) {
      rr(ctx, dx, dy, 5, 5, 1.5);
      ctx.fillStyle = grain; ctx.fill();
    }
    ctx.restore();
  }
  pill(ctx, c, ['1 litre', '6 tsp', 'half a tsp'][which], cx, y + 92, { bg: c.s2, size: 15 });
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 16);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(['clean water', 'sugar', 'salt'][which], cx, y + 130);
  ctx.restore();
}
