/**
 * MolecularPunnettKit - the model, the art and the look for L08-04-01, the pea
 * seed's round and wrinkled shapes. One file behind all three scenes: the
 * Punnett square the observe slide flips, the board the explain slide labels,
 * and Kabir's world where the enzyme's AMOUNT is what counts.
 *
 * THE CHAIN. The gene carries two copies (alleles) of the instruction for the
 * starch-branching enzyme. Each working copy makes enzyme. The enzyme cuts a
 * stretch of six or seven glucose beads off a chain end and reattaches it to
 * the side, making a fork, so the starch is a tree with many ends instead of a
 * rod with two. A seed full of it packs away far more starch, swells full and
 * dries smooth. A seed made without it packs away far less, and the odd-shaped
 * grains it makes press its surface into creases: wrinkled. The water a seed
 * gives up as it dries is a CONSEQUENCE of the shortfall, not the cause of the
 * crease. So the scene's wrinkle IS its branching shortfall:
 *
 *     wrinkle = 1 - branched fraction
 *
 * In the real pea ONE working copy is enough - the enzyme is a catalyst, from
 * V.4, and the job saturates - so RR and Rr both branch all the starch. Kabir's
 * what-if world makes the enzyme rate-limiting, so the fraction follows the
 * number of copies and Rr comes out half branched, half wrinkled.
 *
 * MODEL NUMBERS. The slides give the gene, the enzyme, the 800-letter insertion
 * and the thousand times; everything else here is the scene's own:
 *   gene tape     18 cells a copy; the r allele's 800-letter insertion is a
 *                 6-cell block at the 3' end, in the last exon. Schematic: the
 *                 real gene is about 1800 letters long and the tape shows a
 *                 stretch, not all.
 *   protein       8 beads of the enzyme's ~700, in the fold-it grid of
 *                 L04-05-03 (5 x 3 cells, 24 px) that already owns that look.
 *                 r is the same chain with its C-terminal tail chopped off: the
 *                 insertion brings a premature stop, so the last bead is never
 *                 built. Not a short chain: the working middle is all there.
 *   working copy  RR 2, Rr 1, rr 0.
 *   starch        7 glucose beads in the main chain, two forks of 2 beads.
 *   fraction      saturating (real):   RR 1.0, Rr 1.0, rr 0.0
 *                 rate-limiting:       RR 1.0, Rr 0.5, rr 0.0
 *   seed          30 px fresh. A wrinkled seed dries 16% smaller and 12%
 *                 flatter, and its puckering is strongest low down, so a
 *                 half-branched seed is smooth on top and creased underneath.
 *   timing        2.6 s to fill a seed's starch, 2.2 s to dry it. The drying
 *                 stands in for the three weeks a pod hangs on the plant.
 *   magnifier     the starch panel is the slide's own thousand times.
 *
 * Colours are theme keys and mixes of them only. Not a scene: nothing here is
 * a simulation.
 */
import {
  mix, alpha, lighten, darken, font, rr, ellipse, pill, leader,
} from '../shared/StoryKit.js';
import { drawTank, drawBeadCell } from '../L04-05-03/FoldItKit.js';
import { drawKabir } from '../shared/CastKit.js';

export { drawKabir, drawTank };

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** The times sign, built from its code point: a raw escape in a written file can
 *  come back as the real glyph, which the course's ASCII rule forbids. */
export const TIMES = String.fromCharCode(0xd7);

// -- Where everything sits, in the 680 x 520 design space -------------------------

/** The Punnett square, top left: 66 px cells, a 24 px header row and column. */
export const SQ = { x: 30, y: 44, cell: 66, head: 28 };
/** The gene panel, top right: the two copies of the gene, one row each. */
export const GENE = { x: 214, y: 44, w: 450, h: 146 };
export const TAPE = { x: 272, cell: 13, gap: 2, h: 20, n: 18, from: 11, to: 17 };
export const TAPE_ROW_Y = [104, 164];             // the centre of each tape row
/** The pipeline panel: the protein it makes on the left, the starch on the right. */
export const PIPE = { x: 214, y: 200, w: 450, h: 168 };
export const GRID = { cols: 5, rows: 3, cell: 24, x: 250, y: 246 };
export const STARCH = { x: 420, y: 200, w: 244 };
/** The seed bench along the bottom. */
export const BENCH = { y: 386, cy: 436, r: 30, xs: [120, 340, 560] };
/** The header row of chips. */
export const HEAD_Y = 26;

// -- The three spellings -----------------------------------------------------------

/** The four boxes of the square, in reading order. */
export const BOXES = ['RR', 'Rr', 'rR', 'rr'];

/** What a genotype carries and what it can make. `copies` counts working copies. */
export const GENES = {
  RR: { copies: 2, alleles: ['R', 'R'], sat: 1, dose: 1 },
  Rr: { copies: 1, alleles: ['R', 'r'], sat: 1, dose: 0.5 },
  rr: { copies: 0, alleles: ['r', 'r'], sat: 0, dose: 0 },
};

/** How much of the starch gets branched, for a genotype in a given world. */
export function fraction(g, rateLimiting = false) {
  const info = GENES[g];
  if (!info) return 0;
  return rateLimiting ? info.dose : info.sat;
}

/** How far a seed of this fraction has gone towards wrinkled, 0..1. */
export function wrinkleOf(frac) { return clamp01(1 - frac); }

/** The chip a seed wears once it has dried. */
export function phenotypeOf(frac) {
  const w = wrinkleOf(frac);
  if (w <= 0.05) return { text: 'round', tone: 'good' };
  if (w >= 0.95) return { text: 'wrinkled', tone: 'bad' };
  return { text: 'half wrinkled', tone: 'warning' };
}

// -- The gene, as a tape of cells ----------------------------------------------------

/** The 8 beads of the enzyme shown, and where each one sits in the grid. R folds
 *  into a block with a notch at one end - the pocket the chain goes into. r is
 *  the SAME chain, bead for bead, stopped short: the 800-letter insertion lands
 *  in the last exon and brings a premature stop, so the chain is translated
 *  without its C-terminal tail.
 *
 *  The tail is the last bead and nothing more, and that is deliberate. The real
 *  mutant loses only its carboxy-terminal stretch - the working middle is all
 *  there, which is why a truncated chain is a chain with its end chopped off and
 *  not a short one. A learner who sees a stub should not come away thinking the
 *  catalytic part went missing. */
export const PROTEIN_SEQ = 'GKVSQLND';
export const FOLD_POS = {
  R: [[4, 0], [3, 0], [2, 0], [1, 0], [0, 0], [0, 1], [1, 1], [2, 1]],
  r: [[4, 0], [3, 0], [2, 0], [1, 0], [0, 0], [0, 1], [1, 1]],
};
/** The grid cell the r chain stops in, and the one it would have gone on to. The
 *  cut mark stands between them, where the tail is missing. */
export const CUT = { last: [1, 1], next: [2, 1] };
/** The empty cells that make R's pocket; a short chain sits in them. */
export const POCKET = [[0, 2], [1, 2]];

/** The tape for one copy. `kind` is 'R' or 'r'. */
export function drawTape(ctx, c, kind, cy, o = {}) {
  const t = o.t ?? 0;
  const lit = o.lit ?? 1;
  const body = kind === 'R' ? c.s3 : c.waste;
  const x0 = TAPE.x;
  const w = TAPE.n * TAPE.cell + (TAPE.n - 1) * TAPE.gap;
  const y0 = cy - TAPE.h / 2;
  ctx.save();
  ctx.globalAlpha *= lit;
  // the shadow the strip sits on
  rr(ctx, x0, y0 + 4, w, TAPE.h, 5);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x0, y0, w, TAPE.h, 5);
  ctx.fillStyle = mix(c.bgSurface, body, 0.22);
  ctx.fill();
  for (let i = 0; i < TAPE.n; i++) {
    const cx = x0 + i * (TAPE.cell + TAPE.gap);
    const ins = kind === 'r' && i >= TAPE.from && i < TAPE.to;
    const bh = ins ? TAPE.h + 7 : TAPE.h - 4;
    rr(ctx, cx, cy - bh / 2 + 3, TAPE.cell, bh, 3);
    ctx.fillStyle = darken(ins ? c.warning : body, 0.34);
    ctx.fill();
    rr(ctx, cx, cy - bh / 2, TAPE.cell, bh, 3);
    ctx.fillStyle = ins ? c.warning : body;
    ctx.fill();
    if (!ins) {
      rr(ctx, cx + 2, cy - bh / 2 + 1.5, TAPE.cell - 4, 2.5, 1.2);
      ctx.fillStyle = lighten(body, 0.5);
      ctx.fill();
    }
  }
  ctx.restore();
  // the r allele's insertion, marked by a bracket above the strip. The chip that
  // names it is the scene's, so the two never sit on top of one another.
  if (kind === 'r') {
    const bx0 = x0 + TAPE.from * (TAPE.cell + TAPE.gap);
    const bx1 = x0 + TAPE.to * (TAPE.cell + TAPE.gap) - TAPE.gap;
    const by = cy - TAPE.h / 2 - 9;
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx0, by + 5); ctx.lineTo(bx0, by);
    ctx.lineTo(bx1, by); ctx.lineTo(bx1, by + 5);
    ctx.stroke();
    ctx.restore();
  }
}

/** The allele letter chip that names a row. */
export function drawAlleleChip(ctx, c, kind, cy, o = {}) {
  if (o.quiet) return;
  pill(ctx, c, kind, 246, cy, { bg: kind === 'R' ? c.s3 : c.warning, size: 16, ...o });
}

// -- The protein, in the fold-it grid --------------------------------------------------

/** The chain of beads of the enzyme, in the grid. `kind` is 'R' or 'r'. */
export function drawProtein(ctx, c, kind, o = {}) {
  const t = o.t ?? 0;
  const pos = FOLD_POS[kind];
  const seq = PROTEIN_SEQ;
  const cx = (col) => GRID.x + col * GRID.cell + GRID.cell / 2;
  const cy = (row) => GRID.y + row * GRID.cell + GRID.cell / 2;
  if (kind === 'R') {
    // the pocket: a dashed notch, and a short chain sitting in it
    const px = GRID.x - 2, py = cy(2) - GRID.cell / 2;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = alpha(c.accent, 0.85);
    ctx.lineWidth = 2;
    rr(ctx, px + 2, py + 2, GRID.cell * 2 - 4, GRID.cell - 4, 6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    hexBead(ctx, c, cx(0), cy(2), GRID.cell * 0.3, c.broth, t, 0);
    hexBead(ctx, c, cx(1), cy(2), GRID.cell * 0.3, c.broth, t, 1);
  }
  pos.forEach(([col, row], i) => {
    drawBeadCell(ctx, c, cx(col), cy(row), GRID.cell * 0.32, seq[i], {
      t, ph: i * 0.7, face: kind === 'r' ? 'squint' : 'happy',
    });
  });
  if (kind === 'r') {
    // where the translation stopped: the same colour as the 800-letter block, so
    // the cut and its cause read as one thing
    ctx.save();
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    const gx = cx(CUT.next[0]) - GRID.cell / 2;
    ctx.beginPath();
    ctx.moveTo(gx, cy(CUT.last[1]) - GRID.cell * 0.42);
    ctx.lineTo(gx, cy(CUT.last[1]) + GRID.cell * 0.42);
    ctx.stroke();
    ctx.restore();
  }
}

/** One glucose bead: a hexagon, flat fill, dark rim, one highlight. */
export function hexBead(ctx, c, x, y, r, col, t, i = 0) {
  const bob = Math.sin((t ?? 0) * 1.6 + i * 1.1) * 0.9;
  const ring = (dy) => {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r + bob + dy;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  };
  ctx.save();
  ring(3);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ring(0);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

// -- The starch, a thousand times bigger than life ---------------------------------------

const CHAIN_N = 7;
const CHAIN_Y = 322;
const CHAIN_X0 = 444;
const CHAIN_STEP = 32.6;
const FORK_AT = [2, 4];
const FORK_BEATS = [0.42, 0.82];

/** Where bead i of the main chain sits. */
export function chainX(i) { return CHAIN_X0 + i * CHAIN_STEP; }
export const chainY = () => CHAIN_Y;

/** The enzyme that does the forking: a faced blob with a mouth the chain goes into. */
export function drawBrancher(ctx, c, x, y, r, o = {}) {
  const t = o.t ?? 0;
  const mood = o.mood ?? 'work';
  const col = mood === 'broken' ? c.waste : c.s5;
  const ink = darken(col, 0.68);
  const squish = mood === 'work' ? 1 + 0.07 * Math.sin(t * 3.4) : 1;
  ctx.save();
  // cushion
  rr(ctx, x - r, y - r * 0.86 + 4, r * 2, r * 1.9, r * 0.72);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  // arms out to the sides
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sg * r * 0.82, y + r * 0.2);
    ctx.lineTo(x + sg * r * 1.34, y + r * 0.62);
    ctx.stroke();
  }
  // body
  rr(ctx, x - r, y - r * 0.86 * squish, r * 2, r * 1.9 * squish, r * 0.72);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.52, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // eyes
  const er = r * 0.19;
  for (const sg of [-1, 1]) {
    const ex = x + sg * r * 0.34, ey = y - r * 0.3;
    if (mood === 'broken') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - er, ey - er); ctx.lineTo(ex + er, ey + er);
      ctx.moveTo(ex + er, ey - er); ctx.lineTo(ex - er, ey + er);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, er, er * 1.15);
      ctx.fillStyle = ink;
      ctx.fill();
      ellipse(ctx, ex + er * 0.3, ey - er * 0.35, er * 0.42, er * 0.42);
      ctx.fillStyle = lighten(col, 0.9);
      ctx.fill();
    }
  }
  // the mouth: the notch the chain is held in
  const mw = r * (0.5 + 0.12 * (1 - squish) * 8);
  ctx.beginPath();
  ctx.moveTo(x - mw, y + r * 0.44);
  ctx.quadraticCurveTo(x, y + r * 1.02, x + mw, y + r * 0.44);
  ctx.lineTo(x + mw, y + r * 0.3);
  ctx.quadraticCurveTo(x, y + r * 0.84, x - mw, y + r * 0.3);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  ctx.restore();
}

/** The starch panel: a chain of glucose, the forks the enzyme puts in, and the
 *  enzyme itself. o: { frac, copies, t, running } */
export function drawStarchPanel(ctx, c, o) {
  const t = o.t ?? 0;
  const frac = clamp01(o.frac ?? 0);
  const copies = o.copies ?? 0;
  const lit = o.lit ?? 1;
  ctx.save();
  ctx.globalAlpha *= lit;
  // the enzyme and its count
  drawBrancher(ctx, c, 486, 250, 15, { t, mood: copies > 0 ? (o.running ? 'work' : 'idle') : 'broken' });
  if (!o.quiet) {
    pill(ctx, c, copies === 1 ? '1 enzyme' : `${copies} enzymes`, 652, 250,
      { bg: copies > 0 ? c.s5 : c.bad, size: 14, align: 'right' });
  }
  // the main chain
  for (let i = 0; i < CHAIN_N; i++) {
    const wob = (1 - frac) * 0 + (o.running ? Math.sin(t * 2.2 + i * 0.8) * 0.8 : 0);
    hexBead(ctx, c, chainX(i), CHAIN_Y + wob, 11, c.broth, t, i);
  }
  // the links
  ctx.strokeStyle = darken(c.broth, 0.45);
  ctx.lineWidth = 3;
  for (let i = 0; i < CHAIN_N - 1; i++) {
    ctx.beginPath();
    ctx.moveTo(chainX(i) + 8, CHAIN_Y);
    ctx.lineTo(chainX(i + 1) - 8, CHAIN_Y);
    ctx.stroke();
  }
  // the forks, and the water they hold
  FORK_AT.forEach((i, k) => {
    if (frac < FORK_BEATS[k]) return;
    const bx = chainX(i), by = CHAIN_Y;
    const p1 = [bx - 13, by - 17], p2 = [bx - 23, by - 29];
    ctx.strokeStyle = darken(c.broth, 0.45);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, by - 6); ctx.lineTo(p1[0], p1[1] + 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1] + 7); ctx.lineTo(p2[0], p2[1] + 7);
    ctx.stroke();
    hexBead(ctx, c, p1[0], p1[1], 10, c.broth, t, i + 3);
    hexBead(ctx, c, p2[0], p2[1], 10, c.broth, t, i + 5);
    // the water a branched starch holds, drawn only once there are forks
    for (let j = 0; j < 3; j++) {
      const wx = bx - 4 + j * 9, wy = by - 8 - j * 5 + (j % 2) * 3;
      ctx.beginPath();
      ctx.arc(wx, wy, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = c.water;
      ctx.fill();
    }
  });
  // the enzyme at each end of the chain, gripping it
  if (copies > 0) {
    drawBrancher(ctx, c, chainX(0) - 4, CHAIN_Y - 4, 12, { t, mood: o.running ? 'work' : 'idle' });
    if (copies > 1) drawBrancher(ctx, c, chainX(CHAIN_N - 1) + 4, CHAIN_Y - 4, 12, { t, mood: o.running ? 'work' : 'idle' });
  }
  ctx.restore();
}

/** The starch inside a seed: five beads, forked when there are forks. */
function starchInside(ctx, c, x, y, r, frac, t) {
  const bead = r * 0.19;
  const gap = r * 0.46;
  const sy = y - r * 0.22;
  ctx.save();
  for (let i = 0; i < 5; i++) hexBead(ctx, c, x + (i - 2) * gap, sy, bead, c.broth, t, i);
  if (frac >= 0.4) {
    const bx = x - gap;
    hexBead(ctx, c, bx - bead * 0.5, sy - bead * 1.7, bead, c.broth, t, 7);
    hexBead(ctx, c, bx - bead * 1.1, sy - bead * 3.2, bead, c.broth, t, 8);
  }
  ctx.restore();
}

// -- The seed ---------------------------------------------------------------------------

function seedPath(ctx, x, y, r, ry, wrinkle, t) {
  const n = 28;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const low = 0.5 + 0.5 * Math.sin(a);              // 0 at the top, 1 at the bottom
    const amp = wrinkle * (0.22 + 0.78 * low * low);
    const k = 1 + amp * 0.19 * (Math.sin(a * 7 + 0.7) * 0.55 + Math.sin(a * 13 + 2.3) * 0.45);
    pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * ry * k]);
  }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  ctx.beginPath();
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const p = pts[i], m = mid(p, pts[(i + 1) % n]);
    ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  ctx.closePath();
}

/** A pea seed. o: { wrinkle 0..1, dry 0..1, starch fraction, t, lit, chip } */
export function drawSeed(ctx, c, x, y, r, o = {}) {
  const w = clamp01(o.wrinkle ?? 0);
  const dry = clamp01(o.dry ?? 0);
  const t = o.t ?? 0;
  const base = o.col ?? c.s3;
  const col = mix(base, c.waste, 0.42 * dry);
  const rs = r * (1 - 0.16 * w * dry);
  const ry = rs * (1 - 0.12 * w * dry);
  const ink = darken(col, 0.62);
  ctx.save();
  if (o.lit != null) ctx.globalAlpha *= o.lit;
  // cushion, then body
  seedPath(ctx, x, y + 4, rs, ry, w, t);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  seedPath(ctx, x, y, rs, ry, w, t);
  ctx.fillStyle = col;
  ctx.fill();
  // the starch inside, seen through the coat
  if (o.starch != null) {
    ctx.save();
    seedPath(ctx, x, y, rs, ry, w, t);
    ctx.clip();
    starchInside(ctx, c, x, y, rs, clamp01(o.starch), t);
    ctx.restore();
  }
  // a shine on the coat
  ellipse(ctx, x - rs * 0.34, y - ry * 0.5, rs * 0.28, ry * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // the hilum: the pale scar every pea carries
  ctx.beginPath();
  ctx.ellipse(x - rs * 0.1, y + ry * 0.82, rs * 0.2, rs * 0.11, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.42);
  ctx.fill();
  // the face, in the lower half so the starch above it stays readable
  const er = rs * 0.14;
  for (const sg of [-1, 1]) {
    ellipse(ctx, x + sg * rs * 0.32, y + ry * 0.3, er, er * 1.12);
    ctx.fillStyle = ink;
    ctx.fill();
    ellipse(ctx, x + sg * rs * 0.32 - er * 0.3, y + ry * 0.24, er * 0.4, er * 0.4);
    ctx.fillStyle = lighten(col, 0.85);
    ctx.fill();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (w < 0.12) {
    ctx.arc(x, y + ry * 0.56, rs * 0.24, 0.16 * Math.PI, 0.84 * Math.PI);
  } else if (w < 0.85) {
    ctx.moveTo(x - rs * 0.26, y + ry * 0.74);
    ctx.quadraticCurveTo(x - rs * 0.09, y + ry * 0.6, x, y + ry * 0.74);
    ctx.quadraticCurveTo(x + rs * 0.09, y + ry * 0.88, x + rs * 0.26, y + ry * 0.74);
  } else {
    ctx.arc(x, y + ry * 0.88, rs * 0.26, 1.18 * Math.PI, 1.82 * Math.PI);
  }
  ctx.stroke();
  // the water leaving while the seed dries: a consequence of having packed away
  // too little starch, not the thing that makes the crease
  if (o.leaving) {
    for (let i = 0; i < 4; i++) {
      const u = (o.leaving * 1.5 + i * 0.25) % 1;
      const dx = (i - 1.5) * 10;
      ctx.beginPath();
      ctx.arc(x + dx * (1 + u * 0.6), y - ry * (0.5 + u * 0.85), 3, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.water, 0.9 * (1 - u));
      ctx.fill();
    }
  }
  ctx.restore();
}

// -- The Punnett square -------------------------------------------------------------------

/** o: { open, t, quiet } - the open box is lifted, the rest sit back. `quiet`
 *  draws the boxes with no lettering, for the beat the Lens card covers. */
export function drawSquare(ctx, c, o = {}) {
  const open = o.open ?? null;
  const t = o.t ?? 0;
  const quiet = !!o.quiet;
  if (!quiet) {
    ctx.font = font(c, 800, 22, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
  }
  for (let i = 0; i < BOXES.length; i++) {
    const g = BOXES[i];
    const col = i % 2, row = (i / 2) | 0;
    const x = SQ.x + SQ.head + col * SQ.cell;
    const y = SQ.y + SQ.head + row * SQ.cell;
    const isOpen = g === open;
    const lift = isOpen ? -4 : 0;
    ctx.save();
    ctx.globalAlpha *= isOpen ? 1 : 0.62;
    rr(ctx, x + 2, y + 2 + lift + 4, SQ.cell - 6, SQ.cell - 6, 9);
    ctx.fillStyle = darken(c.bgSurface, 0.42);
    ctx.fill();
    rr(ctx, x + 2, y + 2 + lift, SQ.cell - 6, SQ.cell - 6, 9);
    ctx.fillStyle = isOpen ? mix(c.bgSurface, c.accent, 0.2) : c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = isOpen ? c.accent : alpha(c.stroke, 0.8);
    ctx.lineWidth = isOpen ? 3 : 2;
    ctx.stroke();
    if (!quiet) {
      ctx.fillStyle = c.label;
      ctx.fillText(g, x + SQ.cell / 2, y + SQ.cell / 2 + lift + 1);
    }
    ctx.restore();
  }
  // the headers: what each parent gave
  if (quiet) return;
  for (let k = 0; k < 2; k++) {
    const ch = k === 0 ? 'R' : 'r';
    pill(ctx, c, ch, SQ.x + SQ.head + SQ.cell / 2 + k * SQ.cell, SQ.y + 12,
      { bg: k === 0 ? c.s3 : c.warning, size: 16 });
    pill(ctx, c, ch, SQ.x + 12, SQ.y + SQ.head + SQ.cell / 2 + k * SQ.cell,
      { bg: k === 0 ? c.s3 : c.warning, size: 16 });
  }
}

/** Which box a canvas point falls in, or null. */
export function squareHit(p) {
  if (p.x < SQ.x + SQ.head || p.y < SQ.y + SQ.head) return null;
  const col = Math.floor((p.x - SQ.x - SQ.head) / SQ.cell);
  const row = Math.floor((p.y - SQ.y - SQ.head) / SQ.cell);
  if (col < 0 || col > 1 || row < 0 || row > 1) return null;
  return BOXES[row * 2 + col];
}

// -- The model -----------------------------------------------------------------------------

export const BUILD_S = 2.6;
export const DRY_S = 2.2;
/** Three seeds in a row: the bench runs each of them at one and a half times the
 *  speed of the single seed the learner watches on its own, so the whole
 *  montage still lands inside the eight-second beat budget. */
export const BENCH_SPEED = 1.5;

/** One seed filling and drying. step(d) returns 'built' or 'dryed' the moment
 *  each phase ends; every test is on elapsed time, never on a rounded value. */
export class PeaRun {
  constructor(g = 'RR', rateLimiting = false) { this.reset(g, rateLimiting); }

  reset(g = 'RR', rateLimiting = false) {
    this.g = g;
    this.rateLimiting = rateLimiting;
    this.frac = fraction(g, rateLimiting);
    this.phase = 'idle';
    this.t = 0;
    this.built = 0;
    this.dry = 0;
  }

  get running() { return this.phase === 'build' || this.phase === 'dry'; }
  get done() { return this.phase === 'dryed'; }
  /** True once the forks have all landed - the only safe gate for a reveal. */
  get settled() { return this.phase === 'built' || this.phase === 'dry' || this.phase === 'dryed'; }
  get wrinkle() { return wrinkleOf(this.frac * this.built); }

  open() {
    if (this.phase === 'idle') { this.phase = 'build'; this.t = 0; }
  }

  startDrying() {
    if (this.phase === 'built') { this.phase = 'dry'; this.t = 0; }
  }

  /** Jump straight to the dried end state, for a beat reached directly. */
  finish() {
    this.built = 1;
    this.dry = 1;
    this.phase = 'dryed';
  }

  /** `speed` runs the seed faster than life; the bench dries three in a row and
   *  uses it to keep the whole watch inside about nine seconds. */
  step(d, speed = 1) {
    const dt = d * speed;
    if (this.phase === 'build') {
      this.t += dt;
      this.built = clamp01(this.t / BUILD_S);
      if (this.t >= BUILD_S) { this.built = 1; this.phase = 'built'; return 'built'; }
    } else if (this.phase === 'dry') {
      this.t += dt;
      this.dry = clamp01(this.t / DRY_S);
      if (this.t >= DRY_S) { this.dry = 1; this.phase = 'dryed'; return 'dryed'; }
    }
    return null;
  }
}

/** The three seeds on the bench, each with its own fill and drying. */
export class BenchRun {
  constructor(order = ['RR', 'Rr', 'rr']) {
    this.order = order.slice();
    this.runs = new Map();
    this.reset();
  }

  reset(rateLimiting = false) {
    this.rateLimiting = rateLimiting;
    for (const g of this.order) this.runs.set(g, new PeaRun(g, rateLimiting));
  }

  /** The run for one genotype, created in this bench's world if it is new. */
  run(g) {
    if (!this.runs.has(g)) this.runs.set(g, new PeaRun(g, this.rateLimiting));
    return this.runs.get(g);
  }

  get busy() { return this.order.some((g) => this.runs.get(g)?.running); }
  get allDone() { return this.order.every((g) => this.runs.get(g)?.done); }

  step(d) {
    let ended = null;
    for (const g of this.order) {
      const e = this.runs.get(g).step(d, BENCH_SPEED);
      if (e) ended = e;
    }
    return ended;
  }
}

// -- The same three things as DOM art, for the explain slide --------------------
// The explain scene is a board of cards and columns, so it needs SVG rather than
// a canvas (S5). These builders draw exactly what the canvas draws, from the
// same numbers: the gene tape, the folded protein, the branched starch and the
// seed that wrinkles when the starch cannot hold water.

/** A six-pointed path, for one glucose bead. */
export function hexPath(cx, cy, r) {
  let d = '';
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 6;
    d += `${k ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)}`;
  }
  return `${d}Z`;
}

/** The seed's outline as a path string: the same puckering the canvas draws. */
export function seedPathD(cx, cy, rx, ry, wrinkle, n = 26) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const low = 0.5 + 0.5 * Math.sin(a);
    const amp = wrinkle * (0.22 + 0.78 * low * low);
    const k = 1 + amp * 0.19 * (Math.sin(a * 7 + 0.7) * 0.55 + Math.sin(a * 13 + 2.3) * 0.45);
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  let d = `M${m0[0].toFixed(2)} ${m0[1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i], m = mid(p, pts[(i + 1) % n]);
    d += `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${m[0].toFixed(2)} ${m[1].toFixed(2)}`;
  }
  return `${d}Z`;
}

/** The gene, one copy, as a strip of cells. `id` keeps clip ids apart. */
export function geneTapeSvg(kind) {
  const cw = 9, gap = 2, n = TAPE.n, h = 15;
  let s = '';
  for (let i = 0; i < n; i++) {
    const ins = kind === 'r' && i >= TAPE.from && i < TAPE.to;
    const hh = ins ? h + 8 : h;
    s += `<rect x="${i * (cw + gap)}" y="${(15 - hh / 2).toFixed(1)}" width="${cw}" height="${hh}" rx="2"`
      + ` class="mp-cell${ins ? ' mp-cell--ins' : ''}"/>`;
  }
  return `<svg class="mp-tape" viewBox="0 0 ${n * (cw + gap) - gap} 30" role="img"`
    + ` aria-label="the ${kind} spelling of the gene">${s}</svg>`;
}

/** A little faced bead for the protein. */
function pBead(cx, cy, r, cls, mood) {
  const e = r * 0.2;
  const eyes = mood === 'squint'
    ? `<path d="M${cx - e * 2.2} ${cy - e * 0.6} l${e * 1.4} ${e * 1.2} M${cx + e * 0.8} ${cy - e * 1.8} l${e * 1.4} ${e * 1.2}"/>`
    : `<circle cx="${cx - e * 1.5}" cy="${cy}" r="${e}"/><circle cx="${cx + e * 1.5}" cy="${cy}" r="${e}"/>`;
  const mouth = mood === 'squint'
    ? `<path d="M${cx - e * 1.6} ${cy + e * 2} q${e * 1.6} ${e * 1.4} ${e * 3.2} 0"/>`
    : `<path d="M${cx - e * 1.8} ${cy + e * 1.2} q${e * 1.8} ${e * 1.8} ${e * 3.6} 0"/>`;
  return `<g class="${cls}${mood === 'squint' ? ' mp-bead--squint' : ''}">`
    + `<circle cx="${cx}" cy="${cy + 2.4}" r="${r}" class="mp-cushion"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${r}"/>`
    + `<circle cx="${cx - r * 0.34}" cy="${cy - r * 0.42}" r="${r * 0.24}" class="mp-shine"/>`
    + `<g class="mp-face">${eyes}${mouth}</g></g>`;
}

/** The protein each copy makes, in the same grid the canvas tank uses. */
export function proteinSvg(kind) {
  const cell = 15, x0 = 8, y0 = 4;
  const pos = FOLD_POS[kind];
  const mood = kind === 'r' ? 'squint' : 'happy';
  let s = '';
  if (kind === 'R') {
    const py = y0 + 2 * cell;
    s += `<rect x="${x0 - 2}" y="${py - 1}" width="${cell * 2 + 4}" height="${cell + 2}" rx="6" class="mp-pocket"/>`;
    s += `<g class="mp-glu"><path d="${hexPath(x0 + cell * 0.5, py + cell * 0.5, 5.5)}"/>`
      + `<path d="${hexPath(x0 + cell * 1.5, py + cell * 0.5, 5.5)}"/></g>`;
  }
  pos.forEach(([col, row], i) => {
    s += pBead(x0 + col * cell + cell / 2, y0 + row * cell + cell / 2, 7, `mp-bead mp-bead--${i % 2 ? 'b' : 'a'}`, mood);
  });
  if (kind === 'r') {
    // where the translation stopped: the same colour as the 800-letter block, so
    // the cut and its cause read as one thing
    const gx = x0 + CUT.next[0] * cell;
    const gy = y0 + CUT.last[1] * cell + cell / 2;
    s += `<line x1="${gx}" y1="${(gy - cell * 0.42).toFixed(1)}" x2="${gx}" y2="${(gy + cell * 0.42).toFixed(1)}"`
      + ` class="mp-cut"/>`;
  }
  return `<svg class="mp-protein" viewBox="0 0 ${x0 * 2 + 5 * cell} ${y0 * 2 + 3 * cell}" role="img"`
    + ` aria-label="the protein the ${kind} spelling makes">${s}</svg>`;
}

/** The starch, as a chain with the forks it got. `frac` 0..1. */
export function starchSvg(frac, w = 200) {
  const n = 7, r = 9, x0 = 14, y0 = 48, step = (w - 28) / (n - 1);
  const forks = frac > 0.95 ? [2, 4] : frac > 0.35 ? [2] : [];
  let s = '';
  for (let i = 0; i < n - 1; i++) {
    s += `<line x1="${(x0 + i * step + r * 0.8).toFixed(1)}" y1="${y0}" x2="${(x0 + (i + 1) * step - r * 0.8).toFixed(1)}" y2="${y0}" class="mp-link"/>`;
  }
  for (const f of forks) {
    const bx = x0 + f * step;
    s += `<line x1="${bx.toFixed(1)}" y1="${y0 - 6}" x2="${(bx - 12).toFixed(1)}" y2="${y0 - 18}" class="mp-link"/>`
      + `<line x1="${(bx - 12).toFixed(1)}" y1="${y0 - 18}" x2="${(bx - 22).toFixed(1)}" y2="${y0 - 30}" class="mp-link"/>`;
    for (let k = 0; k < 3; k++) {
      s += `<circle cx="${(bx - 2 + k * 7).toFixed(1)}" cy="${(y0 - 9 - k * 5).toFixed(1)}" r="2.4" class="mp-water"/>`;
    }
  }
  for (const f of forks) {
    const bx = x0 + f * step;
    s += `<path class="mp-glu" d="${hexPath(bx - 12, y0 - 18, r * 0.85)}"/>`
      + `<path class="mp-glu" d="${hexPath(bx - 22, y0 - 30, r * 0.85)}"/>`;
  }
  for (let i = 0; i < n; i++) {
    s += `<path class="mp-glu" d="${hexPath(x0 + i * step, y0, r)}"/>`;
  }
  return `<svg class="mp-starch" viewBox="0 0 ${w} 62" role="img"`
    + ` aria-label="starch, ${forks.length === 0 ? 'a straight chain' : `${forks.length} fork${forks.length > 1 ? 's' : ''}`}">${s}</svg>`;
}

/** A seed at a given branching fraction and dryness, faced, with its starch. */
export function seedSvg(frac, dry, id) {
  const w = (1 - frac) * dry;
  const rs = 34 * (1 - 0.16 * w), ry = rs * (1 - 0.12 * w);
  const d = seedPathD(40, 40, rs, ry, w);
  const clip = `mp-clip-${id}`;
  let inside = '';
  const bead = 6, gap = 15, sy = 31;
  for (let i = 0; i < 5; i++) {
    inside += `<path class="mp-glu" d="${hexPath(40 + (i - 2) * gap, sy, bead)}"/>`;
  }
  if (frac >= 0.4) {
    inside += `<path class="mp-glu" d="${hexPath(40 - gap - 3, sy - 10, bead)}"/>`
      + `<path class="mp-glu" d="${hexPath(40 - gap - 6, sy - 19, bead)}"/>`;
  }
  const mood = w > 0.7 ? 'sad' : w > 0.12 ? 'unsure' : 'happy';
  const mouth = mood === 'sad'
    ? `<path d="M32 57 q8 -8 16 0"/>`
    : mood === 'unsure' ? `<path d="M32 54 q4 -4 8 0 q4 4 8 0"/>` : `<path d="M32 53 q8 8 16 0"/>`;
  return `<svg class="mp-seed mp-seed--${mood}" viewBox="0 0 80 80" role="img"`
    + ` aria-label="${frac > 0.95 ? 'a round seed' : frac < 0.05 ? 'a wrinkled seed' : 'a half-wrinkled seed'}">`
    + `<defs><clipPath id="${clip}"><path d="${d}"/></clipPath></defs>`
    + `<path d="${d}" class="mp-seed__cushion" transform="translate(0 4)"/>`
    + `<path d="${d}" class="mp-seed__body"/>`
    + `<g clip-path="url(#${clip})">${inside}</g>`
    + `<ellipse cx="37" cy="68" rx="6" ry="3.4" class="mp-hilum"/>`
    + `<ellipse cx="28" cy="18" rx="7" ry="3.6" class="mp-shine" transform="rotate(-24 28 18)"/>`
    + `<g class="mp-face"><circle cx="33" cy="45" r="3.4"/><circle cx="47" cy="45" r="3.4"/>${mouth}</g></svg>`;
}

/** A tick or a cross in its own disc, to mark what the learner said. */
export function drawMark(ctx, c, x, y, ok) {
  const r = 11;
  const col = ok ? c.good : c.bad;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - 5, y); ctx.lineTo(x - 1.5, y + 4); ctx.lineTo(x + 5.5, y - 4.5);
  } else {
    ctx.moveTo(x - 4.5, y - 4.5); ctx.lineTo(x + 4.5, y + 4.5);
    ctx.moveTo(x + 4.5, y - 4.5); ctx.lineTo(x - 4.5, y + 4.5);
  }
  ctx.stroke();
  ctx.restore();
}
