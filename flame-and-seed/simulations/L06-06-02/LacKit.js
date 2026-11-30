/**
 * LacKit - the Flame and Seed's shared model and drawing for L06-06-02
 * "The lac switch": a stretch of bacterial DNA with a promoter, a short switch
 * site just past it and three genes in a row; the copyist that lands on the
 * promoter and moves along the genes; the two-pocket repressor the lesson built
 * in the feedback factory (Book V.4 allostery); lactose drifting in the bath,
 * and the allolactose a little of it is rearranged into docking in the second
 * pocket; the cutters a message makes, and the coins they cost.
 *
 * Props reused, not redrawn (S10.4): the copyist and the base tokens from
 * L06-02-02/TranscribeKit.js (the tape and its copyist are the same ones the
 * learner met in Book VI.2), the enzyme character with its two pockets from
 * L05-04-05/FeedbackKit.js (the cutters ARE enzymes from Book V.4), and
 * drawCoin from shared/HillKit.js (the coin counter from Book IV.6).
 *
 * The repressor itself is drawn here rather than borrowed: in the feedback
 * factory the allosteric pocket and the active site face opposite ways along a
 * row of enzymes, and here the same protein has to stand over the tape and
 * clamp it from underneath, so the grip and the lactose pocket need their own
 * drawing. Its look, colours and face are the factory's.
 *
 * The tape, read left to right: two letters of upstream, a four-letter TATA
 * promoter, a two-letter switch site, then the three genes of four letters each
 * - the lac operon's genes are of very different real sizes, so the three blocks
 * are equal here only so all three can be read. The top strand is the coding
 * strand, so the message is its gene bodies with U for T, exactly as in L06-02-02.
 * The second pocket is a plain notch and the switch site a plain short site;
 * nothing here shows the real bases, and the Lens card says so.
 *
 * Not a scene: nothing in this file extends StoryScene.
 */
import {
  rr, ellipse, blob, pill, font, mix, alpha, darken, lighten,
  mulberry32, outBack, drawWall, drawCard,
} from '../shared/StoryKit.js';
import { drawCopyist, drawRnaToken, drawEmptyToken, mark, arrow } from '../L06-02-02/TranscribeKit.js';
import { drawBaseToken, baseCol, partnerOf, bondsOf } from '../L04-08-03/ChargaffKit.js';
import { drawEnzyme } from '../L05-04-05/FeedbackKit.js';
import { drawCoin } from '../shared/HillKit.js';

export { drawCopyist, drawRnaToken, drawEmptyToken, mark, arrow, drawBaseToken, baseCol, partnerOf, bondsOf, drawEnzyme, drawCoin };

// -- the numbers ----------------------------------------------------------------

/**
 * The scene's own numbers. The copyist writes at 5 letters a second, the rate
 * the learner already watched in L06-02-02, so a whole 12-letter message takes
 * 2.4 s. One run of the bath is 8 s and fits two messages: six cutters, six
 * coins. One coin buys one cutter, which is the economy the whole lesson turns
 * on, and it is written on the read-out card.
 */
export const RUN = {
  LEAD: 0.45,       // s the copyist takes to land on the promoter
  RATE: 5,          // letters a second, the watched copyist's rate
  MSG: 12,          // letters in one message: three genes, four each
  GAP: 0.7,         // s between messages
  SPAN: 8,          // s one run of the bath lasts
  CUTTERS: 3,       // cutters one message makes, one per gene
  COIN: 1,          // coins one cutter costs
  FLY: 0.7,         // s the repressor takes to fly from the bin to the site
  POUR: 1.1,        // s the lactose takes to pour into the bath
  DRAIN: 0.9,       // s the lactose takes to drain out again
  DOCK: 0.9,        // s a lactose molecule takes to find the second pocket
  FILL: 0.5,        // s for the second pocket to fill and empty
  GRIP: 0.45,       // s for the grip on the site to open and close
  MOLES: 8,         // lactose molecules a full bath shows
};
/** px/s the copyist travels. It writes 5 letters a second, 27 px apart. */
const COPY_SPEED = 300;

// -- the tape ------------------------------------------------------------------

const UPSTREAM = 'GC';
const PROMOTER = 'TATA';       // the bacterial -10 box, TATAAT, shortened
const SITE = 'GA';
/** The three gene bodies, four letters each: the message is these with U for T. */
export const GENE_BODIES = ['AATG', 'CTTG', 'GTCA'];
/** The three genes and the colour key each is drawn in. */
export const GENES = [
  { name: 'gene 1', col: 's1' },
  { name: 'gene 2', col: 's7' },
  { name: 'gene 3', col: 's8' },
];
export const TOP = UPSTREAM + PROMOTER + SITE + GENE_BODIES.join('');
export const BOTTOM = TOP.split('').map((b) => partnerOf(b)).join('');
/** The one message: the three gene bodies, U for T. */
export const MESSAGE = GENE_BODIES.join('').split('').map((b) => (b === 'T' ? 'U' : b)).join('');

export const LAY = {
  chipY: 26,
  dish: { x: 16, y: 56, w: 648, h: 320 },
  bin: { x: 30, y: 68, w: 78, h: 66 },
  lane: { x0: 124, x1: 652, y0: 70, y1: 114 },
  copyY: 146, copyR: 28,
  tagY: 192,
  band: { y0: 210, y1: 312 },
  yTop: 240, yBot: 288, baseR: 10,
  x0: 84, step: 27, n: 20,
  geneTagY: 326,
  msgY: 354, msgR: 10,
  cardA: { x: 16, y: 386, w: 336, h: 124 },
  cardB: { x: 360, y: 386, w: 304, h: 124 },
  molR: 9,
};

/** Tape column ranges, in letters. */
export const COL = { up: [0, 2], pro: [2, 6], site: [6, 8], g1: [8, 12], g2: [12, 16], g3: [16, 20] };
const GENE_COLS = [COL.g1, COL.g2, COL.g3];

/** The x of tape column i (0-19). */
export function colX(i) { return LAY.x0 + LAY.step * i; }
/** The centre x of a column range [a, b). */
export function colMid([a, b]) { return (colX(a) + colX(b - 1)) / 2; }

export const PROMOTER_X = colMid(COL.pro);
export const SITE_X = colMid(COL.site);
export const REP = { x: SITE_X, y: 264, r: 34 };
/** Where message letter i (0-11) is written, x-aligned with its own gene column. */
export function msgX(i) { return colX(COL.g1[0] + i); }

// -- maths ---------------------------------------------------------------------

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
/** Move v toward target at 1/tau per second, landing exactly on it. */
function approach(v, target, d, tau) {
  const s = d / tau;
  if (v < target) return Math.min(target, v + s);
  if (v > target) return Math.max(target, v - s);
  return v;
}
/** Travel toward target at up to `speed` units a second, landing exactly on it. */
function glide(v, target, d, speed) {
  const step = speed * d;
  if (v < target) return Math.min(target, v + step);
  if (v > target) return Math.max(target, v - step);
  return v;
}
export { clamp, approach, glide };

// -- the bath: the warm wall, the dish, the bin ------------------------------------

/** Warm wall, the glass dish the bath sits in, and the bin the repressor waits in. */
export function drawBath(ctx, c) {
  drawWall(ctx, c);
  const d = LAY.dish;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(d.x, d.y + 6, d.w, d.h, 46);
  ctx.fillStyle = darken(c.s3, 0.62);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(d.x, d.y, d.w, d.h, 46);
  ctx.fillStyle = mix(c.bgSurface, c.s3, 0.24);
  ctx.fill();
  ctx.strokeStyle = alpha(c.s3, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, d.x + 92, d.y + 26, 54, 12, -0.12);
  ctx.fillStyle = alpha(c.label, 0.1);
  ctx.fill();
  // the dish sits on something: a soft shadow and a few drifting specks of cytoplasm
  ellipse(ctx, d.x + d.w / 2, d.y + d.h + 8, d.w * 0.42, 11);
  ctx.fillStyle = alpha(c.bgDeep, 0.5);
  ctx.fill();
  for (let i = 0; i < 16; i++) {
    const px = d.x + 26 + ((i * 173) % (d.w - 52));
    const py = d.y + 16 + ((i * 97) % (d.h - 32));
    ctx.beginPath();
    ctx.arc(px, py, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s3, 0.22);
    ctx.fill();
  }

  const b = LAY.bin;
  rr(ctx, b.x, b.y + 4, b.w, b.h, 9);
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 9);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.2);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.5);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.restore();
  pill(ctx, c, 'the bin', b.x + b.w / 2, b.y + b.h + 15, { bg: c.bgSurface, ink: c.label, size: 14 });
}

/** A tag on the dish's own rim, for the beat that names the bath. */
export function drawBathTag(ctx, c, text, col, ink) {
  pill(ctx, c, text, LAY.dish.x + LAY.dish.w - 16, LAY.dish.y + 20, {
    bg: col, ink: ink ?? c.label, size: 14, align: 'right',
  });
}

// -- the tape --------------------------------------------------------------------

/** A soft band behind a column range, so a part of the tape can be picked out. */
function band(ctx, c, a, b, col, k) {
  const x0 = colX(a) - 13, x1 = colX(b - 1) + 13;
  rr(ctx, x0, LAY.band.y0 + 4, x1 - x0, LAY.band.y1 - LAY.band.y0, 10);
  ctx.fillStyle = darken(mix(c.bgSurface, col, k * 0.8), 0.4);
  ctx.fill();
  rr(ctx, x0, LAY.band.y0, x1 - x0, LAY.band.y1 - LAY.band.y0, 10);
  ctx.fillStyle = mix(c.bgSurface, col, k);
  ctx.fill();
}

/**
 * The whole tape: promoter band, switch-site band, the three gene blocks, the
 * rungs, both strands and the part tags. o:
 *   tags   draw the promoter / switch site / gene name chips
 *   genes  draw the three gene blocks (false leaves the site bare)
 *   marked the promoter is lit
 *   dim    fade the whole tape back, for a beat about something else
 */
export function drawTape(ctx, c, o = {}) {
  ctx.save();
  if (o.dim) ctx.globalAlpha *= 1 - o.dim;
  if (o.genes !== false) GENE_COLS.forEach((g, i) => band(ctx, c, g[0], g[1], c[GENES[i].col], 0.3));
  band(ctx, c, COL.site[0], COL.site[1], c.s4, 0.34);
  band(ctx, c, COL.pro[0], COL.pro[1], c.accent, o.marked ? 0.34 : 0.18);

  for (let i = 0; i < TOP.length; i++) {
    const x = colX(i);
    ctx.beginPath();
    ctx.moveTo(x, LAY.yTop + 18);
    ctx.lineTo(x, LAY.yBot - 18);
    ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.5);
    ctx.lineWidth = 3;
    ctx.stroke();
    if (i < COL.pro[0] || i >= COL.pro[1]) continue;
    const nb = bondsOf(TOP[i]);
    for (let b = 0; b < nb; b++) {
      ctx.beginPath();
      ctx.arc(x + (b - (nb - 1) / 2) * 7, (LAY.yTop + LAY.yBot) / 2, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
    }
  }
  for (let i = 0; i < TOP.length; i++) {
    drawBaseToken(ctx, c, TOP[i], colX(i), LAY.yTop, LAY.baseR, 0, {});
    drawBaseToken(ctx, c, BOTTOM[i], colX(i), LAY.yBot, LAY.baseR, 0, {});
  }
  ctx.restore();

  if (!o.tags) return;
  // the two tags sit shoulder to shoulder (the promoter and the site are
  // neighbours on the tape), so the promoter one is nudged left of its band
  pill(ctx, c, 'promoter', PROMOTER_X - 15, LAY.tagY, { bg: c.accent, size: 14 });
  pill(ctx, c, 'the site', SITE_X, LAY.tagY, { bg: c.s4, size: 14 });
  if (o.genes === false) return;
  GENE_COLS.forEach((g, i) => {
    pill(ctx, c, GENES[i].name, colMid(g), LAY.geneTagY, { bg: c[GENES[i].col], size: 14 });
  });
}

/** The message strip under the tape: written letters, then empty rings. */
export function drawMessage(ctx, c, n) {
  for (let i = 0; i < MESSAGE.length; i++) {
    const x = msgX(i);
    if (i < Math.floor(n)) drawRnaToken(ctx, c, MESSAGE[i], x, LAY.msgY, LAY.msgR, {});
    else drawEmptyToken(ctx, c, x, LAY.msgY, LAY.msgR, c.labelMuted);
  }
}

/** A dashed leader from the copyist down to the letter it is writing. */
export function drawWriteLink(ctx, c, cx, i) {
  if (i < 0) return;
  ctx.save();
  ctx.strokeStyle = alpha(c.s5, 0.7);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 7]);
  ctx.beginPath();
  ctx.moveTo(cx, LAY.copyY + LAY.copyR * 1.1);
  ctx.quadraticCurveTo(cx, (LAY.copyY + LAY.msgY) / 2, msgX(i), LAY.msgY - 18);
  ctx.stroke();
  ctx.restore();
}

// -- the two-pocket repressor ------------------------------------------------------

/** A socket bitten out of a body's rim, in the feedback factory's colours. */
function socket(ctx, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.68);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.82);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r + 1, 2.4, 3.9);
  ctx.strokeStyle = lighten(col, 0.4);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** A riveted plate over a pocket: a second pocket that cannot take lactose. */
function plate(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.labelMuted, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.75);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
}

/**
 * The repressor. Two pockets: the DNA grip, two pads that clamp the switch
 * site from above and below, and the allosteric notch on its upper left where
 * the inducer docks. The whole protein rises off the tape as the fold bends.
 * o:
 *   bend   0..1  how far the fold has been bent by the fit
 *   grip   0..1  how hard the DNA grip is closed
 *   docked 0..1  how far the lactose has come into the notch
 *   broken true  the notch is plated over and cannot take lactose
 *   hit    0..1  a lactose that bumped the plated pocket and bounced off
 *   mood   'hold' | 'strain' | 'happy' | 'x' | 'flat'
 *   pop    0..1  landing pop
 *   spin   turn the whole protein, for the throw from the bin
 */
export function drawRepressor(ctx, c, x, y, r, t, o = {}) {
  const bend = clamp(o.bend ?? 0, 0, 1);
  const grip = clamp(o.grip ?? 0, 0, 1);
  const col = o.col ?? c.s4;
  const pocketX = -r * 0.6, pocketY = -r * 0.64, pr = r * 0.3;
  const lift = bend * 17;
  const pop = o.pop == null ? 1 : clamp(o.pop, 0, 1);
  const k = 0.72 + 0.28 * pop;

  ctx.save();
  ctx.translate(x, y - lift);
  if (o.spin) ctx.rotate(o.spin);
  if (pop < 1) ctx.scale(k, k);

  ctx.save();
  ctx.rotate(-0.13 * bend);
  ctx.scale(1 - 0.08 * bend, 1 + 0.04 * bend);
  // cushion, body, highlight
  blob(ctx, 0, 5, r, r * 0.92, 9, 0.05, 1.3);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, 0, 0, r, r * 0.92, 9, 0.05, 1.3);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.2, -r * 0.6, r * 0.32, r * 0.14, -0.15);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();

  socket(ctx, pocketX, pocketY, pr, col);
  if (o.broken) {
    plate(ctx, c, pocketX, pocketY, pr * 0.92);
  } else if ((o.docked ?? 0) > 0.02) {
    const u = o.docked;
    drawLactose(ctx, c, pocketX, pocketY, pr * 0.7 * (0.55 + 0.45 * u), { alpha: 0.3 + 0.7 * u });
  }

  // face
  const mood = o.mood ?? 'hold';
  const ex = r * 0.18, ey = -r * 0.2, er = r * 0.17;
  for (const s of [-1, 1]) {
    if (mood === 'strain') {          // eyes screwed up, as in the feedback factory
      ctx.beginPath();
      ctx.moveTo(s * r * 0.22 - ex, ey + er * 0.45);
      ctx.lineTo(s * r * 0.22 + ex, ey - er * 0.45);
      ctx.strokeStyle = darken(col, 0.72);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else if (mood === 'x') {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.22 - ex * 0.7, ey - er * 0.7);
      ctx.lineTo(s * r * 0.22 + ex * 0.7, ey + er * 0.7);
      ctx.moveTo(s * r * 0.22 + ex * 0.7, ey - er * 0.7);
      ctx.lineTo(s * r * 0.22 - ex * 0.7, ey + er * 0.7);
      ctx.strokeStyle = darken(col, 0.72);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, s * r * 0.22, ey, ex, er);
      ctx.fillStyle = lighten(col, 0.92);
      ctx.fill();
      ellipse(ctx, s * r * 0.22 + ex * 0.3, ey + er * 0.2, ex * 0.55, er * 0.6);
      ctx.fillStyle = darken(col, 0.78);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'flat' || mood === 'strain') {
    ctx.moveTo(-r * 0.12, r * 0.3);
    ctx.lineTo(r * 0.12, r * 0.3);
  } else if (mood === 'x') {
    ctx.arc(0, r * 0.24, r * 0.18, Math.PI, 0);
  } else if (mood === 'happy') {
    ctx.arc(0, r * 0.16, r * 0.22, 0.16 * Math.PI, 0.84 * Math.PI);
  } else {
    ctx.arc(0, r * 0.16, r * 0.2, 0.2 * Math.PI, 0.8 * Math.PI);
  }
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // the DNA grip, drawn over the body: two clamp bars on the strand rows that
  // splay open and fade as the fold lets go
  ctx.save();
  ctx.globalAlpha *= 0.1 + 0.9 * grip;
  for (const dy of [-24, 24]) {
    const px = (1 - grip) * 15;
    for (const s of [-1, 1]) {
      rr(ctx, s * px - 13, dy - 4, 26, 12, 5);
      ctx.fillStyle = darken(col, 0.5);
      ctx.fill();
      rr(ctx, s * px - 13, dy - 6, 26, 12, 5);
      ctx.fillStyle = mix(c.bgDeep, col, 0.35);
      ctx.fill();
      ellipse(ctx, s * px - 6, dy - 3, 5, 2.2, -0.3);
      ctx.fillStyle = lighten(col, 0.35);
      ctx.fill();
    }
  }
  ctx.restore();

  if (o.broken && o.hit > 0) {
    drawLactose(ctx, c, pocketX - 34 * o.hit, pocketY - 26 * o.hit, pr * 0.7, {
      alpha: 1 - o.hit * 0.5, spin: t * 7,
    });
  }
  ctx.restore();
}

/**
 * The roadblock the copyist cannot get past, drawn just short of the site while
 * the grip is shut: a bar with a cross, the picture the slide calls a blocked road.
 */
export function drawRoadblock(ctx, c) {
  const w = 18, h = 66, bx = REP.x - 52, by = REP.y - h / 2;
  rr(ctx, bx, by + 4, w, h, 5);
  ctx.fillStyle = darken(c.bad, 0.4);
  ctx.fill();
  rr(ctx, bx, by, w, h, 5);
  ctx.fillStyle = c.bad;
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx + 5, by + 22); ctx.lineTo(bx + w - 5, by + h - 22);
  ctx.moveTo(bx + w - 5, by + 22); ctx.lineTo(bx + 5, by + h - 22);
  ctx.stroke();
  ctx.restore();
}

// -- lactose ----------------------------------------------------------------------

/** One lactose molecule: two small rings joined, the way a sugar is drawn here. */
export function drawLactose(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.s6;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  if (o.spin) ctx.rotate(o.spin);
  ctx.beginPath();
  ctx.moveTo(-r * 0.1, r * 0.22);
  ctx.lineTo(r * 0.1, r * 0.22);
  ctx.strokeStyle = darken(col, 0.35);
  ctx.lineWidth = Math.max(2, r * 0.44);
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * r * 0.92, r * 0.22, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
  }
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * r * 0.92, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, s * r * 0.92 - r * 0.3, -r * 0.34, r * 0.28, r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  ctx.restore();
}

/** The lactose drifting along the top of the bath. */
export function drawMotes(ctx, c, run) {
  const n = run.moteCount;
  for (let i = 0; i < n; i++) {
    const m = run.dots[i];
    drawLactose(ctx, c, m.x, m.y, LAY.molR, { alpha: 0.5 + 0.5 * run.pour });
  }
}

// -- read-out cards -----------------------------------------------------------------

/** The numbers card: coins spent and cutters made, big, with a dot row under each. */
export function drawNumbers(ctx, c, o = {}) {
  drawCard(ctx, c, LAY.cardA.x, LAY.cardA.y, LAY.cardA.w, LAY.cardA.h);
  const y0 = LAY.cardA.y;   // drawCard paints; it does not hand back its box
  pill(ctx, c, 'your numbers', LAY.cardA.x + 14, y0 + 18, {
    bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'left',
  });
  pill(ctx, c, '1 coin : 1 cutter', LAY.cardA.x + LAY.cardA.w - 14, y0 + 18, {
    bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
  });

  const halves = [
    { x: LAY.cardA.x + 88, label: 'coins spent', n: o.coins ?? 0, kind: 'coin' },
    { x: LAY.cardA.x + 248, label: 'cutters made', n: o.cutters ?? 0, kind: 'cutter' },
  ];
  for (const h of halves) {
    pill(ctx, c, h.label, h.x, y0 + 48, { bg: c.bgSurface, ink: c.labelMuted, size: 14 });
    ctx.save();
    ctx.font = font(c, 800, 30, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.fillText(String(h.n), h.x, y0 + 84);
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      const x = h.x - 50 + i * 20;
      if (h.kind === 'coin') { drawCoin(ctx, c, x, y0 + 112, 7, i >= h.n); continue; }
      ctx.beginPath();
      ctx.arc(x, y0 + 112, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < h.n ? c.s3 : mix(c.bgSurface, c.labelMuted, 0.4);
      ctx.fill();
    }
  }
}

/** The protein card: the two pockets and what each one is holding. */
export function drawPockets(ctx, c, o = {}) {
  drawCard(ctx, c, LAY.cardB.x, LAY.cardB.y, LAY.cardB.w, LAY.cardB.h);
  const y0 = LAY.cardB.y;
  pill(ctx, c, 'the repressor', LAY.cardB.x + 14, y0 + 18, {
    bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'left',
  });
  const rows = [
    { y: y0 + 50, text: 'DNA pocket', on: o.gripOn, col: c.s4 },
    { y: y0 + 84, text: 'second pocket', on: o.lacOn, col: c.s6, broken: o.broken },
  ];
  for (const r of rows) {
    const box = pill(ctx, c, r.text, LAY.cardB.x + 14, r.y, {
      bg: r.on ? r.col : c.bgSurface,
      ink: r.on ? c.bgDeep : c.labelMuted, size: 15, align: 'left',
    });
    if (r.broken) {
      pill(ctx, c, 'plated over', box.x0 + box.w + 12, r.y, { bg: c.bad, size: 14, align: 'left' });
    } else {
      pill(ctx, c, r.on ? 'holding' : 'empty', LAY.cardB.x + LAY.cardB.w - 14, r.y, {
        bg: c.bgSurface, ink: r.on ? c.label : c.labelMuted, size: 14, align: 'right',
      });
    }
  }
  pill(ctx, c, o.status ?? '', LAY.cardB.x + LAY.cardB.w / 2, y0 + 112, {
    bg: o.statusCol ?? c.bgSurface, ink: o.statusCol ? c.bgDeep : c.labelMuted, size: 15,
  });
}

/** A prediction card the learner taps on a what-if setup beat. state: idle | picked. */
export function drawPredictCard(ctx, c, box, text, state) {
  const on = state === 'picked';
  rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = on ? mix(c.bgSurface, c.accent, 0.3) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = on ? c.accent : alpha(c.stroke, 0.9);
  ctx.lineWidth = on ? 3 : 2;
  ctx.stroke();
  ctx.save();
  ctx.font = font(c, 800, 17);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText(text, box.x + box.w / 2, box.y + box.h / 2 + 1);
  ctx.restore();
  if (on) mark(ctx, c, box.x + box.w - 26, box.y + box.h / 2, true, 12);
}

// -- the model -----------------------------------------------------------------------

/**
 * The whole switch in one model, so a number never disagrees with a picture.
 *
 * The repressor has three states that ease toward targets: whether it is on the
 * site at all (a flight out of the bin), how full its second pocket is, and how
 * hard its DNA grip is closed. Lactose fills the pocket only when the repressor
 * is on the site and the pocket is not plated over, and the grip opens only once
 * the pocket is full, so the order the learner watches is always the same:
 * lactose docks, the fold bends, the grip opens, the copyist moves.
 */
export class LacRun {
  constructor() { this.reset({}); }

  reset(o = {}) {
    this.placed = !!o.placed;             // the repressor is on the switch site
    this.lactose = !!o.lactose;           // lactose is in the bath
    this.broken = !!o.broken;             // the second pocket is plated over
    this.fly = this.placed ? 1 : 0;      // 0 in the bin, 1 clamped on the site
    this.fill = 0;                        // how full the second pocket is
    this.grip = this.placed ? 1 : 0;      // how hard the DNA grip is closed
    this.dock = -1;                       // -1 not docking, else 0..1
    this.pour = this.lactose ? 1 : 0;     // how full the bath is
    this.hit = 0;                         // a lactose bouncing off a plated pocket
    this.span = o.span ?? RUN.SPAN;       // how long one run of the bath lasts
    this.running = false;
    this.phase = 'idle';                  // idle | land | write | gap | blocked
    this.t = 0;
    this.gapT = 0;
    this.n = 0;                           // letters of the live message written
    this.cx = PROMOTER_X;                 // where the copyist is
    this.cutters = 0;
    this.coins = 0;
    this.everMade = 0;
    this.done = false;
    this.moving = false;
    this.dots = makeDots(8);
    return this;
  }

  /** Put the repressor on the site, out of the bin. */
  place() { this.placed = true; this.dock = -1; this.hit = 0; }
  /** Pour lactose in, or take it out again. */
  setLactose(on) {
    if (on === this.lactose) return;
    this.lactose = on;
    // a fresh pour is a fresh chance for the bath. A run the learner started
    // by hand before the lactose was in the bath ends with done set, and that
    // flag would otherwise shut the beat's own auto-start out for good: the
    // fold bends, the gene is on, and nothing is ever made.
    if (on) this.done = false;
    if (!on) { this.dock = -1; this.hit = 0; }
  }
  /** Plate the second pocket over, so nothing can ever fit it. */
  setBroken(on) { this.broken = on; if (on) { this.dock = -1; this.fill = 0; } }
  /** Start a run of the bath, keeping what earlier runs made. */
  run() { this.running = true; this.done = false; this.t = 0; this.phase = 'land'; }
  /** Wipe the tally and start again. */
  clearTally() {
    this.cutters = 0; this.coins = 0; this.everMade = 0;
    this.phase = 'idle'; this.t = 0; this.gapT = 0; this.n = 0;
    this.done = false; this.running = false; this.cx = PROMOTER_X;
  }

  /** Lactose molecules the bath shows: poured in, less the ones the cutters ate. */
  get moteCount() {
    return clamp(Math.round(this.pour * RUN.MOLES) - this.everMade, 0, RUN.MOLES);
  }
  /** 0..1 how far the docked lactose has come into the notch. */
  get docked() { return this.dock >= 0 ? outBack(clamp(this.dock, 0, 1)) : this.fill; }
  /** Is the copyist able to move along the genes? */
  get open() { return !this.placed || this.grip < 0.5; }
  /** The one word for the top-right chip: with no switch the gene never stops. */
  get geneState() { return !this.placed ? 'always on' : this.open ? 'gene on' : 'gene off'; }
  get busy() { return this.running || this.moving; }

  /** Advance. Returns the name of a thing that just happened, or null. */
  step(d) {
    let ev = null;
    this.moving = false;
    const onSite = this.placed && this.fly >= 1;

    if (this.placed && this.fly < 1) {
      this.fly = Math.min(1, this.fly + d / RUN.FLY);
      this.moving = true;
      if (this.fly >= 1) { this.grip = 1; ev = 'placed'; }
    }
    const pour = approach(this.pour, this.lactose ? 1 : 0, d, this.lactose ? RUN.POUR : RUN.DRAIN);
    if (pour !== this.pour) { this.pour = pour; this.moving = true; }

    if (this.broken && this.lactose && this.pour > 0.6 && onSite) {
      if (this.hit < 0.02) this.hit = 0.02;
      this.hit = Math.min(1, this.hit + d / 0.9);
      this.moving = this.hit < 1;
    } else if (this.hit > 0) {
      this.hit = Math.max(0, this.hit - d / 0.4);
      this.moving = true;
    }

    const canDock = onSite && this.lactose && !this.broken;
    if (canDock && this.dock < 0 && this.fill < 0.02) { this.dock = 0; this.moving = true; }
    if (this.dock >= 0) {
      this.dock = Math.min(1, this.dock + d / RUN.DOCK);
      this.moving = true;
      if (this.dock >= 1) this.dock = -1;
    }
    const fill = approach(this.fill, canDock ? 1 : 0, d, RUN.FILL);
    if (fill !== this.fill) { this.fill = fill; this.moving = true; }

    const grip = approach(this.grip, canDock && this.fill > 0.6 ? 0 : 1, d, RUN.GRIP);
    if (grip !== this.grip) {
      const was = this.grip;
      this.grip = grip;
      this.moving = true;
      if (was >= 0.5 && this.grip < 0.5) ev = 'on';
    }

    if (this.running && !this.done) {
      this.t += d;
      this.moving = true;
      if (this.phase === 'land') {
        if (this.t >= RUN.LEAD) { this.phase = this.open ? 'write' : 'blocked'; ev = ev || 'landed'; }
      } else if (this.phase === 'write') {
        if (!this.open) this.phase = 'blocked';
        else {
          this.n = Math.min(RUN.MSG, this.n + d * RUN.RATE);
          if (this.n >= RUN.MSG) {
            this.cutters += RUN.CUTTERS;
            this.coins += RUN.CUTTERS * RUN.COIN;
            this.everMade += 1;
            this.phase = 'gap'; this.gapT = 0; ev = 'msg';
          }
        }
      } else if (this.phase === 'gap') {
        this.gapT += d;
        if (this.gapT >= RUN.GAP) { this.phase = this.open ? 'write' : 'blocked'; this.n = 0; }
      } else if (this.phase === 'blocked' && this.open) {
        this.phase = 'write';
      }
      if (this.t >= this.span) { this.done = true; this.running = false; ev = ev || 'done'; }
    }

    // where the copyist is. Its travel counts as motion, or the loop would park
    // with the copyist still easing toward the gene.
    let want = PROMOTER_X;
    if (this.phase === 'write') want = msgX(Math.min(RUN.MSG - 1, Math.floor(this.n)));
    else if (this.phase === 'gap') want = colX(COL.g1[0]);
    const from = this.cx;
    this.cx = glide(this.cx, want, d, COPY_SPEED);
    if (this.cx !== from) this.moving = true;
    return ev;
  }
}

/** The drifting lactose field. Named `dots` so the freeze probe reads it as decoration. */
function makeDots(n) {
  const rnd = mulberry32(31);
  const L = LAY.lane;
  return Array.from({ length: n }, () => ({
    x: L.x0 + rnd() * (L.x1 - L.x0),
    y: L.y0 + rnd() * (L.y1 - L.y0),
    vx: 11 + rnd() * 15,
    vy: (rnd() - 0.5) * 12,
  }));
}

/**
 * Move the drifting lactose along the top of the bath. The wobble is a function
 * of where each mote is, not of the scene clock: the clock has run for a
 * different length of time depending on how the learner reached this beat, so
 * a clock-driven wobble makes the same beat look different after a resume. The
 * motes are decoration, but they still have to land in the same place.
 */
export function driftDots(run, d) {
  const L = LAY.lane;
  for (const m of run.dots) {
    m.vy += Math.sin(m.x * 0.03) * 14 * d;
    m.vy = clamp(m.vy, -15, 15);
    m.x += m.vx * d;
    m.y += m.vy * d;
    if (m.x > L.x1) m.x -= L.x1 - L.x0;
    if (m.y > L.y1) m.y -= L.y1 - L.y0;
    if (m.y < L.y0) m.y += L.y1 - L.y0;
  }
}
