/**
 * TapeKit - the Tape of L04-07-04 (One kind of letter). One shared family:
 *   BASES, lettersFor   the four letters on the bench, in the lesson's order: A G C U
 *   baseColour          each letter's series colour
 *   countMessages       kinds to the power length: the lesson's real arithmetic
 *   digitsOf            how many digits that count has
 *   groupIndian         16777216 reads as 1,67,77,216
 *   randomTape          a tape written in the first `kinds` letters
 *   drawTile            one letter tile: cushion, flat fill, one big letter
 *   drawTape            a strip of letters standing on its sugar-phosphate backbone
 *   drawMiniTape        a small tape, for the fans and the grids
 *   drawReader          the cartoon reader: one big eye, a mouth, an antenna
 *   drawBeadRow         the reader's output, one bead per letter
 *   drawTick/drawCross  marks drawn as strokes: the course font has no glyph for either
 *   TapeBench           the one-letter model: kinds, length, write, hand over, read
 *   TapeCount           the explain model: the written tape and the distinct ones found
 * Not a scene: no class here. Re-exports StoryKit, as the other lesson kits do.
 */
import { drawBead } from '../L04-05-01/AminoKit.js';
export { drawBead };   // the reader's beads are the amino-acid beads of L04-05-01
import {
  rr, ellipse, stadium, font, alpha, mix, darken, lighten, mulberry32,
} from '../shared/StoryKit.js';

export * from '../shared/StoryKit.js';

// -- The letters --------------------------------------------------------------

export const BASES = ['A', 'G', 'C', 'U'];
const BASE_COL = { A: 's1', G: 's5', C: 's3', U: 's2' };

/** The letters the tray holds when the dial is at `kinds`. */
export function lettersFor(kinds) {
  return BASES.slice(0, kinds);
}

export function baseColour(c, sym) {
  return c[BASE_COL[sym] || 'labelMuted'];
}

export function kindWord(kinds) {
  return kinds === 1 ? 'one kind' : kinds === 2 ? 'two kinds' : 'four kinds';
}

// -- The arithmetic -----------------------------------------------------------

/** kinds to the power length. 1 ^ anything is 1, which is the whole point. */
export function countMessages(kinds, len) {
  let n = 1;
  for (let i = 0; i < len; i++) n *= kinds;
  return n;
}

/** How many digits that count has. */
export function digitsOf(kinds, len) {
  if (kinds <= 1) return 1;
  return Math.floor(len * Math.log10(kinds)) + 1;
}

/** 16777216 reads as 1,67,77,216: the crore grouping an Indian reader expects. */
export function groupIndian(n) {
  const s = String(Math.round(n));
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  let rest = s.slice(0, -3);
  const parts = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return parts.join(',') + ',' + last3;
}

/** A short label for a count, so the big number is never the only thing on screen. */
export function countNote(kinds, len) {
  const n = countMessages(kinds, len);
  if (kinds === 1) return 'one arrangement';
  if (n < 1e6) return 'many more messages';
  if (n < 1e9) return `about ${Math.round(n / 1e6)} million`;
  return `${kinds} to the power ${len}`;
}

/** Font size for a big readout, so a thirteen-digit number still fits its card. */
export function countFont(n) {
  const d = String(n).length;
  return d <= 4 ? 36 : d <= 7 ? 30 : d <= 10 ? 24 : 18;
}

export function randomTape(kinds, len, rnd) {
  const pool = lettersFor(kinds);
  let s = '';
  for (let i = 0; i < len; i++) s += pool[Math.floor(rnd() * pool.length) % pool.length];
  return s;
}

// -- Numbers the lesson previews ---------------------------------------------

/** A piece of a seed's tape: millions of letters, in four kinds (the whole tape is hundreds of millions). */
export const SEED_LETTERS = 3000000;
/** Atoms in a person, the yardstick the count of possible tapes is set against. */
export const ATOMS_IN_YOU = 7e27;

// -- Shapes -------------------------------------------------------------------

/**
 * A rounded-rect path built by hand, for cushion shades only. The legibility
 * checker pairs a label with the smallest roundRect/fillRect around it, and a
 * cushion is exactly the tile's size, so a cushion drawn with rr() would win
 * the tie (it is recorded first) and every letter would be read as dark ink on
 * a dark shade. Built by hand it is not a panel, which is what a shadow wants
 * to be.
 */
function cushionPath(ctx, x, y, w, h, r) {
  const k = Math.max(0.5, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.arcTo(x + w, y, x + w, y + k, k);
  ctx.lineTo(x + w, y + h - k);
  ctx.arcTo(x + w, y + h, x + w - k, y + h, k);
  ctx.lineTo(x + k, y + h);
  ctx.arcTo(x, y + h, x, y + h - k, k);
  ctx.lineTo(x, y + k);
  ctx.arcTo(x, y, x + k, y, k);
  ctx.closePath();
}

// -- Marks --------------------------------------------------------------------

/** A tick, drawn as two strokes: the course font has no glyph for one. */
export function drawTick(ctx, x, y, s, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(3, s * 0.3);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.55, y + s * 0.05);
  ctx.lineTo(x - s * 0.15, y + s * 0.45);
  ctx.lineTo(x + s * 0.6, y - s * 0.5);
  ctx.stroke();
  ctx.restore();
}

/** A cross, drawn as two strokes. */
export function drawCross(ctx, x, y, s, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(3, s * 0.3);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.45, y - s * 0.45);
  ctx.lineTo(x + s * 0.45, y + s * 0.45);
  ctx.moveTo(x + s * 0.45, y - s * 0.45);
  ctx.lineTo(x - s * 0.45, y + s * 0.45);
  ctx.stroke();
  ctx.restore();
}

// -- The tape itself ----------------------------------------------------------

/**
 * One letter tile. o: { dim, on, pop } - dim greys a letter the dial does not
 * have, on marks the one being written, pop grows it as it lands.
 */
export function drawTile(ctx, c, sym, x, y, w, h, o = {}) {
  const s = o.pop ?? 1;
  const w2 = w * s, h2 = h * s;
  const dx = x + (w - w2) / 2, dy = y + (h - h2) / 2;
  const col = o.dim ? mix(c.bgSurface, c.labelMuted, 0.28) : baseColour(c, sym);
  cushionPath(ctx, dx, dy + 4, w2, h2, 7);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, dx, dy, w2, h2, 7);
  ctx.fillStyle = col;
  ctx.fill();
  cushionPath(ctx, dx + 3, dy + 3, Math.max(3, w2 - 6), Math.max(3, h2 * 0.15), 3);
  ctx.fillStyle = alpha(lighten(col, 0.55), o.dim ? 0.4 : 0.8);
  ctx.fill();
  ctx.fillStyle = o.dim ? c.label : c.bgDeep;
  ctx.font = font(c, 800, Math.round(h2 * 0.56), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sym, dx + w2 / 2, dy + h2 * 0.56);
}

/** Sugar-phosphate backbone: one uniform rail with a nub under every letter. */
function drawBackbone(ctx, c, x, y, w, n, step) {
  const by = y;
  stadium(ctx, x - 10, by + 4, w + 20, 13);
  ctx.fillStyle = darken(c.raised, 0.4);
  ctx.fill();
  stadium(ctx, x - 10, by, w + 20, 13);
  ctx.fillStyle = mix(c.raised, c.glass, 0.35);
  ctx.fill();
  ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.5);
  ctx.fillRect(x - 4, by + 3, w + 8, 3);
  ctx.fillStyle = mix(c.s5, c.bgDeep, 0.15);
  for (let i = 0; i < n; i++) {
    const nx = x + i * step + step / 2 - 4;
    rr(ctx, nx, by - 5, 8, 8, 3);
    ctx.fill();
  }
}

/**
 * A tape: letters standing on their backbone. o: {
 *   x, y, tw, th, gap, dimFrom (letters past this are dimmed), on (index lit),
 *   alpha, dim, label }
 */
export function drawTape(ctx, c, letters, o = {}) {
  const tw = o.tw ?? 28, th = o.th ?? 32, gap = o.gap ?? 3;
  const step = tw + gap;
  const w = Math.max(0, letters.length * step - gap);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawBackbone(ctx, c, o.x, o.y + th + 2, w, letters.length, step);
  for (let i = 0; i < letters.length; i++) {
    const used = o.dimFrom != null && i >= o.dimFrom;
    drawTile(ctx, c, letters[i], o.x + i * step, o.y, tw, th, {
      dim: o.dim || used, pop: i === o.on ? 1.12 : 1,
    });
  }
  ctx.restore();
  return w;
}

/** A small tape for the fans and the grids of the explain slide. */
export function drawMiniTape(ctx, c, letters, x, y, tw = 16, th = 18, o = {}) {
  return drawTape(ctx, c, letters, { x, y, tw, th, gap: 2, ...o });
}

// -- The reader ---------------------------------------------------------------

/**
 * The cartoon reader: one big eye, a mouth that opens, an antenna with a bead.
 * mood: 'idle' | 'read' | 'same' | 'wow'. Drawn from primitives, no transforms
 * around the text, because the course font measures in canvas coordinates.
 */
export function drawReader(ctx, c, x, y, s, t, o = {}) {
  const mood = o.mood ?? 'idle';
  const open = mood === 'read' || mood === 'wow' ? 1 : 0;
  const bw = 82 * s, bh = 66 * s;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // antenna, behind the body
  ctx.strokeStyle = darken(c.s7, 0.4);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - bh / 2 + 4);
  ctx.lineTo(x + Math.sin(t * 2.2) * 4 * s, y - bh / 2 - 16 * s);
  ctx.stroke();
  const beadY = y - bh / 2 - 18 * s;
  ctx.beginPath();
  ctx.arc(x + Math.sin(t * 2.2) * 4 * s, beadY, 5.5 * s, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  // body: cushion then flat fill
  cushionPath(ctx, x - bw / 2, y - bh / 2 + 5 * s, bw, bh, 14 * s);
  ctx.fillStyle = darken(c.s7, 0.4);
  ctx.fill();
  rr(ctx, x - bw / 2, y - bh / 2, bw, bh, 14 * s);
  ctx.fillStyle = c.s7;
  ctx.fill();
  rr(ctx, x - bw / 2 + 5 * s, y - bh / 2 + 4 * s, bw - 10 * s, 8 * s, 4 * s);
  ctx.fillStyle = alpha(lighten(c.s7, 0.6), 0.7);
  ctx.fill();
  // side knobs
  for (const sx of [-1, 1]) {
    ellipse(ctx, x + sx * (bw / 2 - 3 * s), y + 14 * s, 7 * s, 9 * s);
    ctx.fillStyle = darken(c.s7, 0.25);
    ctx.fill();
  }
  // the eye: big, with a sparkle, and a lid when the reader has nothing new
  const ex = x, ey = y - 6 * s, er = 16 * s;
  const blink = Math.sin(t * 1.4) > 0.985 ? 0.18 : 1;
  ellipse(ctx, ex, ey, er, er * 0.92 * blink);
  ctx.fillStyle = lighten(c.s7, 0.85);
  ctx.fill();
  const pr = mood === 'wow' ? er * 0.4 : er * 0.5;
  ellipse(ctx, ex, ey + 1 * s, pr, pr * 1.05 * blink);
  ctx.fillStyle = darken(c.s7, 0.8);
  ctx.fill();
  ellipse(ctx, ex - pr * 0.3, ey - pr * 0.4, pr * 0.36, pr * 0.3 * blink);
  ctx.fillStyle = lighten(c.s7, 0.95);
  ctx.fill();
  if (mood === 'same') {
    // a lid comes down over the eye: nothing new to look at
    rr(ctx, ex - er, ey - er * 0.95, er * 2, er * 1.12, 6 * s);
    ctx.fillStyle = c.s7;
    ctx.fill();
    ctx.strokeStyle = darken(c.s7, 0.55);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ex - er * 0.8, ey - er * 0.2);
    ctx.lineTo(ex + er * 0.8, ey - er * 0.2);
    ctx.stroke();
  }
  // the mouth
  const my = y + 20 * s;
  const mw = (mood === 'wow' ? 26 : 20) * s;
  const mh = (open ? (mood === 'wow' ? 17 : 12) : 3) * s;
  ellipse(ctx, x, my, mw / 2, mh / 2);
  ctx.fillStyle = darken(c.s7, 0.62);
  ctx.fill();
  if (open) {
    ellipse(ctx, x, my + mh * 0.18, mw / 2 - 4 * s, Math.max(2, mh / 2 - 4 * s));
    ctx.fillStyle = mix(c.s6, c.bgDeep, 0.25);
    ctx.fill();
  }
  ctx.restore();
}

/** The reader's output: one bead per letter, in a grid that fits the card. */
export function drawBeadRow(ctx, c, letters, x, y, w, cols, r, o = {}) {
  const n = letters.length;
  const rows = Math.max(1, Math.ceil(n / cols));
  const dx = w / cols;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const inRow = Math.min(cols, n - row * cols);
    const cx = x + (w - inRow * dx) / 2 + (col + 0.5) * dx;
    const cy = y + row * (r * 2 + 7);
    if (o.empty) {
      // a waiting slot: an empty ring, no face, so it never reads as a result
      ellipse(ctx, cx, cy, r, r);
      ctx.fillStyle = mix(c.bgSurface, c.raised, 0.45);
      ctx.fill();
      ctx.strokeStyle = alpha(c.labelMuted, 0.8);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      continue;
    }
    drawBead(ctx, c, cx, cy, r, {
      t: o.t ?? 0, ph: i, bob: false, face: o.face ?? 'happy',
      col: baseColour(c, letters[i]), alpha: o.alpha,
    });
  }
  return rows * (r * 2 + 7);
}

// -- The one-letter model -----------------------------------------------------

export const TAPE_LENGTHS = [4, 12];
export const DEFAULT_LEN = 12;
const PER_BEAD = 0.07;        // one bead out of the reader every 70 ms
const TAIL = 0.45;            // and a moment to look at the last one

/**
 * kinds letters, a length, a tape being written, a reader reading it out.
 * reset() is called by the scene on every stage change; step(d) returns 'read'
 * when a read finishes, and the phase always comes to rest.
 */
export class TapeBench {
  constructor(seed = 7) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.rnd = mulberry32(this.seed);
    this.kinds = 1;
    this.len = DEFAULT_LEN;
    this.tape = '';
    this.phase = 'ready';      // ready | reading
    this.t = 0;
    this.out = [];
    this.shown = 0;
    this.reads = 0;
    this.lastRead = null;
    this.sameAsLast = false;
    this.heard = new Set();
  }

  get busy() { return this.phase === 'reading'; }

  get possible() { return countMessages(this.kinds, this.len); }

  setKinds(k) {
    if (k === this.kinds) return;
    this.kinds = k;
    this.write();
  }

  setLen(n) {
    const v = Number(n);
    if (!Number.isFinite(v) || v === this.len) return;
    this.len = v;
    this.write();
  }

  /** Write a whole tape. With one kind this always gives the same tape. */
  write() {
    this.tape = randomTape(this.kinds, this.len, this.rnd);
    this.phase = 'ready';
    this.t = 0;
    this.out = [];
    this.shown = 0;
  }

  /** Write one letter at the end of the tape, at the next free position. */
  push(sym) {
    if (this.phase === 'reading') return;
    if (this.tape.length >= this.len) return;
    if (!lettersFor(this.kinds).includes(sym)) return;
    this.tape += sym;
  }

  /** Which letter comes next, for the tray: the next free slot. */
  get atEnd() { return this.tape.length >= this.len; }

  hand() {
    if (this.phase === 'reading' || this.tape.length === 0) return;
    this.phase = 'reading';
    this.t = 0;
    this.out = [];
    this.shown = 0;
  }

  step(d) {
    if (this.phase !== 'reading') return null;
    this.t += d;
    this.shown = Math.min(this.tape.length, Math.floor(this.t / PER_BEAD));
    if (this.t > this.tape.length * PER_BEAD + TAIL) {
      this.out = this.tape.split('');
      this.shown = this.tape.length;
      this.sameAsLast = this.lastRead === this.tape;
      this.lastRead = this.tape;
      this.heard.add(this.tape);
      this.reads += 1;
      this.phase = 'ready';
      return 'read';
    }
    return null;
  }

  /** The verdict for the read that just finished: null until there is one. */
  get verdict() {
    if (this.reads === 0) return null;
    return this.sameAsLast ? 'same' : 'new';
  }
}

// -- The explain model --------------------------------------------------------

/**
 * The explain slide's count: the tape that is written, and the distinct tapes
 * the learner has found so far. With four kinds a repeat is rare, so the count
 * climbs; with one kind it could never move. `max` is how many the scene draws,
 * so the count can never outrun the grid beside it.
 */
export class TapeCount {
  constructor(seed = 11, max = 12) {
    this.seed = seed;
    this.max = max;
    this.reset();
  }

  reset() {
    this.rnd = mulberry32(this.seed);
    this.tape = 'GGCA';
    this.distinct = ['AGCU', 'GGCA'];
    this.found = this.distinct.length;
    this.repeats = 0;
    this.lastWasNew = true;
  }

  write() {
    const t = randomTape(4, 4, this.rnd);
    this.tape = t;
    if (this.distinct.includes(t)) {
      this.repeats += 1;
      this.lastWasNew = false;
      return 'repeat';
    }
    if (this.distinct.length < this.max) {
      this.distinct.push(t);
      this.found = this.distinct.length;
    }
    this.lastWasNew = true;
    return 'new';
  }
}
