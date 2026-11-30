/**
 * CalvinWheelKit - the shared world of the CalvinWheel family (V.10 L02, the
 * carbon count): a leaf holding a wheel of twelve enzyme cogs, RuBisCO's pocket
 * at the top of the ring with the five-carbon acceptor waiting in it, the carbon
 * dioxide that drops in from the air, the two marked spend points for ATP and
 * NADPH, the plank of three-carbon pieces and the bowl they leave in.
 * No scene class lives here.
 *
 * Coordinates are the shared 680 x 520 design space. The leaf is a pointed blade
 * (LEAF), the wheel is the ring at WHEEL with its pocket at POCKET, the two
 * spend points are the ring's upper cogs, the pieces stand on the plank at SHELF
 * in six slots, the exported piece lands in BASKET, and the numbers on STRIP.
 *
 * Model numbers (the scene's own, and the slide's):
 *   three five-carbon acceptors, 15 carbons, on the wheel to begin with, one in
 *   RuBisCO's mouth and the other two waiting beside the plank
 *   one carbon dioxide in per turn: five plus one is six, split into two threes
 *   3 ATP and 2 NADPH spent per turn, so 9 ATP and 6 NADPH for the three turns
 *   three turns: 3 carbon dioxide in, 6 three-carbon pieces, 18 carbons
 *   the rebuild takes 5 of the 6 pieces (15 carbons) back into 3 acceptors and
 *   leaves exactly 1 three-carbon piece (3 carbons) to be exported
 *   with the rebuild off, every piece leaves and no acceptor comes back, so the
 *   pool of three runs out in three turns and 6 G3P are made, ever
 */
import {
  rr, ellipse, font, mix, lighten, darken, alpha, drawShelf, outBack,
} from '../shared/StoryKit.js';
import { drawCarbon } from '../L05-07-01/MitoKit.js';

const TAU = Math.PI * 2;

// -- Layout ---------------------------------------------------------------------

export const LEAF = { x: 340, y: 232, rx: 290, ry: 188, n: 3 };
export const WHEEL = { x: 340, y: 202, r: 70, n: 12, cog: 15 };
export const POCKET = { x: 340, y: 106 };        // where the acceptor chain sits
export const RUBISCO = { x: 340, y: 138, r: 24 }; // the big cog under it
export const GATE_ATP = { x: 279, y: 167 };
export const GATE_NADPH = { x: 401, y: 167 };
export const CO2_IN = { x: 340, y: 16 };
export const ATP_IN = { x: 40, y: 232 };
export const NADPH_IN = { x: 640, y: 232 };
export const SHELF = { x0: 110, x1: 570, y: 316 };
// dx must clear a whole five-bead chain (4 x 16 + 2 x 7 = 78px) or the waiting
// acceptors merge into one long run and stop reading as three separate fives.
export const POOL = { x0: 112, dx: 88, y0: 232, dy: 38, perRow: 2 };  // acceptors still waiting
export const TRAY = { x0: 149, dx: 71, py: 310 };  // the six slots on the plank
export const SLOTS = 6;
export const BASKET = { x: 516, y: 250, r: 28 };
export const BOWL_HOLDS = 6;      // the heap drawn in and above the bowl
export const STRIP = { x: 24, y: 428, w: 632, h: 72 };
export const TOP = 30;

/** Where the i-th three-carbon piece stands on the plank. */
export function slotAt(i) {
  return { x: TRAY.x0 + (i % SLOTS) * TRAY.dx, y: TRAY.py };
}

export const ATP_PER_TURN = 3;
export const NADPH_PER_TURN = 2;
export const ACCEPTORS = 3;
export const REBUILD_KEEP = 1;      // pieces the rebuild leaves on the wheel

// -- The leaf ---------------------------------------------------------------------

/** Half-width of the blade at depth d from its middle. */
function halfWidth(d) {
  const { rx, ry, n } = LEAF;
  const u = Math.min(1, Math.abs(d) / ry);
  return rx * Math.pow(Math.max(0, 1 - Math.pow(u, n)), 1 / n);
}

/** The blade, as a superellipse so it comes to a point at both tips. */
function blade(ctx, k = 1) {
  const { x, y, rx, ry, n } = LEAF;
  const e = 2 / n;
  const N = 120;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * TAU;
    const co = Math.cos(th), si = Math.sin(th);
    const px = x + rx * k * Math.sign(co) * Math.pow(Math.abs(co), e);
    const py = y + ry * k * Math.sign(si) * Math.pow(Math.abs(si), e);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * The leaf that holds the wheel: a cushion, a flat blade, two softer middles, a
 * midrib with side veins, a rim and one highlight. o: { dim, t }
 */
export function drawLeaf(ctx, c, o = {}) {
  const t = o.t || 0;
  const rim = o.dim ? mix(c.mold, c.bgDeep, 0.5) : c.mold;
  const body = o.dim ? mix(c.mold, c.bgDeep, 0.62) : mix(c.mold, c.bgDeep, 0.42);
  const mid = o.dim ? mix(c.mold, c.bgDeep, 0.7) : mix(c.mold, c.bgDeep, 0.22);
  const { x, y, rx, ry } = LEAF;
  ctx.save();
  // cushion
  ctx.save();
  ctx.translate(0, 7);
  blade(ctx);
  ctx.fillStyle = darken(body, 0.4);
  ctx.fill();
  ctx.restore();
  // blade, with two softer middles
  blade(ctx);
  ctx.fillStyle = body;
  ctx.fill();
  blade(ctx, 0.9);
  ctx.fillStyle = mix(mid, body, 0.6);
  ctx.fill();
  blade(ctx, 0.72);
  ctx.fillStyle = mix(mid, body, 0.12);
  ctx.fill();
  // midrib and side veins, as strokes
  ctx.strokeStyle = alpha(rim, 0.5);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - rx * 0.9, y + ry * 0.3);
  ctx.quadraticCurveTo(x, y - ry * 0.12, x + rx * 0.9, y + ry * 0.3);
  ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const u = i * 0.25;
    const bx = x + rx * 0.86 * u;
    const by = y + ry * 0.3 * (1 - u * u * 0.8) + 2;
    for (const s of [-1, 1]) {
      const tipX = bx + 60 * s;
      const tipY = by - (44 - 11 * Math.abs(i)) * (1 - Math.abs(u) * 0.6);
      if (Math.abs(tipX - x) > halfWidth(tipY - y) - 16) continue;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 32 * s, by - 14, tipX, tipY);
      ctx.stroke();
    }
  }
  // chloroplast discs drifting in the open space
  for (let i = 0; i < 8; i++) {
    const a = i * 0.99 + 0.4;
    const dx = x + Math.cos(a) * rx * 0.72;
    const dyy = y + Math.sin(a) * ry * 0.68;
    if (Math.abs(dx - x) > halfWidth(dyy - y) - 26) continue;
    ellipse(ctx, dx, dyy + Math.sin(t * 0.5 + i) * 3, 16, 10, a);
    ctx.fillStyle = alpha(rim, 0.18);
    ctx.fill();
  }
  // rim and the one highlight
  blade(ctx);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = alpha(lighten(rim, 0.4), 0.4);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - rx * 0.88, y + ry * 0.28);
  ctx.quadraticCurveTo(x - rx * 0.1, y - ry * 0.86, x + rx * 0.86, y - ry * 0.14);
  ctx.stroke();
  ctx.restore();
}

// -- The wheel ---------------------------------------------------------------------

function cogPath(ctx, x, y, r, ang, teeth) {
  const ri = r * 0.72;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = ang + (i / teeth) * TAU;
    const a1 = ang + ((i + 0.16) / teeth) * TAU;
    const a2 = ang + ((i + 0.34) / teeth) * TAU;
    const a3 = ang + ((i + 0.5) / teeth) * TAU;
    if (i === 0) ctx.moveTo(x + Math.cos(a0) * ri, y + Math.sin(a0) * ri);
    ctx.quadraticCurveTo(x + Math.cos(a1) * r, y + Math.sin(a1) * r, x + Math.cos(a2) * r, y + Math.sin(a2) * r);
    ctx.quadraticCurveTo(x + Math.cos(a3) * r, y + Math.sin(a3) * r, x + Math.cos(a3) * ri, y + Math.sin(a3) * ri);
  }
  ctx.closePath();
}

function eyes(ctx, c, x, y, r, mood, t) {
  const ink = darken(c.bgDeep, 0.05);
  const blink = Math.sin(t * 1.2 + x) > 0.96 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.4, y - r * 0.1, r * 0.2, r * 0.24 * blink);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, x + s * r * 0.4 + r * 0.05, y - r * 0.08, r * 0.1, r * 0.13 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + r * 0.14, r * 0.42, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (mood === 'sad') ctx.arc(x, y + r * 0.62, r * 0.4, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === 'work') ctx.arc(x, y + r * 0.6, r * 0.4, 1.1 * Math.PI, 1.9 * Math.PI);
  else ctx.arc(x, y + r * 0.3, r * 0.34, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** One enzyme of the ring: an eight-toothed cog, a hub and a face. */
export function drawCog(ctx, c, x, y, r, ang, o = {}) {
  const col = o.dim ? mix(c.s7, c.bgDeep, 0.5) : c.s7;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.save();
  ctx.translate(0, 4);
  cogPath(ctx, x, y, r, ang, 8);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  cogPath(ctx, x, y - 4, r, ang, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.34, 0, TAU);
  ctx.fillStyle = mix(col, c.bgDeep, 0.3);
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.36, r * 0.26, r * 0.14, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  eyes(ctx, c, x, y + r * 0.06, r * 0.5, o.mood || 'ok', o.t || 0);
  ctx.restore();
}

/** RuBisCO: the big cog at the top of the ring, with the slot its pocket cuts. */
export function drawPocket(ctx, c, o = {}) {
  const col = o.dim ? mix(c.s5, c.bgDeep, 0.5) : c.s5;
  const x = RUBISCO.x, y = RUBISCO.y, r = RUBISCO.r;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawCog(ctx, c, x, y, r, o.ang || 0, { dim: o.dim, mood: o.mood, t: o.t });
  const gap = o.open || 0;
  rr(ctx, x - 34 - gap, POCKET.y - 13, 68 + gap * 2, 26, 13);
  ctx.fillStyle = darken(col, 0.55);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * (34 + gap), POCKET.y + 1, 8, 9, s * 0.3);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ellipse(ctx, x + s * (34 + gap), POCKET.y - 2, 8, 9, s * 0.3);
    ctx.fillStyle = lighten(col, 0.22);
    ctx.fill();
  }
  ctx.restore();
}

/** The whole ring: twelve cogs, RuBisCO in the top slot, everything turning. */
export function drawRing(ctx, c, spin, o = {}) {
  const R = WHEEL.r;
  for (let i = 1; i < WHEEL.n; i++) {
    const a = -Math.PI / 2 + (i / WHEEL.n) * TAU + spin;
    drawCog(ctx, c, WHEEL.x + Math.cos(a) * R, WHEEL.y + Math.sin(a) * R, WHEEL.cog, spin * 1.6, {
      dim: o.dim, t: o.t, mood: o.mood,
    });
  }
  drawPocket(ctx, c, { dim: o.dim, t: o.t, ang: spin * 1.6, open: o.open, mood: o.mood });
}

/** The track the ring turns on. */
export function drawWheelBed(ctx, c, o = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(WHEEL.x, WHEEL.y, WHEEL.r + WHEEL.cog + 5, 0, TAU);
  ctx.strokeStyle = alpha(o.dim ? c.bgDeep : c.mold, 0.55);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** A dashed ring around a cog: the step where ATP or NADPH is spent. */
export function drawGateMark(ctx, c, x, y, col, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y, WHEEL.cog + 6, 0, TAU);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// -- Sugars, tags and the things the wheel spends ------------------------------

/** A phosphate tag: a small rounded plate on a stalk, square so it is not a bead. */
export function drawTag(ctx, c, x, y, r = 6, o = {}) {
  const col = o.dim ? mix(c.s3, c.bgDeep, 0.5) : c.s3;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.stalk !== false) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 1.5);
    ctx.lineTo(x, y + r * 0.5);
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  const s = r * 1.5;
  rr(ctx, x - s / 2, y - s / 2 + 2.5, s, s, 3);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - s / 2, y - s / 2, s, s, 3);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - s / 2 + 1.5, y - s / 2 + 1.5, s * 0.45, s * 0.3, 2);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.restore();
}

/**
 * A chain of n carbons, beads 16px apart. tags: 1 puts a tag on the left end, 2
 * puts one on each end. tagLeft: a tag beside the left end, at its own height.
 * newAt: the index of the carbon that has just arrived.
 */
export function drawChain(ctx, c, x, y, n, o = {}) {
  const r = o.r ?? 7;
  const step = o.step ?? 16;
  const x0 = x - ((n - 1) * step) / 2;
  for (let i = 0; i < n; i++) {
    const bx = x0 + i * step;
    if (o.newAt === i) {
      ctx.beginPath();
      ctx.arc(bx, y, r + 4, 0, TAU);
      ctx.fillStyle = alpha(c.warning, 0.32);
      ctx.fill();
    }
    drawCarbon(ctx, c, bx, y, r, o.newAt === i ? c.warning : (o.col || c.s2), { alpha: o.alpha });
  }
  const x1 = x0 + (n - 1) * step;
  if (o.tagLeft) drawTag(ctx, c, x0 - 13, y, 5, o);
  else if (o.tags === 2) {
    drawTag(ctx, c, x0, y - r - 9, 5.5, o);
    drawTag(ctx, c, x1, y - r - 9, 5.5, o);
  } else if (o.tags === 1) drawTag(ctx, c, x0, y - r - 9, 5.5, o);
  return { x0, x1 };
}

/** A three-carbon piece: three beads and one phosphate tag. */
export function drawPiece(ctx, c, x, y, o = {}) {
  const oo = { r: o.r ?? 7, step: o.step ?? 16, alpha: o.alpha, col: o.col, dim: o.dim };
  if (o.up) drawChain(ctx, c, x, y, 3, { ...oo, tags: 1 });
  else drawChain(ctx, c, x, y, 3, { ...oo, tagLeft: true });
}

/** Carbon dioxide: one carbon between two oxygens, with a face. */
export function drawCO2(ctx, c, x, y, s = 1, o = {}) {
  const r = 6 * s;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawCarbon(ctx, c, x - 13 * s, y, r, c.glass, {});
  drawCarbon(ctx, c, x + 13 * s, y, r, c.glass, {});
  drawCarbon(ctx, c, x, y, r * 1.1, c.waste, { face: true, mood: o.mood || 'happy', t: o.t || 0 });
  ctx.restore();
}

/** An ATP coin: a rounded packet with three phosphate dots in it. */
export function drawAtpCoin(ctx, c, x, y, s = 1, o = {}) {
  const col = o.dim ? mix(c.s1, c.bgDeep, 0.5) : c.s1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.scale(s, s);
  rr(ctx, -13, -11, 26, 22, 8);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, -13, -14, 26, 22, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -5, -9, 6, 3, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-6 + i * 6, -3, 3, 0, TAU);
    ctx.fillStyle = o.dim ? mix(c.warning, c.bgDeep, 0.5) : c.warning;
    ctx.fill();
  }
  ctx.restore();
}

/** An NADPH token: a carrier coin with one extra hydrogen bead riding on it. */
export function drawNadph(ctx, c, x, y, s = 1, o = {}) {
  const col = o.dim ? mix(c.s4, c.bgDeep, 0.5) : c.s4;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(2, 2, 11, 0, TAU);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(2, 0, 11, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -1, -5, 4.5, 2.4, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-8, -7, 4.5, 0, TAU);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-8, -8, 4.5, 0, TAU);
  ctx.fillStyle = o.dim ? mix(c.warning, c.bgDeep, 0.5) : c.warning;
  ctx.fill();
  ctx.restore();
}

/** The supply waiting at an inlet: a small stack of what the wheel spends. */
export function drawSupply(ctx, c, x, y, kind, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 0.7;
  for (let i = 1; i >= 0; i--) {
    const dx = x + i * 7, dy = y + i * 5;
    if (kind === 'atp') drawAtpCoin(ctx, c, dx, dy, 1, { dim: true });
    else drawNadph(ctx, c, dx, dy, 1, { dim: true });
  }
  ctx.restore();
}

// -- The plank of pieces and the bowl -----------------------------------------------

/** The plank the three-carbon pieces stand on, with the empty slots ringed. */
export function drawPlank(ctx, c, n) {
  drawShelf(ctx, c, SHELF.x0, SHELF.x1, SHELF.y);
  for (let i = 0; i < SLOTS; i++) {
    if (i < n) continue;
    const p = slotAt(i);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(p.x, SHELF.y + 4, 19, 4, 0, 0, TAU);
    ctx.strokeStyle = alpha(c.labelMuted, 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

/** The bowl the exported piece leaves in. */
export function drawBowl(ctx, c, o = {}) {
  const b = BASKET;
  const col = o.dim ? mix(c.s3, c.bgDeep, 0.5) : c.s3;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.moveTo(b.x - b.r, b.y - b.r * 0.5);
  ctx.quadraticCurveTo(b.x, b.y + b.r * 0.95, b.x + b.r, b.y - b.r * 0.5);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(b.x - b.r, b.y - b.r * 0.58);
  ctx.quadraticCurveTo(b.x, b.y + b.r * 0.87, b.x + b.r, b.y - b.r * 0.58);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, b.x, b.y - b.r * 0.55, b.r, b.r * 0.28, 0);
  ctx.fillStyle = lighten(col, 0.32);
  ctx.fill();
  ellipse(ctx, b.x, b.y - b.r * 0.55, b.r - 4, b.r * 0.2, 0);
  ctx.fillStyle = mix(col, c.bgDeep, 0.5);
  ctx.fill();
  ctx.restore();
}

// -- Read-outs ---------------------------------------------------------------------

/** The number strip along the bottom: a label over a big number, per column. */
export function drawStrip(ctx, c, cols) {
  const s = STRIP;
  ctx.save();
  rr(ctx, s.x, s.y + 4, s.w, s.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, s.x, s.y, s.w, s.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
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
    ctx.fillText(String(col.value), cx, s.y + 52);
  });
}

// -- The model ------------------------------------------------------------------------

const DUR = { spin: 1.5, co2: 0.9, split: 0.7, pay: 1.0, drop: 0.8, pick: 0.9, shape: 1.2, out: 1.0 };

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const easeOut = (u) => 1 - (1 - u) * (1 - u) * (1 - u);
const lerp = (a, b, u) => a + (b - a) * u;

/**
 * The wheel's ledger. It holds integers only: carbons are never multiplied, so
 * carbons() is always acceptors x 5 + pieces x 3 and it grows by exactly one per
 * carbon dioxide in. step(d) returns the name of the phase that just ended.
 * `rebuildOff` is the what-if dial: with it, every piece is exported and the
 * wheel has no acceptor left to go round with again.
 */
export class CalvinWheel {
  constructor(o = {}) {
    this.rebuildOff = !!o.rebuildOff;
    this.maxTurns = o.maxTurns ?? 3;
    this.speed = o.speed ?? 1;
    this.reset();
  }

  reset() {
    this.ph = 'idle';
    this.t = 0;
    this.p = 0;
    this.turns = 0;         // turns of the current round
    this.total = 0;         // turns the wheel has ever made
    this.co2 = 0;
    this.atp = 0;
    this.nadph = 0;
    this.pieces = 0;
    this.acceptors = ACCEPTORS;
    this.exported = 0;
    this.made = 0;         // carbons that have ever sat in a three-carbon piece
    this.back = 0;         // carbons the rebuild has put back into acceptors
    this.rebuilt = false;
    this.done = false;     // nothing more will come off the wheel without a new round
  }

  /** Jump straight to a state, for a beat that has to render on its own. */
  set(turns, o = {}) {
    this.reset();
    this.turns = turns;
    this.total = turns;
    this.co2 = turns;
    this.atp = turns * ATP_PER_TURN;
    this.nadph = turns * NADPH_PER_TURN;
    this.acceptors = Math.max(0, ACCEPTORS - turns);
    this.made = turns * 6;
    if (this.rebuildOff) {
      this.pieces = 0;
      this.exported = turns * 2;
      this.done = this.acceptors === 0;
    } else if (o.rebuilt) {
      this.pieces = REBUILD_KEEP;
      this.acceptors = ACCEPTORS;
      this.rebuilt = true;
      this.back = 15;
      if (o.exported) { this.pieces = 0; this.exported = 1; this.done = true; }
    } else {
      this.pieces = turns * 2;
    }
  }

  get busy() { return this.ph !== 'idle'; }
  get canTurn() { return !this.busy && !this.done && this.turns < this.maxTurns && this.acceptors > 0; }
  get canRebuild() { return !this.busy && !this.done && this.turns > 0 && this.pieces > REBUILD_KEEP && !this.rebuilt; }
  get canExport() { return !this.busy && !this.done && this.rebuilt && this.pieces === REBUILD_KEEP; }
  carbons() { return this.acceptors * 5 + this.pieces * 3; }
  /** Carbons the leaf is holding: on the wheel, plus what is still in the mouth. */
  onWheel() {
    if (this.ph === 'co2' && this.p > 0.55) return this.carbons() + 1;   // the bead just arrived
    if (this.ph === 'split' || this.ph === 'pay' || this.ph === 'drop') return this.carbons() + 6;
    if (this.ph === 'shape') return this.carbons() + 15;                 // five pieces on their way home
    return this.carbons();
  }
  /** Carbon dioxide taken in, plus the fifteen the leaf started with. */
  carbonsIn() {
    return ACCEPTORS * 5 + this.co2 + (this.ph === 'co2' && this.p > 0.55 ? 1 : 0);
  }
  /** True once the wheel has nothing to go round with. */
  get stopped() { return this.rebuildOff && this.turns >= 1 && this.acceptors === 0 && !this.busy; }

  /** The acceptors are rebuilt, so the wheel can go round again. */
  newRound() {
    this.turns = 0;
    this.acceptors = ACCEPTORS;
    this.pieces = 0;
    this.rebuilt = false;
    this.done = false;
  }

  turn() {
    if (!this.canTurn) return false;
    this.ph = 'spin';
    this.t = 0;
    return true;
  }

  /** Five of the six pieces go back into three acceptors; one is left. */
  rebuild() {
    if (!this.canRebuild) return false;
    this.ph = 'pick';
    this.t = 0;
    return true;
  }

  /** The leftover piece, and no more. */
  export() {
    if (!this.canExport) return false;
    this.ph = 'out';
    this.t = 0;
    return true;
  }

  step(d) {
    if (this.ph === 'idle') return null;
    const dur = DUR[this.ph];
    this.t += d * this.speed;
    this.p = Math.max(0, Math.min(1, this.t / dur));
    if (this.t < dur) return null;
    const ended = this.ph;
    this.t = 0;
    this.p = 0;
    this._land(ended);
    return ended;
  }

  /** What the books say when a phase ends. */
  _land(ph) {
    if (ph === 'spin') { this.ph = 'co2'; return; }
    if (ph === 'co2') { this.co2++; this.acceptors--; this.ph = 'split'; return; }
    if (ph === 'split') { this.ph = 'pay'; return; }
    if (ph === 'pay') { this.atp += ATP_PER_TURN; this.nadph += NADPH_PER_TURN; this.ph = 'drop'; return; }
    if (ph === 'drop') {
      this.turns++;
      this.total++;
      this.made += 6;
      if (this.rebuildOff) {
        // every piece leaves and no acceptor comes back, so the pool runs down
        this.exported += 2;
        this.pieces = 0;
        this.done = this.acceptors === 0;
      } else {
        this.pieces += 2;
      }
      this.ph = 'idle';
      return;
    }
    if (ph === 'pick') { this.pieces -= 5; this.ph = 'shape'; return; }
    if (ph === 'shape') { this.acceptors = ACCEPTORS; this.back += 15; this.rebuilt = true; this.ph = 'idle'; return; }
    if (ph === 'out') { this.pieces = 0; this.exported += 1; this.done = true; this.ph = 'idle'; }
  }

  // -- what the frame shows -------------------------------------------------------

  /** Angle the ring has turned through: one full turn per turn of the cycle. */
  spin() {
    if (this.ph === 'spin') return TAU * outBack(this.p);
    return TAU * this.turns;
  }

  /** Where the acceptor chain sits right now, and how long it is. */
  acceptor() {
    const at = { x: POCKET.x, y: POCKET.y };
    // the six carbons in the mouth: the acceptor plus the one that just arrived
    if (this.ph === 'co2') return this.p > 0.55 ? { n: 6, newAt: 5, ...at } : { n: 5, newAt: -1, ...at };
    if (this.ph === 'split') return { n: 6, newAt: 5, spread: lerp(0, 30, ease(this.p)), ...at };
    if (this.ph === 'pay') return { n: 6, newAt: -1, ...at };
    // the five-carbon acceptor, waiting its turn in the mouth
    if ((this.ph === 'spin' || this.ph === 'idle')
        && (this.rebuilt || this.turns === 0) && this.acceptors > 0) {
      return { n: 5, newAt: -1, ...at };
    }
    return null;
  }

  /** The two pieces on their way onto the plank, during a drop. */
  flying() {
    if (this.ph !== 'drop') return null;
    const u = easeOut(this.p);
    const a = slotAt(this.pieces);
    const b = slotAt(this.pieces + 1);
    const hop = 30 * Math.sin(u * Math.PI);
    return {
      a: { x: lerp(POCKET.x - 20, a.x, u), y: lerp(POCKET.y, a.y, u) - hop },
      b: { x: lerp(POCKET.x + 20, b.x, u), y: lerp(POCKET.y, b.y, u) - hop },
      u,
    };
  }

  /** The five pieces on their way back to the acceptors. */
  goingBack() {
    if (this.ph !== 'pick' && this.ph !== 'shape') return null;
    const u = this.ph === 'pick' ? ease(this.p) * 0.35 : 0.35 + ease(this.p) * 0.65;
    const out = [];
    for (let i = 0; i < 5; i++) {
      const from = slotAt(i + 1);
      out.push({
        x: lerp(from.x, POCKET.x + (i - 2) * 7, u),
        y: lerp(from.y, POCKET.y, u) - 30 * Math.sin(u * Math.PI),
        u,
      });
    }
    return out;
  }

  /** The piece on its way into the bowl. */
  leaving() {
    if (this.ph !== 'out') return null;
    const u = easeOut(this.p);
    return {
      x: lerp(slotAt(0).x, BASKET.x, u),
      y: lerp(slotAt(0).y, BASKET.y - 12, u) - 40 * Math.sin(u * Math.PI),
    };
  }

  /** The carbon dioxide on its way down into the pocket. */
  co2In() {
    if (this.ph !== 'co2') return null;
    const u = ease(this.p);
    return { x: CO2_IN.x, y: lerp(CO2_IN.y, POCKET.y - 30, u) };
  }

  /** The tokens on their way to the two spend points, during a pay. */
  paying() {
    if (this.ph !== 'pay') return null;
    const list = [];
    for (let i = 0; i < ATP_PER_TURN; i++) {
      const u = Math.max(0, Math.min(1, (this.p - i * 0.11) / 0.62));
      list.push({
        kind: 'atp', u: ease(u),
        x: lerp(ATP_IN.x, GATE_ATP.x, u),
        y: lerp(ATP_IN.y, GATE_ATP.y, u) - 44 * Math.sin(u * Math.PI),
      });
    }
    for (let i = 0; i < NADPH_PER_TURN; i++) {
      const u = Math.max(0, Math.min(1, (this.p - 0.2 - i * 0.13) / 0.58));
      list.push({
        kind: 'nadph', u: ease(u),
        x: lerp(NADPH_IN.x, GATE_NADPH.x, u),
        y: lerp(NADPH_IN.y, GATE_NADPH.y, u) - 44 * Math.sin(u * Math.PI),
      });
    }
    return list;
  }
}

/** A dashed guide from an inlet to the wheel, so the eye knows where things come from. */
export function drawFeed(ctx, c, from, to, col, o = {}) {
  const mid = { x: lerp(from.x, to.x, 0.5), y: lerp(from.y, to.y, 0.5) - 46 };
  ctx.save();
  ctx.strokeStyle = alpha(col, (o.alpha ?? 1) * 0.55);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([4, 7]);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(mid.x, mid.y, to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

const AWAY = new Set([1, 2, 3, 4, 5]);

/** Just the leaf and the wall behind it, for a beat about something else. */
export function drawBackdrop(ctx, c, t, o = {}) {
  drawLeaf(ctx, c, { dim: !!o.dim, t });
}

/**
 * Everything inside the frame, in the order the eye should read it: the leaf,
 * the wheel, the acceptor in RuBisCO's mouth, the two spend points, the pieces
 * on the plank, and whatever is on its way between them. The scenes draw their
 * own chips and read-out strip on top.
 */
export function drawWorld(ctx, c, t, w, o = {}) {
  const dim = !!o.dim;
  drawLeaf(ctx, c, { dim, t });
  drawWheelBed(ctx, c, { dim });
  if (!dim) {
    drawSupply(ctx, c, ATP_IN.x, ATP_IN.y, 'atp');
    drawSupply(ctx, c, NADPH_IN.x, NADPH_IN.y, 'nadph');
    drawFeed(ctx, c, ATP_IN, GATE_ATP, c.s1, { alpha: 0.8 });
    drawFeed(ctx, c, NADPH_IN, GATE_NADPH, c.s4, { alpha: 0.8 });
    drawFeed(ctx, c, CO2_IN, { x: POCKET.x, y: POCKET.y - 30 }, c.glass, { alpha: 0.7 });
  }
  drawRing(ctx, c, w.spin(), { dim, t, open: o.open, mood: o.mood });
  drawGateMark(ctx, c, GATE_ATP.x, GATE_ATP.y, dim ? mix(c.s1, c.bgDeep, 0.5) : c.s1);
  drawGateMark(ctx, c, GATE_NADPH.x, GATE_NADPH.y, dim ? mix(c.s4, c.bgDeep, 0.5) : c.s4);

  // the acceptor in the mouth
  const a = w.acceptor();
  if (a) {
    if (a.spread) {
      drawChain(ctx, c, a.x - 20 - a.spread, a.y, 3, { tags: 1 });
      drawChain(ctx, c, a.x + 20 + a.spread, a.y, 3, { tags: 1, newAt: 2 });
    } else {
      drawChain(ctx, c, a.x, a.y, a.n, { tags: 2, newAt: a.newAt });
    }
  }

  // the rest of the pool, waiting off the wheel so the fifteen can be counted
  // (before the carbon dioxide lands, the six in the mouth still carry an acceptor)
  const holdsAcceptor = !!a && !(a.n === 6 && w.ph !== 'co2');
  const waiting = Math.max(0, w.acceptors - (holdsAcceptor ? 1 : 0));
  for (let i = 0; i < waiting; i++) {
    const row = Math.floor(i / POOL.perRow);
    const cx = POOL.x0 + (i % POOL.perRow) * POOL.dx;
    drawChain(ctx, c, cx, POOL.y0 + row * POOL.dy, 5, {
      tags: 2, col: dim ? mix(c.s2, c.bgDeep, 0.5) : c.s2,
    });
  }

  // the carbon dioxide dropping in from the air
  const fly = w.co2In();
  if (fly) drawCO2(ctx, c, fly.x, fly.y, 1, { t });

  // the tokens paying their way in
  for (const p of w.paying() || []) {
    if (p.u <= 0) continue;
    if (p.kind === 'atp') drawAtpCoin(ctx, c, p.x, p.y, 1);
    else drawNadph(ctx, c, p.x, p.y, 1);
  }

  // the plank, its pieces, and the five that are going back
  const back = w.goingBack();
  const pieceCol = dim ? mix(c.s2, c.bgDeep, 0.5) : c.s2;
  if (o.plank !== false) {
    drawPlank(ctx, c, w.pieces);
    for (let i = 0; i < w.pieces; i++) {
      if (back && AWAY.has(i)) continue;
      const p = slotAt(i);
      drawPiece(ctx, c, p.x, p.y, { col: pieceCol });
    }
  }
  for (const b of back || []) drawPiece(ctx, c, b.x, b.y, { alpha: Math.max(0.12, 1 - b.u) });

  // the two pieces dropping onto the plank
  const drop = w.flying();
  if (drop) {
    drawPiece(ctx, c, drop.a.x, drop.a.y, {});
    drawPiece(ctx, c, drop.b.x, drop.b.y, {});
  }

  // the bowl, and the pieces that leave in it. The heap holds six: the whole
  // what-if export, and a full bowl for a learner who keeps re-running the wheel.
  drawBowl(ctx, c, { dim });
  const out = w.leaving();
  if (out) drawPiece(ctx, c, out.x, out.y, { up: true });
  const n = Math.min(w.exported, BOWL_HOLDS);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 2);
    const lone = n % 2 === 1 && row === Math.floor((n - 1) / 2);
    const cx = lone ? BASKET.x : BASKET.x + (i % 2 ? 17 : -17);
    drawPiece(ctx, c, cx, BASKET.y - 7 - row * 20, { up: true, col: pieceCol, r: 5, step: 11 });
  }
}
