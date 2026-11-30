/**
 * MitosisKit - L08-01-03 ("The choreography"): the one cell behind all three
 * MitosisScene presets, and every part they share - the microscope field, the
 * cell membrane with its face, four chromosomes, the spindle threads and their
 * walking proteins, the nuclear envelope, the list of steps, the daughter
 * readings and the lopsided tissue. No scene class lives here.
 *
 * THE MODEL. One cell, N_CHROM = 4 chromosomes, one per series colour so a
 * missing one is visible by eye. The learner hands the model an ORDER of the
 * seven steps of the dance, and the model plays that order literally:
 *
 *   copy     every chromosome gains a sister copy, joined at the centromere.
 *   wind     only a copied chromosome has anything to wind, so one never
 *            copied stays a loose thread, and is marked tangled.
 *   envelope the nuclear envelope opens. A condensed chromosome is ready; a
 *            tangled one spills out as a thread.
 *   line     the threads reach only chromosomes already out of the envelope,
 *            and they walk in only what is still in the middle: one already
 *            sent to a pole is left alone.
 *   pull     the joins are cut. A chromosome that is condensed, out of the
 *            envelope and lined up splits cleanly, one copy to each pole. Any
 *            other keeps both copies, and both walk to the end it is nearest.
 *   nuclei   two envelopes form only if nothing is still in the middle.
 *   split    the cell pinches in two. Whatever is still in the middle is under
 *            the furrow, so the furrow cuts it: two halves, and no whole
 *            chromosome in either daughter.
 *
 * That is the whole lesson, and it is why only the right order gives two
 * daughters with four each. A bare 4 and 4 is not enough on its own - an
 * order can reach 4 and 4 after a step slipped - so the scenes mark every step
 * that slipped, beside the number it produced.
 *
 * NUMBERS. Kabir's toy cell has 4 chromosomes; a moong (mung) cell has 22 and
 * Kabir has 46, both from slide s03. The four are drawn in four of the eight
 * categorical colours. A real division takes about an hour; the Lens card says
 * hours pass in seconds, and one run here takes about eight. Colours from
 * theme tokens only.
 */
import {
  W, H, mix, alpha, lighten, darken, font, pill, rr, ellipse, blob, sparkle,
  mulberry32, outBack, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { drawCellFace, cytoCol, cytoHi } from '../L05-03-01/MacrophageKit.js';

const TAU = Math.PI * 2;

// -- Glyphs as escapes, so this file stays pure ASCII -----------------------------

export const TIMES = String.fromCharCode(215);    // multiplication sign
export const ARROW = String.fromCharCode(8594);   // right arrow
export const TICK = String.fromCharCode(10003);   // tick
export const CROSS = String.fromCharCode(10007);  // cross

// -- The numbers ----------------------------------------------------------------

export const N_CHROM = 4;                         // Kabir's four
export const CHROM_KEYS = ['s1', 's2', 's3', 's4'];
export const chromCol = (c, i) => c[CHROM_KEYS[i % N_CHROM]];

/**
 * Where the four sit before the dance. Loose in the nucleus, as a real
 * interphase nucleus is: nothing is in order yet. Three of the four happen to
 * sit nearer the left pole, which is exactly why skipping the line-up sends
 * three chromosomes to one daughter and one to the other.
 */
export const HOME = [
  { x: -64, y: 4 },
  { x: -30, y: 48 },
  { x: -2, y: 24 },
  { x: 46, y: 56 },
];
/** Which end each chromosome is nearest at rest: -1 left, +1 right. */
export const HOME_SIDE = [-1, -1, -1, 1];

/** The line-up: four across the middle of the cell, none of them touching. */
export const MID_X = [-84, -28, 28, 84];

/** One cell where the observe and explain scenes look down the eyepiece. */
export const CELL = { x: 196, y: 216, rx: 130, ry: 118 };
/** One cell in the what-if, with the tissue field below it. */
export const CELL_S = { x: 172, y: 176, rx: 118, ry: 100 };

/** The column of seven step slots down the right of the observe scene. */
export const LIST = { x: 396, w: 264, y0: 58, pitch: 62, h: 54 };

/** The four nodes of the cell cycle, in the order the slide gives them. */
export const CYCLE = [
  { label: 'grow', col: 's1' },
  { label: 'copy the tape', col: 's2' },
  { label: 'grow more', col: 's3' },
  { label: 'divide', col: 's4' },
];

/** The six steps of the dance as the summary beat names them, in one column. */
export const DANCE_CHIPS = ['wind tight', 'envelope goes', 'line up', 'pull apart', 'two nuclei', 'split'];

/** Where the four cycle nodes sit, as a 2x2 loop: top-left first, then round. */
export const RING = {
  x: 470, y: 190, w: 150, h: 150, gap: 20,
  at: [{ x: 462, y: 190 }, { x: 592, y: 190 }, { x: 592, y: 340 }, { x: 462, y: 340 }],
  mid: { x: 527, y: 265 },
};

/** The seven steps of the dance, in the order the stub's dial names them. */
export const STEPS = [
  { id: 'copy', label: 'copy the DNA', kind: 'copy', dur: 1.1, chip: 'copy the DNA' },
  { id: 'wind', label: 'wind them tight', kind: 'wind', dur: 1.0, chip: 'wind them tight' },
  { id: 'envelope', label: 'envelope goes', kind: 'envelope', dur: 0.9, chip: 'envelope goes' },
  { id: 'line', label: 'line up in a row', kind: 'line', dur: 1.3, chip: 'line up in a row' },
  { id: 'pull', label: 'pull to both ends', kind: 'pull', dur: 1.5, chip: 'pull to both ends' },
  { id: 'nuclei', label: 'two envelopes', kind: 'nuclei', dur: 0.9, chip: 'two envelopes' },
  { id: 'split', label: 'pinch in two', kind: 'split', dur: 1.1, chip: 'pinch in two' },
];
export const stepById = (id) => STEPS.find((s) => s.id === id) || STEPS[0];
export const CORRECT = STEPS.map((s) => s.id);
/** The shuffle the observe scene hands the learner first. */
export const SCRAMBLE_A = ['line', 'copy', 'split', 'pull', 'wind', 'nuclei', 'envelope'];
/** Beat 2's two named experiments, each one pair of steps transposed. */
export const WRONG_PULL_FIRST = ['copy', 'wind', 'envelope', 'pull', 'line', 'nuclei', 'split'];
export const WRONG_PINCH_FIRST = ['copy', 'wind', 'envelope', 'line', 'split', 'pull', 'nuclei'];
/** Total of one honest run, at the normal pace. */
export const RUN_S = STEPS.reduce((a, s) => a + s.dur, 0);

const easeInOut = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, u) => a + (b - a) * u;

/**
 * Where rod number k of a group of n sits inside that group. Four or fewer lie
 * in one row across the middle, the way a cell lines its chromosomes up; more
 * than that spill into rows below.
 */
function slotPos(k, n) {
  const per = n <= 4 ? n : 3;
  const row = Math.floor(k / per), col = k % per;
  const rows = Math.max(1, Math.ceil(n / per));
  const inRow = Math.min(per, n - row * per);
  const rowY = { 1: [0], 2: [-6, 30], 3: [-40, -4, 32] }[rows] || [0];
  return { x: (col - (inRow - 1) / 2) * 30, y: rowY[row] };
}

// -- The microscope field --------------------------------------------------------

/** The eyepiece: a dark tube, a glass rim, the field, and a soft vignette. */
export function drawField(ctx, c, cx, cy, R, t = 0) {
  ctx.beginPath(); ctx.arc(cx, cy + 6, R + 20, 0, TAU);
  ctx.fillStyle = darken(c.bgDeep, 0.45); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R + 20, 0, TAU);
  ctx.fillStyle = darken(c.raised, 0.45); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R + 10, 0, TAU);
  ctx.fillStyle = mix(c.bgDeep, c.raised, 0.8); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU);
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.1); ctx.fill();
  // the field, a little brighter in the middle
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.72, 0, TAU);
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.17); ctx.fill();
  // vignette: rings, not a gradient
  ctx.save();
  ctx.lineWidth = 3;
  for (let k = 0; k < 5; k++) {
    ctx.beginPath();
    ctx.arc(cx, cy, R - 5 - k * 10, 0, TAU);
    ctx.strokeStyle = alpha(c.bgDeep, 0.09 + k * 0.04);
    ctx.stroke();
  }
  // the glass: one bright arc, top left
  ctx.beginPath();
  ctx.arc(cx, cy, R + 4, Math.PI * 1.06, Math.PI * 1.42);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.3), 0.5);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  // dust in the glass, and the two beads Ajji's lens always has
  for (const [dx, dy, r] of [[-0.62, -0.55, 3], [0.48, 0.36, 2.2], [-0.3, 0.7, 2], [0.7, -0.62, 2.6]]) {
    ctx.beginPath();
    ctx.arc(cx + dx * R, cy + dy * R, r, 0, TAU);
    ctx.fillStyle = alpha(c.glass, 0.4);
    ctx.fill();
  }
  sparkle(ctx, cx - R * 0.55, cy - R * 0.2, 7 + 1.2 * Math.sin(t * 1.6), alpha(c.glass, 0.22));
}

// -- The cell ---------------------------------------------------------------------

/**
 * The cell: one lobe, or two once the furrow has pinched. o:
 *   split 0..1 how far the pinch has gone
 *   face  'full' | 'grip' | 'hunt' | null   which expression
 *   faceScale  how big the face is on one lobe
 *   t, ph  the clock and a phase for the wobble
 */
export function drawCell(ctx, c, x, y, rx, ry, o = {}) {
  const t = o.t ?? 0;
  const split = clamp01(o.split ?? 0);
  const wob = 0.032 + 0.01 * Math.sin(t * 2.1 + (o.ph ?? 0));
  const lobes = split > 0.015
    ? [{ dx: -split * rx * 0.52, k: 1 - split * 0.46 }, { dx: split * rx * 0.52, k: 1 - split * 0.46 }]
    : [{ dx: 0, k: 1 }];
  for (let i = 0; i < lobes.length; i++) {
    const L = lobes[i], lx = x + L.dx, lrx = rx * L.k, lry = ry * L.k;
    blob(ctx, lx, y + 5, lrx, lry, 9, wob, (o.ph ?? 0) + t * 0.5 + i);
    ctx.fillStyle = darken(cytoCol(c), 0.34); ctx.fill();
    blob(ctx, lx, y, lrx, lry, 9, wob, (o.ph ?? 0) + t * 0.5 + i);
    ctx.fillStyle = cytoCol(c); ctx.fill();
    ellipse(ctx, lx - lrx * 0.3, y - lry * 0.44, lrx * 0.36, lry * 0.2, -0.5);
    ctx.fillStyle = alpha(cytoHi(c), 0.5); ctx.fill();
  }
  // the crease across the waist, once there is a waist
  if (split > 0.1) {
    ctx.save();
    ctx.strokeStyle = darken(cytoCol(c), 0.55);
    ctx.lineWidth = 3 + 3 * split;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - ry * (1 - split * 0.46) * 0.62);
    ctx.quadraticCurveTo(x - 5 * split, y, x, y + ry * (1 - split * 0.46) * 0.62);
    ctx.stroke();
    ctx.restore();
  }
  if (!o.face) return;
  const many = lobes.length > 1;
  const fs = o.faceScale ?? 30;
  for (const L of lobes) {
    const lx = x + L.dx;
    // one cell wears its face up in the top corner; a daughter wears it at the
    // top of its own lobe, above the chromosomes it has just been given
    const fy = many ? y - 48 : y - ry * 0.62;
    const fx = many ? lx : x - rx * 0.34;
    const s = many ? fs * 0.66 : fs;
    blob(ctx, fx, fy, s * 1.5, s * 1.15, 7, 0.04, 0.4 + t * 0.2);
    ctx.fillStyle = alpha(cytoHi(c), 0.6);
    ctx.fill();
    drawCellFace(ctx, c, fx, fy, s, o.face, t);
  }
}

/** The bench the eyepiece rests on: a wooden slab with a lip and plank seams. */
export function drawBench(ctx, c, x, y, w, h) {
  const wood = mix(c.wood, c.bgDeep, 0.55);
  rr(ctx, x, y + 5, w, h, 9);
  ctx.fillStyle = darken(wood, 0.45); ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = wood; ctx.fill();
  rr(ctx, x + 6, y + 3, w - 12, 5, 2.5);
  ctx.fillStyle = lighten(wood, 0.3); ctx.fill();
  ctx.save();
  ctx.strokeStyle = darken(wood, 0.3);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 1; i < 3; i++) {
    const sx = x + (w * i) / 3;
    ctx.moveTo(sx, y + 12);
    ctx.lineTo(sx, y + h - 4);
  }
  ctx.stroke();
  ctx.restore();
}

/** The cell's own state chip: which face it is wearing while it works. */
export const faceFor = (mood) => ({ ok: 'full', worry: 'grip', cross: 'hunt' }[mood] || 'full');

// -- One chromosome -----------------------------------------------------------------

/**
 * One rod. o: { len, half, cond, loose, tag } - cond 0..1 winds a loose thread
 * into a short rod, half draws it torn in two, loose draws it as thread, and
 * tag is the chromosome's number on a plate of its own colour.
 */
export function drawChrom(ctx, c, x, y, col, o = {}) {
  const len = o.len ?? 34;
  const w = o.w || (o.half ? 15 : (o.cond > 0.5 ? 24 : 19));
  const thread = o.loose || o.cond < 0.5;
  // a joined pair is drawn as an X, the two copies crossing at their centromere
  if (o.ang) ctx.save(), ctx.translate(x, y), ctx.rotate(o.ang), ctx.translate(-x, -y);
  if (thread) {
    // two metres of thread, unwound: a wave, not a rod
    ctx.save();
    ctx.lineCap = 'round';
    for (const [lw, cc] of [[9, darken(col, 0.42)], [5, col]]) {
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const yy = y - len * 0.62 + u * len * 1.24;
        const xx = x + Math.sin(u * 8 + (o.ph ?? 0)) * 6;
        i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
      }
      ctx.strokeStyle = cc;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // the cushion is a shade bigger than the body, so the body is always the
    // panel a number sits on
    rr(ctx, x - (w + 1) / 2, y - len / 2 + 3, w + 1, len + 3, w / 2 + 1);
    ctx.fillStyle = darken(col, 0.36); ctx.fill();
    rr(ctx, x - w / 2, y - len / 2, w, len, w / 2);
    ctx.fillStyle = col; ctx.fill();
    rr(ctx, x - w / 2 + 2.5, y - len / 2 + 4, 3.5, Math.max(2, len - 8), 1.75);
    ctx.fillStyle = alpha(lighten(col, 0.55), 0.85); ctx.fill();
  }
  if (o.ang) ctx.restore();
  if (o.half) {
    // the furrow's cut: a jagged seam, bright against the rod
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - w - 1, y - 5);
    ctx.lineTo(x - 1, y - 1);
    ctx.lineTo(x - w - 1, y + 4);
    ctx.stroke();
    ctx.restore();
  }
  if (o.tag) {
    // thread has no body to hold a number, so a loose one gets a tag of its own
    if (thread) {
      rr(ctx, x - 14, y - 11, 30, 30, 10);
      ctx.fillStyle = darken(col, 0.45); ctx.fill();
      rr(ctx, x - 13, y - 14, 28, 28, 9);
      ctx.fillStyle = col; ctx.fill();
    }
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 17);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.tag, x, y);
  }
}

// -- The spindle ---------------------------------------------------------------------

/**
 * The pulling threads. Each is one of V.5's walkers walking the chromosome in:
 * two beads per thread, crawling pole to centromere while the chromosome is on
 * its way to the middle, and centromere to pole while it is on its way out.
 * items: [{ x, y, out }] - out is 0..1, how far the copies have already gone.
 */
export function drawSpindle(ctx, c, cx, cy, pole, items, t) {
  if (!items.length) return;
  const pl = cx - pole, pr = cx + pole;
  ctx.save();
  ctx.lineCap = 'round';
  for (const it of items) {
    // sides 0 means both poles still have hold of this chromosome; a copy that
    // has been sent to one end is walked by that end alone
    for (const side of it.sides === 0 ? [-1, 1] : [it.sides]) {
      const from = side < 0 ? pl : pr;
      const u = it.out ?? 0;
      const endX = lerp(from, it.x, u);
      ctx.beginPath();
      ctx.moveTo(from, cy);
      ctx.lineTo(endX, it.y);
      ctx.strokeStyle = alpha(c.glass, 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
      // the walkers themselves: the two beads that do the hauling
      for (let b = 0; b < 2; b++) {
        const w = (t * 0.42 + b * 0.5 + it.ph * 0.31) % 1;
        const wx = lerp(from, endX, w), wy = lerp(cy, it.y, w);
        ctx.beginPath();
        ctx.arc(wx, wy, 3.4, 0, TAU);
        ctx.fillStyle = c.s7; ctx.fill();
        ctx.beginPath();
        ctx.arc(wx - 1, wy - 1, 1.5, 0, TAU);
        ctx.fillStyle = lighten(c.s7, 0.6); ctx.fill();
      }
    }
  }
  // the two poles: a body with its own cushion and a bright core
  for (const px of [pl, pr]) {
    ctx.beginPath(); ctx.arc(px, cy + 3, 13, 0, TAU);
    ctx.fillStyle = darken(c.s7, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(px, cy, 13, 0, TAU);
    ctx.fillStyle = c.s7; ctx.fill();
    ctx.beginPath(); ctx.arc(px - 4, cy - 4, 5, 0, TAU);
    ctx.fillStyle = lighten(c.s7, 0.55); ctx.fill();
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k - 2) * 0.42;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a) * 12, cy + Math.sin(a) * 12);
      ctx.lineTo(px + Math.cos(a) * 19, cy + Math.sin(a) * 19);
      ctx.strokeStyle = alpha(c.s7, 0.55);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

// -- The nuclear envelope --------------------------------------------------------------

/**
 * The nuclear envelope: one ring, or two once the nuclei rebuild. u is how much
 * of it is left, so a dissolving envelope breaks into segments that drift apart
 * rather than fading in place. o: { u, two, rects }
 */
export function drawEnvelope(ctx, c, cx, cy, R, u, o = {}) {
  const rects = o.rects || [{ x: cx, y: cy, r: R }];
  const parts = o.two ? rects : [rects[0]];
  // glass, not cytoplasm: the envelope has to read as a different membrane
  const glass = mix(c.glass, c.s7, 0.35);
  const deep = darken(glass, 0.45);
  ctx.save();
  for (let n = 0; n < parts.length; n++) {
    const p = parts[n];
    const nseg = 8;
    const gap = (1 - u) * 0.72;
    const rr_ = p.r * (1 - (1 - u) * 0.06) + n * 5;
    for (let k = 0; k < nseg; k++) {
      const a0 = (k / nseg) * TAU + 0.14;
      const a1 = a0 + TAU / nseg * (1 - gap) - 0.1;
      const dr = (1 - u) * 7 * Math.sin(k * 1.7 + n);
      ctx.beginPath();
      ctx.arc(p.x, p.y + dr * 0.5, rr_ + dr, a0, a1);
      ctx.strokeStyle = alpha(glass, 0.45 + 0.55 * u);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y + dr * 0.5, rr_ + dr - 5, a0 + 0.05, a1 - 0.05);
      ctx.strokeStyle = alpha(deep, 0.4 + 0.4 * u);
      ctx.lineWidth = 2;
      ctx.stroke();
      // a pore on every other segment, so the ring reads as a membrane
      if (k % 2 === 0 && u > 0.35) {
        const am = (a0 + a1) / 2;
        const px = p.x + Math.cos(am) * rr_, py = p.y + Math.sin(am) * rr_ + dr * 0.5;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, TAU);
        ctx.fillStyle = cytoCol(c); ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, TAU);
        ctx.strokeStyle = glass;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// -- The step list -------------------------------------------------------------------

/** A 20px icon for one step, drawn from primitives so the list reads at a glance. */
export function drawStepIcon(ctx, c, kind, x, y, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  if (kind === 'copy') {
    rr(ctx, x - 8, y - 7, 5, 14, 2.5); ctx.fill();
    rr(ctx, x + 2, y - 7, 5, 14, 2.5); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 0.5, y, 2.2, 0, TAU); ctx.fillStyle = c.bgDeep; ctx.fill();
  } else if (kind === 'wind') {
    // a coil of thread winding in on itself, the way a chromosome condenses
    ctx.beginPath();
    for (let k = 0; k <= 26; k++) {
      const a = (k / 26) * TAU * 1.7;
      const r = 1.6 + a * 0.7;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  } else if (kind === 'envelope') {
    ctx.beginPath(); ctx.arc(x, y, 8.5, 0.5, TAU - 0.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 8.5, TAU + 0.5, TAU + 0.9); ctx.stroke();
  } else if (kind === 'line') {
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(x - 10, y + 6); ctx.lineTo(x - 10, y - 6); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.stroke();
    for (const dx of [-5, 1, 7]) { ctx.beginPath(); ctx.arc(x + dx, y, 2.4, 0, TAU); ctx.fill(); }
  } else if (kind === 'pull') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * 2, y); ctx.lineTo(x + s * 10, y);
      ctx.moveTo(x + s * 6, y - 4); ctx.lineTo(x + s * 10, y); ctx.lineTo(x + s * 6, y + 4);
      ctx.stroke();
    }
  } else if (kind === 'nuclei') {
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.arc(x + s * 6, y, 5.5, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + s * 6, y, 2, 0, TAU); ctx.fill();
    }
  } else if (kind === 'split') {
    ctx.beginPath(); ctx.ellipse(x, y, 10, 7, 0, 0, TAU); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 7); ctx.quadraticCurveTo(x - 3, y, x, y + 7);
    ctx.stroke();
  }
  ctx.restore();
}

/** A tick or a cross in a coloured badge. Drawn, never written, so it never collides. */
export function drawStepBadge(ctx, c, x, y, ok) {
  const col = ok ? c.good : c.bad;
  ctx.beginPath(); ctx.arc(x, y + 2, 12, 0, TAU);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
  ctx.save();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) { ctx.moveTo(x - 5, y); ctx.lineTo(x - 1.5, y + 4); ctx.lineTo(x + 5.5, y - 4); }
  else {
    ctx.moveTo(x - 4.5, y - 4.5); ctx.lineTo(x + 4.5, y + 4.5);
    ctx.moveTo(x + 4.5, y - 4.5); ctx.lineTo(x - 4.5, y + 4.5);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * The column of seven slots, always full, reordered by swapping two. o:
 *   order  the seven step ids, in slot order
 *   steps  the log of the last run, one entry per slot, or null
 *   sel    the slot the learner has picked, or -1
 *   cur    the slot the run is on, or -1
 */
export function drawStepList(ctx, c, o) {
  const { x, w, h, pitch, y0 } = o;
  for (let i = 0; i < o.order.length; i++) {
    const y = y0 + i * pitch + ((o.dy && o.dy[i]) || 0);
    const sc = (o.sc && o.sc[i]) || 1;
    const s = stepById(o.order[i]);
    const st = o.steps ? o.steps[i] : null;
    const cur = o.cur === i;
    const sel = o.sel === i;
    const fill = cur ? mix(c.bgSurface, c.warning, 0.26) : sel ? mix(c.bgSurface, c.accent, 0.2) : c.bgSurface;
    rr(ctx, x, y + 4, w, h, 10);
    ctx.fillStyle = darken(c.bgSurface, 0.32); ctx.fill();
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = cur ? c.warning : alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x + 20, y + h / 2 + 1);
    ctx.save();
    ctx.translate(x + 46, y + h / 2);
    ctx.scale(sc, sc);
    ctx.translate(-(x + 46), -(y + h / 2));
    drawStepIcon(ctx, c, s.kind, x + 46, y + h / 2, cur ? c.warning : c.s7);
    ctx.restore();
    pill(ctx, c, s.label, x + 62, y + h / 2, {
      bg: cur ? c.warning : sel ? c.accent : c.s5, size: 14, align: 'left', scale: sc,
    });
    if (st) drawStepBadge(ctx, c, x + w - 20, y + h / 2, st.ok);
  }
}

/** Which slot a tap landed in, for hit-testing the column. */
export function listRowAt(o, p) {
  for (let i = 0; i < STEPS.length; i++) {
    const y = o.y0 + i * o.pitch;
    if (p.y > y - 8 && p.y < y + o.h + 8 && p.x > o.x - 18 && p.x < o.x + o.w + 18) return i;
  }
  return -1;
}

// -- The model ---------------------------------------------------------------------

/**
 * One division. reset(order) lays out the four chromosomes and waits; start()
 * plays the order, one step at a time, each for its own time. The result is
 * read off the model afterwards: two counts, a torn count, and whether every
 * step of the order slipped.
 */
export class MitosisRun {
  constructor(order = CORRECT, cell = CELL) {
    this.noLineup = false;          // a world with no line-up step at all
    this.reset(order, cell);
  }

  /** The four chromosomes back in the nucleus, nothing done yet. */
  reset(order = CORRECT, cell = this.cell || CELL) {
    this.cell = cell;
    this.order = order.slice();
    this.chroms = HOME.map((h, i) => ({
      i,
      rods: [{ at: 'home', slot: 0, px: h.x, py: h.y, half: false, ph: i * 0.7 }],
      side: HOME_SIDE[i],
      kT: 0, kD: 0, kF: 0,        // winding
      aT: 0, aD: 0, aF: 0,        // how far the threads have walked it in
      loose: false, torn: false,
    }));
    this.envT = 1; this.envD = 1; this.envF = 1;    // the nuclear envelope
    this.env2T = 0; this.env2D = 0; this.env2F = 0;  // the two rebuilt envelopes
    this.splitT = 0; this.splitD = 0; this.splitF = 0;
    this.copiesT = 1; this.copiesD = 1; this.copiesF = 1;
    this.groupN = { home: N_CHROM, mid: 0, L: 0, R: 0 };
    this.steps = [];                // { id, ok, why } for the run in hand
    this.i = 0; this.u = 0;
    this.active = false;
    this.pace = 1;
    this.result = null;
    this._rank();
  }

  /** The model straight into its finished state, with no animation. */
  finish(order = this.order) {
    this.reset(order);
    for (const id of order) {
      this.u = 1;
      this._doStep(id);
      this._settle();
      this.advance(9);
    }
    this.i = order.length; this.u = 0; this.active = false;
    this._read();
  }

  /**
   * Run the order instantly up to (not including) id, and wait there. Used by
   * the checkpoint beat, which has to hold the cell on the line-up and show
   * the cell refusing to cut while one chromosome is not on both ends.
   */
  applyThrough(id) {
    this.reset(this.order);
    for (const s of this.order) {
      if (s === id) break;
      this.u = 1;
      this._doStep(s);
      this._settle();
      this.advance(9);
    }
    this.i = Math.max(0, this.order.indexOf(id));
    this.u = 0;
    this.active = false;
  }

  /** Carry on from wherever applyThrough left off. */
  resume(pace = 1) {
    this.pace = pace;
    this.u = 0;
    this.active = true;
    this._doStep(this.order[this.i]);
    this._settle();
  }

  get busy() { return this.active; }
  get phase() { return this.active ? stepById(this.order[Math.min(this.i, this.order.length - 1)]) : null; }
  /** px from the cell centre to one spindle pole. */
  get pole() { return this.cell.rx * 0.83; }

  start(pace = 1) {
    this.i = 0; this.u = 0; this.pace = pace;
    this.steps = [];
    this.active = true;
    this.result = null;
    this._doStep(this.order[0]);
    this._settle();
  }

  step(d) {
    if (!this.active) return;
    this.u += (d * this.pace) / stepById(this.order[this.i]).dur;
    if (this.u >= 1) {
      this._settle();                     // u is 1, so this lands on the target
      this.i++;
      if (this.i >= this.order.length) { this.active = false; this._read(); return; }
      this.u = 0;
      this._doStep(this.order[this.i]);
    }
    this._settle();
  }

  /** Everything the drawn frame reads, interpolated across the step in hand. */
  _settle() {
    const e = easeInOut(clamp01(this.u));
    this.envD = lerp(this.envF, this.envT, e);
    this.env2D = lerp(this.env2F, this.env2T, e);
    this.splitD = lerp(this.splitF, this.splitT, e);
    this.copiesD = lerp(this.copiesF, this.copiesT, e);
    for (const ch of this.chroms) {
      ch.kD = lerp(ch.kF, ch.kT, e);
      ch.aD = lerp(ch.aF, ch.aT, e);
    }
  }

  _doStep(id) {
    this.envF = this.envD; this.env2F = this.env2D;
    this.splitF = this.splitD; this.copiesF = this.copiesD;
    for (const ch of this.chroms) { ch.kF = ch.kD; ch.aF = ch.aD; }
    let out = { ok: true, why: '' };
    if (id === 'copy') out = this._copy();
    else if (id === 'wind') out = this._wind();
    else if (id === 'envelope') out = this._envelope();
    else if (id === 'line') out = this._line();
    else if (id === 'pull') out = this._pull();
    else if (id === 'nuclei') out = this._nuclei();
    else if (id === 'split') out = this._split();
    this._rank();
    this.steps.push({ id, ok: out.ok, why: out.why });
  }

  /** Where a whole chromosome is: one place, or split across the two poles. */
  at(ch) {
    const a = ch.rods[0].at;
    return ch.rods.every((r) => r.at === a) ? a : 'apart';
  }

  _copy() {
    this.copiesT = 2;
    for (const ch of this.chroms) {
      if (ch.rods.length === 1) {
        const a = ch.rods[0];
        ch.rods.push({ at: a.at, slot: 0, px: a.px, py: a.py, half: false, ph: ch.i * 0.7 + 0.4 });
      }
    }
    return { ok: true, why: '' };
  }

  _wind() {
    let loose = 0;
    for (const ch of this.chroms) {
      if (ch.rods.length >= 2) ch.kT = 1;
      else { ch.loose = true; loose++; }
    }
    return loose
      ? { ok: false, why: 'nothing to wind: loose thread' }
      : { ok: true, why: '' };
  }

  _envelope() {
    this.envT = 0;
    // Winding first is the whole reason the chromosomes can be moved at all:
    // open the envelope while they are still two metres of thread and they
    // spill out and tangle.
    let loose = 0;
    for (const ch of this.chroms) {
      if (ch.loose || ch.kD < 0.9) { ch.loose = true; loose++; }
    }
    return loose ? { ok: false, why: 'the threads spill out' } : { ok: true, why: '' };
  }

  _line() {
    if (this.noLineup) return { ok: false, why: 'no line-up in this world' };
    if (this.envT > 0) return { ok: false, why: 'the threads cannot get in' };
    let late = 0;
    for (const ch of this.chroms) {
      ch.aT = 1;
      if (this.at(ch) === 'home') for (const r of ch.rods) r.at = 'mid';
      else late++;
    }
    return late ? { ok: false, why: 'the copies have already gone' } : { ok: true, why: '' };
  }

  _pull() {
    let untidy = 0, tangled = 0;
    for (const ch of this.chroms) {
      if (ch.torn) continue;
      const clean = this.at(ch) === 'mid' && ch.rods.length >= 2 && ch.aD > 0.98 && !ch.loose;
      if (clean) {
        ch.rods[0].at = 'L'; ch.rods[1].at = 'R';
      } else {
        if (ch.loose) tangled++; else untidy++;
        const at = this.at(ch);
        const end = at === 'L' || at === 'R' ? at : (ch.side < 0 ? 'L' : 'R');
        for (const r of ch.rods) r.at = end;
      }
    }
    if (tangled) return { ok: false, why: 'a tangle will not come apart' };
    if (untidy) return { ok: false, why: 'not all lined up' };
    return { ok: true, why: '' };
  }

  _nuclei() {
    const strays = this.chroms.filter((ch) => this.at(ch) === 'home' || this.at(ch) === 'mid').length;
    this.env2T = strays ? 0.4 : 1;
    return strays ? { ok: false, why: 'one ragged envelope, round nothing' } : { ok: true, why: '' };
  }

  _split() {
    this.splitT = 1;
    let torn = 0;
    for (const ch of this.chroms) {
      const at = this.at(ch);
      if (at !== 'home' && at !== 'mid') continue;
      ch.torn = true; torn++;
      const from = ch.rods[0];
      ch.rods = [
        { at: 'L', slot: 0, px: from.px, py: from.py, half: true, ph: ch.i * 0.7 },
        { at: 'R', slot: 0, px: from.px, py: from.py, half: true, ph: ch.i * 0.7 + 0.4 },
      ];
    }
    return torn ? { ok: false, why: `the furrow cut ${torn} in half` } : { ok: true, why: '' };
  }

  /**
   * Number the places inside each group. A chromosome takes ONE place however
   * many copies of it are in that group, so a doubled chromosome stays a
   * doubled chromosome, joined at its centromere, instead of spreading out.
   */
  _rank() {
    const n = { home: 0, mid: 0, L: 0, R: 0 };
    const rods = { home: 0, mid: 0, L: 0, R: 0 };
    const k = { home: 0, mid: 0, L: 0, R: 0 };
    for (const ch of this.chroms) {
      const at = this.at(ch);
      if (at === 'apart') {
        for (const rod of ch.rods) { rod.slot = k[rod.at]++; n[rod.at]++; rods[rod.at]++; }
        ch.slot = -1;
      } else {
        ch.slot = k[at]++;
        n[at]++;
        for (const rod of ch.rods) { rod.slot = ch.slot; rods[at]++; }
      }
    }
    this.groupN = n;
    this.rodsN = rods;
  }

  /** The read-out, once the run is over. */
  _read() {
    const wholeAt = (g) => this.chroms.filter((ch) => ch.rods.some((r) => r.at === g && !r.half));
    const countAt = (g) => new Set(wholeAt(g).map((ch) => ch.i)).size;
    const rodsAt = (g) => wholeAt(g).reduce((a, ch) => a + ch.rods.filter((r) => r.at === g && !r.half).length, 0);
    const doubled = this.chroms.filter((ch) => {
      const l = ch.rods.filter((r) => r.at === 'L' && !r.half).length;
      const rr = ch.rods.filter((r) => r.at === 'R' && !r.half).length;
      return l === 2 || rr === 2;
    }).length;
    const torn = this.chroms.filter((ch) => ch.torn).length;
    const halves = { L: 0, R: 0 };
    for (const ch of this.chroms) for (const r of ch.rods) if (r.half) halves[r.at]++;
    const allOk = this.steps.length > 0 && this.steps.every((s) => s.ok);
    const a = countAt('L'), b = countAt('R');
    this.result = {
      a, b, torn, doubled, halves, rodsA: rodsAt('L'), rodsB: rodsAt('R'), allOk,
      good: a === N_CHROM && b === N_CHROM && torn === 0 && allOk,
      slack: a === N_CHROM && b === N_CHROM && torn === 0,
      firstWhy: (this.steps.find((s) => !s.ok) || {}).why || '',
    };
    return this.result;
  }

  /** Walk every rod toward where it is going, and settle for good at the end. */
  advance(d) {
    const sp = this.splitD;
    const rate = Math.min(1, d * 4.2);
    for (const ch of this.chroms) {
      for (const r of ch.rods) {
        const g = this._goal(r, ch, sp);
        r.px += (g.x - r.px) * rate;
        r.py += (g.y - r.py) * rate;
        if (Math.abs(g.x - r.px) < 0.4) r.px = g.x;
        if (Math.abs(g.y - r.py) < 0.4) r.py = g.y;
      }
    }
  }

  _goal(r, ch, sp) {
    if (r.at === 'home') return { x: HOME[ch.i].x, y: HOME[ch.i].y };
    if (r.at === 'mid') return { x: MID_X[ch.i] * (this.cell.rx / 130), y: 0 };
    const side = r.at === 'L' ? -1 : 1;
    const s = slotPos(r.slot, this.groupN[r.at]);
    const off = side * lerp(this.pole * 0.78, this.cell.rx * 0.52, sp);
    return { x: off + s.x, y: s.y };
  }
}

/** Every rod of the run, as { rod, chrom, col } pairs, ready to draw. */
export function rodsOf(run) {
  const out = [];
  for (const ch of run.chroms) for (const r of ch.rods) out.push({ rod: r, chrom: ch });
  return out;
}

/** The cell's face while it works: it strains, and it is pleased with itself. */
export function moodOf(run) {
  if (!run.busy) {
    const r = run.result;
    if (r) return r.good ? 'ok' : 'cross';
    return 'ok';
  }
  const id = run.order[run.i];
  return id === 'line' || id === 'pull' ? 'worry' : 'ok';
}

// -- Painting one division ---------------------------------------------------------------

/**
 * The whole cell as the model stands it: the membrane, the nuclear envelope,
 * the spindle and its walkers, and the four chromosomes. Every scene in the
 * family paints its frame through this, so the cell looks the same in all three.
 */
export function drawDance(ctx, c, run, t) {
  const C = run.cell;
  const rods = rodsOf(run);
  drawCell(ctx, c, C.x, C.y, C.rx, C.ry, { split: run.splitD, face: faceFor(moodOf(run)), faceScale: 30, t, ph: 0 });
  // the nuclear envelope: one round the whole set, then two round the halves
  const envR = C.rx * 0.58;
  if (run.envD > 0.02) {
    const r = envR * (0.8 + 0.2 * run.copiesD);
    if (run.env2D > 0.5 && run.envD > 0.9) {
      const off = run.splitD * 0.5 * C.rx + (1 - run.splitD) * run.pole * 0.78;
      drawEnvelope(ctx, c, 0, 0, r * 0.8, run.envD, {
        two: true, rects: [{ x: C.x - off, y: C.y, r: r * 0.8 }, { x: C.x + off, y: C.y, r: r * 0.8 }],
      });
    } else {
      drawEnvelope(ctx, c, C.x, C.y, r, run.envD, { two: false });
    }
  }
  // the two rebuilt envelopes, drawn round each set once they are apart
  if (run.env2D > 0.05) {
    const off = run.pole * 0.78;
    const g = run.groupN.L + run.groupN.R;
    const r = C.rx * (g > 4 ? 0.3 : 0.26);
    for (const s of [-1, 1]) {
      const n = s < 0 ? run.groupN.L : run.groupN.R;
      if (!n) continue;
      drawEnvelope(ctx, c, C.x + s * off, C.y, r, run.env2D * run.env2D, { two: false });
    }
  }
  // the spindle, once there is anything to pull, and gone once the cell has
  // pinched: the threads break down as the two nuclei rebuild
  const live = [];
  for (const ch of run.chroms) {
    if (ch.torn) continue;
    const at = run.at(ch);
    const sides = at === 'L' ? -1 : at === 'R' ? 1 : 0;
    if (ch.aD <= 0.02 && sides === 0) continue;
    for (const rod of ch.rods) {
      if (ch.rods.length > 1 && sides === 0) break;   // one pair, one set of threads
      live.push({ x: C.x + rod.px, y: C.y + rod.py, out: ch.aD, ph: ch.i * 0.7, sides });
    }
  }
  if (live.length) {
    ctx.save();
    ctx.globalAlpha *= clamp01(1 - (run.splitD - 0.45) / 0.35);
    drawSpindle(ctx, c, C.x, C.y, run.pole, live, t);
    ctx.restore();
  }
  // the chromosomes, on top. While a pair is still joined the two copies stand
  // side by side with the centromere between them; once they are apart each
  // one carries the chromosome's number, so a missing colour is visible.
  for (const ch of run.chroms) {
    const pair = ch.rods.length > 1 && ch.rods[0].at === ch.rods[1].at && !ch.torn;
    // two metres of thread before it winds, a few short rods after
    const full = 32 + 8 * ch.kD + 20 * Math.max(0, 1 - ch.kD * 2);
    // wound tight, a joined pair is the X every textbook draws; still thread,
    // the two copies hang side by side at their join
    const crossed = pair && ch.kD >= 0.5;
    ch.rods.forEach((rod, k) => {
      drawChrom(ctx, c, C.x + rod.px + (pair && !crossed ? (k === 0 ? -16 : 16) : 0),
        C.y + rod.py, chromCol(c, ch.i), {
          len: rod.half ? Math.max(24, full / 2) : (crossed ? full * 2 : full),
          w: crossed ? 16 : 0, half: rod.half, loose: ch.loose, cond: ch.kD,
          ang: crossed ? (k === 0 ? -0.6 : 0.6) : 0,
          tag: pair ? null : String(ch.i + 1), ph: ch.i * 0.7,
        });
    });
    if (pair) drawCentromere(ctx, c, C.x + (ch.rods[0].px + ch.rods[1].px) / 2,
      C.y + (ch.rods[0].py + ch.rods[1].py) / 2, chromCol(c, ch.i), String(ch.i + 1));
  }
}

/** The join: the one point both copies are held at, and where the threads bite. */
export function drawCentromere(ctx, c, x, y, col, tag) {
  rr(ctx, x - 13, y - 13, 26, 26, 9);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  rr(ctx, x - 12, y - 12, 24, 24, 8);
  ctx.fillStyle = col; ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, 16);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tag, x, y);
}

/** The two daughters' readings: a big count each, once the cell has pinched. */
export function drawDaughters(ctx, c, run, t) {
  const C = run.cell;
  const sp = run.splitD;
  const r = run.result;
  if (!r && sp < 0.35) {
    // before the run: the question the counts will answer
    pill(ctx, c, 'two daughters: ?', C.x, C.y + C.ry + 22,
      { bg: mix(c.raised, c.bgDeep, 0.25), ink: c.label, size: 16 });
    return;
  }
  const off = sp * C.rx * 0.52;
  const crowded = (run.rodsN?.L ?? 0) + (run.rodsN?.R ?? 0) > 4;
  for (const s of [-1, 1]) {
    const n = s < 0 ? (r ? r.a : null) : (r ? r.b : null);
    if (n == null) continue;
    const col = n === N_CHROM ? c.good : c.bad;
    const pop = 1 + 0.1 * Math.max(0, 1 - (run.sinceEnd ?? 9) * 2.2);
    pill(ctx, c, String(n), C.x + s * off, C.y + (sp > 0.5 ? (crowded ? 92 : 58) : C.ry * 0.74),
      { bg: col, size: Math.round(22 * pop), display: true });
  }
  void t;
}

// -- The lopsided tissue -------------------------------------------------------------------

export const TISSUE = { cols: 8, pitch: 62, x0: 48, rows: [386, 452], r: 25, gens: 4, genS: 1.2 };

/**
 * A sheet of tissue, four generations of it. Each cell holds a list of
 * chromosome ids, and a repeat in that list is an extra. With the line-up
 * skipped the two daughters get whatever share of the parent's set the split
 * happened to give them, so the sheet fills with cells that have lost
 * chromosomes, cells that carry extras, dead cells, and a few that will not
 * stop dividing. With the line-up kept, every daughter gets the parent's set.
 */
export class Tissue {
  constructor(gens = TISSUE.gens) {
    this.gens = gens;
    this.reset();
  }

  reset() {
    this.rnd = mulberry32(20260927);
    this.lineup = true;
    this.gen = 0;
    this.t = 0;
    this.settled = true;          // nothing is dividing until start()
    this.tally = [];
    this.cells = [];
    for (let i = 0; i < TISSUE.cols; i++) this.cells.push({ set: [0, 1, 2, 3], fate: 'ok' });
    this.daughters = this.cells.map((c) => [c, c]);
  }

  start(lineup) {
    this.lineup = lineup;
    this.gen = 0; this.t = 0; this.settled = false;
    this.tally = [];
    this.cells = [];
    for (let i = 0; i < TISSUE.cols; i++) this.cells.push({ set: [0, 1, 2, 3], fate: 'ok' });
    this.daughters = this.cells.map((c) => [c, c]);
  }

  get busy() { return !this.settled; }

  step(d) {
    if (this.settled) return;
    this.t += d;
    if (this.t >= TISSUE.genS) {
      this.t = 0;
      this._divide();
      this.gen++;
      if (this.gen >= this.gens) { this.settled = true; this.tally.push(this._clean()); }
      else this.tally.push(this._clean());
    }
  }

  _clean() {
    return this.daughters.every(([a, b]) => a.set.length === 4 && b.set.length === 4
      && new Set(a.set).size === 4 && new Set(b.set).size === 4);
  }

  _divide() {
    const rnd = this.rnd;
    const next = [];
    this.daughters = this.cells.map((parent) => {
      if (parent.fate === 'dead') {
        // it is not dividing any more; it is just there, grey
        const pair = [{ set: parent.set.slice(), fate: 'dead' }, { set: parent.set.slice(), fate: 'dead' }];
        next.push(pair[0]);
        return pair;
      }
      const pair = this.lineup
        ? [{ set: parent.set.slice(), fate: 'ok' }, { set: parent.set.slice(), fate: 'ok' }]
        : [this._share(parent), this._share(parent)];
      next.push(pair[0]);
      return pair;
    });
    this.cells = next;
  }

  /** One daughter's share when there is no line-up: a cut of the parent's set. */
  _share(parent) {
    const rnd = this.rnd;
    const pool = parent.set.slice();
    // Fisher-Yates, so every cell's cut is a different one
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    // one chromosome in a few, both copies to the same daughter
    let dup = null;
    if (pool.length >= 2 && rnd() < 0.3) { dup = pool[0]; pool.splice(1, 1); }
    const cut = 1 + Math.floor(rnd() * pool.length);
    const mine = pool.slice(0, cut);
    if (dup) mine.push(dup);
    if (parent.roll == null) parent.roll = rnd();
    return { set: mine, fate: this.fateOf(mine, rnd, parent), roll: parent.roll };
  }

  /**
   * How a cell that just inherited this set is doing. A cell short of a
   * chromosome is on its way out - most of them do not get through the next
   * division - and a cell carrying a duplicate keeps going, some of them
   * without stopping. The roll is kept on the cell, so a cell does not change
   * its mind from one generation to the next.
   */
  fateOf(set, rnd, parent) {
    if (parent.fate === 'dead') return 'dead';
    const uniq = new Set(set).size;
    if (set.length > 4 || uniq < set.length) return parent.roll < 0.45 ? 'runaway' : 'extra';
    if (set.length < 4) return rnd() < 0.65 ? 'dead' : 'lost';
    return 'ok';
  }

  /** The tallies the run ended on, for the chips beside the sheet. */
  counts() {
    const out = { ok: 0, lost: 0, dead: 0, extra: 0, runaway: 0 };
    for (const [a, b] of this.daughters) { out[a.fate]++; out[b.fate]++; }
    return out;
  }

  draw(ctx, c, t) {
    const G = TISSUE;
    const pops = clamp01(this.t / (TISSUE.genS * 0.45));
    for (let j = 0; j < G.cols; j++) {
      const x = G.x0 + G.pitch * j;
      for (let row = 0; row < 2; row++) {
        const cell = this.daughters[j]?.[row];
        if (cell) drawTissueCell(ctx, c, x, G.rows[row], G.r, cell, pops, t, j * 1.3 + row * 0.7);
      }
      if (!this.daughters[j]) continue;
    }
    // the cleavage plane: each column is one cell, and it divided into the two
    // rows, so the plane runs between the rows
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.4);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(G.x0 - G.r - 6, (G.rows[0] + G.rows[1]) / 2);
    ctx.lineTo(G.x0 + G.pitch * (G.cols - 1) + G.r + 6, (G.rows[0] + G.rows[1]) / 2);
    ctx.stroke();
    ctx.restore();
  }
}

const FATE = {
  ok: { col: 's3', face: 'full', chip: 'four, same as the parent' },
  lost: { col: 's2', face: 'grip', chip: 'missing a chromosome' },
  dead: { col: 'waste', face: 'hunt', chip: 'dead: too few' },
  extra: { col: 's6', face: 'grip', chip: 'carrying an extra' },
  runaway: { col: 'flame', face: 'hunt', chip: 'extra: will not stop' },
};

/** One cell of the tissue sheet: membrane, face, and the chromosomes it holds. */
export function drawTissueCell(ctx, c, x, y, r, cell, pop, t, ph) {
  const f = FATE[cell.fate] || FATE.ok;
  const col = c[f.col];
  const wob = 0.06 + 0.03 * Math.sin(t * 2 + ph);
  const k = 0.55 + 0.45 * outBack(pop);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-x, -y);
  blob(ctx, x, y + 3, r, r * 0.92, 7, wob, ph + t * 0.7);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  blob(ctx, x, y, r, r * 0.92, 7, wob, ph + t * 0.7);
  ctx.fillStyle = cell.fate === 'dead' ? mix(col, c.bgDeep, 0.35) : col; ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.6); ctx.fill();
  // the chromosomes it ended up with, one dot each, a repeat side by side
  const n = cell.set.length;
  for (let i = 0; i < n; i++) {
    const seen = cell.set.indexOf(cell.set[i]) !== i;
    const gx = x + ((i % 3) - 1) * 10;
    const gy = y + 9 + Math.floor(i / 3) * 10;
    ctx.beginPath();
    ctx.arc(gx, gy + 1.5, seen ? 5.4 : 4.8, 0, TAU);
    ctx.fillStyle = darken(chromCol(c, cell.set[i]), 0.4); ctx.fill();
    ctx.beginPath();
    ctx.arc(gx, gy, seen ? 5.4 : 4.8, 0, TAU);
    ctx.fillStyle = chromCol(c, cell.set[i]); ctx.fill();
  }
  drawCellFace(ctx, c, x, y - r * 0.42, 17, f.face, t);
  if (cell.fate === 'runaway') {
    ctx.beginPath();
    ctx.arc(x, y, r * (1.16 + 0.06 * Math.sin(t * 5 + ph)), 0, TAU);
    ctx.strokeStyle = alpha(c.flame, 0.75);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/** The chip that names a cell's fate, for the tally beside the sheet. */
export const fateChip = (fate) => (FATE[fate] || FATE.ok).chip;

/**
 * The cell cycle as a 2x2 loop with arrows going round it: grow, copy the
 * tape, grow more, divide, and back to grow. u is 0..1 round the loop, and the
 * node it is on is the one lit.
 */
export function drawCycleRing(ctx, c, u) {
  const P = RING.at;
  const heads = P.map((p, i) => {
    const a = p.x < RING.mid.x ? -0.42 : 0.42;
    return { x: p.x, y: p.y, a };
  });
  ctx.save();
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const p = P[i], q = P[(i + 1) % 4];
    const d = 46;
    const ux = (q.x - p.x) / Math.hypot(q.x - p.x, q.y - p.y);
    const uy = (q.y - p.y) / Math.hypot(q.x - p.x, q.y - p.y);
    const sx = p.x + ux * d, sy = p.y + uy * d;
    const ex = q.x - ux * d, ey = q.y - uy * d;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = alpha(c.labelMuted, 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - ux * 11 - uy * 7, ey - uy * 11 + ux * 7);
    ctx.lineTo(ex - ux * 11 + uy * 7, ey - uy * 11 - ux * 7);
    ctx.closePath();
    ctx.fillStyle = c.labelMuted;
    ctx.fill();
  }
  ctx.restore();
  // the little cell at the middle of the loop, wearing the same face
  drawCell(ctx, c, RING.mid.x, RING.mid.y, 46, 40, { face: 'full', faceScale: 17, t: 0, ph: 1 });
  const n = Math.floor(clamp01(u) * 4) % 4;
  CYCLE.forEach((k, i) => {
    const on = i === n;
    pill(ctx, c, k.label, P[i].x, P[i].y,
      { bg: on ? c.warning : c[k.col], size: 15, scale: on ? 1.06 : 1 });
    if (on) {
      ctx.beginPath();
      ctx.arc(P[i].x, P[i].y, 40, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.warning, 0.55);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  });
  void heads;
}


