/**
 * StaircaseKit - the L05-06-01 family (StaircaseScene, -labelled, -one-drop).
 *
 * One glucose, seen as the Hill from Book III.8: ninety coins' worth of drop
 * from glucose at the top to carbon dioxide plus water at the bottom. The cell
 * is a box of water with a thermometer in it. The fall is broken into N steps;
 * every step has one wheel, and one wheel can lift one coin's worth (IV.6 L04).
 * So N steps catch min(N, CEILING) coins and the rest arrives as heat, all of it
 * inside a wall - which is the whole difference from the flame.
 *
 * Ninety, not thirty: a real cell traps about thirty ATP out of a glucose, and
 * lets the other two thirds leave as heat. A thirty-coin fall would make the
 * staircase lossless, which is the one thing the seed is not.
 *
 * The model numbers (chosen for this course, not measured):
 *   TOTAL_COINS   90   one glucose, in coins' worth of fall
 *   CEILING       30   past this a step is too small to lift a coin, so the catch stops
 *   HEAT_PER_COIN 0.36 deg C the cell's water climbs per coin of heat that lands at once
 *   CARRY        0.66  fraction of the excess heat still in the water when the next step lands
 *   COOK_AT      60    deg C; past it every enzyme unfolds (V.4)
 *   BASE_TEMP    37    the cell at rest
 * They give 1 step 69 C, 2 steps 63 C, 3 steps 59 C, 5 steps 53 C, 10 steps 45 C
 * and 30 steps 39 C, with 60 of the 90 coins gone as heat at every count past
 * one - which is what the lesson claims.
 *
 * Not a scene: no class export. The course look comes from ../shared/StoryKit.js
 * (re-exported through WaterKit, which also brings HillKit's coins, thermometers
 * and cards).
 */
import {
  alpha, mix, lighten, darken, rr, ellipse, blob, pill,
  drawCardBox, drawGlucose, drawFlame, font,
} from '../shared/WaterKit.js';

export * from '../shared/WaterKit.js';
// Kabir himself, drawn once for the course in shared/CastKit.js.
export { drawKabir } from '../shared/CastKit.js';

// -- The model numbers ------------------------------------------------------------

export const TOTAL_COINS = 90;      // one glucose, in coins' worth of fall
export const CEILING = 30;          // past this a step is too small to lift a coin
export const BASE_TEMP = 37;        // the cell at rest
export const COOK_AT = 60;          // past this every enzyme unfolds
export const HEAT_PER_COIN = 0.36;  // deg C per coin of heat landing in one step
export const CARRY = 0.66;          // excess heat still in the water at the next step
export const SETTINGS = [1, 2, 5, 10, 30, 45];   // the five the slide asks for, and past the ceiling
export const RUN_MIN = 0.55;        // a run is never shorter than this
export const RUN_PER_STEP = 0.19;   // ... nor this much longer per step

const DEG = String.fromCharCode(0xb0);   // the degree sign; the font has no glyph escape for it

/** Coins recharged: one wheel lifts one coin, and past the ceiling none does. */
export function caught(n) {
  return Math.max(0, Math.min(CEILING, Math.round(n)));
}
/** Coins' worth that arrives as heat instead. */
export function heatOf(n) { return TOTAL_COINS - caught(n); }
/** How much of that heat lands on a single step. */
export function perStep(n) { const c = caught(n); return c > 0 ? heatOf(n) / c : 0; }

/**
 * The peak the cell's water reaches. Each step adds its share of the heat; the
 * water still holds CARRY of the last step's excess when the next one lands.
 */
export function peakTemp(n) {
  const c = caught(n);
  if (c <= 0) return BASE_TEMP;
  const rise = HEAT_PER_COIN * perStep(n);
  let excess = 0, peak = 0;
  for (let k = 0; k < c; k++) {
    excess = excess * CARRY + rise;
    peak = Math.max(peak, excess);
  }
  return BASE_TEMP + peak;
}
/** True when the water went past the point where enzymes unfold. */
export function cooks(n) { return peakTemp(n) >= COOK_AT; }
export function tempLabel(v) { return `${Math.round(v)} ${DEG}C`; }
export function stepLabel(n) { return n === 1 ? '1 step' : `${n} steps`; }
export function runLength(n) { return RUN_MIN + Math.max(1, caught(n)) * RUN_PER_STEP; }
/** 0 at rest, 1 at the top of the scale (80 C). */
export function heatK(temp) { return Math.max(0, Math.min(1, (temp - 20) / 60)); }

// -- Layout -----------------------------------------------------------------------

export function cellLayout(box) {
  return {
    box,
    stair: {
      x0: box.x + 26,
      x1: box.x + box.w - 48,
      y0: box.y + 88,
      y1: box.y + box.h - 82,
    },
    thermoX: box.x + box.w - 28,
    topY: box.y + 32,
    enzY: box.y + box.h - 52,
  };
}

/**
 * Step width, step drop and wheel size for a run of n treads on this staircase.
 * n is how many treads are drawn, not how many coins are caught: the ceiling
 * beat draws treads past the ceiling, and they still have to fit the box.
 */
export function stairGeom(n, st) {
  const c = Math.max(1, Math.round(n) || 1);
  const dx = (st.x1 - st.x0) / c;
  const dy = (st.y1 - st.y0) / c;
  let r;
  if (c === 1) r = 22;
  else if (c === 2) r = 15;
  else r = Math.max(3.8, Math.min(11, Math.sqrt(dx) * 0.95));
  return { n: c, dx, dy, r };
}

/** Centre of the wheel standing on step i (the middle of that tread). */
export function wheelX(i, g, st) { return st.x0 + (i + 0.5) * g.dx; }
export function wheelY(i, g, st) { return st.y0 + i * g.dy - g.r; }

const BALL_R = 5;

/** Where the falling drop is at u (0 = top, 1 = the bottom of the staircase). */
export function stairPoint(n, u, st) {
  const g = stairGeom(n, st);
  const v = Math.max(0, Math.min(1, u)) * g.n;
  const i = Math.min(g.n - 1, Math.floor(v));
  const f = v - i;
  const yTop = st.y0 + i * g.dy;
  const xL = st.x0 + i * g.dx, xR = st.x0 + (i + 1) * g.dx;
  if (f < 0.62) return { x: xL + (f / 0.62) * g.dx, y: yTop - BALL_R };
  const q = (f - 0.62) / 0.38;
  return { x: xR, y: yTop - BALL_R + q * q * (3 - 2 * q) * g.dy };
}

// -- The cell ---------------------------------------------------------------------

/**
 * The cell as a box of water. The water stays water: what cooks is shown by the
 * heat glow, the thermometer and the enzymes, not by tinting the whole box.
 */
export function drawCellBox(ctx, c, box) {
  rr(ctx, box.x + 3, box.y + 5, box.w, box.h, 16);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 16);
  ctx.fillStyle = c.raised;
  ctx.fill();
  rr(ctx, box.x + 6, box.y + 6, box.w - 12, box.h - 12, 12);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.18);
  ctx.fill();
  // glints on the water
  ctx.strokeStyle = alpha(lighten(c.water, 0.5), 0.32);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const yy = box.y + 16 + k * 12;
    ctx.beginPath();
    ctx.moveTo(box.x + 14, yy);
    ctx.lineTo(box.x + 14 + 16 + k * 5, yy);
    ctx.stroke();
  }
  // membrane rim
  rr(ctx, box.x, box.y, box.w, box.h, 16);
  ctx.strokeStyle = mix(c.glass, c.bgSurface, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** The heat sitting in the water. hot 0..1, from the cell's temperature. */
export function drawCellHeat(ctx, c, box, hot, t) {
  if (hot <= 0.03) return;
  const a = Math.min(0.22, hot * 0.28);
  const cx = box.x + box.w / 2, cy = box.y + box.h - 24;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x + 6, box.y + 6, box.w - 12, box.h - 12);
  ctx.clip();
  blob(ctx, cx, cy, box.w * 0.42, 34, 8, 0.05, t * 1.2);
  ctx.fillStyle = alpha(c.flame, a);
  ctx.fill();
  ctx.strokeStyle = alpha(lighten(c.flame, 0.45), Math.min(0.85, a * 2.6));
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const u = (t * 0.55 + k / 3) % 1;
    const y = box.y + box.h - 18 - u * 44;
    const sx = cx - 96 + k * 96;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.quadraticCurveTo(sx + 18, y - 9, sx + 36, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** The thermometer in the wall of the cell, reading 20..80 C. */
export function drawCellThermo(ctx, c, x, yTop, yBot, temp) {
  const k = heatK(temp);
  const hh = (yBot - yTop - 26) * k;
  const col = temp >= COOK_AT ? c.bad : temp >= 50 ? c.warning : c.water;
  rr(ctx, x - 5, yTop, 10, yBot - yTop - 22, 5);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.fillStyle = col;
  ctx.fillRect(x - 2.5, yBot - 26 - hh, 5, hh);
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 2;
  rr(ctx, x - 5, yTop, 10, yBot - yTop - 22, 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, yBot - 22, 9, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, yBot - 24, 8, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  // the marks the learner reads: 37 and 60
  for (const [v, cc] of [[37, c.labelMuted], [COOK_AT, c.bad]]) {
    const my = yBot - 26 - (yBot - yTop - 26) * heatK(v);
    ctx.strokeStyle = cc;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 9, my);
    ctx.lineTo(x - 4, my);
    ctx.stroke();
  }
}

/** An enzyme with a face. open 0 = folded and working, 1 = melted open. */
export function drawEnzyme(ctx, c, x, y, r, open, t, i = 0) {
  const ph = i * 1.7;
  const out = open > 0.5;
  const col = out ? mix(c.s5, c.waste, 0.45) : c.s5;
  const rx = out ? r * 1.5 : r;
  const ry = out ? r * 0.46 : r;
  const wob = out ? 0.2 : 0.1;
  blob(ctx, x, y + ry * 0.3, rx * 1.03, ry * 1.03, 6, wob, ph + t * (out ? 0.7 : 1.6));
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, x, y, rx, ry, 6, wob, ph + t * (out ? 0.7 : 1.6));
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - rx * 0.34, y - ry * 0.4, rx * 0.26, ry * 0.22, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (out) {
    // a bead of heat running off the melted protein
    const u = (t * 0.45 + i * 0.31) % 1;
    ctx.beginPath();
    ctx.arc(x + rx * 0.6, y + ry + u * 16, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.flame, 0.3), 0.8 * (1 - u));
    ctx.fill();
  }
  const ey = -ry * 0.05, er = r * 0.19, ex = rx * 0.3;
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    if (out) {
      ctx.beginPath();
      ctx.moveTo(x + s * ex - er, y + ey - er);
      ctx.lineTo(x + s * ex + er, y + ey + er);
      ctx.moveTo(x + s * ex + er, y + ey - er);
      ctx.lineTo(x + s * ex - er, y + ey + er);
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * ex, y + ey, er, er * 1.2);
      ctx.fillStyle = lighten(col, 0.9);
      ctx.fill();
      ellipse(ctx, x + s * ex + er * 0.3, y + ey + er * 0.2, er * 0.55, er * 0.65);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (out) ctx.arc(x, y + ry * 0.5, r * 0.2, Math.PI * 1.08, Math.PI * 1.92);
  else ctx.arc(x, y + ry * 0.3, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.65);
  ctx.lineWidth = 2;
  ctx.stroke();
}

// -- The staircase -----------------------------------------------------------------

/** One wheel on one step. on: a coin has been recharged here. */
export function drawWheel(ctx, c, x, y, r, ang, on) {
  const col = on ? c.warning : mix(c.labelMuted, c.bgSurface, 0.5);
  ctx.beginPath();
  ctx.arc(x, y + r * 0.22, r + 1.6, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.55);
  ctx.lineWidth = Math.max(2, r * 0.2);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let k = 0; k < 4; k++) {
    const a = ang + (k * Math.PI) / 2;
    ctx.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2);
    ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, Math.max(1.6, r * 0.24), 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.6);
  ctx.fill();
  if (on) {
    ctx.beginPath();
    ctx.arc(x - r * 0.34, y - r * 0.38, Math.max(1.4, r * 0.22), 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
}

/**
 * The whole staircase for a model. o: {
 *   u 0..1 how far the drop has fallen, live 0/1, spin, open 0..1 heat
 *   pops, heats  transient effects from the model
 *   show  how many steps to draw (the ceiling beat draws more than 30, dimmed)
 * }
 */
export function drawStaircase(ctx, c, st, o = {}) {
  const n = o.n ?? 1;
  const show = Math.max(1, o.show ?? caught(n));
  const g = stairGeom(show, st);
  const rock = mix(c.bgSurface, c.s3, 0.34);
  const rail = c.s3;

  // The solid ramp under the steps, with a few contour lines inside it so a big
  // plateau reads as rock rather than as an empty slab.
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(st.x0, st.y0);
    for (let i = 0; i < show; i++) {
      ctx.lineTo(st.x0 + (i + 1) * g.dx, st.y0 + i * g.dy);
      ctx.lineTo(st.x0 + (i + 1) * g.dx, st.y0 + (i + 1) * g.dy);
    }
    ctx.lineTo(st.x1, st.y1 + 10);
    ctx.lineTo(st.x0, st.y1 + 10);
    ctx.closePath();
  };
  outline();
  ctx.fillStyle = rock;
  ctx.fill();
  ctx.save();
  outline();
  ctx.clip();
  ctx.strokeStyle = mix(c.s3, c.bgSurface, 0.72);
  ctx.lineWidth = 2;
  for (let k = 1; k * 36 < st.y1 - st.y0 + 10; k++) {
    const y = st.y0 + k * 36;
    ctx.beginPath();
    ctx.moveTo(st.x0 - 4, y);
    ctx.bezierCurveTo(st.x0 + (st.x1 - st.x0) * 0.3, y - 9, st.x0 + (st.x1 - st.x0) * 0.7, y + 9, st.x1 + 4, y);
    ctx.stroke();
  }
  ctx.restore();

  // The step line itself, in the Hill's green.
  ctx.beginPath();
  ctx.moveTo(st.x0, st.y0);
  for (let i = 0; i < show; i++) {
    ctx.lineTo(st.x0 + (i + 1) * g.dx, st.y0 + i * g.dy);
    ctx.lineTo(st.x0 + (i + 1) * g.dx, st.y0 + (i + 1) * g.dy);
  }
  ctx.strokeStyle = rail;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  // A lighter lip along the top of each tread, so a big plateau reads as a ledge.
  ctx.save();
  outline();
  ctx.clip();
  ctx.beginPath();
  for (let i = 0; i < show; i++) {
    ctx.moveTo(st.x0 + i * g.dx, st.y0 + i * g.dy);
    ctx.lineTo(st.x0 + (i + 1) * g.dx, st.y0 + i * g.dy);
    ctx.lineTo(st.x0 + (i + 1) * g.dx, st.y0 + (i + 1) * g.dy);
  }
  ctx.strokeStyle = lighten(rail, 0.32);
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  for (let i = 0; i < show; i++) {
    ctx.moveTo(st.x0 + i * g.dx + 2, st.y0 + i * g.dy - 3);
    ctx.lineTo(st.x0 + (i + 1) * g.dx - 2, st.y0 + i * g.dy - 3);
  }
  ctx.strokeStyle = lighten(rail, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();

  // The wheels, one per step, the first `caught` of them.
  const live = o.caught ?? 0;
  for (let i = 0; i < show; i++) {
    const on = i < live;
    if (i >= CEILING) ctx.globalAlpha = 0.42;
    drawWheel(ctx, c, wheelX(i, g, st), wheelY(i, g, st), g.r, on ? (o.spin ?? 0) * (i % 2 ? -1 : 1) : 0, on);
    ctx.globalAlpha = 1;
  }

  // Heat puffs leaving each step into the cell's water.
  for (const h of o.heats ?? []) {
    const a = Math.max(0, 1 - h.life / 1.1);
    ctx.beginPath();
    ctx.arc(h.x, h.y, 3 + 4 * (1 - a), 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.flame, a * 0.8);
    ctx.fill();
  }
  // The catch ring at a wheel that has just taken its coin.
  for (const p of o.pops ?? []) {
    const a = Math.max(0, 1 - p.life / 0.5);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (1 + 1.4 * (1 - a)), 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.warning, a * 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // The drop itself, with a short trail of sparks.
  if (o.live) {
    const p = stairPoint(show, o.u ?? 0, st);
    for (let k = 1; k <= 3; k++) {
      const q = stairPoint(show, Math.max(0, (o.u ?? 0) - k * 0.012), st);
      ctx.beginPath();
      ctx.arc(q.x, q.y, Math.max(1.4, 5 - k), 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, 0.5 - k * 0.12);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ellipse(ctx, p.x - 2, p.y - 2.4, 2.4, 1.6, -0.5);
    ctx.fillStyle = lighten(c.warning, 0.6);
    ctx.fill();
  }
}

/** Glucose at the top of the fall, and the products coming off the bottom step. */
export function drawStairEnds(ctx, c, st, o = {}) {
  drawGlucose(ctx, c, st.x0 + 20, st.y0 - 20, false);
  const t = o.t ?? 0;
  for (let k = 0; k < 3; k++) {
    const u = (t * 0.32 + k / 3) % 1;
    ctx.beginPath();
    ctx.arc(st.x1 - 10 - k * 15, st.y1 + 6 - u * 26, 3 + k * 0.8, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.glass, 0.3), 0.75 * (1 - u));
    ctx.fill();
  }
}

/**
 * A diya: a shallow terracotta lamp with two beaks, a wick and a flame. The
 * flame takes the whole fall as heat and light, because there is nothing
 * inside it to cook.
 */
export function drawDiya(ctx, c, x, y, s, t) {
  const clay = mix(c.wood, c.flame, 0.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // the cushion it sits on
  ellipse(ctx, 0, 26, 70, 20);
  ctx.fillStyle = darken(clay, 0.55);
  ctx.fill();
  // the beaks, then the body over their roots
  for (const s2 of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s2 * 40, 6);
    ctx.lineTo(s2 * 76, 12);
    ctx.lineTo(s2 * 38, 26);
    ctx.closePath();
    ctx.fillStyle = darken(clay, 0.28);
    ctx.fill();
  }
  ellipse(ctx, 0, 14, 62, 21);
  ctx.fillStyle = clay;
  ctx.fill();
  // the lit rim
  ctx.strokeStyle = lighten(clay, 0.35);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 14, 62, 21, 0, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();
  // the well, the oil, the wick
  ellipse(ctx, 0, 13, 45, 13);
  ctx.fillStyle = mix(clay, c.bgDeep, 0.55);
  ctx.fill();
  ellipse(ctx, 0, 11, 34, 9);
  ctx.fillStyle = mix(c.broth, c.wood, 0.3);
  ctx.fill();
  ellipse(ctx, -10, 9, 14, 3.4, -0.15);
  ctx.fillStyle = lighten(c.broth, 0.4);
  ctx.fill();
  ctx.strokeStyle = darken(c.waste, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(1, -8);
  ctx.stroke();
  ctx.restore();
  drawFlame(ctx, c, x + s, y - 9 * s, 1.45 * s, t);
}

// -- Small shared pieces ----------------------------------------------------------

export function drawTick(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y + r * 0.05);
  ctx.lineTo(x - r * 0.1, y + r * 0.45);
  ctx.lineTo(x + r * 0.5, y - r * 0.4);
  ctx.stroke();
}

export function drawCross(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.38, y - r * 0.38);
  ctx.lineTo(x + r * 0.38, y + r * 0.38);
  ctx.moveTo(x + r * 0.38, y - r * 0.38);
  ctx.lineTo(x - r * 0.38, y + r * 0.38);
  ctx.stroke();
}

/** A soft accent ring that pulses around the card a beat is pointing at. */
export function spotlight(ctx, c, x, y, w, h, t) {
  rr(ctx, x - 5, y - 5, w + 10, h + 10, 14);
  ctx.strokeStyle = alpha(c.accent, 0.4 + 0.3 * Math.sin(t * 4));
  ctx.lineWidth = 3;
  ctx.stroke();
}

// -- Readout and record cards ------------------------------------------------------

export const READOUT = { x: 412, y: 62, w: 244, h: 156 };
export const RECORD = { x: 412, y: 230, w: 244, h: 172 };

/**
 * The three readouts the slide asks for. o: { atp, heat, temp } - a null value
 * is drawn as a dash, so nothing ticks under the learner's eyes mid-run.
 */
export function drawReadout(ctx, c, o = {}) {
  const { x, y, w, h } = READOUT;
  drawCardBox(ctx, c, x, y, w, h);
  pill(ctx, c, `one glucose = ${TOTAL_COINS} coins`, x + 12, y + 18, { bg: c.s5, size: 14, align: 'left' });
  const rows = [
    { label: 'ATP', value: o.atp, unit: '', size: 26, col: c.warning },
    { label: 'heat', value: o.heat, unit: ' coins', size: 20, col: c.flame },
    { label: 'cell', value: o.temp, unit: ` ${DEG}C`, size: 20, col: o.temp >= COOK_AT ? c.bad : c.s1 },
  ];
  rows.forEach((r, i) => {
    const ry = y + 48 + i * 36;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.label, x + 14, ry);
    if (r.value == null) {
      rr(ctx, x + w - 96, ry - 3, 82, 6, 3);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.45);
      ctx.fill();
    } else {
      ctx.fillStyle = r.col;
      ctx.font = font(c, 800, r.size, true);
      ctx.textAlign = 'right';
      ctx.fillText(`${r.value}${r.unit}`, x + w - 14, ry);
    }
  });
  // the thermometer strip: 20 C .. 80 C
  const bx = x + 14, by = y + h - 18, bw = w - 28;
  rr(ctx, bx, by, bw, 9, 4.5);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
  ctx.fill();
  const k = heatK(o.tempShown ?? BASE_TEMP);
  if (k > 0.01) {
    rr(ctx, bx, by, Math.max(9, bw * k), 9, 4.5);
    ctx.fillStyle = (o.tempShown ?? BASE_TEMP) >= COOK_AT ? c.bad : c.water;
    ctx.fill();
  }
  const cookX = bx + bw * heatK(COOK_AT);
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cookX, by - 3);
  ctx.lineTo(cookX, by + 12);
  ctx.stroke();
}

/**
 * The record of every run, one row per setting. log: { [n]: { atp, heat, temp } }.
 * o: { highlight } marks the setting the current beat is about.
 */
export function drawRecord(ctx, c, log, o = {}) {
  const { x, y, w, h } = RECORD;
  drawCardBox(ctx, c, x, y, w, h);
  pill(ctx, c, 'your runs', x + 12, y + 18, { bg: c.s4, size: 14, align: 'left' });
  // six rows have to fit the card, so the pitch is worked out from the height
  const pitch = Math.min(28, (h - 52) / SETTINGS.length);
  SETTINGS.forEach((n, i) => {
    const ry = y + 40 + (i + 0.5) * pitch;
    const r = log[n];
    const live = o.highlight === n;
    if (live) {
      rr(ctx, x + 6, ry - pitch / 2 + 1, w - 12, pitch - 2, 8);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.16);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x + 20, ry, 5, 0, Math.PI * 2);
    ctx.fillStyle = r ? c.warning : mix(c.bgSurface, c.labelMuted, 0.35);
    ctx.fill();
    ctx.font = font(c, 800, 14);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = live || r ? c.label : c.labelMuted;
    ctx.textAlign = 'left';
    ctx.fillText(stepLabel(n), x + 32, ry);
    if (r) {
      ctx.fillStyle = c.warning;
      ctx.fillText(`${r.atp} ATP`, x + 112, ry);
      ctx.fillStyle = r.temp >= COOK_AT ? c.bad : c.s1;
      ctx.textAlign = 'right';
      ctx.fillText(tempLabel(r.temp), x + w - 12, ry);
    } else {
      rr(ctx, x + 112, ry - 3, 52, 6, 3);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.3);
      ctx.fill();
      rr(ctx, x + w - 58, ry - 3, 46, 6, 3);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.3);
      ctx.fill();
    }
  });
}

// -- The ceiling ---------------------------------------------------------------------

export const CEIL_K = 45;     // how far past the ceiling the chart and slider reach

/**
 * ATP caught against the number of steps, for 1..CEIL_K. It climbs to 30 and
 * then goes flat at a third of the way up: that flat top is the ceiling the
 * lesson names, and the sixty coins it never reaches are the heat.
 */
export function drawCeilingChart(ctx, c, box, n) {
  const { x, y, w, h } = box;
  drawCardBox(ctx, c, x, y, w, h);
  pill(ctx, c, `ATP caught, 1 to ${CEIL_K} steps`, x + 12, y + 18, { bg: c.s4, size: 14, align: 'left' });
  const x0 = x + 18, x1 = x + w - 18, y1 = y + h - 28, y0 = y + 44;
  const bw = (x1 - x0) / CEIL_K;
  const top = (k) => y1 - (y1 - y0) * (caught(k) / TOTAL_COINS);
  const area = (upto) => {
    ctx.beginPath();
    ctx.moveTo(x0, y1);
    for (let k = 1; k <= upto; k++) {
      ctx.lineTo(x0 + (k - 1) * bw, top(k));
      ctx.lineTo(x0 + k * bw, top(k));
    }
    ctx.lineTo(x0 + upto * bw, y1);
    ctx.closePath();
  };
  area(CEIL_K);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.3);
  ctx.fill();
  area(Math.max(1, Math.min(CEIL_K, Math.round(n))));
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y1);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  // the ceiling itself: where the curve stops climbing, a third of the way up
  const ceilY = top(CEILING);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x0, ceilY);
  ctx.lineTo(x1, ceilY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = c.warning;
  ctx.font = font(c, 800, 13);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ceiling', x0 + 4, ceilY - 11);
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('1', x0 - 8, y1 + 12);
  ctx.textAlign = 'right';
  ctx.fillText(`${CEIL_K} steps`, x1 + 4, y1 + 12);
}

// -- The run model -------------------------------------------------------------------

/**
 * One glucose falling down a staircase of n steps.
 *   phase   'idle' | 'run' | 'done'
 *   step()  advances by d seconds and returns 'done' on the frame the last step lands
 *   busy    true only while the drop is falling
 */
export class Drop {
  constructor(n = 1) { this.reset(n); }
  reset(n) {
    this.n = Math.max(1, caught(n) || 1);
    this.geomN = this.n;   // treads drawn; the scene may show more than the model runs
    this.phase = 'idle';
    this._t = 0;
    this.runLen = runLength(this.n);
    this.u = 0;
    this.spin = 0;
    this.step_i = 0;
    this.caught = 0;
    this.excess = 0;
    this.temp = BASE_TEMP;
    this.peak = BASE_TEMP;
    this.pops = [];
    this.heats = [];
    return this;
  }
  get busy() { return this.phase === 'run'; }
  get done() { return this.phase === 'done'; }
  /**
   * Tell the drop how wide the staircase is being drawn. Past the ceiling a
   * scene draws treads nothing catches, so the catch rings have to ride the
   * drawn ones or they land halfway up a staircase that is not there.
   */
  drawSteps(n) { this.geomN = Math.max(this.n, Math.round(n) || this.n); return this; }
  /** What the cell's water is showing right now; the peak once the run has landed. */
  get shown() { return this.phase === 'done' ? this.peak : this.temp; }
  run() {
    if (this.phase === 'run') return;
    this.reset(this.n);
    this.phase = 'run';
  }
  _land(st) {
    this.excess += HEAT_PER_COIN * perStep(this.n);
    this.temp = BASE_TEMP + this.excess;
    this.peak = Math.max(this.peak, this.temp);
    this.caught = Math.min(this.n, this.caught + 1);
    const g = stairGeom(this.geomN, st);
    this.pops.push({ x: wheelX(this.step_i, g, st), y: wheelY(this.step_i, g, st), r: g.r + 4, life: 0 });
    const hx = st.x0 + (this.step_i + 1) * g.dx;
    const hy = st.y0 + this.step_i * g.dy;
    for (let k = 0; k < 2; k++) this.heats.push({ x: hx - 4 - k * 5, y: hy - 2, life: -k * 0.22 });
    this.step_i++;
  }
  /** d seconds. Returns 'done' on the frame the last step lands, else null. */
  step(d, st) {
    for (const p of this.pops) p.life += d;
    this.pops = this.pops.filter((p) => p.life < 0.5);
    for (const h of this.heats) { h.life += d; h.y -= 26 * d; }
    this.heats = this.heats.filter((h) => h.life < 1.1);
    if (this.phase !== 'run') return null;
    this._t += d;
    // the water sheds the excess heat at a steady rate between one step and the next
    if (this.excess > 0) this.excess *= Math.pow(CARRY, d / (this.runLen / this.n));
    this.temp = BASE_TEMP + this.excess;
    this.spin += d * 5.5;
    const u = Math.min(1, this._t / this.runLen);
    this.u = u;
    let ended = null;
    while (this.step_i < this.n && u >= (this.step_i + 1) / this.n) this._land(st);
    if (u >= 1) { this.phase = 'done'; ended = 'done'; }
    return ended;
  }
  draw(ctx, c, t, st, o = {}) {
    drawStaircase(ctx, c, st, {
      n: this.n,
      show: o.show ?? this.geomN,
      u: this.u,
      live: this.phase === 'run',
      spin: this.spin,
      caught: this.caught,
      pops: this.pops,
      heats: this.heats,
    });
    drawStairEnds(ctx, c, st, { t });
  }
}
