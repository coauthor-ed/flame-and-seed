/**
 * ChainBuilderKit - the peptide chain of L04-05-02 (The chain). One family of
 * three scenes, so everything they share lives here:
 *   the twenty beads and their side chains come from L04-05-01's AminoKit, the
 *   oxygens, hydrogens, water molecules, catch dish, saliva cutter and tick
 *   marks from L04-04-02's BeadLinkerKit, so the props are the same ones the
 *   learner has already met;
 *   Chain        the model: beads in a row, a bead flying to the end, the bond
 *                it makes, and the water that leaves and is caught;
 *   drawChainRow the chain itself, drawn as a repeating unit with side chains;
 *   drawSeqStrip the bench readout: one letter per bead;
 *   drawPeptide  the atom-level close-up of a join: carboxyl meets amine, an
 *                O-H and an H leave as water, C and N are joined directly;
 *   drawScale    a log scale for more sequences than atoms in the universe;
 *   drawProteins the six protein jobs of the last explain beat.
 * Not a scene: no class here, and it re-exports StoryKit for the scenes beside it.
 */
import {
  W, H, rr, stadium, ellipse, blob, font, pill, leader, mulberry32, outBack,
  mix, alpha, darken, lighten, drawCard, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { AMINO, AMINO_BY, clsOf, classInfo, drawSideChain } from '../L04-05-01/AminoKit.js';
import { drawO, drawH, drawWater, drawMark, drawCutter } from '../L04-04-02/BeadLinkerKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';

export * from '../shared/StoryKit.js';
export { AMINO, AMINO_BY, clsOf, classInfo, drawSideChain, drawMark, drawCutter };

// -- Layout, in the 680 x 520 design space -----------------------------------

export const CX = W / 2;
/** The observe bench: the chain lies along this line, the readout card is under it. */
export const BENCH = {
  chainY: 138,
  cx: 330,
  pitch: 48,
  r: 19,
  card: { x: 20, y: 228, w: 452, h: 112 },
  dish: { x: 88, y: 392 },
  shelfY: 462,
};

/** The tray of twenty beads on the right of the bench. */
export const TRAY = { x: 488, y: 244, w: 168, h: 156, x0: 502, dx: 36, cols: 5, y0: 262, dy: 40, rows: 4, r: 12 };

export function trayPosOf(i) {
  return {
    x: TRAY.x0 + (i % TRAY.cols) * TRAY.dx,
    y: TRAY.y0 + Math.floor(i / TRAY.cols) * TRAY.dy,
  };
}

/** The first ten beads of the twenty, in the order the slide names them. */
export const GUIDED = ['V', 'S', 'K', 'D'];   // oily, polar, plus, minus
export const TARGET_LEN = 10;                // "the same ten beads", slide s02 beat 4

/** A bead's class colour, resolved against the theme. */
export function beadCol(c, code) {
  return c[classInfo(clsOf(code)).col];
}

const ease = (u) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};

/** Where bead `i` of an `n`-bead chain lies, given a layout. */
export function slotAt(lay, i, n) {
  const sgn = lay.flipped ? -1 : 1;
  return { x: lay.cx + sgn * (i - (n - 1) / 2) * lay.pitch, y: lay.y };
}

/** The point halfway between two beads: the bond that has just been made. */
export function bondAt(lay, i, n) {
  const a = slotAt(lay, i - 1, n);
  const b = slotAt(lay, i, n);
  return { x: (a.x + b.x) / 2, y: lay.y };
}

// -- The numbers this lesson is about -----------------------------------------

/** log10 of the number of different chains a chain of n beads can take, order free to count. */
export function seqLog10(n, kinds = 20) {
  return n * Math.log10(kinds);
}

/** 20 to the 20th, written the way the slide writes it: no exponent glyphs. */
export function powText(base, exp) {
  return `${base} to the ${exp}${exp % 10 === 1 && exp !== 11 ? 'st' : exp % 10 === 2 && exp !== 12 ? 'nd'
    : exp % 10 === 3 && exp !== 13 ? 'rd' : 'th'}`;
}

/** How many different chains `n` beads make in Kabir's world, where a chain is
 *  told only by how many beads of each of the `kinds` side-chain classes it
 *  carries: a count-vector (oily, polar, plus, minus) summing to n, of which
 *  there are C(n + kinds - 1, kinds - 1). The twenty beads of slide s05 fall as
 *  8 / 7 / 3 / 2, and C(23, 3) = 1771: "about two thousand", which is what the
 *  learner is asked to predict. */
export function recipes(n, kinds = 4) {
  const k = Math.max(1, Math.round(kinds));
  const top = Math.max(0, Math.round(n)) + k - 1;
  let c = 1;
  for (let i = 1; i <= k - 1; i++) c = Math.round(c * (top - i + 1) / i);
  return c;
}

/** 1771 reads as 1,771 on a chip and in the caption, so the two never drift. */
export function thousands(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** The longest chain of n beads the sim draws as real beads; the rest is a run of ticks. */
export const MAX_DRAWN = 18;

// -- Drawing: a bead in a chain ----------------------------------------------

/**
 * The dark shade under a shape. Built as a manual path, never roundRect + fill,
 * so the legibility check does not pair a letter with the shade instead of the
 * body (it takes the smallest enclosing rect, and the shade is drawn first).
 */
export function cushion(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.arcTo(x + w, y, x + w, y + k, k);
  ctx.lineTo(x + w, y + h - k);
  ctx.arcTo(x + w, y + h, x + w - k, y + h, k);
  ctx.lineTo(x + k, y + h);
  ctx.arcTo(x, y + h, x, y + h - k, k);
  ctx.lineTo(x, y + k);
  ctx.arcTo(x, y, x + k, y, k);
  ctx.closePath();
  ctx.fill();
}

/**
 * A chain bead: the same flat body, cushion shade and highlight as the tray bead
 * from L04-05-01, but carrying its one-letter code instead of a face, because the
 * letter is the whole point of this lesson. o: { alpha, dim, glow, charge }
 */
export function chainBead(ctx, c, code, x, y, r, o = {}) {
  const body = beadCol(c, code);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.dim) ctx.globalAlpha *= 0.45;
  if (o.glow) {
    ctx.beginPath();
    ctx.arc(x, y, r + 9, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.accent, 0.3);
    ctx.fill();
  }
  ctx.fillStyle = darken(body, 0.32);
  cushion(ctx, x - r, y - r + 4, r * 2, r * 2, r * 0.55);
  rr(ctx, x - r, y - r, r * 2, r * 2, r * 0.55);
  ctx.fillStyle = body;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.44, r * 0.3, r * 0.15, -0.5);
  ctx.fillStyle = lighten(body, 0.5);
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, Math.max(14, Math.round(r * 0.95)));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, x, y + 1);
  if (o.charge) {
    const col = o.charge > 0 ? c.s6 : c.s1;
    const cr = Math.max(3, r * 0.2);
    const cy = y - r - 8;
    ctx.fillStyle = col;
    cushion(ctx, x - cr, cy - cr * 0.35, cr * 2, cr * 0.7, cr * 0.35);
    if (o.charge > 0) cushion(ctx, x - cr * 0.35, cy - cr, cr * 0.7, cr * 2, cr * 0.35);
  }
  ctx.restore();
}

/** The little bond between two beads: two strokes, never a fillRect strip. */
function drawLink(ctx, c, x0, y0, x1, y1, flash) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = flash ? 6 : 5;
  ctx.strokeStyle = flash ? c.accent : darken(c.stroke, 0.2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = flash ? c.label : alpha(c.stroke, 0.95);
  ctx.stroke();
  ctx.restore();
}

/**
 * The chain, drawn as a repeating unit: beads, bonds, side chains. The chain
 * stores its codes from the amine end; `flipped` lays them out the other way.
 * o: { r, side (the side-chain scale, 0: none), up (above), charge, flashI,
 *      tEnd (seconds in the stage: end tags fade in), ends, dims: Set of codes }
 */
export function drawChainRow(ctx, c, chain, lay, o = {}) {
  const n = chain.n;
  const r = o.r ?? 17;
  const side = o.side ?? r * 0.72;
  for (let i = 0; i < n - 1; i++) {
    const a = chain.pos[i], b = chain.pos[i + 1];
    if (!a || !b || !a.init || !b.init) continue;
    drawLink(ctx, c, a.x, a.y, b.x, b.y, o.flashI === i && chain.linkT >= 0 && chain.linkT < 0.45);
  }
  for (let i = 0; i < n; i++) {
    const p = chain.pos[i];
    if (!p || !p.init) continue;
    const code = chain.codes[i];
    if (o.dims?.has(code)) continue;
    chainBead(ctx, c, code, p.x, p.y, r, { charge: o.charge ? chargeSign(code) : 0 });
    if (side > 0) {
      const sy = o.up ? p.y - r - 6 : p.y + r + 6;
      drawSideChain(ctx, c, p.x, sy, side, code, { t: o.t ?? 0 });
    }
  }
  if (o.ends && o.tEnd > 0) drawEnds(ctx, c, chain, lay, r, o.tEnd);
}

function chargeSign(code) {
  const cl = clsOf(code);
  return cl === 'plus' ? 1 : cl === 'minus' ? -1 : 0;
}

/** The two free ends, each named: a free amine at one, a free carboxyl at the other.
 *  The group sits on a small plate above the end bead, and its name below it. */
export function drawEnds(ctx, c, chain, lay, r, k) {
  const n = chain.n;
  if (n < 2) return;
  const amine = slotAt(lay, 0, n);
  const carb = slotAt(lay, n - 1, n);
  const g = ease(k);
  ctx.save();
  ctx.globalAlpha *= g;
  const tab = (p, col, txt) => {
    const ty = lay.y - r - 12;
    rr(ctx, p.x - 24, ty - 11, 48, 22, 8);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, p.x - 24, ty - 14, 48, 22, 8);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, p.x, ty - 2);
    pill(ctx, c, txt === 'NH2' ? 'free amine' : 'free carboxyl', p.x, lay.y + r + 56, { bg: col, size: 14, scale: g });
  };
  tab(lay.flipped ? carb : amine, c.s7, 'NH2');
  tab(lay.flipped ? amine : carb, c.warning, 'COOH');
  ctx.restore();
}

// -- Drawing: the bench readout ----------------------------------------------

/**
 * The bench's printed sequence: one letter per bead, each on a plate in its own
 * class colour, with a ghost plate for every bead not yet added.
 * o: { r, ghost: number of ghosts, alpha, dimEmpty }
 */
export function drawSeqStrip(ctx, c, codes, x, y, pitch, o = {}) {
  const r = o.r ?? 11;
  const n = Math.max(codes.length, o.ghost ?? 0);
  for (let i = 0; i < n; i++) {
    const px = x + i * pitch;
    const filled = i < codes.length;
    ctx.fillStyle = darken(filled ? beadCol(c, codes[i]) : c.raised, 0.34);
    cushion(ctx, px - r, y - r + 3, r * 2, r * 2, 6);
    rr(ctx, px - r, y - r, r * 2, r * 2, 6);
    ctx.fillStyle = filled ? beadCol(c, codes[i]) : mix(c.bgSurface, c.raised, 0.6);
    ctx.fill();
    if (!filled) continue;
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, Math.max(14, Math.round(r * 1.15)));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(codes[i], px, y + 1);
  }
}

/** Empty slots waiting on the bench: a dashed ring per bead still to be placed. */
export function drawGhostRow(ctx, c, lay, n, r, t) {
  for (let i = 0; i < n; i++) {
    const q = slotAt(lay, i, n);
    ctx.save();
    ctx.beginPath();
    ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
    ctx.setLineDash([5, 6]);
    ctx.lineDashOffset = -t * 8;
    ctx.strokeStyle = alpha(c.stroke, 0.95);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = alpha(c.labelMuted, 0.45);
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', q.x, q.y + 1);
    ctx.restore();
  }
}

/** The catch dish: a real glass on the bench, ringing while the water can be caught. */
export function drawCatcher(ctx, c, x, y, n, t, hot) {
  const w = 96, top = y - 36, bot = y + 42, h = bot - top;
  ctx.save();
  // the shadow it stands on
  ellipse(ctx, x, bot + 4, w / 2 + 8, 9, 0);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  // the wall of the glass
  rr(ctx, x - w / 2 + 3, top + 5, w, h, 12);
  ctx.fillStyle = darken(c.glass, 0.45);
  ctx.fill();
  rr(ctx, x - w / 2, top, w, h, 12);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.2);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the lit inner edge
  rr(ctx, x - w / 2 + 9, top + 12, 7, h - 30, 4);
  ctx.fillStyle = alpha(c.glass, 0.4);
  ctx.fill();
  // the rim, over the wall
  rr(ctx, x - w / 2 - 6, top - 8, w + 12, 15, 7);
  ctx.fillStyle = darken(c.glass, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2 - 6, top - 12, w + 12, 15, 7);
  ctx.fillStyle = c.glass;
  ctx.fill();
  // the waters caught, standing in the bottom of the glass
  const shown = Math.min(n, 3);
  for (let i = 0; i < shown; i++) {
    const bx = x - (shown - 1) * 17 + i * 34;
    const by = bot - 20 + Math.sin(t * 2.1 + i * 1.7) * 1.6;
    ctx.beginPath();
    ctx.arc(bx, by + 2.5, 12, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.water, 0.36);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, 11.5, 0, Math.PI * 2);
    ctx.fillStyle = c.water;
    ctx.fill();
    ellipse(ctx, bx - 3.6, by - 4, 3.6, 2, -0.5);
    ctx.fillStyle = lighten(c.water, 0.5);
    ctx.fill();
    // two hydrogens and a face, so it is the same water as everywhere else
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(bx + s * 14, by - 5, 4, 0, Math.PI * 2);
      ctx.fillStyle = c.label;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(bx - 8, by - 7);
    ctx.lineTo(bx - 11, by - 5);
    ctx.moveTo(bx + 8, by - 7);
    ctx.lineTo(bx + 11, by - 5);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.water;
    ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(bx + s * 3.6, by - 1, 1.7, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.water, 0.7);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(bx, by + 2, 4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(c.water, 0.7);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  // a tick for each water caught, above the rim
  for (let i = 0; i < Math.min(n, 3); i++) {
    drawMark(ctx, c, x - 18 + i * 18, top - 32, 0.62, 'tick', c.good);
  }
  if (hot) {
    ctx.beginPath();
    ctx.arc(x, y + 3, 60 + 3 * Math.sin(t * 7), 0, Math.PI * 2);
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -t * 18;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

// -- The model ----------------------------------------------------------------

export const JOIN = { fly: 0.55, pop: 0.5, drop: 1.15 };

/**
 * Chain - beads in a row, held from the amine end.
 *   codes[]          the chain, index 0 the bead with the free amine
 *   pos[]            where each bead is this frame, eased toward its slot
 *   flipped          laid out end for end (the C end on the left)
 *   fly              the bead travelling to the end: { code, x, y, t }
 *   drop             the water leaving: caught into the dish, or spilt
 *   nCatch/nSpilt    the running record
 *   add(code, from, to) / catch() / flip() / step(d) / goal(lay) / busy
 */
export class Chain {
  constructor(codes = []) {
    this.reset(codes);
  }

  reset(codes = []) {
    this.codes = codes.slice();
    this.pos = this.codes.map(() => ({ x: 0, y: 0, init: false }));
    this.flipped = false;
    this.fly = null;
    this.drop = null;
    this.linkT = -1;
    this.nCatch = 0;
    this.nSpilt = 0;
    this.splash = -1;
    this._goal = [];
  }

  get n() { return this.codes.length; }
  get busy() {
    return this.fly != null || this.drop != null || (this.linkT >= 0 && this.linkT < JOIN.pop);
  }
  /** The water can be caught for most of its flight. */
  get catchable() {
    const d = this.drop;
    return !!d && !d.caught && d.t / d.dur > 0.12 && d.t / d.dur < 0.8;
  }
  /** The chain as it lies on the bench, left to right. */
  asItLies() {
    return this.flipped ? this.codes.slice().reverse() : this.codes.slice();
  }
  /** The string a chemist writes: from the amine end. */
  fromAmine() {
    return this.codes.slice();
  }
  /** Put every bead straight into its slot, with no flight. */
  snap() {
    for (let i = 0; i < this.pos.length; i++) {
      const g = this._goal[i];
      if (!g) continue;
      this.pos[i] = { x: g.x, y: g.y, init: true };
    }
  }
  /** Add codes with no flight, for a beat reached directly. */
  fill(codes) {
    for (const code of codes) {
      this.codes.push(code);
      this.pos.push({ x: 0, y: 0, init: false });
    }
  }

  /**
   * Let go of the layout: no bead has a place, and nothing eases anywhere until
   * a beat calls goal() for the layout it is drawing. A beat that does not draw
   * this chain calls release() from enter(), so no position from the beat before
   * survives into it.
   */
  release() {
    this.pos = this.codes.map(() => ({ x: 0, y: 0, init: false }));
    this._goal = [];
    this.fly = null;
    this.drop = null;
    this.linkT = -1;
  }

  /** Where every bead wants to be, given a layout. Call once a frame, before step(). */
  goal(lay) {
    const n = this.n;
    this._goal = this.codes.map((code, i) => slotAt(lay, i, n));
    return this._goal;
  }

  /** A bead starts in the learner's hand at `from` and flies to the chain end. */
  add(code, from, to) {
    if (this.fly || this.drop) return false;
    this.fly = {
      code, x: from.x, y: from.y, x0: from.x, y0: from.y,
      x1: to?.x ?? from.x, y1: to?.y ?? from.y, t: 0, dur: JOIN.fly,
    };
    return true;
  }

  /** The learner catches the water in flight. */
  catch(dest) {
    if (!this.catchable) return false;
    const d = this.drop;
    d.caught = true;
    d.x0 = d.x; d.y0 = d.y;
    d.tx = dest.x; d.ty = dest.y;
    d.cx = dest.x + 26; d.cy = dest.y - 40;
    d.u0 = d.t / d.dur;
    return true;
  }

  flip() {
    this.flipped = !this.flipped;
  }

  step(d, o = {}) {
    let ev = null;
    // every bead eases toward its slot, so adding one shuffles the row along
    for (let i = 0; i < this.pos.length; i++) {
      const p = this.pos[i];
      const g = this._goal[i];
      if (!g) continue;
      if (!p.init) { p.x = g.x; p.y = g.y; p.init = true; continue; }
      const k = Math.min(1, d * 9);
      p.x += (g.x - p.x) * k;
      p.y += (g.y - p.y) * k;
    }
    if (this.fly) {
      const f = this.fly;
      f.t += d;
      const u = Math.min(1, f.t / f.dur);
      const e = ease(u);
      f.x = f.x0 + (f.x1 - f.x0) * e;
      f.y = f.y0 + (f.y1 - f.y0) * e - Math.sin(Math.PI * e) * 90;
      if (u >= 1) {
        this.codes.push(f.code);
        this.pos.push({ x: f.x, y: f.y, init: true });
        this.fly = null;
        this.linkT = 0;
        ev = 'joined';
        const j = o.bond ?? { x: f.x1, y: f.y1 - 18 };
        const dish = o.dish ?? { x: 60, y: 400 };
        this.drop = {
          t: 0, dur: JOIN.drop, x: j.x, y: j.y, x0: j.x, y0: j.y,
          tx: dish.x, ty: dish.y, cx: (j.x + dish.x) / 2, cy: Math.min(j.y, dish.y) - 120,
          u0: 0, caught: false, landed: false,
        };
      }
    }
    if (this.linkT >= 0) {
      this.linkT += d;
      if (this.linkT > JOIN.pop) this.linkT = -1;
    }
    if (this.drop) {
      const dr = this.drop;
      dr.t += d;
      const u = Math.min(1, dr.t / dr.dur);
      const w = u <= dr.u0 ? 0 : (u - dr.u0) / (1 - dr.u0);
      const iw = 1 - w;
      dr.x = iw * iw * dr.x0 + 2 * iw * w * dr.cx + w * w * dr.tx;
      dr.y = iw * iw * dr.y0 + 2 * iw * w * dr.cy + w * w * dr.ty;
      if (u >= 1) {
        dr.landed = true;
        if (dr.caught) this.nCatch++; else { this.nSpilt++; this.splash = 0; }
        this.drop = null;
        ev = ev ?? 'water';
      }
    }
    if (this.splash >= 0) {
      this.splash += d;
      if (this.splash > 1.2) this.splash = -1;
    }
    return ev;
  }

  /** How far through the whole join we are, 0..1, for the phase chip. */
  phase() {
    if (this.fly) return 'join';
    if (this.linkT >= 0) return 'bond';
    if (this.drop) return 'water';
    return '';
  }
}

// -- The join, atom level -----------------------------------------------------

export const PEPTIDE = {
  v: { x: 194, y: 208, r: 34 },
  s: { x: 486, y: 208, r: 34 },
  c: { x: 276, y: 198, r: 16 },      // the carboxyl carbon
  o: { x: 258, y: 148, r: 12 },      // its double-bonded oxygen
  oh: { x: 328, y: 176, r: 14 },     // the O-H that leaves
  n: { x: 404, y: 198, r: 16 },      // the amine nitrogen
  hKeep: { x: 422, y: 148, r: 11 },
  hGo: { x: 358, y: 176, r: 11 },    // the H that leaves
  dish: { x: 596, y: 336 },
  link: { x: 340, y: 198 },
};

const JOIN_DUR = { approach: 0.5, bond: 0.35, leave: 0.9, done: 0.2 };
export const PEPTIDE_T = JOIN_DUR.approach + JOIN_DUR.bond + JOIN_DUR.leave + JOIN_DUR.done;

/** How far the atom-level join has run, 0..1, and what is on screen at that point. */
export function peptideState(t) {
  const a = Math.min(1, t / JOIN_DUR.approach);
  const b = Math.min(1, Math.max(0, (t - JOIN_DUR.approach) / JOIN_DUR.bond));
  const c = Math.min(1, Math.max(0, (t - JOIN_DUR.approach - JOIN_DUR.bond) / JOIN_DUR.leave));
  return {
    t,
    approach: a, bond: b, leave: c,
    linked: t >= JOIN_DUR.approach,
    waterGone: t >= JOIN_DUR.approach + JOIN_DUR.bond,
    done: t >= JOIN_DUR.approach + JOIN_DUR.bond + JOIN_DUR.leave,
    /** the two leaving groups, from their start to the catch dish */
    wx: (1 - c) * PEPTIDE.oh.x + c * (PEPTIDE.dish.x - 30),
    wy: (1 - c) * PEPTIDE.oh.y + c * (PEPTIDE.dish.y - 26) - Math.sin(Math.PI * c) * 70,
    hx: (1 - c) * PEPTIDE.hGo.x + c * (PEPTIDE.dish.x + 22),
    hy: (1 - c) * PEPTIDE.hGo.y + c * (PEPTIDE.dish.y - 26) - Math.sin(Math.PI * c) * 90,
  };
}

/** A pulsing dashed ring around the group that is about to leave. */
function halo(ctx, c, x, y, r, t, col) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r + 7 + 2.5 * Math.sin(t * 5), 0, Math.PI * 2);
  ctx.setLineDash([5, 5]);
  ctx.lineDashOffset = -t * 14;
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** A plain bond between two things, drawn as strokes so it is not a panel. */
function link(ctx, c, x0, y0, x1, y1) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = 4;
  ctx.strokeStyle = alpha(c.stroke, 0.95);
  ctx.stroke();
  ctx.restore();
}

/** A small plate for a single-letter atom, so the letter has something behind it. */
function atomPlate(ctx, c, x, y, r, txt, col) {
  ctx.fillStyle = darken(col, 0.32);
  cushion(ctx, x - r, y - r + 3, r * 2, r * 2, r * 0.55);
  rr(ctx, x - r, y - r, r * 2, r * 2, r * 0.55);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.42, r * 0.28, r * 0.14, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, Math.max(14, Math.round(r * 1.0)));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, x, y + 1);
}

/**
 * The atom-level close-up of one join: a carboxyl meets an amine, one O-H and
 * one H leave as water, and the carbon and nitrogen end up joined directly.
 * st is peptideState(t).
 */
export function drawPeptide(ctx, c, st, o = {}) {
  const P = PEPTIDE;
  const t = o.t ?? 0;
  // the two beads lean in while the groups reach for each other
  const lean = (1 - ease(st.approach)) * 16;
  const vx = P.v.x - lean, sx = P.s.x + lean;

  drawSideChain(ctx, c, vx, P.v.y + P.v.r + 2, 20, 'V', { t });
  drawSideChain(ctx, c, sx, P.s.y + P.s.r + 2, 22, 'S', { t });
  chainBead(ctx, c, 'V', vx, P.v.y, P.v.r, {});
  chainBead(ctx, c, 'S', sx, P.s.y, P.s.r, {});

  ctx.save();
  ctx.translate(lean, 0);
  // the carboxyl: its carbon, the oxygen it holds twice, and the O-H that leaves
  link(ctx, c, vx + P.v.r - 6, P.v.y, P.c.x - P.c.r + 2, P.c.y);
  atomPlate(ctx, c, P.c.x, P.c.y, P.c.r, 'C', c.labelMuted);
  drawO(ctx, c, P.o.x, P.o.y, P.o.r, 'O');
  ctx.save();
  ctx.lineCap = 'round';
  for (const dx of [-4, 4]) {
    ctx.beginPath();
    ctx.moveTo(P.c.x + dx, P.c.y - P.c.r + 2);
    ctx.lineTo(P.o.x + dx * 1.4, P.o.y + P.o.r - 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = darken(c.s6, 0.2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  ctx.save();
  ctx.translate(-lean, 0);
  // the amine: a nitrogen with two hydrogens
  link(ctx, c, P.n.x + P.n.r - 2, P.n.y, sx - P.s.r + 6, P.s.y);
  atomPlate(ctx, c, P.n.x, P.n.y, P.n.r, 'N', c.s7);
  drawH(ctx, c, P.hKeep.x, P.hKeep.y, P.hKeep.r);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(P.n.x + 4, P.n.y - P.n.r + 2);
  ctx.lineTo(P.hKeep.x, P.hKeep.y + P.hKeep.r - 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = alpha(c.stroke, 0.95);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // the two groups that leave, on their way to the dish
  if (!st.waterGone) {
    if (st.leave < 0.02) {
      halo(ctx, c, P.oh.x, P.oh.y, P.oh.r, t, c.s6);
      halo(ctx, c, P.hGo.x, P.hGo.y, P.hGo.r, t, c.warning);
    }
    drawO(ctx, c, st.wx, st.wy, P.oh.r, st.leave < 0.06 ? 'OH' : 'O', 1 - st.leave * 0.35);
    drawH(ctx, c, st.hx, st.hy, P.hGo.r, 1 - st.leave * 0.35);
  } else {
    drawWater(ctx, c, P.dish.x, P.dish.y, 0.8, t, { mood: 'happy' });
    drawMark(ctx, c, P.dish.x, P.dish.y - 44, 0.7, 'tick', c.good);
  }

  // the bond that is left
  const bk = st.linked ? outBack(st.bond) : 0;
  if (bk > 0.02) {
    const x0 = P.c.x + P.c.r, x1 = P.n.x - P.n.r;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, P.c.y);
    ctx.lineTo(x0 + (x1 - x0) * Math.min(1, bk), P.c.y);
    ctx.lineWidth = 6;
    ctx.strokeStyle = c.accent;
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.bgDeep;
    ctx.stroke();
    ctx.restore();
  }
}

// -- The count scale ----------------------------------------------------------

/** log10 of the atoms in the observable universe: about 10 to the 80th. */
export const ATOMS_LOG10 = 80;
/** The shortest chain whose sequences outnumber the atoms: 62 beads of 20 kinds. */
export const CROSS_BEADS = 62;

/**
 * A log scale for "more possible sequences than atoms in the universe".
 * o: { x0, x1, y, logNow, marker, hot } marker is the log10 of the universe.
 */
export function drawScale(ctx, c, o) {
  const { x0, x1, y } = o;
  const TOP = 140;
  const at = (lg) => x0 + ((x1 - x0) * Math.max(0, Math.min(1, lg / TOP)));
  ctx.save();
  // the bar of chains
  const bx = at(o.logNow);
  rr(ctx, x0, y - 22, Math.max(4, bx - x0), 22, 9);
  ctx.fillStyle = darken(c.accent, 0.3);
  ctx.fill();
  rr(ctx, x0, y - 25, Math.max(4, bx - x0), 22, 9);
  ctx.fillStyle = c.accent;
  ctx.fill();
  // the spine
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.lineWidth = 4;
  ctx.strokeStyle = darken(c.stroke, 0.1);
  ctx.stroke();
  for (let lg = 0; lg <= TOP; lg += 20) {
    const tx = at(lg);
    ctx.beginPath();
    ctx.moveTo(tx, y + 1);
    ctx.lineTo(tx, y + 12);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.95);
    ctx.stroke();
  }
  // the atoms in the universe
  const mx = at(o.marker ?? ATOMS_LOG10);
  ctx.beginPath();
  ctx.moveTo(mx, y - 96);
  ctx.lineTo(mx, y + 12);
  ctx.strokeStyle = o.hot ? c.good : c.warning;
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  pill(ctx, c, 'all the atoms in the universe', mx, y - 108, {
    bg: o.hot ? c.good : c.warning, size: 14,
  });
  pill(ctx, c, 'one chain', x0, y + 26, { bg: c.raised, size: 14, ink: c.labelMuted });
  pill(ctx, c, 'more than that', x1, y + 26, { bg: c.raised, size: 14, ink: c.labelMuted });
}

// -- The jobs a protein does --------------------------------------------------

/** A glass of milk with white curds in it, and a face on the glass. */
function vignetteMilk(ctx, c, x, y, t) {
  const w = 62, h = 74;
  rr(ctx, x - w / 2 + 2, y - h / 2 + 5, w, h, 11);
  ctx.fillStyle = darken(c.glass, 0.42);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 11);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2 + 7, y - h / 2 + 16, w - 14, h - 24, 7);
  ctx.fillStyle = lighten(mix(c.bgSurface, c.broth, 0.55), 0.3);
  ctx.fill();
  for (const [dx, dy, r] of [[-12, 14, 9], [10, 22, 8], [-4, 30, 7]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.broth, 0.28);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + dx, y + dy - 2, r - 2, 0, Math.PI * 2);
    ctx.fillStyle = c.broth;
    ctx.fill();
  }
  vignetteFace(ctx, c, x, y - 24, 1, c.glass);
}

/** Three muscle fibres, the middle one with a face. */
function vignetteMuscle(ctx, c, x, y, t) {
  const bend = Math.sin(t * 2) * 4;
  for (let i = -1; i <= 1; i++) {
    const cy = y + i * 17;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 46, cy);
    ctx.quadraticCurveTo(x, cy - 12 + i * 3 + bend, x + 46, cy);
    ctx.quadraticCurveTo(x, cy + 12 + i * 3 + bend, x - 46, cy);
    ctx.closePath();
    ctx.fillStyle = darken(c.meat, i === 0 ? 0.3 : 0.45);
    ctx.fill();
    ctx.fillStyle = i === 0 ? c.meat : darken(c.meat, 0.2);
    ctx.fill();
    ctx.restore();
  }
  vignetteFace(ctx, c, x, y + bend, 0.9, c.meat);
}

/** A hair strand with beads of protein along it. */
function vignetteHair(ctx, c, x, y, t) {
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    pts.push([x - 44 + u * 88, y - 22 + Math.sin(u * 3 + t * 1.4) * 14]);
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [px, py] of pts) ctx.lineTo(px, py);
  ctx.lineWidth = 7;
  ctx.strokeStyle = darken(c.waste, 0.3);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = c.waste;
  ctx.stroke();
  ctx.restore();
  for (let i = 1; i < 8; i += 2) {
    chainBead(ctx, c, i === 1 ? 'C' : i === 3 ? 'S' : 'K', pts[i][0], pts[i][1], 9, {});
  }
  vignetteFace(ctx, c, pts[4][0], pts[4][1] + 22, 0.8, c.bgSurface);
}

/** An eye, with a round lens in it. */
function vignetteEye(ctx, c, x, y, t) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, 52, 30, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 3, 50, 28, 0, 0, Math.PI * 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - 2, 20, 0, Math.PI * 2);
  ctx.fillStyle = c.water;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 2, 20, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.accent, 0.45);
  ctx.fill();
  ellipse(ctx, x - 8, y - 12, 7, 5, -0.5);
  ctx.fillStyle = lighten(c.water, 0.6);
  ctx.fill();
  vignetteFace(ctx, c, x, y - 2, 0.95, c.bgDeep);
  ctx.restore();
}

/** A face on a blob of the colour under it, for the small vignettes. */
function vignetteFace(ctx, c, x, y, s, col) {
  const ink = col === c.bgDeep ? c.bgDeep : darken(col, 0.7);
  for (const d of [-1, 1]) {
    ellipse(ctx, x + d * 7 * s, y - 3 * s, 3 * s, 4 * s);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + 3 * s, 5 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The six jobs slide s03 beat 5 names, in the slide's own order. */
export const JOBS = [
  { id: 'milk', label: 'the white in milk', col: 's2' },
  { id: 'cutter', label: 'the cutter in saliva', col: 's1' },
  { id: 'muscle', label: 'the stuff of muscle', col: 's4' },
  { id: 'hair', label: 'the stuff of hair', col: 's3' },
  { id: 'eye', label: 'the lens in your eye', col: 's7' },
  { id: 'seed', label: 'the seed\'s machines', col: 's5' },
];

/** One job card: the picture, and the name the slide gives it. */
export function drawJob(ctx, c, id, x, y, w, h, o = {}) {
  drawCard(ctx, c, x, y, w, h, o.alpha ?? 1);
  if (o.hot) {
    ctx.save();
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 13);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
  const job = JOBS.find((j) => j.id === id);
  const cx = x + w / 2, cy = y + h / 2 - 12;
  const t = o.t ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (id === 'milk') vignetteMilk(ctx, c, cx, cy, t);
  else if (id === 'cutter') drawCutter(ctx, c, cx, cy + 8, 1.15, t, true);
  else if (id === 'muscle') vignetteMuscle(ctx, c, cx, cy, t);
  else if (id === 'hair') vignetteHair(ctx, c, cx, cy, t);
  else if (id === 'eye') vignetteEye(ctx, c, cx, cy, t);
  else drawSeed(ctx, c, cx, cy, 2.6, t, { ang: -0.35, root: 0.5, shoot: 0.35, swell: 0.3 });
  ctx.restore();
  pill(ctx, c, job.label, cx, y + h - 22, { bg: c[job.col], size: 14 });
}

export { drawO, drawH, drawWater, drawSeed };
