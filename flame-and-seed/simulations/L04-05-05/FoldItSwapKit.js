/**
 * FoldItSwapKit - the one-bead swap family of L04-05-05 ("Swap one bead").
 * One shared model and one shared set of pictures for both scenes of the folder:
 *
 *   CHAIN, FOLD, loosePos, SITES   the 26-bead window onto the 300-bead protein
 *   ProteinFold                    swap one bead, refold, and say what happened
 *   Crowd                          a jar of copies; sticky copies chain into rods
 *   Blood                          the sim's blood: discs, sickling, a jam
 *   drawBeadChar, drawFold, drawPocket, drawMolecule
 *   drawFoldPanel, drawCrowdPanel, drawBloodPanel, drawChainDots, drawTrough
 *   LAY, JAR, WATER, VESSEL        the layout both scenes share
 *
 * The three cases, from the slide: a buried oily bead swapped for a charge breaks
 * the fold; a surface polar bead swapped for a different polar bead does nothing;
 * a surface minus bead swapped for an oily one keeps the fold and grows a sticky
 * patch that finds itself in a crowd. The sticky site is the glutamate E of index
 * 3 and the swap is E to V, which is the real sickle pair, so the window holds the
 * mutation the slide claims rather than only behaving like it.
 *
 * Not a scene: nothing here extends StoryScene.
 */
import {
  alpha, mix, darken, lighten, rr, ellipse, blob, pill, mulberry32, outBack, drawCard,
} from '../shared/StoryKit.js';
import { drawJar, jarBox } from '../shared/LabKit.js';

export * from '../shared/StoryKit.js';

// -- The chain -----------------------------------------------------------------

/** The four bead personalities, and the palette slot each one keeps. */
export const CLS = {
  oily: { id: 'oily', label: 'oily', col: 's2' },
  polar: { id: 'polar', label: 'polar', col: 's3' },
  plus: { id: 'plus', label: 'plus', col: 's6' },
  minus: { id: 'minus', label: 'minus', col: 's1' },
};
export const CLS_ORDER = ['oily', 'polar', 'plus', 'minus'];
export const clsCol = (c, id) => c[CLS[id].col];

/** The one amino acid each personality swaps in (one-letter codes from L04-05-02). */
export const SWAP_IN = { oily: 'V', polar: 'N', plus: 'K', minus: 'D' };

/** code -> personality, so a swapped bead can be recoloured. */
export const CODE_CLS = {
  A: 'oily', V: 'oily', L: 'oily', I: 'oily', M: 'oily', W: 'oily',
  S: 'polar', T: 'polar', N: 'polar', Y: 'polar', C: 'polar', G: 'polar', Q: 'polar',
  K: 'plus', R: 'plus', H: 'plus',
  E: 'minus', D: 'minus',
};

// The window, in chain order: a serpentine through five packed rows, so the
// folded blob is compact AND consecutive beads stay neighbours when it opens.
const RAW = [
  // index 3 is the E of the sticky site: glutamate, a minus bead on the surface
  'S', 'T', 'N', 'E', 'C', 'K',
  'R', 'V', 'A', 'S', 'E',
  'D', 'L', 'I', 'M', 'Q',
  'H', 'V', 'L', 'A', 'S',
  'C', 'N', 'T', 'Q', 'E',
];
// the nine beads water never reaches: the oily core, and one buried polar bead
// (rare, but real - buried polar residues are simply outnumbered).
const CORE = new Set([7, 8, 9, 12, 13, 14, 17, 18, 19]);

export const CHAIN = RAW.map((code, i) => ({
  code, i, cls: CODE_CLS[code], site: CORE.has(i) ? 'core' : 'surface',
}));

const ROWS = [6, 5, 5, 5, 5];
const DX = 23, DY = 21;
const GRID = [];
for (let row = 0; row < ROWS.length; row++) {
  const n = ROWS[row];
  for (let s = 0; s < n; s++) GRID.push({ row, slot: row % 2 ? n - 1 - s : s });
}
/** Where each bead sits when the fold is closed, relative to the fold's centre. */
export const FOLD = GRID.map(({ row, slot }) => ({
  x: (slot - (ROWS[row] - 1) / 2) * DX + (row % 2 ? DX / 2 : 0),
  y: (row - 2) * DY,
}));

/** Where each bead drifts when the fold is open. Deterministic: a wide flat snake. */
export function loosePos(i) {
  const n = CHAIN.length;
  return { x: -118 + (236 * i) / (n - 1), y: 34 * Math.sin(i * 0.5) + 7 * Math.sin(i * 1.63) };
}

/** The cleft on the surface that the pocket sits in, relative to the fold's centre. */
export const POCKET = { x: 80, y: -11, r: 11 };

/** The three places the learner can swap a bead. */
export const SITES = [
  { id: 'out-a', label: 'minus, top outside', where: 'outside', idx: 3, site: 'surface' },
  { id: 'out-b', label: 'polar, far outside', where: 'outside', idx: 20, site: 'surface' },
  { id: 'in', label: 'oily, inside', where: 'inside', idx: 13, site: 'core' },
];
export const siteById = (id) => SITES.find((s) => s.id === id) ?? SITES[0];

/** The three outcomes, and the chips that name each of them. */
export const OUTCOMES = {
  sticky: {
    id: 'sticky', label: 'the fold holds, sticky patch', chip: 'sticky patch', short: 'sticky', col: 'warning',
    fold: 'intact', crowd: 'rods', second: 'sticky patch',
  },
  broken: {
    id: 'broken', label: 'the fold breaks', chip: 'fold breaks', short: 'breaks', col: 'bad',
    fold: 'broken', crowd: 'clear', second: 'pocket: lost',
  },
  same: {
    id: 'same', label: 'nothing happens', chip: 'nothing happens', short: 'same', col: 'labelMuted',
    fold: 'intact', crowd: 'clear', second: 'pocket: fits',
  },
};
export const OUTCOME_ORDER = ['sticky', 'broken', 'same'];

/** The chain, the sites, the panels: the layout both scenes of the folder share. */
export const LAY = {
  fold: { x: 20, y: 46, w: 296, h: 286, cx: 168, cy: 176 },
  crowd: { x: 330, y: 46, w: 330, h: 286 },
  log: { x: 20, y: 344, w: 296, h: 154 },
  dots: { x: 330, y: 344, w: 330, h: 154 },
  blood: { x: 20, y: 344, w: 296, h: 154 },
};
/** The jar on the right, and the water the copies swim in. */
export const JAR = { cx: 495, y1: 300, w: 210, h: 200 };
export const WATER = { x0: 405, y0: 168, x1: 585, y1: 292 };
/** The vessel, and the narrow point the sickles jam at. */
export const VESSEL = { x0: 342, x1: 648, y0: 384, y1: 462, waistX: 495, waistH: 10 };

// -- The model -----------------------------------------------------------------

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const REFOLD_S = 0.9;
const POP_S = 0.4;

/**
 * The fold itself. apply() decides the case from where the bead sits and what it
 * became; step() eases the chain between its closed clump and its open snake and
 * returns 'landed' on the frame the fold comes to rest. Every field stops moving
 * before busy goes false, so the loop can park.
 */
export class ProteinFold {
  constructor() {
    this.reset();
  }

  reset() {
    this.swap = null;          // { site, to }
    this.outcome = null;       // 'sticky' | 'broken' | 'same'
    this.patch = -1;           // bead index carrying a sticky patch, -1 for none
    this.k = 1;                // 1 closed, 0 open
    this.target = 1;
    this.eject = 0;            // 0 the molecule is in the pocket, 1 it is gone
    this.popT = 1;             // 0..1, the pop of the bead that was swapped
    this.busy = false;
  }

  /** Where the bead sits decides the case, and nothing else does. */
  static judge(siteId, to) {
    const site = siteById(siteId);
    if (site.site === 'core') return to === 'oily' ? 'same' : 'broken';
    return to === 'oily' ? 'sticky' : 'same';
  }

  /** Swap the bead at a site and start the refold. Returns the case it lands in. */
  apply(siteId, to) {
    const site = siteById(siteId);
    const oc = ProteinFold.judge(siteId, to);
    this.swap = { site, to };
    this.outcome = oc;
    this.patch = oc === 'sticky' ? site.idx : -1;
    this.target = oc === 'broken' ? 0 : 1;
    this.popT = 0;
    this.busy = true;
    return oc;
  }

  /** The code at bead i after the swap (the one bead that changed). */
  codeAt(i) {
    return this.swap && this.swap.site.idx === i ? SWAP_IN[this.swap.to] : CHAIN[i].code;
  }

  step(d) {
    if (!this.busy) return null;
    this.popT = Math.min(1, this.popT + d / POP_S);
    const dir = this.target > this.k ? 1 : -1;
    this.k = clamp01(this.k + (dir * d) / REFOLD_S);
    if (this.target === 0) this.eject = Math.min(1, this.eject + d / 0.8);
    if (this.k === this.target) {
      this.busy = false;
      return 'landed';
    }
    return null;
  }

  get mood() {
    return this.outcome === 'broken' ? 'worried' : 'happy';
  }
}

/**
 * A jar of copies of the protein. Sticky copies (they carry the oily patch) chain
 * end to end into long stiff rods; the rest keep swimming. Copies drift as a pure
 * function of the clock, so the panel can come to rest; only k is model state.
 */
export class Crowd {
  constructor(o = {}) {
    this.n = o.n ?? 90;
    this.rods = o.rods ?? 5;
    this.seed = o.seed ?? 5;
    this.opened = false;
    this.openK = 0;
    this.reset();
  }

  reset() {
    const rnd = mulberry32(this.seed);
    this.k = 0;
    this.sticky = false;
    this.busy = false;
    this.settled = 0;
    this.copies = Array.from({ length: this.n }, () => {
      const hx = WATER.x0 + 10 + rnd() * (WATER.x1 - WATER.x0 - 20);
      const hy = WATER.y0 + 10 + rnd() * (WATER.y1 - WATER.y0 - 20);
      return { hx, hy, rx: hx, ry: hy, ph: rnd() * 6.3 };
    });
  }

  open() {
    if (this.opened) return false;
    this.opened = true;
    this.busy = true;
    return true;
  }

  /** Sticky or not: the copies chain (or fall apart) and the panel is busy while. */
  setSticky(v) {
    if (this.sticky === !!v) return false;
    this.sticky = !!v;
    this.busy = true;
    if (v) this._chain();
    else for (const cp of this.copies) { cp.rx = cp.hx; cp.ry = cp.hy; }
    return true;
  }

  _chain() {
    const per = Math.round(this.n / this.rods);
    const step = (WATER.x1 - WATER.x0 - 24) / (per - 1);
    this.copies.forEach((cp, i) => {
      const rod = i % this.rods;
      const slot = Math.floor(i / this.rods);
      cp.rx = WATER.x0 + 12 + slot * step;
      cp.ry = WATER.y0 + ((rod + 0.5) * (WATER.y1 - WATER.y0)) / this.rods;
    });
  }

  /** How many rods stand up in the jar (0 while they are still drifting). */
  rodCount() {
    return this.k > 0.6 ? this.rods : 0;
  }

  step(d) {
    let moved = false;
    if (!this.opened && this.openK > 0) {
      this.openK = Math.max(0, this.openK - d / 0.4);
      moved = true;
    } else if (this.opened && this.openK < 1) {
      this.openK = Math.min(1, this.openK + d / 0.5);
      moved = true;
    }
    if (this.k !== (this.sticky ? 1 : 0)) {
      const rate = 1 / (this.sticky ? 2.2 : 1.2);
      const dir = this.sticky ? 1 : -1;
      this.k = clamp01(this.k + dir * rate * d);
      moved = true;
    }
    if (!moved) {
      this.busy = false;
      return null;
    }
    if (this.k === (this.sticky ? 1 : 0)) {
      this.settled++;
      if (this.settled > 1) this.busy = false;
    }
    return null;
  }
}

/** The sim's blood: red discs drifting through a narrow vessel, and a rod. */
export class Blood {
  constructor(o = {}) {
    this.n = o.n ?? 7;
    this.seed = o.seed ?? 11;
    this.reset();
  }

  reset() {
    const rnd = mulberry32(this.seed);
    this.on = false;
    this.calm = false;
    this.busy = false;
    this.t = 0;
    this.rodX = null;
    this.jam = 0;
    this.cy = (VESSEL.y0 + VESSEL.y1) / 2;
    this.discs = Array.from({ length: this.n }, (_, i) => ({
      x: VESSEL.x0 + 26 + i * ((VESSEL.x1 - VESSEL.x0 - 52) / (this.n - 1)),
      y: this.cy + (i % 3 - 1) * 9,
      sickle: false, stuck: false,
      rot: (rnd() - 0.5) * 0.5,
    }));
  }

  /** mode: 'sickling' (the real world: a rod, sickling discs, a jam) or 'calm'. */
  start(mode) {
    this.reset();
    this.on = true;
    this.calm = mode === 'calm';
    this.busy = true;
    this.t = 0;
  }

  /** Half-height of the vessel at x, so discs slide toward the middle line. */
  halfAt(x) {
    const v = VESSEL;
    const d = Math.abs(x - v.waistX);
    const span = (v.x1 - v.waistX);
    const u = clamp01(1 - d / span);
    const end = (v.y1 - v.y0) / 2;
    return end - (end - v.waistH) * u;
  }

  step(d) {
    if (!this.busy) return null;
    this.t += d;
    if (this.calm) {
      // nothing goes wrong: the discs drift, then the panel rests
      for (const dd of this.discs) dd.x = this._flow(dd, dd.x, 24 * d);
      if (this.t > 2.6) { this.busy = false; return 'calm'; }
      return null;
    }
    for (const dd of this.discs) if (!dd.stuck) dd.x = this._flow(dd, dd.x, 22 * d);
    if (this.rodX == null && this.t > 0.4) this.rodX = VESSEL.x0 - 70;
    if (this.rodX != null) {
      this.rodX += 78 * d;
      for (const dd of this.discs) {
        if (dd.sickle) continue;
        if (Math.abs(dd.x - this.rodX) < 78 && Math.abs(dd.y - this.cy) < 16) {
          dd.sickle = true;
          dd.rot = (dd.x < this.rodX ? 1 : -1) * 0.5;
        }
      }
      if (this.rodX > VESSEL.x1 + 90) this.rodX = null;
    }
    // the sickled discs queue up at the narrow point and stop
    let front = Infinity;
    for (const dd of [...this.discs].sort((a, b) => b.x - a.x)) {
      if (!dd.sickle) continue;
      if (front === Infinity) {
        if (dd.x >= VESSEL.waistX - 2) { dd.x = VESSEL.waistX - 2; dd.stuck = true; front = dd.x - 24; }
      } else if (dd.x > front) { dd.x = front; dd.stuck = true; }
    }
    this.jam = this.discs.filter((dd) => dd.stuck).length;
    if (this.rodX == null && this.jam > 0) {
      this.busy = false;
      return 'jam';
    }
    return null;
  }

  /** A disc leaves at the far end and comes back at the near one. */
  _flow(dd, x, dx) {
    let nx = x + dx;
    if (nx > VESSEL.x1 + 10) nx = VESSEL.x0 - 6;
    return nx;
  }

  get jammed() {
    return this.jam >= 3;
  }
}

// -- The pictures --------------------------------------------------------------

function signShape(ctx, x, y, r, sign, col) {
  ctx.fillStyle = col;
  rr(ctx, x - r, y - r * 0.22, r * 2, r * 0.44, r * 0.2);
  ctx.fill();
  if (sign > 0) {
    rr(ctx, x - r * 0.22, y - r, r * 0.44, r * 2, r * 0.2);
    ctx.fill();
  }
}

function hexPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

/** A tick or a cross, for a verdict. */
export function drawMark(ctx, c, x, y, s, kind, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (kind === 'tick') {
    ctx.moveTo(-9, 0);
    ctx.lineTo(-2, 7);
    ctx.lineTo(10, -8);
  } else {
    ctx.moveTo(-7, -7);
    ctx.lineTo(7, 7);
    ctx.moveTo(7, -7);
    ctx.lineTo(-7, 7);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * A bead character: a soft body, one darker cushion under it, one lighter
 * highlight, and a face. o: { t, ph, col, face, mood, sunken, charge, alpha }
 */
export function drawBeadChar(ctx, c, x, y, r, o = {}) {
  const t = o.t ?? 0;
  const ph = o.ph ?? 0;
  const col = o.col;
  const bob = o.bob ? Math.sin(t * 1.7 + ph) * 1.1 : 0;
  const yy = y + bob;
  const body = o.sunken ? mix(col, c.bgDeep, 0.24) : col;
  const ink = darken(body, 0.68);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  blob(ctx, x, yy + r * 0.16, r, r * 0.93, 7, 0.05, ph + t * 1.4);
  ctx.fillStyle = darken(body, 0.32);
  ctx.fill();
  blob(ctx, x, yy, r, r * 0.93, 7, 0.05, ph + t * 1.4);
  ctx.fillStyle = body;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, yy - r * 0.4, r * 0.3, r * 0.15, -0.5);
  ctx.fillStyle = lighten(body, 0.5);
  ctx.fill();
  if (o.face && r >= 6.4) {
    const er = r * 0.15, ex = r * 0.3, ey = -r * 0.05;
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * ex, yy + ey, er, er * 1.2);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (o.mood === 'worried') ctx.arc(x, yy + r * 0.42, r * 0.19, 1.16 * Math.PI, 1.84 * Math.PI);
    else ctx.arc(x, yy + r * 0.24, r * 0.19, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  if (o.charge) {
    signShape(ctx, x + r * 0.44, yy - r * 0.46, Math.max(2.4, r * 0.28), o.charge, c.bgDeep);
  }
  ctx.restore();
}

/** The little molecule the pocket fits. */
export function drawMolecule(ctx, c, x, y, r, o = {}) {
  const t = o.t ?? 0;
  const yy = y + (o.bob ? Math.sin(t * 2.2) * 1.2 : 0);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  hexPath(ctx, x, yy + 3, r);
  ctx.fillStyle = darken(c.broth, 0.34);
  ctx.fill();
  hexPath(ctx, x, yy, r);
  ctx.fillStyle = c.broth;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, yy - r * 0.34, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(c.broth, 0.5);
  ctx.fill();
  ctx.fillStyle = darken(c.broth, 0.6);
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.28, yy + r * 0.06, r * 0.12, r * 0.15);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, yy + r * 0.42, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(c.broth, 0.6);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The pocket cleft, and the molecule sitting in it (or on its way out of it). */
export function drawPocket(ctx, c, o) {
  const { x, y, t = 0, eject = 0, fits = true, s = 1, k = 1 } = o;
  const px = x + (POCKET.x - 7) * s, py = y + POCKET.y * s;
  ctx.save();
  ctx.globalAlpha *= k;
  ellipse(ctx, px, py, 16 * s, 14 * s, 0);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.55);
  ctx.fill();
  ctx.restore();
  const mx = x + (POCKET.x + 40 * eject) * s;
  const my = y + (POCKET.y - 52 * eject) * s;
  drawMolecule(ctx, c, mx, my, POCKET.r * s, { t, alpha: 1 - 0.45 * eject, bob: eject < 0.1 });
  if (fits && eject < 0.1) drawMark(ctx, c, mx + POCKET.r * 0.95, my, 0.7 * s, 'tick', c.good);
  return { x: mx, y: my };
}

/**
 * Where bead i is drawn right now, in canvas coordinates. The scene hit-tests
 * with the same numbers, so a tap lands on the bead the learner can see.
 * o: u is 0 open / 1 folded.
 */
export function beadPos(fold, i, x, y, s = 1, t = 0) {
  const k = fold ? fold.k : 1;
  const u = clamp01((k * 1.3 - i * 0.01) / 0.55);
  const e = outBack(u);
  const fp = FOLD[i], lp = loosePos(i);
  const wob = (1 - u) * 2.6;
  return {
    x: x + (lp.x + (fp.x - lp.x) * e) * s + Math.sin(t * 1.5 + i * 0.9) * wob,
    y: y + (lp.y + (fp.y - lp.y) * e) * s + Math.cos(t * 1.3 + i * 0.7) * wob,
    r: (CHAIN[i].site === 'core' ? 10.4 : 12) * s * (0.76 + 0.24 * u),
    u,
  };
}

/**
 * The chain itself. o: { x, y, scale, fold, t, sel } - sel is the index of a bead
 * to ring (the site the learner is pointing at).
 */
export function drawFold(ctx, c, o) {
  const fold = o.fold;
  const t = o.t ?? 0;
  const s = o.scale ?? 1;
  const x = o.x, y = o.y;
  const mood = fold ? fold.mood : 'happy';
  for (let i = CHAIN.length - 1; i >= 0; i--) {
    const q = beadPos(fold, i, x, y, s, t);
    const site = CHAIN[i].site;
    const pop = fold && fold.swap && fold.swap.site.idx === i
      ? 0.24 * Math.sin(fold.popT * Math.PI) : 0;
    const r = q.r * (1 + pop);
    const cls = fold ? CODE_CLS[fold.codeAt(i)] : CHAIN[i].cls;
    // the one bead the learner touched is the only one with a face
    const starred = !!fold && !!fold.swap && fold.swap.site.idx === i;
    drawBeadChar(ctx, c, q.x, q.y, r, {
      t, ph: i, col: clsCol(c, cls), face: starred, mood, sunken: site === 'core',
      bob: q.u > 0.9 && site === 'surface',
      charge: cls === 'plus' ? 1 : cls === 'minus' ? -1 : 0,
    });
    if (fold && fold.patch === i) drawPatch(ctx, c, q.x, q.y, r, x, y, t);
    if (o.sel === i) {
      ctx.beginPath();
      ctx.arc(q.x, q.y, r + 6, 0, Math.PI * 2);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}

/** The oily patch a swapped surface bead grows, on the side water can reach. */
function drawPatch(ctx, c, px, py, r, x, y, t) {
  const dx = px - x, dy = py - y;
  const m = Math.hypot(dx, dy) || 1;
  const cxp = px + (dx / m) * (r + 7), cyp = py + (dy / m) * (r + 7);
  const rr2 = r * 0.56;
  blob(ctx, cxp, cyp + 2, rr2, rr2 * 0.9, 6, 0.12, t * 2);
  ctx.fillStyle = darken(c.s2, 0.34);
  ctx.fill();
  blob(ctx, cxp, cyp, rr2, rr2 * 0.9, 6, 0.12, t * 2);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ellipse(ctx, cxp - rr2 * 0.3, cyp - rr2 * 0.3, rr2 * 0.3, rr2 * 0.16, -0.5);
  ctx.fillStyle = lighten(c.s2, 0.5);
  ctx.fill();
}

/** The fold panel: the water card, the chain, and the two chips that name the case. */
export function drawFoldPanel(ctx, c, o) {
  const { box, fold, t, sel = -1, scale = 1 } = o;
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const wy = box.y + 8, wh = box.h - 54;
  ctx.save();
  rr(ctx, box.x + 8, wy, box.w - 16, wh, 8);
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.16);
  ctx.fillRect(box.x + 8, wy, box.w - 16, wh);
  drawFold(ctx, c, { x: box.cx, y: box.cy, scale, fold, t, sel });
  drawPocket(ctx, c, {
    x: box.cx, y: box.cy, s: scale, t, eject: fold ? fold.eject : 0, k: fold ? fold.k : 1,
    fits: !fold || fold.outcome !== 'broken',
  });
  ctx.restore();
  const oc = fold && fold.outcome ? OUTCOMES[fold.outcome] : null;
  const good = !fold || fold.swap === null || oc.fold === 'intact';
  if (o.silent) return;
  pill(ctx, c, fold && fold.swap ? (good ? 'fold: intact' : 'fold: broken') : 'as made', box.x + 14, box.y + box.h - 22,
    { bg: fold && fold.swap ? (good ? c.good : c.bad) : c.labelMuted, size: 15, align: 'left' });
  pill(ctx, c, oc ? oc.second : 'untouched', box.x + box.w - 14, box.y + box.h - 22,
    { bg: oc ? c[oc.col] : c.labelMuted, size: 15, align: 'right' });
}

/** One copy of the protein in the jar: a mini clump, with its patch when sticky. */
function drawCopy(ctx, c, x, y, sticky, t, ph, k) {
  const col = mix(c.s3, c.bgSurface, 0.22);
  ctx.beginPath();
  ctx.arc(x, y + 1.4, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (sticky && k > 0.12) {
    const r = 2.3 + 0.5 * k;
    ctx.beginPath();
    ctx.arc(x + 4.4, y, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s2, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 4.4, y - 0.7, r, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
}

/** The crowd panel: the jar, the copies, the rods, and the curtain that hides it. */
export function drawCrowdPanel(ctx, c, o) {
  const { box, crowd, t, showHint = false } = o;
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const jb = jarBox(JAR.cx, JAR.y1, JAR.w, JAR.h);
  ctx.save();
  rr(ctx, WATER.x0, WATER.y0, WATER.x1 - WATER.x0, WATER.y1 - WATER.y0, 6);
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.2);
  ctx.fillRect(WATER.x0, WATER.y0, WATER.x1 - WATER.x0, WATER.y1 - WATER.y0);
  const k = crowd.k;
  if (k > 0.55) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (k - 0.55) / 0.35);
    for (let rod = 0; rod < crowd.rods; rod++) {
      const y = WATER.y0 + ((rod + 0.5) * (WATER.y1 - WATER.y0)) / crowd.rods;
      rr(ctx, WATER.x0 + 8, y - 3.6, WATER.x1 - WATER.x0 - 16, 7.2, 3.6);
      ctx.fillStyle = mix(c.s2, c.bgSurface, 0.35);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const cp of crowd.copies) {
    const dx = cp.hx + 5 * Math.sin(t * 0.5 + cp.ph);
    const dy = cp.hy + 5 * Math.cos(t * 0.42 + cp.ph * 1.3);
    const px = dx + (cp.rx - dx) * k;
    const py = dy + (cp.ry - dy) * k;
    drawCopy(ctx, c, px, py, crowd.sticky, t, cp.ph, k);
  }
  ctx.restore();
  drawJar(ctx, c, jb);
  if (o.silent) return;
  pill(ctx, c, 'in water', box.x + 16, box.y + 24, { bg: c.s3, size: 14, align: 'left' });
  if (crowd.k > 0.95) {
    pill(ctx, c, 'sticks end to end', box.x + box.w - 16, box.y + 24, { bg: c.warning, size: 14, align: 'right' });
  } else if (o.miss) {
    pill(ctx, c, o.miss, box.x + box.w - 16, box.y + 24, { bg: o.missCol ?? c.bad, size: 14, align: 'right' });
  }
  // the lid, and the shutter that keeps the copies out of sight until it is opened
  if (crowd.openK < 1) {
    const lift = crowd.openK * 34;
    ctx.save();
    ctx.globalAlpha *= 1 - crowd.openK * 0.8;
    rr(ctx, jb.x0 - 10, jb.y0 - 12 - lift, jb.x1 - jb.x0 + 20, 18, 8);
    ctx.fillStyle = darken(c.wood, 0.4);
    ctx.fill();
    rr(ctx, jb.x0 - 10, jb.y0 - 15 - lift, jb.x1 - jb.x0 + 20, 18, 8);
    ctx.fillStyle = c.wood;
    ctx.fill();
    ctx.restore();
    const h = (WATER.y1 - WATER.y0) * (1 - crowd.openK);
    rr(ctx, WATER.x0, WATER.y0, WATER.x1 - WATER.x0, h, 6);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.5);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
    if (crowd.openK < 0.5) {
      pill(ctx, c, showHint ? 'open the crowd panel' : 'shut', JAR.cx, (WATER.y0 + WATER.y1) / 2,
        { bg: showHint ? c.accent : c.labelMuted, size: 15, scale: showHint ? 1 + 0.05 * Math.sin(t * 5) : 1 });
    }
  }
}

/** The 300 beads of the chain as 300 dots, with the one that changed ringed. */
export function drawChainDots(ctx, c, box, changed) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const cols = 30, rows = 10;
  const x0 = box.x + 18, y0 = box.y + 22;
  const dx = (box.w - 36) / (cols - 1), dy = (box.h - 44) / (rows - 1);
  for (let i = 0; i < cols * rows; i++) {
    const px = x0 + (i % cols) * dx, py = y0 + Math.floor(i / cols) * dy;
    const near = i < CHAIN.length;
    ctx.fillStyle = near ? mix(c.s2, c.bgSurface, 0.5) : mix(c.stroke, c.bgSurface, 0.4);
    ctx.fillRect(px - 2.1, py - 2.1, 4.2, 4.2);
  }
  if (changed >= 0) {
    const px = x0 + (changed % cols) * dx, py = y0 + Math.floor(changed / cols) * dy;
    ctx.fillStyle = c.warning;
    ctx.fillRect(px - 2.6, py - 2.6, 5.2, 5.2);
    ctx.beginPath();
    ctx.arc(px, py, 5.4, 0, Math.PI * 2);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function crescentPath(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.42 * Math.PI, 1.58 * Math.PI);
  ctx.arc(0, 0, r * 0.42, 1.58 * Math.PI, 0.42 * Math.PI, true);
  ctx.closePath();
  ctx.restore();
}

function vesselPath(ctx) {
  const v = VESSEL;
  const cy = (v.y0 + v.y1) / 2;
  const e = (v.y1 - v.y0) / 2;
  ctx.beginPath();
  ctx.moveTo(v.x0, cy - e);
  ctx.bezierCurveTo(v.x0 + 48, cy - e, v.waistX - 48, cy - v.waistH, v.waistX, cy - v.waistH);
  ctx.bezierCurveTo(v.waistX + 48, cy - v.waistH, v.x1 - 48, cy - e, v.x1, cy - e);
  ctx.lineTo(v.x1, cy + e);
  ctx.bezierCurveTo(v.x1 - 48, cy + e, v.waistX + 48, cy + v.waistH, v.waistX, cy + v.waistH);
  ctx.bezierCurveTo(v.waistX - 48, cy + v.waistH, v.x0 + 48, cy + e, v.x0, cy + e);
  ctx.closePath();
}

/** Half-height of the drawn vessel at x. */
function vesselHalf(x) {
  const v = VESSEL;
  const end = (v.y1 - v.y0) / 2;
  const u = clamp01(1 - Math.abs(x - v.waistX) / (v.x1 - v.waistX));
  return end - (end - v.waistH) * u;
}

/** The blood panel: the vessel, the discs, the rod, and the chips that read it. */
export function drawBloodPanel(ctx, c, o) {
  const { box, blood, shut = false } = o;
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  if (!o.silent && !shut) pill(ctx, c, "the sim's blood", box.x + 16, box.y + 20, { bg: c.s6, size: 14, align: 'left' });
  const v = VESSEL;
  const cy = (v.y0 + v.y1) / 2;
  ctx.save();
  ctx.translate(0, 4);
  vesselPath(ctx);
  ctx.fillStyle = mix(c.bgDeep, c.s6, 0.35);
  ctx.fill();
  ctx.restore();
  vesselPath(ctx);
  ctx.fillStyle = mix(c.bgSurface, c.s6, 0.18);
  ctx.fill();
  ctx.strokeStyle = c.s6;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  // the rod, sweeping through
  if (blood.rodX != null) {
    rr(ctx, blood.rodX - 75, cy - 4.6, 150, 9.2, 4.6);
    ctx.fillStyle = darken(c.s2, 0.3);
    ctx.fill();
    rr(ctx, blood.rodX - 75, cy - 6, 150, 9.2, 4.6);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
  for (const dd of blood.discs) {
    const r = 8;
    const y = cy + (dd.y - cy) * Math.min(1, vesselHalf(dd.x) / ((v.y1 - v.y0) / 2));
    if (dd.sickle) {
      crescentPath(ctx, dd.x, y + 2.2, r, dd.rot);
      ctx.fillStyle = darken(c.s6, 0.4);
      ctx.fill();
      crescentPath(ctx, dd.x, y, r, dd.rot);
      ctx.fillStyle = c.s6;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dd.x + dd.rot * 3.4, y - 1.4, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.s6, 0.45);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(dd.x, y + 2, r, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s6, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dd.x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = c.s6;
      ctx.fill();
      ellipse(ctx, dd.x, y, r * 0.42, r * 0.3, 0);
      ctx.fillStyle = lighten(c.s6, 0.45);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.restore();
  if (shut) {
    // the card is covered until the learner has committed to a prediction
    rr(ctx, box.x + 8, box.y + 8, box.w - 16, box.h - 16, 8);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.55);
    ctx.fill();
  }
}

/** One copy in the trough: four surface beads, an oily core, and its patch. */
function drawMiniCopy(ctx, c, x, y, fate, k, t, ph) {
  const polar = mix(c.s3, c.raised, 0.22);
  const oily = mix(c.s2, c.raised, 0.18);
  const col = fate === 'broken' ? mix(c.bad, c.raised, 0.3) : fate === 'same' ? mix(c.s3, c.raised, 0.4) : polar;
  const spots = fate === 'broken'
    ? [[-16, -10], [12, -11], [-10, 11], [15, 9], [0, 0]]
    : [[-7, -6], [7, -6], [-7, 6], [7, 6], [0, 0]];
  for (const [ox, oy] of spots) {
    ctx.beginPath();
    ctx.arc(x + ox, y + oy + 2.4, 5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.raised, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + ox, y + oy, 5, 0, Math.PI * 2);
    ctx.fillStyle = oy === 0 && fate !== 'broken' ? oily : col;
    ctx.fill();
  }
  if (fate === 'sticky' && k > 0.1) {
    const r = 4 + 1.6 * k;
    ctx.beginPath();
    ctx.arc(x + 14, y + Math.sin(t * 2 + ph) * 0.8, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s2, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 14, y - 1 + Math.sin(t * 2 + ph) * 0.8, r, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
}

/**
 * A shallow trough of water with a few big copies in it: the crowd a scene can
 * point at. o: { box, t, k, fates } - fates[i] is 'sticky' | 'broken' | 'same',
 * and k is how far the copies that carry a patch have chained together.
 */
export function drawTrough(ctx, c, o) {
  const { box, t, k = 0, fates = [] } = o;
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const n = Math.max(1, fates.length);
  const wy = box.y + 32, wh = box.h - 64;
  const cy = wy + wh / 2;
  rr(ctx, box.x + 10, wy, box.w - 20, wh, 14);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.2);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.8);
  ctx.lineWidth = 3;
  ctx.stroke();
  // spread out while nothing sticks; end to end, one stiff rod, once it does
  const x0 = box.x + 48, x1 = box.x + box.w - 48;
  const spread = n > 1 ? (x1 - x0) / (n - 1) : 0;
  const touch = 32;
  const mid = box.x + box.w / 2;
  const xs = [];
  for (let i = 0; i < n; i++) {
    const apart = x0 + i * spread;
    const chained = mid - ((n - 1) * touch) / 2 + i * touch;
    xs.push(apart + (chained - apart) * k);
  }
  if (k > 0.15) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (k - 0.15) / 0.5);
    rr(ctx, xs[0] - 14, cy - 12, xs[n - 1] - xs[0] + 28, 24, 12);
    ctx.fillStyle = mix(c.s2, c.bgSurface, 0.28);
    ctx.fill();
    ctx.restore();
  }
  fates.forEach((fate, i) => {
    drawMiniCopy(ctx, c, xs[i], cy + Math.sin(t * 1.1 + i * 1.6) * 3, fate, k, t, i * 1.3);
  });
  if (!o.silent) pill(ctx, c, 'in a crowd', box.x + 16, box.y + 22, { bg: c.s3, size: 14, align: 'left' });
}
