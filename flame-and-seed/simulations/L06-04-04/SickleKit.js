/**
 * SickleKit - L06-04-04 ("One letter"): haemoglobin, the sixth codon, and the
 * red cell that sickles. One model and one set of pictures for all three scenes:
 *
 *   SICKLE_CHAIN, SICKLE_FOLD, SIXTH   the 26-bead window onto the beta chain
 *   CODON_BEAD, BEAD6                  what a codon puts on the protein, and the
 *                                     four beads Kabir tries at position six
 *   Hemo        the protein: the letter, the run, the fold, the oily patch
 *   Vessel      the blood: discs, rods, crescents, the jam, the break
 *   Seq         a small scripted timeline for the explain scene
 *   drawBead6, drawHaem, drawCell, drawVessel, drawTape, drawCodon, drawO2Meter,
 *   drawMiniChain, drawPips, crescent, vesselPath, vesselHalf
 *   nextCopyAt, drawNextCopy           the next copy and the pocket low oxygen opens
 *   LAY, VES, LAY_L, VES_L             the layouts the three scenes share
 *
 * The beads, the bead characters, the patch and the fold window are L04-05-05's,
 * reused as they stand: this lesson's protein is that protein, and the slide says
 * so ("from IV.5 L05"). Not a scene: nothing here extends StoryScene.
 */
import {
  W, H, alpha, mix, darken, lighten, rr, ellipse, blob, pill, font, popAt, leader,
  drawCard, drawWall, drawShelf, outBack, mulberry32,
  CLS, clsCol, CODE_CLS, drawBeadChar, drawMark,
} from '../L04-05-05/FoldItSwapKit.js';

export {
  W, H, alpha, mix, darken, lighten, rr, ellipse, blob, pill, font, popAt, leader,
  drawCard, drawWall, drawShelf, outBack, mulberry32, CLS, clsCol, CODE_CLS,
  drawBeadChar, drawMark,
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// -- The beta chain ----------------------------------------------------------------

/** The sixth bead of the chain: the one the letter sits on. Index 5, so codon six. */
export const SIXTH = 5;

// The window onto the chain, in chain order: a serpentine through five packed rows.
// Index 5 is 'E' - glutamate, a minus bead, on the surface, which is the bead the
// sixth codon decides. The nine beads water never reaches are the oily core.
const RAW = [
  'S', 'T', 'N', 'Y', 'E', 'C',
  'R', 'V', 'A', 'S', 'E',
  'D', 'L', 'I', 'M', 'Q',
  'H', 'V', 'L', 'A', 'S',
  'C', 'N', 'T', 'Q', 'E',
];
const CORE = new Set([7, 8, 9, 12, 13, 14, 17, 18, 19]);

export const SICKLE_CHAIN = RAW.map((code, i) => ({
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
export const SICKLE_FOLD = GRID.map(({ row, slot }) => ({
  x: (slot - (ROWS[row] - 1) / 2) * DX + (row % 2 ? DX / 2 : 0),
  y: (row - 2) * DY,
}));

// -- Codons and beads ---------------------------------------------------------------

/** What each codon puts on the protein at position six. */
export const CODON_BEAD = {
  GAG: { cls: 'minus', code: 'E', name: 'glutamate' },
  GUG: { cls: 'oily', code: 'V', name: 'valine' },
  GAU: { cls: 'minus', code: 'D', name: 'aspartate' },
  AAA: { cls: 'plus', code: 'K', name: 'lysine' },
  GCU: { cls: 'oily', code: 'A', name: 'alanine' },
};
/** The letter that changes between the wild-type codon and GUG. */
export const MID_LETTER = { G: 'G', A: 'A', U: 'U', T: 'T', C: 'C' };
/** The bead a wild-type chain carries at position six, and one a mutant can carry. */
export const beadOf = (code) => CODON_BEAD[code] ?? CODON_BEAD.GAG;
export const clsOfCodon = (code) => beadOf(code).cls;
export const midOf = (code) => code[1];

/**
 * The four beads Kabir tries at position six, with the counts the slide gives.
 * rods = stiff rods the copies make, sick = cells that crescent, jam = sick >= 4.
 * The counts are the scene's own; they add up across the four beads (5 + 2 + 0 + 0
 * rods, 7 + 3 + 0 + 0 sickled cells).
 */
export const BEAD6 = [
  { id: 'val', codon: 'GUG', cls: 'oily', code: 'V', name: 'valine', tag: 'oily, bulky', size: 1, rods: 5, sick: 7, jam: true, note: 'most' },
  { id: 'ala', codon: 'GCU', cls: 'oily', code: 'A', name: 'alanine', tag: 'oily, small', size: 0.74, rods: 2, sick: 3, jam: false, note: 'a little' },
  { id: 'asp', codon: 'GAU', cls: 'minus', code: 'D', name: 'aspartate', tag: 'minus', size: 0.82, rods: 0, sick: 0, jam: false, note: 'nothing' },
  { id: 'lys', codon: 'AAA', cls: 'plus', code: 'K', name: 'lysine', tag: 'plus', size: 0.9, rods: 0, sick: 0, jam: false, note: 'nothing' },
];
export const BEADS6 = { val: BEAD6[0], ala: BEAD6[1], asp: BEAD6[2], lys: BEAD6[3] };
/** A sickled cell only jams the narrow point when there are at least this many. */
export const JAM_GATE = 4;

// -- Layouts -------------------------------------------------------------------------

/** The observe scene (SickleScene): two panels over two panels. */
export const LAY = {
  fold: { x: 20, y: 46, w: 300, h: 228 },
  vessel: { x: 336, y: 46, w: 324, h: 228 },
  tape: { x: 20, y: 284, w: 300, h: 204 },
  read: { x: 336, y: 284, w: 324, h: 204 },
};
/** The vessel inside LAY.vessel. */
export const VES = { x0: 352, x1: 644, y0: 112, y1: 238, waist: 498, waistH: 11, r: 12 };
/** The chain clump inside LAY.fold, and the tape sliver inside LAY.tape. */
export const FOLDC = { x: 136, y: 168, s: 1 };
export const TAPEB = { x0: 36, x1: 304, y0: 360, y1: 380, n: 28, hotA: 10, hotB: 12 };

/** The explain scene (SickleScene-labelled): a chain, a panel, and a wide band. */
export const LAY_L = {
  chain: { x: 20, y: 76, w: 340, h: 300 },
  right: { x: 376, y: 76, w: 284, h: 300 },
  band: { x: 20, y: 386, w: 640, h: 104 },
};
export const VES_L = { x0: 394, x1: 642, y0: 124, y1: 252, waist: 518, waistH: 9, r: 12 };
/** The vessel inside the what-if scene's blood panel, and its four bead buttons. */
export const LAY_W = {
  bench: { x: 20, y: 46, w: 300, h: 236 },
  vessel: { x: 340, y: 46, w: 320, h: 236 },
  result: { x: 20, y: 296, w: 640, h: 192 },
};
export const VES_W = { x0: 356, x1: 644, y0: 124, y1: 248, waist: 500, waistH: 11, r: 12 };
/** Where each of Kabir's four beads sits on the bench, and the result card columns. */
export const BEAD_X = [62, 128, 194, 260];
export const COL_X = [112, 264, 416, 568];

// -- Hemo: the protein ----------------------------------------------------------------

const TRAVEL_S = 1.1;   // the ribosome walks the tape to codon six
const SWAP_S = 0.34;    // the letter turns over
const REFOLD_S = 0.95;  // the chain rearranges itself around the new bead
export const RUN_S = TRAVEL_S + SWAP_S + REFOLD_S;

/**
 * The beta chain and the letter on it. run() walks a ribosome to the sixth codon,
 * turns the middle letter over and lets the chain rearrange; step() returns 'swap'
 * on the frame the letter changed and 'landed' on the frame it came to rest. Every
 * field has stopped moving by the time busy goes false, so the loop can park.
 */
export class Hemo {
  constructor() { this.reset(); }

  reset() {
    this.phase = 'idle';        // idle | run
    this.t = 0;
    this.ribo = 1;              // 0..1 the ribosome's walk along the tape
    this.flash = 0;             // the pop of the letter that changed
    this.dip = 0;               // the chain's rearrange, 0 at rest
    this.k = 1;                 // 1 closed
    this.docked = false;        // oxygen low: the next copy's pocket is open and the patch sits in it
    this.o2 = 'high';
    this.busy = false;
    this.swapped = false;
    this.setCodon('GAG', true);
  }

  /** Put a codon on the protein at once (no run). snap settles the fold. */
  setCodon(code, snap = true) {
    this.codon = code;
    this.to = code;
    this.bead = beadOf(code);
    this.patch = this.bead.cls === 'oily' ? SIXTH : -1;
    this.docked = this.o2 === 'low' && this.patch >= 0;
    if (snap) {
      this.phase = 'idle';
      this.t = 0;
      this.busy = false;
      this.swapped = false;
      this.ribo = 1;
      this.flash = 0;
      this.dip = 0;
      this.k = 1;
      this.patchK = this.patch >= 0 ? 1 : 0;
    }
  }

  /**
   * The patch is on the surface at any oxygen. Oxygen low shifts the shape of every
   * copy, which opens a pocket on the next copy that the patch fits.
   */
  setO2(level) {
    this.o2 = level;
    this.docked = level === 'low' && this.patch >= 0;
    return true;
  }

  /** Start the run that puts `code` on position six. */
  run(code) {
    this.to = code;
    this.phase = 'run';
    this.t = 0;
    this.ribo = 0;
    this.flash = 0;
    this.dip = 0;
    this.k = 1;
    this.swapped = false;
    this.busy = true;
  }

  step(d) {
    if (this.phase !== 'run') return null;
    this.t += d;
    if (this.t >= RUN_S) {
      this.setCodon(this.to, false);
      this.phase = 'idle';
      this.busy = false;
      this.ribo = 1;
      this.flash = 0;
      this.dip = 0;
      this.k = 1;
      this.patchK = this.patch >= 0 ? 1 : 0;
      return 'landed';
    }
    if (!this.swapped && this.t >= TRAVEL_S) {
      this.swapped = true;
      this.setCodon(this.to, false);
      this.flash = 1;
      return 'swap';
    }
    this.ribo = Math.min(1, this.t / TRAVEL_S);
    if (this.swapped) this.flash = Math.max(0, 1 - (this.t - TRAVEL_S) / 0.5);
    const u = clamp01((this.t - TRAVEL_S - SWAP_S) / REFOLD_S);
    this.dip = this.t > TRAVEL_S + SWAP_S ? Math.sin(u * Math.PI) : 0;
    this.k = 1 - 0.4 * this.dip;
    this.patchK = this.patch >= 0
      ? clamp01((this.t - TRAVEL_S - SWAP_S - 0.25) / 0.55)
      : 0;
    return null;
  }

  /** The code the chain carries at bead i right now. */
  codeAt(i) {
    return i === SIXTH ? this.bead.code : SICKLE_CHAIN[i].code;
  }

  /** Which of the run's steps the ribosome is on, for the state chip. */
  get stageName() {
    if (this.phase !== 'run') return 'wait';
    if (this.t < TRAVEL_S) return 'walk';
    if (this.t < TRAVEL_S + SWAP_S) return 'swap';
    return 'refold';
  }
}

// -- Vessel: the blood ------------------------------------------------------------------

const V_OPEN = 0.55;   // the panel's shutter lifting
const V_FLOW = 2.2;    // cells running with the blood
const V_ROD = 1.5;     // the protein copies chaining into a rod inside each cell
const V_SICK = 1.4;    // the disc bending into a crescent
const V_JAM = 0.9;     // the sickled cells queueing at the narrow point
const V_POP = 0.45;    // the front cell breaking
export const VESSEL_RUN_S = V_OPEN + V_FLOW + V_ROD + V_SICK + V_JAM + V_POP;

/**
 * The blood: red discs drifting through a narrow vessel. Cells are held in vessel
 * coordinates (u along the vessel, v across it) so one model draws in any box.
 * open(sick) runs the whole sequence and comes to rest; step() returns 'jam',
 * 'sickle' or 'calm' on the frame the run ended.
 */
export class Vessel {
  constructor(o = {}) {
    this.n = o.n ?? 7;
    this.seed = o.seed ?? 11;
    this.reset();
  }

  reset() {
    const rnd = mulberry32(this.seed);
    this.t = 0;
    this.busy = false;
    this.shut = 1;            // 1 closed, 0 open
    this.rodK = 0;
    this.sick = 0;
    this.jam = 0;
    this.broken = 0;
    this.rods = 0;
    this.sickN = 0;
    this.pop = 0;
    this.popCell = null;
    this.lanes = [0, 0.55, -0.55, 0.86, -0.86, 0.3, -0.3, 0.68, -0.68];
    this._order = null;
    this.cells = Array.from({ length: this.n }, (_, i) => ({
      u: 0.13 + i * (0.74 / (this.n - 1)),
      v: this.lanes[i % this.lanes.length],
      sickK: 0,
      rot: (rnd() - 0.5) * 0.5,
      ph: rnd() * 6.3,
      jamU: 0.5,
      stuck: false,
    }));
  }

  /** Open the panel and run. rods/sick are the counts the bead is given. */
  open(rods = 0, sick = 0) {
    this.t = 0;
    this.busy = true;
    this.rods = rods;
    this.sickN = Math.min(this.n, Math.max(0, sick));
    this.rodK = 0;
    this.sick = 0;
    this.jam = 0;
    this.broken = 0;
    this.pop = 0;
    this.popCell = null;
    this._order = null;
    for (const q of this.cells) { q.sickK = 0; q.stuck = false; }
    return true;
  }

  /** The front cell, which is the one that breaks once the vessel is jammed. */
  get jammed() { return this.jam >= JAM_GATE; }
  get sickled() { return this.cells.filter((q) => q.sickK > 0.5).length; }

  /** Drive the blood from outside: the explain scene's own timeline owns the steps. */
  drive(rodK, sickK, jamP) {
    this.busy = false;
    this.shut = 0;
    this.rodK = clamp01(rodK);
    this.sick = clamp01(sickK);
    this._sickle(this.sick);
    if (jamP > 0.02) this._queue(clamp01(jamP));
  }

  step(d) {
    if (!this.busy) return null;
    this.t += d;
    if (this.shut > 0) this.shut = Math.max(0, this.shut - d / V_OPEN);
    const s = this.t - V_OPEN;
    if (s < 0) return null;
    if (this.sickN === 0) {
      for (const q of this.cells) { q.u += (0.018 + 0.02 * (q.ph % 1)) * d; if (q.u > 1.04) q.u -= 1.16; }
      if (s >= V_FLOW) { this.busy = false; return 'calm'; }
      return null;
    }
    if (s < V_FLOW) {
      for (const q of this.cells) { q.u += (0.014 + 0.016 * (q.ph % 1)) * d; if (q.u > 1.04) q.u -= 1.16; }
      return null;
    }
    const s2 = s - V_FLOW;
    if (s2 < V_ROD) { this.rodK = s2 / V_ROD; return null; }
    this.rodK = 1;
    if (s2 < V_ROD + V_SICK) {
      this.sick = (s2 - V_ROD) / V_SICK;
      this._sickle(this.sick);
      return null;
    }
    this.sick = 1;
    this._sickle(1);
    const s3 = s2 - V_ROD - V_SICK;
    if (s3 < V_JAM) { this._queue(s3 / V_JAM); return null; }
    this._queue(1);
    if (this.jammed) {
      if (s3 - V_JAM < V_POP) { this.pop = (s3 - V_JAM) / V_POP; return null; }
      this.pop = 1;
      this.broken = 1;
    } else {
      this.pop = 0;
    }
    this.busy = false;
    return this.jammed ? 'jam' : 'sickle';
  }

  /** The first sickN cells bend; the rest stay round discs. */
  _sickle(p) {
    for (let i = 0; i < this.cells.length; i++) {
      this.cells[i].sickK = i < this.sickN ? p : 0;
    }
  }

  /**
   * Sickled cells crawl to the narrow point and stop, packed on either side of it.
   * The order they queue in is fixed once, when the jam starts: a rank recomputed
   * every frame could swap two cells between frames, and the jam would then land
   * differently in two runs of the same scene.
   */
  _queue(p) {
    if (!this._order) this._order = this.cells.slice(0, this.sickN).sort((a, b) => b.u - a.u);
    const order = this._order;
    order.forEach((q, rank) => {
      const side = rank % 2 === 0 ? 1 : -1;
      const slot = Math.floor(rank / 2);
      q.jamU = 0.5 + side * (0.05 + slot * 0.096);
      if (p >= 1) { q.u = q.jamU; q.stuck = true; }
      else { q.u += (q.jamU - q.u) * Math.min(1, p * 0.34); }
    });
    this.popCell = order[0] ?? null;
    this.jam = this.cells.filter((q) => q.stuck).length;
  }
}

// -- Seq: a small scripted timeline -------------------------------------------------------

/**
 * A scripted run of named steps, for the explain scene: start(), then step(d) until
 * it returns true. i is the step being played, at(i) is 0..1 through that step, and
 * every field is at its end value once the sequence is done.
 */
export class Seq {
  constructor(durs) { this.durs = durs; this.total = durs.reduce((a, b) => a + b, 0); this.reset(); }

  reset() { this.t = 0; this.k = 0; this.i = 0; this.running = false; this.ended = false; }

  start() { this.reset(); this.running = true; }

  step(d) {
    if (!this.running) return false;
    this.t += d;
    this.k = Math.min(1, this.t / this.total);
    let acc = 0, i = 0;
    for (; i < this.durs.length; i++) { acc += this.durs[i]; if (this.t < acc) break; }
    this.i = Math.min(i, this.durs.length - 1);
    if (this.t >= this.total) { this.running = false; this.ended = true; this.i = this.durs.length; return true; }
    return false;
  }

  /** 0..1 through step i; steps not yet reached read 0, ones finished read 1. */
  at(i) {
    if (!this.running && this.t === 0) return 0;
    let acc = 0;
    for (let j = 0; j < i && j < this.durs.length; j++) acc += this.durs[j];
    if (i >= this.durs.length) return this.t >= this.total ? 1 : 0;
    return clamp01((this.t - acc) / this.durs[i]);
  }

  get busy() { return this.running; }
}

// -- The pictures --------------------------------------------------------------------

/** Where a bead drifts when the chain is open. Deterministic: a wide flat snake. */
function sickLoose(i) {
  const n = SICKLE_CHAIN.length;
  return { x: -116 + (232 * i) / (n - 1), y: 32 * Math.sin(i * 0.5) + 6 * Math.sin(i * 1.63) };
}

/** Where bead i is drawn right now, in canvas coordinates. o.u is 0 open / 1 folded. */
export function sickBeadPos(hemo, i, x, y, s = 1, t = 0) {
  const k = hemo ? hemo.k : 1;
  const u = clamp01((k * 1.3 - i * 0.01) / 0.55);
  const e = outBack(u);
  const fp = SICKLE_FOLD[i], lp = sickLoose(i);
  const wob = (1 - u) * 2.6;
  return {
    x: x + (lp.x + (fp.x - lp.x) * e) * s + Math.sin(t * 1.5 + i * 0.9) * wob,
    y: y + (lp.y + (fp.y - lp.y) * e) * s + Math.cos(t * 1.3 + i * 0.7) * wob,
    r: (SICKLE_CHAIN[i].site === 'core' ? 10.4 : 12) * s * (0.76 + 0.24 * u),
    u,
  };
}

/** The oily patch on the surface, pointing away from (cx, cy); ring: a highlight ring round it. */
export function drawPatchAt(ctx, c, px, py, r, cx, cy, t, k = 1, ring = false) {
  if (k <= 0.02) return;
  const dx = px - cx, dy = py - cy;
  const m = Math.hypot(dx, dy) || 1;
  const rr2 = r * 0.58 * k;
  const bx = px + (dx / m) * (r + 6 * k), by = py + (dy / m) * (r + 6 * k);
  blob(ctx, bx, by + 2, rr2, rr2 * 0.9, 6, 0.12, t * 2);
  ctx.fillStyle = darken(c.s2, 0.34);
  ctx.fill();
  blob(ctx, bx, by, rr2, rr2 * 0.9, 6, 0.12, t * 2);
  ctx.fillStyle = ring ? lighten(c.s2, 0.18) : c.s2;
  ctx.fill();
  ellipse(ctx, bx - rr2 * 0.3, by - rr2 * 0.3, rr2 * 0.3, rr2 * 0.16, -0.5);
  ctx.fillStyle = lighten(c.s2, 0.55);
  ctx.fill();
  if (ring && k > 0.7) {
    ctx.beginPath();
    ctx.arc(bx, by, rr2 * 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = mix(c.bgSurface, c.warning, 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/**
 * The beta chain, drawn bead by bead. The bead that carries the patch is the only
 * one with a face, and it pops as the patch grows. The patch points right, towards
 * where the next copy sits. o: { x, y, scale, hemo, t, sel }
 */
export function drawChainBig(ctx, c, o) {
  const hemo = o.hemo;
  const t = o.t ?? 0;
  const s = o.scale ?? 1;
  const x = o.x, y = o.y;
  for (let i = SICKLE_CHAIN.length - 1; i >= 0; i--) {
    const q = sickBeadPos(hemo, i, x, y, s, t);
    const site = SICKLE_CHAIN[i].site;
    const code = hemo ? hemo.codeAt(i) : SICKLE_CHAIN[i].code;
    const cls = CODE_CLS[code];
    const starred = !!hemo && hemo.patch === i;
    const pop = starred ? 0.2 * Math.sin(clamp01(hemo.patchK) * Math.PI) : 0;
    drawBeadChar(ctx, c, q.x, q.y, q.r * (1 + pop), {
      t, ph: i, col: clsCol(c, cls), face: starred || o.face === i, mood: 'happy',
      sunken: site === 'core', bob: q.u > 0.92 && site === 'surface',
      charge: cls === 'plus' ? 1 : cls === 'minus' ? -1 : 0,
    });
    if (o.sel === i) {
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r + 6, 0, Math.PI * 2);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (starred) drawPatchAt(ctx, c, q.x, q.y, q.r, q.x - 1, q.y, t, hemo.patchK, false);
  }
}

/**
 * The next copy of the protein, just right of the patch. With oxygen on, its side
 * is smooth and the patch has nothing to fit. With oxygen gone its shape shifts, a
 * pocket that matches the patch opens, and the copy moves in so the patch sits in
 * it: copy after copy, that is the stack. Returns where it is, for a scene's label.
 */
export function nextCopyAt(hemo, x, y, s = 1) {
  const q = sickBeadPos(hemo, SIXTH, x, y, s, 0);
  const pr = q.r * 0.58;
  const px = q.x + q.r + 6, py = q.y;
  const rx = 40 * s, ry = 44 * s;
  const docked = !!hemo && hemo.docked;
  const cx = docked ? px + rx - pr * 0.3 : px + pr + 5 * s + rx;
  return { x: cx, y: py, rx, ry, px, py, pr, docked, br: 9.5 * s };
}

/** Draw the next copy from nextCopyAt(). bg is the window colour the pocket shows. */
export function drawNextCopy(ctx, c, n, bg) {
  const mute = mix(c.labelMuted, c.bgSurface, 0.25);
  // a muted clump of beads inside the copy's outline: another folded chain
  const br = n.br, dx = br * 1.95, dy = br * 1.75;
  const beads = [];
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      const bx = n.x + col * dx + (row % 2 ? dx / 2 : 0), by = n.y + row * dy;
      const ex = (bx - n.x) / (n.rx - br * 0.6), ey = (by - n.y) / (n.ry - br * 0.6);
      if (ex * ex + ey * ey > 1) continue;
      if (n.docked && Math.hypot(bx - n.px, by - n.py) < n.pr * 1.3 + br * 0.9) continue;
      beads.push([bx, by]);
    }
  }
  for (const [bx, by] of beads) {
    ctx.beginPath();
    ctx.arc(bx, by + br * 0.22, br, 0, Math.PI * 2);
    ctx.fillStyle = darken(mute, 0.3);
    ctx.fill();
  }
  for (const [bx, by] of beads) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = mute;
    ctx.fill();
  }
  if (!n.docked) return;
  // the pocket: a cup in the left side, the patch's own size
  ctx.beginPath();
  ctx.arc(n.px, n.py, n.pr * 1.3 + 2, -Math.PI * 0.62, Math.PI * 0.62);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A flat clump of the chain, for crowds of carriers. o: { mutant, alpha } */
export function drawMiniChain(ctx, c, x, y, s, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const mute = mix(c.s3, c.bgSurface, 0.42);
  for (let i = SICKLE_CHAIN.length - 1; i >= 0; i--) {
    const p = SICKLE_FOLD[i];
    const code = o.mutant && i === SIXTH ? 'V' : SICKLE_CHAIN[i].code;
    const col = o.dim ? mute : clsCol(c, CODE_CLS[code]);
    const bx = x + p.x * s, by = y + p.y * s, r = 12 * s;
    ctx.beginPath();
    ctx.arc(bx, by + r * 0.2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  if (o.mutant) {
    const p = SICKLE_FOLD[SIXTH];
    drawPatchAt(ctx, c, x + p.x * s, y + p.y * s, 12 * s, x, y, 0, 1, true);
  }
  ctx.restore();
}

/** The iron ring with its four oxygens, the thing every chain has one of. */
export function drawHaem(ctx, c, x, y, r, o = {}) {
  const loaded = o.loaded !== false;
  ctx.beginPath();
  ctx.arc(x, y + 2, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.42);
  ctx.fill();
  if (loaded) {
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + i * (Math.PI / 2);
      const ox = x + Math.cos(a) * r * 0.6, oy = y + Math.sin(a) * r * 0.6;
      ctx.beginPath();
      ctx.arc(ox, oy + 1.3, r * 0.19, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.water, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ox, oy, r * 0.19, 0, Math.PI * 2);
      ctx.fillStyle = c.water;
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.12, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s2, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ellipse(ctx, x - r * 0.16, y - r * 0.17, r * 0.17, r * 0.09, -0.5);
  ctx.fillStyle = lighten(c.s2, 0.55);
  ctx.fill();
}

/** A big bead character for the bench: a face, a ring when it is the chosen one. */
export function drawBead6(ctx, c, x, y, r, bead, o = {}) {
  const t = o.t ?? 0;
  const col = clsCol(c, bead.cls);
  drawBeadChar(ctx, c, x, y, r, {
    t, ph: o.ph ?? 0, col, face: true, mood: o.mood || 'happy',
    charge: bead.cls === 'plus' ? 1 : bead.cls === 'minus' ? -1 : 0,
    bob: !!o.bob,
  });
  if (bead.cls === 'oily' && o.patch) {
    drawPatchAt(ctx, c, x + r * 0.72, y - r * 0.5, r, x, y, t, 1, true);
  }
  if (o.chosen) {
    ctx.beginPath();
    ctx.arc(x, y, r + 8, 0, Math.PI * 2);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (o.tick) drawMark(ctx, c, x + r * 0.9, y - r * 0.9, 0.85, 'tick', c.good);
}

/** A crescent: the sickled red cell, an elongated band with two pointed horns. */
export function crescent(ctx, x, y, r, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1.14, 0.86);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.3 * Math.PI, 1.7 * Math.PI);
  ctx.arc(0, 0, r * 0.52, 1.7 * Math.PI, 0.3 * Math.PI, true);
  ctx.closePath();
  ctx.restore();
}

/**
 * One red cell. A disc is round with a pale centre; past sickK it bends into a
 * crescent and shows a strained face. The protein copies live inside it: loose dots
 * at first, then a stiff rod across the middle. o: { t, ph, sickK, rodK, alpha }
 */
export function drawCell(ctx, c, x, y, r, o = {}) {
  const t = o.t ?? 0;
  const col = o.col ?? c.s6;
  const sk = clamp01(o.sickK ?? 0);
  const pcol = mix(c.s3, c.bgSurface, 0.12);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (sk > 0.04) {
    const r1 = r * (1 + 0.14 * sk);
    crescent(ctx, x, y + 2, r1, (o.rot ?? 0) + 0.5 * sk);
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    crescent(ctx, x, y, r1, (o.rot ?? 0) + 0.5 * sk);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + (o.rot ?? 0) * r * 0.32, y - r * 0.2, r * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
    // a strained face: two squints and a small open mouth
    const ink = darken(col, 0.72);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const s2 of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s2 * r * 0.34 - r * 0.1, y - r * 0.3);
      ctx.lineTo(x + s2 * r * 0.34 + r * 0.1, y - r * 0.18);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.1, r * 0.14, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x, y, r * 0.46, r * 0.32, 0);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fill();
    ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.24, r * 0.13, -0.5);
    ctx.fillStyle = lighten(col, 0.58);
    ctx.fill();
    if (r >= 11) {
      const ink = darken(col, 0.74);
      const blink = Math.sin(t * 1.1 + (o.ph ?? 0) * 2.2) > 0.96 ? 0.2 : 1;
      for (const s2 of [-1, 1]) {
        ellipse(ctx, x + s2 * r * 0.34, y - r * 0.02, r * 0.11, r * 0.13 * blink);
        ctx.fillStyle = ink;
        ctx.fill();
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if ((o.ph ?? 0) > 3) ctx.arc(x, y + r * 0.2, r * 0.12, 0, Math.PI * 2);
      else ctx.arc(x, y + r * 0.16, r * 0.2, 0.16 * Math.PI, 0.84 * Math.PI);
      ctx.stroke();
    }
  }
  // the protein copies inside: loose dots, then a rod through the middle
  const rk = clamp01(o.rodK ?? 0);
  const spread = 0.36 * (1 - rk * 0.72);
  if (rk > 0.06) {
    const bw = r * (0.3 + 0.3 * rk), bh = r * 0.19;
    rr(ctx, x - bw, y - bh / 2 + 1.6, bw * 2, bh, bh / 2);
    ctx.fillStyle = darken(pcol, 0.3);
    ctx.fill();
    rr(ctx, x - bw, y - bh / 2, bw * 2, bh, bh / 2);
    ctx.fillStyle = mix(pcol, c.s2, 0.3 * rk);
    ctx.fill();
  }
  const br = r * 0.17;
  for (const [dx, dy] of [[-spread, 0], [spread, 0], [0, 0.34]]) {
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r + 1.2, br, 0, Math.PI * 2);
    ctx.fillStyle = darken(pcol, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, br, 0, Math.PI * 2);
    ctx.fillStyle = rk > 0.5 ? mix(pcol, c.s2, 0.4) : pcol;
    ctx.fill();
  }
  ctx.restore();
}

// -- The vessel -----------------------------------------------------------------------

export function vesselPath(ctx, b) {
  const cy = (b.y0 + b.y1) / 2, e = (b.y1 - b.y0) / 2;
  ctx.beginPath();
  ctx.moveTo(b.x0, cy - e);
  ctx.bezierCurveTo(b.x0 + 62, cy - e, b.waist - 62, cy - b.waistH, b.waist, cy - b.waistH);
  ctx.bezierCurveTo(b.waist + 62, cy - b.waistH, b.x1 - 62, cy - e, b.x1, cy - e);
  ctx.lineTo(b.x1, cy + e);
  ctx.bezierCurveTo(b.x1 - 62, cy + e, b.waist + 62, cy + b.waistH, b.waist, cy + b.waistH);
  ctx.bezierCurveTo(b.waist - 62, cy + b.waistH, b.x0 + 62, cy + e, b.x0, cy + e);
  ctx.closePath();
}

/** Half-height of the drawn vessel at x. */
export function vesselHalf(b, x) {
  const end = (b.y1 - b.y0) / 2;
  const u = clamp01(1 - Math.abs(x - b.waist) / (b.x1 - b.waist));
  return end - (end - b.waistH) * u;
}

/** Where a cell is drawn: u along the vessel, v across it. A stiff sickled cell lines up. */
export function cellXY(b, cell, sickK = 0) {
  const x = b.x0 + cell.u * (b.x1 - b.x0);
  const v = cell.v * (1 - 0.45 * clamp01(sickK));
  return { x, y: (b.y0 + b.y1) / 2 + v * vesselHalf(b, x) * 0.66 };
}

/** A small chevron in a gap, for a chain of chips. */
export function chevron(ctx, c, x, y, col) {
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 5);
  ctx.lineTo(x + 3, y);
  ctx.lineTo(x - 4, y + 5);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** n filled dots out of max: a count the learner can read at a glance. */
export function drawPips(ctx, c, x, y, n, max, o = {}) {
  const gap = o.gap ?? 15;
  const on = o.on ?? c.warning;
  const off = o.off ?? mix(c.stroke, c.bgSurface, 0.45);
  const x0 = x - ((max - 1) * gap) / 2;
  for (let i = 0; i < max; i++) {
    ctx.beginPath();
    ctx.arc(x0 + i * gap, y + 1, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = darken(off, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x0 + i * gap, y, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = i < n ? on : off;
    ctx.fill();
  }
  return (max - 1) * gap;
}

/** The oxygen dial: a track with a knob. high fills it, low sits at the left. */
export function drawO2Meter(ctx, c, x0, x1, y, level) {
  const high = level !== 'low';
  const p = high ? 1 : 0.16;
  const col = high ? c.good : c.warning;
  const w = x1 - x0;
  rr(ctx, x0, y - 5, w, 10, 5);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.4);
  ctx.fill();
  rr(ctx, x0, y - 5, Math.max(12, w * p), 10, 5);
  ctx.fillStyle = mix(c.bgSurface, col, 0.45);
  ctx.fill();
  const kx = x0 + Math.max(12, w * p);
  ctx.beginPath();
  ctx.arc(kx, y + 2, 11, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(kx, y, 11, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, kx - 3.4, y - 3.6, 3.6, 2, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

/**
 * The gene tape: two rails and its base-pair rungs, the sixth codon lit up, and the
 * ribosome walking to it. Rungs are strokes, never fillRect strips, so no rung can
 * read as the container of a chip. o: { x0, x1, y0, y1, n, hotA, hotB, ribo, t }
 */
export function drawTape(ctx, c, o) {
  const { x0, x1, y0, y1, n = 28, hotA = 10, hotB = 12 } = o;
  const pitch = (x1 - x0) / (n - 1);
  const hx0 = x0 + hotA * pitch, hx1 = x0 + hotB * pitch;
  rr(ctx, hx0 - 8, y0 - 10, hx1 - hx0 + 16, y1 - y0 + 20, 8);
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.38);
  ctx.fill();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const x = x0 + i * pitch;
    const hot = i >= hotA && i <= hotB;
    ctx.strokeStyle = hot ? c.warning : mix(c.stroke, c.bgSurface, 0.05);
    ctx.lineWidth = hot ? 4 : 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
  }
  const rail = mix(c.s5, c.bgDeep, 0.25);
  for (const y of [y0, y1]) {
    rr(ctx, x0 - 2, y - 1.5, x1 - x0 + 4, 5, 2.5);
    ctx.fillStyle = darken(rail, 0.3);
    ctx.fill();
    rr(ctx, x0 - 2, y - 2.5, x1 - x0 + 4, 5, 2.5);
    ctx.fillStyle = rail;
    ctx.fill();
  }
  if (o.ribo != null) {
    const rx = x0 + o.ribo * (x1 - x0);
    const cy = (y0 + y1) / 2;
    const lobe = (lx, lr, col) => {
      ctx.beginPath();
      ctx.arc(lx, cy + 2, lr, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.32);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(lx, cy, lr, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ellipse(ctx, lx - lr * 0.32, cy - lr * 0.38, lr * 0.28, lr * 0.15, -0.5);
      ctx.fillStyle = lighten(col, 0.5);
      ctx.fill();
    };
    lobe(rx - 5, 12, c.s4);
    lobe(rx + 12, 8.5, c.s1);
  }
}

/** One codon, as three letters on a card, with the middle one lit. */
export function drawCodon(ctx, c, x, y, letters, o = {}) {
  const w = o.w ?? 84, h = o.h ?? 34;
  const mid = o.mid ?? 1;
  const flash = clamp01(o.flash ?? 0);
  drawCard(ctx, c, x, y, w, h);
  if (mid >= 0) {
    const lx = x + w / 2 + (mid - 1) * 23;
    rr(ctx, lx - 13, y + 3, 26, h - 6, 6);
    ctx.fillStyle = mix(c.bgDeep, flash > 0.05 ? c.good : c.warning, 0.62 + 0.28 * flash);
    ctx.fill();
  }
  for (let i = 0; i < letters.length; i++) {
    const lx = x + w / 2 + (i - 1) * 23;
    ctx.fillStyle = i === mid ? c.bgDeep : c.label;
    ctx.font = font(c, 800, 19, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letters[i], lx, y + h / 2 + 1);
  }
  return { w, h };
}

/**
 * A card with a water window in it and the chain inside. o: {
 *   x, y, scale, hemo, t, sel        one chain, folded
 *   four: [{x,y,s,mutant}]           four chains, each with its own iron ring
 *   haem: {x, y, r}                  the iron ring inset for the one-chain case
 *   loaded                           false when the ring has let its oxygen go
 *   next                             draw the next copy beside the patch (nextCopyAt)
 * }
 * Returns the next copy's place when it was drawn, else null.
 */
export function drawChainPanel(ctx, c, box, o = {}) {
  const t = o.t ?? 0;
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const wy = box.y + 36, wh = box.h - 80;
  ctx.save();
  rr(ctx, box.x + 8, wy, box.w - 16, wh, 8);
  ctx.clip();
  const bg = mix(c.bgSurface, c.water, 0.15);
  ctx.fillStyle = bg;
  ctx.fillRect(box.x + 8, wy, box.w - 16, wh);
  let next = null;
  if (o.four) {
    for (const q of o.four) {
      drawMiniChain(ctx, c, q.x, q.y, q.s, { mutant: !!q.mutant });
      drawHaem(ctx, c, q.x, q.y, 9, { loaded: o.loaded !== false });
    }
  } else {
    if (o.next && o.hemo && o.hemo.patch >= 0) {
      next = nextCopyAt(o.hemo, o.x, o.y, o.scale ?? 1);
      drawNextCopy(ctx, c, next, bg);
    }
    drawChainBig(ctx, c, { x: o.x, y: o.y, scale: o.scale ?? 1, hemo: o.hemo, t, sel: o.sel ?? -1 });
    if (o.haem) drawHaem(ctx, c, o.haem.x, o.haem.y, o.haem.r, { loaded: o.loaded !== false });
  }
  ctx.restore();
  return next;
}

/**
 * The blood panel: the vessel, the cells inside it, and the shutter that keeps them
 * out of sight until the learner opens it. o: { silent, shut, hint }
 */
export function drawVesselPanel(ctx, c, box, b, vessel, t, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const open = vessel.shut <= 0 && !o.shut;
  ctx.save();
  vesselPath(ctx, b);
  ctx.save();
  ctx.translate(0, 4);
  vesselPath(ctx, b);
  ctx.fillStyle = darken(c.s6, 0.55);
  ctx.fill();
  ctx.restore();
  vesselPath(ctx, b);
  ctx.fillStyle = mix(c.bgSurface, c.s6, 0.2);
  ctx.fill();
  ctx.clip();
  if (open && vessel.busy) {
    // the blood running: short streaks that move while the run does
    ctx.strokeStyle = mix(c.bgSurface, c.s6, 0.5);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const span = b.x1 - b.x0 - 80;
    for (let i = 0; i < 4; i++) {
      const y = b.y0 + 26 + i * ((b.y1 - b.y0 - 52) / 3);
      const x = b.x0 + 30 + ((i * 83 + t * 44) % span);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 30, y);
      ctx.stroke();
    }
  }
  if (open) {
    for (const q of vessel.cells) {
      const gone = q === vessel.popCell && vessel.pop > 0;
      const a = gone ? Math.max(0, 1 - vessel.pop * 1.6) : 1;
      if (a <= 0.02) continue;
      const p = cellXY(b, q, q.sickK);
      drawCell(ctx, c, p.x, p.y, b.r, { t, ph: q.ph, sickK: q.sickK, rodK: vessel.rodK, rot: q.rot, alpha: a });
    }
    if (vessel.pop > 0 && vessel.pop < 0.62 && vessel.popCell) {
      const p = cellXY(b, vessel.popCell, 1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, b.r * 0.7 + 26 * vessel.pop, 0, Math.PI * 2);
      ctx.strokeStyle = mix(c.bgSurface, c.bad, 0.7);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  ctx.restore();
  // once cells are sickled, two marks point at the narrow point
  if (open && vessel.sickled > 0) {
    const cy = (b.y0 + b.y1) / 2;
    for (const s2 of [-1, 1]) {
      const ay = cy + s2 * (b.waistH + 15);
      ctx.beginPath();
      ctx.moveTo(b.waist - 7, ay - s2 * 6);
      ctx.lineTo(b.waist, ay);
      ctx.lineTo(b.waist + 7, ay - s2 * 6);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }
  vesselPath(ctx, b);
  ctx.strokeStyle = darken(c.s6, 0.4);
  ctx.lineWidth = 4;
  ctx.stroke();
  vesselPath(ctx, b);
  ctx.strokeStyle = c.s6;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (!open) {
    // the vessel waiting behind the shutter, so the learner can see what is shut
    vesselPath(ctx, b);
    ctx.fillStyle = mix(c.bgSurface, c.s6, 0.3);
    ctx.fill();
    ctx.strokeStyle = mix(c.bgSurface, c.s6, 0.7);
    ctx.lineWidth = 3;
    ctx.stroke();
    rr(ctx, box.x + 8, box.y + 8, box.w - 16, box.h - 16, 9);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.3);
    ctx.fill();
  }
  return open;
}

