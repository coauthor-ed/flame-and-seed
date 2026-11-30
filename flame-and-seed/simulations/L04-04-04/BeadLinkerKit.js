/**
 * BeadLinkerKit - L04-04-04 "Flip every link in rice": one glucose bead, two
 * link shapes, and the three tests that tell them apart. Everything the two
 * scenes in this folder draw and every number they run on lives here, so the
 * observe scene and the explain scene are plainly the same world.
 *
 * The lesson's own numbers (all from the slides, none invented):
 *   s01  a plate of cooked rice, 200 g, about 1,100 kJ if you burned it
 *        -> 5.5 kJ per gram. A cooked plate is mostly water, which is why one
 *        gram of it burns at a third of what one gram of glucose does. The Lens
 *        card says so out loud, because a learner who divides 1,100 by 200 and
 *        then meets 16.7 kJ/g on the same screen will do that sum.
 *   s02  "burn a gram, read the energy ... flip every link, burn a gram": both
 *        readings are 5.5 kJ, and two hundred of them is the plate's 1,100 kJ.
 *   s03  the gut test does not agree, and "run a month and the sim's person
 *        starves on three plates a day".
 *
 * The numbers this kit adds, because no slide states them (all in the log):
 *   55 g of that plate is starch, and it holds most of the plate's energy. The
 *   alpha cutter frees 50 g of it, and 50 g of glucose at 16.7 kJ/g is 835 kJ.
 *   The other 5 g is fibre and a little resistant starch, and it goes past the
 *   cutter either way: 5 g in the ordinary world, the whole 55 g once every
 *   link is flipped. The rest of the plate is water and a little protein, which
 *   the gut takes in both worlds and which the log does not count.
 *   Blood glucose 5.0 mmol/L on an empty stomach, 7.6 at 1 h 7 min, and back
 *   to 5.3 by the fourth hour. Flipped it drifts down to 4.7 and never rises.
 *   That is the rise of a 55 g carbohydrate meal, which is the reason the plate
 *   is 200 g of rice and not 200 g of starch.
 *   The body's own store is about 2,000 kJ of glycogen (liver and muscle) and
 *   nothing else, which the Lens card says out loud and the log row is named
 *   for. A child uses about 7,000 kJ a day, so on rice that feeds nothing the
 *   store is empty about 7 hours into day 1 (Q-03f, 2026-11-09; it used to be
 *   7,000 kJ against three plates' 3,300 kJ, which wrongly lasted to day 3).
 *   The flipped four-hour gut pass drains it at the same rate, 2,000 to about
 *   830 kJ.
 *
 * Time on screen: one gut-hour is 2 s, so the four hours s02 asks for are 8 s
 * (a run, covered by busy()). The month run is 6.6 s, of which day 1 - the day
 * the store empties on, shown hour by hour - takes more than half, so the fall
 * is something the learner watches rather than a bar that is already empty.
 *
 * The chain drawing is the whole point of the lesson, so it is one function:
 * drawChain(..., flip: 0..1). At 0 the rings ride a helix (alpha, starch, the
 * coil) and each bridging oxygen hangs down; at 1 they lie flat in a straight
 * ribbon (beta, cellulose) with the oxygen out to the side. Same bead, same
 * colour, either way - only the shape changes.
 */
import {
  rr, ellipse, mix, alpha, lighten, darken, font,
  pill, popAt, leader, sparkle, drawFlame,
} from '../shared/StoryKit.js';
import { drawBalance, grams } from '../shared/LabKit.js';

// Chips and pop-ins are part of the kit's own vocabulary, so a scene can pull
// everything it needs from one line.
export { pill, popAt, leader, sparkle, drawFlame, drawBalance, grams };

// -- glyphs: built from code points so every file here stays plain ASCII -------

export const ARROW_R = String.fromCharCode(0x2192);
export const ARROW_U = String.fromCharCode(0x2191);
export const MIDDOT = String.fromCharCode(0xb7);
export const TIMES = String.fromCharCode(0x00d7);

// -- the numbers -----------------------------------------------------------------

export const PLATE_G = 200;                    // s01: a plate of cooked rice, 200 g
export const PLATE_KJ = 1100;                  // s01: about 1,100 kJ if you burn it
export const KJ_PER_G = PLATE_KJ / PLATE_G;    // 5.5 kJ per gram, from s01
export const STARCH_G = 55;                    // the plate's starch: the pool the
                                              // "out the far end" row is read against
export const GLUCOSE_G = 50;                   // 50 g x 16.7 kJ/g = 835 kJ of the plate
export const FIBRE_G = 5;                      // fibre and resistant starch: past either way
export const STORE_KJ = 2000;                  // the body's own store: glycogen only
                                              // (liver and muscle, a child: about 2,000 kJ)
export const DAY_KJ = 7000;                    // what a child uses in a day, about 7,000 kJ
export const PASS_KJ = Math.round(DAY_KJ * 4 / 24);   // four hours of that: about 1,170 kJ
export const BASE_MMOL = 5.0;
export const PEAK_MMOL = 7.6;
export const PEAK_U = 0.28;                    // 1 h 7 min into the four
export const FLOOR_MMOL = 4.7;                 // where a no-rise meal drifts to
export const HOUR_S = 2.0;
export const PASS_S = 4 * HOUR_S;              // the four hours, in 8 s
export const DAYS = 30;
export const DAY_S = 0.22;
export const MONTH_S = DAYS * DAY_S;           // 6.6 s
export const SLOW_FRAC = 0.55;                 // the share of the month run the first
                                              // EMPTY_DAY days take, so the store is
                                              // seen to fall instead of starting empty
export const EMPTY_DAY = Math.floor(STORE_KJ / DAY_KJ) + 1;   // day 1
export const EMPTY_HOUR = Math.round(STORE_KJ / DAY_KJ * 24); // about 7 hours in

/** Hours into day 1 (0..24) while the month run is still on its slow first day, else null. */
export function hourAt(u) {
  const v = Math.max(0, Math.min(1, u));
  if (EMPTY_DAY !== 1 || v >= SLOW_FRAC) return null;
  return Math.min(24, (v / SLOW_FRAC) * 24);
}

/** 1100 -> "1,100": the plate's energy as a chip reads it, not as code does. */
export function kjText(j) { return String(j).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

/**
 * The day on screen, 1..30, from u = 0..1 through the month run. The first
 * EMPTY_DAY days each get a whole beat, because those are the days the store
 * empties on (day 1, shown by the hour: hourAt); the rest step in fives, so
 * the chip changes a few times across a month rather than thirty.
 */
export function dayAt(u) {
  const v = Math.max(0, Math.min(1, u));
  if (v < SLOW_FRAC) return Math.min(EMPTY_DAY, Math.floor(v / (SLOW_FRAC / EMPTY_DAY)) + 1);
  const rest = ((v - SLOW_FRAC) / (1 - SLOW_FRAC)) * (DAYS - EMPTY_DAY) + EMPTY_DAY;
  return Math.min(DAYS, Math.max(EMPTY_DAY, Math.round(rest / 5) * 5));
}

export const CUT_N = 8;                        // links the cutter frees in one pass
export const CUT_T0 = 1.2;                     // the first one ...
export const CUT_DT = (PASS_S - CUT_T0 - 0.5) / (CUT_N - 1);   // ... 0.9 s apart

/** Blood glucose in mmol/L at u = 0..1 through the four hours. */
export function bloodMMOL(u, flipped) {
  const v = Math.max(0, Math.min(1, u));
  if (flipped) return BASE_MMOL - (BASE_MMOL - FLOOR_MMOL) * v;
  const g = v <= 0 ? 0
    : (v / PEAK_U) * Math.exp(1 - v / PEAK_U) * (1 - 0.55 * v);
  return BASE_MMOL + (PEAK_MMOL - BASE_MMOL) * g;
}

/** The last of the eight cuts, for the rise in grams. */
export const CUT_LAST = CUT_T0 + CUT_DT * (CUT_N - 1);

// -- the chain ------------------------------------------------------------------
// Alpha and beta share a bead; only the shape of the link is different. The
// bridging oxygen is the whole difference, so it is drawn as a blue dot on the
// rim of every ring and nothing else about the ring changes. The two positions
// are on opposite faces of the ring, not a nudge apart: in the chair, alpha
// carries its bridging oxygen axial (down, away from the C5 side chain) and
// beta carries it equatorial (up, beside it). The angles below are a schematic
// for "down" and "along the chain", not a measured torsion; the arc between
// them marks that the dot moves, and the caption under it says so by naming
// the faces rather than a number of degrees.

export const ALPHA_ANG = Math.PI / 2;   // alpha: the oxygen hangs down
export const BETA_ANG = 0;              // beta: it points out along the chain
export const RING_R = 14;               // the ring's radius at s = 1
export const RING_DX = 44;              // one ring gap at s = 1
export const FLIP_S = 1.7;              // how long the flip takes on screen

function hex(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = rot + (i / 6) * Math.PI * 2;
    const px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

/** One glucose ring: flat fill, a darker cushion under it, one highlight, and
 *  the bridging oxygen on the rim at `ang`. `ry` < `rx` squashes it edge-on,
 *  which is how the far side of a coil is drawn. */
export function drawRing(ctx, c, x, y, r, ang, o = {}) {
  const s = o.s ?? 1;
  const rx = r * s * (o.sx ?? 1);
  const ry = r * s * (o.sy ?? 1);
  const rot = o.rot ?? 0;
  const col = o.col ?? c.broth;
  const dim = o.dim ? 0.45 : 0;
  const g = (t) => (dim ? mix(t, c.bgSurface, dim) : t);
  hex(ctx, x, y + rx * 0.16, rx, ry, rot);
  ctx.fillStyle = g(darken(col, 0.45));
  ctx.fill();
  hex(ctx, x, y, rx, ry, rot);
  ctx.fillStyle = g(col);
  ctx.fill();
  hex(ctx, x, y, rx * 0.46, ry * 0.46, rot);
  ctx.fillStyle = g(lighten(col, 0.45));
  ctx.fill();
  ellipse(ctx, x - rx * 0.32, y - ry * 0.36, rx * 0.26, Math.max(1.2, ry * 0.15), -0.5);
  ctx.fillStyle = g(lighten(col, 0.62));
  ctx.fill();
  // the one atom that is not in the same place in the two chains
  const a = ang + rot;
  const ox = x + Math.cos(a) * rx * 0.84, oy = y + Math.sin(a) * ry * 0.84;
  ctx.beginPath(); ctx.arc(ox, oy + 1, 3.6 * s, 0, Math.PI * 2);
  ctx.fillStyle = g(darken(c.s1, 0.4)); ctx.fill();
  ctx.beginPath(); ctx.arc(ox, oy, 3.6 * s, 0, Math.PI * 2);
  ctx.fillStyle = g(c.s1); ctx.fill();
  ellipse(ctx, ox - 1.1 * s, oy - 1.2 * s, 1.2 * s, 0.8 * s, -0.5);
  ctx.fillStyle = g(lighten(c.s1, 0.6)); ctx.fill();
}

/**
 * A chain of n rings across [x0, x0 + w] centred on y.
 * o: { x0, y, w, n, flip 0..1, s, phase, dim, cutFrom }
 *   phase  - a scroll along the chain in px (the treadmill the gut runs on)
 *   cutFrom- rings up to here have been cut free and are drawn pale
 */
export function drawChain(ctx, c, o) {
  const n = o.n ?? 9;
  const s = o.s ?? 1;
  const f = clamp01(o.flip ?? 0);
  const step = n > 1 ? ((o.w ?? (n - 1) * RING_DX) * s) / (n - 1) : 0;
  const ph0 = (o.phase ?? 0) / RING_DX;          // in ring units
  const rings = [];
  const cull = o.cullX ? 24 : 0;   // rings well outside the glass are not drawn
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0;
    const x = o.x0 + (o.phase ?? 0) + i * step;
    if (cull && (x < o.cullX[0] - cull || x > o.cullX[1] + cull)) continue;
    // the helix: one full turn every six rings, which is the pitch a starch
    // chain is drawn at. The far side of each turn is seen edge-on.
    const ph = (ph0 + i) * (Math.PI * 2 / 6);
    const wave = Math.sin(ph);
    const depth = (Math.cos(ph) + 1) / 2;
    const zig = i % 2 ? 1 : -1;
    rings.push({
      i, u, x,
      y: o.y + lerp(13 * s * wave, 3 * s * zig, f),
      sy: lerp(0.34 + 0.66 * depth, 0.88, f),
      sx: lerp(1.0 - 0.06 * depth, 1.0, f),
      dep: lerp(depth, (zig + 1) / 2, f),
    });
  }
  // the backbone first, so the rings read as one chain and not as loose beads
  rings.sort((a, b) => a.x - b.x);
  ctx.save();
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = o.dim ? mix(darken(c.broth, 0.5), c.bgSurface, 0.45) : darken(c.broth, 0.5);
  ctx.beginPath();
  rings.forEach((r, i) => (i ? ctx.lineTo(r.x, r.y) : ctx.moveTo(r.x, r.y)));
  ctx.stroke();
  ctx.restore();
  rings.sort((a, b) => a.dep - b.dep);
  for (const r of rings) {
    // the flip sweeps along the chain, ring by ring
    const fi = clamp01(f * 1.55 - r.u * 0.55);
    drawRing(ctx, c, r.x, r.y, RING_R, lerp(ALPHA_ANG, BETA_ANG, fi), {
      s, sy: r.sy, sx: r.sx, dim: o.dim,
    });
  }
}

/** The staircase of a flip: 0 at the start, 1 at the end, for the scene. */
export function flipAt(age, at = 0.35) { return clamp01((age - at) / FLIP_S); }

// -- one layout for both scenes -------------------------------------------------

export const L = {
  burn: { x: 24, y: 54, w: 300, h: 158 },
  blood: { x: 348, y: 54, w: 308, h: 158 },
  tube: { x: 84, y: 232, w: 470, h: 92 },
  gutY: 278,          // the chain's centre line
  kid: { x: 40, y: 244 },
  plate: { x: 68, y: 280, r: 17 },
  bowl: { x: 566, y: 248, w: 68, h: 64 },
  log: { x: 24, y: 340, w: 632, h: 112 },
  rows: [374, 398, 422],
  bench: 462,
  chip1: 470,
  chip2: 500,
  top: 28,
};

/** The bench the whole rig stands on: a flat plank, a cushion under it, one
 *  highlight, and the plank seams as strokes (a thin fillRect under a chip
 *  reads as that chip's container to the legibility check). */
export function drawBench(ctx, c, y = L.bench) {
  const wood = darken(c.wood, 0.42);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fillRect(0, y + 5, 680, 520 - y - 5);
  ctx.fillStyle = wood;
  ctx.fillRect(0, y, 680, 520 - y);
  ctx.fillStyle = lighten(wood, 0.22);
  ctx.fillRect(0, y + 1, 680, 4);
  ctx.strokeStyle = darken(wood, 0.24);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let s = y + 20; s < 520; s += 22) { ctx.moveTo(0, s); ctx.lineTo(680, s); }
  ctx.stroke();
}

/** A card with a title chip on its top-left edge. */
export function drawPanel(ctx, c, x, y, w, h, title, o = {}) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = o.tint ? mix(c.bgSurface, o.tint, 0.24) : c.bgSurface;
  ctx.fill();
  if (o.line) {
    ctx.strokeStyle = o.line;
    ctx.lineWidth = 3;
  } else {
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
  }
  ctx.stroke();
  if (title) {
    pill(ctx, c, title, x + 14, y, { bg: o.titleBg ?? c.labelMuted, size: 14, align: 'left' });
  }
  return { x, y, w, h };
}

export function drawTick(ctx, x, y, r, col) {
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y);
  ctx.lineTo(x - r * 0.15, y + r * 0.45);
  ctx.lineTo(x + r * 0.6, y - r * 0.45);
  ctx.stroke();
  ctx.restore();
}

export function drawCross(ctx, x, y, r, col) {
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
  ctx.stroke();
  ctx.restore();
}

// -- the gut tube ----------------------------------------------------------------

export function drawTube(ctx, c, o = {}) {
  const { x, y, w, h } = o.tube ?? L.tube;
  const r = h / 2;
  rr(ctx, x, y + 5, w, h, r);
  ctx.fillStyle = darken(c.glass, 0.68);
  ctx.fill();
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.15);
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, r);
  ctx.clip();
  rr(ctx, x, y + h - 20, w, 20, 5);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.16);
  ctx.fill();
  rr(ctx, x + 16, y + 8, w - 32, 5, 2.5);
  ctx.fillStyle = alpha(lighten(c.glass, 0.55), 0.45);
  ctx.fill();
  ctx.restore();
  // both ends open, so it reads as a tube and not a bar
  for (const ex of [x + 2, x + w - 2]) {
    ctx.beginPath(); ctx.arc(ex, y + h / 2, 10, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.36); ctx.fill();
    ctx.beginPath(); ctx.arc(ex, y + h / 2, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.4); ctx.fill();
  }
}

/** The bowl at the far end: a trapezoid that fills with what went past. */
/** What the bowl shows: a muted sage, not a second food colour. */
export function fibreCol(c) { return mix(c.s3, c.labelMuted, 0.4); }

export function drawBowl(ctx, c, o = {}) {
  const b = o.bowl ?? L.bowl;
  const f = clamp01(o.fill ?? 0);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(b.x - 4, b.y);
  ctx.lineTo(b.x + b.w + 4, b.y);
  ctx.lineTo(b.x + b.w - 8, b.y + b.h);
  ctx.lineTo(b.x + 8, b.y + b.h);
  ctx.closePath();
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.save(); ctx.translate(0, 4); ctx.fill(); ctx.restore();
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3);
  ctx.fill();
  ctx.save();
  ctx.clip();
  const top = b.y + b.h * (1 - f);
  if (f > 0.004) {
    rr(ctx, b.x - 6, top, b.w + 12, b.y + b.h - top, 4);
    ctx.fillStyle = o.tint ?? mix(c.broth, c.waste, 0.35);
    ctx.fill();
    ctx.fillStyle = alpha(lighten(o.tint ?? c.broth, 0.4), 0.5);
    ctx.fillRect(b.x - 6, top, b.w + 12, 3);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(b.x - 4, b.y);
  ctx.lineTo(b.x + b.w + 4, b.y);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.4), 0.5);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  return b;
}

// -- the cutter -----------------------------------------------------------------
// A small grey shape with a face, exactly as s01 promises: the alpha cutter
// from the roti lesson, drawn but not named, because what it is made of is
// Book V's. It grips with its eyes shut and slides off with its eyes wide.

export function drawCutter(ctx, c, x, y, s, o = {}) {
  const grip = clamp01(o.grip ?? 0);
  const slip = clamp01(o.slip ?? 0);
  const grey = mix(c.labelMuted, c.bgSurface, 0.3);
  const open = lerp(13, 3, grip) + slip * 9;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // the head it hangs from
  ctx.beginPath(); ctx.arc(0, -26, 15, 0, Math.PI * 2);
  ctx.fillStyle = darken(grey, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -28, 15, 0, Math.PI * 2);
  ctx.fillStyle = grey; ctx.fill();
  ellipse(ctx, -5, -33, 5, 3, -0.5);
  ctx.fillStyle = lighten(grey, 0.5); ctx.fill();
  // the eyes: shut and straining when it grips, wide when it slides off
  for (const s2 of [-1, 1]) {
    const ex = s2 * 5.4, ey = -28;
    if (grip > 0.45 && slip < 0.2) {
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey); ctx.lineTo(ex + 4, ey);
      ctx.strokeStyle = darken(grey, 0.75); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey + 4); ctx.lineTo(ex + 4, ey + 4);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, 4.2, 4.2 * (1 + slip * 0.35));
      ctx.fillStyle = lighten(grey, 0.85); ctx.fill();
      ellipse(ctx, ex + 1, ey + (slip > 0.2 ? 1.4 : 0), 2, 2);
      ctx.fillStyle = darken(grey, 0.85); ctx.fill();
    }
  }
  // the two jaws
  ctx.lineCap = 'round';
  for (const s2 of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s2 * 7, -16);
    ctx.lineTo(s2 * open, 6);
    ctx.strokeStyle = darken(grey, 0.4); ctx.lineWidth = 9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s2 * 7, -17);
    ctx.lineTo(s2 * open, 5);
    ctx.strokeStyle = grey; ctx.lineWidth = 6;
    ctx.stroke();
  }
  ctx.restore();
}

/** A slip: two grey motion marks, so "it tried and missed" is visible. */
export function drawSlip(ctx, c, x, y, s = 1) {
  ctx.save();
  ctx.globalAlpha *= 0.85;
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const yy = y - 8 + i * 8;
    ctx.beginPath();
    ctx.moveTo(x - 9 - i * 3, yy);
    ctx.lineTo(x - 1 - i * 3, yy);
    ctx.stroke();
  }
  ctx.restore();
}

// -- the burn rig ----------------------------------------------------------------

/** A Bunsen burner with a real flame; it is the only thing on screen that glows. */
export function drawBurner(ctx, c, x, y, s, t, on) {
  const steel = mix(c.labelMuted, c.bgSurface, 0.2);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.lineTo(11, -9); ctx.lineTo(-11, -9);
  ctx.closePath();
  ctx.fillStyle = darken(steel, 0.3); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -9); ctx.lineTo(8, -9); ctx.lineTo(6, -40); ctx.lineTo(-6, -40);
  ctx.closePath();
  ctx.fillStyle = steel; ctx.fill();
  ctx.fillStyle = lighten(steel, 0.35);
  ctx.fillRect(-7, -38, 2.5, 26);
  if (on) drawFlame(ctx, c, 0, -44, 0.6, t);
  ctx.restore();
}

/** A dish holding rice. The same rice either way: the atoms and the look of the
 *  plate do not change, only the links do. `fill` 0..1 empties it. */
export function drawDish(ctx, c, x, y, r, o = {}) {
  ctx.beginPath(); ctx.ellipse(x, y + 4, r, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.labelMuted, 0.25); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y - 3, r * 0.78, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.labelMuted, 0.4); ctx.fill();
  const grain = lighten(c.broth, 0.62);
  const n = Math.round(7 * clamp01(o.fill ?? 1));
  for (let i = 0; i < n; i++) {
    const a = (i / 7) * Math.PI * 2;
    const gx = x + Math.cos(a) * r * 0.42, gy = y - 5 + Math.sin(a) * r * 0.13;
    ellipse(ctx, gx, gy, r * 0.24, r * 0.11, a * 0.3);
    ctx.fillStyle = darken(grain, 0.14); ctx.fill();
    ellipse(ctx, gx - 0.6, gy - 0.8, r * 0.16, r * 0.06, a * 0.3);
    ctx.fillStyle = grain; ctx.fill();
  }
}

/** The meter: a kitchen glucometer with a screen, a big held reading, and the
 *  change since the meal started. Returns the screen box. */
export function drawMeter(ctx, c, o) {
  const { x, y, w, h } = o.box;
  const steel = mix(c.labelMuted, c.bgSurface, 0.15);
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(steel, 0.4); ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = steel; ctx.fill();
  rr(ctx, x + 8, y + 4, w - 16, 5, 2.5);
  ctx.fillStyle = lighten(steel, 0.35); ctx.fill();
  const s = { x: x + 12, y: y + 14, w: w - 24, h: h - 40 };
  rr(ctx, s.x, s.y, s.w, s.h, 8);
  ctx.fillStyle = mix(c.bgDeep, c.good, 0.14);
  ctx.fill();
  // the reading, popped by font size so the text stays in canvas coordinates
  ctx.fillStyle = o.rise ? c.warning : c.good;
  ctx.font = font(c, 700, Math.round(26 * (1 + (o.pop ?? 0) * 0.12)), true);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(o.value), s.x + s.w - 12, s.y + s.h / 2 + 2);
  ctx.font = font(c, 800, 14);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'left';
  ctx.fillText('mmol/L', s.x + 10, s.y + s.h / 2 + 2);
  // the change since the plate was eaten, with one rounding so that -0.0001
  // and +0.0000 do not read as two different numbers in the same place
  const d = Math.round((o.delta ?? 0) * 10) / 10;
  ctx.fillStyle = Math.abs(d) < 0.15 ? c.labelMuted : d > 0 ? c.warning : c.accent;
  ctx.beginPath(); ctx.arc(x + 14, y + h - 10, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 11, y + h - 10); ctx.lineTo(x + 18, y + h - 10);
  ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'left';
  ctx.fillText(`${d > 0 ? '+' : d < 0 ? '-' : ''}${Math.abs(d).toFixed(1)}`, x + 26, y + h - 10);
  return s;
}

// -- the sim's person -------------------------------------------------------------
// Twelve years old, holding nothing. The face is the readout: a full stomach
// and a flat mouth is the whole punchline of s03, so the belly and the face are
// drawn from two different numbers on purpose.

/** o: { belly 0..1, mood 'wait'|'fed'|'flat'|'starving', chew 0..1, t } */
export function drawKid(ctx, c, x, y, s, o = {}) {
  const belly = clamp01(o.belly ?? 0);
  const chew = clamp01(o.chew ?? 0);
  const mood = o.mood ?? 'wait';
  const col = o.col ?? c.s1;
  // skin and shirt are two colours on purpose: a face drawn in its own colour
  // is the difference between a child and a blue blob
  const skin = o.skin ?? lighten(mix(c.flame, c.warning, 0.4), 0.32);
  const ink = darken(skin, 0.62);
  const bob = chew * Math.abs(Math.sin((o.t ?? 0) * 9)) * 1.6;
  const legH = 8 * s, bodyH = 30 * s, bodyW = 26 * s, headR = 12 * s;
  const headY = y;                      // y is the middle of the head
  const bodyTop = headY + headR * 0.72;
  const footY = bodyTop + legH + bodyH + bob;
  ctx.save();
  for (const sg of [-1, 1]) {
    rr(ctx, x + sg * 5 * s - 3 * s, footY - legH, 6 * s, legH + 2 * s, 2.6 * s);
    ctx.fillStyle = darken(skin, 0.28); ctx.fill();
  }
  rr(ctx, x - bodyW / 2, bodyTop + 2, bodyW, legH + bodyH, 8 * s);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  rr(ctx, x - bodyW / 2, bodyTop, bodyW, legH + bodyH, 8 * s);
  ctx.fillStyle = col; ctx.fill();
  // the belly, which fills on the plate alone
  ellipse(ctx, x, bodyTop + 2 * s, (5 + 9 * belly) * s, (4 + 6 * belly) * s);
  ctx.fillStyle = darken(skin, 0.3); ctx.fill();
  ellipse(ctx, x, bodyTop, (5 + 9 * belly) * s, (4 + 6 * belly) * s);
  ctx.fillStyle = skin; ctx.fill();
  ellipse(ctx, x - 3 * s, bodyTop + bodyH * 0.42 - 2 * s, 2.4 * s, 1.3 * s, -0.5);
  ctx.fillStyle = lighten(skin, 0.5); ctx.fill();
  // arms
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sg * bodyW / 2 - sg * 1, bodyTop + 7 * s);
    ctx.lineTo(x + sg * (bodyW / 2 + 5), bodyTop + 18 * s + chew * 2);
    ctx.strokeStyle = darken(skin, 0.22); ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
    ctx.stroke();
  }
  // head
  ctx.beginPath(); ctx.arc(x, headY + 1.6 * s, headR, 0, Math.PI * 2);
  ctx.fillStyle = darken(skin, 0.32); ctx.fill();
  ctx.beginPath(); ctx.arc(x, headY, headR, 0, Math.PI * 2);
  ctx.fillStyle = skin; ctx.fill();
  ellipse(ctx, x - headR * 0.36, headY - headR * 0.4, headR * 0.3, headR * 0.17, -0.5);
  ctx.fillStyle = lighten(skin, 0.55); ctx.fill();
  // hair
  ctx.beginPath();
  ctx.arc(x, headY - headR * 0.18, headR * 0.98, Math.PI * 1.08, Math.PI * 1.92);
  ctx.strokeStyle = darken(c.waste, 0.3); ctx.lineWidth = 4.8 * s; ctx.lineCap = 'round';
  ctx.stroke();
  // the face
  const ex = headR * 0.36, ey = headR * 0.08, er = headR * 0.19;
  for (const sg of [-1, 1]) {
    if (mood === 'starving') {
      ctx.beginPath();
      ctx.moveTo(x + sg * ex - er, headY + ey - er); ctx.lineTo(x + sg * ex + er, headY + ey + er);
      ctx.moveTo(x + sg * ex + er, headY + ey - er); ctx.lineTo(x + sg * ex - er, headY + ey + er);
      ctx.strokeStyle = ink; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
      ctx.stroke();
    } else if (mood === 'fed') {
      ctx.beginPath();
      ctx.arc(x + sg * ex, headY + ey + er * 0.4, er * 1.2, Math.PI * 1.12, Math.PI * 1.88);
      ctx.strokeStyle = ink; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + sg * ex, headY + ey, er, er * 1.15);
      ctx.fillStyle = ink; ctx.fill();
      ellipse(ctx, x + sg * ex + er * 0.3, headY + ey + er * 0.3, er * 0.4, er * 0.4);
      ctx.fillStyle = lighten(skin, 0.85); ctx.fill();
    }
  }
  // mouth: a smile, a flat line, or a frown
  const my = headY + headR * 0.5, mr = headR * 0.34;
  ctx.beginPath();
  if (mood === 'fed') ctx.arc(x, my - mr * 0.5, mr, 0.12 * Math.PI, 0.88 * Math.PI);
  else if (mood === 'starving' || mood === 'flat') ctx.arc(x, my + mr * 0.9, mr, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, my - mr * 0.2, mr * 0.8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink; ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
  ctx.stroke();
  if (mood === 'flat') {
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * headR * 0.62, my - headR * 0.2, headR * 0.15, headR * 0.08);
      ctx.fillStyle = alpha(c.s6, 0.4); ctx.fill();
    }
  }
  ctx.restore();
}

// -- the record --------------------------------------------------------------------

/** One line of the log: a name, a bar that fills, and the number. The number is
 *  what the learner compares between the two plates, so it is never under a
 *  bar and never over one. */
export function drawLogRow(ctx, c, o) {
  const bx = 200, bw = 296, bh = 12;
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.label, 40, o.y);
  rr(ctx, bx, o.y - bh / 2, bw, bh, 6);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.6);
  ctx.fill();
  const w = Math.round(Math.max(0, Math.min(1, o.v / o.max)) * bw);
  if (w > 2) {
    rr(ctx, bx, o.y - bh / 2, w, bh, 6);
    ctx.fillStyle = o.tint;
    ctx.fill();
    rr(ctx, bx + 3, o.y - bh / 2 + 3, Math.max(0, w - 6), 3, 1.5);
    ctx.fillStyle = alpha(lighten(o.tint, 0.4), 0.55);
    ctx.fill();
  }
  ctx.fillStyle = o.dim ? c.labelMuted : c.label;
  ctx.font = font(c, 800, 16);
  ctx.textAlign = 'right';
  ctx.fillText(o.text, 644, o.y);
}

// -- the seed, cut open (s04) --------------------------------------------------------

/** A moong seed in section: cellulose walls all the way round, and a coil of
 *  starch inside. Drawn here rather than borrowed so this folder needs no
 *  import out of another lesson's kit. */
export function drawMoong(ctx, c, x, y, s, o = {}) {
  const rx = 96 * s, ry = 68 * s;
  const coat = mix(c.mold, c.wood, 0.35);
  ellipse(ctx, x, y + 5 * s, rx, ry);
  ctx.fillStyle = darken(coat, 0.45); ctx.fill();
  ellipse(ctx, x, y, rx, ry);
  ctx.fillStyle = coat; ctx.fill();
  ellipse(ctx, x, y, rx * 0.86, ry * 0.84);
  ctx.fillStyle = lighten(c.broth, 0.5); ctx.fill();
  // the wall: a flat beta ribbon all the way round, the cutter cannot grip it
  ctx.save();
  ellipse(ctx, x, y, rx * 0.93, ry * 0.91);
  ctx.strokeStyle = darken(coat, 0.3);
  ctx.lineWidth = 7 * s;
  ctx.stroke();
  ctx.strokeStyle = coat;
  ctx.lineWidth = 4 * s;
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, x - rx * 0.3, y - ry * 0.4, rx * 0.2, ry * 0.12, -0.5);
  ctx.fillStyle = alpha(lighten(coat, 0.5), 0.6); ctx.fill();
  if (o.inside !== false) {
    drawChain(ctx, c, { x0: x - 50 * s, y: y - 14 * s, w: 100 * s, n: 7, flip: 0, s: 0.58 * s });
    drawChain(ctx, c, { x0: x - 46 * s, y: y + 20 * s, w: 92 * s, n: 6, flip: 0, s: 0.5 * s });
  }
}

// -- the ladder (s04 beat 4) -----------------------------------------------------------

/** Two rungs: the one the lesson is on, and the one it opens next. */
export function drawLadder(ctx, c, o) {
  const x = o.x ?? 120, base = o.base ?? 430, w = 210, h = 54;
  for (let i = 0; i < 2; i++) {
    const bx = x + i * 118, by = base - i * 58;
    const lit = i === 0;
    const col = lit ? mix(c.bgSurface, c.s1, 0.55) : mix(c.bgSurface, c.stroke, 0.5);
    rr(ctx, bx, by - h, w, h, 8);
    ctx.fillStyle = darken(col, 0.4); ctx.fill();
    rr(ctx, bx, by - h - 4, w, h, 8);
    ctx.fillStyle = col; ctx.fill();
    rr(ctx, bx + 8, by - h + 2, w - 16, 5, 2.5);
    ctx.fillStyle = lighten(col, 0.3); ctx.fill();
    ctx.fillStyle = lit ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.labels[i], bx + 14, by - h / 2 - 4);
    if (lit) drawTick(ctx, bx + w - 22, by - h / 2 - 4, 8, c.good);
  }
}

// -- the gut's treadmill --------------------------------------------------------------
// The chain is a belt, not eight lumps: rings enter at the left, pass under the
// cutter and leave at the right, and the belt is geared so that a ring is on
// the cutter at every one of the eight cut times. The clip in the tube hides
// the ends, so the belt can run for ever without anything piling up.

export const GUT = { x0: 152, x1: 542, cutX: 240, dx: RING_DX, n: 26, y: 278 };
export const BELT_V = RING_DX / CUT_DT;    // px a second, 62

/** Belt offset for a gut pass at time t (seconds into the four hours). */
export function belt(t) {
  const raw = (t - CUT_T0) / CUT_DT;
  const k = Math.floor(raw);
  return (GUT.x0 - GUT.cutX) + RING_DX * (k + (raw - k));
}

/** Belt offset for a chain that is only flowing (a month of plates, a pass). */
export function scroll(t) {
  return (GUT.x0 - GUT.cutX) + ((t * BELT_V) % RING_DX);
}

// -- the model -------------------------------------------------------------------------

/**
 * One pass of a plate through the gut: four hours in eight seconds. `cuts` is
 * the number of links the cutter has had a chance at, and it advances on a
 * fixed clock whether or not anything is freed, so the flipped world still shows
 * the cutter trying eight times and missing eight times.
 */
export class GutPass {
  constructor() { this.reset(false); }

  reset(flipped) {
    this.flipped = !!flipped;
    this.outMax = flipped ? STARCH_G : FIBRE_G;
    this.t = 0;
    this.running = false;
    this.done = false;
    this.cuts = 0;
    this.cutG = 0;
    this.outG = 0;
    this.belly = 0;
    this.mood = 'wait';
    return this;
  }

  start(flipped) { this.reset(flipped); this.running = true; return this; }

  get u() { return Math.max(0, Math.min(1, this.t / PASS_S)); }
  get blood() { return bloodMMOL(this.u, this.flipped); }
  /** Fed, the meal tops the store up and it barely dips; flipped, nothing comes
   *  in, so four hours of a child's day come out of it. */
  get store() { return Math.round(STORE_KJ - (this.flipped ? PASS_KJ : 140) * this.u); }
  /** Seconds since the cutter last tried. A function of t, never a stored
   *  timer, so a scene that has parked and one still running agree. */
  get pulse() { return this.cuts <= 0 ? 99 : this.t - (CUT_T0 + (this.cuts - 1) * CUT_DT); }
  get gripping() { return !this.flipped && this.cuts > 0 && this.pulse < 0.32; }
  get slipping() { return this.flipped && this.cuts > 0 && this.pulse < 0.32; }
  get phase() { return this.running ? 'four hours' : this.done ? 'done' : 'ready'; }

  step(d) {
    if (!this.running) return null;
    const was = this.cuts;
    this.t = Math.min(PASS_S, this.t + d);
    while (this.cuts < CUT_N && this.t >= CUT_T0 + this.cuts * CUT_DT) this.cuts++;
    const rise = clamp01((this.t - CUT_T0) / (CUT_LAST - CUT_T0));
    this.cutG = this.flipped ? 0 : GLUCOSE_G * rise;
    this.outG = this.outMax * clamp01((this.t - 1.8) / (PASS_S - 2.4));
    this.belly = clamp01(this.t / 1.6);
    if (this.t >= PASS_S) {
      this.running = false;
      this.done = true;
      this.mood = this.flipped ? 'flat' : 'fed';
    }
    return this.cuts !== was ? 'cut' : null;
  }
}

/**
 * Thirty days of three plates a day. Fed, the store stays where it was; on
 * flipped rice nothing is absorbed, so the glycogen store (2,000 kJ, against
 * 7,000 kJ a day) empties about 7 hours into day 1 and stays empty. The model is glycogen only, and says so on the Lens card.
 */
export class MonthRun {
  constructor() { this.reset(false); }

  reset(flipped) {
    this.flipped = !!flipped;
    this.t = 0;
    this.running = false;
    this.done = false;
    return this;
  }

  start(flipped) { this.reset(flipped); this.running = true; return this; }

  get u() { return Math.max(0, Math.min(1, this.t / MONTH_S)); }
  /** The day on screen. Day 1, the one the store empties on, gets more than
   *  half the run, by the hour; after that the chip steps in fives. */
  get day() { return dayAt(this.u); }
  /** Hours into day 1, or null once the run is past it. */
  get hour() { const h = hourAt(this.u); return h == null ? null : Math.floor(h); }
  get store() {
    if (!this.flipped) return STORE_KJ;
    const h = hourAt(this.u);
    const used = h == null ? DAY_KJ * this.day : DAY_KJ * (h / 24);
    return Math.max(0, Math.round(STORE_KJ - used));
  }
  get cutG() { return this.flipped ? 0 : GLUCOSE_G; }
  get outG() { return this.flipped ? STARCH_G : FIBRE_G; }
  get blood() { return this.flipped ? BASE_MMOL - 0.3 : BASE_MMOL; }
  get belly() { return 1; }
  get plates() { return this.day * 3; }
  get empty() { return this.flipped && this.store <= 0; }
  get mood() { return !this.flipped ? 'fed' : this.empty ? 'starving' : 'flat'; }
  get phase() { return this.running ? 'a month' : this.done ? 'done' : 'ready'; }

  step(d) {
    if (!this.running) return null;
    this.t = Math.min(MONTH_S, this.t + d);
    if (this.t >= MONTH_S) { this.running = false; this.done = true; }
    return null;
  }
}

/**
 * The burn test as s02 words it: a gram of ordinary rice, the energy, every
 * link flipped, a gram again, the energy. Both readings are 5.5 kJ; that is the
 * point of the beat, so the rig stops there and says so.
 */
export class BurnRig {
  constructor() { this.reset(); }

  reset() {
    this.t = 0;
    this.running = false;
    this.done = false;
    this.same = false;
    this.first = 0;
    this.second = 0;
    return this;
  }

  start() { this.reset(); this.running = true; return this; }

  get u1() { return clamp01((this.t - 0.5) / 1.5); }
  get u2() { return clamp01((this.t - 3.9) / 1.5); }
  get flip() { return clamp01((this.t - 2.1) / FLIP_S); }
  get lit() { return (this.t > 0.3 && this.t < 2.1) || (this.t > 3.7 && this.t < 5.5); }
  get phase() { return this.t < 2.1 ? 'burn 1 g' : this.t < 3.7 ? 'flip' : this.t < 5.5 ? 'burn again' : 'same'; }
  /** The held reading on the meter. */
  get kj() {
    if (this.t < 2.1) return KJ_PER_G * this.u1;
    if (this.t < 3.9) return 0;
    return KJ_PER_G * this.u2;
  }

  step(d) {
    if (!this.running) return null;
    const was = this.t;
    this.t = Math.min(5.6, this.t + d);
    if (this.t >= 2.1 && was < 2.1) this.first = KJ_PER_G;
    if (this.t >= 5.4 && was < 5.4) { this.second = KJ_PER_G; this.same = true; }
    if (this.t >= 5.6) { this.running = false; this.done = true; return 'same'; }
    return null;
  }
}

// -- the explain scene's short scripted passes -------------------------------------

export const STEP_S = 2.2;    // one chain's run through the cutter

/**
 * Two or three chains, one after another, each with its own link shape: the
 * explain beat's replay. A step is { flip, cut, label }: `cut` is whether the
 * cutter grips it, and the model never guesses - each step is the slide's own
 * sentence, in order.
 */
export class Passes {
  constructor(steps) { this.steps = steps; this.reset(); }

  reset() {
    this.i = 0;
    this.t = 0;
    this.running = false;
    this.done = false;
    this.finished = [];
    this.cuts = 0;
    return this;
  }

  start() { this.reset(); this.running = true; return this; }

  /** The step on screen now (the last one once they have all run). */
  get cur() { return this.steps[Math.min(this.i, this.steps.length - 1)]; }
  get u() { return clamp01((this.t - this.i * STEP_S) / STEP_S); }
  get belt() { return (GUT.x0 - GUT.cutX) + ((this.t * BELT_V) % RING_DX); }
  /** How many links this step's chain has put in front of the cutter so far. */
  get cutsNow() {
    if (!this.cur.cut) return 0;
    const local = this.t - this.i * STEP_S;
    return Math.max(0, Math.min(3, Math.floor((local - 0.3) / 0.45)));
  }
  get gripping() { return this.cur.cut && this.cutsNow > 0 && this.u > 0.2; }
  get slipping() { return !this.cur.cut && this.u > 0.2 && this.u < 0.95; }
  get allDone() { return this.finished.length >= this.steps.length; }

  advance(d) {
    if (!this.running) return null;
    this.t += d;
    while (this.i < this.steps.length && this.t >= (this.i + 1) * STEP_S) {
      this.finished.push(this.steps[this.i]);
      this.i++;
    }
    if (this.i >= this.steps.length) { this.running = false; this.done = true; return 'all'; }
    return null;
  }
}

/** One link, big: the zoom s04 asks for, where the difference really shows. */
export function drawLinkZoom(ctx, c, x, y, r, flip, o = {}) {
  drawRing(ctx, c, x, y, r, lerp(ALPHA_ANG, BETA_ANG, clamp01(flip)), { s: 1, dim: o.dim });
  ctx.save();
  ctx.strokeStyle = alpha(c.accent, 0.9);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(x, y, r * 1.34, Math.min(ALPHA_ANG, BETA_ANG), Math.max(ALPHA_ANG, BETA_ANG));
  ctx.stroke();
  ctx.setLineDash([]);
  for (const a of [ALPHA_ANG, BETA_ANG]) {
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 1.34, y + Math.sin(a) * r * 1.34, 3, 0, Math.PI * 2);
    ctx.fillStyle = c.accent;
    ctx.fill();
  }
  ctx.restore();
}

/** A slot with a lip on each side: the shape sorter on s04 beat 4. */
export function drawSlot(ctx, c, x, y, w, h, o = {}) {
  const lip = mix(c.bgSurface, c.stroke, 0.35);
  rr(ctx, x - 5, y + 5, w + 10, h, 8);
  ctx.fillStyle = darken(lip, 0.35); ctx.fill();
  rr(ctx, x - 5, y, w + 10, h, 8);
  ctx.fillStyle = lip; ctx.fill();
  rr(ctx, x - 5, y, w + 10, 5, 2.5);
  ctx.fillStyle = lighten(lip, 0.3); ctx.fill();
  for (const s of [-1, 1]) {
    rr(ctx, x + (s < 0 ? -5 : w - 3), y - 12, 8, 14, 3);
    ctx.fillStyle = o.hot ? c.good : mix(lip, c.labelMuted, 0.3);
    ctx.fill();
  }
}
