/**
 * CalvinFixKit - the close-up world of the CalvinWheel family for L05-10-01,
 * the lesson that builds RuBisCO's one step: the chloroplast's open space with
 * its discs drifting in it, RuBisCO's cleft with the five-carbon acceptor lying
 * in it, the carbon dioxide or the oxygen that comes to the mouth, the two
 * three-carbon pieces that fall to the plank, and the small energy hump an
 * enzyme lowers. The whole twelve-cog wheel of the next lesson and the carbon
 * beads are reused from where they are drawn already; no scene class here.
 *
 * Coordinates are the shared 680 x 520 design space. The cleft is the two lobes
 * at FIX.enzyme, the acceptor chain lies at FIX.chain.y, a guest stops at
 * FIX.guest, the two pieces land on FIX.plank, the leaf's face is at FIX.face,
 * the hump card sits at FIX.hump, and the read-out strip is the one L05-10-02
 * uses (y 428..500).
 *
 * Model numbers (the scene's own, and the slides'):
 *   the acceptor is a five-carbon chain with a phosphate tag on each end
 *   one carbon dioxide in: five plus one is six, in one molecule
 *   that six does not last: it splits into two three-carbon pieces, one tag each
 *   the CO2 carbon is scored +4 in the air and +3 on the 3C piece it lands on,
 *     one electron taken in; NADPH takes it the rest of the way, to +1
 *   RuBisCO is slow: about 3 carbon dioxides a second, where most enzymes do
 *     thousands; with the pocket gone the carbon dioxide drifts past, 0 carbons in
 *   oxygen fits the pocket too and is pushed out: a little energy spent to clean up
 */
import {
  rr, stadium, ellipse, mix, alpha, lighten, darken,
  drawWall, drawShelf, drawSunbeam, outBack,
} from '../shared/StoryKit.js';
import {
  drawLeaf, drawTag, drawPiece, drawCO2, drawAtpCoin, drawNadph, drawSupply, drawStrip,
} from '../L05-10-02/CalvinWheelKit.js';
import { drawCarbon } from '../L05-07-01/MitoKit.js';

const TAU = Math.PI * 2;

// -- Layout ---------------------------------------------------------------------

export const FIX = {
  chain: { y: 196, step: 18, r: 7.5 },
  c5: 351,            // centre of the five-carbon chain
  c6: 360,            // centre of the six-carbon chain it grows into
  leftMid: 333,       // centre of the left three-carbon piece
  rightMid: 387,      // centre of the right one
  enzyme: { x0: 200, x1: 500, top: 80, bot: 296, mouthY: 196, mouthH: 34, wall: 100 },
  guest: { x: 448, y: 196 },   // where a guest stops at the mouth
  air: { x: 640, y: 196 },     // where a guest comes from
  past: { x: 30, y: 196 },     // and where one that is not taken leaves
  plank: { x0: 196, x1: 484, y: 372 },
  pieceX: [248, 432],
  face: { x: 340, y: 338 },    // the leaf's own face, under the cleft
  hump: { x: 36, y: 310, w: 156, h: 96 },
  grana: [[104, 176], [110, 240], [570, 200], [560, 316]],
};

const clamp01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u);
const ease = (u) => { const v = clamp01(u); return v * v * (3 - 2 * v); };
const easeOut = (u) => 1 - (1 - clamp01(u)) ** 3;
const lerp = (a, b, u) => a + (b - a) * u;

// -- The carbon chain ------------------------------------------------------------

/** How far bead i has dipped, for a chain bent by `bend` (a smile: middle down). */
function beadDrop(n, i, bend) {
  if (!bend) return 0;
  const mid = (n - 1) / 2;
  return bend * (2 + 4 * (1 - Math.min(1, Math.abs(i - mid) / mid)));
}

/**
 * n carbons as a row of beads, bent by `bend`, with tags above the ends.
 * newAt marks the carbon that has just arrived, in the warning colour. Same
 * beads and tags as L05-10-02's chain, so the two lessons look like one world.
 */
export function drawBentChain(ctx, c, x, y, n, o = {}) {
  const r = o.r ?? FIX.chain.r, step = o.step ?? FIX.chain.step;
  const x0 = x - ((n - 1) * step) / 2;
  for (let i = 0; i < n; i++) {
    const bx = x0 + i * step, by = y + beadDrop(n, i, o.bend);
    if (o.newAt === i) {
      ctx.beginPath();
      ctx.arc(bx, by, r + 4, 0, TAU);
      ctx.fillStyle = alpha(c.accent, 0.3);
      ctx.fill();
    }
    drawCarbon(ctx, c, bx, by, r, o.newAt === i ? c.accent : (o.col || c.s2), { alpha: o.alpha });
  }
  const ends = o.tags === 2 ? [0, n - 1] : o.tags === 1 ? [0] : [];
  for (const i of ends) drawTag(ctx, c, x0 + i * step, y + beadDrop(n, i, o.bend) - r - 9, 5.5, o);
  return { x0, x1: x0 + (n - 1) * step };
}

/** A face drawn on top of a bead: eyes that squint under strain, a mood mouth. */
export function faceOn(ctx, c, x, y, r, mood, t) {
  const ink = darken(c.bgDeep, 0.05);
  const blink = Math.sin(t * 1.2 + x) > 0.96 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    if (mood === 'strain') {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.5 - s * r * 0.24, y - r * 0.22);
      ctx.lineTo(x + s * r * 0.5 + s * r * 0.24, y + r * 0.18);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      continue;
    }
    ellipse(ctx, x + s * r * 0.45, y, r * 0.26, r * 0.3 * blink);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, x + s * r * 0.45 + r * 0.07, y + r * 0.05, r * 0.13, r * 0.16 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + r * 0.34, r * 0.48, 0.12 * Math.PI, 0.88 * Math.PI);
  else if (mood === 'sad') ctx.arc(x, y + r * 1.0, r * 0.44, 1.2 * Math.PI, 1.8 * Math.PI);
  else if (mood === 'strain') ctx.arc(x, y + r * 0.8, r * 0.4, 1.2 * Math.PI, 1.8 * Math.PI);
  else if (mood === 'work') ctx.arc(x, y + r * 0.7, r * 0.38, 1.1 * Math.PI, 1.9 * Math.PI);
  else ctx.arc(x, y + r * 0.46, r * 0.38, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Oxygen: two beads side by side, one of them a squinting face. */
export function drawO2(ctx, c, x, y, s = 1, o = {}) {
  const r = 8 * s;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawCarbon(ctx, c, x - 8 * s, y, r, c.glass, {});
  drawCarbon(ctx, c, x + 8 * s, y, r, c.glass, {});
  faceOn(ctx, c, x + 8 * s, y, r * 0.62, o.mood || 'happy', o.t || 0);
  ctx.restore();
}

// -- RuBisCO's cleft --------------------------------------------------------------

/**
 * The enzyme as one closed path: a rounded block with a U-shaped cleft cut into
 * its right side, so a guest slides in from the air and stops with the acceptor
 * already lying in the mouth. `dy` lifts the cushion copy.
 */
function enzymePath(ctx, E, dy = 0) {
  const r = 58;
  const mx = E.x0 + 110;                                   // the cleft's closed end
  const my0 = E.mouthY - E.mouthH / 2 + dy, my1 = E.mouthY + E.mouthH / 2 + dy;
  const t = E.top + dy, b = E.bot + dy;
  ctx.beginPath();
  ctx.moveTo(E.x0 + r, t);
  ctx.lineTo(E.x1 - r, t);
  ctx.quadraticCurveTo(E.x1, t, E.x1, t + r);
  ctx.lineTo(E.x1, my0);
  ctx.lineTo(mx + 15, my0);
  ctx.quadraticCurveTo(mx, my0, mx, my0 + 15);
  ctx.lineTo(mx, my1 - 15);
  ctx.quadraticCurveTo(mx, my1, mx + 15, my1);
  ctx.lineTo(E.x1, my1);
  ctx.lineTo(E.x1, b - r);
  ctx.quadraticCurveTo(E.x1, b, E.x1 - r, b);
  ctx.lineTo(E.x0 + r, b);
  ctx.quadraticCurveTo(E.x0, b, E.x0, b - r);
  ctx.lineTo(E.x0, t + r);
  ctx.quadraticCurveTo(E.x0, t, E.x0 + r, t);
  ctx.closePath();
}

/** The cleft's shadow, so the mouth reads as a hole and not as a gap. */
function cleftShadow(ctx, E, open) {
  stadium(ctx, E.x0 + 100, E.mouthY - E.mouthH / 2 - open * 4, E.x1 - E.x0 - 112, E.mouthH + open * 8);
  ctx.fill();
}

/**
 * RuBisCO: the cleft, the folds a protein is made of, one highlight and a face.
 * `open` widens the cleft while a guest is being taken in.
 * o: { t, open, mood, dim, alpha }
 */
export function drawEnzyme(ctx, c, o = {}) {
  const t = o.t || 0;
  const col = o.dim ? mix(c.s5, c.bgDeep, 0.5) : c.s5;
  const E = FIX.enzyme;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  cleftShadow(ctx, E, o.open || 0);
  ctx.fillStyle = darken(col, 0.62);
  ctx.fill();
  // cushion, then the flat body
  ctx.save();
  ctx.translate(0, 6);
  enzymePath(ctx, E, 0);
  ctx.restore();
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  enzymePath(ctx, E, 0);
  ctx.fillStyle = col;
  ctx.fill();
  // the folds: arcs that run round the lump, and a few shallow dimples
  ctx.strokeStyle = alpha(darken(col, 0.3), 0.6);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const f of [
    { y: 108, x0: 322, x1: 452, d: -12 }, { y: 152, x0: 350, x1: 470, d: 10 },
    { y: 238, x0: 246, x1: 386, d: 12 }, { y: 278, x0: 300, x1: 444, d: -11 },
  ]) {
    ctx.beginPath();
    ctx.moveTo(f.x0, f.y);
    ctx.quadraticCurveTo((f.x0 + f.x1) / 2, f.y + f.d, f.x1, f.y);
    ctx.stroke();
  }
  for (const d of [[224, 108, 9], [468, 172, 7], [232, 262, 8], [430, 262, 6]]) {
    ellipse(ctx, d[0], d[1], d[2], d[2] * 0.8);
    ctx.fillStyle = alpha(darken(col, 0.22), 0.5);
    ctx.fill();
  }
  // one lighter highlight on the upper lobe
  ellipse(ctx, 396, 100, 52, 11, -0.14);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.55);
  ctx.fill();
  faceOn(ctx, c, 254, 128, 30, o.mood || 'ok', t);
  ctx.restore();
}

/** Where RuBisCO is not: the same cleft as a dashed outline, and a cross in it. */
export function drawEmptyPocket(ctx, c, t) {
  const E = FIX.enzyme;
  ctx.save();
  ctx.globalAlpha = 0.55 + 0.12 * Math.sin(t * 2.4);
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 7]);
  stadium(ctx, E.x0 + 110, E.mouthY - E.mouthH / 2, E.x1 - E.x0 - 104, E.mouthH);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(452 + s * 12, E.mouthY - 30);
    ctx.lineTo(452 - s * 12, E.mouthY);
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.restore();
}

// -- The leaf as a character ---------------------------------------------------------

/**
 * The discs of the chloroplast, drawn as little stacks of flat plates drifting
 * in the open space. The pocket is in the open space, NOT in one of these, which
 * is the first clause of the Lens.
 */
export function drawGrana(ctx, c, t, dim) {
  const col = dim ? mix(c.mold, c.bgDeep, 0.55) : lighten(mix(c.mold, c.bgDeep, 0.4), 0.22);
  for (let i = 0; i < FIX.grana.length; i++) {
    const [gx, gy] = FIX.grana[i];
    const bob = Math.sin(t * 0.5 + i * 1.3) * 3;
    for (let k = 2; k >= 0; k--) {
      ellipse(ctx, gx, gy + bob - k * 8, 27, 9, -0.1);
      ctx.fillStyle = k === 0 ? darken(col, 0.42) : col;
      ctx.fill();
    }
    ellipse(ctx, gx, gy + bob - 16, 18, 5, -0.1);
    ctx.fillStyle = alpha(lighten(col, 0.55), 0.65);
    ctx.fill();
  }
}

/** The blade's own face, under the cleft: happy in the sun, sad when nothing forms. */
export function drawLeafFace(ctx, c, t, mood) {
  const ink = darken(c.bgDeep, 0.05);
  const f = FIX.face;
  ctx.save();
  for (const s of [-1, 1]) {
    if (mood === 'sad') {
      ctx.beginPath();
      ctx.moveTo(f.x + s * 20 + 9, f.y - 5);
      ctx.quadraticCurveTo(f.x + s * 20, f.y - 12, f.x + s * 20 - 9, f.y - 3);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
      continue;
    }
    const blink = mood === 'happy' && Math.sin(t * 2.1) > 0.95 ? 0.18 : 1;
    ellipse(ctx, f.x + s * 20, f.y, 9, 10 * blink);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, f.x + s * 20 + 1.5, f.y + 1.5, 4.5, 5 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
    ellipse(ctx, f.x + s * 20 - 3, f.y - 4, 2, 2);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, f.x + s * 32, f.y + 7, 7, 4);
    ctx.fillStyle = alpha(lighten(c.s6, 0.3), 0.42);
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(f.x, f.y + 8, 17, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (mood === 'sad') ctx.arc(f.x, f.y + 30, 15, 1.2 * Math.PI, 1.8 * Math.PI);
  else ctx.arc(f.x, f.y + 15, 14, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

// -- The energy hump an enzyme lowers ------------------------------------------------

/** y at a point along the hump, k = 0 (no pocket) .. 1 (the pocket lowers it). */
function humpY(box, k, u) {
  const peak = 1 - 0.66 * clamp01(k);
  return box.y + box.h - 20 - (box.h - 36) * peak * Math.sin(Math.PI * clamp01(u));
}

/**
 * The hump card: one curve whose peak the pocket pulls down, with the lowered
 * curve left behind dashed for comparison. No text inside, so the card is pure
 * apparatus and the scene's pill never fights the check for contrast.
 * o: { k, t, dim, box }
 */
export function drawHumpCard(ctx, c, o = {}) {
  const box = o.box || FIX.hump;
  const k = clamp01(o.k ?? 0);
  const col = o.dim ? mix(c.s5, c.bgDeep, 0.5) : (k > 0.5 ? c.good : c.bad);
  const x0 = box.x + 12, x1 = box.x + box.w - 12, base = box.y + box.h - 20;
  ctx.save();
  rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  const curve = (kk, dash) => {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const x = lerp(x0, x1, u), y = humpY(box, kk, u);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = alpha(c.good, dash ? 0.5 : 1);
    ctx.lineWidth = 3;
    ctx.setLineDash(dash ? [4, 5] : []);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.setLineDash([]);
  };
  // the filled ground under the curve itself
  ctx.beginPath();
  ctx.moveTo(x0, base);
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    ctx.lineTo(lerp(x0, x1, u), humpY(box, k, u));
  }
  ctx.lineTo(x1, base);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, col, 0.26);
  ctx.fill();
  // what the pocket would have left behind, dashed, for the comparison
  if (k < 0.98) curve(1, true);
  curve(k, false);
  // the carbon riding the hump, or over the top of it
  const px = (x0 + x1) / 2, py = humpY(box, k, 0.5);
  const ride = 0.5 + 0.5 * Math.sin((o.t || 0) * 2.2);
  ellipse(ctx, px, py - 8 - ride * 5, 7, 7);
  ctx.fillStyle = mix(col, c.bgDeep, 0.3);
  ctx.fill();
  ellipse(ctx, px, py - 11 - ride * 5, 7, 7);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
  return box;
}

// -- The model -------------------------------------------------------------------------

const DUR = { arrive: 1.0, judge: 0.6, bind: 0.7, split: 0.8, drop: 0.7, sit: 1.2, kick: 0.6, pass: 3.6 };
export const WAIT_S = DUR.pass;
export const FORMS = { nothing: 'nothing', six: 'unstable 6C', split: 'two 3C', oxygen: 'oxygen lost' };

/**
 * The one step, as a ledger of integers: carbons in the chain, pieces on the
 * plank, and what formed. It is a fixed sequence of bounded phases, so it always
 * ends, and it stops changing the moment it is idle.
 *
 * With the enzyme in, a carbon dioxide binds and the chain becomes six; the six
 * then sits in the cleft until the scene asks for the split, so the learner can
 * count it first. With the enzyme out, or with oxygen, nothing is formed and the
 * guest is lost.
 */
export class FixPocket {
  constructor(o = {}) {
    this.enzyme = o.enzyme !== false;
    this.guest = o.guest || 'co2';
    this.reset();
  }

  reset() {
    this.ph = 'idle';
    this.t = 0;
    this.p = 0;
    this.c = 5;              // carbons in the chain lying in the mouth
    this.pieces = 0;         // three-carbon pieces on the plank
    this.form = FORMS.nothing;
    this.wasted = 0;         // ATP spent cleaning up after oxygen
    this.entered = 0;        // carbons that have got onto the sugar
    this.passed = 0;         // guests that drifted past and were lost
    this.waited = 0;
    this.done = false;
    this.trips = 0;          // runs finished
  }

  /** Jump straight to a state, for a beat that has to render on its own. */
  set(o = {}) {
    this.reset();
    if (o.six) { this.c = 6; this.entered = 1; this.form = FORMS.six; }
    if (o.split) { this.c = 6; this.pieces = 2; this.entered = 1; this.form = FORMS.split; this.done = true; this.trips = 1; }
    if (o.lost) { this.passed = 1; this.waited = WAIT_S; this.done = true; this.trips = 1; }
    if (o.oxygen) { this.form = FORMS.oxygen; this.wasted = 1; this.passed = 1; this.done = true; this.trips = 1; }
    return this;
  }

  get busy() { return this.ph !== 'idle'; }
  get canAttach() { return !this.busy && !this.done && this.c === 5; }
  get canSplit() { return !this.busy && !this.done && this.enzyme && this.guest === 'co2' && this.c === 6; }
  /** The cleft stands open for a guest on its way in, or one being let out. */
  get mouthOpen() { return this.ph === 'arrive' || this.ph === 'judge' || this.ph === 'kick'; }

  attach() {
    if (!this.canAttach) return false;
    this.ph = 'arrive';
    this.t = 0;
    return true;
  }

  splitNow() {
    if (!this.canSplit) return false;
    this.ph = 'split';
    this.t = 0;
    return true;
  }

  step(d) {
    if (this.ph === 'pass') this.waited += d;
    if (this.ph === 'idle') return null;
    this.t += d;
    this.p = clamp01(this.t / DUR[this.ph]);
    if (this.t < DUR[this.ph]) return null;
    const ended = this.ph;
    this.t = 0;
    this.p = 0;
    this._land(ended);
    return ended;
  }

  _land(ph) {
    if (ph === 'arrive') { this.ph = 'judge'; return; }
    if (ph === 'judge') { this.ph = this.enzyme ? 'bind' : 'pass'; return; }
    if (ph === 'bind') {
      if (this.guest === 'co2') { this.c = 6; this.entered = 1; this.form = FORMS.six; this.ph = 'idle'; return; }
      this.ph = 'sit';
      return;
    }
    if (ph === 'split') { this.pieces = 2; this.form = FORMS.split; this.ph = 'drop'; return; }
    if (ph === 'drop') { this.done = true; this.trips = 1; this.ph = 'idle'; return; }
    if (ph === 'sit') { this.ph = 'kick'; return; }
    if (ph === 'kick') { this.form = FORMS.oxygen; this.wasted = 1; this.passed = 1; this.done = true; this.trips = 1; this.ph = 'idle'; return; }
    if (ph === 'pass') { this.passed += 1; this.done = true; this.trips = 1; this.ph = 'idle'; }
  }

  // -- what the frame shows ---------------------------------------------------------

  /** How wide the cleft is, 0 shut and 1 open for a guest. */
  open() { return this.mouthOpen ? 0.5 + 0.5 * outBack(this.p) : 0; }

  /** The guest in the air, on its way in, bonding, sitting in the mouth, or leaving. */
  guestAt(t) {
    const g = FIX.guest, a = FIX.air;
    if (this.ph === 'arrive') {
      const u = ease(this.p);
      return { x: lerp(a.x, g.x, u), y: g.y - 10 * Math.sin(u * Math.PI) };
    }
    if (this.ph === 'judge') return { x: g.x, y: g.y, squeeze: 1 - 0.12 * this.p };
    if (this.ph === 'bind') {
      // the carbon leaves its two oxygens and slides onto the end of the chain
      const u = easeOut(this.p);
      return { bond: u, cx: lerp(g.x, FIX.c6 + 45, u), cy: FIX.chain.y, ox: g.x, oy: g.y };
    }
    if (this.ph === 'sit') return { x: g.x, y: g.y + 4 * Math.sin(t * 9) * this.p, strain: 1 };
    if (this.ph === 'kick') {
      const u = ease(this.p);
      return { x: lerp(g.x, a.x, u), y: g.y - 26 * Math.sin(u * Math.PI), alpha: 1 - u * 0.8 };
    }
    if (this.ph === 'pass') {
      const u = this.p;
      return { x: lerp(a.x, FIX.past.x, u), y: g.y + 12 * Math.sin(u * Math.PI * 3) };
    }
    if (this.guest === 'o2' && this.form === FORMS.oxygen) return null;   // pushed out and gone
    if (!this.done) return { x: a.x - 16, y: a.y + 10 * Math.sin(t * 1.5), wait: 1 };
    return null;
  }

  /** The chain in the mouth, or the two pieces on their way down to the plank. */
  chain() {
    const y = FIX.chain.y;
    if (this.ph === 'split') {
      const sp = 26 * ease(this.p);
      return {
        left: { x: FIX.leftMid - sp, y, newAt: -1 },
        right: { x: FIX.rightMid + sp, y, newAt: 2 },
      };
    }
    if (this.ph === 'drop') {
      const u = easeOut(this.p);
      return {
        left: { x: lerp(FIX.leftMid, FIX.pieceX[0], u), y: lerp(y, FIX.plank.y - 8, u), newAt: -1 },
        right: { x: lerp(FIX.rightMid, FIX.pieceX[1], u), y: lerp(y, FIX.plank.y - 8, u), newAt: 2 },
      };
    }
    if (this.pieces > 0) return { empty: true };   // the six has gone; the mouth is bare
    if (this.c === 6) return { n: 6, newAt: 5, bend: 1.5 };
    return { n: 5, newAt: -1, bend: 0 };
  }
}

// -- Drawing the whole frame -----------------------------------------------------------

/**
 * Everything inside the frame, in the order the eye should read it: the wall,
 * the open space and its discs, the leaf's face, the cleft, the guest, the chain
 * in the mouth, the pieces on the plank, and the hump card. The scenes draw
 * their own chips and read-out strip on top.
 * o: { t, sun, plank, hump, humpBox, supplies, dim, face, faceMood, mood }
 */
export function drawPocketWorld(ctx, c, t, m, o = {}) {
  drawWall(ctx, c);
  drawLeaf(ctx, c, { dim: !!o.dim, t });
  if (o.sun) drawSunbeam(ctx, c, 250, 340, 120, 560, 0, 300, 1);
  if (o.grana !== false) drawGrana(ctx, c, t, !!o.dim);
  if (o.face !== false) drawLeafFace(ctx, c, t, o.faceMood || 'ok');

  if (m.enzyme) drawEnzyme(ctx, c, { t, open: m.open(), mood: o.mood, dim: o.dim });
  else drawEmptyPocket(ctx, c, t);

  if (o.hump != null) drawHumpCard(ctx, c, { t, k: o.hump, box: o.humpBox, dim: o.dim });

  if (o.supplies) {
    drawSupply(ctx, c, 110, 364, 'atp');
    drawSupply(ctx, c, 570, 364, 'nadph');
  }

  // the guest: drifting past behind the chain, everything else in front
  const g = m.guestAt(t);
  const behind = m.ph === 'pass';
  if (g && !behind) drawGuest(ctx, c, t, m.guest, g);

  // the acceptor chain in the mouth, or the two pieces on their way down
  const ch = m.chain();
  if (ch.left) {
    drawBentChain(ctx, c, ch.left.x, ch.left.y, 3, { bend: 2, newAt: ch.left.newAt });
    drawBentChain(ctx, c, ch.right.x, ch.right.y, 3, { bend: 2, newAt: ch.right.newAt });
  } else if (!ch.empty) {
    drawBentChain(ctx, c, ch.n === 6 ? FIX.c6 : FIX.c5, FIX.chain.y, ch.n, {
      bend: (ch.bend || 0) + (o.bend || 0), newAt: ch.newAt, tags: 2,
    });
  }
  if (g && behind) drawGuest(ctx, c, t, m.guest, g);

  // the plank, and the pieces that have landed on it. The right-hand one keeps
  // the carbon that came out of the air marked, so the score can point at it.
  if (o.plank !== false) {
    drawShelf(ctx, c, FIX.plank.x0, FIX.plank.x1, FIX.plank.y);
    if (m.pieces > 0 && m.ph !== 'drop') {
      for (let i = 0; i < m.pieces; i++) {
        drawBentChain(ctx, c, FIX.pieceX[i], FIX.plank.y - 8, 3, { bend: 2, tags: 1, newAt: i === 1 ? 2 : -1 });
      }
    }
  }
}

/** One guest, whichever gas it is, wherever the model says it is. */
function drawGuest(ctx, c, t, kind, g) {
  if (g.bond != null) {
    // the two oxygens drift off upward, the carbon slides onto the chain
    const u = g.bond;
    for (const s of [-1, 1]) {
      drawCarbon(ctx, c, g.ox + s * 13 - s * 6 * u, g.oy - 46 * u, 6, c.glass, { alpha: 1 - u * 0.85 });
    }
    drawCarbon(ctx, c, g.cx, g.cy, 6.6, c.accent, {});
    faceOn(ctx, c, g.cx, g.cy, 4, 'happy', t);
    return;
  }
  if (kind === 'o2') drawO2(ctx, c, g.x, g.y, g.squeeze || 1, { t, alpha: g.alpha, mood: g.strain ? 'strain' : 'happy' });
  else drawCO2(ctx, c, g.x, g.y, g.squeeze || 1, { t, alpha: g.alpha });
}

/** The induced fit: the cleft closes on the acceptor and the chain dips. */
export class Fit {
  constructor() { this.reset(); }
  reset() {
    this.ph = 'idle';
    this.t = 0;
    this.p = 0;
    this.held = false;
  }
  get busy() { return this.ph !== 'idle'; }
  /** How far the chain is bent, 0 straight and 1 fully taken up. */
  get bend() { return this.ph === 'fit' ? outBack(this.p) : (this.held ? 1 : 0); }
  run() {
    if (this.busy) return false;
    this.ph = 'fit';
    this.t = 0;
    this.p = 0;
    this.held = false;
    return true;
  }
  step(d) {
    if (this.ph === 'idle') return null;
    this.t += d;
    this.p = clamp01(this.t / 1.1);
    if (this.t < 1.1) return null;
    this.ph = 'idle';
    this.p = 0;
    this.held = true;
    return 'fit';
  }
}

export { drawStrip, drawAtpCoin, drawNadph, drawSupply, drawCO2 };
