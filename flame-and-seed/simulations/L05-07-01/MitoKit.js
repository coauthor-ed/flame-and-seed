/**
 * MitoKit - the shared world of the MitoTour family (V.5 L07, two membranes):
 * a mitochondrion in cross-section with its two bilayers, the folds of the
 * inner wall, the three spaces they make, and the one pyruvate that walks in
 * and comes out as acetyl-CoA. No scene class lives here.
 *
 * Coordinates are the shared 680 x 520 design space. The cell's open room is
 * ROOM; the mitochondrion sits in it at MITO; the read-outs sit on STRIP.
 * Outside the outer wall is the space outside, the ring between the two walls
 * is the gap, and the middle is the matrix.
 *
 * Model numbers (the scene's own):
 *   inner wall surface, against a smooth wall of the same size
 *       0 folds 1.0x   1 fold 1.9x   2 folds 3.1x   3 folds 5.0x
 *       (about five times at full folding is the figure the slide gives, and
 *        the range usually quoted for real cristae; these are that figure read
 *        off a fold count, not measured off the picture - the s02 Lens card
 *        says so)
 *   one pyruvate: 3 carbons in, 1 leaves as gas, 2 left on the handle,
 *   1 bucket filled by 2 electrons
 *   the run: across 2.4 s, carrier 0.45 s, inside 1.0 s, work 1.5 s,
 *        gas out 0.9 s, bucket 0.6 s, handle 0.7 s
 */
import {
  mulberry32, rr, ellipse, blob, stadium, font, pill, mix, lighten, darken, alpha, drawCard,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;

// -- Layout -------------------------------------------------------------------

export const ROOM = { x: 14, y: 34, w: 652, h: 462 };
export const MITO = { x: 340, y: 256, rx: 196, ry: 140, band: 12, gap: 20, depthX: 0.26, depthY: 0.46 };
export const IRX = MITO.rx - MITO.band - MITO.gap;   // 164: inner wall, outer edge
export const IRY = MITO.ry - MITO.band - MITO.gap;   // 108
export const MRX = IRX - MITO.band;                   // 152: the matrix
export const MRY = IRY - MITO.band;                   // 96
export const STRIP = { x: 24, y: 416, w: 632, h: 72 };
export const MAX_FOLDS = 3;
export const AREA = [1, 1.9, 3.1, 5.0];              // inner wall surface, x a smooth wall

// The two fixed parts of the drawing sit where the fold function always leaves a
// lobe of the inner wall: straight up and straight down.
export const WHEEL_A = -Math.PI / 2;                 // the big enzyme, on the top lobe
export const GATE_A = Math.PI / 2;                   // the carrier, on the bottom lobe
export const ENTRY_A = -Math.PI * 0.78;              // where a pyruvate crosses the outer wall

export const WHEEL_XY = { x: 340, y: 176 };          // the enzyme, on the matrix face of the wall
export const WHEEL_R = 27;
export const MOUTH_DY = 38;                          // the enzyme's mouth, inside the matrix
export const BUCKET_XY = { x: 396, y: 292 };
export const COA_XY = { x: 276, y: 276 };
export const GAS_XY = { x: 152, y: 150 };
export const START = { x: 78, y: 150 };
export const CARBON_R = 8;

/** The carrier's place: the middle of the inner wall at the bottom lobe. */
export function gatePoint(fa) {
  return wallPoint(GATE_A, IRX - MITO.band / 2, IRY - MITO.band / 2, foldK(GATE_A, fa));
}

/** How deep the inner wall is folded at angle a: 0 at a lobe, 1 at a fold's tip. */
function dipAt(a, fa) {
  if (!(fa > 0.01)) return 0;
  const fr = ((a + Math.PI / 2) / TAU) * 2 * fa;
  const k = 0.5 - 0.5 * Math.cos(fr * TAU);
  return k * k;
}
/** The inner wall's radius factors at angle a: deep folds, narrow across. */
export function foldK(a, fa) {
  const d = dipAt(a, fa);
  return { x: 1 - MITO.depthX * d, y: 1 - MITO.depthY * d };
}
/** A point on a wall. k is 1, or foldK(a, fa) for the inner wall. */
export function wallPoint(a, rx, ry, k) {
  const kk = typeof k === 'number' ? { x: k, y: k } : k;
  return { x: MITO.x + rx * kk.x * Math.cos(a), y: MITO.y + ry * kk.y * Math.sin(a) };
}
/** A point on the inner wall's edge. */
export function innerPoint(a, fa, inset = 0) {
  return wallPoint(a, IRX - inset, IRY - inset, foldK(a, fa));
}
/** A point in the gap at angle a, for a drawn fold count. */
export function gapAt(a, fa) {
  const o = wallPoint(a, MITO.rx - MITO.band, MITO.ry - MITO.band, 1);
  const i = innerPoint(a, fa);
  return { x: (o.x + i.x) / 2, y: (o.y + i.y) / 2 };
}

function edge(ctx, rx, ry, k) {
  const N = 240;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * TAU;
    const raw = typeof k === 'function' ? k(a) : k;
    const kk = typeof raw === 'number' ? { x: raw, y: raw } : raw;
    const x = MITO.x + rx * kk.x * Math.cos(a);
    const y = MITO.y + ry * kk.y * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function band(ctx, rx0, ry0, k0, rx1, ry1, k1, col) {
  ctx.save();
  ctx.translate(0, 4);
  ctx.beginPath();
  edge(ctx, rx0, ry0, k0);
  edge(ctx, rx1, ry1, k1);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill('evenodd');
  ctx.restore();
  ctx.beginPath();
  edge(ctx, rx0, ry0, k0);
  edge(ctx, rx1, ry1, k1);
  ctx.fillStyle = col;
  ctx.fill('evenodd');
}

// -- The room and the mitochondrion -------------------------------------------

/** The cell's open room: a panel with a cushion, a rim and water drifting in it. */
export function drawRoom(ctx, c, t, o = {}) {
  const r = ROOM;
  rr(ctx, r.x, r.y + 5, r.w, r.h, 16);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, r.x, r.y, r.w, r.h, 16);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.07);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  const rnd = mulberry32(4);
  for (let i = 0; i < 24; i++) {
    const x = r.x + 18 + rnd() * (r.w - 36);
    const y = r.y + 18 + rnd() * (r.h - 36);
    ctx.beginPath();
    ctx.arc(x + Math.sin(t * 0.5 + i * 1.7) * 4, y + Math.cos(t * 0.45 + i) * 4, 3 + rnd() * 2.5, 0, TAU);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.5);
    ctx.fill();
  }
  if (o.tag !== false) pill(ctx, c, o.room || 'the cell', r.x + 18, r.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
}

/** The dashed outline of a wall that is not built yet: outer, inner, or none. */
export function drawGhost(ctx, c, which, t) {
  if (which !== 'outer' && which !== 'inner') return;
  const rx = which === 'outer' ? MITO.rx : IRX;
  const ry = which === 'outer' ? MITO.ry : IRY;
  ctx.save();
  ctx.setLineDash([7, 8]);
  ctx.lineDashOffset = -t * 8;
  ctx.lineWidth = 3;
  ctx.strokeStyle = alpha(lighten(which === 'outer' ? c.s7 : c.s4, 0.2), 0.75);
  ctx.beginPath();
  ctx.ellipse(MITO.x, MITO.y, rx, ry, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** The cross-section from the outside in. o: { outer, inner, fa, glow } */
export function drawMito(ctx, c, o) {
  if (!o.outer) return;
  const fa = o.fa || 0;
  const kk = (a) => foldK(a, fa);
  ctx.beginPath();
  edge(ctx, IRX, IRY, kk);
  ctx.fillStyle = o.inner ? mix(c.bgSurface, c.s1, 0.45) : mix(c.bgSurface, c.s5, 0.24);
  ctx.fill();                                          // the gap, or one undivided inside
  if (o.inner) {
    ctx.beginPath();
    edge(ctx, MRX, MRY, kk);
    ctx.fillStyle = mix(c.bgSurface, c.warning, 0.32); // the matrix
    ctx.fill();
  }
  if (o.glow) matrixGlow(ctx, c, o.t || 0, o.inner ? MRX : IRX, o.inner ? MRY : IRY);
  band(ctx, MITO.rx, MITO.ry, () => 1, MITO.rx - MITO.band, MITO.ry - MITO.band, () => 1, c.s7);
  if (o.inner) band(ctx, IRX, IRY, kk, MRX, MRY, kk, c.s4);
  ctx.beginPath();
  edge(ctx, MITO.rx, MITO.ry, () => 1);
  ctx.strokeStyle = alpha(lighten(c.s7, 0.5), 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (o.inner) {
    ctx.beginPath();
    edge(ctx, IRX, IRY, kk);
    ctx.strokeStyle = alpha(lighten(c.s4, 0.5), 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function matrixGlow(ctx, c, t, rx, ry) {
  ctx.save();
  blob(ctx, MITO.x, MITO.y, rx * 0.78, ry * 0.78, 7, 0.05, t * 0.6);
  ctx.fillStyle = alpha(c.warning, 0.16);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = t * 0.7 + i * 0.9;
    const k = 0.35 + 0.65 * Math.abs(Math.sin(a * 2));
    ctx.beginPath();
    ctx.arc(MITO.x + Math.cos(a * 1.3 + i) * rx * 0.5, MITO.y + Math.sin(a + i * 1.7) * ry * 0.5,
      2.5 + 2 * k, 0, TAU);
    ctx.fillStyle = alpha(c.warning, 0.42 * k);
    ctx.fill();
  }
  ctx.restore();
}

// -- Small parts ---------------------------------------------------------------

function drawFace(ctx, c, x, y, r, mood, t) {
  const ink = darken(c.bgDeep, 0.05);
  const blink = Math.sin(t * 1.2) > 0.95 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.42, y - r * 0.14, r * 0.22, r * 0.26 * blink);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, x + s * r * 0.42 + r * 0.05, y - r * 0.12, r * 0.11, r * 0.14 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + r * 0.16, r * 0.44, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (mood === 'work') ctx.arc(x, y + r * 0.62, r * 0.44, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, y + r * 0.3, r * 0.36, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** A carbon: flat disc, cushion under it, one highlight, sometimes a face. */
export function drawCarbon(ctx, c, x, y, r, col, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.38, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.face) drawFace(ctx, c, x, y, r * 0.56, o.mood || 'ok', o.t || 0);
  ctx.restore();
}

/** n carbons in a row, with bonds. Returns the spacing used. */
export function drawSkeleton(ctx, c, x, y, n, r, col, o = {}) {
  const step = r * 2.3;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (let i = 0; i < n - 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * step, y);
    ctx.lineTo(x + (i + 1) * step, y);
    ctx.strokeStyle = alpha(c.bgDeep, 0.5);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  for (let i = 0; i < n; i++) drawCarbon(ctx, c, x + i * step, y, r, col, o);
  ctx.restore();
  return step;
}

/** Carbon dioxide: one carbon between two oxygens, with a face on the carbon. */
export function drawCO2(ctx, c, x, y, s, o = {}) {
  const r = 6.5 * s;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawCarbon(ctx, c, x - 14 * s, y, r, c.glass, {});
  drawCarbon(ctx, c, x + 14 * s, y, r, c.glass, {});
  drawCarbon(ctx, c, x, y, r * 1.1, c.waste, { face: true, mood: 'happy', t: o.t || 0 });
  ctx.restore();
}

/** The big enzyme: a wheel with a face. Only the arms and knobs turn. */
export function drawWheel(ctx, c, x, y, r, ang, o = {}) {
  const col = o.dim ? mix(c.s5, c.bgSurface, 0.5) : c.s5;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (let i = 0; i < 3; i++) {
    const a = ang + (i * TAU) / 3;
    const ax = x + Math.cos(a) * r * 1.3;
    const ay = y + Math.sin(a) * r * 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ax, ay);
    ctx.strokeStyle = darken(col, 0.25);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ax, ay, r * 0.24, 0, TAU);
    ctx.fillStyle = darken(col, 0.2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.4, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.ghost) {
    cross(ctx, c, x, y, r * 0.45, 4);
  } else {
    drawFace(ctx, c, x, y + r * 0.05, r * 0.46, o.mood || 'ok', o.t || 0);
  }
  ctx.restore();
}

function cross(ctx, c, x, y, r, lw) {
  ctx.beginPath();
  ctx.moveTo(x - r, y - r);
  ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r);
  ctx.lineTo(x - r, y + r);
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The carrier in the inner wall: two lips that part for the pyruvate. */
export function drawCarrier(ctx, c, x, y, open, o = {}) {
  const col = o.dim ? mix(c.s1, c.bgSurface, 0.6) : c.s1;
  const w = 46, h = 10;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (const s of [-1, 1]) {
    const d = s * (7 + open * 11);
    stadium(ctx, x - w / 2 + 3, y + d - h / 2 + 3, w - 6, h);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    stadium(ctx, x - w / 2, y + d - h / 2, w - 6, h);
    ctx.fillStyle = s < 0 ? lighten(col, 0.18) : col;
    ctx.fill();
    ellipse(ctx, x - w * 0.22, y + d - h * 0.2, 7, 2.4, -0.15);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
  }
  if (o.dim) cross(ctx, c, x, y, 8, 3);
  ctx.restore();
}

/** The bucket (NAD+): a pail, wider at the top, with a bail handle and two beads. */
export function drawBucket(ctx, c, x, y, fill, o = {}) {
  const col = fill > 0.5 ? c.s3 : c.glass;
  const w = 36, h = 28;
  const body = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h / 2 + dy);
    ctx.lineTo(x + w / 2, y - h / 2 + dy);
    ctx.lineTo(x + w / 2 - 7, y + h / 2 + dy);
    ctx.lineTo(x - w / 2 + 7, y + h / 2 + dy);
    ctx.closePath();
  };
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the bail: a half arc over the rim, with the two nucleotide beads on top
  const rim = y - h / 2;
  ctx.beginPath();
  ctx.arc(x, rim, 17, Math.PI, TAU);
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (let i = 0; i < 2; i++) {
    const bx = x - 7 + i * 14;
    const by = rim - 24;
    ctx.beginPath();
    ctx.arc(bx, by + 2.5, 6.5, 0, TAU);
    ctx.fillStyle = darken(c.s5, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, 6.5, 0, TAU);
    ctx.fillStyle = c.s5;
    ctx.fill();
  }
  body(3);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  body(0);
  ctx.fillStyle = col;
  ctx.fill();
  stadium(ctx, x - w / 2 - 3, y - h / 2 - 7, w + 6, 9);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  stadium(ctx, x - w / 2 - 3, y - h / 2 - 10, w + 6, 9);
  ctx.fillStyle = lighten(col, 0.28);
  ctx.fill();
  ellipse(ctx, x - w * 0.18, y - h * 0.28, w * 0.14, h * 0.08, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (let i = 0; i < Math.round(fill * 2); i++) {
    ctx.beginPath();
    ctx.arc(x - 5 + (i === 0 ? -4 : 6), y, 4.5, 0, TAU);
    ctx.fillStyle = c.s1;
    ctx.fill();
  }
  ctx.restore();
}

/** Coenzyme A: a long handle with a hook at its left end. */
export function drawCoA(ctx, c, x, y, swing, o = {}) {
  const col = o.dim ? mix(c.s6, c.bgSurface, 0.6) : c.s6;
  const L = 78, h = 16;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.rotate((1 - swing) * -1.2);
  ctx.translate(-x, -y);
  stadium(ctx, x, y - h / 2 + 3, L, h);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  stadium(ctx, x, y - h / 2, L, h);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x + L * 0.55, y - 2, 22, 3.5, 0);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 2, y, 7, Math.PI * 0.45, Math.PI * 1.55);
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

// -- The read-out strip ----------------------------------------------------------

/** A row of big read-outs on a card. cols: [{ label, value, col }] */
export function drawStrip(ctx, c, cols) {
  const s = STRIP;
  drawCard(ctx, c, s.x, s.y, s.w, s.h);
  const cw = s.w / cols.length;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  cols.forEach((col, i) => {
    const cx = s.x + cw * (i + 0.5);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(col.label, cx, s.y + 24);
    ctx.fillStyle = col.col || c.label;
    ctx.font = font(c, 800, 26, true);
    ctx.fillText(String(col.value), cx, s.y + 50);
  });
}

// -- The pyruvate run -------------------------------------------------------------

const T_CROSS = 2.4, T_GATE = 0.45, T_IN = 1.0, T_WORK = 1.5, T_OUT = 0.9, T_FILL = 0.6, T_ATTACH = 0.7;
const OUT_BACK = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

const lerp = (a, b, u) => a + (b - a) * u;
function along(p, q, u) {
  const e = Math.max(0, Math.min(1, u));
  return { x: lerp(p.x, q.x, e), y: lerp(p.y, q.y, e) };
}

/**
 * One pyruvate: across the leaky outer wall, through the carrier in the inner
 * wall, to the enzyme; one carbon leaves as gas, a pair of electrons fills the
 * bucket, and the two-carbon piece ends on the coenzyme A handle.
 * step() returns the name of the step that just ended.
 */
export class PyruvateRun {
  constructor() { this.reset(true); }

  reset(two = true) {
    this.two = two;
    this.ph = 'idle';
    this.t = 0;
    this.gate = 0;
    this.out = 0;          // the gas on its way out, 0..1
    this.electrons = 0;    // the pair in flight to the bucket, 0..1
    this.fill = 0;         // how full the bucket is, 0..1
    this.swing = 0;        // the handle swinging in, 0..1
    this.ride = 0;         // the two-carbon piece riding the handle in, 0..1
    this.split = 0;        // the carbon leaving the skeleton, 0..1
    this.ang = 0;
    this.mood = 'ok';
  }

  get busy() { return this.ph !== 'idle' && this.ph !== 'done'; }
  get finished() { return this.ph === 'done'; }

  /** Put a fresh pyruvate outside and start it moving. */
  start(two = this.two) {
    this.reset(two);
    this.ph = 'cross';
  }

  /** Where the three-carbon skeleton is now, for a drawn fold count. */
  pos(fa) {
    const mouth = { x: WHEEL_XY.x - CARBON_R * 2.3, y: WHEEL_XY.y + MOUTH_DY };
    const gate = gatePoint(fa);
    if (this.ph === 'cross') {
      const u = Math.min(1, this.t / T_CROSS);
      const entry = wallPoint(ENTRY_A, MITO.rx, MITO.ry, 1);
      if (!this.two) {
        if (u < 0.45) return along(START, entry, OUT_BACK(u / 0.45));
        return along(entry, mouth, OUT_BACK((u - 0.45) / 0.55));
      }
      const g = gapAt(ENTRY_A, fa);
      if (u < 0.4) return along(START, entry, OUT_BACK(u / 0.4));
      if (u < 0.58) return along(entry, g, (u - 0.4) / 0.18);
      return along(g, gate, OUT_BACK((u - 0.58) / 0.42));
    }
    if (this.ph === 'gate') return gate;
    if (this.ph === 'inside') return along(gate, mouth, OUT_BACK(this.t / T_IN));
    return mouth;
  }

  /** The gate's opening, 0 shut to 1 wide. */
  get gateOpen() {
    if (this.ph === 'gate') return Math.sin(Math.min(1, this.t / T_GATE) * Math.PI);
    if (this.ph === 'inside' && this.t < 0.5) return 1 - this.t;
    return 0;
  }

  step(d) {
    if (!this.busy) return '';
    this.t += d;
    if (this.ph === 'work' || this.ph === 'out') this.ang += d * 3.4;
    const end = (dur, next) => {
      if (this.t < dur) return false;
      this.t -= dur;
      this.ph = next;
      return true;
    };
    switch (this.ph) {
      case 'cross':
        if (end(T_CROSS, this.two ? 'gate' : 'inside')) return 'in';
        break;
      case 'gate':
        if (end(T_GATE, 'inside')) return 'gated';
        break;
      case 'inside':
        if (end(T_IN, 'work')) return 'in';
        break;
      case 'work':
        this.mood = 'work';
        this.split = Math.min(1, this.t / (T_WORK * 0.7));
        if (end(T_WORK, 'out')) { this.mood = 'ok'; this.split = 1; return 'co2'; }
        break;
      case 'out':
        this.out = Math.min(1, this.t / T_OUT);
        if (end(T_OUT, 'fill')) return 'out';
        break;
      case 'fill':
        this.electrons = Math.min(1, this.t / T_FILL);
        this.fill = Math.max(0, (this.t - T_FILL * 0.45) / (T_FILL * 0.55));
        if (end(T_FILL, 'attach')) { this.fill = 1; return 'full'; }
        break;
      case 'attach':
        this.ride = Math.min(1, this.t / (T_ATTACH * 0.7));
        this.swing = Math.min(1, this.t / T_ATTACH);
        if (end(T_ATTACH, 'done')) { this.ride = 1; this.swing = 1; this.mood = 'happy'; return 'done'; }
        break;
      default:
        break;
    }
    return '';
  }
}

// -- The whole rig ---------------------------------------------------------------

const BUILD_S = 0.8, FOLD_S = 0.75;
// where the next two lessons' machinery stands when there is no inner wall
const GHOSTS = [{ x: 200, y: 312 }, { x: 250, y: 318 }, { x: 300, y: 312 }];

/**
 * Walls, folds and one run, with the tally of what the runs have done.
 * step() returns the run event that just ended ('' otherwise).
 */
export class MitoRig {
  constructor(o = {}) {
    this.two = o.two ?? true;
    this.outer = false;
    this.inner = false;
    this.fa = 0;
    this.target = 0;
    this.outerA = 0;
    this.innerA = 0;
    this.tally = { pyr: 0, gas: 0, bucket: 0 };
    this.run = new PyruvateRun();
    this.run.reset(this.two);
    this.machinery = false;      // the little wheels in the inner wall
    this.mood = 'ok';
  }

  get fold() { return Math.round(this.target); }
  get area() { return AREA[Math.min(MAX_FOLDS, this.fold)]; }
  get spaces() { return this.outer ? (this.inner ? 3 : 2) : 0; }

  get busy() {
    return this.run.busy || this.fa < this.target - 0.004 || this.outerA < (this.outer ? 1 : 0)
      || this.innerA < (this.inner ? 1 : 0);
  }

  build(which) {
    if (which === 'outer' && !this.outer) this.outer = true;
    else if (which === 'inner' && this.outer && !this.inner) this.inner = true;
    else return false;
    return true;
  }

  foldTo(n) {
    const k = Math.max(0, Math.min(MAX_FOLDS, n | 0));
    if (k === this.target) return false;
    this.target = k;
    return true;
  }

  feed() {
    if (this.run.busy) return false;
    this.run.start(this.two);
    this.mood = 'ok';
    return true;
  }

  step(d) {
    this.outerA = this.outer ? Math.min(1, this.outerA + d / BUILD_S) : 0;
    this.innerA = this.inner ? Math.min(1, this.innerA + d / BUILD_S) : 0;
    if (this.fa < this.target) this.fa = Math.min(this.target, this.fa + d / FOLD_S);
    const ev = this.run.step(d);
    if (ev === 'co2') this.tally.gas++;
    if (ev === 'full') this.tally.bucket++;
    if (ev === 'done') { this.tally.pyr++; this.mood = 'happy'; }
    return ev;
  }

  /**
   * Room, walls, parts and the run.
   * o: { room, glow, wheel, bucket, carrier, machinery, ghosts, wait, zoom, at }
   */
  draw(ctx, c, t, o = {}) {
    drawRoom(ctx, c, t, { room: o.room });
    const s = Math.max(0.001, this.outerA) * (o.zoom ?? 1);
    const ax = o.at ? o.at.x : MITO.x;
    const ay = o.at ? o.at.y : MITO.y;
    ctx.save();
    if (s !== 1) {
      ctx.translate(ax, ay);
      ctx.scale(s, s);
      ctx.translate(-MITO.x, -MITO.y);
    }
    drawMito(ctx, c, { outer: this.outerA > 0.01, inner: this.innerA > 0.01, fa: this.fa, glow: o.glow, t });
    const walled = this.innerA > 0.01;
    if (o.machinery && walled) {
      for (const a of [Math.PI, 0]) {
        const p = innerPoint(a, this.fa, MITO.band);
        const q = innerPoint(a, this.fa, MITO.band + 16);
        drawWheel(ctx, c, (p.x + q.x) / 2, (p.y + q.y) / 2, 12, t * 0.4, { dim: true, t });
      }
    }
    if (o.ghosts && (o.ghosts === 'out' || walled)) {
      for (let i = 0; i < 3; i++) {
        if (o.ghosts === 'out') drawWheel(ctx, c, GHOSTS[i].x, GHOSTS[i].y, 14, 0, { dim: true, ghost: true, t });
        else {
          const a = Math.PI + (i - 1) * 0.42;
          const p = innerPoint(a, this.fa, MITO.band);
          const q = innerPoint(a, this.fa, MITO.band + 20);
          drawWheel(ctx, c, (p.x + q.x) / 2, (p.y + q.y) / 2, 11, 0, { t });
        }
      }
    }
    if (o.wheel) drawWheel(ctx, c, WHEEL_XY.x, WHEEL_XY.y, WHEEL_R, this.run.ang, { mood: this.mood, t });
    if (o.carrier && walled) {
      const p = gatePoint(this.fa);
      drawCarrier(ctx, c, p.x, p.y, this.run.gateOpen, { dim: o.carrierDim, t });
    }
    if (o.bucket) drawBucket(ctx, c, BUCKET_XY.x, BUCKET_XY.y, this.run.fill, {});
    if (o.wait && this.run.ph === 'idle') {
      drawSkeleton(ctx, c, START.x, START.y + Math.sin(t * 2) * 3, 3, CARBON_R, c.s2, { t });
    }
    if (this.run.ph === 'attach' || this.run.ph === 'done') {
      drawCoA(ctx, c, COA_XY.x, COA_XY.y, this.run.swing, {});
    }
    if (this.run.busy || this.run.ph === 'done') this.drawRun(ctx, c, t);
    ctx.restore();
  }

  /** The skeleton, the carbon that leaves, the electrons and the handle. */
  drawRun(ctx, c, t) {
    const r = this.run;
    const a0 = { x: WHEEL_XY.x - CARBON_R * 2.3, y: WHEEL_XY.y + MOUTH_DY };
    const a1 = { x: COA_XY.x - 24, y: COA_XY.y };
    const gone = r.split > 0;
    const p = along(a0, a1, r.ride);
    drawSkeleton(ctx, c, p.x, p.y, gone ? 2 : 3, CARBON_R, c.s2, { t });
    if (gone) {
      const off = { x: a0.x - 26 * r.split, y: a0.y - 30 * r.split };
      const at = r.out > 0 ? along(off, GAS_XY, r.out) : off;
      const grow = r.split > 0.45 ? Math.min(1, (r.split - 0.45) / 0.55) : 0;
      drawCO2(ctx, c, at.x, at.y, 0.62 + 0.38 * grow, { t });
    }
    if (r.electrons > 0 && r.fill < 1) {
      for (let i = 0; i < 2; i++) {
        const u = Math.max(0, Math.min(1, r.electrons * 1.4 - i * 0.18));
        const e = along(p, BUCKET_XY, u);
        ctx.beginPath();
        ctx.arc(e.x + (i === 0 ? -3 : 3), e.y - Math.sin(u * Math.PI) * 18, 4.5, 0, TAU);
        ctx.fillStyle = c.s1;
        ctx.fill();
      }
    }
  }
}
