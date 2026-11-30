/**
 * DamKit - the shared world of the DamTurbine family (L05-07-04): the inner
 * wall of a mitochondrion drawn flat as a dam, the gap above it, the matrix
 * below, the chain's four blocks, the turbine that spans the wall, and the
 * model that runs them. No scene class lives here.
 *
 * Coordinates are the shared 680 x 520 design space. The cross-section fills
 * PANEL: the outer wall band, the gap, the inner wall band and the matrix are
 * the three spaces of L05-07-01's mitochondrion, unrolled into a flat slice.
 * The NADH bucket and the whole-mitochondrion locator are borrowed from
 * L05-07-01/MitoKit.js, so the same cell looks the same in every lesson.
 *
 * Model numbers (the scene's own):
 *   the gap holds 40 ions at the brim; one carrier pushes 10 of them up
 *     (3, 0, 4, 3 from the four blocks - the slide says ten cross for every
 *     NADH, and L05-07-03 says three of the four blocks do the pushing)
 *   the chain pumps 8 ions a second, one carrier's trip taking 1.1 s, so a
 *     full bucket is 10 carriers and 11 s of chain
 *   an open channel passes 22 ions a second at a full dam, so with the chain
 *     running the dam sits about a third full at 0.07 volts; it reads 0.20
 *     volts at the brim. The wall is drawn as perfect: no slow leak
 *   about four ions to a coin once the ions spent carrying ADP and phosphate
 *     back in are counted, so about 2 coins a second while the chain runs
 *   the turbine turns 1.5 times a second where the real one turns a hundred
 *   a punched hole leaks 5 ions a second whatever the gradient, so three of
 *     them out-run the chain and empty the dam
 *   a limited oxygen supply lasts 7 s, which the scenes call one minute
 */
import {
  rr, ellipse, font, pill, leader, mix, lighten, darken, alpha, drawCard, mulberry32, outBack,
} from '../shared/StoryKit.js';
import { drawBucket, drawMito, MITO } from '../L05-07-01/MitoKit.js';

export { drawBucket, drawMito, MITO };

const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, u) => a + (b - a) * u;
function along(p, q, u) {
  const e = clamp(u, 0, 1);
  return { x: lerp(p.x, q.x, e), y: lerp(p.y, q.y, e) };
}

// -- Layout ---------------------------------------------------------------------

/** The cross-section panel: the cell, sliced flat through both its walls. */
export const PANEL = { x: 20, y: 44, w: 640, h: 332 };
export const OUTER_Y = 60, OUTER_H = 12;            // the outer wall band
export const GAP_Y = 72, GAP_BOT = 218;              // the gap between the walls
export const WALL_Y = 218, WALL_H = 26;              // the inner wall band
export const MAT_Y = 244, MAT_BOT = 376;             // the matrix
export const WALL_CY = WALL_Y + WALL_H / 2;          // 231
export const HEAD_Y = 24;                            // the header row of chips

/** The four chain blocks set in the wall. Three of them push ions up. */
export const BLOCKS = [
  { x: 130, w: 46, pump: 3 },
  { x: 190, w: 46, pump: 0 },
  { x: 250, w: 46, pump: 4 },
  { x: 310, w: 46, pump: 3 },
];
export const BLOCK_H = 42;
export const BLOCK_Y = WALL_CY - BLOCK_H / 2;         // 210

export const O2 = { x: 392, y: WALL_CY, r: 17 };     // oxygen, at the strong end
export const BUCKET_XY = { x: 100, y: 256 };         // the NADH carrier, in the matrix
export const WATER_XY = { x: 392, y: 302 };          // where the water collects
export const TURB = {                                 // ATP synthase
  x: 472, chan: 8,          // half the channel's width
  rotorR: 21, shaftY: 256,
  headY: 278, headRX: 27, headRY: 19,
  pressY: 310, coinX: 508,
};
export const TILL = { x: 552, y: 292, w: 96, h: 80 }; // the coins made so far
export const METER = { x: 550, y: 78, w: 96, h: 58 };  // the voltmeter of III.9
export const HEAT = { x: 420, yTop: 244, yBot: 296, r: 11 };
export const HOLES = [{ x: 92 }, { x: 520 }, { x: 600 }];
export const MOUTH = { x: TURB.x, y: WALL_Y - 8 };   // where ions fall into the channel

/** Where the ions stand when the dam is full: 12 across, 3 deep. */
export const SLOTS = { x0: 150, y0: 86, cols: 10, rows: 4, dx: 34, dy: 36 };

// -- The model's numbers --------------------------------------------------------

export const CAP = 40;            // ions the gap holds at the brim
export const PUMP = 8;            // ions a second the chain pushes
export const FLOW_K = 22;         // ions a second at a full dam, through an open channel
export const HOLE = 5;            // ions a second straight out of one punched hole
export const VOLT_MAX = 0.2;      // volts across the wall at the brim
export const IONS_PER_COIN = 4;   // about four ions to a coin, the transport cost included
export const TURNS_K = 0.19;      // turns a second per ion a second
export const T_LOAD = 1.1;        // seconds for one carrier's trip along the chain
export const NADH_PLENTY = 10;    // carriers in a full supply
export const NADH_DRIP = 4;       // carriers in a slow drip
export const O2_LIMITED = 7;      // seconds of pumping on a limited oxygen supply
export const MINUTE_S = O2_LIMITED;
export const EMPTY = 0.35;        // below this the model calls the gap empty

export const NADH_OPTIONS = [
  { value: 'plenty', label: 'full buckets' },
  { value: 'drip', label: 'a slow drip' },
  { value: 'empty', label: 'none left' },
];
export const O2_OPTIONS = [
  { value: 'plenty', label: 'plenty' },
  { value: 'limited', label: 'a limited supply' },
  { value: 'cut', label: 'cut it off' },
];

/** One carrier's trip: the bucket, the four blocks, the oxygen. */
const PATH = [
  { x: BUCKET_XY.x + 4, y: BUCKET_XY.y - 4 },
  { x: 153, y: WALL_CY }, { x: 213, y: WALL_CY }, { x: 273, y: WALL_CY },
  { x: 333, y: WALL_CY }, { x: O2.x, y: WALL_CY },
];
const EVENTS = [
  { u: 1 / 6, n: 3, x: 153 }, { u: 2 / 6, n: 0, x: 213 },
  { u: 3 / 6, n: 4, x: 273 }, { u: 4 / 6, n: 3, x: 333 },
];

/** Which slot each new ion takes, in a scattered order so the crowd fills evenly. */
const ORDER = (() => {
  const rnd = mulberry32(19);
  const a = [...Array(CAP).keys()];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
})();

/** Where a slot's ion stands. The wobble is fixed, so the crowd never jitters. */
export function slotXY(k) {
  const col = k % SLOTS.cols, row = (k / SLOTS.cols) | 0;
  return {
    x: SLOTS.x0 + col * SLOTS.dx + ((k * 37) % 9) - 4,
    y: SLOTS.y0 + row * SLOTS.dy + ((k * 53) % 11) - 5,
  };
}

/** Where a carrier's electrons are at u along the chain. */
export function loadPos(u) {
  const n = (PATH.length - 1) * clamp(u, 0, 1);
  const i = Math.min(PATH.length - 2, Math.floor(n));
  return along(PATH[i], PATH[i + 1], n - i);
}

// -- Small parts ----------------------------------------------------------------

/** A face from primitives. mood: ok, work, stuck, dead, happy, sad. */
export function drawFace(ctx, c, x, y, r, mood, t) {
  const ink = darken(c.bgDeep, 0.05);
  const blink = Math.sin(t * 1.1 + x) > 0.955 ? 0.18 : 1;
  const eye = (s) => {
    const ex = x + s * r * 0.42, ey = y - r * 0.08;
    if (mood === 'work') {
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.13, ey - r * 0.06);
      ctx.lineTo(ex + r * 0.13, ey + r * 0.04);
      ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.stroke();
      return;
    }
    if (mood === 'dead') {
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.1, ey - r * 0.11);
      ctx.lineTo(ex + r * 0.1, ey + r * 0.11);
      ctx.moveTo(ex + r * 0.1, ey - r * 0.11);
      ctx.lineTo(ex - r * 0.1, ey + r * 0.11);
      ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.stroke();
      return;
    }
    ellipse(ctx, ex, ey, r * 0.19, r * 0.22 * blink);
    ctx.fillStyle = mood === 'stuck' ? ink : c.label;
    ctx.fill();
    ellipse(ctx, ex + r * 0.05, ey + r * 0.02, r * 0.1, r * 0.13 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  };
  eye(-1);
  eye(1);
  ctx.beginPath();
  if (mood === 'happy' || mood === 'ok') ctx.arc(x, y + r * 0.18, r * 0.4, 0.12 * Math.PI, 0.88 * Math.PI);
  else if (mood === 'work') ctx.arc(x, y + r * 0.42, r * 0.24, 0, TAU);
  else if (mood === 'stuck') ctx.arc(x, y + r * 0.4, r * 0.34, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (mood === 'sad') ctx.arc(x, y + r * 0.62, r * 0.4, 1.12 * Math.PI, 1.88 * Math.PI);
  else ctx.arc(x, y + r * 0.28, r * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (mood === 'stuck') {                       // a bead of sweat
    ctx.beginPath();
    ctx.arc(x + r * 0.86, y - r * 0.5, r * 0.12, 0, TAU);
    ctx.fillStyle = c.glass;
    ctx.fill();
  }
}

/** A hydrogen ion: a small disc with a plus on it. */
export function drawIon(ctx, c, x, y, r = 6.5, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, TAU);
  ctx.fillStyle = darken(c.s1, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.36, r * 0.3, r * 0.15, -0.5);
  ctx.fillStyle = lighten(c.s1, 0.55);
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y);
  ctx.lineTo(x + r * 0.4, y);
  ctx.moveTo(x, y - r * 0.4);
  ctx.lineTo(x, y + r * 0.4);
  ctx.stroke();
  ctx.restore();
}

/** An electron: a plain dot, as L05-07-03 drew them. */
export function drawElectron(ctx, c, x, y, r = 4.5, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 1.5, r, 0, TAU);
  ctx.fillStyle = darken(c.warning, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.32, r * 0.32, r * 0.18, -0.5);
  ctx.fillStyle = lighten(c.warning, 0.6);
  ctx.fill();
  ctx.restore();
}

/** One of the chain's four blocks, in the wall, with a face. */
export function drawBlock(ctx, c, b, o = {}) {
  const pumps = b.pump > 0;
  const col = pumps ? c.s5 : mix(c.s5, c.bgSurface, 0.55);
  const { x, w } = b;
  const y = BLOCK_Y, h = BLOCK_H;
  const strain = clamp(o.strain || 0, 0, 1);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x, y - strain * 1.5, w, h, 9);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x + 5, y + 3 - strain * 1.5, w - 10, 6, 3);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  if (pumps) {                                    // a nozzle: this block pushes ions
    rr(ctx, x + w / 2 - 8, y - 7, 16, 8, 3);
    ctx.fillStyle = lighten(col, 0.2);
    ctx.fill();
  } else {
    rr(ctx, x + w / 2 - 8, y - 4, 16, 5, 2.5);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
  }
  drawFace(ctx, c, x + w / 2, y + 16, 11, o.mood || 'ok', o.t || 0);
  ctx.restore();
}

/** Oxygen at the strong end of the line: a ball with a face, greyed when cut. */
export function drawOxygen(ctx, c, x, y, r, o = {}) {
  const live = o.live !== false;
  const col = live ? c.s7 : mix(c.s7, c.bgSurface, 0.55);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (!live) {
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.lineDashOffset = -(o.t || 0) * 10;
    ctx.strokeStyle = alpha(c.bad, 0.85);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r + 7, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  drawFace(ctx, c, x, y + 1, r * 0.62, live ? (o.mood || 'happy') : 'dead', o.t || 0);
  ctx.restore();
}

/** The turbine: the channel's doors, the ring in the wall, the shaft, the head. */
export function drawTurbine(ctx, c, o = {}) {
  const { x } = TURB;
  const chan = clamp(o.chan || 0, 0, 1);
  const ang = o.ang || 0;
  const press = clamp(o.press || 0, 0, 1);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;

  // the channel: a dark cavity in the wall, with two leaves that part in it
  rr(ctx, x - TURB.chan - 1, WALL_Y - 8, (TURB.chan + 1) * 2, WALL_H + 16, 5);
  ctx.fillStyle = mix(c.bgDeep, c.s4, 0.22);
  ctx.fill();
  for (const s of [-1, 1]) {
    const d = s * (TURB.chan * chan);
    rr(ctx, x - TURB.chan + d - 1, WALL_Y - 3, TURB.chan + 2, WALL_H + 6, 4);
    ctx.fillStyle = darken(c.s4, 0.4);
    ctx.fill();
    rr(ctx, x - TURB.chan + d, WALL_Y - 4, TURB.chan, WALL_H + 4, 4);
    ctx.fillStyle = lighten(c.s4, 0.15);
    ctx.fill();
    rr(ctx, x - TURB.chan + d + 1.5, WALL_Y - 2, 2.5, WALL_H - 2, 1.5);
    ctx.fillStyle = lighten(c.s4, 0.55);
    ctx.fill();
  }

  // the ring of the rotor, in the wall, with its knobs
  const r = TURB.rotorR;
  ctx.save();
  ctx.translate(x, WALL_CY);
  ctx.rotate(ang);
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4), 4.2, 0, TAU);
    ctx.fillStyle = darken(c.s4, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4) - 0.8, 3.4, 0, TAU);
    ctx.fillStyle = lighten(c.s4, 0.25);
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, WALL_CY + 3, r, 0, TAU);
  ctx.fillStyle = darken(c.s4, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, WALL_CY, r, 0, TAU);
  ctx.fillStyle = c.s4;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, WALL_CY, r * 0.45, 0, TAU);
  ctx.fillStyle = mix(c.s4, c.bgDeep, 0.35);
  ctx.fill();

  // the shaft down to the head, with an offset knob so the turn is visible
  const kx = Math.cos(ang) * 9, ky = Math.sin(ang) * 7;
  const ty = TURB.shaftY;
  ctx.beginPath();
  ctx.moveTo(x - 5 + kx * 0.3, WALL_CY + r * 0.5);
  ctx.lineTo(x - 4 + kx, ty);
  ctx.lineTo(x + 4 + kx, ty);
  ctx.lineTo(x + 5 + kx * 0.3, WALL_CY + r * 0.5);
  ctx.closePath();
  ctx.fillStyle = darken(c.s4, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 4 + kx * 0.3, WALL_CY + r * 0.5);
  ctx.lineTo(x - 3 + kx, ty - 2);
  ctx.lineTo(x + 3 + kx, ty - 2);
  ctx.lineTo(x + 4 + kx * 0.3, WALL_CY + r * 0.5);
  ctx.closePath();
  ctx.fillStyle = lighten(c.s4, 0.18);
  ctx.fill();

  // the head: three lumps that rock, and the chemistry under them
  const rock = (1 - press) * 0.16;
  ctx.save();
  ctx.translate(x, TURB.headY);
  ctx.rotate(rock);
  ellipse(ctx, 0, 4, TURB.headRX, TURB.headRY);
  ctx.fillStyle = darken(c.s4, 0.4);
  ctx.fill();
  ellipse(ctx, 0, 0, TURB.headRX, TURB.headRY);
  ctx.fillStyle = lighten(c.s4, 0.12);
  ctx.fill();
  ellipse(ctx, -TURB.headRX * 0.3, -TURB.headRY * 0.4, TURB.headRX * 0.3, TURB.headRY * 0.2, -0.4);
  ctx.fillStyle = lighten(c.s4, 0.5);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, s * TURB.headRX * 0.4, -TURB.headRY * 0.55, 7, 4.5, s * 0.3);
    ctx.fillStyle = lighten(c.s4, 0.3);
    ctx.fill();
  }
  ctx.restore();
  drawFace(ctx, c, x, TURB.headY + 1, 10, o.mood || 'happy', o.t || 0);

  // the press: a wedge for ADP and a ball for phosphate, squeezed together
  const py = TURB.pressY;
  const gap = lerp(11, 3, press);
  const ax = TURB.x - gap, px = TURB.x + gap;
  ctx.beginPath();
  ctx.moveTo(ax - 8, py + 5);
  ctx.lineTo(ax - 2, py - 5);
  ctx.lineTo(ax + 7, py - 5);
  ctx.lineTo(ax + 7, py + 5);
  ctx.closePath();
  ctx.fillStyle = darken(c.accent, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(ax - 6, py + 3);
  ctx.lineTo(ax - 1, py - 6);
  ctx.lineTo(ax + 6, py - 6);
  ctx.lineTo(ax + 6, py + 3);
  ctx.closePath();
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py - 1, 7, 0, TAU);
  ctx.fillStyle = darken(c.broth, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py - 2, 6, 0, TAU);
  ctx.fillStyle = c.broth;
  ctx.fill();
  ellipse(ctx, px - 2, py - 4, 2.4, 1.4, -0.5);
  ctx.fillStyle = lighten(c.broth, 0.55);
  ctx.fill();
  ctx.restore();
}

/** A tick, drawn rather than typed, so no font can fail to draw it. */
export function drawTick(ctx, c, x, y, col, k = 1) {
  ctx.save();
  ctx.strokeStyle = col || c.good;
  ctx.lineWidth = 3 * k;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 6 * k, y - 0.5 * k);
  ctx.lineTo(x - 2 * k, y + 4.5 * k);
  ctx.lineTo(x + 6.5 * k, y - 5 * k);
  ctx.stroke();
  ctx.restore();
}

/** A coin: a pressed disc with a rim. */
export function drawCoin(ctx, c, x, y, r = 9, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, TAU);
  ctx.fillStyle = darken(c.s2, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ctx.strokeStyle = darken(c.s2, 0.3);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, TAU);
  ctx.stroke();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.28, r * 0.15, -0.5);
  ctx.fillStyle = lighten(c.s2, 0.55);
  ctx.fill();
  ctx.restore();
}

/** The till: a tray of the coins the run has made, with a count. */
export function drawTill(ctx, c, n, o = {}) {
  const b = TILL;
  const shown = n == null ? 0 : n;
  const col = shown > 0 ? c.s2 : mix(c.s2, c.bgSurface, 0.7);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, b.x, b.y + 4, b.w, b.h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 9);
  ctx.fillStyle = mix(c.bgSurface, c.wood, 0.18);
  ctx.fill();
  rr(ctx, b.x + 5, b.y + 26, b.w - 10, b.h - 31, 6);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.12);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(b.x + 5, b.y + 26);
  ctx.lineTo(b.x + b.w - 5, b.y + 26);
  ctx.stroke();
  for (let i = 0; i < Math.min(shown, 12); i++) {
    const col2 = i % 4, row = (i / 4) | 0;
    drawCoin(ctx, c, b.x + 18 + col2 * 20, b.y + 42 + row * 13, 7);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(c, 800, 15);
  ctx.fillStyle = c.label;
  ctx.fillText(n == null ? 'coins: ?' : `coins: ${n}`, b.x + b.w / 2, b.y + 14);
  ctx.restore();
}

/** A water droplet, for what the oxygen is handed at the end of the line. */
export function drawDroplet(ctx, c, x, y, r, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const drop = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.45 + dy);
    ctx.bezierCurveTo(x + r * 1.15, y - r * 0.3 + dy, x + r * 0.95, y + r * 0.95 + dy, x, y + r * 0.95 + dy);
    ctx.bezierCurveTo(x - r * 0.95, y + r * 0.95 + dy, x - r * 1.15, y - r * 0.3 + dy, x, y - r * 1.45 + dy);
    ctx.closePath();
  };
  drop(2.5);
  ctx.fillStyle = darken(c.glass, 0.4);
  ctx.fill();
  drop(0);
  ctx.fillStyle = c.glass;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y + r * 0.3, r * 0.2, r * 0.3, -0.3);
  ctx.fillStyle = lighten(c.glass, 0.6);
  ctx.fill();
  ctx.restore();
}

/** The voltmeter of III.9, with its two probes, one in each space. */
export function drawMeter(ctx, c, volts, o = {}) {
  const m = METER;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the two leads, out to a probe in the gap and a probe in the matrix
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(m.x + 14, m.y + m.h);
  ctx.lineTo(m.x + 14, GAP_BOT - 16);
  ctx.moveTo(m.x + m.w - 12, m.y + m.h);
  ctx.lineTo(m.x + m.w - 12, MAT_Y + 22);
  ctx.stroke();
  for (const [px, py, sg] of [[m.x + 14, GAP_BOT - 16, 1], [m.x + m.w - 12, MAT_Y + 22, -1]]) {
    pill(ctx, c, sg > 0 ? '+' : '-', px, py, { bg: sg > 0 ? c.s1 : c.glass, size: 14 });
  }
  // the box
  rr(ctx, m.x, m.y + 4, m.w, m.h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, m.x, m.y, m.w, m.h, 9);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.5);
  ctx.fill();
  rr(ctx, m.x + 8, m.y + 8, m.w - 16, 24, 5);
  ctx.fillStyle = mix(c.bgDeep, c.s3, 0.32);
  ctx.fill();
  ctx.font = font(c, 800, 17, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText(`${volts.toFixed(2)} V`, m.x + m.w / 2, m.y + 21);
  ctx.font = font(c, 700, 13);
  ctx.fillStyle = c.labelMuted;
  ctx.fillText(o.caption || 'voltmeter', m.x + m.w / 2, m.y + 45);
  ctx.restore();
}

/** A thermometer with a masked reading, for the what-if. */
export function drawThermometer(ctx, c, masked, o = {}) {
  const h = HEAT;
  const hgt = h.yBot - h.yTop;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, h.x - 7, h.yTop - 8, 14, hgt, 7);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, h.x - 7, h.yTop - 9, 14, hgt, 7);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.5);
  ctx.fill();
  rr(ctx, h.x - 3.5, h.yTop - 4, 7, hgt - 4, 3.5);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
  ctx.fill();
  if (masked) {
    rr(ctx, h.x - 3.5, h.yTop + hgt * 0.35, 7, hgt * 0.6, 3.5);
    ctx.fillStyle = mix(c.bgDeep, c.flame, 0.45);
    ctx.fill();
  } else {
    rr(ctx, h.x - 3.5, h.yTop + 2, 7, hgt * 0.92, 3.5);
    ctx.fillStyle = c.flame;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(h.x, h.yBot + 3, h.r, 0, TAU);
  ctx.fillStyle = darken(c.flame, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(h.x, h.yBot + 1, h.r, 0, TAU);
  ctx.fillStyle = masked ? mix(c.flame, c.bgSurface, 0.4) : c.flame;
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(h.x + 7, h.yTop + 4 + i * 14);
    ctx.lineTo(h.x + 13, h.yTop + 4 + i * 14);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** A punched hole in the wall: ragged dark, with a ring while it is only planned. */
export function drawHole(ctx, c, i, o = {}) {
  const p = HOLES[i];
  const r = 11;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (!o.open) {
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.lineDashOffset = -(o.t || 0) * 12;
    ctx.strokeStyle = alpha(c.bad, 0.8);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, WALL_CY, r, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.ellipse(p.x, WALL_CY + 2, r, r * 0.92, 0, 0, TAU);
  ctx.fillStyle = darken(c.waste, 0.6);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(p.x, WALL_CY, r * 0.9, r * 0.8, 0, 0, TAU);
  ctx.fillStyle = darken(c.waste, 0.35);
  ctx.fill();
  ellipse(ctx, p.x, WALL_CY - r * 0.42, r * 0.72, r * 0.2, 0);
  ctx.fillStyle = mix(c.waste, c.label, 0.25);
  ctx.fill();
  ctx.restore();
}

// -- The whole cross-section -----------------------------------------------------

/**
 * The flat slice: the outer wall band, the gap, the inner wall band, the matrix.
 * o: { gap (0..1 fill), glow, outer, holes }
 */
export function drawPanel(ctx, c, t, o = {}) {
  const p = PANEL;
  const gf = clamp(o.gap || 0, 0, 1);
  ctx.save();
  rr(ctx, p.x, p.y + 5, p.w, p.h, 12);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.24);      // the matrix
  ctx.fill();
  rr(ctx, p.x + 3, p.y + 3, p.w - 6, GAP_BOT - p.y - 3, 9);
  ctx.fillStyle = mix(mix(c.bgSurface, c.s1, 0.12), c.s1, 0.34 * gf);   // the gap, brighter as it fills
  ctx.fill();
  // the outer wall band
  band(ctx, c, p.x + 3, OUTER_Y, p.w - 6, OUTER_H, c.s7, !!o.outer);
  // the inner wall band
  band(ctx, c, p.x + 3, WALL_Y, p.w - 6, WALL_H, c.s4, true);
  // the wall's own shadow line, so the two leaflets read as one thick wall
  ctx.save();
  ctx.globalAlpha *= 0.35;
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + 3, WALL_Y + WALL_H / 2);
  ctx.lineTo(p.x + p.w - 3, WALL_Y + WALL_H / 2);
  ctx.stroke();
  ctx.restore();
  // the panel's rim
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** A wall: two leaflets with a gap between them, a bilayer seen side-on. */
function band(ctx, c, x, y, w, h, col, lit) {
  const lh = (h - 5) / 2;
  for (let i = 0; i < 2; i++) {
    const ly = y + i * (lh + 5);
    ctx.save();
    ctx.translate(0, 3);
    rr(ctx, x, ly, w, lh, 4);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.restore();
    rr(ctx, x, ly, w, lh, 4);
    ctx.fillStyle = lit ? mix(col, c.bgDeep, 0.18) : mix(col, c.bgSurface, 0.6);
    ctx.fill();
    rr(ctx, x + 3, ly + 1.5, w - 6, 2.5, 1.5);
    ctx.fillStyle = lighten(col, lit ? 0.45 : 0.15);
    ctx.fill();
  }
}

// -- A row of big read-outs ------------------------------------------------------

/** A card of read-outs. cols: [{ label, value, col }] */
export function drawReadRow(ctx, c, cols, o = {}) {
  const y = o.y ?? 404, h = o.h ?? 84, x = o.x ?? 24, w = o.w ?? 632;
  drawCard(ctx, c, x, y, w, h);
  const cw = w / cols.length;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  cols.forEach((col, i) => {
    const cx = x + cw * (i + 0.5);
    ctx.font = font(c, 700, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(col.label, cx, y + 24);
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = col.col || c.label;
    ctx.fillText(String(col.value), cx, y + 58);
  });
}

/** The wall cross-section with the whole mitochondrion beside it, for the Lens. */
export function drawLocator(ctx, c, x, y, k, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-MITO.x, -MITO.y);
  drawMito(ctx, c, { outer: true, inner: true, fa: 1, t });
  ctx.restore();
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.lineDashOffset = -t * 10;
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x - 30 * k, y - 98 * k - 8, 60 * k, 44 * k);
  ctx.restore();
  const py = y + 46 * k + 16;
  pill(ctx, c, 'inner wall', x, py, { bg: c.warning, size: 14 });
  leader(ctx, x, py - 14, x, y - 84 * k, c.labelMuted, 0.85);
}

// -- The model ---------------------------------------------------------------------

/**
 * The dam, the chain and the turbine, and every number they read out.
 * step(d) advances the model; busy() is true only while something moves, so the
 * scene comes to rest on its own.
 */
export class DamRig {
  constructor(o = {}) {
    this.reset();
    if (o.nadh) this.setNadh(o.nadh);
    if (o.oxygen) this.setOxygen(o.oxygen);
    if (o.open) this.chanTarget = 1;
    if (o.gap != null) this.fillTo(o.gap);
    if (o.running) this.run();
  }

  reset() {
    this.gapF = 0;             // ions in the gap, a float so the model settles exactly
    this.crowd = [];           // the ions standing in the gap: { s, x, y, u, st }
    this.free = ORDER.slice();
    this.chan = 0;             // 0 shut, 1 open
    this.chanTarget = 0;
    this.ang = 0;              // the rotor's angle
    this.spin = 0;             // turns a second
    this.flow = 0;             // ions a second through the channel
    this.coins = 0;            // coins made by the run
    this.atpAcc = 0;
    this.flying = [];          // coins on their way to the till
    this.load = { u: 0, st: 'idle' };
    this.loadT = 0;
    this.loadsLeft = 0;
    this.o2 = Infinity;        // seconds of oxygen the chain has left
    this.water = 0;            // droplets made
    this.waterA = 0;
    this.leaks = [];           // ions dribbling out of a punched hole
    this._leakT = 0;
    this.blocked = false;
    this.dead = false;
    this.spent = false;
    this.running = false;
    this.holes = 0;
    this.mood = 'ok';
    this.moving = false;
    this.popFor = 0;
    this.shown = null;
    this.readT = 0;
    this.lastGap = -1;
  }

  // -- supplies ------------------------------------------------------------------

  setNadh(kind) {
    this.loadsLeft = kind === 'drip' ? NADH_DRIP : kind === 'empty' ? 0 : NADH_PLENTY;
    this.spent = this.loadsLeft <= 0;
  }
  get nadh() { return this.loadsLeft >= NADH_PLENTY ? 'plenty' : this.loadsLeft > 0 ? 'drip' : 'empty'; }

  setOxygen(kind) {
    this.o2 = kind === 'cut' ? 0 : kind === 'limited' ? O2_LIMITED : Infinity;
    this.dead = this.o2 === 0;
  }
  get oxygen() { return this.o2 === 0 ? 'cut' : this.o2 === Infinity ? 'plenty' : 'limited'; }

  setOpen(open) { this.chanTarget = open ? 1 : 0; }
  get open() { return this.chanTarget > 0.5; }

  run() {
    this.running = true;
    this.mood = 'ok';
  }
  /** Punch n holes in the inner wall. */
  setHoles(n) {
    this.holes = Math.max(0, Math.min(HOLES.length, n | 0));
  }
  stop() { this.running = false; }

  /** Jump the dam to a given number of ions, for a beat that starts mid-story. */
  fillTo(n) {
    const want = Math.max(0, Math.min(CAP, n));
    while (this.crowd.length > want) this._take();
    while (this.crowd.length < want) this._give(WALL_CY, n);
    for (const ion of this.crowd) {
      const s = slotXY(ion.s);
      ion.x = s.x; ion.y = s.y; ion.u = 1; ion.st = 'in';
    }
    this.gapF = this.crowd.length;
    this.lastGap = this.gapF;
    this.spin = this.flow = 0;
  }

  // -- the model -------------------------------------------------------------------

  get busy() { return this.moving || this.popFor > 0; }
  get volts() { return (VOLT_MAX * this.gapF) / CAP; }
  get ions() { return Math.round(this.gapF); }
  get atp() { return this.flow / IONS_PER_COIN; }
  get blockedNow() { return this.gapF >= CAP - 0.001; }
  /** The head's squeeze, 0..1, on the rotor's own beat. */
  get press() { return this.spin > 0.02 ? 0.5 - 0.5 * Math.cos(this.ang * 3) : 0; }

  _give(x, y) {
    if (!this.free.length) return false;
    const s = this.free.pop();
    this.crowd.push({ s, x, y, u: 0, st: 'go' });
    return true;
  }
  /** The ion nearest the channel leaves first, so the stream looks continuous. */
  _take() {
    let bi = 0;
    for (let i = 1; i < this.crowd.length; i++) if (this.crowd[i].x > this.crowd[bi].x) bi = i;
    const ion = this.crowd[bi];
    this.free.push(ion.s);
    this.crowd.splice(bi, 1);
    return true;
  }
  /** The one settling ion, or null. */
  _settling() { return this.crowd.find((i) => i.st !== 'in') || null; }

  step(d) {
    let moving = false;
    // the channel's doors
    if (this.chan < this.chanTarget) { this.chan = Math.min(this.chanTarget, this.chan + d / 0.4); moving = true; }
    else if (this.chan > this.chanTarget) { this.chan = Math.max(this.chanTarget, this.chan - d / 0.4); moving = true; }

    // what leaves the dam
    const gf = clamp(this.gapF / CAP, 0, 1);
    this.flow = this.chan * FLOW_K * gf;
    this.spin = this.flow * TURNS_K;
    const outRate = this.flow + this.holes * HOLE;   // a punched hole leaks whatever the gradient
    this._acc = Math.min((this._acc || 0) + outRate * d, 4);
    while (this._acc >= 1 && this.crowd.length) {
      this._acc -= 1;
      const settling = this._settling();
      if (settling) settling.st = 'in';
      this._take();
      this.gapF = this.crowd.length;
      moving = true;
    }

    // the chain
    if (this.running && !this.dead) {
      if (this.o2 <= d) { this.o2 = 0; this.dead = true; }
      else { this.o2 -= d; this.mood = 'work'; }
      this.blocked = this.blockedNow;
      if (!this.blocked && this.loadsLeft > 0) {
        this.loadT += d;
        if (this.loadT >= T_LOAD) {
          this.loadT -= T_LOAD;
          this.loadsLeft--;
          if (this.loadsLeft <= 0) { this.loadsLeft = 0; this.spent = true; }
          this.load.u = 0;
          this.load.st = 'go';
        }
      } else this.blocked = true;
    } else this.blocked = this.blockedNow;

    // one carrier's trip
    const l = this.load;
    if (l.st === 'go' && !this.blocked && !this.dead) {
      const before = l.u;
      l.u = Math.min(1, l.u + d / T_LOAD);
      for (const ev of EVENTS) {
        if (before < ev.u && l.u >= ev.u && ev.n > 0) {
          for (let k = 0; k < ev.n; k++) this._give(ev.x, BLOCK_Y - 6);
          this.gapF = this.crowd.length;
        }
      }
      if (l.u >= 1) { l.st = 'done'; l.u = 1; this.water++; this.mood = 'happy'; }
      moving = true;
    }

    // the ions themselves
    for (let i = this.crowd.length - 1; i >= 0; i--) {
      const ion = this.crowd[i];
      if (ion.st === 'in') continue;
      ion.u += d / (ion.st === 'out' ? 0.55 : 0.45);
      moving = true;
      if (ion.u >= 1) {
        if (ion.st === 'out') {
          this.free.push(ion.s);
          this.crowd.splice(i, 1);
          this.gapF = this.crowd.length;
        } else ion.st = 'in';
      }
    }

    // the leak out of the newest hole, while the dam still has anything in it
    if (this.holes > 0 && this.crowd.length > 0 && this.leaks.length < 14) {
      this._leakT += d;
      while (this._leakT >= 0.2) {
        this._leakT -= 0.2;
        const hx = HOLES[this.holes - 1].x + ((this.leaks.length * 37) % 9) - 4;
        this.leaks.push({ x: hx, u: 0 });
      }
    }
    for (const l of this.leaks) l.u += d / 0.9;
    this.leaks = this.leaks.filter((l) => l.u < 1);
    if (this.leaks.length) moving = true;

    // the coins
    if (this.flow > 0) {
      this.atpAcc += (this.flow / IONS_PER_COIN) * d;
      while (this.atpAcc >= 1) { this.atpAcc -= 1; this.coins++; this.flying.push({ u: 0 }); }
    }
    for (const f of this.flying) f.u += d / 0.45;
    this.flying = this.flying.filter((f) => f.u < 1);
    if (this.flying.length) moving = true;
    if (this.spin > 0.02) { this.ang += this.spin * TAU * d; moving = true; }
    if (this.gapF < EMPTY) this.gapF = 0;
    if (this.gapF !== this.lastGap) { this.lastGap = this.gapF; moving = true; }
    if (this.waterA < this.water) { this.waterA += d / 0.5; moving = true; }

    if (moving) this._read(d);
    else this.readT = 0;
    if (this.popFor > 0) { this.popFor = Math.max(0, this.popFor - d); moving = true; }
    this.moving = moving;
  }

  /** The read-outs, each refreshed about twice a second so the digits tick. */
  _read(d) {
    this.readT += d;
    if (this.shown && this.readT < 0.45) return;
    this.readT = 0;
    const next = {
      ions: this.ions, volts: this.volts, turns: this.spin, atp: this.atp,
      coins: this.coins, water: this.water, full: this.blockedNow,
    };
    const was = this.shown;
    this.shown = next;
    for (const k of ['ions', 'volts', 'turns', 'atp', 'coins', 'water']) {
      if (was && String(was[k]) !== String(next[k])) { this.popFor = 0.32; return; }
    }
  }

  // -- drawing ----------------------------------------------------------------------

  /**
   * The whole cross-section. o: { blockMood, chainDim, showBucket, meter, heat,
   * maskAtp, holes, planned, chains, t }
   */
  draw(ctx, c, t, o = {}) {
    const gf = clamp(this.gapF / CAP, 0, 1);
    drawPanel(ctx, c, t, { gap: gf, outer: o.outer });

    // the ions in the gap
    for (const ion of this.crowd) {
      const s = slotXY(ion.s);
      let p = s, a = 1;
      if (ion.st === 'go') {
        p = along({ x: ion.x, y: ion.y }, s, outBack(clamp(ion.u, 0, 1)));
      } else if (ion.st === 'out') {
        const u = clamp(ion.u, 0, 1);
        p = u < 0.5
          ? along(s, MOUTH, u * 2)
          : along(MOUTH, { x: TURB.x + Math.sin(u * 9) * 4, y: MAT_Y + 14 }, (u - 0.5) * 2 * (u - 0.5) * 2);
        a = u > 0.75 ? 1 - (u - 0.75) * 4 : 1;
      }
      drawIon(ctx, c, p.x, p.y, 6.5, { alpha: a });
    }

    // the chain's blocks
    const strain = this.blocked || this.dead ? 1 : 0;
    const mood = this.dead ? 'dead' : this.blocked ? 'stuck' : this.moving && this.load.st === 'go' ? 'work' : 'ok';
    for (const b of BLOCKS) {
      drawBlock(ctx, c, b, { strain, mood: o.chainMood || mood, t });
    }
    if (o.holes) for (let i = 0; i < o.holes; i++) drawHole(ctx, c, i, { open: true, t });

    // the carrier's electrons
    if (this.load.st !== 'idle') {
      for (let i = 0; i < 2; i++) {
        const p = loadPos(this.load.u - i * 0.045);
        drawElectron(ctx, c, p.x - i * 1.5, p.y + (i ? 4 : 0), 4.5);
      }
    }
    if (this.loadsLeft > 0 && (this.blocked || this.dead)) {
      for (let i = 0; i < Math.min(this.loadsLeft, 6); i++) {
        drawElectron(ctx, c, BUCKET_XY.x - 22 - (i % 3) * 11, BUCKET_XY.y + 12 + ((i / 3) | 0) * 11, 3.8);
      }
    }
    if (o.showBucket !== false) {
      drawBucket(ctx, c, BUCKET_XY.x, BUCKET_XY.y, this.loadsLeft > 0 ? 1 : 0, {});
    }

    // the ions dribbling out of a hole
    for (const l of this.leaks) {
      const u = l.u;
      const y = WALL_CY + (MAT_Y + 52 - WALL_CY) * u * u;
      drawIon(ctx, c, l.x + Math.sin(u * 7) * 2.5, y, 5.5, { alpha: u > 0.8 ? 1 - (u - 0.8) * 5 : 1 });
    }

    // oxygen, and the water it is handed
    drawOxygen(ctx, c, O2.x, O2.y, O2.r, { live: !this.dead, t });
    if (this.water > 0 && o.water !== false) {
      drawDroplet(ctx, c, WATER_XY.x, WATER_XY.y, 7 + Math.min(6, this.waterA * 6), {});
      pill(ctx, c, 'water', WATER_XY.x, WATER_XY.y + 26, { bg: c.glass, size: 14 });
    }

    // the turbine and its coins
    drawTurbine(ctx, c, { chan: this.chan, ang: this.ang, press: this.press, mood: this.dead ? 'sad' : 'happy', t });
    for (const f of this.flying) {
      const p = along({ x: TURB.coinX, y: TURB.pressY }, { x: TILL.x + 30, y: TILL.y + 52 }, outBack(f.u));
      drawCoin(ctx, c, p.x, p.y, 9, { alpha: 1 - f.u * f.u });
    }
    drawTill(ctx, c, o.maskTill ? null : this.coins);
    if (o.meter !== false) drawMeter(ctx, c, this.volts, { t, caption: o.meterCaption });
    if (o.heat) drawThermometer(ctx, c, o.heatMasked !== false);
    if (o.planned) for (let i = this.holes; i < o.planned; i++) drawHole(ctx, c, i, { open: false, t });
    if (o.chains) for (const chn of o.chains) leader(ctx, chn.x1, chn.y1, chn.x2, chn.y2, chn.col || c.labelMuted, 0.85);
  }
}
