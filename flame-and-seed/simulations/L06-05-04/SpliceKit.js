/**
 * SpliceKit - lesson L06-05-04, "One letter off": the two sabotages Ajji hands
 * over. The editor of L06-05-02 is here again, but the cut is forced one letter
 * off target, and beside it stands the bacterium, with no nucleus and no
 * editing, whose ribosomes work on a copy that is still being written.
 *
 * The Kit holds:
 *   GENE          one gene: exon 1, one intron, exon 2 (which ends in the stop).
 *   CUTS          the three ways the machine can make the join: on target, one
 *                 letter early, one letter late.
 *   readMessage   the whole model: split a message into codons, name the beads,
 *                 find the stop.
 *   SpliceRun     the editor run: splice, export through the pore, then read the
 *                 message codon by codon and build the chain.
 *   RaceRun       the timing race: the bacterium's first protein against the
 *                 plant cell's, both on one screen clock.
 *   drawPreMrna   the fresh copy, exons shaded, the intron as a pale band with
 *                 the two boundary signs flagged.
 *   drawMachine   the splicing machine: two lobes, a face, a scissor and a glue
 *                 tab, working the join.
 *   drawMature    the exported message: cap, letters, the join band, a tail of
 *                 A's.
 *   drawRibo      the ribosome: a small lobe under the message, a big lobe over
 *                 it, a face that follows the codon being read.
 *   drawFrameRuler the three-in-threes marks under the message.
 *   drawChain     the chain: beads, bonds, and a red cross on every bead the
 *                 off-target cut has changed.
 *   drawEnvelope  the nuclear wall: two bilayers and a pore.
 *   drawBacterium a rod with its DNA on spools and no wall at all.
 *   drawPlantCell the cell with a nucleus, and a ribosome waiting outside it.
 *   drawKabir     the cast, from shared/CastKit.
 *
 * Not a scene: no class here extends StoryScene. Colours are theme tokens and
 * mixes of them only.
 */
import {
  W, H, rr, stadium, ellipse, blob, font, pill, popAt, leader, sparkle,
  mix, alpha, darken, lighten, outBack, drawCard, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import {
  beadOfCodon, isStopCodon, aaName, chainBead, drawMark,
} from '../L06-03-02/CodebreakerKit.js';
import {
  drawRnaToken, rnaCol, drawCopyist, drawEndFlag, drawProtein, arrow,
} from '../L06-02-02/TranscribeKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawMicrobe, drawClockIcon } from '../shared/StoryKit.js';

export {
  aaName, chainBead, drawMark, drawRnaToken, rnaCol, drawKabir, drawProtein,
  arrow, drawEndFlag, drawCopyist, drawMicrobe, drawClockIcon,
};

// -- The gene ----------------------------------------------------------------

/**
 * One gene's copy, written out. The intron is drawn as a band with only its two
 * ends lettered, because only the two letters at the join can change the
 * answer; the Lens card says so.
 */
export const GENE = {
  exon1: 'AUGAUU',                // 6 nt: the start codon and one more
  intron: 'AUCUACGCGUAG',         // 12 nt: the junk stretch between the pieces
  exon2: 'CUUAGCAUAGGAUAA',       // 15 nt: four codons and the stop
};
export const PRE = GENE.exon1 + GENE.intron + GENE.exon2;
export const E1N = GENE.exon1.length;
export const JOIN_AT = E1N;              // the mature message's join column
export const DRAW_N = E1N + 2 + GENE.exon2.length;   // letters actually drawn

/** The three joins the machine can make. off is how far the cut is from target. */
export const CUTS = {
  target: { id: 'target', tag: 'on target', off: 0, note: 'frame kept' },
  early: { id: 'early', tag: 'one letter early', off: -1, note: 'frame lost' },
  late: { id: 'late', tag: 'one letter late', off: 1, note: 'frame lost' },
};
export const CUT_LIST = ['target', 'early', 'late'];

/** The mature message each cut produces: a deletion, or an insertion. */
export function messageFor(cut) {
  if (cut === 'early') return GENE.exon1.slice(0, -1) + GENE.exon2;
  if (cut === 'late') return GENE.exon1 + GENE.intron[0] + GENE.exon2;
  return GENE.exon1 + GENE.exon2;
}

/**
 * The model. A message is read in threes from its first letter; the first stop
 * ends the chain. Returns the codons, the beads they name, the stop and where
 * it landed.
 */
export function readMessage(msg) {
  const codons = [];
  const beads = [];
  let stop = null;
  let stopAt = -1;
  for (let i = 0; i + 3 <= msg.length; i += 3) {
    const c = msg.slice(i, i + 3);
    codons.push(c);
    if (isStopCodon(c)) { stop = c; stopAt = beads.length; break; }
    beads.push(beadOfCodon(c));
  }
  return { codons, beads, stop, stopAt };
}

/** The reading a correct join gives: the reference every other join is judged against. */
export const TARGET = readMessage(messageFor('target'));

/** The first bead a given join gets wrong, or -1 when it gets them all right. */
export function firstWrong(beads) {
  for (let i = 0; i < beads.length; i++) if (beads[i] !== TARGET.beads[i]) return i;
  return -1;
}

// -- The editor run ----------------------------------------------------------

export const SPLICE_S = 1.4;      // the machine closing and the intron lifting out
export const EXPORT_S = 1.0;      // the mature message leaving through the pore
export const CODON_S = 0.44;      // one codon read on screen
export const CHAIN_S = 0.32;      // a bead flying from the P site to the chain

/**
 * The editor's run. idle -> splice -> export -> read -> done. `shown` is how
 * many codons the ribosome has read, so the chain grows one bead at a time and
 * the stop lands last.
 */
export class SpliceRun {
  constructor(cut = 'early') { this.reset(cut); }

  reset(cut = 'early') {
    this.cut = CUTS[cut] ? cut : 'early';
    this.msg = messageFor(this.cut);
    const r = readMessage(this.msg);
    this.codons = r.codons;
    this.beads = r.beads;
    this.stop = r.stop;
    this.stopAt = r.stopAt;
    this.wrongAt = firstWrong(r.beads);
    this.phase = 'idle';
    this.t = 0;
    this.shown = 0;
    this.done = false;
  }

  get busy() { return this.phase !== 'idle' && !this.done; }

  /** The beads the chain shows for the codons read so far. */
  get beadsShown() { return this.stopAt < 0 ? this.shown : Math.min(this.shown, this.stopAt); }

  /** 0..1 through the splice or the export, for the machine and the pore. */
  get phaseU() {
    if (this.phase === 'splice') return Math.min(1, this.t / SPLICE_S);
    if (this.phase === 'export') return Math.min(1, this.t / EXPORT_S);
    return 0;
  }

  start() {
    this.t = 0;
    this.shown = 0;
    this.done = false;
    this.phase = 'splice';
  }

  /** Advance by d seconds; returns 'splice' | 'export' | 'done' at a phase end. */
  step(d) {
    if (this.phase === 'idle' || this.done) return null;
    this.t += d;
    if (this.phase === 'splice') {
      if (this.t >= SPLICE_S) { this.t -= SPLICE_S; this.phase = 'export'; return 'splice'; }
      return null;
    }
    if (this.phase === 'export') {
      if (this.t >= EXPORT_S) { this.t -= EXPORT_S; this.phase = 'read'; return 'export'; }
      return null;
    }
    const n = this.codons.length;
    this.shown = Math.min(n, Math.floor(this.t / CODON_S) + 1);
    if (this.shown >= n) { this.shown = n; this.done = true; return 'done'; }
    return null;
  }
}

// -- The timing race ---------------------------------------------------------

/** One screen second is this many cell seconds; a chip says so. */
export const TIME_SCALE = 40;
export const BACT_S = 1.5;        // 60 cell seconds: about a minute, as the slide says
export const PLANT_S = 6.0;       // 240 cell seconds: four minutes, splice and export included
export const BACT_MIN = BACT_S * TIME_SCALE / 60;
export const PLANT_MIN = PLANT_S * TIME_SCALE / 60;
export const DOUBBLE_MIN = 20;    // the slide's number: a bacterium doubles every twenty minutes

/** What each cell is doing, and when: drawn as a chip, so each step is a beat. */
export const BACT_STEPS = [
  { at: 0.0, tag: 'copying' },
  { at: 0.5, tag: 'reading too' },
];
// Capping comes first: the 5' cap goes on while the transcript is still being
// written, and the splicing machine needs it to pick the front boundary. Only the
// order is real; the `at` values are screen seconds.
export const PLANT_STEPS = [
  { at: 0.0, tag: 'copying' },
  { at: 1.2, tag: 'capping' },
  { at: 2.6, tag: 'splicing' },
  { at: 3.2, tag: 'tail' },
  { at: 4.0, tag: 'export' },
  { at: 4.6, tag: 'reading' },
];

/** The index of a named step, so the room never draws against a hard-coded one. */
const stepIx = (steps, tag) => steps.findIndex((s) => s.tag === tag);
/** The machine shows from the splicing step; the ribosome works from the exit. */
export const PLANT_SPLICE_IX = stepIx(PLANT_STEPS, 'splicing');
export const PLANT_EXPORT_IX = stepIx(PLANT_STEPS, 'export');

const stepAt = (steps, t) => {
  let k = 0;
  for (let i = 0; i < steps.length; i++) if (t >= steps[i].at) k = i;
  return k;
};

/**
 * The race. Both cells start together on one screen clock; the bacterium's first
 * protein lands at BACT_S and the plant cell's at PLANT_S, and the cell seconds
 * are TIME_SCALE times the screen seconds.
 */
export class RaceRun {
  constructor() { this.reset(); }

  reset() {
    this.t = 0;
    this.on = false;
    this.bactAt = -1;
    this.plantAt = -1;
  }

  /** Busy until BOTH cells have made their first protein, so both clocks land. */
  get busy() { return this.on && (this.bactAt < 0 || this.plantAt < 0); }
  get done() { return this.on && this.bactAt >= 0 && this.plantAt >= 0; }
  bactStep() { return stepAt(BACT_STEPS, Math.min(this.t, BACT_S)); }
  plantStep() { return stepAt(PLANT_STEPS, Math.min(this.t, PLANT_S)); }

  start() {
    this.reset();
    this.on = true;
  }

  /** Advance; returns 'bact' | 'plant' the frame a first protein is finished. */
  step(d) {
    if (this.done || !this.on) return null;
    this.t += d;
    if (this.bactAt < 0 && this.t >= BACT_S) { this.bactAt = this.t; return 'bact'; }
    if (this.plantAt < 0 && this.t >= PLANT_S) { this.plantAt = this.t; return 'plant'; }
    return null;
  }
}

// -- Layout ------------------------------------------------------------------

export const STRIP = { x0: 36, y: 128, pitch: 24, r: 9, iw: 64 };
export const MAT = { x0: 48, y: 248, pitch: 22, r: 9, capW: 26, tailN: 3 };
export const BENCH = {
  x0: 64, y: 344, pitch: 34, r: 12, n: 9,
  chainY: 430, chainPitch: 46, chainR: 15,          // the chain this cut makes
  ghostY: 392, ghostPitch: 30, ghostR: 10,          // the chain a right join makes
};
export const CARD_A = { x: 20, y: 40, w: 640, h: 150 };
export const CARD_B = { x: 20, y: 200, w: 640, h: 76 };
export const CARD_C = { x: 20, y: 286, w: 640, h: 168 };
export const SHELF_Y = 490;
export const ROOM = {
  l: { x: 20, y: 44, w: 316, h: 246 },
  r: { x: 344, y: 44, w: 316, h: 246 },
  cl: { x: 20, y: 302, w: 316, h: 124 },
  cr: { x: 344, y: 302, w: 316, h: 124 },
};
/** Inside a room: the title row, where the cell sits, and the copy's own row. */
export const IN_ROOM = { titleY: 58, cellY: 150, copyY: 216, chipY: 268 };
export const ROOM_CHIPS = 448;
export const CARD_D = { x: 20, y: 258, w: 640, h: 182 };
export const NAILS_Y = 430;

// -- The fresh copy ----------------------------------------------------------

/** Where drawn letter `i` of the copy sits. Exons are lettered, the intron is not. */
export function copyX(o, i) {
  const x0 = o.x0 ?? STRIP.x0;
  const pitch = o.pitch ?? STRIP.pitch;
  const iw = o.iw ?? STRIP.iw;
  if (i < E1N) return x0 + i * pitch;
  if (i < E1N + 2) return x0 + E1N * pitch + (i - E1N + 0.5) * pitch;
  return x0 + E1N * pitch + iw + 12 + (i - E1N - 2) * pitch;
}

const intrL = (o) => copyX(o, E1N) - (o.pitch ?? STRIP.pitch) * 0.62;
const intrR = (o) => copyX(o, E1N + 1) + (o.pitch ?? STRIP.pitch) * 0.62;

/**
 * The fresh copy. Exon letters stand on a lit band, the intron on a pale one
 * with a wave through it, and the two boundary signs are flagged. `open` is how
 * far the machine has pulled the intron loop out, 0..1.
 */
export function drawPreMrna(ctx, c, o = {}) {
  const x0 = o.x0 ?? STRIP.x0;
  const y = o.y ?? STRIP.y;
  const pitch = o.pitch ?? STRIP.pitch;
  const r = o.r ?? STRIP.r;
  const iw = o.iw ?? STRIP.iw;
  const open = o.open ?? 0;
  const t = o.t ?? 0;
  const ex = o.exonCol ?? c.s1;
  const inC = o.intronCol ?? mix(c.warning, c.bgSurface, 0.4);

  const lx = copyX(o, 0) - pitch * 0.55;
  const rx1 = copyX(o, E1N - 1) + pitch * 0.55;
  const lx2 = copyX(o, E1N + 2) - pitch * 0.55;
  const rx2 = copyX(o, DRAW_N - 1) + pitch * 0.55;
  for (const [a, b] of [[lx, rx1], [lx2, rx2]]) {
    rr(ctx, a, y - r - 7, b - a, (r + 7) * 2, 9);
    ctx.fillStyle = darken(ex, 0.55);
    ctx.fill();
    rr(ctx, a, y - r - 10, b - a, (r + 7) * 2, 9);
    ctx.fillStyle = mix(ex, c.bgSurface, 0.62);
    ctx.fill();
  }

  const a = intrL(o) - open * 14;
  const b = intrR(o) + open * 14;
  const mid = (a + b) / 2 - open * 20;
  ctx.beginPath();
  ctx.moveTo(a, y - r - 6);
  ctx.quadraticCurveTo(mid, y - r - 30 - open * 16, b, y - r - 6);
  ctx.lineTo(b, y + r + 6);
  ctx.quadraticCurveTo(mid, y + r + 20 - open * 16, a, y + r + 6);
  ctx.closePath();
  ctx.fillStyle = darken(inC, 0.6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(a, y - r - 11);
  ctx.quadraticCurveTo(mid, y - r - 35 - open * 16, b, y - r - 11);
  ctx.lineTo(b, y + r + 1);
  ctx.quadraticCurveTo(mid, y + r + 15 - open * 16, a, y + r + 1);
  ctx.closePath();
  ctx.fillStyle = mix(inC, c.bgSurface, 0.28);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = mix(inC, c.bgDeep, 0.3);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    const px = a + (b - a) * u;
    const py = y + Math.sin(u * Math.PI * 3 + t) * (r * 0.42);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  drawEndFlag(ctx, c, a + 6, y + r + 24, c.s3);
  drawEndFlag(ctx, c, b - 6, y + r + 24, c.s3);

  for (let i = 0; i < E1N; i++) drawRnaToken(ctx, c, GENE.exon1[i], copyX(o, i), y, r, {});
  for (let i = 0; i < GENE.exon2.length; i++) {
    drawRnaToken(ctx, c, GENE.exon2[i], copyX(o, E1N + 2 + i), y, r, {});
  }
  drawRnaToken(ctx, c, GENE.intron[0], copyX(o, E1N), y, r, {});
  drawRnaToken(ctx, c, GENE.intron[GENE.intron.length - 1], copyX(o, E1N + 1), y, r, {});
}

/** A red mark on the letter the cut missed, one column to the left or the right. */
export function drawCutMark(ctx, c, o = {}) {
  if (!o.cut || o.cut === 'target') return;
  const y = o.y ?? STRIP.y;
  const r = o.r ?? STRIP.r;
  const idx = o.cut === 'early' ? E1N - 1 : E1N;
  const x = copyX(o, idx);
  const k = o.k ?? 1;
  ctx.save();
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, r + 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 6 * k, y - 6 * k);
  ctx.lineTo(x + 6 * k, y + 6 * k);
  ctx.moveTo(x + 6 * k, y - 6 * k);
  ctx.lineTo(x - 6 * k, y + 6 * k);
  ctx.stroke();
  ctx.restore();
}

// -- The splicing machine ----------------------------------------------------

/**
 * The splicing machine, as L06-05-02 drew it: a two-lobed complex of RNA and
 * protein, a scissor in one hand and a glue tab in the other, and a face that
 * squints as it works. o: { s, work 0..1, grip 0..1, col }
 */
export function drawMachine(ctx, c, x, y, t, o = {}) {
  const s = o.s ?? 1;
  const work = o.work ?? 0;
  const grip = o.grip ?? 0;
  const col = o.col ?? c.s5;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  ctx.save();
  ctx.translate(-40, 12);
  ctx.rotate(-0.5 + grip * 0.5);
  ctx.strokeStyle = darken(c.stroke, 0.1);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-9, -8 * d);
    ctx.lineTo(9, 8 * d);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 11, 4, 0, Math.PI * 2);
  ctx.fillStyle = c.stroke;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(40, 12);
  ctx.rotate(0.5 - grip * 0.5);
  rr(ctx, -11, -8, 22, 18, 5);
  ctx.fillStyle = darken(c.s3, 0.35);
  ctx.fill();
  rr(ctx, -11, -11, 22, 18, 5);
  ctx.fillStyle = c.s3;
  ctx.fill();
  ellipse(ctx, 0, -2, 5, 3.4, 0);
  ctx.fillStyle = lighten(c.s3, 0.5);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * 26, 2);
    ctx.quadraticCurveTo(d * 38, 6, d * 40, 12);
    ctx.stroke();
  }

  ctx.beginPath();
  blob(ctx, 0, 20, 34, 15, 7, 0.06, t * 1.1);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, 0, 16, 34, 15, 7, 0.06, t * 1.1);
  ctx.fillStyle = mix(col, c.bgDeep, 0.25);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, 0, -4, 36, 27, 9, 0.05, t * 0.9 + 2.2);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, 0, -8, 36, 27, 9, 0.05, t * 0.9 + 2.2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -13, -20, 12, 6, -0.5);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();

  const squint = work > 0.35;
  for (const d of [-1, 1]) {
    if (squint) {
      ctx.strokeStyle = darken(col, 0.75);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(d * 12 - 6, -6);
      ctx.lineTo(d * 12 + 5, -10);
      ctx.stroke();
    } else {
      ellipse(ctx, d * 12, -8, 6, 7.5, 0);
      ctx.fillStyle = lighten(col, 0.8);
      ctx.fill();
      ellipse(ctx, d * 12 + 1.5, -7, 3.2, 3.8, 0);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
  }
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (work > 0.35) ellipse(ctx, 0, 4, 5, 4.5);
  else ctx.arc(0, 1, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  sparkle(ctx, 0, -40, 5 + 3 * work, work > 0.05 ? c.warning : mix(col, c.bgDeep, 0.4));
  ctx.restore();
}

// -- The mature message ------------------------------------------------------

/** Where letter `i` of the mature message sits, cap included. */
export function matX(o, i) {
  const x0 = o.x0 ?? MAT.x0;
  const pitch = o.pitch ?? MAT.pitch;
  return x0 + (o.capW ?? MAT.capW) + 12 + i * pitch;
}

/**
 * The exported message: a cap on the front end, the letters, a bright band on
 * the join, and a short run of A's for the hundred really there.
 */
export function drawMature(ctx, c, o = {}) {
  const x0 = o.x0 ?? MAT.x0;
  const y = o.y ?? MAT.y;
  const pitch = o.pitch ?? MAT.pitch;
  const r = o.r ?? MAT.r;
  const capW = o.capW ?? MAT.capW;
  const msg = o.msg ?? messageFor('target');
  const n = Math.min(o.n ?? msg.length, msg.length);
  const tailN = o.tailN ?? MAT.tailN;

  const cx = x0 + capW / 2;
  ctx.beginPath();
  ctx.moveTo(cx, y - r - 4);
  ctx.lineTo(cx + capW / 2 + 2, y);
  ctx.lineTo(cx, y + r + 4);
  ctx.lineTo(cx - capW / 2 - 2, y);
  ctx.closePath();
  ctx.fillStyle = darken(c.s7, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, y - r - 8);
  ctx.lineTo(cx + capW / 2 - 1, y - 3);
  ctx.lineTo(cx, y + r);
  ctx.lineTo(cx - capW / 2 + 1, y - 3);
  ctx.closePath();
  ctx.fillStyle = c.s7;
  ctx.fill();
  ellipse(ctx, cx - 2, y - 3, 3.4, 3.4, 0);
  ctx.fillStyle = lighten(c.s7, 0.55);
  ctx.fill();

  for (let i = 0; i < n; i++) drawRnaToken(ctx, c, msg[i], matX(o, i), y, r, {});
  if (n === 0) { if (o.join !== false) return; return; }
  for (let k = 0; k < tailN; k++) {
    drawRnaToken(ctx, c, 'A', matX(o, n + k), y, r, {});
  }
  const tw = matX(o, n + tailN) + 3;
  ctx.save();
  ctx.strokeStyle = mix(c.stroke, c.bgSurface, 0.4);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    const u = i / 6;
    i ? ctx.lineTo(tw + u * 26, y + Math.sin(u * Math.PI * 2) * 4) : ctx.moveTo(tw, y);
  }
  ctx.stroke();
  ctx.restore();

  if (o.join !== false) {
    const jx = Math.round(matX(o, JOIN_AT) - pitch * 0.5);
    const h = (r + 9) * 2;
    rr(ctx, jx - 3, y - r - 9, 6, h, 3);
    ctx.fillStyle = darken(c.accent, 0.45);
    ctx.fill();
    rr(ctx, jx - 3, y - r - 12, 6, h, 3);
    ctx.fillStyle = c.accent;
    ctx.fill();
  }
}

// -- The ribosome ------------------------------------------------------------

/**
 * The ribosome: a small lobe under the strip, a big lobe over it, and a face
 * that looks down at the codon in the right-hand slot. o: { s, work 0..1, col }
 */
export function drawRibo(ctx, c, x, y, t, o = {}) {
  const s = o.s ?? 1;
  const work = o.work ?? 0;
  const col = o.col ?? c.s5;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  blob(ctx, 0, 24, 40, 15, 7, 0.05, t * 1.1);
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, 0, 20, 40, 15, 7, 0.05, t * 1.1);
  ctx.fillStyle = mix(col, c.bgDeep, 0.3);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, 0, -6, 44, 32, 9, 0.05, t * 0.9 + 2.4);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, 0, -10, 44, 32, 9, 0.05, t * 0.9 + 2.4);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -16, -26, 14, 7, -0.5);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  const blink = Math.sin(t * 1.3) > 0.96 ? 0.2 : 1;
  for (const d of [-1, 1]) {
    ellipse(ctx, d * 15, -10, 7, 8.5 * blink, 0);
    ctx.fillStyle = lighten(col, 0.82);
    ctx.fill();
    ellipse(ctx, d * 15 + 1, -9, 3.6, 4.4 * blink, 0);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (work > 0.4) ellipse(ctx, 0, 4, 5.5, 5);
  else ctx.arc(0, 0, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

// -- The three-in-threes marks and the chain --------------------------------

/**
 * The frame ruler: a tick under every codon, so the learner can see the reading
 * in threes with nothing marking it. Codons from `wrongAt` on are red.
 */
export function drawFrameRuler(ctx, c, o = {}) {
  const x0 = o.x0 ?? BENCH.x0;
  const pitch = o.pitch ?? BENCH.pitch;
  const y = o.y ?? (BENCH.y + 22);
  const n = o.n ?? 0;
  const wrongAt = o.wrongAt ?? -1;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * pitch;
    const col = i >= wrongAt && wrongAt >= 0 ? c.bad : c.accent;
    stadium(ctx, x - pitch * 0.42, y, pitch * 0.84, 7);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    stadium(ctx, x - pitch * 0.42, y - 2, pitch * 0.84, 7);
    ctx.fillStyle = col;
    ctx.fill();
  }
  if (n > 0) {
    const lx = o.labelX ?? W - 36;
    pill(ctx, c, 'in threes', lx, o.labelY ?? y - 2, { bg: c.labelMuted, size: 14, align: o.align ?? 'right' });
  }
}

/**
 * The chain: beads joined by bonds, a red cross on every bead the off-target
 * cut changed, and the stop as a red bar where the ribosome let go.
 */
export function drawChain(ctx, c, o = {}) {
  const beads = o.beads ?? [];
  if (o.dim) ctx.save();
  const n = Math.min(o.n ?? beads.length, beads.length);
  const cx = o.cx ?? (BENCH.x0 + BENCH.n * BENCH.pitch / 2);
  const y = o.y ?? BENCH.chainY;
  const pitch = o.pitch ?? BENCH.chainPitch;
  const r = o.r ?? BENCH.chainR;
  const wrongAt = o.wrongAt ?? -1;
  const stopAt = o.stopAt ?? -1;
  const xAt = (i) => cx + (i - (n - 1) / 2) * pitch;

  for (let i = 0; i < n; i++) {
    if (i < n - 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xAt(i) + r * 0.8, y);
      ctx.lineTo(xAt(i + 1) - r * 0.8, y);
      ctx.strokeStyle = darken(c.stroke, 0.15);
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = alpha(c.stroke, 0.95);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    chainBead(ctx, c, beads[i], xAt(i), y, r, { dim: true });
    if (wrongAt >= 0 && i >= wrongAt) drawMark(ctx, c, xAt(i) + r * 0.84, y - r * 0.84, false, 8);
  }
  if (o.dim) ctx.restore();
  if (o.showStop && stopAt >= 0 && n > 0) {
    const sx = xAt(Math.min(n - 1, stopAt)) + pitch * 0.5;
    rr(ctx, sx - 4, y - r - 1, 8, r * 2 + 2, 4);
    ctx.fillStyle = darken(c.bad, 0.35);
    ctx.fill();
    rr(ctx, sx - 4, y - r - 4, 8, r * 2 + 2, 4);
    ctx.fillStyle = c.bad;
    ctx.fill();
  }
}

// -- The two rooms -----------------------------------------------------------

/** The nuclear wall: two bilayers with a pore complex drawn as a ring of beads. */
export function drawEnvelope(ctx, c, x, y, r, o = {}) {
  const pore = o.pore ?? 0;
  const col = o.col ?? c.s5;
  for (const k of [0, 1]) {
    const rad = r - k * 9;
    ctx.beginPath();
    ctx.arc(x, y, rad, pore - 0.26, pore + 0.26);
    ctx.arc(x, y, rad - 8, pore + 0.26, pore - 0.26, true);
    ctx.closePath();
    ctx.fillStyle = k ? mix(col, c.bgSurface, 0.15) : darken(col, 0.3);
    ctx.fill();
  }
  drawPoreRing(ctx, c, x, y, r - 4);
}

/** The pore's ring of eight beads, drawn on its own so a message can pass through. */
export function drawPoreRing(ctx, c, x, y, r) {
  for (let i = 0; i < 8; i++) {
    const a = 0.06 - 0.2 + (i / 7) * 0.4;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s3, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py - 1.5, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.s3;
    ctx.fill();
  }
}

/** A bacterium: a rod with its DNA on two spools, no envelope, no pore, and a face. */
export function drawBacterium(ctx, c, x, y, rx, ry, t, o = {}) {
  const col = o.col ?? c.s3;
  ctx.save();
  ctx.translate(x, y);
  stadium(ctx, -rx, -ry + 6, rx * 2, ry * 2);
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  stadium(ctx, -rx, -ry, rx * 2, ry * 2);
  ctx.fillStyle = mix(col, c.bgSurface, 0.35);
  ctx.fill();
  ellipse(ctx, -rx * 0.42, -ry * 0.45, rx * 0.3, ry * 0.22, -0.28);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
  for (const [sx, sy] of [[-rx * 0.3, -ry * 0.12], [rx * 0.34, ry * 0.18]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 15, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s1, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, sy - 2, 12, 0, Math.PI * 2);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = mix(c.s2, c.bgDeep, 0.15);
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(sx, sy - 2, 9 - i * 3, 10 - i * 3.2, 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  const ink = darken(col, 0.8);
  for (const d of [-1, 1]) {
    ellipse(ctx, -rx * 0.66 + d * 11, -ry * 0.12, 6, 7, 0);
    ctx.fillStyle = lighten(col, 0.85);
    ctx.fill();
    ellipse(ctx, -rx * 0.66 + d * 11 + 1.5, -ry * 0.1, 3.2, 3.8, 0);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-rx * 0.66, ry * 0.2, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** A plant cell: a round cell with a nucleus inside it, the copy worked on in there. */
export function drawPlantCell(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s3;
  ctx.save();
  blob(ctx, x, y + 5, r, r * 0.94, 9, 0.03, 1.4);
  ctx.fillStyle = darken(col, 0.55);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 9, 0.03, 1.4);
  ctx.fillStyle = mix(col, c.bgSurface, 0.62);
  ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.42, r * 0.3, r * 0.14, -0.4);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  // the nucleoplasm, a room of its own with a lit floor
  const nx = x;
  const ny = y + 4;
  const nr = r * 0.56;
  ctx.beginPath();
  ctx.arc(nx, ny + 4, nr, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s5, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(nx, ny, nr, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.s5, c.bgSurface, 0.42);
  ctx.fill();
  ellipse(ctx, nx - nr * 0.34, ny - nr * 0.42, nr * 0.32, nr * 0.16, -0.4);
  ctx.fillStyle = lighten(c.s5, 0.3);
  ctx.fill();
  ctx.restore();
  drawEnvelope(ctx, c, nx, ny, nr, { pore: 0.06 });
}
