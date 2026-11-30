/**
 * ShortCircuitKit - Book III.9.5, "The short circuit": everything the two
 * BuildABatteryScene (short / short-labelled) scenes draw and tick, in one file.
 * The scene files import from here and export only their scene class.
 *
 * The same zinc-copper cell the shelf built in Book III.9.1, at bench size: a
 * load on the wire (a motor lifting a weight, an LED, a bare wire, or nothing),
 * the two thermometers the Lens names, and a diya panel that draws the flame as
 * the same circuit - a drawing, which is the point of the lesson and not a fact
 * about wicks.
 *
 * The model is a pure function of (load, t): one minute compressed to RUN_T
 * seconds, so a run always ends at the same totals and the scene comes to rest
 * by itself. Shares of the fall per load:
 *   motor      75% lifted weight, 25% heat          1.0x zinc
 *   led         60% light,        40% heat          0.9x zinc
 *   bare wire   0 work,           100% heat         2.2x zinc (nothing slows the flow)
 *   no load     no path, so no current             nothing used
 * The empty run is not a dead one: the volts belong to the two metals
 * (III.9.2), so the meter would still read 1.1 V across the open strips.
 * Only the current is gone.
 * Colours come from StoryKit tokens only; no hex reaches a canvas.
 */
import {
  alpha, mix, darken, lighten, font, rr, ellipse, pill, leader, mulberry32,
  drawWall, drawShelf, drawCard, drawFlame, popAt,
} from '../shared/StoryKit.js';

// -- Layout (design space 680 x 520) ----------------------------------------------------

export const L = {
  znX: 140, cuX: 300, stripW: 22, stripTop: 142, stripBot: 292,
  beaker: { x: 96, y: 168, w: 236, h: 136 },       // rim y, height to the base
  waterY: 192,
  topY: 58, midY: 84, bendX: 372,                  // the wire's two runs and its corner
  socketL: 332, socketR: 360, loadX: 346,          // the gap where the load sits
  motor: { yLow: 292, yHigh: 208 },                // the weight's travel, up the post
  wireTh: { x: 366, y: 92 },                       // the thermometer clipped under the wire's return run
  waterTh: { x: 108 },                             // its bulb sits in the water
  shelfY: 306,
  panel: { x: 400, y: 128, w: 260, h: 296 },       // the diya panel
  bowl: { x: 530, y: 248 },                        // the diya's bowl
  gauges: { x: 18, y: 328, w: 352, h: 174 },       // the readout card under the bench
  chipX0: 400, chipX1: 660, chipY: [448, 484],     // the two callout rows, under the panel
};

// One simulated minute, in seconds. Deliberately short: the player's autoplay
// gives a beat as little as ~3.5 s before it moves on, so a longer run was cut
// off before the minute ended and the three bars never reached their final
// values. At 2.8 s the run lands inside the tightest window, and the settled
// readout then sits on screen for the rest of it. Stepping by hand still gives
// the full minute, and "Run one minute" re-runs it at this pace too.
export const RUN_T = 2.8;
const SEED = 11;

// -- The loads: the same fall, spent differently -----------------------------------------

export const LOADS = {
  motor: { name: 'motor', rate: 1.0, work: 0.75, heat: 0.25, light: 0, zinc: 1.0 },
  led:   { name: 'LED', rate: 0.9, work: 0, heat: 0.40, light: 0.60, zinc: 0.9 },
  wire:  { name: 'bare wire', rate: 2.2, work: 0, heat: 1.0, light: 0, zinc: 2.2 },
  none:  { name: 'no load', rate: 0, work: 0, heat: 0, light: 0, zinc: 0 },
};

// -- The model ----------------------------------------------------------------------------

export class Cell {
  constructor() {
    const rnd = mulberry32(SEED);
    this.dots = [];
    for (let i = 0; i < 14; i++) this.dots.push({ off: rnd(), sp: 0.75 + rnd() * 0.5 });
    this.reset({});
  }

  reset(o = {}) {
    this.load = o.load ?? 'none';
    this.t = 0;
    this.running = false;
    this.progress = 0;      // 0..1 through the compressed minute
    this.lift = 0;          // 0..1 of the weight's travel (the motor only)
    this.waterC = 0;        // degrees the water has risen
    this.wireC = 0;         // degrees the wire has risen
    this.zinc = 0;          // grams eaten during this run
    this.lit = 0;           // LED brightness, 0..1
  }

  get def() { return LOADS[this.load]; }
  get flowing() { return this.running && this.def.rate > 0; }
  get speed() { return this.def.rate * 0.16; }

  /** Start the one simulated minute afresh with this load. */
  start(load = this.load) {
    this.load = load;
    this.t = 0;
    this.progress = 0;
    this.lift = 0;
    this.waterC = 0;
    this.wireC = 0;
    this.zinc = 0;
    this.lit = 0;
    this.running = true;    // an open circuit runs too - an empty, flat minute
  }

  /** Advance by d seconds. Returns 'end' on the frame the minute completes. */
  step(d) {
    if (!this.running) return null;
    this.t += d;
    const u = Math.min(1, this.t / RUN_T);
    const z = this.def;
    this.progress = u;
    this.lift = u * z.work;
    this.waterC = 3.0 * u * z.heat;
    this.wireC = (this.load === 'wire' ? 26 : 8) * u * z.heat;
    this.zinc = 0.6 * u * z.zinc;
    this.lit = this.running && z.light > 0 ? z.light : 0;
    if (this.t >= RUN_T) { this.running = false; return 'end'; }
    return null;
  }

  /** How far the zinc strip has been eaten away, 0..1 (III.9.1 drew this bite). */
  get eaten() { return Math.min(1, this.zinc / 1.6); }

  /** How red the wire glows, 0..1: only the short runs hot. */
  wireGlow() { return this.load === 'wire' ? Math.min(1, this.wireC / 26) : 0; }

  /** The wire from the zinc terminal, through the load, to the copper terminal. */
  path() {
    return [
      [L.znX, L.stripTop], [L.znX, L.topY], [L.socketL, L.topY], [L.socketR, L.topY],
      [L.bendX, L.topY], [L.bendX, L.midY], [L.cuX, L.midY], [L.cuX, L.stripTop],
    ];
  }
}

// -- Small helpers --------------------------------------------------------------------------

/** A point along a polyline, by arc length (u over 0..1). */
function poly(pts, u) {
  const seg = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d); total += d;
  }
  let want = Math.max(0, Math.min(0.9999, u)) * total;
  for (let i = 0; i < seg.length; i++) {
    if (want <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? want / seg[i] : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    }
    want -= seg[i];
  }
  return pts[0];
}

export function zincCol(c) { return mix(c.s1, c.label, 0.28); }
export function copperCol(c) { return mix(c.s8, c.label, 0.12); }

// -- The cell ---------------------------------------------------------------------------------

/** The salt water, with a wobbling surface. */
export function drawVessel(ctx, c, cell) {
  const b = L.beaker, sy = L.waterY;
  ctx.save();
  rr(ctx, b.x + 4, sy, b.w - 8, b.y + b.h - sy - 5, 7);
  ctx.clip();
  const g = ctx.createLinearGradient(0, sy, 0, b.y + b.h);
  g.addColorStop(0, alpha(c.water, 0.34));
  g.addColorStop(1, alpha(c.water, 0.2));
  ctx.fillStyle = g;
  ctx.fillRect(b.x, sy, b.w, b.y + b.h - sy);
  ctx.restore();
  ctx.beginPath();
  for (let x = b.x + 8; x <= b.x + b.w - 8; x += 7) {
    const yy = sy + Math.sin(x * 0.09 + cell.t * 1.6) * 1.5;
    if (x === b.x + 8) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.strokeStyle = alpha(lighten(c.water, 0.45), 0.85);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Both strips with their terminal tabs; the zinc gets bitten away as the run runs. */
export function drawStrips(ctx, c, cell) {
  const side = (x, col, eaten) => {
    const w = L.stripW * (1 - 0.28 * eaten);
    const h = L.stripBot - L.stripTop;
    rr(ctx, x - w / 2, L.stripTop + 4, w, h, 6);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, x - w / 2, L.stripTop, w, h, 6);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x - w / 2 + 3, L.stripTop + 5, Math.max(3, w * 0.22), h - 12, 3);
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.7);
    ctx.fill();
    rr(ctx, x - 7, L.stripTop - 8, 14, 12, 4);       // the terminal tab the wire grips
    ctx.fillStyle = darken(col, 0.16);
    ctx.fill();
    if (eaten > 0.05) {
      ctx.beginPath();
      const bite = 2 + eaten * 7;
      for (let k = 0; k <= 5; k++) {
        const yy = L.stripTop + 8 + k * h * 0.15;
        const off = k % 2 ? bite : 0;
        if (k === 0) ctx.moveTo(x - w / 2 + off, yy); else ctx.lineTo(x - w / 2 + off, yy);
      }
      ctx.strokeStyle = darken(col, 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };
  side(L.znX, zincCol(c), cell.eaten);
  side(L.cuX, copperCol(c), 0);
}

/** The glass in front: sides, rim, base - so the strips read as inside it. */
export function drawGlass(ctx, c) {
  const b = L.beaker;
  ctx.beginPath();
  ctx.moveTo(b.x + 5, b.y - 8);
  ctx.lineTo(b.x + 1, b.y + b.h - 7);
  ctx.quadraticCurveTo(b.x + 1, b.y + b.h, b.x + 11, b.y + b.h);
  ctx.lineTo(b.x + b.w - 11, b.y + b.h);
  ctx.quadraticCurveTo(b.x + b.w - 1, b.y + b.h, b.x + b.w - 1, b.y + b.h - 7);
  ctx.lineTo(b.x + b.w - 5, b.y - 8);
  ctx.strokeStyle = alpha(c.glass, 0.8);
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(b.x - 2, b.y - 8);
  ctx.lineTo(b.x + b.w + 2, b.y - 8);
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 4;
  ctx.stroke();
}

/** The wire's two runs, tinted warmer as the short heats them. */
export function drawWire(ctx, c, cell) {
  const glow = cell.wireGlow();
  const col = glow > 0.02 ? mix(c.labelMuted, c.flame, Math.min(0.85, glow)) : c.labelMuted;
  const open = cell.load === 'none';
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(L.znX, L.stripTop - 3);
  ctx.lineTo(L.znX, L.topY);
  ctx.lineTo(open ? L.socketL - 8 : L.socketL, L.topY);
  ctx.stroke();
  ctx.beginPath();
  if (!open) ctx.moveTo(L.socketL, L.topY); else ctx.moveTo(L.socketR + 8, L.topY);
  ctx.lineTo(L.socketR, L.topY);
  ctx.lineTo(L.bendX, L.topY);
  ctx.lineTo(L.bendX, L.midY);
  ctx.lineTo(L.cuX, L.midY);
  ctx.lineTo(L.cuX, L.stripTop - 3);
  ctx.stroke();
}

/** The blue dots the Lens draws electrons with - faster on the bare wire. */
export function drawElectrons(ctx, c, cell) {
  if (!cell.flowing) return;
  const pts = cell.path();
  for (const d of cell.dots) {
    const u = (d.off + cell.t * cell.speed * d.sp) % 1;
    const [x, y] = poly(pts, u);
    ctx.beginPath();
    ctx.arc(x, y + 1.5, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s1, 0.55);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ellipse(ctx, x - 1.3, y - 1.6, 1.6, 1, -0.5);
    ctx.fillStyle = alpha(lighten(c.s1, 0.85), 0.85);
    ctx.fill();
  }
}

// -- The load: what the learner hangs on the wire ---------------------------------------------

/** The two sockets the wire ends in, on either side of the load. */
function drawSockets(ctx, c) {
  for (const x of [L.socketL, L.socketR]) {
    rr(ctx, x - 6, L.topY - 7, 12, 14, 4);
    ctx.fillStyle = mix(c.raised, c.labelMuted, 0.4);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.5;
    rr(ctx, x - 6, L.topY - 7, 12, 14, 4);
    ctx.stroke();
  }
}

/** The LED, drawn as in III.9.1 - it earns its light when the run lights it. */
function drawLedLoad(ctx, c, cell) {
  const x = L.loadX, y = L.topY, b = cell.lit;
  if (b > 0.01) {
    ctx.beginPath();
    ctx.arc(x, y - 12, 26 + 14 * b, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.14 * b);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 8);
  ctx.lineTo(x - 16, y - 3);
  ctx.arc(x, y - 3, 16, Math.PI, 0);
  ctx.lineTo(x + 16, y + 8);
  ctx.closePath();
  ctx.fillStyle = b > 0.01 ? c.warning : mix(c.raised, c.waste, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 3, 16, Math.PI, 0);
  ctx.strokeStyle = darken(b > 0.01 ? c.warning : c.raised, 0.4);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ellipse(ctx, x - 5, y - 10, 4.5, 2.6, -0.6);
  ctx.fillStyle = alpha(lighten(c.label, 0.75), 0.5);
  ctx.fill();
}

/** The motor: a drum on the wire, a cord, a weight climbing its post. */
function drawMotorLoad(ctx, c, cell) {
  const m = L.motor, x = L.loadX;
  // the post the weight climbs, marked faintly
  ctx.beginPath();
  ctx.setLineDash([3, 5]);
  ctx.moveTo(x, m.yLow + 8);
  ctx.lineTo(x, L.topY + 26);
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  // the weight, at lift x its travel
  const wy = m.yLow - (m.yLow - m.yHigh) * cell.lift;
  const col = mix(c.s5, c.label, 0.18);
  rr(ctx, x - 15, wy + 2, 30, 24, 5);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  rr(ctx, x - 15, wy - 2, 30, 24, 5);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, wy + 10, 4, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  // the cord, from the weight to the drum
  ctx.beginPath();
  ctx.moveTo(x, wy - 2);
  ctx.lineTo(x, L.topY + 12);
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2;
  ctx.stroke();
  // the motor body, straddling the wire
  ctx.beginPath();
  ctx.arc(x, L.topY + 3, 22, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.raised, 0.28);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, L.topY - 1, 22, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.raised, c.labelMuted, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, L.topY - 1, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.raised, 0.18);
  ctx.fill();
  const a = cell.flowing ? cell.t * cell.speed * 26 : 0;   // the drum turns while the run runs
  ctx.save();
  ctx.translate(x, L.topY - 1);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(-8, 0); ctx.lineTo(8, 0);
  ctx.moveTo(0, -8); ctx.lineTo(0, 8);
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A bare wire link bridging the sockets - the short. */
function drawWireLoad(ctx, c, cell) {
  const glow = cell.wireGlow();
  const col = glow > 0.02 ? mix(c.labelMuted, c.flame, Math.min(0.9, glow)) : c.labelMuted;
  if (glow > 0.15) {
    ctx.beginPath();
    ctx.moveTo(L.socketL, L.topY);
    ctx.lineTo(L.socketR, L.topY);
    ctx.strokeStyle = alpha(c.flame, 0.4 * glow);
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(L.socketL, L.topY);
  ctx.lineTo(L.socketR, L.topY);
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The load, whatever the dial says it is. */
export function drawLoad(ctx, c, cell) {
  drawSockets(ctx, c);
  if (cell.load === 'led') drawLedLoad(ctx, c, cell);
  else if (cell.load === 'motor') drawMotorLoad(ctx, c, cell);
  else if (cell.load === 'wire') drawWireLoad(ctx, c, cell);
  else {
    ctx.font = font(c, 800, 12);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.fillText('open', L.loadX, L.topY - 14);   // the gap; the path is broken
    ctx.textAlign = 'left';
  }
}

// -- The two thermometers the Lens names --------------------------------------------------------

function thermometer(ctx, c, x, bulbY, stemTop, fill, scale) {
  const k = Math.max(0, Math.min(1, fill / scale));
  rr(ctx, x - 5, stemTop, 10, bulbY - stemTop, 5);
  ctx.fillStyle = alpha(c.glass, 0.3);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 2;
  rr(ctx, x - 5, stemTop, 10, bulbY - stemTop, 5);
  ctx.stroke();
  const h = Math.max(0, bulbY - 8 - stemTop) * k;
  if (h > 1) {
    rr(ctx, x - 2.5, bulbY - 8 - h, 5, h, 2.5);
    ctx.fillStyle = c.bad;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, bulbY, 8, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bad, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, bulbY, 6, 0, Math.PI * 2);
  ctx.fillStyle = c.bad;
  ctx.fill();
}

/** The water thermometer and the wire thermometer, filled from the model. */
export function drawThermometers(ctx, c, cell) {
  const w = L.wireTh;
  ctx.beginPath();                                   // its clip, gripping the wire's return run
  ctx.moveTo(w.x, L.midY);
  ctx.lineTo(w.x, w.y);
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  thermometer(ctx, c, w.x, w.y + 56, w.y, cell.wireC, 26);
  const sy = L.waterY;
  thermometer(ctx, c, L.waterTh.x, sy + 78, sy - 40, cell.waterC, 6);
}

// -- The readout card: work done, heat made, zinc used -----------------------------------------

/** The words the three readouts settle on for one minute at this load. */
export function readoutWords(c, load) {
  if (load === 'motor') return { work: ['weight up', c.good], heat: ['warm', c.warning], zinc: ['some', c.s1] };
  if (load === 'led') return { work: ['nothing', c.bad], heat: ['lukewarm', c.warning], zinc: ['some', c.s1] };
  if (load === 'wire') return { work: ['nothing', c.bad], heat: ['hot!', c.bad], zinc: ['fast!', c.bad] };
  return { work: ['nothing', c.bad], heat: ['cool', c.s3], zinc: ['none', c.s3] };
}

/** The card under the bench: three bars while the run runs, three words when it ends. */
export function drawGauges(ctx, c, cell, o = {}) {
  const g = L.gauges;
  drawCard(ctx, c, g.x, g.y, g.w, g.h);
  // the minute hand, turning while the run runs
  ctx.beginPath();
  ctx.arc(42, 350, 11, 0, Math.PI * 2);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(42, 350);
  const a = -Math.PI / 2 + cell.progress * Math.PI * 2;
  ctx.lineTo(42 + Math.cos(a) * 8, 350 + Math.sin(a) * 8);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  pill(ctx, c, 'one minute, fast', g.x + g.w - 16, 350, { bg: c.s2, size: 12, align: 'right' });
  // All three bars are SHARES, not amounts: each is divided by the largest
  // value that readout can reach on this cell, so a full bar means "all of
  // this one that the cell can give", not "more than the next bar". The
  // thermometers beside them are the amounts. The wire runs 8x hotter than
  // the water for the same heat share, so HEAT MADE reads off the water.
  const cols = [
    { t: 'WORK DONE', cx: 73, col: c.good, f: cell.lift / 0.75, hint: 'the weight' },
    { t: 'HEAT MADE', cx: 194, col: c.flame, f: cell.waterC / 3.0, hint: 'the water' },
    { t: 'ZINC USED', cx: 315, col: c.s1, f: cell.zinc / 1.32, hint: 'the zinc strip' },
  ];
  ctx.textAlign = 'center';
  cols.forEach((col, i) => {
    ctx.font = font(c, 800, 11);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(col.t, col.cx, 383);
    rr(ctx, col.cx - 48, 396, 96, 8, 4);
    ctx.fillStyle = alpha(c.stroke, 0.4);
    ctx.fill();
    const f = Math.max(0, Math.min(1, col.f));
    if (f > 0.015) {
      rr(ctx, col.cx - 48, 396, Math.max(6, 96 * f), 8, 4);
      ctx.fillStyle = col.col;
      ctx.fill();
    }
    ctx.font = font(c, 700, 11);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(col.hint, col.cx, 420);
    if (o.endAge >= 0) {
      const p = popAt(o.endAge, 0.15 + i * 0.3);
      const w = readoutWords(c, cell.load)[['work', 'heat', 'zinc'][i]];
      if (p) pill(ctx, c, w[0], col.cx, 452, { bg: w[1], size: 12, scale: p.scale, alpha: p.alpha });
    }
  });
  ctx.textAlign = 'left';
}

// -- The diya panel: the flame drawn as the same circuit ----------------------------------------

export function drawDiya(ctx, c, cell, t, o = {}) {
  const p = L.panel;
  drawCard(ctx, c, p.x, p.y, p.w, p.h);
  if (o.accent) {
    rr(ctx, p.x - 2, p.y - 2, p.w + 4, p.h + 4, 13);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  pill(ctx, c, 'the diya', p.x + p.w / 2, 152, { bg: c.flame, size: 14 });
  pill(ctx, c, 'a drawing', p.x + p.w - 8, 412, { bg: c.raised, ink: c.labelMuted, size: 11, align: 'right' });
  // fuel hands electrons to oxygen, in the drawing's own arrows
  pill(ctx, c, 'oil', 486, 196, { bg: c.s8, size: 12 });
  pill(ctx, c, 'air', 574, 196, { bg: c.s2, size: 12 });
  for (let i = 0; i < 3; i++) {
    const u = (cell.t * 0.45 + i / 3) % 1;
    ctx.beginPath();
    ctx.arc(502 + 20 * u, 196 + 26 * u, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(540 + 20 * u, 222 - 26 * u, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = c.s1;
    ctx.fill();
  }
  // the clay bowl and its flame
  const b = L.bowl;
  const clay = mix(c.s8, c.waste, 0.45);
  ellipse(ctx, b.x, b.y + 4, 38, 11);
  ctx.fillStyle = darken(clay, 0.3);
  ctx.fill();
  ellipse(ctx, b.x, b.y, 38, 11);
  ctx.fillStyle = clay;
  ctx.fill();
  ellipse(ctx, b.x, b.y - 2, 28, 6.5);
  ctx.fillStyle = darken(clay, 0.45);
  ctx.fill();
  rr(ctx, b.x - 4, b.y - 16, 8, 14, 3);
  ctx.fillStyle = darken(c.waste, 0.3);
  ctx.fill();
  drawFlame(ctx, c, b.x, b.y - 14, 1.05, t);
  // the panel's own readout, kept by the drawing
  pill(ctx, c, 'work: zero', b.x, 300, { bg: c.bad, size: 13 });
  pill(ctx, c, 'all of it: heat + light', b.x, 330, { bg: c.warning, size: 13 });
  if (o.link) leader(ctx, p.x + 4, p.y + 4, 358, 66, c.accent);
}

// -- The callout rows ---------------------------------------------------------------------------

function chipW(ctx, c, text, size) {
  ctx.font = font(c, 800, size);
  return ctx.measureText(text).width + 24;
}

/** Left-flowing chips with one right-pinned chip. Nothing may touch: on
 *  crowding, the pinned chip steps out first, then the middle chips drop. */
export function drawChipRow(ctx, c, items, y, right, t) {
  const x0 = L.chipX0, x1 = L.chipX1;
  const keep = items.slice();
  let rightOn = !!right;
  const used = () => (rightOn ? chipW(ctx, c, right.text, 14) + 8 : 0)
    + keep.reduce((s, it) => s + chipW(ctx, c, it.text, it.size ?? 14) + 8, 0);
  while (keep.length && x0 + used() > x1 + 2) {
    if (rightOn) rightOn = false;
    else if (keep.length > 1) keep.splice(1, 1);
    else break;
  }
  let px = x0;
  for (const it of keep) {
    const o = { bg: it.bg, size: it.size ?? 14, align: 'left', ...(it.pop || {}) };
    if (it.pulse) o.scale = 1 + 0.05 * Math.sin(t * 5);
    const r = pill(ctx, c, it.text, px, y, o);
    px = r.x0 + r.w + 8;
  }
  if (rightOn) pill(ctx, c, right.text, x1, y, { bg: right.bg, size: 14, align: 'right' });
}

// -- The whole bench ------------------------------------------------------------------------------

/** Everything: wall, shelf, panel, cell, thermometers, readout card. */
export function drawCell(ctx, c, cell, t, o = {}) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 0, 680, L.shelfY);
  drawDiya(ctx, c, cell, t, o.panel || {});
  drawVessel(ctx, c, cell);
  drawStrips(ctx, c, cell);
  drawGlass(ctx, c);
  drawWire(ctx, c, cell);
  drawLoad(ctx, c, cell);
  drawElectrons(ctx, c, cell);
  drawThermometers(ctx, c, cell);
  if (o.readout) drawGauges(ctx, c, cell, o.readout);
}