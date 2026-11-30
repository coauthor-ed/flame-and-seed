/**
 * SpliceKit - L06-05-02 "Splice editor": the fresh copy with its recipe pieces
 * shaded and its junk stretches plain, the short boundary signs at each junk
 * stretch's ends, the splicing machine (drawn as scissors and glue, the way the
 * Lens card admits it), the joined message with its cap and its tail of A's,
 * and the pore the finished message leaves through.
 *
 * Not a scene: nothing here extends StoryScene. The three scene files drive it.
 *
 * The numbers are the sim's own, and they are the lesson's arithmetic:
 *   three genes, each copied whole.  Every copy is 25 letters:
 *     a recipe piece of 6, a junk stretch of 5, a recipe piece of 6,
 *     a junk stretch of 5, a recipe piece of 3.
 *   Cut exactly at the four boundary signs and 15 letters are left: five words
 *   of three.  Ten letters are thrown away.  A join one letter early or late
 *   leaves 14 or 16, which is not a whole number of words: that is the
 *   frameshift the explain slide names, and the scene can be made to show it.
 *   The boundary signs are the real ones: GU at the front of a junk stretch,
 *   AG at the back.  The tail is a couple of hundred A's; ten are drawn.
 *   The cap is one modified G on the front end.
 */
import {
  W, H, rr, ellipse, blob, pill, popAt, font, mix, alpha, darken, lighten,
  drawCard, leader, sparkle, outBack,
} from '../shared/StoryKit.js';
import { rnaCol, mark } from '../L06-02-02/TranscribeKit.js';

export { rnaCol, mark };

const TAU = Math.PI * 2;

// -- The three genes -----------------------------------------------------------------

/** recipe pieces (kept) and junk stretches (thrown away), longest first. */
export const GENES = [
  { id: 'gene 1', exons: ['AUGGCU', 'AAGCCA', 'UCA'], introns: ['GUAAG', 'GUCAG'] },
  { id: 'gene 2', exons: ['AUGGCU', 'CCAGAA', 'CGA'], introns: ['GUCAG', 'GUUCAG'] },
  { id: 'gene 3', exons: ['AUGAAG', 'GCUUCU', 'GGA'], introns: ['GUACAG', 'GUCCAG'] },
];

export function geneOf(i) { return GENES[Math.max(0, Math.min(GENES.length - 1, i | 0))]; }

/**
 * The copy as one strip, with the boundaries marked:
 *   parts: [{ k: 'exon'|'intron', a, b, j }]  a..b are copy indices, half open;
 *          j is the piece number within its own kind.
 *   signs: [{ i, kind: 'gu'|'ag', part }]      the two letters of each sign.
 */
function index(g) {
  if (g._ix) return g._ix;
  const parts = [];
  const signs = [];
  let at = 0;
  for (let j = 0; j < g.introns.length; j++) {
    parts.push({ k: 'exon', a: at, b: at + g.exons[j].length, j });
    at += g.exons[j].length;
    const n = g.introns[j].length;
    parts.push({ k: 'intron', a: at, b: at + n, j });
    signs.push({ i: at, kind: 'gu', part: j }, { i: at + n - 2, kind: 'ag', part: j });
    at += n;
  }
  const last = g.exons[g.exons.length - 1].length;
  parts.push({ k: 'exon', a: at, b: at + last, j: g.exons.length - 1 });
  g._ix = { parts, signs, n: at + last };
  return g._ix;
}
export function partsOf(g) { return index(g).parts; }
export function signsOf(g) { return index(g).signs; }
export function copyLen(g) { return index(g).n; }

/** The whole copy, letter for letter. */
export function copyOf(g) { return partsOf(g).map((p) => (p.k === 'exon' ? g.exons[p.j] : g.introns[p.j])).join(''); }
/** The joined message: the recipe pieces, end to end. */
export function keptOf(g) { return g.exons.join(''); }
/** The letters the machine throws away. */
export function droppedOf(g) { return g.introns.reduce((a, s) => a + s.length, 0); }

/** The reading frame: a join is exact only when the message is whole words. */
export function frameOk(n) { return n % 3 === 0; }
export function words(n) { return Math.floor(n / 3); }

/** The message with a join one letter off, for the frameshift the slide names. */
export function offByOne(kept, dir) {
  return dir < 0 ? kept.slice(1) : kept.slice(0, -1);
}

// -- Where everything sits, in the 680x520 design space ------------------------------

export const LAY = {
  head:    { y: 26 },
  copyTag: { x: 24, y: 50 },
  copy:    { x0: 32, y: 100, pitch: 24, w: 20, h: 26 },
  signY:   140,
  mach:    { y: 192, r: 30 },
  msgTag:  { x: 24, y: 236 },
  msg:     { x0: 58, y: 278, pitch: 24, w: 22, h: 28 },
  ruler:   { y: 320 },
  cap:     { x: 30, y: 278, r: 12 },
  tail:    { x: 416, y: 278, pitch: 15, n: 10, r: 7 },
  wall:    { x0: 628, x1: 668, y0: 56, y1: 336 },
  pore:    { x: 648, y: 278, r: 28, gap: 30 },
  rec:     { x: 20, y: 350, w: 286, h: 100 },
  read:    { x: 320, y: 350, w: 292, h: 100 },
  hint:    { y: 492 },
  legend:  { x: 470, y: 50 },
};
/** The empty tray the joined message will land in, drawn until something is on it. */
export const SLOT = { x: 42, w: 366, h: 44 };

/** The x of copy letter i. */
export function cx(i) { return LAY.copy.x0 + i * LAY.copy.pitch; }
/** The x of kept letter k, shifted right by dx (the export slide). */
export function mx(k, dx = 0) { return LAY.msg.x0 + k * LAY.msg.pitch + dx; }
/** Where the cap sits once the message has travelled dx. */
export function capX(dx = 0) { return LAY.cap.x + dx; }
/** Where the drawn tail starts once the message has travelled dx. */
export function tailX(dx = 0) { return LAY.tail.x + dx; }
/** Past this x a letter is inside the wall and no longer drawn. */
export const THROUGH_X = LAY.wall.x0 - 2;

// -- The letters ---------------------------------------------------------------------

/**
 * One letter of the copy: flat fill, a 3px darker cushion, a gloss, and the
 * letter in the deep ink of its own colour (the same tile the copyist's letters
 * use in VI.2, sized for this strip).
 */
/** A rounded rect as a plain path: never recorded as a panel, so a moving
 *  piece of apparatus cannot be paired with a label that passes over it. */
export function softRect(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

export function drawLetter(ctx, c, ch, x, y, o = {}) {
  const col = o.col || rnaCol(c, ch);
  const w = o.w ?? LAY.copy.w;
  const h = o.h ?? LAY.copy.h;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const lift = o.lift ?? 3;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the cushion is a shade larger than the tile, so the draw check pairs the
  // letter with the tile itself and not with its own shadow (equal-size panels
  // resolve to whichever was recorded first)
  rr(ctx, x0 - 1.5, y0 + lift, w + 3, h + 3, 7);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  rr(ctx, x0, y0, w, h, 6);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x0 + 2, y0 + 2, w - 4, 4, 2);
  ctx.fillStyle = alpha(lighten(col, 0.62), 0.7);
  ctx.fill();
  ctx.fillStyle = o.ink || darken(col, 0.86);
  ctx.font = font(c, 800, o.size ?? 15, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ch, x, y + 1);
  ctx.restore();
}

// -- The copy ------------------------------------------------------------------------

/**
 * The fresh copy: one tape, the recipe pieces shaded, the junk stretches left
 * plain, exactly as the Lens card says. o:
 *   g        the gene
 *   y        the row's centre line
 *   x0, pitch, w, h   the tile geometry
 *   alpha    overall fade
 *   lift     0..1 - how far the junk stretch being cut has risen (null: none)
 *   cut      index of the junk stretch being cut, or -1
 *   gone     [bool] junk stretches already lifted out: they stay out, so the
 *            strip does not un-edit itself when a later step comes on
 *   found    [bool x4] which boundary signs the learner has found
 *   dim      0..1 how far the un-found signs are dimmed
 */
export function drawCopy(ctx, c, g, o = {}) {
  const y = o.y ?? LAY.copy.y;
  const x0 = o.x0 ?? LAY.copy.x0;
  const pitch = o.pitch ?? LAY.copy.pitch;
  const w = o.w ?? LAY.copy.w;
  const h = o.h ?? LAY.copy.h;
  const ix = index(g);
  const xa = x0 - pitch / 2 - 4;
  const xb = x0 + (ix.n - 1) * pitch + pitch / 2 + 4;

  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;

  // the tape
  rr(ctx, xa, y - h / 2 - 11, xb - xa, h + 22, 12);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, xa, y - h / 2 - 14, xb - xa, h + 22, 12);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.28);
  ctx.fill();

  // the shaded recipe pieces
  for (const p of ix.parts) {
    if (p.k !== 'exon') continue;
    const a = x0 + p.a * pitch - pitch / 2 - 2;
    const b = x0 + (p.b - 1) * pitch + pitch / 2 + 2;
    rr(ctx, a, y - h / 2 - 10, b - a, h + 20, 9);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.42);
    ctx.fill();
    rr(ctx, a + 2, y - h / 2 - 8, b - a - 4, 5, 2.5);
    ctx.fillStyle = alpha(lighten(c.s1, 0.35), 0.45);
    ctx.fill();
  }

  // the letters
  const letters = copyOf(g);
  const gone = o.gone || [];
  for (let i = 0; i < letters.length; i++) {
    const p = ix.parts.find((q) => i >= q.a && i < q.b);
    const isJunk = !!(p && p.k === 'intron');
    // a junk stretch already lifted out stays out. The cut step is a model
    // field, not a clock: once it is over the copy must not unsplice itself
    // while the message below it is capped, tailed and going out of the pore.
    if (isJunk && gone[p.j]) continue;
    const up = isJunk && o.cut === p.j ? (o.lift ?? 0) : 0;
    // the junk stretch is pinched out where it lies: it fades and stops being
    // drawn. It must not shrink or travel - a tile whose size changes from one
    // frame to the next is paired with the smallest of them all, and the label
    // then reads as overflowing it.
    if (up > 0.94) continue;
    drawLetter(ctx, c, letters[i], x0 + i * pitch, y, {
      w, h,
      alpha: up <= 0 ? 1 : 1 - outBack(up),
      col: isJunk ? mix(rnaCol(c, letters[i]), c.bgSurface, 0.16) : undefined,
    });
  }

  // the lasso: the junk stretch on its way out, looped over the machine
  if (o.cut >= 0 && o.lift > 0) {
    const junk = ix.parts.find((p) => p.k === 'intron' && p.j === o.cut);
    if (junk) {
      const xa2 = x0 + junk.a * pitch;
      const xb2 = x0 + (junk.b - 1) * pitch;
      const rise = 46 * outBack(Math.min(1, o.lift * 1.3));
      ctx.save();
      ctx.globalAlpha *= Math.max(0, 1 - o.lift * 0.7);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xa2 - 6, y);
      ctx.quadraticCurveTo((xa2 + xb2) / 2, y - rise - 26, xb2 + 6, y);
      ctx.stroke();
      ctx.restore();
    }
  }

  // the boundary signs: a bracket under the two letters, named once it is found
  ix.signs.forEach((s, k) => {
    // a sign marks letters; once its junk stretch is out of the strip, so is it
    if (gone[s.part]) return;
    const sx = x0 + (s.i + 0.5) * pitch;
    const found = !!(o.found && o.found[k]);
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = found ? c.warning : alpha(c.labelMuted, 0.4);
    ctx.setLineDash(found ? [] : [4, 4]);
    ctx.beginPath();
    ctx.moveTo(sx - pitch * 0.72, y + h / 2 + 7);
    ctx.lineTo(sx - pitch * 0.72, y + h / 2 + 12);
    ctx.lineTo(sx + pitch * 0.72, y + h / 2 + 12);
    ctx.lineTo(sx + pitch * 0.72, y + h / 2 + 7);
    ctx.stroke();
    ctx.restore();
    if (found) pill(ctx, c, s.kind === 'gu' ? 'GU' : 'AG', sx, LAY.signY, { bg: c.warning, size: 14 });
  });
  ctx.restore();
}

/** How many of the four boundary signs the learner has found. */
export function foundCount(found) { return (found || []).filter(Boolean).length; }

// -- The message ---------------------------------------------------------------------

/**
 * The joined message: the kept letters, then the cap on the front end and the
 * tail of A's on the back. dx slides the whole group right, into the pore. o:
 *   kept    the message letters
 *   dx      how far it has travelled
 *   n       how many letters are on show (a join landing one at a time)
 *   cap, tail   draw them?
 *   broken  the join is one letter out, so the last tile is a cross
 */
export function drawMessage(ctx, c, kept, o = {}) {
  const dx = o.dx ?? 0;
  const n = o.n ?? kept.length;
  const y = o.y ?? LAY.msg.y;
  const pitch = o.pitch ?? LAY.msg.pitch;
  const w = o.w ?? LAY.msg.w;
  const h = o.h ?? LAY.msg.h;
  // Travelling, the message is a run of plain tiles: a label that moves is
  // matched against its own earlier tile by the draw check, and the letter then
  // reads as overflowing it, so the letters stay on the bench and the colours
  // are what go through the pore.
  const moving = dx > 0.5;
  for (let i = 0; i < n; i++) {
    const x = LAY.msg.x0 + i * pitch + dx;
    if (x > THROUGH_X) break;
    const a = o.fade ? o.fade(i, n) : 1;
    if (a <= 0) continue;
    if (moving) {
      const col = rnaCol(c, kept[i]);
      ctx.save();
      ctx.globalAlpha *= a;
      // the cushion is a plain path here, so a letter still on the bench is
      // never paired with a travelling tile's shadow
      softRect(ctx, x - w / 2, y - h / 2 + 3, w, h, 6);
      ctx.fillStyle = darken(col, 0.42);
      ctx.fill();
      rr(ctx, x - w / 2, y - h / 2, w, h, 6);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.restore();
      rr(ctx, x - w / 2 + 2, y - h / 2 + 2, w - 4, 4, 2);
      ctx.fillStyle = alpha(lighten(col, 0.62), 0.7);
      ctx.fill();
    } else {
      drawLetter(ctx, c, kept[i], x, y, { w, h, alpha: a });
    }
  }
  if (o.cap) {
    drawCap(ctx, c, LAY.cap.x + dx, o.y ?? LAY.cap.y, o.capT ?? 1);
    if (o.capT > 0.8 && dx <= 0.5 && LAY.cap.x + dx < THROUGH_X) {
      pill(ctx, c, 'cap', LAY.cap.x + dx, (o.y ?? LAY.cap.y) + 30, { bg: c.s3, size: 13 });
    }
  }
  if (o.tail) {
    const ty = o.y ?? LAY.tail.y;
    const n = o.tailN ?? LAY.tail.n;
    const show = Math.round(n * Math.max(0, Math.min(1, o.tailT ?? 1)));
    // travelling, the tail is a plain ribbon: a small moving tile gets paired
    // with its own earlier tile and the A reads as overflowing it
    if (dx > 0.5) {
      const x0 = LAY.tail.x + dx;
      const x1 = LAY.tail.x + (n - 1) * LAY.tail.pitch + dx;
      if (x0 < THROUGH_X) {
        ctx.save();
        ctx.strokeStyle = darken(rnaCol(c, 'A'), 0.35);
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let a = 0; a <= n * 3; a++) {
          const x = x0 + ((x1 - x0) * a) / (n * 3);
          const yy = ty + Math.sin(a * 1.1) * 4;
          a ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
        }
        ctx.stroke();
        ctx.strokeStyle = rnaCol(c, 'A');
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }
    } else {
      for (let a = 0; a < show; a++) {
        const x = LAY.tail.x + a * LAY.tail.pitch + dx;
        if (x > THROUGH_X) break;
        drawLetter(ctx, c, 'A', x, ty, { w: 13, h: 17, size: 12 });
      }
      if (show >= n) {
        pill(ctx, c, '~200 A\u2019s, 10 drawn', LAY.tail.x + 3 * LAY.tail.pitch + dx, ty + 30, {
          bg: c.bgSurface, ink: c.labelMuted, size: 13,
        });
      }
    }
  }
}

/** The cap: one modified G on the front end, as a little capped post. */
export function drawCap(ctx, c, x, y, t = 1) {
  const r = LAY.cap.r;
  const s = 0.4 + 0.6 * Math.max(0, Math.min(1, t));
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 4, r, 0, TAU);
  ctx.fillStyle = darken(c.s3, 0.45); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = c.s3; ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(c.s3, 0.6); ctx.fill();
  if (t > 0.25) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (t - 0.25) * 3);
    ctx.beginPath(); ctx.arc(x, y, r * s, 0, TAU);
    ctx.fillStyle = alpha(c.s3, 0.5); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// -- Read it in threes ----------------------------------------------------------------

/**
 * The reading frame: a brace under every word of three letters. o:
 *   n        letters on show
 *   dx       the message's travel
 *   shift    0 or 1 - the join is one letter out, so the words after it slip
 *   col      the brace colour
 */
export function drawRuler(ctx, c, n, o = {}) {
  const dx = o.dx ?? 0;
  const pitch = o.pitch ?? LAY.msg.pitch;
  const y = o.y ?? LAY.ruler.y;
  const shift = o.shift ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let k = 0; k * 3 < n; k++) {
    const a = LAY.msg.x0 + (k * 3 - 0.5) * pitch + shift * pitch + dx;
    const b = LAY.msg.x0 + (k * 3 + 2.5) * pitch + shift * pitch + dx;
    if (a > THROUGH_X) break;
    const past = shift && (k * 3 >= 4);          // the first two words still sit right
    ctx.strokeStyle = o.col || (past ? c.bad : c.good);
    ctx.beginPath();
    ctx.moveTo(a, y - 6); ctx.lineTo(a, y); ctx.lineTo(b, y); ctx.lineTo(b, y - 6);
    ctx.stroke();
  }
  ctx.restore();
}

// -- The machine -----------------------------------------------------------------------

/**
 * The splicing machine: a soft body of RNAs and proteins with a face, shears in
 * its left hand and a glue bottle in its right. o:
 *   mood   'scan' | 'work' | 'happy'
 *   close  0..1 how shut the shears are
 *   glue   0..1 how much glue has been put down
 *   alpha, s
 */
export function drawMachine(ctx, c, x, y, t, o = {}) {
  const r = (o.r ?? LAY.mach.r) * (o.s ?? 1);
  const col = o.col ?? c.s5;
  const work = o.mood === 'work' ? 1 : 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;

  // a snRNA whisker, waving
  ctx.save();
  ctx.strokeStyle = lighten(col, 0.35);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.2, y - r * 0.9);
  ctx.quadraticCurveTo(x + Math.sin(t * 2.2) * r * 0.4, y - r * 1.5, x + r * 0.5, y - r * 1.2);
  ctx.stroke();
  ctx.restore();

  // the arms, then what they hold
  ctx.beginPath();
  ctx.moveTo(x - r * 0.8, y + r * 0.1);
  ctx.lineTo(x - r * 1.25, y + r * 0.5);
  ctx.moveTo(x + r * 0.8, y + r * 0.1);
  ctx.lineTo(x + r * 1.25, y + r * 0.5);
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 4;
  ctx.stroke();
  drawShears(ctx, c, x - r * 1.35, y + r * 0.62, o.close ?? 0);
  drawGlue(ctx, c, x + r * 1.35, y + r * 0.62, o.glue ?? 0);

  // the body: cushion, flat fill, highlight
  blob(ctx, x, y + 4, r, r * 0.94, 7, 0.05, t * 0.9);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 7, 0.05, t * 0.9);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.42, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();

  // the face
  const blink = Math.sin(t * 1.4 + x * 0.04) > 0.965 ? 0.18 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.32, y - r * 0.08, r * 0.19, r * 0.22 * blink);
    ctx.fillStyle = lighten(col, 0.92);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.32 + r * 0.05, y - r * 0.06, r * 0.1, r * 0.12 * blink);
    ctx.fillStyle = darken(col, 0.82);
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (o.mood === 'happy') {
    ctx.beginPath(); ctx.arc(x, y + r * 0.24, r * 0.24, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  } else if (work) {
    ctx.beginPath(); ctx.arc(x, y + r * 0.42, r * 0.16, 1.1 * Math.PI, 1.9 * Math.PI); ctx.stroke();
  } else {
    ellipse(ctx, x, y + r * 0.36, r * 0.11, r * 0.1);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

/** A pair of shears, closing on the boundary. close 0 is open, 1 is shut. */
export function drawShears(ctx, c, x, y, close) {
  const open = (1 - Math.max(0, Math.min(1, close))) * 0.6;
  const col = mix(c.s7, c.bgSurface, 0.05);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(s * (0.14 + open));
    ctx.beginPath();
    ctx.moveTo(s * 4, 2); ctx.lineTo(s * 17, 0); ctx.lineTo(s * 20, 5); ctx.lineTo(s * 5, 8);
    ctx.closePath();
    ctx.fillStyle = lighten(col, 0.24);
    ctx.fill();
    ctx.beginPath();
    ctx.beginPath();
    ctx.ellipse(-s * 8, 5, 6.5, 4.6, s * 0.3, 0, TAU);
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU);
  ctx.fillStyle = darken(col, 0.45); ctx.fill();
}

/** A glue bottle, with the drop it has put down (glue 0..1). */
export function drawGlue(ctx, c, x, y, glue) {
  const col = c.s2;
  ctx.save();
  softRect(ctx, x - 6, y - 9, 12, 16, 4);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  softRect(ctx, x - 6, y - 11, 12, 16, 4);
  ctx.fillStyle = col; ctx.fill();
  softRect(ctx, x - 3, y - 16, 6, 6, 2);
  ctx.fillStyle = darken(col, 0.2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 5, y - 10); ctx.lineTo(x + 11, y - 7); ctx.lineTo(x + 5, y - 4);
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  if (glue > 0.02) {
    ctx.globalAlpha *= Math.min(1, glue);
    ctx.beginPath(); ctx.arc(x + 10, y - 1, 4 + glue * 2, 0, TAU);
    ctx.fillStyle = lighten(col, 0.3); ctx.fill();
  }
  ctx.restore();
}

// -- The pore ---------------------------------------------------------------------------

/**
 * A stretch of the nuclear envelope, drawn as a wall with a pore in it: two
 * membranes of lipid heads with the ring of proteins between them. The message
 * goes through the ring, so the gap is left clear.
 */
export function drawEnvelope(ctx, c, o = {}) {
  const w = LAY.wall;
  const p = LAY.pore;
  const gapY0 = p.y - p.gap / 2;
  const gapY1 = p.y + p.gap / 2;
  const open = o.open ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;

  // the wall above and below the pore
  for (const [y0, y1] of [[w.y0, gapY0], [gapY1, w.y1]]) {
    rr(ctx, w.x0, y0, w.x1 - w.x0, y1 - y0, 10);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, w.x0, y0, w.x1 - w.x0, y1 - y0 - 4, 10);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.24);
    ctx.fill();
    for (const lx of [w.x0 + 7, w.x1 - 7]) {
      for (let y = y0 + 14; y < y1 - 8; y += 15) {
        ctx.beginPath(); ctx.arc(lx, y, 4.4, 0, TAU);
        ctx.fillStyle = c.s1; ctx.fill();
        ctx.beginPath(); ctx.arc(lx - 1.2, y - 1.2, 1.7, 0, TAU);
        ctx.fillStyle = lighten(c.s1, 0.6); ctx.fill();
      }
    }
  }

  // the channel through the pore
  rr(ctx, w.x0 + 2, gapY0, w.x1 - w.x0 - 4, p.gap, 6);
  ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.14 + 0.1 * open);
  ctx.fill();

  // the ring of proteins round the channel
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + (o.t ?? 0) * 0.12 * open;
    const bx = p.x + Math.cos(a) * (p.r - 2);
    const by = p.y + Math.sin(a) * (p.r - 2);
    ctx.beginPath(); ctx.arc(bx, by + 3, 8, 0, TAU);
    ctx.fillStyle = darken(c.s5, 0.45); ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, 8, 0, TAU);
    ctx.fillStyle = mix(c.s5, c.bgSurface, 0.15); ctx.fill();
    ellipse(ctx, bx - 2.4, by - 2.6, 2.6, 1.6, -0.5);
    ctx.fillStyle = lighten(c.s5, 0.55); ctx.fill();
  }
  if (open > 0.02) {
    ctx.save();
    ctx.globalAlpha *= open * 0.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 4, 0, TAU);
    ctx.fillStyle = c.accent; ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// -- Cards ------------------------------------------------------------------------------

/** The record of the three genes: a tick for each one that is out. */
export function drawRecord(ctx, c, done, cur, o = {}) {
  const r = LAY.rec;
  drawCard(ctx, c, r.x, r.y, r.w, r.h);
  pill(ctx, c, 'your record', r.x + 16, r.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
  GENES.forEach((g, k) => {
    const y = r.y + 46 + k * 20;
    const on = done[k];
    if (k === cur && !on) {
      rr(ctx, r.x + 10, y - 11, r.w - 20, 20, 7);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.2);
      ctx.fill();
    }
    if (on) mark(ctx, c, r.x + 24, y, true, 7);
    else {
      ctx.beginPath(); ctx.arc(r.x + 24, y, 6.5, 0, TAU);
      ctx.strokeStyle = alpha(c.labelMuted, 0.75); ctx.lineWidth = 2.5; ctx.stroke();
    }
    pill(ctx, c, g.id, r.x + 40, y, on
      ? { bg: c.good, size: 14, align: 'left' }
      : k === cur
        ? { bg: c.accent, size: 14, align: 'left' }
        : { bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'left' });
  });
  if (o.chip) {
    const p = popAt(o.age ?? 1, 0);
    if (p) pill(ctx, c, o.chip, r.x + r.w / 2, r.y + r.h - 16, { bg: c.good, size: 14, ...p });
  }
}

/** The readouts the slide asks for: pieces kept, pieces removed, the frame. */
export function drawReadouts(ctx, c, o = {}) {
  const r = LAY.read;
  drawCard(ctx, c, r.x, r.y, r.w, r.h);
  pill(ctx, c, 'the numbers', r.x + 16, r.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
  const rows = [
    { text: 'kept', v: `${o.kept} letters`, col: c.s1 },
    { text: 'thrown away', v: `${o.gone} letters`, col: c.s6 },
    { text: 'frame', v: o.frame, col: o.frameOk ? c.good : c.bad },
  ];
  rows.forEach((row, k) => {
    const y = r.y + 48 + k * 20;
    if (row.v) {
      ctx.beginPath(); ctx.arc(r.x + 24, y, 5, 0, TAU);
      ctx.fillStyle = row.col; ctx.fill();
    }
    pill(ctx, c, row.text, r.x + 38, y, { bg: c.bgSurface, ink: c.label, size: 14, align: 'left' });
    if (row.v) pill(ctx, c, row.v, r.x + r.w - 16, y, { bg: row.col, size: 14, align: 'right' });
  });
}

// -- A small dial, for the what-if ---------------------------------------------------------

/** A dial the learner can turn: a ring with a pointer and two labelled stops. */
export function drawDial(ctx, c, x, y, r, u, o = {}) {
  const ang = Math.PI * 0.8 + Math.max(0, Math.min(1, u)) * Math.PI * 1.4;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 4, r, 0, TAU);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.1); ctx.fill();
  ctx.strokeStyle = c.accent; ctx.lineWidth = 4; ctx.stroke();
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * 0.8 + (i / 6) * Math.PI * 1.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.strokeStyle = c.stroke; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * (r - 11), y + Math.sin(ang) * (r - 11));
  ctx.strokeStyle = c.accent; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU);
  ctx.fillStyle = c.label; ctx.fill();
  pill(ctx, c, 'OFF', x - r - 14, y + r - 4, { bg: c.bgSurface, ink: c.labelMuted, size: 14 });
  pill(ctx, c, 'ON', x + r + 14, y + r - 4, { bg: c.accent, size: 14 });
  ctx.restore();
}

/** Which dial stop a tap at p is on: -1 miss, 0 off, 1 on. */
export function dialAt(p, x, y, r) {
  if (Math.hypot(p.x - x, p.y - y) > r + 22) return -1;
  return p.x >= x ? 1 : 0;
}

// -- Sparks ------------------------------------------------------------------------------

/** The little burst where a cut is made. */
export function cutSpark(ctx, c, x, y, t) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.4;
    const d = 6 + t * 22;
    sparkle(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, 4 * (1 - t) + 1.5, c.warning);
  }
}

export { TAU };

// -- The editing model -------------------------------------------------------------------

export const SCAN_S = 1.2;     // the machine's run along the copy
export const CUT_S = 0.8;      // shears at both signs, the junk stretch lifted out
export const JOIN_S = 0.5;     // the recipe pieces closing up
export const FRAME_S = 0.7;    // the words of three sliding under
export const CAP_S = 0.4;
export const TAIL_S = 0.6;
export const OUT_S = 2.6;      // the message through the pore
export const PIPES = ['scan', 'cut', 'frame', 'cap', 'out'];
export const PIPE_LABEL = {
  scan: 'Scan for the signs',
  cut: 'Cut and join',
  frame: 'Read the frame',
  cap: 'Cap and tail',
  out: 'Export through the pore',
};

/**
 * The lesson's workbench: one gene at a time on the bench, five steps, and a
 * record of the three. Every timer is a field, so the come-to-rest probe can
 * see the model stop; nothing here ever runs on its own once a step is done.
 */
export class Bench {
  constructor() { this.reset(0); }

  reset(gi = 0) {
    this.gi = Math.max(0, Math.min(GENES.length - 1, gi | 0));
    this.done = GENES.map(() => false);
    this.cheer = -1;
    this.chip = '';
    this.chipT = -1;
    this._clear();
    this._resume();
  }

  _clear() {
    this.found = [false, false, false, false];
    this.scanned = false;
    this.joined = false;
    this.framed = false;
    this.capped = false;
    this.out = false;
    this.phase = null;
    this.queue = [];
    this._pt = 0;
    this.sweep = 0;
    this.cutJ = -1;
    this.cutOut = [];      // junk stretches already lifted out, by j. Sticky.
    this.lift = 0;
    this.n = 0;
    this.dx = 0;
    this.frameT = 0;
    this.capT = 0;
    this.tailT = 0;
    this.missT = -1;
    this.missAt = 0;
    this.busy = false;
  }

  /** A gene that is already out stays out; the one on the bench starts clean. */
  _resume() {
    const keep = this.done[this.gi];
    this._clear();
    if (keep) {
      this.done[this.gi] = true;
      this.scanned = this.joined = this.framed = this.capped = this.out = true;
      // a gene that has already been through the pore keeps its copy spliced
      this.cutOut = this.junks().map(() => true);
      this.n = keptOf(this.g).length;
      this.frameT = 1; this.capT = 1; this.tailT = 1; this.dx = LAY.wall.x0 - 2 - LAY.msg.x0 - 14;
    }
  }

  get g() { return geneOf(this.gi); }
  get kept() { return keptOf(this.g); }
  get gone() { return droppedOf(this.g); }
  /** The junk stretches on the bench, in order. */
  junks() { return partsOf(this.g).filter((p) => p.k === 'intron'); }

  /** Which step the bench is waiting on. */
  get step() {
    if (this.out) return 'done';
    if (this.capped) return 'out';
    if (this.framed) return 'cap';
    if (this.joined) return 'frame';
    if (this.scanned) return 'cut';
    return 'scan';
  }
  get next() { return PIPES.indexOf(this.step); }
  get moving() { return this.busy; }
  get allDone() { return this.done.every(Boolean); }

  /** Is the control for this step live? */
  can(id) { return !this.busy && this.step === id; }

  /** Start one step, or the whole five-step run (used on the last beat). */
  start(id) {
    if (this.busy) return false;
    if (id === 'run') {
      const rest = PIPES.slice(this.next);
      if (!rest.length) return false;
      this.queue = rest;
    } else if (this.step === id) {
      this.queue = [id];
    } else return false;
    this.phase = this.queue.shift();
    this._pt = 0;
    // the cut works its way along the junk stretches: the slide asks for every
    // one of them, not just the first
    if (this.phase === 'cut') this.cutJ = 0;
    this.busy = true;
    return true;
  }

  /** A tap on the copy while scanning: the sign under the finger, or a miss. */
  tap(x, y) {
    if (this.busy || this.step !== 'scan') return false;
    const sg = signsOf(this.g);
    for (let k = 0; k < sg.length; k++) {
      if (this.found[k]) continue;
      const sx = cx(sg[k].i + 0.5);
      if (Math.abs(x - sx) < 26 && Math.abs(y - LAY.copy.y) < 26) {
        this.found[k] = true;
        this.foundAt = this._pt;
        return true;
      }
    }
    this.missT = 0;
    this.missAt = Math.max(0, Math.min(1, (x - LAY.copy.x0) / (copyLen(this.g) * LAY.copy.pitch)));
    return true;
  }

  /**
   * Advance. Returns the name of the step that just finished, 'all' when the
   * third gene goes out, or null.
   */
  step_(d) {
    this.busy = false;
    if (this.missT >= 0) { this.missT += d; if (this.missT > 1.2) this.missT = -1; }
    if (this.chipT >= 0) { this.chipT += d; if (this.chipT > 2.4) { this.chipT = -1; this.chip = ''; } }
    if (this.cheer >= 0) { this.cheer += d; if (this.cheer > 2) this.cheer = -1; }
    if (!this.phase) return null;
    this.busy = true;
    this._pt += d;

    const g = this.g;
    const nKept = this.kept.length;
    let ended = null;

    if (this.phase === 'scan') {
      const u = Math.min(1, this._pt / SCAN_S);
      this.sweep = u;
      const sg = signsOf(g);
      const head = u * (copyLen(g) - 1);
      sg.forEach((s, k) => { if (!this.found[k] && head >= s.i + 1.5) this.found[k] = true; });
      if (u >= 1) { this.scanned = true; this.sweep = 1; ended = 'scan'; }
    } else if (this.phase === 'cut') {
      // every junk stretch in the gene, one after another; the join only runs
      // once the strip is clear, and the readout's "thrown away" figure is the
      // sum of all of them
      const nJunk = this.junks().length;
      const joinAt = CUT_S * nJunk;
      if (this._pt < joinAt) {
        this.lift = Math.max(0, Math.min(1, (this._pt - CUT_S * this.cutJ) / CUT_S));
        this.n = 0;
        if (this.cutJ + 1 < nJunk && this._pt >= CUT_S * (this.cutJ + 1)) {
          this.cutOut[this.cutJ] = true;
          this.cutJ += 1;
        }
      } else {
        this.lift = 1;
        this.n = Math.round(nKept * Math.min(1, (this._pt - joinAt) / JOIN_S));
      }
      if (this._pt >= joinAt + JOIN_S) {
        this.cutOut[nJunk - 1] = true;
        this.lift = 0;
        this.cutJ = -1;
        this.n = nKept;
        this.joined = true;
        ended = 'cut';
      }
    } else if (this.phase === 'frame') {
      this.frameT = Math.min(1, this._pt / FRAME_S);
      if (this._pt >= FRAME_S) { this.framed = true; ended = 'frame'; }
    } else if (this.phase === 'cap') {
      this.capT = Math.min(1, this._pt / CAP_S);
      this.tailT = Math.max(0, Math.min(1, (this._pt - CAP_S) / TAIL_S));
      if (this._pt >= CAP_S + TAIL_S) { this.capped = true; ended = 'cap'; }
    } else if (this.phase === 'out') {
      this.dx = (LAY.wall.x0 - 2 - LAY.msg.x0 - 14) * Math.min(1, this._pt / OUT_S);
      if (this._pt >= OUT_S) { this.out = true; ended = 'out'; }
    }

    if (!ended) return null;
    this.phase = null;
    if (this.queue.length) { this.phase = this.queue.shift(); this._pt = 0; }
    if (ended === 'out') {
      this.done[this.gi] = true;
      if (this.allDone) { this.cheer = 0; ended = 'all'; }
      else {
        const nextGen = this.done.findIndex((v) => !v);
        if (nextGen >= 0) { this.gi = nextGen; this._resume(); }
      }
    }
    return ended;
  }

  /** The strip's progress, as six little pips: four signs, then the message. */
  pips() {
    return [this.found.map(Boolean), this.joined, this.framed, this.capped && this.tailT >= 1, this.out];
  }
}

// -- The anatomy diagram, for the explain beat -------------------------------------------

export { drawProtein } from '../L06-02-02/TranscribeKit.js';

/** The real counts: the recipe pieces a gene keeps, and the letters each junk
 *  stretch holds. The explain beat's diagram is drawn from these, so the bar
 *  really does get longer as the number of junk stretches goes up. */
export const KEPT_LETTERS = 15;
export const JUNK_LETTERS = 10;

/**
 * One gene as blocks: shaded recipe pieces, plain junk stretches, to scale.
 * A gene is exons with introns between, so it opens on an exon: one leading
 * exon, then a junk stretch, then an exon, n times over. The drawn recipe
 * letters therefore total KEPT_LETTERS exactly, and the bar fills o.w.
 * o: { x, y, w, h, n (junk stretches), tag (bool: name the first of each) }
 */
export function drawBlocks(ctx, c, o) {
  const n = Math.max(1, o.n | 0);
  const total = KEPT_LETTERS + JUNK_LETTERS * n;
  const gap = 6;
  const cells = 2 * n + 1;
  const unit = (o.w - gap * (cells - 1)) / total;
  const per = KEPT_LETTERS / (n + 1);          // recipe letters in one piece
  const parts = [];
  let x = o.x;
  for (let j = 0; j <= n; j++) {
    const e = per * unit;
    parts.push({ k: 'exon', x, w: e });
    x += e + gap;
    if (j < n) {
      const iw = JUNK_LETTERS * unit;
      parts.push({ k: 'intron', x, w: iw });
      x += iw + gap;
    }
  }
  ctx.save();
  for (const p of parts) {
    // a floor so a thin piece is still a visible tile; 6 never bites at the
    // counts this diagram offers, so the bar still ends exactly on o.w
    const ww = Math.max(6, p.w);
    if (p.k === 'exon') {
      rr(ctx, p.x, o.y + 4, ww, o.h, 8);
      ctx.fillStyle = darken(mix(c.bgSurface, c.s1, 0.42), 0.35); ctx.fill();
      rr(ctx, p.x, o.y, ww, o.h, 8);
      ctx.fillStyle = mix(c.bgSurface, c.s1, 0.5); ctx.fill();
      rr(ctx, p.x + 3, o.y + 3, Math.max(2, ww - 6), 5, 2.5);
      ctx.fillStyle = alpha(lighten(c.s1, 0.35), 0.5); ctx.fill();
    } else {
      rr(ctx, p.x, o.y + 4, ww, o.h, 8);
      ctx.fillStyle = darken(mix(c.bgSurface, c.labelMuted, 0.3), 0.3); ctx.fill();
      rr(ctx, p.x, o.y, ww, o.h - 4, 8);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.34); ctx.fill();
      // a fold, so a long junk stretch reads as a long junk stretch
      ctx.save();
      ctx.strokeStyle = alpha(c.labelMuted, 0.65);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let k = 0; k <= 3; k++) {
        const yy = o.y + 8 + ((o.h - 18) * k) / 3;
        ctx.moveTo(p.x + 6, yy);
        ctx.lineTo(p.x + p.w - 6, yy);
      }
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
  return parts;
}

/** A tag above a block, on a leader. */
export function tagBlock(ctx, c, x, y, box, text, col) {
  pill(ctx, c, text, x, y, { bg: col, size: 14 });
  leader(ctx, x, y + 13, (box.x0 + box.x1) / 2, box.y0 - 3, alpha(c.labelMuted, 0.9));
}
