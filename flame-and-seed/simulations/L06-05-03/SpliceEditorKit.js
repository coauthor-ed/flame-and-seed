/**
 * SpliceEditorKit - L06-05-03 (One gene, several proteins). One five-exon gene, the
 * copy of it on the tape, the machine that cuts and joins, the pore it leaves by,
 * and the fold-it bench from IV.5 that folds every message the editor exports.
 *
 *   EXONS, seqOf, keyOf       the gene: five exons of three beads, and the message
 *                             a chosen subset spells out, in order.
 *   POSES, poseOf             where each message folds. Every pose was found by
 *                             searching legal 90-degree swings, so the fold-it grid
 *                             could actually reach each one. Encoding: "xy" per bead.
 *   jobOf, JOBS               the job a folded shape is given, and the three jobs
 *                             with their chips and their pictures.
 *   TAPE MACHINE PORE TANK JOBBOX RIBBON RECORD   the bench layout, shared by the
 *                             three scenes beside it.
 *   drawCopy drawSign drawMachine drawPore drawBeadDot drawRibbon drawJobBox
 *   drawRecord drawJobIcon thumbOf drawSoil drawPlant drawVersionChip   the parts.
 *   SpliceRun                 the run model: cut, join, export, fold, then done.
 *   Record                    the tally of proteins found, one row per exon subset.
 *   Counter                   a number that eases from where it was to where the
 *                             dial says it should be, and holds still to be read.
 *   COUNTS                    20 000 genes, 120 000 proteins, 20 000 one-way.
 *
 * Not a scene: no class here exports a simulation. Colours are the theme's own.
 */
import {
  W, alpha, mix, darken, lighten, rr, ellipse, font, pill, popAt, outBack,
  drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { cellAt, drawTank, drawChain, beadCol, isOily } from '../L04-05-03/FoldItKit.js';
import { chargeOf } from '../L04-05-01/AminoKit.js';

// -- The gene ------------------------------------------------------------------

/** The gene: five exons, three beads each. The order is the gene's own. */
export const EXONS = [
  { id: 1, beads: 'GTA' },
  { id: 2, beads: 'KSV' },
  { id: 3, beads: 'LIM' },
  { id: 4, beads: 'NQD' },
  { id: 5, beads: 'EST' },
];
export const KEEP_ALL = [1, 2, 3, 4, 5];
/** The four subsets the lesson walks through, in order. */
export const SCRIPT = [KEEP_ALL, [1, 2, 4, 5], [1, 3, 4, 5], [1, 4, 5]];

/** '1245' for the exons kept, in order. */
export function keyOf(keep) { return keep.map((k) => k).join(''); }

/** The message a subset spells: the beads of its exons, in order. */
export function seqOf(keep) {
  return keep.map((k) => EXONS[k - 1].beads).join('');
}

/** Which bead of the message each exon contributed, for the gap marks. */
export function exonSpans(keep) {
  let at = 0;
  return keep.map((k) => {
    const from = at;
    at += EXONS[k - 1].beads.length;
    return { id: k, from, to: at - 1 };
  });
}

/**
 * Where each message folds, found by annealing over legal 90-degree swings with
 * a seed per subset. Chains shorter than six beads cannot fold at all, so theirs
 * is the straight chain, which is what the search returns for them.
 */
const POSE_TABLE = {
  '1': '00 10 20', '2': '00 10 20', '3': '00 10 20', '4': '00 10 20', '5': '00 10 20',
  '12': '00 10 20 30 40 50', '13': '00 10 20 30 40 50', '14': '00 10 20 30 40 50',
  '15': '00 10 20 30 40 50', '23': '00 10 20 30 40 50', '24': '24 34 44 43 33 23',
  '25': '22 32 33 23 13 03', '34': '00 10 20 30 40 50', '35': '00 10 20 30 40 50',
  '45': '00 10 20 30 40 50',
  '123': '51 61 62 63 53 52 42 32 43', '124': '11 10 20 30 31 21 22 23 32',
  '125': '33 43 53 54 55 65 64 63 52', '134': '55 45 44 43 53 54 64 63 52',
  '135': '13 14 24 34 33 23 22 32 43', '145': '53 52 51 41 40 50 60 70 61',
  '234': '31 32 42 52 51 41 40 50 61', '235': '64 65 55 45 44 54 53 43 34',
  '245': '15 05 04 14 24 25 35 45 34', '345': '51 52 42 41 40 50 60 70 61',
  '1234': '42 43 33 32 22 23 24 34 25 15 14 13', '1235': '51 61 62 72 73 63 53 52 43 44 54 64',
  '1245': '24 14 13 12 22 23 33 32 21 11 01 00', '1345': '31 32 42 52 51 41 40 50 61 62 63 53',
  '2345': '02 03 13 23 22 12 11 21 32 33 34 24',
  '12345': '33 43 42 52 51 41 31 21 32 22 12 11 10 20 30',
};

/** The cells the message folds into, one xy pair per bead. */
export function poseOf(keep) {
  const row = POSE_TABLE[keyOf(keep)] ?? POSE_TABLE['12345'];
  return row.split(' ').map((p) => ({ x: +p[0], y: +p[1] }));
}

/**
 * How many oily beads the fold has tucked together, clear of the water. A real
 * membrane anchor is a stretch of oily side chains; on the flat grid it can only
 * ever be an approximation, which the Lens card admits.
 */
export function coreOf(cells, seq) {
  const wet = new Set();
  const idx = new Map(cells.map((p, i) => [p.x + ',' + p.y, i]));
  for (let i = 0; i < cells.length; i++) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!idx.has(cells[i].x + dx + ',' + (cells[i].y + dy))) wet.add(i);
    }
  }
  let core = 0;
  for (let i = 0; i < cells.length; i++) {
    if (!isOily(seq[i]) || wet.has(i)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = idx.get(cells[i].x + dx + ',' + (cells[i].y + dy));
      if (j != null && isOily(seq[j])) { core++; break; }
    }
  }
  return core;
}

/** True when the fold has brought a plus bead and a minus bead side by side. */
export function pairedOf(cells, seq) {
  const idx = new Map(cells.map((p, i) => [p.x + ',' + p.y, i]));
  for (let i = 0; i < cells.length; i++) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = idx.get(cells[i].x + dx + ',' + (cells[i].y + dy));
      if (j == null || j <= i) continue;
      if (chargeOf(seq[i]) * chargeOf(seq[j]) === -1) return true;
    }
  }
  return false;
}

/** The three jobs a fold can be given, with the chip they wear. */
export const JOBS = {
  membrane: { id: 'membrane', label: 'sits in a membrane', short: 'in a membrane', col: 's1' },
  partner: { id: 'partner', label: 'binds a partner', short: 'binds a partner', col: 's5' },
  free: { id: 'free', label: 'floats free', short: 'floats free', col: 's2' },
};

/**
 * The job of the protein a subset makes: an oily core tucked clear of the water
 * makes a membrane protein, a plus meeting a minus makes one that binds a partner,
 * and a chain with neither floats free. Illustrated, as the Lens card says.
 */
export function jobOf(keep) {
  const cells = poseOf(keep);
  const seq = seqOf(keep);
  if (coreOf(cells, seq) >= 3) return JOBS.membrane;
  if (pairedOf(cells, seq)) return JOBS.partner;
  return JOBS.free;
}

/** The whole standing state of one choice: the message, its fold and its job. */
export function proteinOf(keep) {
  return { key: keyOf(keep), keep: keep.slice(), seq: seqOf(keep), cells: poseOf(keep), job: jobOf(keep) };
}

// -- The bench layout ----------------------------------------------------------

const BLOCK = 94, INTRON = 27, BLOCK_H = 50, BLOCK_Y = 8;
const TAPE_W = BLOCK * 5 + INTRON * 4;

/** The copy on the tape: five exon blocks with intron between them. */
export const TAPE = { x: 20, y: 56, w: 580, h: 76, block: BLOCK, intron: INTRON, blockH: BLOCK_H, blockY: BLOCK_Y };
/** The row the machine travels along, and the pore the message leaves by. */
export const MACHINE = { y: 30, x0: 226, x1: 580, w: 48, h: 38 };
export const PORE = { x: 632, y: 120, r: 17 };
/** The fold-it tank, at IV.5's cell size: 8 x 6 water cells. */
export const TANK = { cols: 8, rows: 6, cell: 34, x: 20, y: 170 };
export const JOBBOX = { x: 20, y: 394, w: 296, h: 106 };
export const RIBBON = { x: 366, y: 152, w: 294, h: 76 };
export const RECORD = { x: 366, y: 236, w: 294, h: 264 };
/** Top right: the phase chip, and the hint that pulses when there is one to give. */
export const CORNER = { x: 660, y: 30 };

/** The box of exon i (0-based) on the tape. */
export function exonBox(i) {
  const x = TAPE.x + (TAPE.w - TAPE_W) / 2 + i * (BLOCK + INTRON);
  return { x, y: TAPE.y + BLOCK_Y, w: BLOCK, h: BLOCK_H };
}

/** The gap of intron i (0-based, between exon i and i+1), as a line. */
export function intronLine(i) {
  const a = exonBox(i);
  return { x0: a.x + a.w + 5, x1: a.x + a.w + INTRON - 5, y: TAPE.y + BLOCK_Y + BLOCK_H / 2 };
}

// -- The copy on the tape -------------------------------------------------------

/** One bead: its IV.5 colour, a cushion, a highlight, and a face when it fits. */
export function drawBeadDot(ctx, c, x, y, r, code, o = {}) {
  const col = beadCol(c, code);
  const face = o.face !== false && r >= 6;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + Math.max(1.5, r * 0.22), r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = o.faded ? mix(c.bgSurface, col, 0.35) : col;
  ctx.fill();
  if (r >= 5) {
    ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.28, r * 0.16, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  const q = chargeOf(code);
  if (q !== 0) {
    ctx.fillStyle = darken(col, 0.72);
    if (q > 0) {
      rr(ctx, x - r * 0.34, y - r * 0.09, r * 0.68, r * 0.18, r * 0.09);
      ctx.fill();
      rr(ctx, x - r * 0.09, y - r * 0.34, r * 0.18, r * 0.68, r * 0.09);
      ctx.fill();
    } else {
      rr(ctx, x - r * 0.34, y - r * 0.09, r * 0.68, r * 0.18, r * 0.09);
      ctx.fill();
    }
  }
  if (face) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * r * 0.3, y - r * 0.08, Math.max(0.9, r * 0.13), 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
    if (r >= 8) {
      ctx.beginPath();
      ctx.arc(x, y + r * 0.26, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = darken(col, 0.72);
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * A boundary sign: the small mark the machine reads at an edge. on is the sign
 * lit, dim the sign the copy still carries but nobody is reading, and hidden the
 * sign a protein has covered over.
 */
export function drawSign(ctx, c, x, y, state, t) {
  const lit = state === 'on';
  const col = lit ? c.accent : state === 'hidden' ? c.bad : mix(c.bgSurface, c.stroke, 0.9);
  const bob = lit ? Math.sin(t * 3 + x * 0.05) * 0.8 : 0;
  ctx.save();
  if (lit) {
    ctx.beginPath();
    ctx.arc(x, y - 1 + bob, 9 + Math.sin(t * 4 + x) * 0.8, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.accent, 0.18);
    ctx.fill();
  }
  rr(ctx, x - 1.5, y - 1 + bob, 3, 11, 1.5);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, x - 5, y - 9 + bob, 10, 9, 3);
  ctx.fillStyle = col;
  ctx.fill();
  if (state === 'hidden') {
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 9 + bob);
    ctx.lineTo(x + 5, y + 1 + bob);
    ctx.moveTo(x + 5, y - 9 + bob);
    ctx.lineTo(x - 5, y + 1 + bob);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The copy of the gene on the tape. o: { keep, t, hot, signs, jump }
 * keep: the exon ids kept. hot: the one under the finger. signs: {id: state}.
 * jump: 0..1, how far the kept blocks have closed up while they join.
 */
export function drawCopy(ctx, c, o = {}) {
  const keep = o.keep ?? KEEP_ALL;
  const t = o.t ?? 0;
  const jump = o.jump ?? 0;
  const signs = o.signs ?? {};
  const locked = o.locked ?? [];
  for (let i = 0; i < EXONS.length; i++) {
    const id = EXONS[i].id;
    const b = exonBox(i);
    const on = keep.includes(id);
    const pressed = o.hot === id;
    // while joining, the kept blocks close up and the skipped ones slide away
    const gone = on ? jump : Math.min(1, jump * 1.35);
    const x = b.x + (on ? 0 : (EXONS.length / 2 - i) * 26 * jump);
    const w = b.w * (on ? 1 - 0.06 * jump : 1);
    const y = b.y + (on ? 0 : 6 * jump);
    const col = on ? mix(c.bgSurface, c.s3, 0.62) : mix(c.bgSurface, c.stroke, 0.34);
    ctx.save();
    ctx.globalAlpha *= 1 - gone * (on ? 0.45 : 1);
    rr(ctx, x + 2, y + 4, w, b.h, 9);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, b.h, 9);
    ctx.fillStyle = pressed && on ? mix(c.bgSurface, c.s3, 0.6) : col;
    ctx.fill();
    rr(ctx, x + 5, y + 3, w - 10, 5, 2.5);
    ctx.fillStyle = alpha(c.s3, on ? 0.3 : 0.1);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    // the exon beads, in the copy's own colours
    const beads = EXONS[i].beads;
    for (let k = 0; k < beads.length; k++) {
      const bx = x + w / 2 + (k - (beads.length - 1) / 2) * 22;
      drawBeadDot(ctx, c, bx, y + b.h / 2, 9, beads[k], { faded: !on, alpha: on ? 1 : 0.7 });
    }
    if (!on) {
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 26, y + b.h / 2 - 12);
      ctx.lineTo(x + w / 2 + 26, y + b.h / 2 + 12);
      ctx.strokeStyle = mix(c.bgSurface, c.bad, 0.85);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
    // the exon chip below the block; a locked exon says so, so the tap is not a dead one
    const held = locked.includes(id);
    pill(ctx, c, held ? `${id} always` : on ? String(id) : 'skip ' + id, x + w / 2, TAPE.y + TAPE.h - 8, {
      bg: on ? c.s3 : c.labelMuted, size: 14, alpha: 1 - gone * 0.6,
    });
    // a boundary sign at each end of the block
    const s1 = signs[id + 'a'] ?? (on ? 'on' : 'dim');
    const s2 = signs[id + 'b'] ?? (on ? 'on' : 'dim');
    drawSign(ctx, c, x - 5, y + b.h / 2, s1, t);
    drawSign(ctx, c, x + w + 5, y + b.h / 2, s2, t);
  }
  // the introns: strokes, so they never read as a chip's box
  for (let i = 0; i < EXONS.length - 1; i++) {
    const l = intronLine(i);
    ctx.save();
    ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.42);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(l.x0, l.y);
    ctx.lineTo(l.x1, l.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

/** The part tags under the tape, for the labelled explainer. */
export function drawTapeTags(ctx, c, y) {
  const a = exonBox(0), b = exonBox(4);
  const mid = intronLine(1);
  pill(ctx, c, 'exon', a.x + 14, y, { bg: c.s3, size: 14, align: 'left' });
  pill(ctx, c, 'intron', (mid.x0 + mid.x1) / 2, y, { bg: c.labelMuted, size: 14 });
  pill(ctx, c, 'exon', b.x + b.w - 14, y, { bg: c.s3, size: 14, align: 'right' });
}

/** A little pointer from a chip to the thing it names. */
export function tag(ctx, c, text, x, y, to, col) {
  pill(ctx, c, text, x, y, { bg: col, size: 14 });
}

// -- The machine, the pore, the export -----------------------------------------

/** The splicing machine: a little clamped robot with two pincers. snap 0..1. */
export function drawMachine(ctx, c, x, y, o = {}) {
  const t = o.t ?? 0;
  const snap = o.snap ?? 0;
  const w = MACHINE.w, h = MACHINE.h;
  const wob = Math.sin(t * 6) * (o.moving ? 1.1 : 0.3);
  ctx.save();
  ctx.translate(x, y + wob);
  // the pincers, behind the body
  for (const s of [-1, 1]) {
    const px = s * (w / 2 + 4), open = 7 - snap * 5;
    ctx.strokeStyle = darken(c.stroke, 0.2);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, -6);
    ctx.lineTo(px + s * open, -12);
    ctx.moveTo(px, 4);
    ctx.lineTo(px + s * open, 9);
    ctx.stroke();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // body
  rr(ctx, -w / 2 + 2, -h / 2 + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, -w / 2, -h / 2, w, h, 11);
  ctx.fillStyle = mix(c.bgSurface, c.s6, 0.5);
  ctx.fill();
  rr(ctx, -w / 2 + 5, -h / 2 + 3, w - 10, 5, 2.5);
  ctx.fillStyle = alpha(c.s6, 0.4);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  // visor and eyes
  rr(ctx, -13, -8, 26, 16, 8);
  ctx.fillStyle = mix(c.bgDeep, c.s1, 0.25);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, s * 6, -1, 3.4, 3.8);
    ctx.fillStyle = c.label;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 6 + 1, 0, 1.7, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 5.5, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = alpha(c.label, 0.85);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The nuclear pore: a ring with a channel, and the message going through it. */
export function drawPore(ctx, c, x, y, t, glow = 0) {
  const r = PORE.r;
  const pulse = 1 + 0.03 * Math.sin(t * 2.2);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 4, r * pulse + 2, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  // the channel: eight spokes of the pore's ring
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.6);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r - 7, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  if (glow > 0.01) {
    ctx.beginPath();
    ctx.arc(x, y, r + 7 + (1 - glow) * 9, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.accent, glow * 0.75);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r - 7, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.accent, 0.35 * glow);
    ctx.fill();
  }
  ctx.restore();
}

/** Where bead i of the message sits in the ribbon card. */
export function ribbonPos(i, n) {
  const r = 9;
  const pad = 16;
  const inner = RIBBON.w - pad * 2;
  const pitch = n > 1 ? Math.min(21, (inner - r * 2) / (n - 1)) : 0;
  const w = pitch * (n - 1);
  return { x: RIBBON.x + RIBBON.w / 2 - w / 2 + i * pitch, y: RIBBON.y + RIBBON.h / 2 + 4, r };
}

/**
 * One chain drawn as a row of beads, for the side-by-side a skipped exon makes.
 * o: { x, y, pitch, r, gap: [from, to], alpha, t } - the beads from..to are gone,
 * so a dashed scar stands in their place.
 */
export function drawChainRow(ctx, c, seq, o = {}) {
  const x0 = o.x ?? 110, y = o.y ?? 0, pitch = o.pitch ?? 18, r = o.r ?? 7;
  const gap = o.gap ?? null;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [{ w: r * 0.62, col: darken(c.bgDeep, 0.15) }, { w: r * 0.34, col: mix(c.bgSurface, c.labelMuted, 0.55) }]) {
    ctx.strokeStyle = pass.col;
    ctx.lineWidth = pass.w;
    ctx.beginPath();
    for (let i = 0; i < seq.length; i++) {
      const px = x0 + i * pitch, py = y + (gap && i > gap[0] && i <= gap[1] ? -3 : 0);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  for (let i = 0; i < seq.length; i++) {
    if (gap && i > gap[0] && i <= gap[1]) continue;
    drawBeadDot(ctx, c, x0 + i * pitch, y, r, seq[i], { t: o.t });
  }
  if (gap) {
    const a = x0 + (gap[0] + 1) * pitch, b = x0 + gap[1] * pitch;
    ctx.beginPath();
    ctx.moveTo(a, y);
    ctx.lineTo(b, y);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/**
 * A whole gene as five small blocks, the kept ones lit. Used to say which exons a
 * recipe kept, without drawing the beads again.
 */
export function drawMiniTape(ctx, c, keep, x, y, w, h = 18) {
  const gap = 3, bw = (w - gap * 4) / 5;
  for (let i = 0; i < EXONS.length; i++) {
    const on = keep.includes(EXONS[i].id);
    const bx = x + i * (bw + gap);
    rr(ctx, bx, y + 2, bw, h, 3);
    ctx.fillStyle = darken(c.bgSurface, 0.25);
    ctx.fill();
    rr(ctx, bx, y, bw, h, 3);
    ctx.fillStyle = on ? mix(c.bgSurface, c.s3, 0.7) : mix(c.bgSurface, c.stroke, 0.5);
    ctx.fill();
  }
}

/** The message card: the panel and its tag, whatever is in it. */
export function drawMessageCard(ctx, c) {
  drawCard(ctx, c, RIBBON.x, RIBBON.y, RIBBON.w, RIBBON.h);
  pill(ctx, c, 'the message', RIBBON.x + RIBBON.w / 2, RIBBON.y + 18, { bg: c.labelMuted, size: 14 });
}

/** The message card with an empty rope in it: nothing has been spliced yet. */
export function drawRibbonEmpty(ctx, c) {
  const y = RIBBON.y + RIBBON.h / 2 + 4;
  ctx.save();
  ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.7);
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 7]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(RIBBON.x + 26, y);
  ctx.lineTo(RIBBON.x + RIBBON.w - 26, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/**
 * The exported message: a rope of beads in the ribbon card. o: { alpha, spans,
 * gap } - gap names the exon whose beads are missing, drawn as a scar.
 */
export function drawRibbon(ctx, c, seq, o = {}) {
  const n = seq.length;
  const pts = [];
  for (let i = 0; i < n; i++) pts.push(ribbonPos(i, n));
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the rope
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [{ w: 6, col: darken(c.bgDeep, 0.15) }, { w: 3, col: mix(c.bgSurface, c.labelMuted, 0.55) }]) {
    ctx.strokeStyle = pass.col;
    ctx.lineWidth = pass.w;
    ctx.beginPath();
    for (let i = 0; i < n; i++) (i === 0 ? ctx.moveTo(pts[i].x, pts[i].y) : ctx.lineTo(pts[i].x, pts[i].y));
    ctx.stroke();
  }
  for (let i = 0; i < n; i++) drawBeadDot(ctx, c, pts[i].x, pts[i].y, pts[i].r, seq[i], { t: o.t });
  if (o.gap != null) {
    // the beads of one exon are gone: a marked break in the rope
    const sp = (o.spans ?? []).find((s) => s.id === o.gap);
    if (sp) {
      const a = ribbonPos(Math.max(0, sp.from - 1), n), b = ribbonPos(Math.min(n - 1, sp.to + 1), n);
      ctx.beginPath();
      ctx.moveTo(a.x + 8, a.y);
      ctx.lineTo(b.x - 8, b.y);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
  return pts;
}

/** The message flying out of the tape and into the ribbon card. u 0..1. */
export function drawExport(ctx, c, seq, u, t) {
  const n = seq.length;
  const start = { x: TAPE.x + TAPE.w - 8, y: TAPE.y + 33 };
  ctx.save();
  for (let i = 0; i < n; i++) {
    const to = ribbonPos(i, n);
    const k = Math.max(0, Math.min(1, u * 1.5 - i * 0.035));
    const e = outBack(k);
    const via = { x: PORE.x, y: PORE.y };
    const x = k < 0.5
      ? start.x + (via.x - start.x) * (k / 0.5)
      : via.x + (to.x - via.x) * ((k - 0.5) / 0.5);
    const y = k < 0.5
      ? start.y + (via.y - start.y) * (k / 0.5)
      : via.y + (to.y - via.y) * ((k - 0.5) / 0.5);
    drawBeadDot(ctx, c, x, y, to.r * (0.7 + 0.3 * e), seq[i], { t, alpha: k < 1 ? 1 : 1 });
  }
  ctx.restore();
}

// -- The fold bench -------------------------------------------------------------

/** The tank with the water in it, ready for a fold. */
export function drawTankBench(ctx, c, t) {
  drawTank(ctx, c, TANK, { t, n: 7, ripple: 0 });
}

/** The folded message in the tank. cells null draws the empty bench. */
export function drawFold(ctx, c, cells, seq, t, o = {}) {
  if (!cells) return;
  drawChain(ctx, c, TANK, cells, seq, { t, showLinks: o.links !== false });
}

/**
 * The message flying from the ribbon into the tank, one bead after another, and
 * the tank's chain fading in behind it. u 0..1.
 */
export function drawFlight(ctx, c, cells, seq, u, t) {
  const pts = [];
  for (let i = 0; i < cells.length; i++) pts.push(cellAt(TANK, cells[i].x, cells[i].y));
  const from = [];
  for (let i = 0; i < seq.length; i++) from.push(ribbonPos(i, seq.length));
  // the rope follows the same interpolation, so the chain never snaps
  const at = (i) => {
    const k = Math.max(0, Math.min(1, u * 1.6 - i * 0.045));
    const e = outBack(k);
    return {
      x: from[i].x + (pts[i].x - from[i].x) * e,
      y: from[i].y + (pts[i].y - from[i].y) * e,
      k,
    };
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [{ w: 8, col: darken(c.bgDeep, 0.15) }, { w: 4, col: mix(c.bgSurface, c.labelMuted, 0.55) }]) {
    ctx.strokeStyle = pass.col;
    ctx.lineWidth = pass.w;
    ctx.beginPath();
    for (let i = 0; i < cells.length; i++) {
      const p = at(i);
      i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  for (let i = 0; i < cells.length; i++) {
    const p = at(i);
    drawBeadDot(ctx, c, p.x, p.y, 12, seq[i], { t, alpha: 0.35 + 0.65 * p.k });
  }
  ctx.restore();
}

/** A folded shape as a small picture, for the record rows and the tape strip. */
export function thumbOf(ctx, c, cells, box, col) {
  const cell = Math.min(box.w / 8, box.h / 6);
  const g = { cols: 8, rows: 6, cell, x: box.x, y: box.y };
  const pts = cells.map((p) => cellAt(g, p.x, p.y));
  const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x));
  const y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y));
  const dx = box.x + (box.w - (x1 - x0)) / 2 - x0, dy = box.y + (box.h - (y1 - y0)) / 2 - y0;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [{ w: 5, col: darken(col, 0.35) }, { w: 2.5, col: col }]) {
    ctx.strokeStyle = pass.col;
    ctx.lineWidth = pass.w;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p = { x: pts[i].x + dx, y: pts[i].y + dy };
      i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  for (const p of pts) {
    ctx.beginPath();
    ctx.arc(p.x + dx, p.y + dy, 2, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

// -- The three jobs -------------------------------------------------------------

/** A slab of membrane: two rows of lipid heads with tails between them. */
export function drawMembrane(ctx, c, x, y, w, h, head = 4.6) {
  const gap = h < 10 ? 9 : 11;
  const n = Math.floor(w / gap);
  const x0 = x + (w - (n - 1) * gap) / 2;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const hx = x0 + i * gap;
    for (const [hy, flip] of [[y, -1], [y + h, 1]]) {
      ctx.beginPath();
      ctx.moveTo(hx, hy + flip * 2);
      ctx.lineTo(hx, hy + flip * (h / 2 + 2));
      ctx.strokeStyle = alpha(c.s2, 0.85);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, hy + flip * (h / 2 + 5), head, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s2, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, hy + flip * (h / 2 + 3.5), head, 0, Math.PI * 2);
      ctx.fillStyle = c.s2;
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * What a folded protein is doing, drawn small: tucked in a membrane, tied to a
 * partner, or loose in the water. box is where the picture goes.
 */
export function drawJobIcon(ctx, c, job, box, t, cells) {
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  const col = c[job.col];
  if (job.id === 'membrane') {
    drawMembrane(ctx, c, box.x + 6, cy - 4, box.w - 12, 8, 3.8);
    if (cells) thumbOf(ctx, c, cells, { x: cx - 30, y: cy - 15, w: 60, h: 30 }, col);
    else {
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 13, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
    return;
  }
  if (job.id === 'partner') {
    // the protein and the partner it has caught, tied across
    const a = { x: cx - 22, y: cy - 3 }, b = { x: cx + 24, y: cy - 1 };
    for (const [p, r, tint] of [[a, 15, col], [b, 13, c.s4]]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y + 3, r, 0, Math.PI * 2);
      ctx.fillStyle = darken(tint, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = tint;
      ctx.fill();
      ellipse(ctx, p.x - r * 0.3, p.y - r * 0.4, r * 0.28, r * 0.16, -0.5);
      ctx.fillStyle = lighten(tint, 0.55);
      ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(p.x + s * r * 0.28, p.y - 1, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = darken(tint, 0.75);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y + r * 0.34, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = darken(tint, 0.7);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(a.x + 12, a.y);
    ctx.lineTo(b.x - 11, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }
  // free: a loose chain bobbing in the water, with a wake
  const bob = Math.sin(t * 1.8) * 3;
  if (cells) thumbOf(ctx, c, cells, { x: cx - 32, y: cy - 20 + bob, w: 64, h: 38 }, col);
  else {
    ctx.beginPath();
    ctx.arc(cx, cy - 3 + bob, 15, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy - 5 + bob, 15, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + s * 5, cy - 6 + bob, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.75);
      ctx.fill();
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.9);
    ctx.beginPath();
    ctx.arc(cx - 40 + i * 8, cy - 16 + bob - a * 6, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.water, 0.5 * a + 0.2);
    ctx.fill();
  }
}

/**
 * The job card: the picture of what the fold is doing, the chip that names it, and
 * the exon subset the fold on the bench belongs to. job null means not folded yet.
 */
export function drawJobBox(ctx, c, job, cells, t, o = {}) {
  const b = JOBBOX;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  if (!job) {
    pill(ctx, c, 'the job', b.x + 46, b.y + 16, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'nothing folded yet', b.x + b.w / 2, b.y + 54, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'splice it, and the job lands', b.x + b.w / 2, b.y + 88, { bg: c.accent, size: 14 });
    return;
  }
  pill(ctx, c, 'the job', b.x + 46, b.y + 16, { bg: c.labelMuted, size: 14 });
  drawJobIcon(ctx, c, job, { x: b.x + 4, y: b.y + 36, w: 88, h: 38 }, t, cells);
  const q = popAt(o.age ?? 1, o.at ?? 0);
  pill(ctx, c, job.label, b.x + 186, b.y + 48, { bg: c[job.col], size: 16, display: true, ...(q || {}) });
  pill(ctx, c, `fold of ${o.subset}`, b.x + b.w / 2, b.y + 88, { bg: c.labelMuted, size: 14 });
}

// -- The record ----------------------------------------------------------------

/**
 * The proteins found so far, one row per exon subset, and the count of them.
 * o: { t, count, countAge } - countAge is seconds since the count last changed,
 * which pops the number.
 */
export function drawRecord(ctx, c, rec, o = {}) {
  const b = RECORD;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, 'proteins found', b.x + b.w / 2, b.y + 20, { bg: c.s4, size: 15 });
  const rows = rec.rows.slice(-6);
  const top = b.y + 44;
  rows.forEach((r, i) => {
    const y = top + i * 25;
    const isNew = o.newest === r.key;
    // the two chips chain by measured width, so a long job name never lands on the key
    let px = b.x + 12;
    px += pill(ctx, c, r.key, px, y, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
    pill(ctx, c, r.job.short, px, y, { bg: c[r.job.col], size: 14, align: 'left' });
    if (isNew) {
      ctx.beginPath();
      ctx.arc(b.x + b.w - 26, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = c.good;
      ctx.fill();
    }
  });
  if (!rows.length) {
    pill(ctx, c, 'none yet', b.x + b.w / 2, top + 13, { bg: c.labelMuted, size: 14 });
  } else if (rec.rows.length > 6) {
    pill(ctx, c, `+${rec.rows.length - 6} more`, b.x + b.w - 14, top + rows.length * 25, {
      bg: c.labelMuted, size: 14, align: 'right',
    });
  }
  // the count: how many proteins one gene has given
  const cy = b.y + b.h - 60;
  const age = o.countAge == null ? 9 : Math.max(0, o.countAge);
  const pop = Math.max(0, 1 - age / 0.5);
  ctx.save();
  ctx.font = font(c, 800, Math.round(40 * (1 + 0.16 * pop)), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText(String(rec.count), b.x + b.w / 2, cy);
  ctx.restore();
  if (rec.count > 1) {
    const p = popAt(age, 0);
    pill(ctx, c, 'one gene, more than one', b.x + b.w / 2, b.y + b.h - 22, { bg: c.good, size: 14, ...(p || {}) });
  } else {
    pill(ctx, c, 'from one gene', b.x + b.w / 2, b.y + b.h - 22, { bg: c.labelMuted, size: 14 });
  }
}

// -- The models ----------------------------------------------------------------

const CUT_S = 1.05, JOIN_S = 0.7, OUT_S = 0.85, FOLD_S = 1.1;
const RUN_ORDER = ['cut', 'join', 'out', 'fold'];

/**
 * One pass of the editor: the machine cuts the introns and the skipped exons
 * out, the kept exons join, the message goes out through the pore, and the chain
 * folds in the tank. advance() returns the name of the phase that just ended.
 */
export class SpliceRun {
  constructor() {
    this.reset(KEEP_ALL);
  }

  reset(keep = KEEP_ALL) {
    this.keep = keep.slice();
    this.t = 0;
    this.on = false;
    this.finished = false;
  }

  start(keep) {
    this.reset(keep);
    this.on = true;
  }

  get seq() { return seqOf(this.keep); }
  get cells() { return poseOf(this.keep); }

  /** Which phase, and how far through it. */
  get phase() {
    const order = [CUT_S, JOIN_S, OUT_S, FOLD_S];
    let left = this.t;
    for (let i = 0; i < order.length; i++) {
      if (left < order[i]) return { name: RUN_ORDER[i], u: left / order[i], i };
      left -= order[i];
    }
    return { name: 'done', u: 1, i: order.length };
  }

  get busy() { return this.on && !this.finished; }
  get total() { return CUT_S + JOIN_S + OUT_S + FOLD_S; }

  /** How far the kept blocks have closed up: 0 at the cut, 1 when joined. */
  get jump() {
    const p = this.phase;
    if (p.i === 0) return 0;
    if (p.i === 1) return outBack(p.u);
    return 1;
  }

  advance(d) {
    if (!this.on || this.finished) return null;
    this.t += d;
    const p = this.phase;
    if (p.name === 'done') {
      this.finished = true;
      this.on = false;
      return 'done';
    }
    return null;
  }
}

/** The proteins one gene has given: one row per exon subset, no repeats. */
export class Record {
  constructor() {
    this.rows = [];
    this.seen = new Set();
  }

  clear() {
    this.rows = [];
    this.seen = new Set();
  }

  has(key) { return this.seen.has(key); }

  /** Adds the protein a subset makes. True when it was new. */
  add(keep) {
    const key = keyOf(keep);
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    this.rows.push({ key, keep: keep.slice(), job: jobOf(keep), n: seqOf(keep).length });
    return true;
  }

  get count() { return this.rows.length; }
  get keys() { return this.rows.map((r) => r.key); }
}

/** A number that eases to where the dial says, then holds still to be read. */
export class Counter {
  constructor(v) {
    this.value = v;
    this.from = v;
    this.target = v;
    this.t = 1;
  }

  set(target) {
    if (target === this.target) return;
    this.from = this.value;
    this.target = target;
    this.t = 0;
  }

  get moving() { return this.t < 1; }

  advance(d) {
    if (this.t >= 1) return false;
    this.t = Math.min(1, this.t + d / 0.9);
    const e = 1 - (1 - this.t) ** 3;
    this.value = this.from + (this.target - this.from) * e;
    return true;
  }
}

/** The numbers the lesson gives, and the one the dial changes. */
export const COUNTS = {
  genes: 20000,
  proteins: 120000,
  oneWay: 20000,
  perGene: 6,
};

/** 120000 as '120 000', grouped the way a big number is read out. */
export function grouped(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

// -- The plant (the what-if's world) -------------------------------------------

/** Soil in a cross-section: a slab with a lit top band, two strata and pebbles. */
export function drawSoil(ctx, c, box) {
  rr(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fillStyle = darken(mix(c.bgDeep, c.wood, 0.3), 0.3);
  ctx.fill();
  rr(ctx, box.x, box.y - 2, box.w, box.h, 12);
  ctx.fillStyle = mix(c.bgDeep, c.wood, 0.3);
  ctx.fill();
  // two strata, so the slab is not one flat field
  for (const [k, h] of [[0.24, 0.34], [0.36, 0.3]]) {
    rr(ctx, box.x + 3, box.y + 12 + box.h * h, box.w - 6, 8, 4);
    ctx.fillStyle = mix(c.bgDeep, c.wood, k);
    ctx.fill();
  }
  rr(ctx, box.x + 4, box.y + 2, box.w - 8, 12, 6);
  ctx.fillStyle = mix(c.bgDeep, c.wood, 0.46);
  ctx.fill();
  for (let i = 0; i < 16; i++) {
    const px = box.x + 16 + ((i * 53) % (box.w - 32));
    const py = box.y + 30 + ((i * 41) % (box.h - 48));
    ctx.beginPath();
    ctx.arc(px, py, 3 + (i % 3), 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.2);
    ctx.fill();
  }
}

/** One leaf: a rounded blade with a midrib, a lighter half and two dots. */
function leaf(ctx, c, x, y, len, wid, rot, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(2, 3, len, wid, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-len * 0.2, -wid * 0.35, len * 0.55, wid * 0.34, 0, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-len * 0.8, 0);
  ctx.lineTo(len * 0.8, 0);
  ctx.strokeStyle = darken(col, 0.35);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/**
 * The sim's plant, in cross-section, with a face. o: { t, mood } - the two
 * version cards beside it are the caller's to place (see drawVersion).
 */
export function drawPlant(ctx, c, box, o = {}) {
  const t = o.t ?? 0;
  const cx = box.x + box.w / 2;
  const ground = box.y + 14;
  const sway = Math.sin(t * 1.1) * 3;
  const stemTop = ground - 128;
  // stem
  ctx.save();
  ctx.strokeStyle = darken(c.s3, 0.35);
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, ground + 6);
  ctx.quadraticCurveTo(cx - 4 + sway, (ground + stemTop) / 2, cx + sway, stemTop);
  ctx.stroke();
  ctx.strokeStyle = c.s3;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();
  // roots: three curling strands, each with a hair off it
  ctx.save();
  ctx.lineCap = 'round';
  for (const [i, s] of [-1, 0, 1].entries()) {
    ctx.strokeStyle = mix(c.bgDeep, c.wood, 0.62);
    ctx.lineWidth = 6 - i;
    ctx.beginPath();
    ctx.moveTo(cx, ground + 8);
    ctx.quadraticCurveTo(cx + s * 22, ground + 44, cx + s * 38, ground + 74);
    ctx.stroke();
    ctx.strokeStyle = mix(c.bgDeep, c.wood, 0.5);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + s * 26, ground + 56);
    ctx.quadraticCurveTo(cx + s * 44, ground + 66, cx + s * 46, ground + 88);
    ctx.stroke();
  }
  ctx.restore();
  // leaves
  leaf(ctx, c, cx - 4 + sway, stemTop + 48, 44, 20, -0.5, c.s3);
  leaf(ctx, c, cx + 4 + sway, stemTop + 74, 36, 17, 0.45, mix(c.s3, c.s2, 0.25));
  // the face, on the stem under the leaves
  const fy = stemTop + 14;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx + sway * 0.5, fy + 1, 13, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s3, 0.18);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, cx + s * 5 + sway * 0.5, fy - 1, 3.6, 4.2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + s * 5 + 1.4 + sway * 0.5, fy - 2.4, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  ctx.beginPath();
  const smile = o.mood === 'flat' ? 0.5 : 0.18;
  ctx.arc(cx + sway * 0.5, fy + 2, 6, smile * Math.PI, (1 - smile) * Math.PI);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A small folded shape with the tag of the tissue it is made in. */
export function drawVersion(ctx, c, keep, x, y, who, t, same, hideJob) {
  const job = jobOf(keep);
  drawCard(ctx, c, x - 44, y - 26, 88, 104, 0.95);
  thumbOf(ctx, c, poseOf(keep), { x: x - 38, y: y - 20, w: 76, h: 34 }, c[job.col]);
  pill(ctx, c, who, x, y + 34, { bg: same ? c.labelMuted : c.s3, size: 14 });
  // the job chip is the answer to "what does the cell lose", so the setup beat withholds it
  if (hideJob) {
    pill(ctx, c, '?', x, y + 64, { bg: c.warning, size: 16 });
  } else {
    pill(ctx, c, job.id, x, y + 64, { bg: same ? c.labelMuted : c[job.col], size: 14 });
  }
  void t;
}

/** The warm kitchen wall and the shelf the props stand on. */
export function drawBench(ctx, c, shelfY = 476) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 12, W - 12, shelfY);
}

/** A sparkle burst for the resolve moment, at the tank's middle. */
export function tankCentre() {
  return { x: TANK.x + (TANK.cols * TANK.cell) / 2, y: TANK.y + (TANK.rows * TANK.cell) / 2 };
}

/** The record count, in words, for an aria-live or a chip. */
export function proteinWord(n) { return n === 1 ? '1 protein' : `${n} proteins`; }
