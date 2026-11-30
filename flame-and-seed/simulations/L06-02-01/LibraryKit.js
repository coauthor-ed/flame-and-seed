/**
 * LibraryKit - the master book, the copyist, the working page and the
 * workshop, drawn once for the three LibraryScene presets in L06-02-01
 * (Book VI.2, transcription). Not a scene: no class export.
 *
 * Two things are borrowed rather than redrawn, because they are the same
 * objects the learner already owns:
 *   - ChargaffKit (L04-08-03) for the four DNA base colours, the pairing and
 *     the bond counts, and drawBaseToken for the DNA letters on the page.
 *   - StoryKit's drawMicrobe for every enzyme in the workshop.
 * Two things are new, and deliberately so:
 *   - drawThread, the master book. ChargaffKit's drawHelix puts a 24 px
 *     letter plate on every rung; twenty-eight rungs in a 316 px book would
 *     be a wall of overlapping plates, so the book here is the bare woven
 *     thread (same two-rail cos() weave, so it is the same book) and the
 *     letters live on the working page, where they are big enough to read.
 *   - the mRNA tiles and copy bars. ChargaffKit has no U, and giving U its
 *     own colour is what lets a learner see at a glance that an A on the
 *     master comes out as a U in the copy.
 *
 * Numbers that are the scene's own, not the slide's: three recipes of five
 * letters, a 28-rung book (a human genome is three billion letters), an
 * mRNA that is cut between one and five hours after it is made. All of them
 * are on the Lens card.
 */
import {
  rr, ellipse, pill, font, mix, alpha, darken, lighten,
  drawCard, drawMicrobe, mulberry32, outBack,
} from '../shared/StoryKit.js';
import { baseCol, partnerOf, bondsOf, drawBaseToken, drawEmptyToken, mark } from '../L04-08-03/ChargaffKit.js';

// -- Letters ---------------------------------------------------------------------------------

/**
 * ChargaffKit's DNA colours and its tick/cross, re-exported so a caller in
 * this lesson never has to reach into a fourth folder. partnerOf is not
 * re-exported: this lesson pairs through PAIR_DNA, which is RNA's alphabet,
 * not DNA's.
 */
export { baseCol, bondsOf, drawBaseToken, drawEmptyToken, mark };

/** U is new in this lesson, so it takes a colour of its own. A, G and C keep
 *  ChargaffKit's, which is what makes a copied letter recognisable at a glance. */
export const RNA_KEY = { A: 's1', U: 's5', G: 's3', C: 's4' };
export const dnaCol = baseCol;
export function rnaCol(c, b) { return c[RNA_KEY[b]] ?? c.s5; }

/** The mRNA of a template strand, read left to right: pair each DNA letter
 *  (A across from T, U across from A, G across from C, C across from G). */
export const PAIR_DNA = { A: 'U', T: 'A', G: 'C', C: 'G' };
export function mrnaOf(template) { return template.split('').map((b) => PAIR_DNA[b] ?? 'A').join(''); }

// -- The lesson's own data --------------------------------------------------------------------

/**
 * Three recipes. The template is written 3' to 5' down the book, the way the
 * copyist reads it, so the mRNA is the same list of letters read left to
 * right. sprout's copy starts A-U-G, which is the real start of translation -
 * not named here, because this lesson has not reached the ribosome yet.
 */
export const RECIPES = [
  { key: 'sprout', label: 'sprout', col: 'accent', template: 'TACGC' },
  { key: 'shield', label: 'shield', col: 'warning', template: 'CATGC' },
  { key: 'builder', label: 'builder', col: 'good', template: 'GGTCA' },
].map((r) => ({ ...r, mrna: mrnaOf(r.template) }));
export const RECIPE_BY_KEY = Object.fromEntries(RECIPES.map((r) => [r.key, r]));
export const GENE_LEN = RECIPES[0].template.length;

/** The hour at which each of the ten copies has its backbone cut, in sim
 *  hours. A copy starts to fade half an hour before its cut and is gone half
 *  an hour after, so nothing pops. Real bacterial mRNA lasts minutes and
 *  eukaryotic mRNA minutes to hours; a spread over five hours is the honest
 *  shape of "within hours". */
export const BREAK_H = [1, 2, 1, 3, 2, 4, 3, 1, 4, 2];
export const HOURS = 5;
export const COPIES = BREAK_H.length;
/** 0 = just made, 1 = worn out. */
export function fadeOf(hours, i) { return Math.max(0, Math.min(1, (hours - (BREAK_H[i] - 0.5)) / 1)); }
export function wholeAt(hours) { let n = 0; for (let i = 0; i < COPIES; i++) if (fadeOf(hours, i) < 1) n++; return n; }

// -- Layout ----------------------------------------------------------------------------------

export const NUC = { x: 14, y: 46, w: 330, h: 424 };
export const COVER = { x: 52, y: 88, w: 200, h: 374 };
export const THREAD = { cx: 152, y0: 100, y1: 416, n: 28, half: 30 };
export const OPEN_HALF = 50;                 // the half-width inside the unzip bubble
export const WHEEL_HOME = { x: 96, y: 440 };
export const RIGHT = { x: 354, y: 46, w: 312, h: 424 };
export const PORE_Y = 250;
export const PAGE = { cx: 510, yT: 190, yC: 262, step: 46, r: 18 };
export const FOOT = { y: 500 };

/** Where each gene sits on the thread, and the colour that names it. */
export const GENES = RECIPES.map((r, i) => ({
  key: r.key, label: r.label, col: r.col,
  y0: [112, 220, 328][i], y1: [196, 304, 412][i],
}));
export const GENE_BY_KEY = Object.fromEntries(GENES.map((g) => [g.key, g]));
/** The y of letter k of gene g, k from 0. */
export function geneLetterY(gene, k) {
  const step = (gene.y1 - gene.y0) / (GENE_LEN - 1);
  return gene.y0 + k * step;
}
/** 0 at the top of the thread, 1 at the bottom. */
export const threadF = (y) => (y - THREAD.y0) / (THREAD.y1 - THREAD.y0);
/** The rail separation at fraction f, widened into a bubble around head. */
export function halfAt(f, head, open = 1) {
  const base = THREAD.half;
  if (open <= 0 || head == null) return base;
  const d = Math.abs(f - head) * (THREAD.y1 - THREAD.y0);
  const w = 46;
  const bump = d < w ? Math.cos((d / w) * Math.PI) * 0.5 + 0.5 : 0;
  return base + (OPEN_HALF - base) * bump * open;
}

// -- The copyist's cycle ----------------------------------------------------------------------
// One writing cycle: run to the gene, unzip, write five letters, zip shut.
// Both LibraryScene presets drive this, so the timing lives here once. The
// scale is what makes one recipe readable (1.0) and ten of them a montage
// (0.36): same four phases, same order, only slower or quicker.

export const PH = { GO: 0, OPEN: 1, WRITE: 2, SHUT: 3 };
export const CYCLE_DUR = [0.40, 0.26, 0.34, 0.26];
export const SLOW = 1.0;
export const FAST = 0.36;

export class Copyist {
  constructor(sp = SLOW) { this._sp = sp; this.reset(); }

  reset() {
    this.go = false;
    this.ph = PH.GO;
    this.t = 0;
    this.shown = 0;
    this.shownAt = -9;
    this.done = false;
    this.cycles = 0;
  }

  start() { this.reset(); this.go = true; }
  stop() { this.go = false; this.ph = PH.SHUT; this.done = true; }

  /** d seconds; clock is the scene clock, for the pop on the newest letter.
   *  Returns 'cycle' on the frame a writing cycle finishes, else null. */
  step(d, clock) {
    if (!this.go) return null;
    let ev = null, guard = 0;
    this.t += d;
    while (this.go && guard++ < 12) {
      const dur = CYCLE_DUR[this.ph] * this._sp;
      if (this.t < dur) break;
      this.t -= dur;
      if (this.ph === PH.SHUT) {
        this.done = true;
        this.cycles++;
        ev = 'cycle';
        this.ph = PH.GO;
        this.t = 0;
        this.shown = 0;
      } else this.ph++;
    }
    if (this.go && this.ph === PH.WRITE) {
      const n = Math.min(GENE_LEN, Math.floor(this.t / ((CYCLE_DUR[PH.WRITE] * this._sp) / GENE_LEN)));
      if (n > this.shown) { this.shown = n; this.shownAt = clock; }
    }
    return ev;
  }

  /** How many letters of the copy are on the page right now. */
  get letters() {
    if (this.done) return GENE_LEN;
    if (!this.go) return 0;
    if (this.ph < PH.WRITE) return 0;
    if (this.ph > PH.WRITE) return GENE_LEN;
    return this.shown;
  }

  /** Where the wheel is, and how far the helix is open under it. */
  wheel(gene) {
    if (!gene) return { x: WHEEL_HOME.x, y: WHEEL_HOME.y, open: 0, mood: 'wait', working: false };
    const first = geneLetterY(gene, 0);
    const last = geneLetterY(gene, GENE_LEN - 1);
    if (!this.go) {
      if (this.done) return { x: THREAD.cx, y: last, open: 0, mood: 'happy', working: true };
      return { x: WHEEL_HOME.x, y: WHEEL_HOME.y, open: 0, mood: 'wait', working: false };
    }
    let y = first, open = 0;
    if (this.ph === PH.GO) {
      y = WHEEL_HOME.y + (first - WHEEL_HOME.y) * outBack(Math.min(1, this.t / (CYCLE_DUR[0] * this._sp)));
    } else if (this.ph === PH.OPEN) {
      open = Math.min(1, this.t / (CYCLE_DUR[1] * this._sp));
    } else if (this.ph === PH.WRITE) {
      open = 1;
      const f = Math.min(GENE_LEN - 1, (this.t / (CYCLE_DUR[2] * this._sp)) * GENE_LEN);
      y = first + (last - first) * (f / (GENE_LEN - 1));
    } else if (this.ph === PH.SHUT) {
      open = Math.max(0, 1 - this.t / (CYCLE_DUR[3] * this._sp));
      y = last;
    }
    return { x: THREAD.cx, y, open, mood: this.ph >= PH.WRITE ? 'happy' : 'work', working: true };
  }
}

// -- The room ---------------------------------------------------------------------------------

/** The nucleus as a library room: a raised panel with one pore in its wall. */
export function drawNucleus(ctx, c, o = {}) {
  const { x, y, w, h } = NUC;
  const r = 14;
  const gap = 19;
  const py = o.poreY ?? PORE_Y;
  ctx.save();
  rr(ctx, x, y + 5, w, h, r); ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  rr(ctx, x, y, w, h, r); ctx.fillStyle = mix(c.bgSurface, c.s5, 0.09); ctx.fill();
  ctx.strokeStyle = c.s5; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  ctx.arc(x + w - r, y + r, r, Math.PI * 1.5, 0);
  ctx.moveTo(x + w, y + r); ctx.lineTo(x + w, py - gap);
  ctx.moveTo(x + w, py + gap); ctx.lineTo(x + w, y + h - r);
  ctx.arc(x + w - r, y + h - r, r, 0, Math.PI * 0.5);
  ctx.arc(x + r, y + h - r, r, Math.PI * 0.5, Math.PI);
  ctx.lineTo(x, y + r);
  ctx.stroke();
  ctx.restore();
  pill(ctx, c, 'nucleus', x + 12, y + 18, { bg: c.s5, size: 15, align: 'left' });
  if (o.pore !== false) drawPore(ctx, c, py, o.poreOpen ?? 0);
}

/** The pore in the nucleus wall: two membrane blocks and a soft glow. */
export function drawPore(ctx, c, y, open = 0) {
  const x = NUC.x + NUC.w;
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.4 * open;
  ellipse(ctx, x, y, 15 + 11 * open, 21 + 7 * open);
  ctx.fillStyle = alpha(c.accent, 0.5);
  ctx.fill();
  ctx.restore();
  for (const s of [-1, 1]) {
    const top = s < 0 ? y - 27 : y + 19;
    rr(ctx, x - 7, top, 14, 8, 4);
    ctx.fillStyle = s < 0 ? darken(c.s5, 0.3) : c.s5;
    ctx.fill();
  }
}

/** The chain and its padlock, holding the master to the library. */
export function drawChain(ctx, c, y, c2) {
  const col = c2 ?? c.warning;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(18, y); ctx.lineTo(56, y);
  ctx.strokeStyle = darken(col, 0.3); ctx.lineWidth = 2.5;
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const x = 20 + i * 12;
    ellipse(ctx, x, y, 4.5, 7);
    ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  const px = 54, py = y;
  ctx.beginPath(); ctx.arc(px + 8, py - 9, 8, Math.PI, 0);
  ctx.strokeStyle = darken(col, 0.25); ctx.lineWidth = 3.5; ctx.stroke();
  rr(ctx, px, py - 5, 20, 18, 5);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  rr(ctx, px, py - 8, 20, 18, 5);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, px + 10, py - 1, 2.2, 3.4);
  ctx.fillStyle = c.bgDeep; ctx.fill();
  ctx.restore();
}

// -- The master book --------------------------------------------------------------------------

/**
 * The book: a wooden cover, a spine, and the woven thread inside it. The
 * three gene bands are marked beside the thread and the picked one lights up.
 * o: { pick, head (a y in thread space, or null), open (0..1), lost (a rung
 *      index whose letter is gone), nicks: [y...], t }
 */
export function drawBook(ctx, c, o = {}) {
  const { x, y, w, h } = COVER;
  // cover
  ctx.save();
  rr(ctx, x, y + 5, w, h, 10); ctx.fillStyle = darken(c.wood, 0.55); ctx.fill();
  rr(ctx, x, y, w, h, 10); ctx.fillStyle = darken(c.wood, 0.34); ctx.fill();
  rr(ctx, x + 4, y + 4, 14, h - 8, 6); ctx.fillStyle = darken(c.wood, 0.52); ctx.fill();
  ctx.strokeStyle = alpha(c.wood, 0.9); ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 30, y + 14); ctx.lineTo(x + w - 14, y + 14);
  ctx.moveTo(x + 30, y + h - 14); ctx.lineTo(x + w - 14, y + h - 14);
  ctx.stroke();
  // the page edges along the fore-edge, so the cover reads as a bound book
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.moveTo(x + w - 8 - k * 4, y + 16); ctx.lineTo(x + w - 8 - k * 4, y + h - 16);
    ctx.strokeStyle = alpha(darken(c.wood, 0.5), 0.7); ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
  // the three gene bands, behind the thread
  for (const g of GENES) {
    const on = o.pick === g.key;
    const col = c[g.col];
    rr(ctx, THREAD.cx - 44, g.y0 - 8, 88, (g.y1 - g.y0) + 16, 10);
    ctx.fillStyle = mix(c.raised, col, on ? 0.34 : 0.12);
    ctx.fill();
    rr(ctx, THREAD.cx + 48, g.y0 - 4, 7, (g.y1 - g.y0) + 8, 4);
    ctx.fillStyle = on ? col : mix(c.bgSurface, c.labelMuted, 0.62);
    ctx.fill();
  }
  drawThread(ctx, c, o);
  drawChain(ctx, c, o.chainY ?? 250);
}

/**
 * The thread itself: two woven backbones and one rung per letter. Inside the
 * bubble the rails straighten and the gap opens, so the unzipped stretch
 * reads as a ladder rather than a weave. o: { head, open, lost, nicks, t }
 */
export function drawThread(ctx, c, o = {}) {
  const { cx, y0, y1, n } = THREAD;
  const head = o.head == null ? null : threadF(o.head);
  const open = o.open ?? 0;
  const rnd = mulberry32(31);
  const bonds = [];
  for (let i = 0; i < n; i++) bonds.push([2, 3, 2, 3, 2, 3, 3, 2][i % 8]);
  const at = (i) => {
    const f = i / (n - 1);
    const y = y0 + f * (y1 - y0);
    const h = halfAt(f, head, open);
    const amp = h * (0.86 - 0.8 * open);
    const cxr = amp * Math.cos(f * 3.4 * Math.PI);
    return { f, y, h, cxr };
  };
  ctx.save();
  ctx.lineCap = 'round';
  // rungs first, so the rails sit on top of them
  for (let i = 0; i < n; i++) {
    const { y, h, cxr } = at(i);
    const a = cx - h, b = cx + h;
    ctx.beginPath(); ctx.moveTo(a + 5, y); ctx.lineTo(b - 5, y);
    ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.5);
    ctx.lineWidth = 4; ctx.stroke();
    const nb = bonds[i];
    for (let k = 0; k < nb; k++) {
      const ox = cx - 3.5 + k * 7;
      ctx.beginPath(); ctx.arc(ox, y, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, 0.8); ctx.fill();
    }
  }
  // the two backbones
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let k = 0; k <= 96; k++) {
      const f = k / 96;
      const y = y0 + f * (y1 - y0);
      const h = halfAt(f, head, open);
      const amp = h * (0.86 - 0.8 * open);
      const px = cx + side * amp * Math.cos(f * 3.4 * Math.PI);
      if (k === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
    }
    ctx.strokeStyle = side < 0 ? darken(c.labelMuted, 0.3) : c.labelMuted;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  // the unzip bubble, as a soft glow behind the ladder
  if (head != null && open > 0.02) {
    const y = o.head;
    ctx.save();
    ctx.globalAlpha = 0.3 * open;
    rr(ctx, cx - OPEN_HALF - 8, y - 42, (OPEN_HALF + 8) * 2, 84, 20);
    ctx.fillStyle = alpha(c.accent, 0.45); ctx.fill();
    ctx.restore();
  }
  // nicks and a lost letter
  for (const y of (o.nicks ?? [])) {
    ctx.beginPath();
    ctx.moveTo(cx - 13, y - 6); ctx.lineTo(cx + 13, y + 6);
    ctx.moveTo(cx + 13, y - 6); ctx.lineTo(cx - 13, y + 6);
    ctx.strokeStyle = c.bad; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.lost) {
    const y = o.lost;
    drawEmptyToken(ctx, c, cx - THREAD.half, y, 9, c.bad);
    drawEmptyToken(ctx, c, cx + THREAD.half, y, 9, c.bad);
  }
  ctx.restore();
  return rnd;
}

// -- The copyist ------------------------------------------------------------------------------

/**
 * RNA polymerase, drawn as the wheel the Lens card promises: a ring, five
 * spokes, a hub with a face, and two claws that grip the thread.
 * o: { mood: 'wait' | 'work' | 'happy', spin, claws }
 */
export function drawWheel(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s5;
  const mood = o.mood ?? 'work';
  ctx.save();
  ctx.lineCap = 'round';
  // the two claws, reaching for the thread
  if (o.claws !== false) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * (r - 2), y + r * 0.5);
      ctx.lineTo(x + s * (r + 3), y + r * 1.15);
      ctx.strokeStyle = darken(col, 0.15); ctx.lineWidth = 4; ctx.stroke();
    }
  }
  // spokes, slowly turning
  const a0 = (o.spin ?? t * 0.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a0);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
    ctx.lineTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
    ctx.strokeStyle = darken(col, 0.1); ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
  // the rim
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r - 5, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.bgSurface, 0.85); ctx.lineWidth = 2; ctx.stroke();
  // the hub, with a face
  const hr = r * 0.5;
  ctx.beginPath(); ctx.arc(x, y + 2.5, hr, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, hr, 0, Math.PI * 2);
  ctx.fillStyle = c.warning; ctx.fill();
  ellipse(ctx, x - hr * 0.34, y - hr * 0.42, hr * 0.3, hr * 0.18, -0.5);
  ctx.fillStyle = lighten(c.warning, 0.6); ctx.fill();
  const blink = mood === 'happy' ? 0.35 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * hr * 0.34, y - hr * 0.1, hr * 0.15, hr * 0.19 * blink);
    ctx.fillStyle = lighten(c.warning, 0.9); ctx.fill();
    ellipse(ctx, x + s * hr * 0.34 + hr * 0.05, y - hr * 0.08, hr * 0.08, hr * 0.11 * blink);
    ctx.fillStyle = darken(c.warning, 0.8); ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'work') ctx.arc(x, y + hr * 0.34, hr * 0.24, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (mood === 'wait') { ctx.arc(x, y + hr * 0.3, hr * 0.15, 0, Math.PI * 2); ctx.closePath(); }
  else ctx.arc(x, y + hr * 0.28, hr * 0.26, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(c.warning, 0.7); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  return r;
}

/** A row or grid of little wheels, for "ten copies in a row" and "a hundred
 *  copyists": each one a spinning cross on a dot, which is all the eye needs
 *  at 6 px. */
export function drawMiniWheels(ctx, c, x0, y0, cols, rows, pitch, r, col, t) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = x0 + i * pitch, y = y0 + j * pitch;
      const a = t * 1.6 + i * 0.7 + j * 1.3;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      ctx.moveTo(x - Math.cos(a + 1.57) * r, y - Math.sin(a + 1.57) * r);
      ctx.lineTo(x + Math.cos(a + 1.57) * r, y + Math.sin(a + 1.57) * r);
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill();
    }
  }
  ctx.restore();
}

// -- Letters and copies -----------------------------------------------------------------------

/** An mRNA letter: cushion shade, body, highlight, and the letter on a plate
 *  of the letter's own colour, exactly as ChargaffKit draws a DNA letter but
 *  in RNA colours and with a pop and a fade. */
export function drawRnaTile(ctx, c, b, x, y, r, o = {}) {
  const col = rnaCol(c, b);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.38); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  if (!b) { ctx.restore(); return; }
  const pw = Math.max(24, r * 2.2);
  rr(ctx, x - pw / 2, y - pw / 2, pw, pw, pw / 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x, y - r * 0.66, r * 0.5, r * 0.13, 0);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  ctx.fillStyle = darken(col, 0.74);
  ctx.font = font(c, 800, Math.max(14, Math.round(r * 0.95)), true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(b, x, y + 1);
  ctx.restore();
}

/** One mRNA copy as a single strand: a backbone with one block per letter,
 *  in the RNA colours. Small enough to send through a pore, and its colours
 *  are the letters, so ten of them on a shelf read as ten recipes. */
export function drawCopy(ctx, c, letters, cx, y, o = {}) {
  const n = letters.length;
  const bw = o.bw ?? 11, h = o.h ?? 15, step = o.step ?? bw + 2;
  const x0 = cx - ((n - 1) * step) / 2;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.moveTo(x0 - bw / 2 - 5, y); ctx.lineTo(x0 + (n - 1) * step + bw / 2 + 5, y);
  ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.6);
  ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.stroke();
  for (let i = 0; i < n; i++) {
    const col = rnaCol(c, letters[i]);
    const bx = x0 + i * step - bw / 2;
    rr(ctx, bx, y - h / 2 + 3, bw, h, 3.5);
    ctx.fillStyle = darken(col, 0.42); ctx.fill();
    rr(ctx, bx, y - h / 2, bw, h, 3.5);
    ctx.fillStyle = col; ctx.fill();
  }
  ctx.restore();
  return { x0: x0 - bw / 2 - 5, w: (n - 1) * step + bw + 10 };
}

/** The pairing between one DNA letter on the page and the RNA letter copied
 *  across from it: a dashed pair with the right number of bonds. */
export function drawPairLink(ctx, c, dna, x, y0, y1) {
  const nb = bondsOf(dna);
  ctx.save();
  ctx.strokeStyle = alpha(c.warning, 0.85);
  ctx.lineWidth = 2.5; ctx.setLineDash([4, 5]);
  ctx.beginPath();
  for (let k = 0; k < nb; k++) {
    const ox = x - ((nb - 1) * 7) / 2 + k * 7;
    ctx.moveTo(ox, y0); ctx.lineTo(ox, y1);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// -- The workshop -----------------------------------------------------------------------------

/** A bench: a wooden top on two legs. */
export function drawBench(ctx, c, x0, x1, top, depth = 44) {
  const wood = darken(c.wood, 0.34);
  for (const x of [x0 + 12, x1 - 26]) {
    rr(ctx, x, top + 8, 14, depth, 5);
    ctx.fillStyle = darken(wood, 0.3); ctx.fill();
  }
  rr(ctx, x0, top + 4, x1 - x0, 15, 7);
  ctx.fillStyle = darken(wood, 0.4); ctx.fill();
  rr(ctx, x0, top, x1 - x0, 15, 7);
  ctx.fillStyle = wood; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + 10, top + 3.5); ctx.lineTo(x1 - 10, top + 3.5);
  ctx.strokeStyle = lighten(wood, 0.3); ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.stroke();
}

/** One workshop bay. lit bays have a worker in them. */
export function drawBay(ctx, c, x, y, w, h, o = {}) {
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = o.lit ? mix(c.bgSurface, c.good, 0.16) : mix(c.bgSurface, c.bgDeep, 0.35);
  ctx.fill();
  ctx.strokeStyle = o.lit ? c.good : alpha(c.stroke, 0.7);
  ctx.lineWidth = 2.5; ctx.stroke();
  if (o.lit) drawMicrobe(ctx, x + 26, y + h / 2, 13, o.worker ?? c.s3, o.t ?? 0, { face: true, ph: o.ph ?? 0 });
  return { cx: x + w / 2, cy: y + h / 2 };
}

/** A row of hour pips: lit up to `lit`, the rest empty rings. */
export function drawHourPips(ctx, c, x, y, n, lit, o = {}) {
  const pitch = o.pitch ?? 46, r = o.r ?? 11;
  for (let i = 0; i < n; i++) {
    const cx = x + i * pitch;
    if (i < lit) {
      ctx.beginPath(); ctx.arc(cx, y + 3, r, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.accent, 0.4); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, y, r, 0, Math.PI * 2);
      ctx.fillStyle = c.accent; ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(cx, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  return { x0: x - r, w: (n - 1) * pitch + r * 2 };
}

// -- The workshop's shelf ----------------------------------------------------------------------

export const RACK_X = [440, 580];
export const RACK_Y = [116, 156, 196, 236, 276];
export const rackSlot = (i) => ({ x: RACK_X[i % 2], y: RACK_Y[Math.floor(i / 2)] });
export const SHELF_Y = 322;

/**
 * Ten slots on the workshop's shelf, one per copy. A copy that is still whole
 * is drawn solid; one whose hour has come fades to a ghost and gets a cross.
 * The two LibraryScene presets share this, so the shelf reads the same in
 * both.
 */
export function drawRack(ctx, c, letters, made, hour) {
  for (let i = 0; i < COPIES; i++) {
    const s = rackSlot(i);
    ctx.save();
    rr(ctx, s.x - 44, s.y - 13, 88, 26, 8);
    ctx.strokeStyle = alpha(c.stroke, 0.65); ctx.lineWidth = 2; ctx.setLineDash([4, 5]);
    ctx.stroke(); ctx.restore();
    if (i >= made) continue;
    const f = fadeOf(hour, i);
    drawCopy(ctx, c, letters, s.x - 7, s.y, { alpha: 1 - f * 0.88, bw: 9, h: 13 });
    if (f > 0.55) mark(ctx, c, s.x + 34, s.y, false, 8);
  }
}

/** The hour pips and the shelf under them, shared by the two presets. */
export function drawHourRow(ctx, c, hour, t) {
  drawShelfLike(ctx, c, 384, 642, SHELF_Y);
  pill(ctx, c, "the workshop's shelf", 510, SHELF_Y + 30, { bg: c.labelMuted, size: 15 });
  drawHourPips(ctx, c, 406, 396, HOURS, hour);
  pill(ctx, c, hour >= HOURS ? 'all worn out' : `hour ${hour} of ${HOURS}`, 510, 434,
    { bg: hour >= HOURS ? c.warning : c.s5, size: 15 });
  drawMicrobe(ctx, 372, 396, 12, c.s3, t, { face: true, ph: 0.6 });
  drawMicrobe(ctx, 646, 396, 12, c.s7, t, { face: true, ph: 3.1 });
}

/** A shelf, without StoryKit's 3 px fillRect highlight - that would become the
 *  container of any chip drawn near it in the legibility heuristic. */
function drawShelfLike(ctx, c, x0, x1, y) {
  const wood = darken(c.wood, 0.34);
  rr(ctx, x0, y + 4, x1 - x0, 14, 7);
  ctx.fillStyle = darken(wood, 0.4); ctx.fill();
  rr(ctx, x0, y, x1 - x0, 14, 7);
  ctx.fillStyle = wood; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + 9, y + 3.5); ctx.lineTo(x1 - 9, y + 3.5);
  ctx.strokeStyle = lighten(wood, 0.28); ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.stroke();
}

/** The master on its way somewhere: the same book, small enough to carry. */
export function miniBook(ctx, c, x, y, o = {}) {
  const wood = darken(c.wood, 0.34);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x - 21, y - 15, 42, 32, 5);
  ctx.fillStyle = darken(wood, 0.5); ctx.fill();
  rr(ctx, x - 21, y - 19, 42, 32, 5);
  ctx.fillStyle = wood; ctx.fill();
  rr(ctx, x - 15, y - 15, 31, 24, 3);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3); ctx.fill();
  ctx.strokeStyle = c.labelMuted; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) { ctx.moveTo(x - 10, y - 8 + i * 7); ctx.lineTo(x + 11, y - 8 + i * 7); }
  ctx.stroke();
  rr(ctx, x - 21, y - 19, 8, 32, 3);
  ctx.fillStyle = darken(wood, 0.55); ctx.fill();
  if (o.lost) {
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 6); ctx.lineTo(x + 5, y + 6);
    ctx.moveTo(x + 5, y - 6); ctx.lineTo(x - 5, y + 6);
    ctx.strokeStyle = c.bad; ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.restore();
}

/** A row of count pips: one per copy, lit while it is whole. */
export function drawCountPips(ctx, c, x, y, n, on, o = {}) {
  const pitch = o.pitch ?? 16, r = o.r ?? 5;
  for (let i = 0; i < n; i++) {
    const cx = x + i * pitch;
    ctx.beginPath(); ctx.arc(cx, y + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(on[i] ? c.good : c.stroke, 0.45); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, y, r, 0, Math.PI * 2);
    ctx.fillStyle = on[i] ? c.good : mix(c.bgSurface, c.stroke, 0.4); ctx.fill();
  }
}

// -- Kabir ------------------------------------------------------------------------------------

/** Kabir, 8: the one who lends out the master. Simple on purpose - a face, a
 *  shirt and two arms, all the eye needs to read who is holding the book. */
export function drawKid(ctx, c, x, y, s, t, o = {}) {
  const skin = mix(c.warning, c.bgSurface, 0.3);
  const shirt = o.shirt ?? c.s4;
  const hair = mix(c.bgDeep, c.stroke, 0.45);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const wob = Math.sin(t * 1.6) * 0.03;
  ctx.rotate(wob);
  // legs
  for (const s2 of [-1, 1]) {
    rr(ctx, s2 * 5 - 4, 14, 8, 20, 3.5);
    ctx.fillStyle = darken(c.s8, 0.35); ctx.fill();
  }
  // body
  rr(ctx, -12, -8, 24, 26, 8);
  ctx.fillStyle = darken(shirt, 0.35); ctx.fill();
  rr(ctx, -12, -11, 24, 26, 8);
  ctx.fillStyle = shirt; ctx.fill();
  // arms: one down, one up holding the book
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-18, 8);
  ctx.moveTo(10, -6); ctx.lineTo(20, -16);
  ctx.strokeStyle = darken(shirt, 0.2); ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, -16); ctx.lineTo(24, -22);
  ctx.strokeStyle = skin; ctx.lineWidth = 6; ctx.stroke();
  // head
  ctx.beginPath(); ctx.arc(0, -26, 15, 0, Math.PI * 2);
  ctx.fillStyle = darken(skin, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -28, 15, 0, Math.PI * 2);
  ctx.fillStyle = skin; ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -28, 15, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineTo(14, -26); ctx.lineTo(-14, -26); ctx.closePath();
  ctx.fillStyle = hair; ctx.fill();
  for (const s2 of [-1, 1]) {
    ellipse(ctx, s2 * 5.4, -28, 3.6, 4.4);
    ctx.fillStyle = lighten(skin, 0.9); ctx.fill();
    ellipse(ctx, s2 * 5.4 + 1, -27.4, 1.9, 2.4);
    ctx.fillStyle = mix(c.bgDeep, c.s5, 0.2); ctx.fill();
    ellipse(ctx, s2 * 5.4 + 1.7, -28.4, 0.8, 0.8);
    ctx.fillStyle = c.label; ctx.fill();
  }
  ctx.beginPath();
  if (o.mood === 'happy') ctx.arc(0, -22, 4.6, 0.12 * Math.PI, 0.88 * Math.PI);
  else if (o.mood === 'worried') ctx.arc(0, -18, 4.4, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(0, -23, 3.4, 0.08 * Math.PI, 0.92 * Math.PI);
  ctx.strokeStyle = darken(skin, 0.65); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

// -- A panel and its header -------------------------------------------------------------------

/** The right-hand panel, with the beat's name on it. */
export function drawPanel(ctx, c, title, o = {}) {
  drawCard(ctx, c, RIGHT.x, RIGHT.y, RIGHT.w, RIGHT.h);
  if (title) pill(ctx, c, title, RIGHT.x + 12, RIGHT.y + 18, { bg: o.titleBg ?? c.s5, size: 15, align: 'left' });
}

/** A row of small chips chained by measured width, so a long label never
 *  lands on the next one. */
export function chipRow(ctx, c, items, x, y, o = {}) {
  let px = x;
  for (const it of items) {
    const box = pill(ctx, c, it.text, px, y, {
      bg: it.bg ?? c.labelMuted, size: it.size ?? 14, align: 'left', ...(it.pop ? { scale: it.pop } : {}),
    });
    px += box.w + (o.gap ?? 8);
  }
  return px;
}
