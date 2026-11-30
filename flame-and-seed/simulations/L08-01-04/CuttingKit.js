/**
 * CuttingKit - the shared model and drawing for L08-01-04 (Cuttings): the
 * three ways this lesson makes a living thing by mitosis alone (a moong
 * cutting, a yeast bud, a cut hydra), the genome-comparison strip that reads
 * the few slips in each copy, the padlock badges that stand for Lock and
 * Shape, and the two-field season model for the what-if. Not a scene: no
 * class export.
 *
 * What is borrowed rather than redrawn, because the learner already owns it:
 * ChargaffKit (L04-08-03) for the four letter colours, SpoolItKit (L06-01-03)
 * for the tick and the cross, LibraryKit (L06-02-01) for the standing child,
 * and shared/CastKit for Kabir's head.
 *
 * Numbers. The slide's own: the cutting's genome is a few letters out of
 * hundreds of millions, and they are the proofreading slips from VIII.1 L02.
 * The scene's own, all on the Lens card or a chip: 300,000,000 letters in the
 * moong genome; the strip is a magnification that travels through a 200-letter
 * region of it, twenty cells on screen at a time (so a slip is on screen for a
 * moment, which a 300-million-wide strip could never do); 2 slips in a first
 * cutting, 1 in a yeast bud, 1 in a hydra half, and 4 in a cutting taken from
 * that cutting (2 inherited + 2 new) - the "watch the differences add" of
 * s03. The season: 16 plants a field, 5 lock shapes, one of them the key the
 * disease fits.
 *
 * Determinism: every random-looking thing here comes from mulberry32 with a
 * fixed seed, so the two fields differ only by the dial, never by luck.
 */
import {
  W, H, rr, ellipse, blob, font,
  mix, lighten, darken, alpha, mulberry32, outBack, drawWall,
} from '../shared/StoryKit.js';
import { baseCol } from '../L04-08-03/ChargaffKit.js';
import { crossMark, tickMark } from '../L06-01-03/SpoolItKit.js';
import { drawKid } from '../L06-02-01/LibraryKit.js';

export { baseCol, crossMark, tickMark, drawKid };

// -- The numbers ----------------------------------------------------------------

export const GENOME_LETTERS = 300000000;          // "hundreds of millions"
export const GENOME_CHIP = '300,000,000 letters';
export const SCAN_CELLS = 20;                     // letter cells on screen at once
export const SCAN_SPAN = 200;                     // letters the strip travels through
/** The strip's own span, and the only number any card prints about it. Derived
 *  from SCAN_SPAN so the chip, the Lens row and the animation cannot drift: a
 *  wider claim than the animation covers would turn the few slips into a rate. */
export const WINDOW_CHIP = `${SCAN_SPAN} of ${GENOME_CHIP}`;
export const SCAN_SECONDS = 3.4;                  // one comparison run, outward
export const SETTLE_SCAN = 0.9;                  // and back onto the window with the slips
export const GROW_SECONDS = 2.6;                  // one growing thing
export const CELL = 25;                           // px pitch of one letter cell
export const CELL_H = 22;
export const SEED = 20260904;

/** The parent's tape, one fixed spelling so every scene draws the same genome. */
export const TAPE = 'ATGCATTGACGTTACCGGATCCTGACATTGGCATTGACCGGATTCAGTACGTAGCATTGACCGGTAC';
const BASES = ['A', 'T', 'G', 'C'];

export function letterAt(i) {
  return TAPE[((i % TAPE.length) + TAPE.length) % TAPE.length];
}

/** The letter the copy carries where it slipped: always a different one, and always
 *  the same one every time, so two runs of the same sample flag the same cells. */
export function childLetterAt(flags, i) {
  const k = flags.indexOf(i);
  if (k < 0) return letterAt(i);
  const p = letterAt(i);
  return BASES[(BASES.indexOf(p) + 1 + (k % 3)) % 4];
}

/**
 * The three clones of s03 and their one child. flags are the positions, inside
 * the 200-letter region, where this copy differs from the plant it was made
 * from. gen 2 inherits its parent's two and adds its own two, which is the
 * whole point of the last beat, so its first two flags ARE the parent's two.
 */
export const SAMPLES = {
  cutting: {
    key: 'cutting', name: 'moong cutting', chip: 'cutting', gen: 1, station: 'pot',
    scaleTag: 'true size', flags: [5, 14], of: 'the parent plant',
  },
  yeast: {
    key: 'yeast', name: 'yeast bud', chip: 'yeast bud', gen: 1, station: 'yeast',
    scaleTag: '100\u00d7 bigger', flags: [9], of: 'the mother cell',
  },
  hydra: {
    key: 'hydra', name: 'hydra half', chip: 'hydra half', gen: 1, station: 'hydra',
    scaleTag: '100\u00d7 bigger', flags: [7], of: 'the whole hydra',
  },
  second: {
    key: 'second', name: 'cutting of the cutting', chip: '2nd cutting', gen: 2, station: 'pot',
    scaleTag: 'true size', flags: [5, 14, 3, 9], of: 'the first plant',
  },
};
export const SAMPLE_KEYS = ['cutting', 'yeast', 'hydra', 'second'];
export const SELECT_KEYS = ['cutting', 'yeast', 'hydra'];

/** What the record card shows for one sample once it has been compared. */
export function slipText(s) {
  const n = s.flags.length;
  if (n === 1) return '1 letter different';
  return `${n} letters different`;
}

/** The strip's geometry, shared by the two scenes that read a genome. */
export const STRIP = { x: 120, y0: 366, y1: 404, w: SCAN_CELLS * CELL, cell: CELL, h: CELL_H };

// -- The genome scan ------------------------------------------------------------

/**
 * One comparison run. state: 'idle' (nothing read yet) -> 'scan' (the strip is
 * travelling) -> 'done' (the differences stand). step(d) returns 'scan' on the
 * frame the run ends, so the scene can log a number and pop a chip.
 */
export class GenomeScan {
  constructor(key = 'cutting') {
    this.key = key;
    this.state = 'idle';
    this.t = 0;
  }

  get sample() { return SAMPLES[this.key]; }
  get flags() { return this.sample.flags; }
  get count() { return this.sample.flags.length; }
  get running() { return this.state === 'scan' || this.state === 'settle'; }
  get done() { return this.state === 'settle' || this.state === 'done'; }
  /** Where the strip's left edge sits, in letters from the start of the region.
   *  The run travels out through the whole region and then settles back onto
   *  the first screenful, which is where every slip in this lesson sits, so the
   *  differences are still on screen when the run ends. */
  get offset() {
    if (this.state === 'scan') return (this.t / SCAN_SECONDS) * (SCAN_SPAN - SCAN_CELLS);
    if (this.state === 'settle') {
      const u = Math.min(1, this.t / SETTLE_SCAN);
      return (SCAN_SPAN - SCAN_CELLS) * (1 - outBack(u));
    }
    return 0;
  }

  load(key) { this.key = key; this.state = 'idle'; this.t = 0; }

  start() {
    if (this.state !== 'idle') return;
    this.state = 'scan';
    this.t = 0;
  }

  step(d) {
    if (this.state === 'scan') {
      this.t += d;
      if (this.t >= SCAN_SECONDS) { this.state = 'settle'; this.t = 0; }
    } else if (this.state === 'settle') {
      this.t += d;
      if (this.t >= SETTLE_SCAN) { this.state = 'done'; return 'scan'; }
    }
    return null;
  }
}

// -- The strip -------------------------------------------------------------------

/**
 * A rounded cell drawn as an explicit path rather than roundRect: the headless
 * legibility check treats the smallest roundRect+fill around a letter as that
 * letter's container, so only ONE fill per cell may use rr() - the face. The
 * cushion and the inner shading go through here and stay invisible to it.
 */
function cellPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** One row of letter cells. flagged positions (in the child's row) turn amber and
 *  carry the copy's own letter, so a difference is a colour, not a sentence. */
export function drawTapeRow(ctx, c, y, o) {
  const off = Math.floor(o.offset);
  for (let k = 0; k < SCAN_CELLS; k++) {
    const i = off + k;
    const x = STRIP.x + k * STRIP.cell;
    const isFlag = !o.parent && o.done && o.flags.includes(i);
    const b = isFlag ? childLetterAt(o.flags, i) : letterAt(i);
    // A slip is the one cell painted warning-bright, so it cannot be missed in
    // a row of twenty: the copy's own letter sits in it, in dark ink.
    const col = isFlag ? c.warning : (o.done ? baseCol(c, b) : mix(c.bgSurface, baseCol(c, b), 0.42));
    const w = STRIP.cell - 3;
    cellPath(ctx, x, y - STRIP.h / 2 + 3, w, STRIP.h, 6);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    rr(ctx, x, y - STRIP.h / 2, w, STRIP.h, 6);
    ctx.fillStyle = col;
    ctx.fill();
    if (!isFlag) {
      cellPath(ctx, x + 3, y - 2.5, w - 6, 5, 2.5);
      ctx.fillStyle = alpha(darken(col, 0.5), 0.5);
      ctx.fill();
    }
    if (isFlag) {
      cellPath(ctx, x - 3, y - STRIP.h / 2 - 3, w + 6, STRIP.h + 6, 8);
      ctx.strokeStyle = darken(c.warning, 0.45);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.bgDeep;
      ctx.fillText(b, x + w / 2, y);
    }
  }
}

/** A dashed tie between a parent cell and the child cell below it, on the slips only. */
export function drawTapeTies(ctx, c, y0, y1, o) {
  if (!o.done) return;
  const off = Math.floor(o.offset);
  ctx.save();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  for (const p of o.flags) {
    if (p < off || p >= off + SCAN_CELLS) continue;
    const x = STRIP.x + (p - off) * STRIP.cell + (STRIP.cell - 3) / 2;
    ctx.beginPath();
    ctx.moveTo(x, y0 + STRIP.h / 2 + 1);
    ctx.lineTo(x, y1 - STRIP.h / 2 - 1);
    ctx.stroke();
    // a dot on the parent's own cell, so the pair is easy to follow
    ctx.beginPath();
    ctx.arc(x, y0, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  ctx.restore();
}

/** The little caret that marks a difference while the strip is still travelling. */
export function drawScanHead(ctx, c, o) {
  if (o.offset <= 0.5) return;
  const x = STRIP.x - 6;
  ctx.save();
  ctx.fillStyle = c.accent;
  ctx.beginPath();
  ctx.moveTo(x, o.y - 12);
  ctx.lineTo(x + 9, o.y - 12);
  ctx.lineTo(x + 4.5, o.y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// -- Cast -------------------------------------------------------------------------

/** A small face for anything alive in this lesson: the pots, the yeast, the hydra. */
export function drawFace(ctx, c, x, y, r, col, mood, t, ph = 0) {
  const ink = darken(col, 0.72);
  const ex = r * 0.38;
  const er = Math.max(1.7, r * 0.22);
  for (const s of [-1, 1]) {
    if (mood === 'dead') {
      ctx.beginPath();
      ctx.moveTo(x + s * ex - er, y - er); ctx.lineTo(x + s * ex + er, y + er);
      ctx.moveTo(x + s * ex + er, y - er); ctx.lineTo(x + s * ex - er, y + er);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * ex, y - r * 0.12, er, er * 1.2);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, x + s * ex + er * 0.25, y - r * 0.08, er * 0.5, er * 0.62);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  if (mood === 'happy' || mood === 'ok') {
    ctx.beginPath();
    ctx.arc(x, y + r * 0.12, r * 0.34, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else if (mood === 'dead') {
    ctx.beginPath();
    ctx.arc(x, y + r * 0.58, r * 0.3, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y + r * 0.5, r * 0.26, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }
}

// -- The moong cutting --------------------------------------------------------------

/** A face on the pot. Used by the plant, the field plants and the chain. */
function potFace(ctx, c, x, y, r, mood, t, potCol) {
  drawFace(ctx, c, x, y, r, potCol, mood, t);
}

/**
 * A moong plant in a pot. o: { grow 0..1, dead, face, pot, t, pod }
 * y is the bottom of the pot. Roots only appear once the cutting has taken
 * (slide s01: "white root tips after four days").
 */
export function drawMoongPlant(ctx, c, x, y, s, o = {}) {
  const g = Math.max(0.001, Math.min(1, o.grow ?? 1));
  const dead = !!o.dead;
  const t = o.t ?? 0;
  const potCol = dead ? mix(c.wood, c.waste, 0.55) : mix(c.s8, c.bgDeep, 0.18);
  const leafCol = dead ? mix(c.wood, c.waste, 0.5) : c.s3;
  const stemCol = dead ? mix(c.wood, c.waste, 0.68) : darken(c.s3, 0.22);
  const pw = 34 * s;
  const ph = 28 * s;
  const top = y - ph;
  // pot body: a tapered tub
  ctx.beginPath();
  ctx.moveTo(x - pw / 2, top);
  ctx.lineTo(x + pw / 2, top);
  ctx.lineTo(x + pw * 0.36, y - 2 * s);
  ctx.quadraticCurveTo(x, y + 2 * s, x - pw * 0.36, y - 2 * s);
  ctx.closePath();
  ctx.fillStyle = darken(potCol, 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - pw / 2, top);
  ctx.lineTo(x + pw / 2, top);
  ctx.lineTo(x + pw * 0.36, y - 5 * s);
  ctx.quadraticCurveTo(x, y - s, x - pw * 0.36, y - 5 * s);
  ctx.closePath();
  ctx.fillStyle = potCol;
  ctx.fill();
  // rim
  rr(ctx, x - pw / 2 - 3 * s, top - 7 * s, pw + 6 * s, 9 * s, 4 * s);
  ctx.fillStyle = darken(potCol, 0.3);
  ctx.fill();
  rr(ctx, x - pw / 2 - 3 * s, top - 10 * s, pw + 6 * s, 9 * s, 4 * s);
  ctx.fillStyle = lighten(potCol, 0.18);
  ctx.fill();
  // soil
  ellipse(ctx, x, top - 5 * s, pw / 2 - 3 * s, 4.5 * s);
  ctx.fillStyle = darken(c.waste, 0.42);
  ctx.fill();
  // roots, once it has taken
  if (g > 0.34) {
    const k = Math.min(1, (g - 0.34) / 0.4);
    ctx.save();
    ctx.strokeStyle = lighten(c.label, 0.1);
    ctx.lineWidth = 2 * s;
    ctx.lineCap = 'round';
    ctx.globalAlpha = k;
    for (const s2 of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s2 * 2 * s, top - 3 * s);
      ctx.quadraticCurveTo(x + s2 * 7 * s, top + 4 * s, x + s2 * (10 + k * 3) * s, top + 11 * s);
      ctx.stroke();
    }
    ctx.restore();
  }
  // stem and leaves
  const sh = (10 + 42 * g) * s;
  ctx.save();
  ctx.strokeStyle = stemCol;
  ctx.lineWidth = Math.max(2, 3.4 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, top - 6 * s);
  ctx.quadraticCurveTo(x + 1.5 * s, top - 6 * s - sh * 0.6, x, top - 6 * s - sh);
  ctx.stroke();
  const pairs = 3;
  for (let i = 0; i < pairs; i++) {
    const u = 0.28 + (i * 0.3) * g;
    if (u > 0.98) continue;
    const ly = top - 6 * s - sh * u;
    const lw = (13 - i * 2) * s * (0.5 + 0.5 * g);
    for (const s2 of [-1, 1]) {
      ellipse(ctx, x + s2 * (lw * 0.6), ly, lw * 0.62, lw * 0.3, s2 * 0.55);
      ctx.fillStyle = darken(leafCol, 0.32);
      ctx.fill();
      ellipse(ctx, x + s2 * (lw * 0.6), ly - 1.2 * s, lw * 0.58, lw * 0.26, s2 * 0.55);
      ctx.fillStyle = leafCol;
      ctx.fill();
    }
  }
  // a pea pod once it is full size
  if (g > 0.92 && o.pod !== false && !dead) {
    const px = x + 9 * s, py = top - 6 * s - sh * 0.92;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(px - 3 * s + i * 3.4 * s, py + 2 * s + Math.sin(i) * s, 2.4 * s, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.s3, 0.3);
      ctx.fill();
    }
  }
  ctx.restore();
  if (o.face !== false) potFace(ctx, c, x, y - ph * 0.48, 8 * s, dead ? 'dead' : 'ok', t, potCol);
}

/** A pot of a full-grown plant with no pot face: for the field and the chain. */
export function drawSmallPlant(ctx, c, x, y, s, o = {}) {
  const dead = !!o.dead;
  const col = dead ? mix(c.wood, c.waste, 0.42) : c.s3;
  const potCol = mix(c.s8, c.bgDeep, dead ? 0.46 : 0.24);
  const pw = 15 * s, ph = 12 * s, top = y - ph;
  rr(ctx, x - pw / 2, top, pw, ph, 3 * s);
  ctx.fillStyle = darken(potCol, 0.3);
  ctx.fill();
  rr(ctx, x - pw / 2, top - 1.5 * s, pw, ph - 1.5 * s, 3 * s);
  ctx.fillStyle = potCol;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = Math.max(1.6, 2 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x, top - 15 * s);
  ctx.stroke();
  for (const s2 of [-1, 1]) {
    ellipse(ctx, x + s2 * 4.5 * s, top - 10 * s, 5 * s, 2.4 * s, s2 * 0.5);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ellipse(ctx, x + s2 * 4.5 * s, top - 11 * s, 4.6 * s, 2.1 * s, s2 * 0.5);
    ctx.fillStyle = col;
    ctx.fill();
  }
  if (o.face) drawFace(ctx, c, x, top - 4 * s, 5.5 * s, potCol, dead ? 'dead' : 'ok', o.t ?? 0);
}

// -- The yeast bud -------------------------------------------------------------------

/** A dish with a mother yeast cell and the bud she is making. o: { grow, t, face } */
export function drawYeastBud(ctx, c, x, y, s, o = {}) {
  const g = Math.max(0, Math.min(1, o.grow ?? 0));
  const t = o.t ?? 0;
  const rw = 34 * s, rh = 26 * s;
  // dish
  ellipse(ctx, x, y, rw, rh);
  ctx.fillStyle = darken(c.glass, 0.3);
  ctx.fill();
  ellipse(ctx, x, y - 2 * s, rw, rh);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.35);
  ctx.fill();
  ellipse(ctx, x, y - 1 * s, rw * 0.86, rh * 0.7);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.22);
  ctx.fill();
  ellipse(ctx, x - rw * 0.4, y - rh * 0.45, rw * 0.26, rh * 0.16, -0.5);
  ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.5);
  ctx.fill();
  // the mother
  yeastCell(ctx, c, x - 7 * s, y + 1 * s, 9 * s, t, 0, o.face !== false);
  // the bud, growing then pinched off
  if (g > 0.02) {
    const b = 2.5 * s + 5.5 * s * g;
    yeastCell(ctx, c, x + 7 * s + b * 0.6, y + 1 * s, b, t, 1, o.face !== false && g > 0.7);
  }
}

function yeastCell(ctx, c, x, y, r, t, seed, face) {
  const col = mix(c.s2, c.bgSurface, 0.15);
  ellipse(ctx, x, y + 2.5, r, r * 0.86);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, r, r * 0.86);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.34, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // the bud scar, a small dimple
  ellipse(ctx, x - r * 0.78, y + r * 0.1, r * 0.16, r * 0.22);
  ctx.fillStyle = darken(col, 0.28);
  ctx.fill();
  if (face && r >= 6) drawFace(ctx, c, x, y - r * 0.02, r * 0.72, col, 'happy', t, seed);
}

// -- The cut hydra ---------------------------------------------------------------------

/** A dish with one hydra. o: { tent 0..1, half: false, dead, face, t } */
export function drawHydra(ctx, c, x, y, s, o = {}) {
  const tent = Math.max(0, Math.min(1, o.tent ?? 1));
  const t = o.t ?? 0;
  const rw = 30 * s, rh = 20 * s;
  ellipse(ctx, x, y, rw, rh);
  ctx.fillStyle = darken(c.glass, 0.3);
  ctx.fill();
  ellipse(ctx, x, y - 2 * s, rw, rh);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.35);
  ctx.fill();
  ellipse(ctx, x, y - 1 * s, rw * 0.86, rh * 0.7);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.22);
  ctx.fill();
  drawHydraBody(ctx, c, x, y - 2 * s, s, { tent, half: o.half, t });
}

export function drawHydraBody(ctx, c, x, y, s, o = {}) {
  const tent = Math.max(0, Math.min(1, o.tent ?? 1));
  const t = o.t ?? 0;
  const bodyW = 15 * s;
  const bodyH = 26 * s;
  const col = mix(c.s3, c.water, 0.18);
  // foot
  ellipse(ctx, x, y - 1, bodyW * 0.62, 4 * s);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x - bodyW / 2, y - bodyH, bodyW, bodyH, 5 * s);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, x - bodyW / 2, y - bodyH - 1.5, bodyW, bodyH, 5 * s);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - bodyW * 0.2, y - bodyH * 0.72, bodyW * 0.16, bodyH * 0.22, -0.3);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  if (o.half) {
    // the healed cut face
    ctx.beginPath();
    ctx.moveTo(x - bodyW / 2 + 1, y - bodyH - 1.5);
    ctx.lineTo(x + bodyW / 2 - 1, y - bodyH - 1.5);
    ctx.strokeStyle = darken(c.s3, 0.05);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // tentacles
  const n = 6;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) - 0.5;
    const bx = x + u * bodyW * 0.86;
    const by = y - bodyH - 1;
    const len = (2 + 11 * tent) * s;
    ctx.beginPath();
    ctx.moveTo(bx, by + 1);
    ctx.quadraticCurveTo(bx + u * 8 * s, by - len * 0.6, bx + u * 15 * s, by - len * (0.9 + 0.1 * Math.sin(t * 3 + i)));
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 2.6 * s;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx, by + 1);
    ctx.quadraticCurveTo(bx + u * 8 * s, by - len * 0.6, bx + u * 15 * s, by - len * (0.9 + 0.1 * Math.sin(t * 3 + i)));
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6 * s;
    ctx.stroke();
  }
  ctx.restore();
  if (o.face !== false) drawFace(ctx, c, x, y - bodyH * 0.52, bodyW * 0.62, col, o.half ? 'ok' : 'happy', t);
}

// -- Lock and Shape: the padlock badge ---------------------------------------------------

/** A padlock whose keyhole shape is the lock's identity. variant 0..4. */
export function drawLock(ctx, c, x, y, r, variant, o = {}) {
  const col = o.col ?? c.s2;
  const ink = darken(col, 0.45);
  const bw = r * 2, bh = r * 1.7;
  // shackle
  ctx.beginPath();
  ctx.arc(x, y - bh * 0.5, r * 0.62, Math.PI, 0);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(2, r * 0.42);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - bh * 0.5, r * 0.62, Math.PI, 0);
  ctx.strokeStyle = lighten(col, 0.25);
  ctx.lineWidth = Math.max(1.2, r * 0.22);
  ctx.stroke();
  // body
  rr(ctx, x - bw / 2, y - bh * 0.5, bw, bh, r * 0.34);
  ctx.fillStyle = ink;
  ctx.fill();
  rr(ctx, x - bw / 2, y - bh * 0.5 - 1.5 * r * 0.3, bw, bh, r * 0.34);
  ctx.fillStyle = col;
  ctx.fill();
  // the keyhole, which is what the shape lesson named. Five shapes that differ in
  // KIND, because the badge is only a few pixels wide in a field of sixteen.
  ctx.fillStyle = ink;
  const ky = y + bh * 0.1;
  const k = variant % 5;
  if (k === 0) { ctx.beginPath(); ctx.arc(x, ky, r * 0.26, 0, Math.PI * 2); ctx.fill(); }
  else if (k === 1) { rr(ctx, x - r * 0.24, ky - r * 0.24, r * 0.48, r * 0.48, r * 0.07); ctx.fill(); }
  else if (k === 2) { ctx.beginPath(); ctx.moveTo(x, ky - r * 0.3); ctx.lineTo(x + r * 0.28, ky + r * 0.2); ctx.lineTo(x - r * 0.28, ky + r * 0.2); ctx.closePath(); ctx.fill(); }
  else if (k === 3) { rr(ctx, x - r * 0.32, ky - r * 0.1, r * 0.64, r * 0.2, r * 0.06); ctx.fill(); rr(ctx, x - r * 0.1, ky - r * 0.32, r * 0.2, r * 0.64, r * 0.06); ctx.fill(); }
  else { rr(ctx, x - r * 0.34, ky - r * 0.11, r * 0.68, r * 0.22, r * 0.11); ctx.fill(); }
}

// -- The two-field season (the what-if) -----------------------------------------------------

export const FIELD_N = 16;          // 4 x 4, so every plant is big enough to read
export const FIELD_COLS = 4;
export const LOCK_KINDS = 5;        // five lock shapes in a seed-grown field
export const KEY_KIND = 0;          // the one the disease fits
/** A badge in a field of sixteen is a few pixels wide, so a lock's identity is
 *  carried by its series colour as well as its keyhole shape. */
export const LOCK_TINT = ['s1', 's2', 's3', 's4', 's5'];
export const SEASON_WEEKS = 12;
export const SEASON_SECONDS = 8.5;
export const CLONE_SLIPS = 3;       // plants the copier's few slips save, when it errs

/** A field of FIELD_N plants, each carrying a lock shape. A clone field carries
 *  ONE shape (plus CLONE_SLIPS that the copier's slips changed, when it errs);
 *  a seed field carries all five. Same seed both sides, so only the dial differs. */
export class SeasonField {
  constructor(o = {}) {
    this.clone = !!o.clone;
    this.copierErrs = !!o.copierErrs;
    this.locks = [];
    this.dead = [];
    this.at = [];
    this.reset();
  }

  reset() {
    const rnd = mulberry32(SEED);
    this.locks = [];
    for (let i = 0; i < FIELD_N; i++) {
      if (this.clone) {
        this.locks.push(i < CLONE_SLIPS && this.copierErrs ? 1 + (i % (LOCK_KINDS - 1)) : KEY_KIND);
      } else {
        this.locks.push(0);
      }
    }
    if (!this.clone) {
      // A seed field: every plant got a fresh mix, so a few carry the key's shape
      // and the rest do not. Deal them out from one shuffle, so it is reproducible.
      const order = [0, 0, 0, 0, 1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4];
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      this.locks = order;
    }
    this.dead = new Array(FIELD_N).fill(false);
    this.at = new Array(FIELD_N).fill(-1);
    this.t = 0;
    this.front = -0.6;
    this.go = false;             // the season waits for the learner to run it
  }

  run() { this.go = true; }

  setCopier(errs) { this.copierErrs = errs; this.reset(); }

  /** The week the blight reaches the i-th plant, or -1 if its lock does not fit. */
  weekOf(i) {
    if (this.locks[i] !== KEY_KIND) return -1;
    const col = i % FIELD_COLS;
    return 1 + col * 1.9 + ((i / FIELD_COLS) | 0) * 0.22;
  }

  step(d) {
    if (!this.go || this.t >= SEASON_SECONDS) return null;
    this.t = Math.min(SEASON_SECONDS, this.t + d);
    const u = this.t / SEASON_SECONDS;
    this.front = -0.6 + u * (FIELD_COLS + 0.2);
    for (let i = 0; i < FIELD_N; i++) {
      if (this.dead[i]) continue;
      const w = this.weekOf(i);          // -1 means this plant's lock does not fit
      if (w >= 0 && w / SEASON_WEEKS <= u) { this.dead[i] = true; this.at[i] = this.t; }
    }
    return this.t >= SEASON_SECONDS ? 'season' : null;
  }

  get left() { return this.dead.reduce((n, d) => n + (d ? 0 : 1), 0); }
  get running() { return this.go && this.t < SEASON_SECONDS; }
  get seasonDone() { return this.go && this.t >= SEASON_SECONDS; }
  /** 0..1, how far the blight has walked across the field. */
  get frontU() { return Math.max(0, Math.min(1, (this.front + 0.6) / (FIELD_COLS + 0.2))); }

  /** Plant slot i inside a field box: a 4 x 4 grid, sized so one plant plus its
   *  lock badge fits a cell with air around it. */
  slot(box, i) {
    const col = i % FIELD_COLS;
    const row = (i / FIELD_COLS) | 0;
    const cw = box.w / FIELD_COLS;
    const ch = box.h / 4;
    return {
      x: box.x + cw * (col + 0.5),
      y: box.y + ch * (row + 0.72),
      s: Math.min(cw / 44, ch / 34),
    };
  }
}

/** The disease: one spreading front that walks the field from left to right. */
export function drawFungus(ctx, c, x, y, r, t, o = {}) {
  const col = c.mold;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (let i = 3; i >= 0; i--) {
    const a = t * 1.6 + i * 1.1;
    blob(ctx, x + Math.cos(a) * r * 0.3 * i * 0.3, y + Math.sin(a) * r * 0.24 - i * r * 0.16,
      r * (1 - i * 0.16), r * (0.8 - i * 0.12), 6, 0.12, a);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
  }
  blob(ctx, x, y, r, r * 0.85, 6, 0.12, t * 1.6);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.28, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.32, y - r * 0.1, r * 0.1, r * 0.13);
    ctx.fillStyle = lighten(col, 0.85);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.32 + r * 0.03, y - r * 0.08, r * 0.055, r * 0.07);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  // spores trailing behind it
  for (let i = 0; i < 5; i++) {
    const u = (t * 0.7 + i * 0.2) % 1;
    ctx.beginPath();
    ctx.arc(x - r * 1.2 - u * r * 1.6, y - r * 0.4 + Math.sin(i * 2 + t) * r * 0.4, r * 0.12 * (1 - u), 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(col, 0.3), 0.6 * (1 - u));
    ctx.fill();
  }
  ctx.restore();
}

// -- Shared furniture -------------------------------------------------------------------

/** A season bar: 12 week pips and a hand that walks them. */
export function drawWeekBar(ctx, c, x, y, w, week, o = {}) {
  const pips = SEASON_WEEKS;
  const gap = w / pips;
  for (let i = 0; i < pips; i++) {
    const px = x + gap * (i + 0.5);
    const on = i < Math.floor(week);
    ctx.beginPath();
    ctx.arc(px, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = on ? (o.col ?? c.warning) : mix(c.bgSurface, c.stroke, 0.6);
    ctx.fill();
  }
}

/** The warm lab wall every scene in this lesson stands on. */
export function drawBenchBackdrop(ctx, c, t) {
  drawWall(ctx, c);
  // a window band of light, so the bench is not a flat dark field
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, alpha(c.warning, 0.10));
  g.addColorStop(1, alpha(c.warning, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** A green-house bench top, drawn as strokes rather than thin fillRects (a thin
 *  fillRect is read as a text container by the legibility check). */
export function drawBenchTop(ctx, c, x0, x1, y) {
  const wood = darken(c.wood, 0.32);
  rr(ctx, x0, y + 4, x1 - x0, 14, 7);
  ctx.fillStyle = darken(wood, 0.35);
  ctx.fill();
  rr(ctx, x0, y, x1 - x0, 14, 7);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = darken(wood, 0.22);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let sx = x0 + 26; sx < x1; sx += 54) { ctx.moveTo(sx, y + 2); ctx.lineTo(sx, y + 12); }
  ctx.stroke();
  ctx.restore();
}
