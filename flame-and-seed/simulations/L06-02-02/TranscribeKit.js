/**
 * TranscribeKit - the Flame and Seed's shared model and drawing for L06-02-02
 * "Start here": the master tape with its start signs, the copyist, the copy it
 * writes, and the model the promoterless what-if runs on. Not a scene: no class
 * export.
 *
 * The tape shows one gene at a time, so the letters can be big enough to read.
 * Each gene is four letters of upstream, a six-letter TATA-box-like start sign,
 * and eight letters of body. The upstream run and the bodies each carry a short
 * A-and-T run, so "T and A rich" alone is not enough: the start sign also has to
 * sit before the gene, and it is the long one.
 *
 * The top strand is drawn 5-prime at the left, so it is the coding strand: the
 * copy matches it letter for letter with U for T. The bottom strand is its exact
 * complement, drawn 3-prime at the left, so it is the template: read right to
 * left, from 3-prime to 5-prime, and the copy comes out 5-prime to 3-prime.
 * That is why "which strand does the copyist read" has exactly one answer.
 */
import {
  rr, ellipse, blob, pill, font, darken, lighten, mix, alpha, mulberry32, drawCard, sparkle,
} from '../shared/StoryKit.js';
import { drawBaseToken, drawEmptyToken, baseCol, partnerOf, bondsOf } from '../L04-08-03/ChargaffKit.js';

export { drawBaseToken, drawEmptyToken, baseCol, partnerOf, bondsOf };

// -- The tape ---------------------------------------------------------------------

/** The story's start sign: a short TATA-box-like run of T and A. */
export const START_SIGNS = ['TATAAA', 'TATATA', 'TATAAG'];

/**
 * Three genes. `slip` is the column of the one wrong letter the copyist writes
 * in that gene, and `wrong` is what it writes there instead. Both are fixed, so
 * every learner gets the same three slips to find and the same three answers.
 */
export const GENES = [
  { name: 'gene 1', up: 'GCAT', body: 'ATGCATTG', slip: 5, wrong: 'C' },
  { name: 'gene 2', up: 'AACG', body: 'GGACCAAT', slip: 7, wrong: 'G' },
  { name: 'gene 3', up: 'TTGC', body: 'CCATTGCA', slip: 2, wrong: 'G' },
];

/** The copyist's real speed, the slide's number, and the speed we watch. */
export const SIM_RATE = 50;     // letters a second, the cell's own copyist
export const SHOWN_RATE = 5;    // what the learner watches: 10x slower, said on the Lens card
export const RACE_LETTERS = 150;

/** Where everything sits, in the 680x520 design space. */
export const LAY = {
  card: { x: 20, y: 112, w: 640, h: 200 },
  x0: 70, step: 30, n: 18,
  up: [0, 4], start: [4, 10], body: [10, 18],
  yTag: 134, yTop: 190, yBot: 248,
  band: { y0: 150, y1: 282 },
  yArrow: 298,
  endMarkX: 602, endLabelX: 646, startLabelX: 38,
  laneY: 80, copyR: 30,
  mCard: { x: 20, y: 324, w: 640, h: 88 },
  yMrna: 382, yMrnaTag: 346,
};

/** The x of tape column i (0-3 upstream, 4-9 the start sign, 10-17 the body). */
export function colX(i) { return LAY.x0 + i * LAY.step; }
/**
 * The drawn x of tape column i. Flipped, the same stretch is read right to left,
 * because a gene further along the tape can face the other way and use the other
 * strand as its template.
 */
export function fx(i, flip) { return colX(flip ? LAY.n - 1 - i : i); }
/** The x of copy letter i: x-aligned with its own DNA column, so they can be compared. */
/** Flipped, the body sits at the left, so the strip is written right to left. */
export function mrnaX(i, flip = false) {
  return flip ? colX(LAY.n - 1 - LAY.body[0] - i) : colX(LAY.body[0] + i);
}

export function geneOf(i) { return GENES[Math.max(0, Math.min(GENES.length - 1, i | 0))]; }

/** The whole tape column by column: upstream, then the start sign, then the body. */
export function topOf(g, i = 0) {
  return g.up + START_SIGNS[i % START_SIGNS.length] + g.body;
}
/** The strand the copyist reads: the exact complement, drawn in the same left-to-right order. */
export function bottomOf(strand) { return strand.split('').map((b) => partnerOf(b)).join(''); }
/**
 * What the copy says. Read left to right the template is the bottom strand, so
 * the copy is the top strand's body with U for T. Flipped, the template is the
 * top strand read right to left, so the copy is its complement backwards: a
 * different message, because the other strand carries different letters.
 */
export function goodCopy(g, flip = false) {
  const s = flip ? g.body.split('').reverse().map((b) => partnerOf(b)).join('') : g.body;
  return s.split('').map((b) => (b === 'T' ? 'U' : b)).join('');
}
/** The copy of gene gi, in whichever direction this gene is being read. */
export function copyFor(gi, flip = false) { return goodCopy(geneOf(gi), flip); }
/** What the copyist actually writes: one letter from `slip` replaced. */
export function writtenCopy(g) {
  const s = goodCopy(g).split('');
  s[g.slip] = g.wrong;
  return s.join('');
}
/** True when the copy's i-th letter is the one the copyist got wrong. */
export function slipAt(g, i) { return i === g.slip; }

/** True when a tape column is inside the start sign. */
export function inStartSign(i) { return i >= LAY.up[1] && i < LAY.start[1]; }

// -- RNA colours ------------------------------------------------------------------

const RNA_KEY = { A: 's1', U: 's2', G: 's3', C: 's4', T: 's2' };
/** RNA letters get their own map; U shares T's colour, because U replaces T. */
export function rnaCol(c, ch) { return c[RNA_KEY[ch]] ?? c.s1; }

/**
 * One RNA letter: cushion shade, body, highlight, and the letter on a plate of
 * its own colour, so the draw check can see the letter's container.
 */
export function drawRnaToken(ctx, c, ch, x, y, r, o = {}) {
  const col = rnaCol(c, ch);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  if (!o.bare) {
    ellipse(ctx, x - r * 0.32, y - r * 0.42, r * 0.28, r * 0.16, -0.5);
    ctx.fillStyle = lighten(col, 0.6); ctx.fill();
    const pw = Math.max(24, r * 2.2);
    rr(ctx, x - pw / 2, y - pw / 2, pw, pw, pw / 2);
    ctx.fillStyle = o.worn ? mix(col, c.bgSurface, 0.25) : col;
    ctx.fill();
    ctx.fillStyle = darken(col, 0.72);
    ctx.font = font(c, 800, Math.max(14, Math.round(r * 0.95)), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch, x, y + 1);
  }
  if (o.ring) {
    ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = o.ring; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
}

/** The copy as a strip of letters under the tape. shown: how many are written. */
export function drawCopyStrip(ctx, c, letters, y, o = {}) {
  const r = o.r ?? 11;
  const shown = o.shown ?? letters.length;
  for (let i = 0; i < letters.length; i++) {
    const x = mrnaX(i, o.flip);
    if (i >= shown) { drawEmptyToken(ctx, c, x, y, r, c.labelMuted); continue; }
    drawRnaToken(ctx, c, letters[i], x, y, r, {
      ring: o.ringAt === i ? (o.ringCol ?? c.warning) : null,
      worn: !!o.worn && o.worn.includes(i),
    });
  }
}

/** A tick or a cross in its own disc, drawn as strokes so no font glyph is needed. */
export function mark(ctx, c, x, y, ok, r = 11) {
  const col = ok ? c.good : c.bad;
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.save();
  ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.42, y + r * 0.02); ctx.lineTo(x - r * 0.1, y + r * 0.34);
    ctx.lineTo(x + r * 0.46, y - r * 0.34);
  } else {
    ctx.moveTo(x - r * 0.34, y - r * 0.34); ctx.lineTo(x + r * 0.34, y + r * 0.34);
    ctx.moveTo(x + r * 0.34, y - r * 0.34); ctx.lineTo(x - r * 0.34, y + r * 0.34);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * The third state, for a copy that is real letters off a real gene but not a whole
 * recipe: a warning disc carrying three dots, so green stays the workshop's own
 * "this one I can use". Drawn as arcs, so no font glyph is needed.
 */
export function markFragment(ctx, c, x, y, r = 11) {
  const col = c.warning;
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.save();
  ctx.fillStyle = c.bgDeep;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.arc(x + i * r * 0.4, y, Math.max(1.6, r * 0.15), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// -- The tape ---------------------------------------------------------------------

/** A strand end: 5 or 3 with a prime, on a small plate of its own. */
export function endLabel(ctx, c, x, y, text) {
  ctx.save();
  ctx.font = font(c, 800, 15);
  const w = ctx.measureText(text).width + 16;
  rr(ctx, x - w / 2, y - 12, w, 24, 8);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.2);
  ctx.fill();
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

/** A direction arrow drawn as a filled shape, so no fat stroke is needed. dir: 1 right, -1 left. */
export function arrow(ctx, col, x0, x1, y, w = 4, dir = 1) {
  const hx = dir > 0 ? x1 : x0;
  const tx = dir > 0 ? x0 : x1;
  ctx.beginPath();
  ctx.moveTo(tx, y - w / 2); ctx.lineTo(hx - dir * 13, y - w / 2); ctx.lineTo(hx - dir * 13, y - 12);
  ctx.lineTo(hx, y); ctx.lineTo(hx - dir * 13, y + 12); ctx.lineTo(hx - dir * 13, y + w / 2);
  ctx.lineTo(tx, y + w / 2); ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
}

/** The flag at the end of the gene, where the copyist lets go. */
export function drawEndFlag(ctx, c, x, y, col) {
  ctx.save();
  rr(ctx, x - 3, y - 18, 6, 38, 3);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  rr(ctx, x - 3, y - 20, 6, 38, 3);
  ctx.fillStyle = col; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 3, y - 19); ctx.lineTo(x + 19, y - 12); ctx.lineTo(x + 3, y - 5);
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.restore();
}

/**
 * A row of DNA letters with the backbone drawn through them. `skip(i)` leaves that
 * column out and draws the dashed empty circle in its place instead, so a start
 * sign that has been lifted out reads as absent rather than as unfilled paint.
 */
export function drawLetters(ctx, c, letters, y, r, flip = false, skip = null) {
  const x0 = fx(0, flip), x1 = fx(letters.length - 1, flip);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 - r - 10, y); ctx.lineTo(x1 + r + 10, y);
  ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.7);
  ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < letters.length; i++) {
    if (skip && skip(i)) { drawEmptyToken(ctx, c, fx(i, flip), y, r, c.labelMuted); continue; }
    drawBaseToken(ctx, c, letters[i], fx(i, flip), y, r, 0, {});
  }
}

/**
 * One gene's stretch of tape: two rows of letters joined by rungs.
 * o: {
 *   gi      gene index
 *   flip    read right to left: this gene uses the other strand as its template
 *   marked  the start sign has been found and is lit
 *   pick    -1 none, 0 the top strand, 1 the bottom strand
 *   gap     true: the start sign has been lifted out, drawn as a dashed empty
 *           slot with empty circles where its six columns of letters were
 *   bubble  x of the opened bubble under the copyist, or -1
 *   arrow   draw the copyist's direction of travel under the tape
 *   flag    colour of the end-of-gene flag
 * }
 */
export function drawTape(ctx, c, gi, o = {}) {
  const g = geneOf(gi);
  const top = topOf(g, gi);
  const bot = bottomOf(top);
  const flip = !!o.flip;
  const k = o.card ?? LAY.card;
  drawCard(ctx, c, k.x, k.y, k.w, k.h);

  // the start-sign band, behind the six promoter columns
  const bx0 = Math.min(fx(LAY.start[0], flip), fx(LAY.start[1] - 1, flip)) - 15;
  const bx1 = Math.max(fx(LAY.start[0], flip), fx(LAY.start[1] - 1, flip)) + 15;
  const bw = bx1 - bx0;
  const bh = LAY.band.y1 - LAY.band.y0;
  if (o.gap) {
    ctx.save();
    rr(ctx, bx0, LAY.band.y0, bw, bh, 10);
    ctx.strokeStyle = alpha(c.labelMuted, 0.75); ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]); ctx.stroke();
    ctx.restore();
  } else {
    rr(ctx, bx0, LAY.band.y0 + 4, bw, bh, 10);
    ctx.fillStyle = darken(mix(c.bgSurface, c.accent, 0.3), 0.35); ctx.fill();
    rr(ctx, bx0, LAY.band.y0, bw, bh, 10);
    ctx.fillStyle = mix(c.bgSurface, c.accent, o.marked ? 0.34 : 0.13); ctx.fill();
  }

  // the strand the learner picked, lit behind the row
  if (o.pick === 0 || o.pick === 1) {
    const y = o.pick === 0 ? LAY.yTop : LAY.yBot;
    rr(ctx, k.x + 8, y - 19, k.w - 16, 38, 9);
    ctx.fillStyle = mix(c.bgSurface, c.accent, 0.26); ctx.fill();
  }
  if (o.bubble >= 0) drawBubble(ctx, c, o.bubble);

  // A start sign that has been lifted out is drawn as nothing at all: no rung, no
  // letters, only the dashed empty circles. The whole argument of the what-if is
  // that the sign is absent, so the drawing must not show TATAAA inside a box
  // labelled "nothing here to grip". Same shorthand as the labelled scene's panels.
  const gone = o.gap ? inStartSign : null;
  for (let i = 0; i < top.length; i++) {
    if (gone && gone(i)) continue;
    ctx.beginPath();
    ctx.moveTo(fx(i, flip), LAY.yTop + 20); ctx.lineTo(fx(i, flip), LAY.yBot - 20);
    ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.5);
    ctx.lineWidth = 3;
    ctx.stroke();
    if (!inStartSign(i)) continue;
    const nb = bondsOf(top[i]);
    for (let b = 0; b < nb; b++) {
      ctx.beginPath();
      ctx.arc(fx(i, flip) + (b - (nb - 1) / 2) * 7, (LAY.yTop + LAY.yBot) / 2, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = c.warning; ctx.fill();
    }
  }

  drawLetters(ctx, c, top, LAY.yTop, 11, flip, gone);
  drawLetters(ctx, c, bot, LAY.yBot, 11, flip, gone);

  // the ends, so the antiparallel rule can be read straight off the picture
  endLabel(ctx, c, LAY.startLabelX, LAY.yTop, "5'");
  endLabel(ctx, c, LAY.endLabelX, LAY.yTop, "3'");
  endLabel(ctx, c, LAY.startLabelX, LAY.yBot, "3'");
  endLabel(ctx, c, LAY.endLabelX, LAY.yBot, "5'");
  drawEndFlag(ctx, c, flip ? colX(0) - 10 : LAY.endMarkX, (LAY.yTop + LAY.yBot) / 2, o.flag ?? c.warning);

  if (o.arrow) {
    arrow(ctx, mix(c.bgSurface, c.accent, 0.8), flip ? 636 : 44, flip ? 44 : 636, LAY.yArrow, 4, flip ? -1 : 1);
    pill(ctx, c, o.arrowLabel ?? 'the copyist moves this way', 340, LAY.yArrow, {
      bg: c.bgSurface, ink: c.label, size: 14,
    });
  }
}

/** The strands pried apart under the copyist, where the copy is being made. */
export function drawBubble(ctx, c, x) {
  const yTop = LAY.yTop, yBot = LAY.yBot, lift = 20, half = 52;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - half, yTop);
  ctx.quadraticCurveTo(x, yTop - lift * 2.1, x + half, yTop);
  ctx.lineTo(x + half, yBot);
  ctx.quadraticCurveTo(x, yBot + lift * 2.1, x - half, yBot);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.12); ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - half, yTop); ctx.quadraticCurveTo(x, yTop - lift * 2.1, x + half, yTop);
  ctx.moveTo(x - half, yBot); ctx.quadraticCurveTo(x, yBot + lift * 2.1, x + half, yBot);
  ctx.strokeStyle = mix(c.bgSurface, c.glass, 0.85); ctx.lineWidth = 3.5; ctx.stroke();
  ctx.restore();
}

/** Which tape column a tap at p is on, or -1. */
export function colAt(p) {
  const i = Math.round((p.x - LAY.x0) / LAY.step);
  if (i < 0 || i >= LAY.n) return -1;
  return Math.abs(p.x - colX(i)) <= LAY.step * 0.5 ? i : -1;
}
/** Which strand row a tap at p is on: 0 top, 1 bottom, -1 miss. */
export function rowAt(p) {
  if (p.x < LAY.startLabelX || p.x > LAY.endLabelX) return -1;
  if (Math.abs(p.y - LAY.yTop) < 24) return 0;
  if (Math.abs(p.y - LAY.yBot) < 24) return 1;
  return -1;
}
/** Which copy letter a tap at p is on, or -1. */
export function mrnaAt(p, flip = false) {
  if (p.y < LAY.yMrna - 22 || p.y > LAY.yMrna + 22) return -1;
  const j = Math.round((p.x - colX(0)) / LAY.step);
  const i = flip ? LAY.n - 1 - LAY.body[0] - j : j - LAY.body[0];
  return i >= 0 && i < LAY.body[1] - LAY.body[0] ? i : -1;
}

// -- The copyist ---------------------------------------------------------------------

/**
 * The copyist as a little cart with a wheel under it: cushion, body, highlight,
 * a lamp that lights while it writes, grip pads that squeeze the start sign, big
 * eyes and a mouth. o: { spin, working 0..1, grip 0..1, mood, alpha, scale, col }
 */
export function drawCopyist(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s5;
  const work = o.working ?? 0;
  const grip = o.grip ?? 0;
  const sq = o.scale ?? 1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (sq !== 1) { ctx.translate(x, y); ctx.scale(sq, sq); ctx.translate(-x, -y); }

  // the wheels it rides on
  const wy = y + r * 0.92, wr = r * 0.32;
  for (const s of [-1, 1]) {
    const cx = x + s * r * 0.56;
    ctx.beginPath(); ctx.arc(cx, wy, wr, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.labelMuted, 0.5); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, wy - 2, wr - 2, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.45); ctx.fill();
    ctx.save();
    ctx.translate(cx, wy - 2);
    ctx.rotate(o.spin ?? t * 0.9);
    ctx.strokeStyle = darken(c.labelMuted, 0.25); ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(a) * (wr - 4), -Math.sin(a) * (wr - 4));
      ctx.lineTo(Math.cos(a) * (wr - 4), Math.sin(a) * (wr - 4));
      ctx.stroke();
    }
    ctx.restore();
  }

  // the arm reaching down to the tape, and the two grip pads
  ctx.beginPath();
  ctx.moveTo(x - r * 0.34, y + r * 0.58);
  ctx.lineTo(x - r * 0.22, y + r * 1.12);
  ctx.lineTo(x + r * 0.22, y + r * 1.12);
  ctx.lineTo(x + r * 0.34, y + r * 0.58);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.28); ctx.fill();
  const gap = r * 0.3 * (1 - grip);
  for (const s of [-1, 1]) {
    rr(ctx, x + s * gap - r * 0.12, y + r * 0.96, r * 0.24, r * 0.34, 5);
    ctx.fillStyle = mix(col, c.bgDeep, 0.4); ctx.fill();
  }

  // body
  blob(ctx, x, y + 3, r, r * 0.94, 6, 0.05, t * 1.2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 6, 0.05, t * 1.2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.44, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();

  // the lamp on top: dark when idle, lit while it writes
  ctx.beginPath(); ctx.moveTo(x, y - r * 0.56); ctx.lineTo(x, y - r * 0.76);
  ctx.strokeStyle = darken(col, 0.2); ctx.lineWidth = 3; ctx.stroke();
  sparkle(ctx, x, y - r * 0.86, r * (0.19 + 0.07 * work), work > 0.05 ? c.warning : mix(col, c.bgDeep, 0.45));

  // face
  const blink = Math.sin(t * 1.2 + x * 0.03) > 0.965 ? 0.18 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.33, y - r * 0.06, r * 0.19, r * 0.22 * blink);
    ctx.fillStyle = lighten(col, 0.92); ctx.fill();
    ellipse(ctx, x + s * r * 0.33 + r * 0.05, y - r * 0.04, r * 0.1, r * 0.12 * blink);
    ctx.fillStyle = darken(col, 0.8); ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = darken(col, 0.7); ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (work > 0.05) {
    ellipse(ctx, x, y + r * 0.3, r * 0.15, r * 0.13);
    ctx.stroke();
  } else if (o.mood === 'sad') {
    ctx.beginPath(); ctx.arc(x, y + r * 0.5, r * 0.2, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(x, y + r * 0.24, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

// -- The promoterless what-if --------------------------------------------------------

/** mRNA-shaped rubbish: random letters off the seed. */
export function junkLetters(seed, n = 5) {
  const rnd = mulberry32(seed);
  const bag = 'AUGCAUGCAU';
  let s = '';
  for (let i = 0; i < n; i++) s += bag[Math.floor(rnd() * bag.length)];
  return s;
}

/**
 * The tape with and without its start signs. Signs kept: the copyist lands on
 * each of the three genes and writes the right copy. Signs removed: it lands at
 * random on a random strand and writes rubbish, and exactly one of its eight
 * landings stumbles inside the gene and writes four letters of that gene's own
 * mRNA. Those four letters are real, and they are still not a recipe: there is
 * no start codon and no reading frame in them, so the workshop cannot use them.
 * One seed either way, so only the signs differ between the two worlds.
 *
 * `real` is "these letters are off a real gene". `usable` is "the workshop can
 * build from this". Only the three copies made with the signs in place are both.
 */
export class SignTape {
  constructor(seed = 5) { this.seed = seed; this.reset('kept'); }

  reset(signs) {
    this.signs = signs;
    this.made = [];
    this.madeAt = -1;      // the landing being written right now
    this.madeN = 0;        // its letters written so far
    this.wait = 0.7;
    this.done = false;
    this.busy = false;
    this._plan();
    return this;
  }

  _plan() {
    const rnd = mulberry32(this.seed);
    this.plan = [];
    if (this.signs === 'kept') {
      for (let g = 0; g < GENES.length; g++) {
        this.plan.push({ x: colX(LAY.start[0] + 2), letters: goodCopy(geneOf(g)), real: true, usable: true });
      }
      this.total = GENES.length;
    } else {
      for (let i = 0; i < 8; i++) {
        if (i === 3) {
          // The one lucky landing, fixed by the seed. It is read off the gene the
          // tape is actually showing, from the column it lands on, so the record
          // and the picture are the same four letters. `off` is 1..4: far enough in
          // that the four letters all fall inside the body, and never 0, so the
          // fragment never opens on AUG and the panel is not claiming a start
          // codon this lesson has not reached.
          const off = 1 + Math.floor(rnd() * 4);
          this.plan.push({
            x: colX(LAY.body[0] + off),
            letters: goodCopy(geneOf(0)).slice(off, off + 4),
            real: true, usable: false,
          });
        } else {
          this.plan.push({
            x: colX(1 + Math.floor(rnd() * (LAY.n - 3))),
            letters: junkLetters(this.seed * 31 + i * 7, 4 + Math.floor(rnd() * 3)),
            real: false, usable: false,
          });
        }
      }
      this.total = 8;
    }
  }

  /** The landing currently being written, or the last one made. */
  get live() { return this.madeAt >= 0 ? this.plan[this.madeAt] : null; }
  /** Copies that are real letters off a real gene, recipe or not. */
  get lucky() { return this.made.filter((m) => m.real).length; }
  /** Copies the workshop can actually build from. */
  get recipes() { return this.made.filter((m) => m.usable).length; }

  /** Advance; returns the index of a landing that just finished, or -1. */
  step(d) {
    this.busy = false;
    if (this.done) return -1;
    if (this.madeAt < 0) {
      this.wait -= d;
      if (this.wait > 0) return -1;
      if (this.made.length >= this.plan.length) { this.done = true; return -1; }
      this.madeAt = this.made.length;
      this.madeN = 0;
      this.busy = true;
      return -1;
    }
    this.busy = true;
    this.madeN += d * 9;
    const p = this.plan[this.madeAt];
    if (this.madeN < p.letters.length) return -1;
    this.made.push(p);
    this.madeAt = -1;
    this.wait = 0.25;
    return this.made.length - 1;
  }
}

/** A made protein: a tidy squiggle for a real gene, a knot for noise. */
export function drawProtein(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s5;
  const knot = !!o.junk;
  const ph = o.phase ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.pop != null && o.pop < 1) {
    const k = 0.4 + 0.6 * o.pop;
    ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pts = [];
  const n = knot ? 26 : 10;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    if (knot) {
      const a = u * Math.PI * 7.5 + ph;
      const rad = r * (0.42 + 0.36 * Math.sin(a * 1.4 + ph));
      pts.push([x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.84]);
    } else {
      pts.push([x - r + 2 * r * u, y + Math.sin(u * Math.PI * 2 + ph) * r * 0.32]);
    }
  }
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) (i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[0][0], pts[0][1]));
  ctx.strokeStyle = darken(col, 0.3); ctx.lineWidth = Math.max(3.5, r * (knot ? 0.34 : 0.5)); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, r * (knot ? 0.2 : 0.28)); ctx.stroke();
  if (!knot) {
    for (const p of pts) {
      ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(2.2, r * 0.22), 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.45); ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * The cell the workshop sits in, with whatever has piled up inside it.
 * o: {
 *   mute   0..1, how far the cytoplasm is mixed back into the surface. Raised
 *          when the cell is full of rubbish, so the disc reads as a container and
 *          not as a healthy green cell: green is this course's "good" colour.
 *   allJunk  true in the promoterless world, where not one of the copies is a
 *          recipe. Every protein inside is then a knot, the lucky fragment
 *          included, because four real letters are still not something to build.
 * }
 */
export function drawCell(ctx, c, x, y, r, t, made, clock = 0, o = {}) {
  const n = made.length;
  const mute = o.mute ?? 0.62;
  const fill = mix(c.s3, c.bgSurface, mute);
  ctx.save();
  blob(ctx, x, y + 5, r, r * 0.92, 8, 0.035, 1.1);
  ctx.fillStyle = darken(fill, 0.5); ctx.fill();
  blob(ctx, x, y, r, r * 0.92, 8, 0.035, 1.1);
  ctx.fillStyle = fill; ctx.fill();
  // The rim is muted less than the fill, so the disc keeps a defined edge against
  // the wall however far the cytoplasm is taken back towards the surface.
  ctx.strokeStyle = alpha(mix(c.s3, c.bgSurface, mute * 0.55), 0.95);
  ctx.lineWidth = 3; ctx.stroke();
  // the nucleus, out of the way in one corner
  ctx.beginPath(); ctx.arc(x - r * 0.58, y - r * 0.55, r * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.s5, c.bgSurface, 0.4); ctx.fill();
  ellipse(ctx, x - r * 0.63, y - r * 0.62, r * 0.06, r * 0.04, -0.5);
  ctx.fillStyle = lighten(c.s5, 0.5); ctx.fill();
  for (let i = 0; i < n; i++) {
    const spread = n > 4;
    const a = (i / Math.max(1, n)) * Math.PI * 2 + 0.7;
    const rad = r * (spread ? 0.5 : 0.26);
    const usable = o.allJunk ? false : made[i].real;
    drawProtein(ctx, c, x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.88, r * (spread ? 0.16 : 0.24), t, {
      junk: !usable, col: usable ? c.good : c.bad, phase: i * 1.3,
      pop: made[i].born == null ? 1 : Math.max(0, Math.min(1, (clock - made[i].born) / 0.35)),
    });
  }
  ellipse(ctx, x - r * 0.3, y - r * 0.54, r * 0.24, r * 0.12, -0.5);
  ctx.fillStyle = alpha(c.label, 0.25); ctx.fill();
  ctx.restore();
}
