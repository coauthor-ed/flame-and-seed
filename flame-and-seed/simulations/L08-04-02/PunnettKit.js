/**
 * PunnettKit - the shared model and drawing for L08-04-02 ("Working and
 * broken"): six genes, the two alleles each one carries, the protein each
 * allele makes, the phenotype that shows in each of the three genotypes, and
 * the reason that allele is the dominant one. Plus the square the learner
 * fills, the record of the six genes, and Kabir's all-halfway world for the
 * what-if. Not a scene: nothing here extends StoryScene.
 *
 * The model is one table per gene and nothing else. A gene has two alleles, so
 * three genotypes, so - for one reading of the world - one phenotype each. A
 * gene 4 read twice, once with plenty of oxygen and once with very little,
 * because the slide says its hybrid "in ordinary oxygen is well, and in very
 * low oxygen its blood sickles a little". Everything the learner is shown, and
 * everything that is marked after Check, is read out of this one table, so a
 * drawing can never disagree with the answer key.
 *
 * Reused as they stand, so this lesson's proteins are the course's proteins:
 *   L04-05-05/FoldItSwapKit  drawBeadChar, drawMolecule, drawMark, CLS, clsCol
 *                            (the bead characters of the fold-it grid)
 *   L06-04-04/SickleKit      drawCell, drawHaem, crescent (haemoglobin and the
 *                            sickled red cell of Book VI)
 *   L04-08-03/ChargaffKit    mark (the tick and the cross)
 *   shared/CastKit           drawKabir
 *
 * Model numbers (the slides give none, so these are the scene's own):
 *   Six genes, each with two one-letter alleles and three genotypes. A cross of
 *   two hybrids gives the three genotypes 1 : 2 : 1, so the classic square's
 *   four boxes hold three distinct genotypes (the two mixed boxes are the same
 *   genotype and are filled together).
 *   Gene 1 starch-branching enzyme, R working / r broken, from Book V L02 and
 *   the previous lesson: RR round, Rr round, rr wrinkled. R dominant.
 *   Gene 2 relay receptor, S sends / J jams: SS signal, SJ no signal, JJ no
 *   signal. J dominant: the jamming copy blocks a working one that is present.
 *   Gene 3 pigment enzyme, C colours / c colourless: CC coloured, Cc coloured
 *   (half as much pigment, and half as much still shows), cc colourless.
 *   C dominant.
 *   Gene 4 haemoglobin, N normal / S sickle, from Book VI L04. Oxygen high:
 *   NN well, NS well, SS anaemic. Oxygen very low: NN well, NS sickles a
 *   little, SS sickles. Neither allele dominates - which shows depends on the
 *   oxygen, so the square is read twice.
 *   Gene 5 growth gene, W the common spelling / t the short one: WW average,
 *   Wt short, tt short. t dominant, and rare: dominance is not commonness.
 *   Gene 6 eye colour, B brown / b blue: BB brown, Bb brown, bb blue. B
 *   dominant, and b is the common one in some populations: a recessive allele
 *   can be the common one.
 *
 *   The six reasons are not six mechanisms, and the Lens says four. One working
 *   copy of an enzyme is enough covers genes 1, 3 and 6: gene 3 shows the dose,
 *   gene 6 shows the common recessive. A jammer beats a sender is gene 2. One
 *   over-active copy harms is gene 5. The oxygen decides is gene 4. Genes 5
 *   and 6 also carry a freq pill, and that pill is the aside about frequency,
 *   not the reason B or t is dominant.
 *
 *   The what-if crosses the pea shape: 2 parents, 4 seeds in F1, 16 in F2. In
 *   the real world F1 is 4 round and F2 is 3 round to 1 wrinkled. In Kabir's
 *   all-halfway world F1 is 4 halfway and F2 is 1 round, 2 halfway, 1 wrinkled:
 *   1 : 2 : 1, three phenotypes, no dominant anywhere, and the two extremes
 *   back in F2 - so the alleles still pass whole.
 */
import {
  W, H, rr, ellipse, blob, pill, font, mix, alpha, darken, lighten,
  drawCard, drawWall, drawShelf, sparkle, outBack, popAt, leader,
} from '../shared/StoryKit.js';
import { drawBeadChar, drawMolecule, drawMark, clsCol } from '../L04-05-05/FoldItSwapKit.js';
import { drawCell, drawHaem } from '../L06-04-04/SickleKit.js';
import { mark } from '../L04-08-03/ChargaffKit.js';
import { drawKabir } from '../shared/CastKit.js';

export { mark, drawMark, drawKabir, drawCell, drawHaem, drawWall, drawShelf, drawCard };

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (u) => u * u * (3 - 2 * u);

// -- The six genes ----------------------------------------------------------------

/**
 * One gene. A: the first allele, B: the second. phens are the phenotype names
 * the learner can put in a box, in the order the tap cycles through them.
 * truth is what the cell really shows, keyed by the genotype code; hi and lo are
 * gene 4's two oxygen readings. dom is 'A', 'B' or 'none'. reason is the chip
 * the summary gives, why is the sentence the explain scene shows. freq, when a
 * gene has one, is { letter, text } and names its own allele: the rare short
 * spelling t on gene 5, the common recessive b on gene 6. It must never borrow
 * the dominant's letter, or the pill claims the dominant one is the common one.
 */
export const GENES = [
  {
    key: 'starch', col: 's3', name: 'starch enzyme', job: 'enzyme',
    A: { letter: 'R', kind: 'work' }, B: { letter: 'r', kind: 'null' },
    phens: ['round', 'wrinkled'],
    truth: { AA: 'round', Aa: 'round', aa: 'wrinkled' },
    dom: 'A', reason: 'one working copy is enough',
    why: 'one working copy of the enzyme is enough',
  },
  {
    key: 'receptor', col: 's4', name: 'relay receptor', job: 'receptor',
    A: { letter: 'S', kind: 'work' }, B: { letter: 'J', kind: 'jam' },
    phens: ['signal', 'no signal'],
    truth: { AA: 'signal', Aa: 'no signal', aa: 'no signal' },
    dom: 'B', reason: 'a jammer beats a sender',
    why: 'a jamming protein blocks a working one that is there',
  },
  {
    key: 'pigment', col: 's5', name: 'pigment enzyme', job: 'pigment',
    A: { letter: 'C', kind: 'work', seed: 1 }, B: { letter: 'c', kind: 'null', seed: 1 },
    phens: ['coloured', 'colourless'],
    truth: { AA: 'coloured', Aa: 'coloured', aa: 'colourless' },
    dom: 'A', reason: 'half the colour shows',
    why: 'half as much pigment is still enough to show',
  },
  {
    key: 'blood', col: 's6', name: 'haemoglobin', job: 'blood',
    A: { letter: 'N', kind: 'work' }, B: { letter: 'S', kind: 'sickle' },
    phens: ['well', 'sickles', 'anaemic'],
    truth: { AA: 'well', Aa: 'well', aa: 'anaemic' },
    lo: { AA: 'well', Aa: 'sickles', aa: 'sickles' },
    dom: 'none', reason: 'it depends on the oxygen',
    o2: ['hi', 'lo'],
    why: 'which one shows depends on the oxygen, not on the gene',
  },
  {
    key: 'growth', col: 's7', name: 'growth gene', job: 'growth',
    A: { letter: 'W', kind: 'work', seed: 2 }, B: { letter: 't', kind: 'over', seed: 2 },
    phens: ['average', 'short'],
    truth: { AA: 'average', Aa: 'short', aa: 'short' },
    dom: 'B', reason: 'one harmful copy is enough', freq: { letter: 't', text: 'rare' },
    why: 'one copy of the over-active spelling is enough to shorten',
  },
  {
    key: 'eye', col: 's8', name: 'eye-colour gene', job: 'pigment',
    A: { letter: 'B', kind: 'work', seed: 2 }, B: { letter: 'b', kind: 'null', seed: 2 },
    phens: ['brown', 'blue'],
    truth: { AA: 'brown', Aa: 'brown', aa: 'blue' },
    dom: 'A', reason: 'one working copy is enough', freq: { letter: 'b', text: 'common' },
    why: 'one working copy of the pigment enzyme is enough',
  },
];
export const NGENES = GENES.length;
export const GTS = ['AA', 'Aa', 'aa'];
export const geneOf = (n) => GENES[Math.max(0, Math.min(NGENES - 1, n | 0))];

/** The letters a genotype is written with, e.g. ['R','R'], ['R','r'], ['r','r']. */
export function gtAlleles(gene, gt) {
  if (gt === 'AA') return [gene.A, gene.A];
  if (gt === 'Aa') return [gene.A, gene.B];
  return [gene.B, gene.B];
}
/** The label on the box: 'RR', 'Rr' or 'rr'. */
export function gtLabel(gene, gt) {
  const a = gtAlleles(gene, gt);
  return a[0].letter + a[1].letter;
}
/** Which alleles a genotype carries: 0 = none, 1 = the first, 2 = the second, 3 = both. */
export function gtHas(gene, gt) {
  if (gt === 'AA') return 1;
  if (gt === 'Aa') return 3;
  return 2;
}
/** The phenotype this genotype really shows, at the given oxygen reading. */
export function truthOf(gene, gt, o2 = 'hi') {
  if (gene.lo && o2 === 'lo') return gene.lo[gt];
  return gene.truth[gt];
}
/** The oxygen readings this gene is checked at. */
export function o2Keys(gene) { return gene.o2 ?? ['hi']; }
/** The allele letters a dominance answer chip offers: both, then 'neither'. */
export function domOptions(gene) { return [gene.A.letter, gene.B.letter, 'neither']; }
export function domIsRight(gene, pick) {
  if (pick == null) return false;
  if (gene.dom === 'none') return pick === 2;
  return pick === (gene.dom === 'A' ? 0 : 1);
}
export const DOM_NONE = 2;

/** The chip colour of a phenotype name, so the same word always looks the same. */
export function phenCol(c, key) {
  // A chip ink is always bgDeep, which is near-black in one theme and near-white
  // in the other, so these are mixes of series colours (or of a series colour and
  // labelMuted). Never a mix towards bgDeep: that helps one theme and breaks the other.
  switch (key) {
    case 'round': return c.s3;
    case 'wrinkled': return mix(c.s3, c.s2, 0.55);
    case 'signal': return c.good;
    case 'no signal': return c.bad;
    case 'coloured': return c.s4;
    case 'colourless': return c.labelMuted;
    case 'well': return c.s3;
    case 'sickles': return c.s6;
    case 'anaemic': return mix(c.s6, c.labelMuted, 0.45);
    case 'average': return c.s7;
    case 'short': return c.s5;
    case 'brown': return mix(c.s2, c.s6, 0.5);
    case 'blue': return c.s1;
    default: return c.labelMuted;
  }
}
export const PHEN_LIST = [
  'round', 'wrinkled', 'signal', 'no signal', 'coloured', 'colourless',
  'well', 'sickles', 'anaemic', 'average', 'short', 'brown', 'blue',
];

// -- Layout the fill board and the explain board share ---------------------------------------

export const LAY = {
  headY: 30,
  alleleY: 64, alleleH: 118, alleleW: 308, alleleX: [20, 352],
  subY: 202,
  cardY: 224, cardH: 172, cardW: 200, cardX: [20, 240, 460],
  ansY: 414, chipY: 450, railY: 486,
  railW: 34, railH: 24, railGap: 6,
};
/** The six little boxes of the record rail, left to right. */
export function railX(i) { return 144 + i * (LAY.railW + LAY.railGap); }
/** Box i of the square: its rect in design coordinates. */
export function cardRect(i) {
  return { x: LAY.cardX[i], y: LAY.cardY, w: LAY.cardW, h: LAY.cardH };
}
/** The allele card for side 0 or 1. */
export function alleleRect(side) {
  return { x: LAY.alleleX[side], y: LAY.alleleY, w: LAY.alleleW, h: LAY.alleleH };
}

// -- Proteins ------------------------------------------------------------------------------------

// A folded protein is a rosette of bead characters, in the personalities the
// fold-it grid uses. The three broken ways are drawn, not labelled: splayed and
// pocketless, folded with a bolt jammed on, folded and flaring.
const BEADS_BY_GENE = [
  ['polar', 'minus', 'oily', 'polar', 'plus', 'minus'],
  ['oily', 'plus', 'polar', 'minus', 'polar', 'oily'],
  ['minus', 'polar', 'plus', 'oily', 'minus', 'polar'],
];
const beadsFor = (seed) => BEADS_BY_GENE[seed ?? 0] ?? BEADS_BY_GENE[0];

/**
 * One protein copy. kind: 'work' (folded, with a pocket), 'null' (splayed, no
 * pocket), 'jam' (folded, with a bolt on its flank), 'over' (folded, flaring).
 * o: { t, ph, sub (draw the substrate at the pocket), s }
 */
export function drawProtein(ctx, c, kind, x, y, s, o = {}) {
  const t = o.t ?? 0;
  const ph = o.ph ?? 0;
  const R = 20 * s, br = 8.6 * s;
  const cls = beadsFor(o.seed);
  const mood = kind === 'null' ? 'worried' : 'happy';
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (kind === 'null') {
    // an open C of beads, one of them squashed, and no closed pocket
    for (let i = 0; i < 6; i++) {
      const a = -2.5 + i * 0.62;
      const bx = x + Math.cos(a) * R * 1.12, by = y + Math.sin(a) * R * 1.02;
      const flat = i === 3;
      const col = clsCol(c, cls[i]);
      ellipse(ctx, bx, by + 2, br * 1.12, br * 0.9);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, bx, by, flat ? br * 1.5 : br * 1.1, flat ? br * 0.66 : br);
      ctx.fillStyle = col; ctx.fill();
      if (!flat) {
        ellipse(ctx, bx - br * 0.32, by - br * 0.36, br * 0.3, br * 0.15, -0.5);
        ctx.fillStyle = lighten(col, 0.5); ctx.fill();
        if (br >= 6) {
          ellipse(ctx, bx - br * 0.26, by, br * 0.14, br * 0.17);
          ellipse(ctx, bx + br * 0.26, by, br * 0.14, br * 0.17);
          ctx.fillStyle = darken(col, 0.7); ctx.fill();
        }
      }
    }
    // the two loose ends the broken fold leaves, capped in the dark
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + sgn * R * 0.62, y + R * 1.02, 3.4 * s, 0, TAU);
      ctx.fillStyle = mix(c.bgDeep, c.s6, 0.25); ctx.fill();
    }
  } else {
    // a packed rosette with a pocket on its right
    for (let i = 0; i < 6; i++) {
      const a = -1.9 + i * 0.76;
      const bx = x + Math.cos(a) * R, by = y + Math.sin(a) * R;
      const col = kind === 'over' ? mix(clsCol(c, cls[i]), c.warning, 0.35) : clsCol(c, cls[i]);
      ellipse(ctx, bx, by + 2, br * 1.1, br);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ellipse(ctx, bx, by, br * 1.05, br);
      ctx.fillStyle = col; ctx.fill();
      ellipse(ctx, bx - br * 0.32, by - br * 0.36, br * 0.3, br * 0.15, -0.5);
      ctx.fillStyle = lighten(col, 0.5); ctx.fill();
      if (br >= 6) {
        ellipse(ctx, bx - br * 0.26, by, br * 0.14, br * 0.17);
        ellipse(ctx, bx + br * 0.26, by, br * 0.14, br * 0.17);
        ctx.fillStyle = darken(col, 0.7); ctx.fill();
        if (kind === 'over' && i % 2 === 0) {
          ctx.beginPath();
          ctx.arc(bx, by + br * 0.45, br * 0.2, 0.12 * Math.PI, 0.88 * Math.PI);
          ctx.strokeStyle = darken(col, 0.6);
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
    // the pocket
    const px = x + R * 0.95, py = y - 2 * s;
    ellipse(ctx, px, py, 9 * s, 8 * s);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.5);
    ctx.fill();
    ellipse(ctx, px - 1, py - 1.4, 6 * s, 5 * s);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.2);
    ctx.fill();
    if (o.sub) {
      const inK = o.inK ?? 0;
      drawMolecule(ctx, c, px + (1 - inK) * 22 * s, py - inK * 2 * s, 5.4 * s, { t });
    }
    if (kind === 'jam') {
      // a bolt clamped across its flank
      ctx.save();
      ctx.translate(x - R * 0.75, y + R * 0.55);
      ctx.rotate(-0.5);
      rr(ctx, -7 * s, -4 * s, 15 * s, 8 * s, 3 * s);
      ctx.fillStyle = darken(c.s6, 0.3); ctx.fill();
      rr(ctx, -7 * s, -5.6 * s, 15 * s, 8 * s, 3 * s);
      ctx.fillStyle = c.s6; ctx.fill();
      rr(ctx, -4 * s, -3.4 * s, 5 * s, 3 * s, 1.5 * s);
      ctx.fillStyle = lighten(c.s6, 0.5); ctx.fill();
      ctx.restore();
    }
    if (kind === 'over') {
      for (let i = 0; i < 5; i++) {
        const a = -2.2 + i * 0.45;
        sparkle(ctx, x + Math.cos(a) * (R + 12 * s), y + Math.sin(a) * (R + 12 * s), 4.4 * s,
          alpha(c.warning, 0.55 + 0.45 * Math.abs(Math.sin(t * 2.2 + i))));
      }
    }
  }
  ctx.restore();
}

/**
 * The fold-it grid: the packed window of the chain, 5 x 5. A broken fold leaves
 * one cell empty; a jammer carries a bolt across two cells; an over-active
 * spelling adds a bright cell outside the window.
 */
export function drawFoldGrid(ctx, c, kind, x, y, s, o = {}) {
  const cell = 9.5 * s, gap = 1.6 * s, seed = beadsFor(o.seed);
  const n = 5;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (let i = 0; i < n * n; i++) {
    const gx = x + (i % n) * (cell + gap), gy = y + Math.floor(i / n) * (cell + gap);
    const hole = kind === 'null' && i === 12;
    if (hole) {
      rr(ctx, gx, gy, cell, cell, 2.4 * s);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.6);
      ctx.fill();
      ctx.setLineDash([2.5 * s, 2.5 * s]);
      ctx.strokeStyle = alpha(c.bad, 0.9);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }
    const col = kind === 'over' && i === 7 ? c.warning
      : kind === 'sickle' && i === 5 ? c.s2 : clsCol(c, seed[i % seed.length]);
    rr(ctx, gx, gy + 1.4 * s, cell, cell, 2.4 * s);
    ctx.fillStyle = darken(col, 0.34); ctx.fill();
    rr(ctx, gx, gy, cell, cell, 2.4 * s);
    ctx.fillStyle = col; ctx.fill();
    rr(ctx, gx + 1.6 * s, gy + 1.4 * s, cell * 0.36, cell * 0.3, 1.4 * s);
    ctx.fillStyle = lighten(col, 0.45); ctx.fill();
  }
  if (kind === 'jam') {
    const gx = x + 1 * (cell + gap), gy = y + 3 * (cell + gap);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(0.32);
    rr(ctx, -2 * s, -3 * s, 4.6 * s * 2, 3.4 * s, 2 * s);
    ctx.fillStyle = darken(c.s6, 0.3); ctx.fill();
    rr(ctx, -2 * s, -4.4 * s, 4.6 * s * 2, 3.4 * s, 2 * s);
    ctx.fillStyle = c.s6; ctx.fill();
    ctx.restore();
  }
  if (kind === 'over') {
    const ex = x + n * (cell + gap) - 1 * s, ey = y - 4 * s;
    rr(ctx, ex, ey + 1.4 * s, cell, cell, 2.4 * s);
    ctx.fillStyle = darken(c.warning, 0.3); ctx.fill();
    rr(ctx, ex, ey, cell, cell, 2.4 * s);
    ctx.fillStyle = c.warning; ctx.fill();
  }
  ctx.restore();
}

/**
 * One allele's art, in the form its gene calls for: a folded chain of beads for
 * an enzyme or a receptor, a haemoglobin disc for the blood gene.
 */
export function drawAlleleArt(ctx, c, gene, al, x, y, s, o = {}) {
  if (gene.job === 'blood') {
    drawHaem(ctx, c, x, y, 17 * s, { loaded: o.loaded ?? true });
    if (al.kind === 'sickle') {
      const px = x + 12 * s, py = y - 11 * s;
      ctx.beginPath(); ctx.arc(px, py, 5.4 * s, 0, TAU);
      ctx.fillStyle = darken(c.s2, 0.3); ctx.fill();
      ctx.beginPath(); ctx.arc(px, py, 4.2 * s, 0, TAU);
      ctx.fillStyle = c.s2; ctx.fill();
      ellipse(ctx, px - 1.4 * s, py - 1.6 * s, 1.6 * s, 0.9 * s, -0.5);
      ctx.fillStyle = lighten(c.s2, 0.5); ctx.fill();
    }
    return;
  }
  drawProtein(ctx, c, al.kind, x, y, s, o);
}

// -- The phenotype pictures ---------------------------------------------------------------------

function pea(ctx, c, x, y, r) {
  const col = c.s3;
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.32); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.36, r * 0.22, -0.5);
  ctx.fillStyle = lighten(col, 0.5); ctx.fill();
  ellipse(ctx, x + r * 0.2, y + r * 0.54, r * 0.2, r * 0.12, 0.4);
  ctx.fillStyle = darken(col, 0.42); ctx.fill();
  if (r >= 22) {
    const ink = darken(col, 0.62);
    ellipse(ctx, x - r * 0.3, y + r * 0.02, r * 0.1, r * 0.13); ctx.fillStyle = ink; ctx.fill();
    ellipse(ctx, x + r * 0.1, y + r * 0.02, r * 0.1, r * 0.13); ctx.fill();
    ctx.beginPath(); ctx.arc(x - r * 0.1, y + r * 0.26, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.stroke();
  }
}
function wrinkledPea(ctx, c, x, y, r, o) {
  const col = mix(c.s3, c.s2, 0.55), ph = o.ph ?? 0;
  for (const pass of [1, 0]) {
    blob(ctx, x, y + (pass ? 3 : 0), r * 0.96, r * 0.72, 9, 0.17, ph + 0.7);
    ctx.fillStyle = pass ? darken(col, 0.36) : col;
    ctx.fill();
  }
  // the creases: two sets of folds, so the surface reads as shrivelled
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = Math.max(2.4, r * 0.1);
  for (let i = 0; i < 3; i++) {
    const ox = (i - 1) * r * 0.34;
    ctx.beginPath();
    ctx.moveTo(x + ox - r * 0.1, y - r * 0.42);
    ctx.quadraticCurveTo(x + ox + r * 0.16, y - r * 0.02, x + ox - r * 0.06, y + r * 0.44);
    ctx.stroke();
  }
  ctx.strokeStyle = lighten(col, 0.4);
  ctx.lineWidth = Math.max(2, r * 0.08);
  for (let i = 0; i < 2; i++) {
    const oy = (i - 0.5) * r * 0.42;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y + oy);
    ctx.quadraticCurveTo(x, y + oy + r * 0.16, x + r * 0.58, y + oy - r * 0.04);
    ctx.stroke();
  }
  ctx.restore();
  ellipse(ctx, x - r * 0.34, y - r * 0.42, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.45); ctx.fill();
  if (r >= 22) {
    const ink = darken(col, 0.62);
    ellipse(ctx, x - r * 0.3, y, r * 0.1, r * 0.12); ctx.fillStyle = ink; ctx.fill();
    ellipse(ctx, x + r * 0.14, y, r * 0.1, r * 0.12); ctx.fill();
    ctx.beginPath(); ctx.arc(x - r * 0.08, y + r * 0.24, r * 0.14, 1.12 * Math.PI, 1.88 * Math.PI);
    ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.stroke();
  }
}
function relay(ctx, c, x, y, r, lit, jammed, o) {
  const t = o.t ?? 0;
  const skin = mix(c.bgDeep, c.stroke, 0.35);
  // the membrane across the bottom
  rr(ctx, x - r * 1.1, y + r * 0.62, r * 2.2, r * 0.36, r * 0.18);
  ctx.fillStyle = darken(skin, 0.25); ctx.fill();
  rr(ctx, x - r * 1.1, y + r * 0.56, r * 2.2, r * 0.36, r * 0.18);
  ctx.fillStyle = skin; ctx.fill();
  // the receptor standing in it
  const rx = x - r * 0.34;
  rr(ctx, rx - r * 0.18, y - r * 0.5, r * 0.36, r * 1.1, r * 0.16);
  ctx.fillStyle = darken(c.s1, 0.3); ctx.fill();
  rr(ctx, rx - r * 0.18, y - r * 0.56, r * 0.36, r * 1.1, r * 0.16);
  ctx.fillStyle = c.s1; ctx.fill();
  ctx.beginPath();
  ctx.arc(rx, y - r * 0.44, r * 0.11, 0, TAU);
  ctx.fillStyle = mix(c.bgDeep, c.s1, 0.25); ctx.fill();
  if (jammed) {
    ctx.save();
    ctx.translate(rx + r * 0.3, y - r * 0.05);
    ctx.rotate(-0.42);
    rr(ctx, -r * 0.3, -r * 0.14, r * 0.6, r * 0.28, r * 0.1);
    ctx.fillStyle = darken(c.s6, 0.3); ctx.fill();
    rr(ctx, -r * 0.3, -r * 0.19, r * 0.6, r * 0.28, r * 0.1);
    ctx.fillStyle = c.s6; ctx.fill();
    ctx.restore();
  }
  // the lamp on the far side
  const lx = x + r * 0.72, ly = y - r * 0.1;
  ctx.beginPath(); ctx.arc(lx, ly + 2, r * 0.3, 0, TAU);
  ctx.fillStyle = darken(lit ? c.warning : c.waste, 0.32); ctx.fill();
  ctx.beginPath(); ctx.arc(lx, ly, r * 0.3, 0, TAU);
  ctx.fillStyle = lit ? c.warning : mix(c.waste, c.bgDeep, 0.45); ctx.fill();
  ellipse(ctx, lx - r * 0.1, ly - r * 0.11, r * 0.11, r * 0.07, -0.5);
  ctx.fillStyle = lighten(lit ? c.warning : c.waste, 0.45); ctx.fill();
  if (lit) {
    // the spark crossing the gap
    ctx.beginPath();
    ctx.moveTo(rx + r * 0.14, y - r * 0.44);
    ctx.lineTo(lx - r * 0.26, ly - r * 0.2);
    ctx.lineTo(lx - r * 0.2, ly + r * 0.04);
    ctx.lineTo(lx - r * 0.34, ly + r * 0.2);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    sparkle(ctx, lx + r * 0.02, ly - r * 0.5, r * 0.18, alpha(c.warning, 0.6 + 0.4 * Math.sin(t * 6)));
  } else {
    ctx.beginPath();
    ctx.moveTo(rx + r * 0.3, y - r * 0.3);
    ctx.lineTo(lx - r * 0.4, ly - r * 0.12);
    ctx.strokeStyle = alpha(c.bad, 0.85);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.setLineDash([4, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
function petal(ctx, c, x, y, r, col) {
  blob(ctx, x, y + 3, r * 0.95, r * 0.9, 5, 0.1, 0.4);
  ctx.fillStyle = darken(col, 0.34); ctx.fill();
  blob(ctx, x, y, r * 0.95, r * 0.9, 5, 0.1, 0.4);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.28, y - r * 0.3, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.5); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.2, 0, TAU);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  if (r >= 22) {
    const ink = darken(col, 0.62);
    ellipse(ctx, x - r * 0.3, y - r * 0.02, r * 0.1, r * 0.13); ctx.fillStyle = ink; ctx.fill();
    ellipse(ctx, x + r * 0.1, y - r * 0.02, r * 0.1, r * 0.13); ctx.fill();
    ctx.beginPath(); ctx.arc(x - r * 0.1, y + r * 0.24, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.stroke();
  }
}
function eyeArt(ctx, c, x, y, r, iris) {
  // the almond of the eye
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.quadraticCurveTo(x, y - r * 0.78, x + r, y);
  ctx.quadraticCurveTo(x, y + r * 0.78, x - r, y);
  ctx.closePath();
  // the white of the eye: glass, not label, so it stays pale in both themes
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.4); ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.beginPath(); ctx.arc(x, y, r * 0.44, 0, TAU);
  ctx.fillStyle = darken(iris, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.38, 0, TAU);
  ctx.fillStyle = iris; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.16, 0, TAU);
  ctx.fillStyle = mix(c.bgDeep, c.label, 0.12); ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.quadraticCurveTo(x, y - r * 0.78, x + r, y);
  ctx.quadraticCurveTo(x, y + r * 0.78, x - r, y);
  ctx.closePath();
  ctx.strokeStyle = darken(c.stroke, 0.1);
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, x - r * 0.2, y - r * 0.2, r * 0.13, r * 0.08, -0.5);
  ctx.fillStyle = alpha(c.label, 0.85); ctx.fill();
  ctx.restore();
}
function figure(ctx, c, x, yBase, h, short) {
  const headR = h * 0.19;
  const skin = mix(c.warning, c.broth, 0.35);
  const shirt = short ? c.s5 : c.s7;
  const topY = yBase - h;
  // legs
  for (const s of [-1, 1]) {
    rr(ctx, x + s * h * 0.07 - h * 0.045, yBase - h * 0.3, h * 0.09, h * 0.3, h * 0.04);
    ctx.fillStyle = darken(c.bgDeep, 0.2); ctx.fill();
    rr(ctx, x + s * h * 0.07 - h * 0.045, yBase - h * 0.32, h * 0.09, h * 0.3, h * 0.04);
    ctx.fillStyle = mix(c.stroke, c.bgDeep, 0.25); ctx.fill();
  }
  // body
  rr(ctx, x - h * 0.15, topY + headR * 1.5, h * 0.3, h * 0.36, h * 0.09);
  ctx.fillStyle = darken(shirt, 0.3); ctx.fill();
  rr(ctx, x - h * 0.15, topY + headR * 1.5 - 3, h * 0.3, h * 0.36, h * 0.09);
  ctx.fillStyle = shirt; ctx.fill();
  // arms
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * h * 0.15, topY + headR * 1.7);
    ctx.lineTo(x + s * h * 0.25, topY + headR * 1.7 + h * 0.28);
    ctx.strokeStyle = darken(shirt, 0.28);
    ctx.lineWidth = h * 0.075;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = shirt;
    ctx.lineWidth = h * 0.055;
    ctx.stroke();
  }
  // head
  ctx.beginPath(); ctx.arc(x, topY + headR * 0.2 + 3, headR, 0, TAU);
  ctx.fillStyle = darken(skin, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(x, topY + headR * 0.2, headR, 0, TAU);
  ctx.fillStyle = skin; ctx.fill();
  ellipse(ctx, x - headR * 0.32, topY - headR * 0.1, headR * 0.3, headR * 0.18, -0.5);
  ctx.fillStyle = lighten(skin, 0.5); ctx.fill();
  const ink = darken(skin, 0.66);
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * headR * 0.32, topY + headR * 0.22, headR * 0.11, headR * 0.14);
    ctx.fillStyle = ink; ctx.fill();
  }
  ellipse(ctx, x - headR * 0.52, topY + headR * 0.44, headR * 0.16, headR * 0.1);
  ellipse(ctx, x + headR * 0.52, topY + headR * 0.44, headR * 0.16, headR * 0.1);
  ctx.fillStyle = alpha(c.s4, 0.4); ctx.fill();
  ctx.beginPath();
  if (short) ctx.arc(x, topY + headR * 0.5, headR * 0.16, 1.1 * Math.PI, 1.9 * Math.PI);
  else ctx.arc(x, topY + headR * 0.42, headR * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.stroke();
}

/** The whole cell of gene 4: the red cell the haemoglobin lives in. */
function bloodCell(ctx, c, x, y, r, ph, o) {
  const t = o.t ?? 0;
  if (ph === 'sickles') drawCell(ctx, c, x, y, r, { t, sickK: 0.8 + 0.2 * Math.sin(t * 2), rodK: 0.85, ph: 3 });
  else if (ph === 'anaemic') drawCell(ctx, c, x, y, r * 0.94, { t, sickK: 0.14, rodK: 0.2, ph: 4, col: mix(c.s6, c.bgSurface, 0.46) });
  else drawCell(ctx, c, x, y, r, { t, sickK: 0, rodK: 0, ph: 1 });
}

/**
 * The phenotype object, drawn big. key is one of PHEN_LIST; o: { t, ph, k (grow),
 * alpha, pale (draw the paler version of a colour, for "half as much") }.
 */
export function drawPhen(ctx, c, key, x, y, r, o = {}) {
  const k = clamp01(o.k ?? 1);
  if (k <= 0.01) return;
  const t = o.t ?? 0, ph = o.ph ?? 0;
  const pale = !!o.pale;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-x, -y);
  switch (key) {
    case 'round': pea(ctx, c, x, y, r); break;
    case 'wrinkled': wrinkledPea(ctx, c, x, y, r, { t, ph }); break;
    case 'signal': relay(ctx, c, x, y, r * 1.35, true, false, { t }); break;
    case 'no signal': relay(ctx, c, x, y, r * 1.35, false, true, { t }); break;
    case 'coloured': petal(ctx, c, x, y, r, pale ? mix(c.s4, c.label, 0.45) : c.s4); break;
    case 'colourless': petal(ctx, c, x, y, r, mix(c.s4, c.bgDeep, 0.72)); break;
    case 'well': case 'sickles': case 'anaemic': bloodCell(ctx, c, x, y, r * 0.9, key, { t }); break;
    case 'average': figure(ctx, c, x, y + r * 0.95, r * 1.9, false); break;
    case 'short': figure(ctx, c, x, y + r * 0.95, r * 1.42, true); break;
    case 'brown': eyeArt(ctx, c, x, y, r * 0.95, mix(c.s2, c.s6, 0.5)); break;
    case 'blue': eyeArt(ctx, c, x, y, r * 0.95, c.s1); break;
    default: break;
  }
  ctx.restore();
}

/** One half of thing A and one half of thing B: what a halfway hybrid looks like. */
export function drawPhenHalf(ctx, c, keyA, keyB, x, y, r, o = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - r * 1.3, y - r * 1.3, r * 1.3, r * 2.6);
  ctx.clip();
  drawPhen(ctx, c, keyA, x, y, r, o);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y - r * 1.3, r * 1.3, r * 2.6);
  ctx.clip();
  drawPhen(ctx, c, keyB, x, y, r, o);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.3);
  ctx.lineTo(x, y + r * 1.3);
  ctx.strokeStyle = alpha(c.bgDeep, 0.5);
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
}

// -- One box of the square -----------------------------------------------------------------------

/**
 * The inside of one square box: the cell, the protein copies the genotype
 * really makes, and the phenotype object. o: { t, ph, k, o2, dim, showProt }
 */
export function drawCellScene(ctx, c, gene, gt, cx, cy, s, o = {}) {
  const t = o.t ?? 0;
  const has = gtHas(gene, gt);
  // the cell
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const body = mix(c.bgSurface, c.stroke, 0.3);
  blob(ctx, cx, cy + 3, 84 * s, 54 * s, 7, 0.05, 1.3);
  ctx.fillStyle = darken(body, 0.4); ctx.fill();
  blob(ctx, cx, cy, 84 * s, 54 * s, 7, 0.05, 1.3);
  ctx.fillStyle = body; ctx.fill();
  ctx.save();
  ctx.globalAlpha *= 0.7;
  ellipse(ctx, cx - 34 * s, cy - 28 * s, 20 * s, 7 * s, -0.18);
  ctx.fillStyle = mix(body, c.labelMuted, 0.3); ctx.fill();
  ctx.restore();
  blob(ctx, cx, cy, 84 * s, 54 * s, 7, 0.05, 1.3);
  ctx.strokeStyle = mix(body, c.stroke, 0.75);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  if (gene.job === 'blood') {
    const ph = o.ph ?? 'well';
    const sy = cy - 28 * s;
    // one disc for each allele this genotype carries, so the hybrid shows both
    // kinds of haemoglobin and the sickle mark rides on the sickle one
    const [left, right] = gtAlleles(gene, gt);
    const r = (10 / 17) * s;
    drawAlleleArt(ctx, c, gene, left, cx - 30 * s, sy, r, { loaded: ph === 'well' });
    drawAlleleArt(ctx, c, gene, right, cx + 30 * s, sy, r, { loaded: ph === 'well' });
    bloodCell(ctx, c, cx, cy + 18 * s, 33 * s, ph, { t });
    return;
  }

  // the protein copies this genotype makes, at the top of the cell
  const py = cy - 28 * s;
  const copies = [];
  if (has & 1) copies.push(gene.A);
  if (has & 2) copies.push(gene.B);
  if (copies.length === 1) {
    drawProtein(ctx, c, copies[0].kind, cx, py, 0.82 * s, { t, sub: o.sub, inK: o.inK, seed: copies[0].seed });
  } else {
    drawProtein(ctx, c, copies[0].kind, cx - 32 * s, py, 0.8 * s, { t, sub: o.sub, inK: o.inK, seed: copies[0].seed });
    drawProtein(ctx, c, copies[1].kind, cx + 32 * s, py, 0.8 * s, { t, seed: copies[1].seed });
    if (gene.job === 'receptor' && copies[0].kind === 'work' && copies[1].kind === 'jam') {
      ctx.beginPath();
      ctx.moveTo(cx - 14 * s, py + 8 * s);
      ctx.lineTo(cx + 14 * s, py + 8 * s);
      ctx.strokeStyle = alpha(c.s6, 0.9);
      ctx.lineWidth = 3 * s;
      ctx.setLineDash([3 * s, 3 * s]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // the phenotype object, in front
  if (o.ph) {
    const st = PHEN_STYLE[o.ph] ?? [1, 0];
    drawPhen(ctx, c, o.ph, cx, cy + (20 + st[1]) * s, 28 * st[0] * s, { t, k: o.k ?? 1, ph: o.ph2 ?? 0, pale: o.pale });
  }
}

// -- The square the learner fills -----------------------------------------------------------------

/** How big each phenotype object is drawn inside a cell, and how far it sits. */
const PHEN_STYLE = {
  round: [1.05, 0], wrinkled: [1.0, 0],
  signal: [1.15, 0], 'no signal': [1.15, 0],
  coloured: [1.08, 0], colourless: [1.08, 0],
  average: [1.0, 0], short: [1.0, 0],
  brown: [1.2, 0], blue: [1.2, 0],
};

/**
 * One box of the square: a card, the genotype label, the cell scene and the
 * learner's pick. o: { t, gene, gt, ph (shown), pick, mark, focus, o2, run }
 */
export function drawSquareCard(ctx, c, box, o) {
  const { x, y, w, h } = box;
  const gene = o.gene, gt = o.gt;
  const cx = x + w / 2;
  const focus = !!o.focus;
  drawCard(ctx, c, x, y, w, h);
  if (focus) {
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 13);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  const label = gtLabel(gene, gt);
  pill(ctx, c, label, cx, y + 18, { bg: focus ? c.accent : mix(c.bgSurface, c.labelMuted, 0.82), size: 17, display: true });
  drawCellScene(ctx, c, gene, gt, cx, y + 88, 1, {
    t: o.t, ph: o.ph, o2: o.o2, k: o.runK, sub: o.sub, inK: o.inK,
    pale: o.pale, alpha: o.showProt ? 1 : 0.75,
  });
  // the learner's pick, or the empty slot to tap
  const py = y + h - 16;
  if (o.pick != null && o.pick >= 0) {
    const ok = o.mark == null ? null : o.mark;
    const col = phenCol(c, gene.phens[o.pick]);
    pill(ctx, c, gene.phens[o.pick], cx, py, { bg: col, size: 15 });
    if (ok != null) mark(ctx, c, x + w - 20, py, ok, 10);
  } else {
    const w2 = 118;
    rr(ctx, cx - w2 / 2, py - 14, w2, 28, 14);
    ctx.strokeStyle = alpha(c.accent, 0.9);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, c, 'tap to choose', cx, py, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin((o.t ?? 0) * 5) });
  }
}

/** Is a tap inside this box? */
export function inCard(box, p) {
  return p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h;
}

// -- The record rail -----------------------------------------------------------------------------

/**
 * The six small boxes of the record rail. done is an array of six booleans,
 * cur is the gene on show. Returns the rects so the scene can hit-test them.
 */
export function drawRail(ctx, c, done, cur, yTop) {
  const rects = [];
  for (let i = 0; i < NGENES; i++) {
    const x = railX(i), y = yTop;
    const g = GENES[i];
    const isDone = !!done[i];
    const on = i === cur;
    const col = isDone ? mix(c.bgSurface, c.good, 0.8) : mix(c.bgSurface, c.labelMuted, 0.82);
    // the lift is a stroke, not a second fill: a filled rect under the number
    // would be measured as the number's container
    rr(ctx, x, y, LAY.railW, LAY.railH, 7);
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = darken(col, 0.4);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (on) {
      rr(ctx, x - 4, y - 4, LAY.railW + 8, LAY.railH + 8, 10);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.bgDeep;
    ctx.fillText(String(i + 1), x + LAY.railW / 2, y + LAY.railH / 2 + 1);
    if (isDone) drawMark(ctx, c, x + LAY.railW - 3, y + 1, 0.44, 'tick', c.good);
    rects.push({ x, y, w: LAY.railW, h: LAY.railH, i });
  }
  return rects;
}

// -- The check run -------------------------------------------------------------------------------

/**
 * What happens after Check: each box plays its own cell in turn, then the marks
 * land. Card i runs over CARD_S seconds; the whole thing is CHECK_S.
 */
export const CARD_S = 0.85;
export const CHECK_S = CARD_S * 3 + 0.7;

export class CheckRun {
  constructor() { this.reset(); }
  reset() { this.t = 0; this.on = false; }
  fire() { this.t = 0; this.on = true; }
  step(d) {
    if (!this.on) return;
    this.t += d;
    if (this.t >= CHECK_S) { this.on = false; }
  }
  get busy() { return this.on; }
  /** 0 before its turn, 0..1 while it runs, 1 after. */
  cardK(i) {
    if (!this.on) return 0;
    const u = (this.t - i * CARD_S) / CARD_S;
    if (u <= 0) return 0;
    return u >= 1 ? 1 : ease(clamp01(u));
  }
  /** True once the marks are in. */
  get marks() { return !this.on; }
}

// -- Kabir's all-halfway world --------------------------------------------------------------------

/** The two spellings of the pea-shape gene, and what a hybrid shows in each world.
 *  R and r, the same letters gene one uses, so the what-if does not rename the
 *  gene the learner has just filled on this lesson's first two slides. */
export const BLEND = {
  R: 'round', r: 'wrinkled', mid: 'half',
  offF1: ['round', 'round', 'round', 'round'],
  offF2: ['round', 'round', 'round', 'wrinkled'],
  onF1: ['half', 'half', 'half', 'half'],
  onF2: ['round', 'half', 'half', 'wrinkled'],
};

/** One seed of the pea cross. kind: 'round' | 'wrinkled' | 'half'. */
export function drawBlendSeed(ctx, c, kind, x, y, r, o = {}) {
  const t = o.t ?? 0;
  if (kind === 'round') pea(ctx, c, x, y, r);
  else if (kind === 'wrinkled') wrinkledPea(ctx, c, x, y, r, { t, ph: o.ph ?? 0 });
  else drawPhenHalf(ctx, c, 'round', 'wrinkled', x, y, r, { t, ph: o.ph ?? 0 });
}

/**
 * A share bar: segs is [{ frac, col, label? }] and the segments are drawn side
 * by side, each with its count inside it. Used for the 3 : 1 and the 1 : 2 : 1.
 * The depth on every rect is a stroke, never a second fill: a filled rect under
 * a count would be read as the count's container.
 */
export function drawShareBar(ctx, c, x, y, w, h, segs, o = {}) {
  const shown = clamp01(o.k ?? 1);
  rr(ctx, x, y, w, h, 7);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.42);
  ctx.fill();
  ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.7);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const inner = w - 8;
  let cx = x + 4;
  for (const s of segs) {
    const sw = inner * s.frac * shown;
    if (sw > 0.5) {
      rr(ctx, cx, y + 3, sw, h - 6, 5);
      ctx.fillStyle = s.col;
      ctx.fill();
      ctx.strokeStyle = darken(s.col, 0.38);
      ctx.lineWidth = 2;
      ctx.stroke();
      if (s.label && sw > 26) {
        ctx.font = font(c, 800, 17, true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = c.bgDeep;
        ctx.fillText(s.label, cx + sw / 2, y + h / 2 + 1);
      }
    }
    cx += inner * s.frac;
  }
}

/**
 * The cross run: parents, then F1, then F2, then the count. step(d) returns the
 * name of the phase that just ended, so the scene can log it.
 */
export const CROSS_S = { parents: 0.7, f1: 1.1, mate: 0.5, f2: 1.5, count: 0.6 };
const CROSS_TOTAL = Object.values(CROSS_S).reduce((a, b) => a + b, 0);

export class CrossRun {
  constructor() { this.reset(false); }
  reset(on) { this.on = !!on; this.t = 0; this.done = false; }
  set(on) { if (on !== this.on) { this.on = on; this.t = 0; this.done = false; } }
  get busy() { return !this.done; }
  /** progress of one phase, 0..1 */
  ph(name) {
    let acc = 0;
    for (const k of ['parents', 'f1', 'mate', 'f2', 'count']) {
      if (k === name) return clamp01((this.t - acc) / CROSS_S[k]);
      acc += CROSS_S[k];
    }
    return 1;
  }
  step(d) {
    if (this.done) return null;
    this.t += d;
    if (this.t >= CROSS_TOTAL) { this.t = CROSS_TOTAL; this.done = true; return 'count'; }
    return null;
  }
}

/** The six gene tiles of the what-if: what a hybrid shows, in each world. */
export const TILE = { w: 104, h: 52, y: 444, x0: 18, gap: 4 };
export function tileX(i) { return TILE.x0 + i * (TILE.w + TILE.gap); }

/** A tile face: the whole square one colour when one allele wins, split when neither does. */
export function drawTileFace(ctx, c, x, y, s, on) {
  rr(ctx, x, y, s, s, 5);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ctx.strokeStyle = darken(c.s1, 0.38);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (on) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + s / 2, y, s / 2, s);
    ctx.clip();
    rr(ctx, x, y, s, s, 5);
    ctx.fillStyle = c.s2; ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(x + s / 2, y);
    ctx.lineTo(x + s / 2, y + s);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
