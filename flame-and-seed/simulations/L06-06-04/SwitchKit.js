/**
 * SwitchKit - the shared model and the shared drawing for L06-06-04 "Pick the
 * switches": transcription factors, enhancers, and loose or tight chromatin on
 * one tape, blown up. Not a scene: no scene class, no prose from the slides.
 *
 * The one idea: every cell carries the same tape, and a cell type is the
 * setting of the switches on it. A gene is copied only when BOTH of these hold:
 *
 *   1. its region of chromatin is loose, and
 *   2. the transcription factor for its own group is bound on its control
 *      sequence.
 *
 * Both are needed, and neither beats the other. The observe scene's second beat
 * is built on exactly that: the nerve factor IS on the nerve genes, the nerve
 * region is still wound tight, and nothing is made.
 *
 * Reused rather than redrawn (the same world, the same props):
 *   L06-06-01/GurdonKit.js      - CELL_TYPES, typeCol, drawTypeIcon, drawCoil,
 *                                  drawTypeList, drawCellWithNucleus, chipRow.
 *                                  Six cell types with a colour and a glyph
 *                                  each, drawn in L06-06-01; this lesson is
 *                                  the same six types again.
 *   L06-06-03/GeneCircuitKit.js - drawCopyist (the cart with a lamp and a
 *                                  face), drawCoin, levelBar, caption, drawMark.
 *   shared/StoryKit.js          - chips, the wall, the maths.
 *
 * Numbers (this scene's own; every one is logged in GENERATION-LOG.md):
 *   7 regions on the map: the six cell types L06-06-01 already drew, plus
 *     housekeeping (glycolysis, ribosomes and the like), which is loose and has
 *     its own factor in EVERY cell. The map is "a few dozen genes", as the
 *     slide's Lens line says: 7 regions x 3 genes = 21.
 *   Coins: 42 for a day, the same till the course has used since IV.6, at
 *     2 coins a protein. A correct muscle cell spends 12 (its own 3 genes plus
 *     housekeeping's 3, at 2 coins a gene); a cell with every switch on spends
 *     all 42, and the till empties. Coins are also how "fewest changes" is
 *     read: a protein in a cell that should not be making it is wasted coins.
 *   Timing: a region unwinds in UNWIND_S = 0.55 s, a factor flies from the bin
 *     in FLY_S = 0.45 s, and a run walks the seven regions at 0.62 s each,
 *     about 4.4 s in all - always inside a busy() window, never left to the
 *     8 s beat budget.
 */
import {
  W, H, mix, alpha, darken, lighten, font, rr, ellipse, blob, pill, drawCard,
  sparkle, outBack, leader, popAt, stadium, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import {
  CELL_TYPES, typeCol, drawTypeIcon, drawTypeList, drawCoil, drawCellWithNucleus, chipRow,
} from '../L06-06-01/GurdonKit.js';
import {
  drawCopyist, drawCoin, levelBar, caption, drawMark, DOT, ARROW, TIMES, CHECK, CROSS,
} from '../L06-06-03/GeneCircuitKit.js';

export { drawCopyist, drawCoin, levelBar, caption, drawMark, drawTypeList, drawTypeIcon,
  typeCol, chipRow, drawCellWithNucleus };

// -- The map --------------------------------------------------------------------

/** The six cell types, then housekeeping. One colour and one glyph each. */
export const REGIONS = [
  { id: 'muscle', label: 'muscle', col: 's1', icon: 'muscle' },
  { id: 'nerve', label: 'nerve', col: 's5', icon: 'nerve' },
  { id: 'gut', label: 'gut', col: 's3', icon: 'gut' },
  { id: 'skin', label: 'skin', col: 's2', icon: 'skin' },
  { id: 'blood', label: 'blood', col: 's6', icon: 'blood' },
  { id: 'eye', label: 'eye', col: 's7', icon: 'eye' },
  { id: 'house', label: 'housekeeping', short: 'house', col: 's8', icon: 'house' },
];
REGIONS.slice(0, 6).forEach((R) => { R.short = R.label; });
export const REG_N = REGIONS.length;
export const N_TYPED = 6;               // the six cell types; housekeeping is the seventh
export const HOUSE = 6;                 // the housekeeping region's index
export const regOf = (id) => Math.max(0, REGIONS.findIndex((k) => k.id === id));
export const regCol = (c, id) => c[REGIONS[regOf(id)].col];
export const typedOptions = () => REGIONS.slice(0, N_TYPED).map((k) => ({ value: k.id, label: k.label }));

/** A housekeeping glyph: a ring with a mark in it, so every region has a sign. */
function houseSign(ctx, col, x, y, r) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42);
    ctx.lineTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRegionSign(ctx, c, id, x, y, r, col) {
  if (id === 'house') houseSign(ctx, col, x, y, r);
  else drawTypeIcon(ctx, c, id, x, y, r, col);
}

// -- Numbers -------------------------------------------------------------------

export const GENES_PER = 3;                 // genes drawn in each region
export const GENE_N = REG_N * GENES_PER;     // 21: "a few dozen", as the Lens line says
export const COINS0 = 42;                   // the till for a day — the course's own figure, first at L06-02-04's MessageBudgetKit
export const COIN_GENE = 2;                 // coins for one gene's worth of protein
export const CELL_COST = COIN_GENE * GENES_PER;   // 6: one region's worth
export const CORRECT = (HOUSE + 1) * CELL_COST;   // 12: one cell type plus housekeeping
export const MADE_PER_ARR = GENES_PER;          // proteins a copying region makes

export const UNWIND_S = 0.55;               // a region unwinds or winds up
export const FLY_S = 0.45;                  // a factor flies from the bin to its region
export const STEP_S = 0.62;                 // the run spends this long on each region
export const RUN_LEAD = 0.34;               // and this long setting up
export const RUN_S = RUN_LEAD + REG_N * STEP_S + 0.3;
export const fewestFor = (id) => (id === 'house' ? 1 : 2);  // loosen + place

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (u) => outBack(clamp01(u));
export const span = (a, b, k) => lerp(a, b, clamp01(k));

// -- The genome map -------------------------------------------------------------

/**
 * The map: seven regions on one tape, with the learner's settings on each.
 * A tap on a region toggles its chromatin; a tap on a factor in the bin flies
 * that factor onto its own region's control sequence (and back again).
 * o: { loose, factors, held, fly, t, labels, boxes, bin }
 */
export const LAY = {
  head: 26,
  copyY: 92,                   // the lane the copyist rides while a run is playing
  tape: { x: 28, y: 114, w: 624, h: 94 },
  rail: 222,                   // the bar the map is mounted on
  labels: 242,                 // the row of region names, chained by measured width
  bin: { x: 16, y: 256, w: 648, h: 96 },
  cell: { x: 16, y: 360, w: 316, h: 154 },
  out: { x: 348, y: 360, w: 316, h: 154 },
};

/** The bar the genome map is mounted on, with a cap at each end. */
export function drawRail(ctx, c, y) {
  const wood = darken(c.wood, 0.34);
  ctx.save();
  rr(ctx, 20, y + 3, 640, 10, 5);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  rr(ctx, 20, y, 640, 10, 5);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.fillStyle = lighten(wood, 0.3);
  ctx.fillRect(28, y + 2, 624, 2.5);
  for (const x of [20, 652]) {
    ctx.beginPath();
    ctx.arc(x + 4, y + 5, 7, 0, Math.PI * 2);
    ctx.fillStyle = darken(wood, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 4, y + 4, 4, 0, Math.PI * 2);
    ctx.fillStyle = lighten(wood, 0.35);
    ctx.fill();
  }
  ctx.restore();
}

/** Where region k sits on the tape, and the strip of genes that carries it. */
export function regBox(k, o = {}) {
  const T = o.tape ?? LAY.tape;
  const span = T.w / REG_N;
  return { x: T.x + k * span, y: T.y, w: span, h: T.h, cx: T.x + (k + 0.5) * span };
}

function letters(ctx, c, x, y, w, h, col, n = 9) {
  ctx.save();
  ctx.globalAlpha = 0.38;
  for (let i = 0; i < n; i++) {
    rr(ctx, x + 5 + (i * (w - 10)) / n, y + h / 2 - 3, (w - 10) / n - 3, 6, 3);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * One region of the tape, with its chromatin and the factor standing on it.
 * o: { loose, factors, fly, t, run } where run, when set, replaces the region's
 * sign with a status chip and pops the proteins this region made.
 */
export function drawRegion(ctx, c, k, o = {}) {
  const R = REGIONS[k];
  const b = regBox(k, o);
  const col = c[R.col];
  const loose = o.loose?.[k] ?? 0;
  const on = o.factors?.[k];
  const fly = o.fly;
  const flying = fly && fly.k === k ? fly : null;
  const t = o.t ?? 0;
  const cx = b.x + (b.w - 3) / 2;

  // the chromatin: a wound knot, or an open thread, on a cushion of colour
  ctx.save();
  rr(ctx, b.x + 3, b.y + 3, b.w - 6, b.h, 10);
  ctx.fillStyle = darken(mix(c.bgSurface, col, 0.2), 0.45);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w - 3, b.h, 10);
  ctx.fillStyle = mix(c.bgSurface, col, 0.18 + 0.26 * loose);
  ctx.fill();
  ctx.strokeStyle = loose > 0.5 ? col : mix(c.bgSurface, col, 0.6);
  ctx.lineWidth = loose > 0.5 ? 3 : 2.5;
  ctx.stroke();
  ctx.restore();

  letters(ctx, c, b.x, b.y + 4, b.w - 3, b.h - 8, lighten(col, 0.3), 6);

  // the coil: tight is a knot on the spot, loose is a thread laid across
  const cy = b.y + 40;
  ctx.save();
  ctx.lineCap = 'round';
  if (1 - loose > 0.02) {
    ctx.globalAlpha *= Math.min(1, (1 - loose) * 1.6);
    ctx.strokeStyle = darken(col, 0.25);
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 34; i++) {
      const u = i / 34, a = u * Math.PI * 2 * 2.4, rad = 18 * (0.3 + 0.7 * u);
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad * 0.9;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  if (loose > 0.02) {
    ctx.globalAlpha *= Math.min(1, loose * 1.6);
    ctx.strokeStyle = lighten(col, 0.3);
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const px = b.x + 10 + u * (b.w - 26), py = cy + Math.sin(u * Math.PI * 2 + t * 0.5) * 11;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();

  // the control sequence: a short pad of letters, with the factor's foot on it
  const sy = b.y + b.h - 15;
  ctx.save();
  rr(ctx, cx - 16, sy - 4, 32, 9, 4.5);
  ctx.fillStyle = mix(c.bgSurface, c.accent, on || flying ? 0.6 : 0.2);
  ctx.fill();
  ctx.restore();
  if (on || flying) {
    ctx.save();
    ctx.globalAlpha *= flying ? flying.u : 1;
    stadium(ctx, cx - 17, sy - 6, 34, 7);
    ctx.fillStyle = alpha(lighten(col, 0.5), 0.5);
    ctx.fill();
    ctx.restore();
  }

  if (flying) {
    const y = sy - 4 - ease(flying.u) * 34;
    drawFactor(ctx, c, cx, y, 0.54, t, {
      col, sil: k, bound: 1 - flying.u, face: flying.u > 0.7 ? 'happy' : null,
    });
  } else if (on) {
    drawFactor(ctx, c, cx, sy - 9, 0.54, t, { col, sil: k, bound: 1, face: 'happy' });
  }

  // while a run is playing, the sign gives way to what this region just did
  const run = o.run;
  if (run && run.k === k && run.state) {
    const s = run.state;
    const q = popAt(o.age ?? 1, 0);
    pill(ctx, c, s === 'tight' ? 'tight' : s === 'waiting' ? 'no factor' : `${GENES_PER} made`,
      cx, b.y + 17, { bg: s === 'tight' ? c.bad : s === 'waiting' ? c.warning : c.good, size: 14, ...(q || {}) });
  } else {
    drawRegionSign(ctx, c, R.id, b.x + 13, b.y + 15, 8, loose > 0.5 ? col : mix(c.bgSurface, col, 0.85));
  }
  return b;
}

/**
 * The seven names under the map, chained by measured width so a long name can
 * never run into its neighbour. Loose regions get their own colour.
 */
export function drawTapeLabels(ctx, c, board, y, t) {
  const items = REGIONS.map((R, k) => {
    const loose = (board.looseTo?.[k] ?? board.loose[k] ?? 0) > 0.5;
    return [R.short, loose ? c[R.col] : mix(c.bgSurface, c.labelMuted, 0.82)];
  });
  const q = popAtLerp();
  let total = 0;
  for (const [text] of items) total += measureChip(ctx, c, text, 14) + 6;
  return chipLane(ctx, c, items, (W - (total - 6)) / 2, y, { size: 14, gap: 6, q });
}

function measureChip(ctx, c, text, size) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width + 24;
  ctx.restore();
  return w;
}

function popAtLerp() { return {}; }


/**
 * A transcription factor: a shaped lump with a face, gripping a short DNA
 * sequence with a flat foot. The shape is the point - the slide says the
 * copyist lands or not by the shapes of these - so the six types get six
 * different silhouettes, and housekeeping a seventh.
 * o: { bound 0..1, face: 'happy'|'flat'|'oops', tired, name }
 */
export function drawFactor(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? c.s5;
  const b = Math.max(0, Math.min(1, o.bound ?? 0));
  const R = 15 * s;
  const w = 2 + b * 12 * s;                 // the arms close on the DNA as it binds
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.spin) ctx.rotate(o.spin);
  // the arms, one each side
  for (const sg of [-1, 1]) {
    const ax = x + sg * w;
    ctx.beginPath();
    ctx.moveTo(x, y - 2 * s);
    ctx.lineTo(ax, y - 9 * s);
    ctx.lineTo(ax, y + 5 * s);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.36);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - 4 * s);
    ctx.lineTo(ax, y - 10 * s);
    ctx.lineTo(ax, y + 3 * s);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  // the body: six silhouettes, so no two factors look alike
  const sil = o.sil ?? 0;
  ctx.beginPath();
  if (sil === 1) rr(ctx, x - R, y - R * 0.7, R * 2, R * 1.5, R * 0.55);
  else if (sil === 2) {
    ctx.moveTo(x, y - R * 1.05);
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
      ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
    }
    ctx.closePath();
  } else if (sil === 3) {
    rr(ctx, x - R * 1.12, y - R * 0.7, R * 2.24, R * 1.4, R * 0.7);
  } else if (sil === 4) {
    rr(ctx, x - R * 1.05, y - R * 1.05, R * 2.1, R * 2.1, R * 0.42);
  } else if (sil === 5) {
    ctx.moveTo(x - R, y + R * 0.55);
    ctx.quadraticCurveTo(x - R * 1.05, y - R * 0.9, x, y - R);
    ctx.quadraticCurveTo(x + R * 1.05, y - R * 0.9, x + R, y + R * 0.55);
    ctx.closePath();
  } else if (sil === 6) {
    ctx.ellipse(x, y, R * 1.15, R * 0.8, 0, 0, Math.PI * 2);
  } else {
    ctx.arc(x, y, R, 0, Math.PI * 2);
  }
  ctx.fillStyle = darken(col, 0.36);
  ctx.save();
  ctx.translate(0, 3 * s);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  if (sil === 1) rr(ctx, x - R, y - R * 0.7 - 3 * s, R * 2, R * 1.5, R * 0.55);
  else if (sil === 2) {
    ctx.moveTo(x, y - R * 1.05 - 3 * s);
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
      ctx.lineTo(x + Math.cos(a) * R, y - R * 1.05 + 3 * s + Math.sin(a) * R);
    }
    ctx.closePath();
  } else if (sil === 3) blob(ctx, x, y, R * 0.98, R * 0.95, 6, 0.05, t * 1.5);
  else if (sil === 4) rr(ctx, x - R * 1.05, y - R * 1.05 - 3 * s, R * 2.1, R * 2.1, R * 0.42);
  else if (sil === 5) {
    ctx.moveTo(x - R, y + R * 0.5);
    ctx.quadraticCurveTo(x - R * 1.05, y - R * 0.9, x, y - R);
    ctx.quadraticCurveTo(x + R * 1.05, y - R * 0.9, x + R, y + R * 0.5);
    ctx.quadraticCurveTo(x, y + R * 0.72, x - R, y + R * 0.5);
    ctx.closePath();
  } else if (sil === 6) ctx.ellipse(x, y, R * 1.15, R * 0.8, 0, 0, Math.PI * 2);
  else ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  // one lighter highlight arc, as everything else in the course has
  ellipse(ctx, x - R * 0.34, y - R * 0.42, R * 0.3, R * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.58);
  ctx.fill();
  // the face
  const m = o.face;
  const ey = y - R * 0.08, ex = R * 0.32, er = R * 0.19;
  if (m === 'oops') {
    ctx.save();
    ctx.strokeStyle = darken(col, 0.7); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (const sg of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + sg * ex - er * 0.7, ey - er * 0.7);
      ctx.lineTo(x + sg * ex + er * 0.7, ey + er * 0.7);
      ctx.moveTo(x + sg * ex + er * 0.7, ey - er * 0.7);
      ctx.lineTo(x + sg * ex - er * 0.7, ey + er * 0.7);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y + R * 0.52, R * 0.22, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
  } else {
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * ex, ey, er, er * 1.12);
      ctx.fillStyle = lighten(col, 0.9);
      ctx.fill();
      ellipse(ctx, x + sg * ex + er * 0.28, ey + er * 0.2, er * 0.55, er * 0.62);
      ctx.fillStyle = darken(col, 0.76);
      ctx.fill();
    }
    ctx.save();
    ctx.strokeStyle = darken(col, 0.62);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (m === 'happy') ctx.arc(x, y + R * 0.28, R * 0.22, 0.12 * Math.PI, 0.88 * Math.PI);
    else ctx.arc(x, y + R * 0.42, R * 0.18, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  return { x, y, R };
}

/** The bin of factors waiting to be placed: one slot per region, in a row. */
export function drawBin(ctx, c, box, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, 'switch proteins', box.x + 14, box.y + 20, { bg: c.accent, size: 14, align: 'left' });
  const n = REG_N;
  const slot = (box.w - 28) / n;
  const placed = o.factors ?? [];
  const fly = o.fly;
  for (let k = 0; k < n; k++) {
    const R = REGIONS[k];
    const col = c[R.col];
    const cx = box.x + 14 + slot * (k + 0.5);
    const cy = box.y + 44;
    const here = placed[k] === 1;
    const gone = here || (fly && fly.k === k);
    let y = cy, face = null, a = 1;
    if (fly && fly.k === k) { a = 1 - fly.u; y = cy - ease(fly.u) * 34; face = fly.u > 0.6 ? 'happy' : null; }
    if (a > 0.02) {
      ctx.save();
      ctx.globalAlpha *= a;
      drawFactor(ctx, c, cx, y, 0.78, o.t ?? 0, { col, bound: 0, face, sil: k });
      ctx.restore();
    }
    // the socket it came out of, empty once the factor has left it
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 19, 19, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = gone ? alpha(col, 0.3) : mix(c.bgSurface, c.stroke, 0.5);
    ctx.fill();
    ctx.strokeStyle = gone ? alpha(col, 0.7) : alpha(c.stroke, 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, R.short, cx, box.y + box.h - 14, {
      bg: gone ? col : mix(c.bgSurface, c.labelMuted, 0.82), size: 14,
    });
  }
}

/** What hit-testing needs from the bin: one box per slot. */
export function binBoxes(box) {
  const n = REG_N, slot = (box.w - 28) / n;
  return REGIONS.map((R, k) => ({
    k, x0: box.x + 14 + slot * k, y0: box.y + 6, w: slot, h: box.h - 12,
  }));
}

// -- The model --------------------------------------------------------------------

/**
 * The whole learner's world: seven regions, each loose or wound tight, each with
 * its factor on the control sequence or not; a run that walks the regions and
 * reports what each one did; a tally of coins spent and coins wasted.
 *
 * The one rule, and the whole lesson: a region is copied only when it is loose
 * AND its factor is on it. Either one alone gives nothing.
 */
export class SwitchBoard {
  constructor() {
    this.reset();
  }

  /** A blank cell: everything wound tight but housekeeping, no factors placed. */
  reset(keep = null) {
    this.loose = REG_N === 0 ? [] : REGIONS.map((R) => (R.id === 'house' ? 1 : 0));
    this.looseTo = this.loose.slice();
    this.factors = REGIONS.map((R) => (R.id === 'house' ? 1 : 0));
    this.fly = null;
    this.run = null;
    this.read = null;
    this.log = [];
    this.made = REGIONS.map((R) => 0);       // proteins made, per region, this run
    this.coins = COINS0;
    this.wasted = 0;
    this.changes = 0;
    this.busy = false;
    if (keep === 'nerve') this.seedCell('nerve');
    if (keep === 'gut') this.seedCell('gut');
    return this;
  }

  /** A worked example, used when a beat is reached directly: one cell type, set. */
  seedCell(id) {
    const k = regOf(id);
    for (let i = 0; i < REG_N; i++) this.loose[i] = i === k || REGIONS[i].id === 'house' ? 1 : 0;
    for (let i = 0; i < REG_N; i++) this.factors[i] = i === k || REGIONS[i].id === 'house' ? 1 : 0;
    this.looseTo = this.loose.slice();
    this.changes = fewestFor(id);
  }

  /** What a region is doing, from the two rules and nothing else. */
  state(k) {
    if (this.looseTo[k] < 0.5) return 'tight';
    return this.factors[k] ? 'copying' : 'waiting';
  }

  /** The cell this board is: the one typed region that is copying, if there is one. */
  cellNow() {
    const on = [];
    for (let k = 0; k < N_TYPED; k++) if (this.state(k) === 'copying') on.push(REGIONS[k].id);
    return on.length === 1 ? on[0] : on.length ? 'mixed' : 'none';
  }

  // -- the learner's two moves -----------------------------------------------------

  /** Tap a region: it unwinds, or winds back up. */
  toggleLoose(k) {
    if (this.run) return false;
    this.looseTo[k] = this.looseTo[k] > 0.5 ? 0 : 1;
    this.changes++;
    this.read = null;
    this.busy = true;
    return true;
  }

  /** Tap a factor in the bin: it flies to its own region, or comes back. */
  toggleFactor(k) {
    if (this.run) return false;
    const going = this.factors[k] === 1;
    this.fly = { k, u: 0, out: going };
    this.busy = true;
    this.changes++;
    this.read = null;
    if (going) this.factors[k] = 0;
    return true;
  }

  /** Send a factor to its region, and loosen the region, without counting either. */
  place(k, on = true) {
    this.factors[k] = on ? 1 : 0;
    if (on) this.looseTo[k] = 1;
    this.loose = this.looseTo.slice();
  }

  /** Run the cell: the copyist walks the seven regions and reports each one. */
  start() {
    if (this.run) return false;
    // every run is costed from the same till - a day starts on 42 coins, so
    // running the same cell twice costs what it cost the first time, and the
    // till can never be driven below zero by pressing the button again
    this.coins = COINS0;
    this.log = [];
    this.read = null;
    this.run = { t: 0, at: -1, result: REGIONS.map(() => 'waiting') };
    this.busy = true;
    return true;
  }

  /** step(d) returns the name of the thing that just happened, or null. */
  step(d) {
    // the chromatin easing, and the factor in flight
    let ev = null;
    for (let k = 0; k < REG_N; k++) {
      const diff = this.looseTo[k] - this.loose[k];
      if (Math.abs(diff) > 0.002) this.loose[k] += Math.sign(diff) * Math.min(d / UNWIND_S, Math.abs(diff));
      else this.loose[k] = this.looseTo[k];
    }
    if (this.fly) {
      this.fly.u += d / FLY_S;
      if (this.fly.u >= 1) {
        if (!this.fly.out) this.factors[this.fly.k] = 1;
        this.fly = null;
        ev = 'placed';
      }
    }
    const r = this.run;
    if (r) {
      r.t += d;
      if (r.at < 0 && r.t >= RUN_LEAD) {
        r.at = 0;
        ev = this._judge(0) || ev;
      } else if (r.at >= 0) {
        const next = r.at + 1;
        if (next < REG_N && r.t >= RUN_LEAD + (r.at + 1) * STEP_S) {
          r.at = next;
          ev = this._judge(next) || ev;
        } else if (r.t >= RUN_LEAD + REG_N * STEP_S) {
          this._finish();
          return 'done';
        }
      }
    }
    const stillMoving = Math.abs(this.loose[0] - this.looseTo[0]) > 0.002
      || this.loose.some((v, i) => Math.abs(v - this.looseTo[i]) > 0.002)
      || !!this.fly || !!this.run;
    this.busy = stillMoving;
    return ev;
  }

  /** One region, judged by the two rules. `copying` costs coins; `tight` is shut. */
  _judge(k) {
    const r = this.run;
    const s = this.state(k);
    r.result[k] = s;
    if (s === 'copying') {
      this.made[k] = 1;
      this.coins -= CELL_COST;
      this.log.push(`${REGIONS[k].label} on`);
      return 'copy';
    }
    if (s === 'tight') { this.log.push(`${REGIONS[k].label} wound tight`); return 'tight'; }
    this.log.push(`${REGIONS[k].label} no factor`);
    return 'wait';
  }

  _finish() {
    const r = this.run;
    this.made = r.result.map((v) => (v === 'copying' ? 1 : 0));
    // coins wasted: everything copied that this cell has no use for
    const cell = this.cellNow();
    this.wasted = this.made.reduce((s, on, k) => {
      if (!on) return s;
      if (REGIONS[k].id === 'house') return s;
      return cell === 'none' || REGIONS[k].id === cell ? s : s + CELL_COST;
    }, 0);
    this.read = {
      result: r.result.slice(),
      cell,
      coins: this.coins,
      wasted: this.wasted,
      tight: r.result.filter((v, k) => v === 'tight').length,
      waiting: r.result.filter((v) => v === 'waiting').length,
      on: this.made.reduce((s, v) => s + v, 0),
    };
    this.run = null;
    this.busy = this.made.some(() => false) ? false : this.fly ? true : false;
  }
}

// -- Readouts ---------------------------------------------------------------------

/**
 * Seven little cells in a row, one per region, lit by what each one is doing.
 * A name this short cannot go in a chip 40 px wide, so the sign and the colour
 * carry it, and the legend under the row says what the colours mean.
 */
export function drawStateStrip(ctx, c, x, y, w, state, o = {}) {
  const gap = 5;
  const cw = (w - gap * (REG_N - 1)) / REG_N;
  REGIONS.forEach((R, k) => {
    const s = state.state(k);
    const bx = x + k * (cw + gap);
    const lit = s === 'copying';
    const col = c[R.col];
    rr(ctx, bx, y - 15, cw, 30, 8);
    ctx.fillStyle = darken(mix(c.bgSurface, col, lit ? 0.5 : 0.12), 0.35);
    ctx.fill();
    rr(ctx, bx, y - 18, cw, 30, 8);
    ctx.fillStyle = lit ? col : mix(c.bgSurface, col, s === 'tight' ? 0.16 : 0.28);
    ctx.fill();
    drawRegionSign(ctx, c, R.id, bx + cw / 2, y - 3, 9, lit ? c.bgDeep : mix(c.bgSurface, c.labelMuted, 0.9));
  });
  return cw;
}

/** The cell being built, drawn as a cell with its patches, plus the verdict. */
export function drawCellCard(ctx, c, box, board, t, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, o.title ?? 'what it is now', box.x + 14, box.y + 20, { bg: c.accent, size: 14, align: 'left' });
  const cell = o.cell ?? board.cellNow();
  const col = cell === 'none' || cell === 'mixed' ? c.labelMuted : mix(c.bgSurface, regCol(c, cell), 0.72);
  const patches = REGIONS.map((R, k) => board.looseTo[k]);
  drawCellWithNucleus(ctx, c, box.x + 64, box.y + 70, 36, patches.slice(0, 6), t, { col });
  const word = cell === 'none' ? 'no cell yet' : cell === 'mixed' ? 'every kind at once' : `${cell} cell`;
  pill(ctx, c, word, box.x + 200, box.y + 54, {
    bg: cell === 'none' || cell === 'mixed' ? mix(c.bgSurface, c.labelMuted, 0.82) : col, size: 15,
  });
  if (o.changes !== false) {
    pill(ctx, c, `${board.changes} change${board.changes === 1 ? '' : 's'}`, box.x + 200, box.y + 82, {
      bg: board.changes <= 2 ? c.good : c.warning, size: 14,
    });
  }
  drawStateStrip(ctx, c, box.x + 14, box.y + box.h - 22, box.w - 28, board);
}

/** The run's numbers: the till, what is copying, what was wasted, and a log. */
export function drawOutCard(ctx, c, box, board, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, 'your run', box.x + 14, box.y + 20, { bg: c.accent, size: 14, align: 'left' });
  const r = o.read ?? board.read;
  const coins = r ? r.coins : COINS0;
  const left = Math.max(0, Math.round((coins / COINS0) * 6));
  for (let i = 0; i < 6; i++) {
    const row = Math.floor(i / 3), col = i % 3;
    drawCoin(ctx, c, box.x + 30 + (col - 1) * 24, box.y + 58 - row * 11, 10, i >= left);
  }
  pill(ctx, c, `${coins} coins left`, box.x + 104, box.y + 52, {
    bg: coins > COINS0 * 0.5 ? c.good : coins > 0 ? c.warning : c.bad, size: 15, align: 'left',
  });
  if (r) {
    pill(ctx, c, `${r.on} of ${REG_N} copying`, box.x + 104, box.y + 80, {
      bg: r.on >= 2 ? c.good : c.warning, size: 14, align: 'left',
    });
    pill(ctx, c, r.wasted > 0 ? `${r.wasted} wasted` : 'nothing wasted', box.x + box.w - 14, box.y + 20, {
      bg: r.wasted > 0 ? c.bad : c.good, size: 14, align: 'right',
    });
  } else {
    pill(ctx, c, 'not run yet', box.x + 104, box.y + 80, {
      bg: mix(c.bgSurface, c.labelMuted, 0.82), size: 14, align: 'left',
    });
  }
  // the log, newest last: the run as a record the learner can read back
  const log = (r ? board.log : []).slice(-2);
  log.forEach((line, i) => {
    caption(ctx, c, line, box.x + 14, box.y + 116 + i * 20, 14, c.labelMuted, 'left');
  });
  if (!log.length) {
    caption(ctx, c, 'the log fills as you run', box.x + 14, box.y + 116, 14, c.labelMuted, 'left');
  }
}

/** A row of chips chained by measured width: the house style way to lay chips out. */
export function chipLane(ctx, c, items, x, y, o = {}) {
  let px = x;
  for (const it of items) {
    const [text, col] = Array.isArray(it) ? it : [it, o.bg ?? c.bgSurface];
    const p = pill(ctx, c, text, px, y, { bg: col, size: o.size ?? 14, align: 'left', ...(o.q || {}) });
    px += p.w + (o.gap ?? 8);
  }
  return px;
}

/** A tick or a cross beside a chip, for a claim the run has settled. */
export function verdictMark(ctx, c, box, ok) {
  drawMark(ctx, c, box, ok ? 'tick' : 'cross', ok ? c.good : c.bad, 9);
  return box;
}

export { W, H, mix, alpha, darken, lighten, font, rr, ellipse, blob, pill, drawCard, sparkle, outBack, leader, drawWall, drawShelf };
export { CELL_TYPES, drawCoil, DOT, ARROW, TIMES, CHECK, CROSS };

/** The same six glyphs, under any name the scene wants to call them by. */
export const drawCellSign = drawRegionSign;

// -- One gene, blown up -------------------------------------------------------------

/** Where everything sits on the blown-up gene, inside a card box. */
export const LOC = {
  enhPad: 78,        // the enhancer: thousands of letters to the left
  prom: 196,         // the promoter wedge the copyist lands on
  nearPad: 226,      // the control sequence just before the gene
  gene: [246, 430],  // the gene body
  far: 566,          // a second enhancer on the other side
};
export const RATES = [0, 0.25, 1, 0, 0.95, 0.35, 0, 0.6];  // see rateFor

/** The three factors of the explain slide: one helps, one hinders, one neither. */
export const FACTORS3 = [
  { key: 'helper', label: 'helper', col: 's3', sil: 0, says: 'helps it land' },
  { key: 'plain', label: 'plain', col: 's5', sil: 2, says: 'does nothing' },
  { key: 'hinder', label: 'hinder', col: 's6', sil: 3, says: 'gets in the way' },
];
/**
 * A factor is worth: helper +0.7, hinder -0.35, and the plain one nothing at
 * all. It grips the same DNA as the others and leaves the rate exactly where it
 * was, which is what its caption on the pad says it does, so the two agree.
 * Clamped to 0..1.
 */
export function rateFor(keys) {
  let r = 0;
  for (const k of keys) r += k === 'helper' ? 0.7 : k === 'hinder' ? -0.35 : 0;
  return Math.max(0, Math.min(1, r));
}
export function rateWord(r) {
  if (r <= 0.02) return 'nothing';
  if (r < 0.4) return 'a trickle';
  if (r < 0.8) return 'on';
  return 'full speed';
}
const RATE_COL = (c, r) => (r <= 0.02 ? c.bad : r < 0.4 ? c.warning : r < 0.8 ? c.good : c.s3);

/** The two rails and the rungs between them: the DNA, at every zoom. */
export function drawTape(ctx, c, x, y, w, h, col) {
  const ink = col ?? c.s1;
  ctx.save();
  ctx.lineCap = 'round';
  for (const yy of [y - h / 2, y + h / 2]) {
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy);
    ctx.strokeStyle = darken(mix(c.bgSurface, ink, 0.5), 0.25);
    ctx.lineWidth = 8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy);
    ctx.strokeStyle = mix(c.bgSurface, ink, 0.78);
    ctx.lineWidth = 3; ctx.stroke();
  }
  for (let px = x + 6; px < x + w - 4; px += 14) {
    ctx.beginPath(); ctx.moveTo(px, y - h / 2 + 2); ctx.lineTo(px, y + h / 2 - 2);
    ctx.strokeStyle = alpha(mix(c.bgSurface, c.labelMuted, 0.5), 0.7);
    ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.restore();
}

/** A short run of letters on the tape: a control sequence a factor can grip. */
export function drawPad(ctx, c, x, y, w, on, col) {
  ctx.save();
  rr(ctx, x - w / 2, y - 8, w, 16, 8);
  ctx.fillStyle = mix(c.bgSurface, on ? (col ?? c.accent) : c.stroke, on ? 0.62 : 0.4);
  ctx.fill();
  ctx.strokeStyle = on ? (col ?? c.accent) : alpha(c.stroke, 0.8);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/** The promoter: a wedge the copyist lands on. */
export function drawPromoter(ctx, c, x, y, h) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 15, y - h / 2 - 8); ctx.lineTo(x + 9, y - 3);
  ctx.lineTo(x + 9, y + 3); ctx.lineTo(x - 15, y + h / 2 + 8);
  ctx.closePath();
  ctx.fillStyle = darken(c.warning, 0.3); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 15, y - h / 2 - 8); ctx.lineTo(x + 9, y - 3);
  ctx.lineTo(x + 9, y + 3); ctx.lineTo(x - 15, y + h / 2 + 8);
  ctx.closePath();
  ctx.fillStyle = c.warning; ctx.fill();
  ctx.restore();
}

/** The gene body: the stretch the copyist reads once it has landed. */
export function drawGeneBody(ctx, c, x, y, w, h, lit, t) {
  const col = lit ? c.s3 : c.stroke;
  ctx.save();
  rr(ctx, x, y - h / 2 + 3, w, h, 7);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  rr(ctx, x, y - h / 2, w, h, 7);
  ctx.fillStyle = mix(c.bgSurface, col, lit ? 0.5 : 0.22);
  ctx.fill();
  if (lit) {
    ctx.strokeStyle = lighten(c.s3, 0.3);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // letters coming off it, one at a time
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.5 + i / 3) % 1;
      ctx.save();
      ctx.globalAlpha = 0.85 * (1 - u);
      ctx.beginPath();
      ctx.arc(x + 14 + u * (w + 26), y - h / 2 - 12 - u * 8, 4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.s3, 0.35);
      ctx.fill();
      ctx.restore();
    }
  } else {
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(x + 14 + i * ((w - 24) / 5), y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.6);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * The whole blown-up gene: the tape, the promoter, the gene body, a near
 * control sequence and a far enhancer, the factors standing on whichever pads
 * are bound, and the copyist wherever the rate puts it.
 * o: { box, tapeY, near: [keys], enh: [keys], loop 0..1, rate, t, labels }
 */
export function drawLocus(ctx, c, box, o = {}) {
  const B = box;
  drawCard(ctx, c, B.x, B.y, B.w, B.h);
  const y = o.tapeY ?? B.y + B.h - 78;
  const x0 = B.x + 26, w = B.w - 52;
  const at = (v) => B.x + v;
  drawTape(ctx, c, x0, y, w, 34, c.s1);

  // the enhancer, thousands of letters to the left, and the loop it needs
  const loop = o.loop ?? 0;
  if (loop > 0.01) {
    const ex = at(LOC.enhPad), px = at(LOC.prom);
    ctx.save();
    ctx.globalAlpha *= loop;
    ctx.strokeStyle = mix(c.bgSurface, c.s4, 0.8);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex, y);
    ctx.bezierCurveTo(ex, y - 150 * loop, px - 40, y - 150 * loop, px, y - 30);
    ctx.stroke();
    ctx.strokeStyle = lighten(c.s4, 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  drawPad(ctx, c, at(LOC.enhPad), y, 44, !!(o.enh && o.enh.length), c.s4);
  if (o.labels !== false) {
    pill(ctx, c, 'enhancer', at(LOC.enhPad), y + 44, { bg: c.s4, size: 14 });
    pill(ctx, c, 'promoter', at(LOC.prom), y + 44, { bg: c.warning, size: 14 });
    pill(ctx, c, 'gene', (at(LOC.gene[0]) + at(LOC.gene[1])) / 2, y + 44, { bg: c.labelMuted, size: 14 });
  }
  drawPromoter(ctx, c, at(LOC.prom), y, 34);
  drawPad(ctx, c, at(LOC.nearPad), y, 30, !!(o.near && o.near.length), c.accent);
  drawGeneBody(ctx, c, at(LOC.gene[0]), y, at(LOC.gene[1]) - at(LOC.gene[0]), 30, o.rate > 0.15, o.t ?? 0);

  // the factors: on the near pad, and on the enhancer riding the loop
  FACTORS3.forEach((f, i) => {
    if (o.near && o.near.includes(f.key)) {
      drawFactor(ctx, c, at(LOC.nearPad) + (i - 1) * 26, y - 30, 0.5, o.t ?? 0, {
        col: c[f.col], sil: f.sil, bound: 1, face: 'happy',
      });
    }
  });
  if (loop > 0.35 && o.enh && o.enh.length) {
    const f = FACTORS3.find((q) => q.key === o.enh[0]) ?? FACTORS3[0];
    const ex = at(LOC.enhPad), px = at(LOC.prom);
    const u = 0.72;
    const bx = (1 - u) * (1 - u) * ex + 2 * (1 - u) * u * ex + u * u * px;
    const by = (1 - u) * (1 - u) * y + 2 * (1 - u) * u * (y - 150 * loop) + u * u * (y - 30);
    drawFactor(ctx, c, bx, by, 0.52, o.t ?? 0, { col: c[f.col], sil: f.sil, bound: 1, face: 'happy' });
  }
  return { y, at, x0, w };
}

/** A rate, as a chip with the slide's own words. */
export function rateChip3(ctx, c, rate, x, y, o = {}) {
  return pill(ctx, c, `${rateWord(rate)}  ${DOT}  ${Math.round(rate * 100)}%`, x, y, {
    bg: RATE_COL(c, rate), size: o.size ?? 15, align: o.align,
  });
}

/** A bar of the copying rate, with the mark it has to beat to let the copyist land. */
export function rateBar(ctx, c, x, y, w, h, rate) {
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.raised, c.stroke, 0.45);
  ctx.fill();
  const f = Math.max(0, Math.min(1, rate));
  if (f > 0.004) {
    const fw = Math.max(h, w * f);
    rr(ctx, x, y, fw, h, h / 2);
    ctx.fillStyle = RATE_COL(c, rate);
    ctx.fill();
  }
  const mx = x + w * 0.15;
  ctx.beginPath();
  ctx.moveTo(mx, y - 5); ctx.lineTo(mx, y + h + 5);
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([3, 3]);
  ctx.stroke();
  ctx.setLineDash([]);
}
