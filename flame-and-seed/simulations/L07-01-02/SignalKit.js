/**
 * SignalKit - Trace the message (Book VII.1): the adrenal gland above the kidney,
 * the blood river and the clock on it, a receptor in the liver cell wall, the
 * enzyme built into that wall, cyclic AMP, the relay chain of phosphate-adding
 * folds, the glycogen bank, the heart, and the cutter that takes cyclic AMP down.
 *
 * Not a scene: it exports no scene class. Colours come from StoryKit's closed
 * palette (passed in as c); ATP and the phosphate bead are the Book V ones from
 * WaterKit, so a molecule looks the same in every lesson.
 *
 * The three scenes of L07-01-02 share the drawings here and the models at the
 * bottom: TraceRun (the blood river), WallRun (the fit and the tests), Relay
 * (the chain of folds) and Shutoff (the what-if, a pure function of time).
 */
import {
  alpha, mix, lighten, darken, font, rr, ellipse, blob, pill, popAt, sparkle, leader, mulberry32,
} from '../shared/StoryKit.js';
import { drawATP } from '../shared/WaterKit.js';

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const smooth = (t) => t * t * (3 - 2 * t);

// -- The course's own numbers (logged) ---------------------------------------------------------------

/** Seconds of body time for each thing the relay does. */
export const T_LIVER = 3;         // s03: adrenaline reaches the liver in seconds
export const T_SUGAR = 20;        // s01: twenty seconds after the touch the sugar is pouring
export const CAMP_PER_S = 300;    // s03: hundreds of cyclic AMP made per second
export const GLU_OUT = 12;        // glucose beads paid out of the bank in one startle
export const CUT_TAU = 4;         // s: cyclic AMP loses an e-fold every 4 s with the cutter there
export const RUN_H = 3;           // the what-if watches 3 hours of body time
export const PHOS_PER_LINK = 1;   // every step of the relay adds one phosphate

// -- Layouts (the design space is 680 x 520) ---------------------------------------------------------

/** Beat 1 of the observe scene: the cartoon body map and the two record cards. */
export const LAY_TRACE = {
  panel: { x: 18, y: 44, w: 302, h: 440 },
  body: { x: 169, y: 240, s: 0.95 },
  clock: { x: 336, y: 44, w: 326, h: 172 },
  rec: { x: 336, y: 232, w: 326, h: 252 },
  hintY: 462,
};

/** Beat 2: the wall seen close up, and the card of tests on the right. */
export const LAY_WALL = {
  card: { x: 18, y: 44, w: 396, h: 440 },
  mem: { x0: 44, x1: 388, y: 198, h: 54 },
  receptor: { x: 128 },
  cyclase: { x: 300 },
  card2: { x: 430, y: 44, w: 232, h: 440 },
  rowY: [128, 194, 260, 330],
  rowH: 54,
  rowW: 200,
  rowX: 446,
};

/** Beat 3: the chain of folds across one card, and the counter under it. */
export const LAY_CHAIN = {
  card: { x: 18, y: 44, w: 644, h: 326 },
  links: [
    { key: 'camp', x: 88, y: 198, name: 'cyclic AMP' },
    { key: 'k1', x: 200, y: 198, name: 'an enzyme' },
    { key: 'k2', x: 312, y: 198, name: 'another enzyme' },
    { key: 'phos', x: 424, y: 198, name: 'phosphorylase' },
  ],
  bank: { x: 566, y: 196, w: 150, h: 92 },
  foot: { x: 18, y: 388, w: 644, h: 96 },
};

/** The what-if: the cell and the heart on the left, the 3-hour chart on the right. */
export const LAY_SHUT = {
  cell: { x: 18, y: 44, w: 286, h: 440 },
  heart: { x: 92, y: 122, r: 30 },
  wall: { x: 150, y: 300, r: 84 },
  cutter: { x: 252, y: 178 },
  chart: { x: 318, y: 44, w: 344, h: 440 },
  rows: [
    { y: 146, cut: true, name: 'cutter in place', out: '14 s' },
    { y: 262, cut: false, name: 'cutter removed', out: '3 h 00 m' },
  ],
  minX: 334, minW: 146, hrX: 500, hrW: 146, stripH: 26,
};

// -- Small path helpers --------------------------------------------------------------------------------

export function hexagon(ctx, x, y, r) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

/** A glucose bead: the Book V hexagon, flat fill, cushion underneath, one highlight. */
export function drawSugar(ctx, c, x, y, r, col) {
  const g = col || c.broth;
  hexagon(ctx, x, y + 3, r);
  ctx.fillStyle = darken(g, 0.32);
  ctx.fill();
  hexagon(ctx, x, y, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.55, Math.PI * 0.9, Math.PI * 1.7);
  ctx.strokeStyle = alpha(lighten(g, 0.5), 0.75);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A phosphate bead (the Book V one, a touch bigger here). */
export function drawP(ctx, c, x, y, r = 8) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, TAU);
  ctx.fillStyle = darken(c.warning, 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.34, 0, TAU);
  ctx.fillStyle = lighten(c.warning, 0.55);
  ctx.fill();
}

// -- The cartoon body map (the Lens's "the body map is a cartoon") -------------------------------------

const SKIN = (c) => mix(c.s8, c.warning, 0.32);
const VEIN = (c) => mix(c.glass, c.bgSurface, 0.12);

/** The blood river, from the gland to the liver, in body-local coordinates. */
export const RIVER_A = { x: 40, y: 50 };
export const RIVER_B = { x: 30, y: 124 };
export const RIVER_C = { x: -26, y: 34 };

function quadPt(a, b, c2, u) {
  const v = 1 - u;
  return { x: v * v * a.x + 2 * v * u * b.x + u * u * c2.x, y: v * v * a.y + 2 * v * u * b.y + u * u * c2.y };
}

/** A point and a unit tangent at u along the river (0 = gland, 1 = liver). */
export function riverAt(u, s = 1) {
  const p = quadPt(RIVER_A, RIVER_B, RIVER_C, clamp01(u));
  const e = 0.012;
  const q = quadPt(RIVER_A, RIVER_B, RIVER_C, clamp01(u + e));
  const q0 = quadPt(RIVER_A, RIVER_B, RIVER_C, clamp01(u - e));
  const dx = (q.x - q0.x) * s, dy = (q.y - q0.y) * s;
  const m = Math.hypot(dx, dy) || 1;
  return { x: p.x * s, y: p.y * s, dx: dx / m, dy: dy / m };
}

/** The adrenal gland: a yellow cap sitting on top of a kidney. */
export function drawGland(ctx, c, x, y, s, t, o = {}) {
  const hot = o.hot ? 1 + 0.1 * Math.sin(t * 8) : 1;
  const col = o.dim ? mix(c.bgSurface, c.warning, 0.35) : c.warning;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * hot, s * hot);
  ctx.beginPath();
  ctx.moveTo(-9, 3);
  ctx.quadraticCurveTo(-10, -9, 0, -11);
  ctx.quadraticCurveTo(10, -9, 9, 3);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.quadraticCurveTo(-10, -12, 0, -14);
  ctx.quadraticCurveTo(10, -12, 9, 0);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -3, -8, 3.5, 2, -0.4);
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.8);
  ctx.fill();
  ctx.restore();
}

function drawKidney(ctx, c, x, y, s) {
  const col = mix(c.s6, c.waste, 0.62);
  ellipse(ctx, x, y + 3 * s, 13 * s, 11 * s, -0.4);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ellipse(ctx, x, y, 13 * s, 11 * s, -0.4);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 4 * s, y - 4 * s, 4 * s, 2.4 * s, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.7);
  ctx.fill();
}

/** The liver: a wedge. inside: 0..1 how much of the sugar bank is left. */
export function drawLiver(ctx, c, x, y, s, o = {}) {
  const frac = o.frac ?? 1;
  const col = mix(c.s6, c.waste, 0.45);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-38, 3);
    ctx.quadraticCurveTo(-34, -18, -6, -17);
    ctx.quadraticCurveTo(22, -16, 36, 0);
    ctx.quadraticCurveTo(20, 18, -12, 19);
    ctx.quadraticCurveTo(-34, 19, -38, 3);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(0, 4);
  path();
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.restore();
  path();
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -14, -6, 13, 5, -0.25);
  ctx.fillStyle = alpha(lighten(col, 0.45), 0.6);
  ctx.fill();
  // The sugar bank inside it, as little hexagons.
  const n = Math.round(7 * clamp01(frac));
  for (let i = 0; i < n; i++) {
    const col2 = -22 + (i % 4) * 13;
    const row = Math.floor(i / 4);
    drawSugar(ctx, c, col2, -4 + row * 12, 6, o.dim ? mix(c.broth, c.bgSurface, 0.45) : c.broth);
  }
  ctx.restore();
}

/** The heart, with a face. rate 0 = still, 1 = calm, 3 = racing. */
export function drawHeart(ctx, c, x, y, r, rate, t) {
  const thump = rate > 0.05 ? Math.pow(Math.max(0, Math.sin(t * rate * TAU)), 3) * 0.16 : 0;
  const k = 1 + thump;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  blob(ctx, 0, 4, r * 1.02, r * 0.98, 7, 0.07, t * 1.4);
  ctx.fillStyle = darken(c.s6, 0.34);
  ctx.fill();
  blob(ctx, 0, 0, r, r * 0.96, 7, 0.07, t * 1.4);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ellipse(ctx, -r * 0.34, -r * 0.38, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = alpha(lighten(c.s6, 0.5), 0.8);
  ctx.fill();
  for (const s2 of [-1, 1]) {
    ellipse(ctx, s2 * r * 0.3, -r * 0.02, r * 0.11, r * 0.15);
    ctx.fillStyle = darken(c.s6, 0.72);
    ctx.fill();
  }
  if (rate > 1.6) {
    ctx.beginPath();
    ctx.arc(0, r * 0.26, r * 0.19, 0.1 * Math.PI, 0.9 * Math.PI);
  } else {
    ctx.beginPath();
    ctx.arc(0, r * 0.3, r * 0.19, 0.12 * Math.PI, 0.88 * Math.PI);
  }
  ctx.strokeStyle = darken(c.s6, 0.66);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** Adrenaline: a small orange messenger with a face. mood: 'go' or 'dock'. */
export function drawAdrenaline(ctx, c, x, y, s, t, mood = 'go') {
  const col = c.flame;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const wob = 1 + 0.06 * Math.sin(t * 5);
  ctx.save();
  ctx.scale(wob, wob);
  blob(ctx, 0, 3, 11, 10, 7, 0.08, t * 2.2);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  blob(ctx, 0, 0, 11, 10, 7, 0.08, t * 2.2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -3.6, -4, 3.6, 2.2, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.85);
  ctx.fill();
  for (const s2 of [-1, 1]) {
    ellipse(ctx, s2 * 3.4, -0.4, 2, 2.6);
    ctx.fillStyle = darken(col, 0.68);
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'dock') ctx.arc(0, 3, 3.2, 0.1 * Math.PI, 0.9 * Math.PI);
  else ctx.arc(0, 3.4, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.62);
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/** The cartoon body. o: { shock: 0..1, rate, frac, glandHot, dim }. */
export function drawBody(ctx, c, cx, cy, s, t, o = {}) {
  const sk = o.dim ? mix(c.bgSurface, SKIN(c), 0.45) : SKIN(c);
  const jolt = (o.shock || 0) * 5 * Math.sin(t * 26) * Math.exp(-t * 1.1);
  ctx.save();
  ctx.translate(cx + jolt, cy);
  ctx.scale(s, s);
  const cush = (draw, col) => { ctx.save(); ctx.translate(0, 4); draw(); ctx.fillStyle = darken(col, 0.3); ctx.fill(); ctx.restore(); draw(); ctx.fillStyle = col; ctx.fill(); };
  const rrw = (x, y, w, h, r) => { rr(ctx, x, y, w, h, r); };
  // legs and feet
  cush(() => rrw(-35, 84, 27, 104, 13), sk);
  cush(() => rrw(8, 84, 27, 104, 13), sk);
  cush(() => ellipse(ctx, -21.5, 191, 18, 9), sk);
  cush(() => ellipse(ctx, 21.5, 191, 18, 9), sk);
  // torso
  cush(() => rrw(-41, -100, 82, 196, 30), sk);
  // arms
  cush(() => rrw(-68, -86, 21, 100, 10.5), sk);
  cush(() => rrw(47, -86, 21, 100, 10.5), sk);
  // neck and head
  cush(() => rrw(-12, -114, 24, 26, 8), sk);
  cush(() => { ctx.beginPath(); ctx.arc(0, -136, 33, 0, TAU); }, sk);
  ellipse(ctx, -11, -148, 11, 6, -0.5);
  ctx.fillStyle = alpha(lighten(sk, 0.5), 0.8);
  ctx.fill();
  for (const s2 of [-1, 1]) {
    ellipse(ctx, s2 * 11, -138, 3.4, 4.4);
    ctx.fillStyle = darken(sk, 0.7);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, -124, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(sk, 0.6);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // Organs, drawn on top of the body but under the blood messenger.
  for (const s2 of [-1, 1]) {
    ellipse(ctx, s2 * 17, -58, 15, 27);
    ctx.fillStyle = mix(VEIN(c), c.bgSurface, 0.18);
    ctx.fill();
  }
  drawKidney(ctx, c, 14, 76, 1);
  drawKidney(ctx, c, 40, 70, 1);
  drawGland(ctx, c, 13, 58, 1.35, t, { dim: o.dim });
  drawGland(ctx, c, 40, 50, 1.35, t, { hot: o.glandHot, dim: o.dim });
  drawLiver(ctx, c, -26, 34, 1, { frac: o.frac ?? 1, dim: o.dim });
  drawHeart(ctx, c, -4, -14, 21, o.rate ?? 0, t);
  ctx.restore();
}

/** The blood river inside the body: a vessel from the gland to the liver. */
export function drawRiver(ctx, c, cx, cy, s) {
  const pts = [];
  for (let i = 0; i <= 24; i++) pts.push(riverAt(i / 24, s));
  const trace = () => {
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = cx + p.x, y = cy + p.y;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 15 * s;
  trace();
  ctx.strokeStyle = darken(VEIN(c), 0.4);
  ctx.stroke();
  ctx.lineWidth = 10 * s;
  trace();
  ctx.strokeStyle = VEIN(c);
  ctx.stroke();
  ctx.lineWidth = 3 * s;
  ctx.strokeStyle = alpha(lighten(VEIN(c), 0.5), 0.5);
  ctx.stroke();
  ctx.restore();
}

// -- The cell wall, seen close up ----------------------------------------------------------------------

/** The membrane: a band from x0..x1 with its outside face at y. */
export function drawMembrane(ctx, c, m) {
  const h = m.h, w = m.x1 - m.x0, y = m.y;
  const body = mix(c.bgSurface, c.s1, 0.3);
  ctx.save();
  rr(ctx, m.x0, y + 5, w, h, h / 2);
  ctx.fillStyle = darken(body, 0.32);
  ctx.fill();
  rr(ctx, m.x0, y, w, h, h / 2);
  ctx.fillStyle = body;
  ctx.fill();
  for (let x = m.x0 + 14; x < m.x1 - 8; x += 17) {
    ellipse(ctx, x, y + 11, 5, 5);
    ctx.fillStyle = mix(body, c.s1, 0.45);
    ctx.fill();
    ellipse(ctx, x + 8, y + h - 11, 5, 5);
    ctx.fillStyle = mix(body, c.s1, 0.45);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(m.x0 + h / 2, y + 2);
  ctx.lineTo(m.x1 - h / 2, y + 2);
  ctx.strokeStyle = alpha(lighten(body, 0.45), 0.7);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/**
 * A receptor: a cup outside the wall, a stem through it, and a tail inside that
 * swings when the fit bends the inside face. o: { fit, inside, angle, scale, dim }
 */
export function drawReceptor(ctx, c, x, y, h, o = {}) {
  const fit = clamp01(o.fit ?? 0);
  const inside = clamp01(o.inside ?? 0);
  const col = o.dim ? mix(c.bgSurface, c.s5, 0.4) : c.s5;
  const s = o.scale ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.angle || 0);
  ctx.scale(s, s);
  // inside tail
  ctx.save();
  ctx.translate(0, h - 8);
  ctx.rotate(inside * 0.34);
  rr(ctx, -13, 0, 26, 36, 12);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.translate(0, -3);
  rr(ctx, -13, 0, 26, 36, 12);
  ctx.fillStyle = mix(col, c.warning, 0.08 + 0.26 * inside);
  ctx.fill();
  ellipse(ctx, -6, 9, 5, 8, -0.1);
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.55);
  ctx.fill();
  if (inside > 0.4) {
    ctx.beginPath();
    ctx.arc(0, 30, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  ctx.restore();
  // stem through the wall
  rr(ctx, -12, -18, 24, h + 14, 11);
  ctx.fillStyle = darken(col, 0.24);
  ctx.fill();
  rr(ctx, -12, -18, 24, h + 14, 11);
  ctx.fillStyle = mix(col, c.bgDeep, 0.18);
  ctx.fill();
  // the cup: two lobes that close on the messenger
  const lobe = (sgn) => {
    ctx.save();
    ctx.translate(0, -8);
    ctx.rotate(sgn * (0.55 - 0.46 * fit));
    rr(ctx, -10, -50, 20, 56, 10);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ctx.translate(0, -3);
    rr(ctx, -10, -50, 20, 56, 10);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -4, -38, 4, 11, 0);
    ctx.fillStyle = alpha(lighten(col, 0.5), 0.6);
    ctx.fill();
    ctx.restore();
  };
  lobe(-1);
  lobe(1);
  // eyes on the cup
  for (const sgn of [-1, 1]) {
    ellipse(ctx, sgn * 6.5, -14, 2.6, 3.4);
    ctx.fillStyle = darken(col, 0.7);
    ctx.fill();
  }
  ctx.restore();
}

/** The enzyme built into the wall. on 0..1; cAMP rings come out of its lower cleft. */
export function drawCyclase(ctx, c, x, y, h, on, t) {
  const col = on > 0.05 ? mix(c.s3, c.warning, 0.3 * on) : mix(c.bgSurface, c.s3, 0.42);
  const breathe = 1 + 0.03 * on * Math.sin(t * 4);
  ctx.save();
  ctx.translate(x, y + h / 2);
  ctx.scale(breathe, breathe);
  const lobe = (dy) => {
    blob(ctx, 0, dy + 4, 44, 26, 8, 0.06, dy);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    blob(ctx, 0, dy, 44, 26, 8, 0.06, dy);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -17, dy - 12, 13, 6, -0.2);
    ctx.fillStyle = alpha(lighten(col, 0.5), 0.6);
    ctx.fill();
  };
  lobe(-h / 2 - 3);
  lobe(h / 2 + 3);
  ellipse(ctx, 0, 0, 30, 7);
  ctx.fillStyle = alpha(c.bgDeep, 0.34);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, sgn * 11, -h / 2 - 16, 3.4, 4.4);
    ctx.fillStyle = darken(col, 0.68);
    ctx.fill();
  }
  if (on > 0.05) {
    ellipse(ctx, 0, 0, 66, 52);
    ctx.fillStyle = alpha(c.warning, 0.12 * on);
    ctx.fill();
  }
  ctx.restore();
}

/** Cyclic AMP: a pentose in the middle, its one remaining phosphate closed back onto it. */
export function drawCAMP(ctx, c, x, y, s = 1, t = 0) {
  const col = c.s3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const pulse = 1 + 0.05 * Math.sin(t * 3 + x * 0.1);
  ctx.save();
  ctx.scale(pulse, pulse);
  ctx.beginPath();
  ctx.arc(0, 3, 13, 0, TAU);
  ctx.fillStyle = alpha(c.warning, 0.18);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 13, Math.PI * 0.7, Math.PI * 0.7 + Math.PI * 1.72);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  const e = Math.PI * 0.7 + Math.PI * 1.72;
  ctx.beginPath();
  ctx.arc(Math.cos(e) * 13, Math.sin(e) * 13, 5, 0, TAU);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(Math.cos(Math.PI * 0.7) * 13, Math.sin(Math.PI * 0.7) * 13);
  ctx.lineTo(Math.cos(Math.PI * 0.7) * 18, Math.sin(Math.PI * 0.7) * 18 - 1);
  ctx.strokeStyle = darken(c.warning, 0.18);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU - Math.PI / 2;
    const px = Math.cos(a) * 5.5, py = Math.sin(a) * 5.5;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -2.4, -2.4, 2.6, 1.5, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.9);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** A relay protein: a two-lobed fold that opens when it is switched on. o: { on, phos, t } */
export function drawRelay(ctx, c, x, y, o = {}) {
  const on = clamp01(o.on ?? 0);
  const phos = clamp01(o.phos ?? 0);
  const col = o.col || c.s1;
  const t = o.t ?? 0;
  const gap = 26 * (1 - on) + 6;
  const sc = o.scale ?? 1;
  const bob = Math.sin(t * 2 + x * 0.02) * 0.7;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(sc, sc);
  const lobe = (sgn) => {
    ctx.save();
    ctx.translate(0, sgn * gap);
    blob(ctx, 0, 4, 36, 22, 7, 0.07, 1.7 * sgn);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    blob(ctx, 0, 0, 36, 22, 7, 0.07, 1.7 * sgn);
    ctx.fillStyle = on > 0.05 ? mix(col, c.warning, 0.22 * on) : col;
    ctx.fill();
    ellipse(ctx, -13, -9, 13, 5, -0.15);
    ctx.fillStyle = alpha(lighten(col, 0.5), 0.6);
    ctx.fill();
    ctx.restore();
  };
  lobe(-1);
  lobe(1);
  for (const sgn of [-1, 1]) {
    ellipse(ctx, sgn * 8, -gap - 2, 3, 4);
    ctx.fillStyle = darken(col, 0.7);
    ctx.fill();
  }
  if (phos > 0.02) {
    drawP(ctx, c, 26, -gap - 16 + (1 - phos) * 18, 7.5);
  }
  ctx.restore();
}

// -- The glycogen bank, the cutter, the record rows -----------------------------------------------------

/** Bead positions in the bank, packed bottom row first so it empties from the top. */
const BANK_POS = (() => {
  const out = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      out.push({ x: (col - 2) * 25, y: 22 - row * 22 });
    }
  }
  return out;
})();
export const BANK_MAX = BANK_POS.length;

/** The sugar bank: a mound of glucose beads. frac 0..1 of the full bank. */
export function drawBank(ctx, c, x, y, frac, o = {}) {
  const col = o.dim ? mix(c.broth, c.bgSurface, 0.5) : c.broth;
  const sc = o.scale ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  blob(ctx, 0, 8, 74, 40, 9, 0.05, 1.1);
  ctx.fillStyle = mix(c.bgDeep, col, 0.42);
  ctx.fill();
  const n = Math.round(BANK_MAX * clamp01(frac));
  for (let i = 0; i < n; i++) {
    const p = BANK_POS[i];
    drawSugar(ctx, c, p.x, p.y, 12, col);
  }
  ctx.restore();
}

/** The cutter that takes cyclic AMP down: a jawed enzyme with a face. */
export function drawCutter(ctx, c, x, y, s, t, o = {}) {
  const snap = clamp01(o.snap ?? 0);
  const col = o.dim ? mix(c.bgSurface, c.s8, 0.4) : c.s8;
  const open = 30 * (1 - snap);
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2.6) * 1.4 * (1 - snap));
  ctx.scale(s, s);
  // jaws
  for (const sgn of [-1, 1]) {
    ctx.save();
    ctx.rotate(sgn * (0.06 + open * 0.012));
    ctx.beginPath();
    ctx.moveTo(sgn * 3, -14);
    ctx.quadraticCurveTo(sgn * (20 + open), -34, sgn * (26 + open), -20);
    ctx.quadraticCurveTo(sgn * 16, -12, sgn * 3, -8);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.28);
    ctx.fill();
    ctx.translate(0, -3);
    ctx.beginPath();
    ctx.moveTo(sgn * 3, -14);
    ctx.quadraticCurveTo(sgn * (20 + open), -34, sgn * (26 + open), -20);
    ctx.quadraticCurveTo(sgn * 16, -12, sgn * 3, -8);
    ctx.closePath();
    ctx.fillStyle = mix(col, c.glass, 0.42);
    ctx.fill();
    ctx.restore();
  }
  // body
  ellipse(ctx, 0, 8, 22, 19);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ellipse(ctx, 0, 4, 22, 19);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -7, -2, 7, 3.4, -0.4);
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.7);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, sgn * 7, 2, 3.2, 4.2);
    ctx.fillStyle = darken(col, 0.72);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 9, 5, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.strokeStyle = darken(col, 0.66);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A cup of tea, for the caffeine chip. */
export function drawCup(ctx, c, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(17, 0, 9, -1.1, 1.1);
  ctx.strokeStyle = c.s1;
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, -17, -15, 34, 28, 7);
  ctx.fillStyle = darken(c.s1, 0.3);
  ctx.fill();
  ctx.translate(0, -3);
  rr(ctx, -17, -15, 34, 28, 7);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ellipse(ctx, 0, -13, 15, 5);
  ctx.fillStyle = mix(c.s6, c.waste, 0.35);
  ctx.fill();
  ctx.restore();
}

/**
 * A tappable record row: a plate, a mark on the left, the label, and the result
 * chip on the right. o: { label, mark: 'todo'|'yes'|'no'|'tag', tag, live }
 */
export function drawTestRow(ctx, c, x, y, w, h, o) {
  const plate = o.live ? mix(c.raised, c.accent, 0.22) : mix(c.raised, c.bgSurface, 0.45);
  rr(ctx, x, y - h / 2 + 3, w, h, 9);
  ctx.fillStyle = darken(plate, 0.3);
  ctx.fill();
  rr(ctx, x, y - h / 2, w, h, 9);
  ctx.fillStyle = plate;
  ctx.fill();
  const m = o.mark || 'todo';
  const mcol = m === 'yes' ? c.good : m === 'no' ? c.bad : m === 'tag' ? c.accent : c.labelMuted;
  const mx = x + 25, my = y;
  ctx.beginPath();
  ctx.arc(mx, my + 3, 13, 0, TAU);
  ctx.fillStyle = darken(mcol, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx, my, 13, 0, TAU);
  ctx.fillStyle = mcol;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (m === 'yes') {
    ctx.beginPath();
    ctx.moveTo(mx - 6, my);
    ctx.lineTo(mx - 1.5, my + 5);
    ctx.lineTo(mx + 6, my - 5);
    ctx.stroke();
  } else if (m === 'no') {
    ctx.beginPath();
    ctx.moveTo(mx - 4.5, my - 4.5);
    ctx.lineTo(mx + 4.5, my + 4.5);
    ctx.moveTo(mx + 4.5, my - 4.5);
    ctx.lineTo(mx - 4.5, my + 4.5);
    ctx.stroke();
  } else if (m === 'tag') {
    sparkle(ctx, mx, my, 8, c.bgDeep);
  }
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.label, x + 44, y + 1);
  if (o.tag) pill(ctx, c, o.tag, x + w - 10, y, { bg: mcol, size: 14, align: 'right' });
}

/** Left-aligned text inside a card, for the record lines. */
export function rowText(ctx, c, x, y, text, o = {}) {
  ctx.fillStyle = o.col || c.label;
  ctx.font = font(c, o.weight || 800, o.size || 15);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

// -- Hit testing --------------------------------------------------------------------------------------

/** True when the design-space point p is inside the rect. */
export function hit(p, x, y, w, h) {
  return p.x >= x && p.x <= x + w && p.y >= y - h / 2 && p.y <= y + h / 2;
}

// -- Model: the blood river, the clock to the liver (observe, beat 1) -----------------------------------

const T_TRIP = 0.75;         // real s: the messenger lands on the liver wall
const T_POUR = 5.0;          // real s: the sugar starts pouring (body second 20)
const T_END = 6.7;           // real s: the run is over
const BODY_X = 4;            // body seconds per real second, so 20 body s take 5 s

export class TraceRun {
  constructor() { this.reset(); }

  reset() {
    this.t = -1;             // < 0 until the learner startles the body
    this.u = 0;              // the messenger's place on the river, 0..1
    this.landed = 0;         // the bead settling into the wall
    this.glu = [];           // glucose beads in flight out of the liver
    this.poured = 0;         // beads paid out of the bank
    this.sugaring = 0;       // 0..1 how far the pour has run
    this.rate = 0;           // the heart, in beats a second
    this.fired = 0; this.landedOnce = 0; this.sugared = 0; this.done = 0;
    this.busy = false;
    this.over = false;
    this.rnd = mulberry32(9);
  }

  start() {
    if (this.t >= 0) return false;
    this.t = 0;
    this.busy = true;
    return true;
  }

  /** Body seconds shown on the clock. */
  get bodyT() { return Math.max(0, this.t) * BODY_X; }

  step(d) {
    if (this.t < 0) return null;
    this.t += d;
    let ev = null;
    const t = this.t;
    if (t < 0.2) this.u = 0;
    else if (t < T_TRIP) this.u = (t - 0.2) / (T_TRIP - 0.2);
    else {
      this.u = 1;
      this.landed = Math.min(1, (t - T_TRIP) / 0.5);
    }
    if (!this.fired && t > 0.2) { this.fired = 1; ev = 'fire'; }
    if (!this.landedOnce && this.u >= 1) { this.landedOnce = 1; ev = 'liver'; }
    if (!this.sugared && t > T_POUR) { this.sugared = 1; this.rate = 3; ev = 'sugar'; }
    if (this.sugared) {
      this.sugaring = Math.min(1, (t - T_POUR) / 1.5);
      const want = Math.round(GLU_OUT * this.sugaring);
      while (this.poured < want) {
        this.glu.push({
          x: 147 + (this.rnd() - 0.5) * 26, y: 262 + (this.rnd() - 0.5) * 16,
          vx: -130 - this.rnd() * 70, vy: -14 - this.rnd() * 34,
          life: 0, max: 1.5 + this.rnd() * 0.3,
        });
        this.poured++;
      }
    }
    for (const b of this.glu) { b.life += d; b.x += b.vx * d; b.y += b.vy * d; }
    this.glu = this.glu.filter((b) => b.life < b.max && b.x > -14);
    if (!this.done && t > T_END) { this.done = 1; this.busy = false; this.over = true; ev = 'done'; }
    return ev;
  }

  draw(ctx, c, t) {
    const L = LAY_TRACE;
    drawBody(ctx, c, L.body.x, L.body.y, L.body.s, t, {
      shock: this.t < 0 ? 0 : Math.min(1, this.t / 0.4),
      rate: this.rate, frac: 1 - 0.5 * this.sugaring,
      glandHot: this.t >= 0.05 && this.u < 0.02,
    });
    drawRiver(ctx, c, L.body.x, L.body.y, L.body.s);
    for (const b of this.glu) drawSugar(ctx, c, b.x, b.y, 8);
    if (this.t >= 0 && this.landed < 1) {
      const q = riverAt(this.u, L.body.s);
      drawAdrenaline(ctx, c, L.body.x + q.x, L.body.y + q.y, 0.85, t, this.u > 0.7 ? 'dock' : 'go');
    } else if (this.landed >= 1) {
      const q = riverAt(1, L.body.s);
      const k = 1 - this.landed * 0.6;
      drawAdrenaline(ctx, c, L.body.x + q.x, L.body.y + q.y, 0.8 * k, t, 'dock');
      sparkle(ctx, L.body.x + q.x, L.body.y + q.y, 16, c.flame);
    }
  }
}

// -- Model: the fit at the wall, and the tests on what came out (observe, beat 2) ----------------------

export const TESTS = [
  { key: 'nuc', label: 'nucleotide?', answer: 'yes', mark: 'yes', why: 'sugar + base + phosphate' },
  { key: 'prot', label: 'protein?', answer: 'no', mark: 'no', why: 'it is a small ring' },
  { key: 'phos', label: 'phosphate?', answer: 'yes', mark: 'yes', why: 'the ring is the phosphate' },
  { key: 'name', label: 'name it', answer: 'cyclic AMP', mark: 'tag', why: 'cyclic AMP' },
];

const W_FIT = 0.8, W_INSIDE = 0.5, W_ON = 0.5, W_MAKE = 1.9, W_END = 6.6;

export class WallRun {
  constructor() { this.reset(); }

  reset() {
    this.t = -1;
    this.fit = 0; this.inside = 0; this.on = 0;
    this.rings = [];
    this.made = 0;
    this.tests = { nuc: 0, prot: 0, phos: 0, name: 0 };
    this.fitted = 0; this.insideOnce = 0; this.onOnce = 0; this.madeOnce = 0; this.done = 0;
    this.busy = false;
    this.over = false;
  }

  start() {
    if (this.t >= 0) return false;
    this.t = 0;
    this.busy = true;
    return true;
  }

  /** Run one test. Returns the test's row, or null before the ring exists. */
  tap(key) {
    if (this.t < W_MAKE || this.tests[key]) return null;
    this.tests[key] = 1;
    return TESTS.find((q) => q.key === key);
  }

  get tested() { return TESTS.every((q) => this.tests[q.key]); }

  step(d) {
    if (this.t < 0) return null;
    this.t += d;
    let ev = null;
    const t = this.t;
    this.fit = clamp01(t / W_FIT);
    this.inside = clamp01((t - W_FIT - 0.1) / W_INSIDE);
    this.on = clamp01((t - W_FIT - 0.2) / W_ON);
    if (!this.fitted && t > W_FIT) { this.fitted = 1; ev = 'fit'; }
    if (!this.insideOnce && t > W_FIT + 0.1) { this.insideOnce = 1; ev = 'inside'; }
    if (!this.onOnce && t > W_FIT + 0.2) { this.onOnce = 1; ev = 'on'; }
    if (t > W_MAKE && t < W_END) {
      if (!this.makeOnce) { this.makeOnce = 1; ev = 'make'; }
      this.made += 11 * d;
      const due = Math.floor(this.made) - this.rings.length;
      for (let i = 0; i < due && this.rings.length < 15; i++) {
        this.rings.push({ x: LAY_WALL.cyclase.x + ((i * 37) % 5 - 2) * 15, y: LAY_WALL.mem.y + LAY_WALL.mem.h + 10, life: -i * 0.05, max: 2.4, dx: -6 - ((i * 13) % 5) * 11 });
      }
    }
    for (const r of this.rings) { r.life += d; r.y += 30 * d; r.x += (r.dx + Math.sin(r.life * 2.4) * 5) * d; }
    this.rings = this.rings.filter((r) => r.life < r.max);
    // The run is only over once the last ring has drifted away: the loop must not
    // park while rings are still on the move (the freeze probe would call that a freeze).
    if (!this.done && t >= W_END && this.rings.length === 0) { this.done = 1; this.busy = false; this.over = true; ev = 'done'; }
    return ev;
  }

  /** How many rings the tally in the record card shows (0..24). */
  get tally() { return Math.min(16, Math.floor(this.made / 4)); }
}

// -- Model: the chain of folds (observe beat 3, and the explain scene) ---------------------------------

export const CHAIN = [
  { key: 'camp', name: 'cyclic AMP', col: 's3' },
  { key: 'k1', name: 'an enzyme', col: 's1' },
  { key: 'k2', name: 'another enzyme', col: 's5' },
  { key: 'phos', name: 'phosphorylase', col: 's4' },
];

const T_FLIP = 0.62, T_POUR_CHAIN = 1.9;

export class Relay {
  constructor() { this.reset(); }

  reset() {
    this.on = [1, 0, 0, 0];        // link 0 (cyclic AMP) is already on
    this.phos = [0, 0, 0, 0];
    this.at = 1;                  // how far the message has travelled
    this.fly = -1;                // index of the link a phosphate is flying to
    this.flyT = 0;
    this.spun = 0;                // the learner has tested cyclic AMP: does it fit a pocket?
    this.added = 0;               // phosphates added so far
    this.out = [];                // glucose beads leaving the bank
    this.poured = 0;
    this.pouring = 0;
    this.pouredOut = 0;           // the pour has finished; the beads are still in flight
    this.busy = false;
    this.over = false;
    this.rnd = mulberry32(21);
  }

  get finished() { return this.at >= CHAIN.length; }

  /** Test the link, or send the message to the next one. */
  tap(i) {
    if (i === 0 && !this.spun) { this.spun = 1; return 'spun'; }
    if (this.fly >= 0 || this.finished || i !== this.at) return null;
    this.fly = i;
    this.flyT = 0;
    this.busy = true;
    return 'go';
  }

  step(d) {
    if (this.fly >= 0) {
      this.flyT += d;
      if (this.flyT >= T_FLIP) {
        this.on[this.fly] = 1;
        this.phos[this.fly] = 1;
        this.added += PHOS_PER_LINK;
        this.fly = -1;
        this.flyT = 0;
        this.at++;
        this.busy = this.finished;
      }
    }
    if (this.finished && this.pouring < 1) {
      this.pouring = Math.min(1, this.pouring + d / T_POUR_CHAIN);
      const want = Math.round(GLU_OUT * this.pouring);
      while (this.poured < want) {
        this.out.push({
          x: 500 + this.rnd() * 120, y: 200 + (this.rnd() - 0.5) * 30,
          vx: -150 - this.rnd() * 90, vy: -10 - this.rnd() * 40,
          life: 0, max: 1.7,
        });
        this.poured++;
      }
      if (this.pouring >= 1) this.pouredOut = 1;
    }
    for (const b of this.out) { b.life += d; b.x += b.vx * d; b.y += b.vy * d; }
    this.out = this.out.filter((b) => b.life < b.max && b.x > 8);
    // over once the last bead has left: the loop must not park while any is moving
    if (this.pouredOut && this.out.length === 0 && !this.over) {
      this.over = true;
      this.busy = false;
    }
    return null;
  }
}

// -- Model: the what-if, a relay with no off (no-shutoff) ---------------------------------------------

/** Adrenaline in the blood: it arrives in 2 s and is gone within minutes. */
export function adrLevel(t) {
  if (t <= 0) return 0;
  return t < 2 ? t / 2 : Math.exp(-(t - 2) / 120);
}

/** How hard the relay is running, t in body seconds. cut = the cutter is in place. */
export function relayAt(t, cut) {
  if (t <= 0) return 0;
  if (cut) return clamp01((t - 2) / 1.2) * Math.exp(-Math.max(0, t - 3.2) / CUT_TAU);
  return t < 2 ? t / 2 : (1 + (1 - Math.exp(-(t - 2) / 120))) / 2;
}

/** How long the relay stays on with the cutter in place (seconds of body time). */
export const CUT_ON_S = Math.round(3.2 + CUT_TAU * Math.log(20));

const SUG_PER_S = 1 / 900;                 // beads of glucose per relay-second
const SUG_TABLE = (() => {
  const step = 2, n = Math.round((RUN_H * 3600) / step) + 1;
  const out = [[], []];                    // 0 = cutter removed, 1 = cutter in place
  for (let c = 0; c < 2; c++) {
    const cut = c === 1;
    let acc = 0;
    for (let i = 0; i < n; i++) acc += relayAt(i * step, cut) * step;
    out[c].push(acc * SUG_PER_S);
  }
  return out;
})();

/** Beads of sugar paid out of the bank by body second t. */
export function sugOut(t, cut) {
  const tab = SUG_TABLE[cut ? 1 : 0];
  const u = Math.max(0, Math.min(tab.length - 1, t / 2));
  const i = Math.floor(u), f = u - i;
  return (tab[i] || 0) * (1 - f) + (tab[i + 1] ?? tab[i] ?? 0) * f;
}

const T_ACT1 = 2.4, T_ACT2 = 5.2;

export class Shutoff {
  constructor() { this.reset(); }

  reset(cut = true) {
    this.t = 0;
    this.cut = cut;
    this.going = false;
    this.minU = 0;          // the playhead across the first minute
    this.hrU = 0;           // the wipe across the next 3 hours
    this.leg = 0;           // 0 = the first minute, 1 = the hours
    this.over = false;
    this.busy = false;
  }

  start() {
    this.t = 0;
    this.minU = 0;
    this.hrU = 0;
    this.leg = 0;
    this.going = true;
    this.over = false;
    this.busy = true;
  }

  /** Body seconds the playhead is at. */
  get bodyT() {
    if (this.t <= T_ACT1) return 60 * (this.t / T_ACT1);
    const u = Math.max(0, Math.min(1, (this.t - T_ACT1) / (T_ACT2 - T_ACT1)));
    return 60 + (RUN_H * 3600 - 60) * smooth(u);
  }

  /** How hard the relay is running right now. */
  get rel() { return relayAt(this.bodyT, this.cut); }

  /** Beads of sugar gone from the bank. */
  get paid() { return sugOut(this.bodyT, this.cut); }

  get bankFrac() { return Math.max(0, 1 - this.paid / BANK_MAX); }

  step(d) {
    if (!this.going) return;
    this.t += d;
    if (this.t < T_ACT1) { this.leg = 0; this.minU = this.t / T_ACT1; this.hrU = 0; } else {
      this.leg = 1;
      this.hrU = Math.max(0, Math.min(1, (this.t - T_ACT1) / (T_ACT2 - T_ACT1)));
    }
    if (this.t >= T_ACT2) { this.going = false; this.busy = false; this.over = true; }
  }
}

// -- Drawing for the what-if ---------------------------------------------------------------------------

/** A round cell: cytoplasm, a wall ring with bead highlights. */
export function drawCellCircle(ctx, c, x, y, r) {
  const inner = mix(c.bgSurface, c.s1, 0.2);
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, TAU);
  ctx.fillStyle = darken(inner, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = inner;
  ctx.fill();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + 0.2;
    ellipse(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 5, 5);
    ctx.fillStyle = mix(c.s1, c.bgSurface, 0.42);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = mix(c.s1, c.bgDeep, 0.25);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A filled activity area across a strip. level(u) gives 0..1; upto is the playhead. */
export function drawArea(ctx, c, x, y, w, h, upto, level, col) {
  const n = 30;
  const u = Math.max(0, Math.min(1, upto));
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  for (let i = 0; i <= n; i++) {
    const q = u * (i / n);
    ctx.lineTo(x + q * w, y + h - clamp01(level(q)) * (h - 3));
  }
  ctx.lineTo(x + u * w, y + h);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
}

/** The frame of one chart row: two strips with a break between them. */
export function drawStripFrame(ctx, c, y) {
  const L = LAY_SHUT;
  const frame = mix(c.bgDeep, c.labelMuted, 0.22);
  for (const [x, w] of [[L.minX, L.minW], [L.hrX, L.hrW]]) {
    rr(ctx, x, y, w, L.stripH, 6);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(L.minX + L.minW + 5, y);
  ctx.lineTo(L.minX + L.minW + 9, y + 7);
  ctx.lineTo(L.minX + L.minW + 5, y + 14);
  ctx.lineTo(L.minX + L.minW + 9, y + 21);
  ctx.strokeStyle = frame;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** The liver cell, the cutter and the heart of the what-if. o: { rel, cut, frac, t } */
export function drawShutCell(ctx, c, t, o) {
  const L = LAY_SHUT;
  const w = L.wall;
  drawCellCircle(ctx, c, w.x, w.y, w.r);
  drawReceptor(ctx, c, w.x, w.y - w.r + 8, 26, { fit: clamp01(o.rel * 2), inside: clamp01(o.rel * 2), angle: 0, scale: 0.72 });
  const n = Math.round(4 * clamp01(o.rel));
  for (let i = 0; i < n; i++) {
    const a = i * 1.9;
    drawCAMP(ctx, c, w.x + Math.cos(a) * 30, w.y - 6 + Math.sin(a) * 22, 0.62, t + i);
  }
  drawBank(ctx, c, w.x, w.y + 48, o.frac, { scale: 0.62 });
  if (o.cut) {
    const snap = (Math.sin(t * 3.2) * 0.5 + 0.5) * clamp01(o.rel * 2);
    drawCutter(ctx, c, w.x + 4, w.y - 38, 0.82, t, { snap });
  } else {
    drawCutter(ctx, c, L.cutter.x, L.cutter.y, 0.6, t, { dim: true, snap: 0.9 });
    pill(ctx, c, 'away', L.cutter.x, L.cutter.y + 34, { bg: c.bad, size: 14 });
  }
  drawHeart(ctx, c, L.heart.x, L.heart.y, L.heart.r, o.rel > 0.05 ? 3 : 1, t);
}
