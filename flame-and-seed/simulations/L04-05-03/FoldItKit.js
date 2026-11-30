/**
 * FoldItKit - the folding bench of L04-05-03 (Fold-it). One shared family behind
 * three scenes: the puzzle the learner folds by hand, the explainer that replays
 * the four pulls one at a time, and Kabir's world where water does not squeeze oil.
 *
 *   GRID, drawTank    the flat grid of water cells. The Lens is honest about it:
 *                     a real chain folds in three dimensions.
 *   LEVELS            the three chains to fold, and the goal of each.
 *   ChainFold         the puzzle model: 90-degree tail folds, undo, the readouts,
 *                     the resolve moment, and the drawn chain.
 *   Wander            the what-if model: the same folds, driven downhill while
 *                     water squeezes the oily beads and blind when it does not.
 *   statsOf           what the grid can see: oily beads still in water, charges
 *                     paired, hydrogen bonds four beads along, a sulphur bridge.
 *   drawBeadCell      one bead: personality colour, a charge mark, a sulphur dot,
 *                     and the warm lump of an oily bead that has got inside.
 *   drawLink/bridge/pips/sequence/legend/helixMini/sheetMini/shapeThumb  parts.
 *
 * Not a scene: no class here exports a simulation. Re-exports StoryKit.
 */
import {
  W, H, alpha, mix, darken, lighten, rr, ellipse, font, pill, mulberry32, outBack,
  drawWall, drawShelf, drawCard, popAt, leader, sparkle,
} from '../shared/StoryKit.js';
import { drawBead, classInfo, clsOf, chargeOf } from '../L04-05-01/AminoKit.js';

export * from '../shared/StoryKit.js';

// -- The water tank -------------------------------------------------------------

/** The bench cell size, and the middle of the band the tank is centred in. */
export const CELL = 34;
export const BAND = { cx: 340, cy: 240 };

/** The tank grid for a chain of `n` beads: big enough to fold, small enough to fill. */
export function gridFor(cols, rows) {
  return { cols, rows, cell: CELL, x: BAND.cx - (cols * CELL) / 2, y: BAND.cy - (rows * CELL) / 2 };
}

/** The main bench tank: a 10 x 8 grid of water cells, 34 px each. */
export const GRID = gridFor(10, 8);

/** A tank anywhere on the canvas. g: { cols, rows, cell, x, y } with x, y the top-left of cell (0,0). */
export function tankOf(g) {
  return { x: g.x - 12, y: g.y - 12, w: g.cols * g.cell + 24, h: g.rows * g.cell + 24 };
}

/** Centre of grid cell (cx, cy) in canvas pixels. */
export function cellAt(g, cx, cy) {
  return { x: g.x + cx * g.cell + g.cell / 2, y: g.y + cy * g.cell + g.cell / 2 };
}

/** The grid cell a canvas point falls in, or null when it is outside. */
export function cellFrom(g, px, py) {
  const cx = Math.floor((px - g.x) / g.cell), cy = Math.floor((py - g.y) / g.cell);
  if (cx < 0 || cy < 0 || cx >= g.cols || cy >= g.rows) return null;
  return { cx, cy };
}

const WATER_IN = 0.22;

/** The water body colour: opaque, so anything drawn on it keeps its contrast. */
export function waterCol(c) { return mix(c.bgDeep, c.water, WATER_IN); }

/**
 * A glass tank of water on a grid, with the water molecules themselves drifting
 * through it: they are the thing doing the squeezing, so the tank is never a void.
 * o: { t, ripple, n } - n is how many molecules to draw.
 */
export function drawTank(ctx, c, g, o = {}) {
  const b = tankOf(g);
  const t = o.t ?? 0;
  ctx.save();
  // cushion
  rr(ctx, b.x + 3, b.y + 8, b.w, b.h, 14);
  ctx.fillStyle = darken(c.bgSurface, 0.5);
  ctx.fill();
  // glass
  rr(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.22);
  ctx.fill();
  // the water itself, with a lighter band near the surface so it is not a flat field
  rr(ctx, b.x + 8, b.y + 8, b.w - 16, b.h - 16, 10);
  ctx.fillStyle = waterCol(c);
  ctx.fill();
  rr(ctx, b.x + 12, b.y + 12, b.w - 24, (b.h - 24) * 0.3, 8);
  ctx.fillStyle = mix(waterCol(c), c.glass, 0.16);
  ctx.fill();
  // the grid: one soft dot per cell centre
  for (let cy = 0; cy < g.rows; cy++) {
    for (let cx = 0; cx < g.cols; cx++) {
      const p = cellAt(g, cx, cy);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.7, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.water, c.bgDeep, 0.6);
      ctx.fill();
    }
  }
  // a slow surface: two strokes riding on the top of the water
  ctx.strokeStyle = mix(c.water, c.bgDeep, 0.35);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const yy = b.y + 16 + i * 9 + Math.sin(t * 0.9 + i * 2 + (o.ripple ?? 0)) * 1.4;
    ctx.beginPath();
    for (let k = 0; k <= 10; k++) {
      const px = b.x + 12 + ((b.w - 24) * k) / 10;
      ctx.lineTo(px, yy + Math.sin(k * 0.9 + t * 1.6 + i) * 1.8);
    }
    ctx.stroke();
  }
  drawWaterMolecules(ctx, c, b, t, o);
  // the rim, last, so it sits on top
  rr(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, b.x + 8, b.y + 8, b.w - 16, b.h - 16, 10);
  ctx.strokeStyle = alpha(c.water, 0.4);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * Water molecules drifting on slow lissajous paths inside the tank box. One oxygen
 * with two hydrogens, a face, and a pale tint so the chain stays the loudest thing.
 */
export function drawWaterMolecules(ctx, c, b, t, o = {}) {
  const n = o.n ?? 9;
  const col = mix(c.water, c.glass, 0.35);
  const ink = darken(col, 0.6);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const ph = i * 1.7 + (o.ripple ?? 0);
    const u = 0.12 + 0.76 * (0.5 + 0.5 * Math.sin(ph * 1.3 + t * 0.42));
    const v = 0.14 + 0.72 * (0.5 + 0.5 * Math.cos(ph * 0.9 + t * 0.31 + 1.1));
    const x = b.x + 22 + (b.w - 44) * u;
    const y = b.y + 24 + (b.h - 48) * v;
    const r = 7 + (i % 3);
    const tilt = Math.sin(t * 0.6 + ph) * 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    // the two hydrogens
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * r * 0.95, -r * 0.5, r * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.35);
      ctx.fill();
    }
    // the oxygen, with a cushion and two eyes
    ctx.beginPath();
    ctx.arc(0, 2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * r * 0.32, -r * 0.05, 1.7, 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

// -- The three chains to fold ---------------------------------------------------

/**
 * A level. seq: one letter per bead. cols x rows is the tank it is folded in -
 * each one the smallest that the solver could still reach the goal in. want is
 * what the readouts must say. Every grid here was checked: the goal is
 * reachable by legal 90-degree folds, not hoped for.
 */
export const LEVELS = [
  {
    id: 'L1',
    seq: 'GTAVSQLNTCTS',
    cols: 8, rows: 6,
    name: 'twelve beads',
    goal: 'every oily bead inside',
    want: (s) => s.oilyOut === 0 && s.oilyTouch >= 2,
    done: 'folded: oily in, polar out',
  },
  {
    id: 'L2',
    seq: 'GTASQYVNCGTSKLIDQYNC',
    cols: 10, rows: 8,
    name: 'twenty beads, one plus, one minus',
    goal: 'oily in, and the plus meets the minus',
    want: (s) => s.oilyOut === 0 && s.oilyTouch >= 2 && s.pairs >= 1,
    done: 'folded: charges paired too',
  },
  {
    id: 'L3',
    // two cysteines, three residues apart, so a legal fold can bring their
    // sulphurs together: methionine carries sulphur but has no hydrogen on it
    seq: 'GTASYVQNLTCTGC',
    cols: 8, rows: 5,
    name: 'fourteen beads, two with sulphur',
    goal: 'bring the two sulphur beads together',
    // the staple is this chain's whole job, and the tank is too small to bury
    // every oily bead as well: no state reachable by legal folds does both, so
    // the goal asks for the bridge alone and the card colours only that row
    want: (s) => s.bridge >= 1,
    done: 'sulphur bridge: the fold is stapled',
  },
];

/** The chain the what-if world uses: sixteen beads, four oily, one of each charge. */
export const WANDER_SEQ = 'GKAVSQLNTCTD';

// -- The explainer: one chain, already folded, with all four pulls showing ------

/**
 * The chain the explain scene draws: twenty beads with four oily, one plus, one
 * minus, and the only two that carry sulphur, both of them cysteine. Cysteine and
 * isoleucine stand in for the beads they replaced, same class each time, so every
 * reading the card prints is unchanged.
 */
export const EXPLAIN_SEQ = 'GTSKDQAVSYILNCGTSQYC';

/**
 * Where that chain sits when it has folded, one cell per bead, in an 8 x 6 tank.
 * Drawn already folded: in this shape every oily bead is inside, the plus meets
 * the minus, a backbone tie runs four beads along, and the chain doubles back so
 * that its last bead sits directly under bead 13. The two cysteines are those two,
 * and the bridge staples that turn shut. The minus-one on x re-centres the shape
 * without changing a single neighbour.
 */
export const EXPLAIN_POSE = [
  [5, 0], [4, 0], [3, 0], [2, 0], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 2],
  [6, 2], [5, 2], [4, 2], [4, 3], [5, 3], [6, 3], [6, 4], [6, 5], [5, 5], [4, 4],
].map(([x, y]) => ({ x, y }));

/** The tank the explain scene uses. */
export const EXPLAIN_GRID = gridFor(8, 6);

// -- Personality on the grid ----------------------------------------------------

export function colKey(code) { return classInfo(clsOf(code)).col; }
export function beadCol(c, code) { return c[colKey(code)]; }
export function isOily(code) { return clsOf(code) === 'oily'; }
export function isSulphur(code) { return code === 'C' || code === 'M'; }

const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cellKey = (x, y) => x + ',' + y;

/** The straight-then-wrap start: row 0 left to right, then back along row 1. */
export function startCells(seq, cols) {
  const cells = [];
  let x = 0, y = 0, dir = 1, placed = 0;
  while (placed < seq.length) {
    const room = dir > 0 ? cols - x : x + 1;
    const take = Math.min(room, seq.length - placed);
    for (let i = 0; i < take; i++) cells.push({ x: x + dir * i, y });
    placed += take;
    x += dir * take;
    if (placed < seq.length) { y += 1; dir = -dir; }
  }
  return cells;
}

/**
 * Fold the chain at the bond between bead `hinge` and bead `hinge + 1`. One side
 * swings a quarter turn about the bond; the other stands still. `side` is 'tail'
 * (beads hinge+1 onwards move) or 'head' (beads up to hinge move). dir 1 is
 * clockwise on screen. Returns the new cells, or null when the swing would leave
 * the tank or run through the chain.
 */
export function foldAt(cells, hinge, dir, side, g) {
  if (hinge < 0 || hinge + 1 >= cells.length) return null;
  const lo = side === 'head' ? 0 : hinge + 1;
  const hi = side === 'head' ? hinge : cells.length - 1;
  const p = side === 'head' ? cells[hinge + 1] : cells[hinge];
  const out = [];
  const occ = new Set();
  for (let i = 0; i < cells.length; i++) {
    let nx, ny;
    if (i < lo || i > hi) { nx = cells[i].x; ny = cells[i].y; }
    else {
      const dx = cells[i].x - p.x, dy = cells[i].y - p.y;
      nx = p.x + (dir > 0 ? -dy : dy);
      ny = p.y + (dir > 0 ? dx : -dx);
      if (nx < 0 || ny < 0 || nx >= g.cols || ny >= g.rows) return null;
    }
    const k = cellKey(nx, ny);
    if (occ.has(k)) return null;
    occ.add(k);
    out.push({ x: nx, y: ny });
  }
  return out;
}

/** The tail from bead `pivot` onwards swings 90 degrees: the one-sided form. */
export function foldTail(cells, pivot, dir, g) {
  return foldAt(cells, pivot - 1, dir, 'tail', g);
}

/**
 * Everything the flat grid can see. All of it is a stand-in: on a real fold the
 * beads are three-dimensional neighbours, on here they are grid neighbours.
 */
export function statsOf(cells, seq) {
  const n = cells.length;
  const occ = new Set(cells.map((p) => cellKey(p.x, p.y)));
  const idx = new Map(cells.map((p, i) => [cellKey(p.x, p.y), i]));
  const s = {
    oilyOut: 0, oilyTouch: 0, oilyTotal: 0, buried: 0, hbonds: 0, charges: 0, bridge: 0,
    wet: [], hb: [], pairs: [], link: [],
  };
  void occ;
  for (let i = 0; i < n; i++) {
    const p = cells[i];
    let touchesWater = false, touchesOily = false;
    for (const [dx, dy] of NB) {
      const j = idx.get(cellKey(p.x + dx, p.y + dy));
      if (j == null) touchesWater = true;
      else if (isOily(seq[j])) touchesOily = true;
    }
    if (isOily(seq[i])) {
      s.oilyTotal++;
      if (touchesWater) { s.oilyOut++; s.wet.push(i); }
      if (touchesOily) s.oilyTouch++;
    } else if (!touchesWater) s.buried++;
  }
  for (let i = 0; i < n; i++) {
    for (const [dx, dy] of NB) {
      const j = idx.get(cellKey(cells[i].x + dx, cells[i].y + dy));
      if (j == null || j <= i) continue;
      if (j - i === 4) { s.hbonds++; s.hb.push([i, j]); }
      const ci = clsOf(seq[i]), cj = clsOf(seq[j]);
      if ((ci === 'plus' && cj === 'minus') || (ci === 'minus' && cj === 'plus')) {
        s.charges++; s.pairs.push([i, j]);
      }
      // a sulphur bridge is cysteine with cysteine: only cysteine carries a
      // sulphur-hydrogen, and it takes another one's to make the link
      if (seq[i] === 'C' && seq[j] === 'C') {
        s.bridge++; s.link.push([i, j]);
      }
    }
  }
  void occ;
  return s;
}

/** The sim's own score, standing in for free energy. A lower number is a better fold. */
export function scoreOf(cells, seq) {
  const s = statsOf(cells, seq);
  return 2.0 * s.oilyOut + 0.8 * s.buried + 1.2 * (s.charges ? 0 : 1) + 1.2 * (s.bridge ? 0 : 1)
    - 0.5 * s.oilyTouch - 0.2 * Math.min(s.hbonds, 8);
}

/** A gauge: a track with a fill, and the reading printed inside it. o: { col, text } */
export function drawScoreBar(ctx, c, x, y, w, h, frac, o = {}) {
  const k = Math.max(0, Math.min(1, frac));
  const col = o.col ?? c.accent;
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.25);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.3);
  ctx.fill();
  if (k > 0.01) {
    const fw = Math.max(h, w * k);
    rr(ctx, x, y, fw, h, h / 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    rr(ctx, x, y - 2, fw, h, h / 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  void o;
}

// -- The puzzle model -------------------------------------------------------------

const FOLD_S = 0.30;
const BLOCK_S = 0.85;
const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2);

/** Beads lo..hi turned about cell p by `dir` quarters of a turn, scaled by k (0..1 mid-swing). */
function rotated(cells, lo, hi, p, dir, k) {
  const th = dir * (Math.PI / 2) * k;
  const cs = Math.cos(th), sn = Math.sin(th);
  return cells.map((cell, i) => {
    if (i < lo || i > hi) return cell;
    const dx = cell.x - p.x, dy = cell.y - p.y;
    return { x: p.x + dx * cs - dy * sn, y: p.y + dx * sn + dy * cs };
  });
}

/**
 * The fold-it bench. The learner picks a hinge bond and swings the tail; every
 * fold is one move, undo takes it back, and the readouts update as the chain lands.
 */
export class ChainFold {
  constructor(level, g) {
    this.level = level;
    this.g = g;
    this.reset();
  }

  reset() {
    this.cells = startCells(this.level.seq, this.g.cols);
    this.hinge = Math.min(3, this.cells.length - 2);
    this.side = 'tail';
    this.anim = null;
    this.history = [];
    this.blockT = 0;
    this.ghost = null;
    this.best = null;
    this.solvedAt = -1;
    this.solvedT = 0;
  }

  /** Folds on the book right now: the move count the learner is trying to keep small. */
  get moves() { return this.history.length; }

  get n() { return this.cells.length; }

  /** The live readout. Held still while the chain is swinging, then it lands. */
  get stats() { return this._stats ?? (this._stats = statsOf(this.cells, this.level.seq)); }

  get solved() { return this.level.want(this.stats); }

  get moving() { return !!this.anim || this.blockT > 0; }

  /** The indices that swing for the current hinge and side. */
  _span(side = this.side) {
    return side === 'head' ? [0, this.hinge] : [this.hinge + 1, this.n - 1];
  }

  _pivot(side = this.side) {
    return side === 'head' ? this.cells[this.hinge + 1] : this.cells[this.hinge];
  }

  /** Swing the chosen side about the chosen bond. 'ok', 'blocked' or 'busy'. */
  tryFold(dir) {
    if (this.anim) return 'busy';
    const next = foldAt(this.cells, this.hinge, dir, this.side, this.g);
    const [lo, hi] = this._span();
    const p = this._pivot();
    if (!next) {
      this.blockT = BLOCK_S;
      this.ghost = { lo, hi, p, dir, u: 0 };
      return 'blocked';
    }
    this.anim = { from: this.cells.slice(), lo, hi, p, dir, u: 0 };
    this.ghost = null;
    return 'ok';
  }

  /** Take back the last fold. Returns true when one was taken back. */
  undo() {
    if (this.anim || !this.history.length) return false;
    this.cells = this.history.pop();
    this._stats = null;
    this.blockT = 0;
    this.ghost = null;
    return true;
  }

  /** Advance the swing. Returns 'landed' the moment a fold finishes. */
  advance(d) {
    let landed = null;
    if (this.anim) {
      this.anim.u = Math.min(1, this.anim.u + d / FOLD_S);
      if (this.anim.u >= 1) {
        const { from, lo, hi, p, dir } = this.anim;
        this.cells = rotated(from, lo, hi, p, dir, 1);
        this.history.push(from);
        this.anim = null;
        this._stats = null;
        landed = 'landed';
      }
    }
    if (this.ghost) this.ghost.u = Math.min(1, this.ghost.u + d / BLOCK_S);
    if (this.blockT > 0) this.blockT = Math.max(0, this.blockT - d);
    if (this.blockT === 0) this.ghost = null;
    if (landed && this.solvedAt < 0 && this.solved) {
      this.solvedAt = 0;
      this.solvedT = 0;
      if (this.best == null || this.moves < this.best) this.best = this.moves;
    }
    if (this.solvedAt >= 0) this.solvedT += d;
    return landed;
  }

  /** Where every bead is right now, mid-swing included. */
  drawn() {
    if (!this.anim) return this.cells;
    const { from, lo, hi, p, dir, u } = this.anim;
    return rotated(from, lo, hi, p, dir, easeInOut(u));
  }

  // -- drawing ----------------------------------------------------------------

  /** The chain inside a tank: see drawChain, which this shares with the other scenes. */
  draw(ctx, c, g, o = {}) {
    drawChain(ctx, c, g, this.drawn(), this.level.seq, o);
  }

  drawSweep(ctx, c, g) { drawSweep(ctx, c, g, this.anim); }

  drawGhost(ctx, c, g) { drawGhost(ctx, c, g, this.cells, this.ghost); }
}

/**
 * A chain of beads in a tank. Order: the warm lump of the oily core, the backbone
 * rope, the links the flat grid can see, the squeeze arrows, the beads.
 * o: { t, hinge, showLinks, alpha, glow, only }
 */
export function drawChain(ctx, c, g, cells, seq, o = {}) {
    const r = g.cell * 0.4;
    const pts = cells.map((cell) => cellAt(g, cell.x, cell.y));
    const st = statsOf(cells, seq);
    const t = o.t ?? 0;
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    if (o.dim) ctx.globalAlpha *= 0.55;
    // gather 0 -> 1: the oily beads start out in the water and are squeezed in
    if (o.gather != null && o.gather < 1) {
      const k = (1 - o.gather) * g.cell * 1.7;
      const oily = cells.map((_, i) => (isOily(seq[i]) ? pts[i] : null)).filter(Boolean);
      if (oily.length) {
        const mx = oily.reduce((a, p) => a + p.x, 0) / oily.length;
        const my = oily.reduce((a, p) => a + p.y, 0) / oily.length;
        for (let i = 0; i < pts.length; i++) {
          if (!isOily(seq[i])) continue;
          const dx = pts[i].x - mx, dy = pts[i].y - my;
          const d = Math.hypot(dx, dy) || 1;
          pts[i] = { x: pts[i].x + (dx / d) * k, y: pts[i].y + (dy / d) * k };
        }
      }
    }

    // the lump of oily beads that have got themselves inside: one warm body
    const inside = cells.map((cell, i) => (isOily(seq[i]) && !st.wet.includes(i) ? pts[i] : null)).filter(Boolean);
    if (inside.length > 1) {
      const mx = inside.reduce((a, p) => a + p.x, 0) / inside.length;
      const my = inside.reduce((a, p) => a + p.y, 0) / inside.length;
      const rr0 = r * 1.55 * (0.85 + 0.15 * Math.min(1, inside.length / 3));
      ctx.beginPath();
      ctx.arc(mx + 3, my + 5, rr0, 0, Math.PI * 2);
      ctx.fillStyle = darken(mix(c.bgDeep, c.s2, 0.5), 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(mx, my, rr0, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.s2, 0.42);
      ctx.fill();
    }

    // the backbone: a rope from bead to bead
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const rw = g.cell * 0.235;
    for (const pass of [{ w: rw, col: darken(c.bgDeep, 0.2) }, { w: rw * 0.62, col: mix(c.bgSurface, c.labelMuted, 0.5) }]) {
      ctx.strokeStyle = pass.col;
      ctx.lineWidth = pass.w;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    // hydrogen bonds: beads four along that the fold has brought side by side
    if (o.showLinks !== false) {
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      for (const [i, j] of st.hb) {
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[j].x, pts[j].y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      // paired charges
      ctx.strokeStyle = c.s5;
      ctx.lineWidth = 3;
      for (const [i, j] of st.pairs) {
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[j].x, pts[j].y);
        ctx.stroke();
      }
      // the sulphur bridge: a real link across the fold
      for (const [i, j] of st.link) {
        const a = pts[i], b = pts[j];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = darken(c.warning, 0.4);
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }

    // the water presses in on every oily bead that is still out in it
    const occ = new Set(cells.map((p2) => cellKey(p2.x, p2.y)));
    for (const i of st.wet) drawSqueeze(ctx, c, pts[i], r, cells[i], g, occ, t);

    for (let i = 0; i < cells.length; i++) {
      const hidden = isOily(seq[i]) && !st.wet.includes(i);
      if (o.simple) {
        // too small for a face: the bead is its colour, and that is all it needs to be
        const col = beadCol(c, seq[i]);
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y + 2, r * 0.62, 0, Math.PI * 2);
        ctx.fillStyle = darken(col, 0.35);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, r * 0.62, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        if (hidden) {
          ctx.beginPath();
          ctx.arc(pts[i].x, pts[i].y, r * 0.86, 0, Math.PI * 2);
          ctx.strokeStyle = mix(c.bgDeep, c.s2, 0.5);
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        continue;
      }
      const isHinge = o.hinge === i;
      drawBeadCell(ctx, c, pts[i].x, pts[i].y, r, seq[i], {
        t, ph: i * 0.8, hidden, face: hidden ? 'happy' : isOily(seq[i]) ? 'squint' : 'happy',
      });
      if (isHinge) drawHingeRing(ctx, c, pts[i].x, pts[i].y, r + 6, t);
    }
    ctx.restore();
}

/** One bead on the grid: personality colour, charge mark, sulphur dot, face. */
export function drawBeadCell(ctx, c, x, y, r, code, o = {}) {
  drawBead(ctx, c, x, y, r, {
    t: o.t ?? 0, ph: o.ph ?? 0, col: c[colKey(code)], flap: 1, bob: !!o.bob,
    charge: chargeOf(code), face: o.face ?? 'happy', alpha: o.alpha,
  });
  if (isSulphur(code)) {
    // the two beads that carry sulphur, marked the way the lesson marked them
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y - r - 5, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.warning, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - r - 6.5, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.restore();
  }
}

/** The quarter the swinging side is about to sweep through, while a fold is in flight. */
export function drawSweep(ctx, c, g, anim) {
  if (!anim) return;
  const { from, lo, hi, p, dir, u } = anim;
  const pc = cellAt(g, p.x, p.y);
  let reach = 0;
  for (let i = lo; i <= hi; i++) {
    const q = cellAt(g, from[i].x, from[i].y);
    reach = Math.max(reach, Math.hypot(q.x - pc.x, q.y - pc.y));
  }
  if (reach < 1) return;
  const a0 = Math.atan2(from[lo].y - p.y, from[lo].x - p.x) - (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
  ctx.save();
  ctx.globalAlpha *= 0.55 * (1 - u);
  ctx.beginPath();
  ctx.moveTo(pc.x, pc.y);
  ctx.arc(pc.x, pc.y, reach, a0, a0 + (dir > 0 ? Math.PI / 2 : -Math.PI / 2), dir < 0);
  ctx.closePath();
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.restore();
}

/** The red ghost of a swing that would not fit: where the beads would have landed. */
export function drawGhost(ctx, c, g, cells, ghost) {
  if (!ghost) return;
  const { lo, hi, p, dir, u } = ghost;
  const to = rotated(cells, lo, hi, p, dir, 1);
  const a = 0.55 * (1 - u);
  const r = g.cell * 0.34;
  ctx.save();
  ctx.globalAlpha *= a;
  for (let i = lo; i <= hi; i++) {
    const q = cellAt(g, to[i].x, to[i].y);
    if (q.x < g.x || q.y < g.y || q.x > g.x + g.cols * g.cell || q.y > g.y + g.rows * g.cell) continue;
    rr(ctx, q.x - r, q.y - r, r * 2, r * 2, 6);
    ctx.fillStyle = mix(c.bgSurface, c.bad, 0.5);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Two arrows coming in out of the water onto an oily bead that is still exposed:
 * the biggest push in the whole lesson, and the one that happens first.
 */
export function drawSqueeze(ctx, c, p, r, cell, g, occ, t) {
  const outs = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = cell.x + dx, ny = cell.y + dy;
    const inside = nx >= 0 && ny >= 0 && nx < g.cols && ny < g.rows;
    if (inside && occ.has(cellKey(nx, ny))) continue;
    outs.push([dx, dy]);
    if (outs.length === 2) break;
  }
  ctx.save();
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  const beat = 0.5 + 0.5 * Math.sin(t * 4);
  for (const [dx, dy] of outs) {
    const len = (r + 7) * (0.8 + 0.2 * beat);
    const ax = p.x + dx * len, ay = p.y + dy * len;
    const bx = p.x + dx * (r + 1), by = p.y + dy * (r + 1);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    // the head of the arrow
    const hx = bx - dx * 6, hy = by - dy * 6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(hx - dy * 4, hy + dx * 4);
    ctx.moveTo(bx, by);
    ctx.lineTo(hx + dy * 4, hy - dx * 4);
    ctx.stroke();
  }
  ctx.restore();
}

/** The hinge: a ring and four ticks on the bond the next fold will turn about. */
export function drawHingeRing(ctx, c, x, y, r, t) {
  const pulse = 1 + 0.04 * Math.sin(t * 4);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = darken(c.accent, 0.3);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2) + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r * pulse - 4), y + Math.sin(a) * (r * pulse - 4));
    ctx.lineTo(x + Math.cos(a) * (r * pulse + 4), y + Math.sin(a) * (r * pulse + 4));
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

// -- Kabir's world: the same folds, with and without the water -----------------

// one turn is a wait and then the swing itself, so the run length counts both
const MOVE_S = { on: 0.26, off: 0.16 };
const STEP_S = { on: 0.20, off: 0.07 };
const ON_HOLD = 0.8;
const OFF_LIMIT = 6.0;
// low enough that a charge pair sticks more often than it comes apart, high
// enough that the walk is still a walk: checked over 30 seeds, nothing collapses
const OFF_TEMP = 0.4;

/**
 * The folding pathway of the what-if's water-on world, on WANDER_SEQ: nine legal
 * quarter turns that take the straight chain to the fold. Found by breadth-first
 * search over every legal fold, so it is the shortest way there, not a plausible
 * one. With water on, every copy replays exactly this, which is why every copy
 * ends in the same shape: the same sequence always takes the same road.
 */
export const WANDER_PATH = [
  { h: 4, dir: 1, side: 'tail' }, { h: 6, dir: -1, side: 'tail' }, { h: 8, dir: 1, side: 'tail' },
  { h: 4, dir: -1, side: 'head' }, { h: 0, dir: 1, side: 'head' }, { h: 1, dir: 1, side: 'head' },
  { h: 7, dir: 1, side: 'tail' }, { h: 7, dir: -1, side: 'head' }, { h: 9, dir: 1, side: 'tail' },
];

/** The score the folds climb down. Water is the only thing that makes oily count. */
export function energyOf(cells, seq, water) {
  const s = statsOf(cells, seq);
  return -1.0 * s.charges - 0.5 * s.hbonds - (water ? 1.0 * s.oilyOut : 0);
}

/**
 * One chain in Kabir's world. Water on, it walks the pathway above and snaps into
 * one shape. Water off, nothing makes the oily beads want to gather, so it wanders:
 * a charge or two pair, the odd tie flickers, and it stops wherever it lands.
 */
export class Wander {
  constructor(o = {}) {
    this.seq = o.seq ?? WANDER_SEQ;
    this.cols = o.cols ?? 8;
    this.rows = o.rows ?? 6;
    this.water = o.water !== false;
    this.seedBase = o.seed ?? 1;
    this.reset();
  }

  reset() {
    this.cells = startCells(this.seq, this.cols);
    this.g = { cols: this.cols, rows: this.rows };
    this.rnd = mulberry32(this.water ? 20260926 : this.seedBase * 7919 + 13);
    this.acc = 0;
    this.t = 0;
    this.step = 0;
    this.running = false;
    this.done = false;
    this.anim = null;
  }

  start() { this.running = true; this.done = false; this.t = 0; this.acc = 0; }

  get stepS() { return this.water ? STEP_S.on : STEP_S.off; }

  get limit() { return this.water ? WANDER_PATH.length * (this.stepS + MOVE_S.on) + ON_HOLD : OFF_LIMIT; }

  get busy() { return this.running && !this.done; }

  /** 0..1 along the run, for the little rail under each tank. */
  get progress() { return Math.max(0, Math.min(1, this.t / this.limit)); }

  /** Water on: the next turn of the pathway. Water off: any turn at all. */
  _next() {
    if (this.water) {
      if (this.step >= WANDER_PATH.length) return false;
      const m = WANDER_PATH[this.step++];
      this._swing(m.h, m.dir, m.side);
      return true;
    }
    const opts = [];
    for (let p = 0; p < this.cells.length - 1; p++) {
      for (const dir of [1, -1]) {
        for (const side of ['tail', 'head']) {
          const nc = foldAt(this.cells, p, dir, side, this.g);
          if (nc) opts.push({ p, dir, side, nc, e: energyOf(nc, this.seq, false) });
        }
      }
    }
    if (!opts.length) return false;
    const here = energyOf(this.cells, this.seq, false);
    const pick = opts[Math.floor(this.rnd() * opts.length)];
    if (pick.e - here > 0 && this.rnd() > Math.exp(-(pick.e - here) / OFF_TEMP)) return false;
    this._swing(pick.p, pick.dir, pick.side, pick.nc);
    return true;
  }

  _swing(h, dir, side, to) {
    const lo = side === 'head' ? 0 : h + 1;
    const hi = side === 'head' ? h : this.cells.length - 1;
    const p = side === 'head' ? this.cells[h + 1] : this.cells[h];
    this.anim = {
      from: this.cells.slice(), lo, hi, p, dir, u: 0,
      to: to ?? foldAt(this.cells, h, dir, side, this.g),
    };
  }

  advance(d) {
    if (!this.running || this.done) return;
    this.t += d;
    if (this.anim) {
      this.anim.u = Math.min(1, this.anim.u + d / (this.water ? MOVE_S.on : MOVE_S.off));
      if (this.anim.u >= 1) {
        this.cells = this.anim.to ?? this.cells;
        this.anim = null;
      }
    }
    if (!this.anim) {
      this.acc += d;
      let guard = 0;
      while (this.acc >= this.stepS && guard++ < 6) {
        this.acc -= this.stepS;
        if (!this._next()) { this.acc = 0; break; }
      }
    }
    if (this.t >= this.limit) { this.done = true; this.running = false; }
  }

  get stats() { return statsOf(this.cells, this.seq); }

  /** Where every bead is right now, mid-swing included. */
  drawn() {
    if (!this.anim) return this.cells;
    const a = this.anim;
    return rotated(a.from, a.lo, a.hi, a.p, a.dir, easeInOut(a.u));
  }

  draw(ctx, c, g, o = {}) {
    drawChain(ctx, c, g, this.drawn(), this.seq, {
      t: o.t, showLinks: false, simple: !!o.simple, alpha: o.alpha,
    });
  }
}

// -- Small parts ----------------------------------------------------------------

/** A dashed tie between two beads, with a dot at each end. */
export function drawLink(ctx, c, a, b, col, dash = [5, 4], w = 2) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const p of [a, b]) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

/** n pips in a row, filled up to `done`. */
export function drawPips(ctx, c, x, y, n, done, col) {
  const w = 16, gap = 6;
  const total = n * w + (n - 1) * gap;
  let px = x - total / 2;
  for (let i = 0; i < n; i++) {
    rr(ctx, px, y - 5, w, 14, 7);
    ctx.fillStyle = i < done ? darken(col, 0.35) : darken(c.bgSurface, 0.25);
    ctx.fill();
    rr(ctx, px, y - 7, w, 14, 7);
    ctx.fillStyle = i < done ? col : mix(c.bgSurface, c.stroke, 0.55);
    ctx.fill();
    px += w + gap;
  }
}

/**
 * A pill with a drawn tick on its right. The tick is a stroke, not the U+2713
 * character: that code point lives in the dingbats block, and a font stack with
 * no glyph for it renders an empty box, so the "all in" verdict would ride on
 * colour alone. `mark` false draws the pill with no tick.
 *
 * The pill is built here rather than by `pill()` because it needs extra room on
 * the right for the mark, and `pill()` centres its text in a fixed-width shape.
 */
export function tickPill(ctx, c, text, x, y, o = {}, mark = true) {
  const size = o.size ?? 15;
  const pad = mark ? 22 : 0;              // room for the tick on the right
  ctx.save();
  ctx.font = font(c, 800, size);
  const tw = ctx.measureText(text).width;
  const h = size + 13;
  const w = tw + 24 + pad;
  const x0 = x - w / 2, y0 = y - h / 2;
  ctx.globalAlpha *= o.alpha ?? 1;
  rr(ctx, x0, y0 + 3, w, h, h / 2);
  ctx.fillStyle = darken(o.bg ?? c.accent, 0.35);
  ctx.fill();
  rr(ctx, x0, y0, w, h, h / 2);
  ctx.fillStyle = o.bg ?? c.accent;
  ctx.fill();
  if (mark) {
    ctx.strokeStyle = o.ink ?? c.bgDeep;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const tx = x0 + w - 15, ty = y + 1;
    ctx.beginPath();
    ctx.moveTo(tx - 4.5, ty);
    ctx.lineTo(tx - 1, ty + 4);
    ctx.lineTo(tx + 5, ty - 4.5);
    ctx.stroke();
  }
  ctx.fillStyle = o.ink ?? c.bgDeep;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + 12, y + 1);
  ctx.restore();
  return { x0, y0, w, h };
}

/** The sequence: one small block per bead, in its personality colour. */
export function drawSequence(ctx, c, x, y, seq, perRow, size = 12) {
  const gap = 3;
  for (let i = 0; i < seq.length; i++) {
    const bx = x + (i % perRow) * (size + gap);
    const by = y + Math.floor(i / perRow) * (size + gap);
    rr(ctx, bx, by + 2, size, size, 3);
    ctx.fillStyle = darken(c[colKey(seq[i])], 0.3);
    ctx.fill();
    rr(ctx, bx, by, size, size, 3);
    ctx.fillStyle = c[colKey(seq[i])];
    ctx.fill();
  }
  return Math.ceil(seq.length / perRow) * (size + gap);
}

/** The four personalities, as a legend. o: { seq, active } highlights one code. */
export function drawLegend(ctx, c, x, y, seq, active) {
  const kinds = [
    { key: 'oily', label: 'oily' }, { key: 'polar', label: 'polar' },
    { key: 'plus', label: 'plus' }, { key: 'minus', label: 'minus' },
  ];
  kinds.forEach((k, i) => {
    const ky = y + i * 30;
    const info = classInfo(k.key);
    const code = seq.find((ch) => clsOf(ch) === k.key);
    const hot = active && code === active;
    drawBead(ctx, c, x + 12, ky, 10, { t: 0, ph: i, col: c[info.col], flap: 1, face: 'happy', alpha: active ? (hot ? 1 : 0.45) : 1 });
    pill(ctx, c, k.label, x + 84, ky, { bg: c[info.col], size: 14, alpha: active ? (hot ? 1 : 0.5) : 1 });
  });
}

/** A helix in miniature: beads four along, each one drawn to the last. */
export function drawHelixMini(ctx, c, x, y, w, h, t) {
  const n = 9;
  ctx.save();
  ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.4);
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1)) * Math.PI * 3.2;
    const px = x + w * (0.12 + 0.76 * (i / (n - 1)));
    const py = y + h / 2 + Math.sin(a) * (h * 0.3);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1)) * Math.PI * 3.2;
    const px = x + w * (0.12 + 0.76 * (i / (n - 1)));
    const py = y + h / 2 + Math.sin(a) * (h * 0.3);
    const front = Math.cos(a) > 0;
    const r = 6 + (front ? 2 : 0);
    ctx.beginPath();
    ctx.arc(px, py + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgDeep, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = front ? c.accent : mix(c.accent, c.bgDeep, 0.45);
    ctx.fill();
  }
  ctx.restore();
  void t;
}

/** A sheet in miniature: two strips lying side by side, tied across. */
export function drawSheetMini(ctx, c, x, y, w, h, t) {
  const rows = [y + h * 0.28, y + h * 0.72];
  ctx.save();
  for (let r = 0; r < 2; r++) {
    ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.4);
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const px = x + w * (0.08 + 0.84 * (i / 5));
      const py = rows[r] + (i % 2 ? 4 : -4);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const px = x + w * (0.08 + 0.84 * (i / 5));
      const py = rows[r] + (i % 2 ? 4 : -4);
      ctx.beginPath();
      ctx.arc(px, py + 2, 5, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.bgDeep, 0.2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = r === 0 ? c.s3 : mix(c.s3, c.bgDeep, 0.2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  for (let i = 1; i < 5; i += 2) {
    const px = x + w * (0.08 + 0.84 * (i / 5));
    ctx.beginPath();
    ctx.moveTo(px, rows[0] + (i % 2 ? 4 : -4));
    ctx.lineTo(px, rows[1] + (i % 2 ? 4 : -4));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
  void t;
}

/** A folded shape as a little thumbnail: the path only, no faces. */
export function shapeThumb(ctx, c, cells, g, col) {
  const pts = cells.map((cell) => cellAt(g, cell.x, cell.y));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = darken(col, 0.35);
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) (i === 0 ? ctx.moveTo(pts[i].x, pts[i].y) : ctx.lineTo(pts[i].x, pts[i].y));
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.stroke();
  for (const p of pts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

/** The four pulls, as a list. o: { on } names the pull this beat is about. */
export const PULLS = [
  { id: 'water', label: 'water squeezes oil', col: 's2' },
  { id: 'charge', label: 'charges pair up', col: 's5' },
  { id: 'hbond', label: 'backbone H-bonds', col: 'accent' },
  { id: 'bridge', label: 'sulphur bridge', col: 'warning' },
];

/** Backdrop: the warm kitchen wall, a shelf, and the bench under the tank. */
export function drawBench(ctx, c, shelfY = 470) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 12, W - 12, shelfY);
}

/**
 * The Lens lying on the bench: a brass ring with glass in it and a turned handle,
 * drawn as filled shapes rather than strokes. o: { t, s } - s scales the whole prop.
 */
export function drawLensProp(ctx, c, x, y, o = {}) {
  const t = o.t ?? 0;
  const k = o.s ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.rotate(-0.22);
  // the handle, a turned bar with a knob
  ctx.beginPath();
  ctx.moveTo(20, 20);
  ctx.lineTo(62, 62);
  ctx.lineTo(52, 72);
  ctx.lineTo(10, 30);
  ctx.closePath();
  ctx.fillStyle = darken(c.wood, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, 17);
  ctx.lineTo(64, 59);
  ctx.lineTo(57, 66);
  ctx.lineTo(15, 24);
  ctx.closePath();
  ctx.fillStyle = c.wood;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(66, 66, 11, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.wood, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(64, 63, 10, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.wood, 0.25);
  ctx.fill();
  // the glass
  ctx.beginPath();
  ctx.arc(0, 4, 30, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.glass, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.45);
  ctx.fill();
  ellipse(ctx, -10, -11, 11, 6, -0.7);
  ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.7);
  ctx.fill();
  // the brass rim, as a filled ring
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.arc(0, 0, 29, 0, Math.PI * 2, true);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill('evenodd');
  ctx.beginPath();
  ctx.arc(0, -2, 38, 0, Math.PI * 2);
  ctx.arc(0, -2, 29, 0, Math.PI * 2, true);
  ctx.fillStyle = c.wood;
  ctx.fill('evenodd');
  ctx.beginPath();
  ctx.arc(0, -2, 38, 0, Math.PI * 2);
  ctx.arc(0, -2, 34, 0, Math.PI * 2, true);
  ctx.fillStyle = lighten(c.wood, 0.35);
  ctx.fill('evenodd');
  if (Math.sin(t * 2) > 0.6) sparkle(ctx, 12, -20, 7, mix(c.wood, c.label, 0.4));
  ctx.restore();
}
