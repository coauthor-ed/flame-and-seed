/**
 * WordCounterKit - lesson VI.3, "How many words?": the four letters on the
 * message, the tray of words, the twenty beads from IV.5, the counting ladder,
 * and Kabir's overlapping code.
 *
 * Not a scene: nothing here extends StoryScene. The three scene files drive it.
 *
 * The numbers are the sim's own, and they are the lesson's arithmetic:
 *   four letters (A, U, G, C), so a word of n letters has 4^n words:
 *   4, 16, 64, 256.  Twenty beads, so 4 and 16 cannot name them all and 64 can,
 *   with 44 to spare.  A 4-letter word makes the message 4/3 as long - a third
 *   longer - which is what slide s03 beat 3 says.
 *
 * Kabir's stand-in codon table: 20 beads, 64 codons, the first letter picking
 * one of five beads and the second and third letters giving the synonyms (16
 * codons over 5 beads, sizes 2/3/4/4/3, so 44 codons are synonyms - the 44 spares
 * the previous slide counts).  Nobody had read a real codon when this counting
 * was done, so the table is a stand-in and the counting, not the table, is the
 * argument: with overlapping words an n-bead recipe needs only an n+2 letter
 * message, so at most 4^(n+2) of the 20^n recipes can be spelled - one in eight
 * at best, and this table spells 384 of the 8000 three-bead recipes.  With no
 * overlap every bead can follow every bead, so all 8000 are spellable.
 */
import {
  rr, ellipse, font, mix, alpha, lighten, darken, mulberry32, stadium,
} from '../shared/StoryKit.js';

// -- The lesson's numbers ---------------------------------------------------------

export const LETTERS = ['A', 'U', 'G', 'C'];
const LETTER_KEY = { A: 's1', U: 's2', G: 's3', C: 's5' };   // s4 is the protein pink, kept for beads
export const LETTER_NEXT = { A: 'U', U: 'G', G: 'C', C: 'A' };
export function letterCol(c, ch) { return c[LETTER_KEY[ch]] || c.s1; }
export function letterIdx(ch) { return LETTERS.indexOf(ch); }

export const BEAD_N = 20;
export const BEAD_KEY = 'meat';          // the twenty beads are the protein colour

export const TRAY_COLS = 8;
export const TRAY_ROWS = 8;
export const TRAY_SLOTS = TRAY_COLS * TRAY_ROWS;
export const TILE_W = 42, TILE_H = 22, TILE_DX = 46, TILE_DY = 30;

export function wordCount(n) { return 4 ** n; }

const WORD_CACHE = new Map();
/** Every word of n letters, in A,U,G,C count-up order. */
export function words(n) {
  if (!WORD_CACHE.has(n)) {
    const out = [];
    for (let k = 0; k < wordCount(n); k++) {
      let s = '';
      for (let i = n - 1; i >= 0; i--) s += LETTERS[(k >> (2 * i)) & 3];
      out.push(s);
    }
    WORD_CACHE.set(n, out);
  }
  return WORD_CACHE.get(n);
}

/** The four rungs, with the multiplication the slide writes out. */
export const RUNGS = [
  { n: 1, mult: '4', count: 4 },
  { n: 2, mult: '4 \u00d7 4', count: 16 },
  { n: 3, mult: '4 \u00d7 4 \u00d7 4', count: 64 },
  { n: 4, mult: '4 \u00d7 4 \u00d7 4 \u00d7 4', count: 256 },
];

/** How many words are left over once the twenty beads have their word. */
export function spareCount(n) { return Math.max(0, wordCount(n) - Math.min(BEAD_N, wordCount(n))); }

// -- Drawing: the four letters ------------------------------------------------------

/** One letter tile: flat fill, 3px cushion, one highlight, the letter in deep ink. */
export function drawLetter(ctx, c, x, y, w, h, ch, o = {}) {
  const col = o.col || letterCol(c, ch);
  const lift = o.lift ?? 3;
  stadium(ctx, x, y + lift, w, h);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, Math.min(9, h / 2));
  ctx.fillStyle = col;
  ctx.fill();
  if (o.gloss !== false) {
    rr(ctx, x + 3, y + 2, w - 6, Math.max(2, h * 0.22), 3);
    ctx.fillStyle = alpha(lighten(col, 0.65), 0.75);
    ctx.fill();
  }
  const px = o.size || Math.min(h - 6, 20);
  const pop = o.pop ?? 1;
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, Math.round(px * pop), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ch, x + w / 2, y + h / 2 + 1);
}

/** A word tile: one plate, the word in it, coloured by its first letter. */
export function drawWord(ctx, c, x, y, w, h, word, o = {}) {
  const col = o.col || (word ? mix(letterCol(c, word[0]), c.bgSurface, 0.55) : c.raised);
  stadium(ctx, x, y + 3, w, h);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, Math.min(9, h / 2));
  ctx.fillStyle = col;
  ctx.fill();
  if (o.mark) {                       // a tick or a cross in the corner
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (o.mark === 'tick') {
      ctx.moveTo(x + w - 13, y + h / 2); ctx.lineTo(x + w - 9, y + h / 2 + 4); ctx.lineTo(x + w - 4, y + h / 2 - 5);
    } else {
      ctx.moveTo(x + w - 12, y + h / 2 - 4); ctx.lineTo(x + w - 5, y + h / 2 + 4);
      ctx.moveTo(x + w - 5, y + h / 2 - 4); ctx.lineTo(x + w - 12, y + h / 2 + 4);
    }
    ctx.stroke();
  }
  if (!word) return null;
  const px = o.size || Math.min(h - 5, 15);
  const pop = o.pop ?? 1;
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, Math.round(px * pop));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(word, x + w / 2, y + h / 2 + 1);
  return { x, y, w, h };
}

/** An empty slot in the tray: a dashed-looking outline, drawn as a stroke. */
export function drawSlot(ctx, c, x, y, w, h, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.a ?? 0.5;
  rr(ctx, x + 1, y + 1, w - 2, h - 2, Math.min(9, h / 2));
  ctx.strokeStyle = o.col || alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// -- Drawing: the beads --------------------------------------------------------------

/**
 * One bead from IV.5: a protein-coloured ball with a cushion, a highlight, a
 * face. mood: 'ok' (smiling), 'x' (cross eyes, for a recipe that cannot be
 * spelled), 'wait' (no face, for a bead the reader has not reached).
 * ghost: true draws it hollow, as a bead with no name yet.
 */
export function drawBead(ctx, c, x, y, r, o = {}) {
  const col = o.col || c[BEAD_KEY];
  if (o.ghost) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.stroke, 0.22);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (o.ring) {                       // a bead the reader just moved wears a ring
    ctx.beginPath();
    ctx.arc(x, y, r + 3.5, 0, Math.PI * 2);
    ctx.strokeStyle = o.ring;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.7), 0.85);
  ctx.fill();
  if (o.mood === 'x') {
    ctx.strokeStyle = darken(col, 0.72);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.34 - 3.5, y - r * 0.12 - 3.5);
      ctx.lineTo(x + s * r * 0.34 + 3.5, y - r * 0.12 + 3.5);
      ctx.moveTo(x + s * r * 0.34 + 3.5, y - r * 0.12 - 3.5);
      ctx.lineTo(x + s * r * 0.34 - 3.5, y - r * 0.12 + 3.5);
      ctx.stroke();
    }
  } else if (o.face !== false) {
    const ex = r * 0.3, ey = -r * 0.05, er = Math.max(1.6, r * 0.2);
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * ex, y + ey, er, er * 1.15);
      ctx.fillStyle = lighten(col, 0.9);
      ctx.fill();
      ellipse(ctx, x + s * ex + er * 0.28, y + ey + er * 0.2, er * 0.55, er * 0.6);
      ctx.fillStyle = darken(col, 0.78);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.26, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(col, 0.68);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** The name tag that hangs under a bead: the word it was given, or an empty slot. */
export function drawTag(ctx, c, x, y, w, h, text, o = {}) {
  if (!text) { drawSlot(ctx, c, x, y, w, h, { a: 0.7 }); return; }
  const pop = o.pop ?? 1;
  rr(ctx, x, y + 2, w, h, 7);
  ctx.fillStyle = darken(c.raised, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 7);
  ctx.fillStyle = o.col || c.raised;
  ctx.fill();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, Math.round(14 * pop));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
}

// -- Drawing: furniture --------------------------------------------------------------

/** The mRNA strip: letters on a ribbon, with a bracket under each group of n. */
export function drawStrip(ctx, c, x, y, pitch, letters, o = {}) {
  const n = o.n || 1;
  const tw = pitch - 4, th = o.h || 26;
  rr(ctx, x - 8, y - 6, letters.length * pitch + 12, th + 12, 10);
  ctx.fillStyle = alpha(c.raised, 0.9);
  ctx.fill();
  for (let i = 0; i < letters.length; i++) {
    drawLetter(ctx, c, x + i * pitch, y, tw, th, letters[i], { size: o.size || 15 });
  }
  if (o.n) {
    ctx.strokeStyle = o.bracket || alpha(c.accent, 0.9);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let g = 0; g * n < letters.length; g++) {
      const x0 = x + g * n * pitch - 2;
      const x1 = x0 + n * pitch - 2;
      ctx.beginPath();
      ctx.moveTo(x0, y + th + 10);
      ctx.lineTo(x0, y + th + 5);
      ctx.lineTo(x1 - 3, y + th + 5);
      ctx.arc(x1 - 3, y + th + 10, 3, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(x0, y + th + 10);
      ctx.stroke();
    }
  }
}

/** A number readout card: a small label over a big number. */
export function drawReadout(ctx, c, x, y, w, h, label, value, o = {}) {
  rr(ctx, x, y + 3, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = o.tone ? mix(c.bgSurface, o.tone, 0.16) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = o.tone ? mix(c.bgSurface, o.tone, 0.7) : alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + 17);
  ctx.fillStyle = o.tone || c.label;
  ctx.font = font(c, 800, 22, true);
  ctx.fillText(String(value), x + w / 2, y + 40);
}

/** A bar that grows from the left, with a cushion shade under it. */
export function drawBar(ctx, c, x, y, w, h, col, o = {}) {
  const ww = Math.max(o.min ?? 0, w);
  stadium(ctx, x, y + 3, ww, h);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x, y, ww, h, h / 2);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x + 4, y + 2, Math.max(2, ww - 8), Math.max(2, h * 0.24), 3);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.7);
  ctx.fill();
}

/** The progress bar under the tray while the words are being listed. */
export function drawProgress(ctx, c, x, y, w, h, frac, col) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.raised, 0.7);
  ctx.fill();
  if (frac > 0) drawBar(ctx, c, x, y, w * Math.max(0.02, frac), h, col, { min: 4 });
}

// -- The counting model: WordCounterScene --------------------------------------------

const LIST_MIN_S = 0.6;
const LIST_RATE = 64;          // words per second once the run is longer than LIST_MIN_S
const GIVE_STEP = 0.11;        // seconds per word handed to a bead
const SETTLE_S = 0.5;

/**
 * The observe experiment: choose a word length, list every word of that length,
 * then hand the words to the twenty beads.
 */
export class WordRun {
  constructor() { this.reset(1); }

  reset(n = 1) {
    this.n = n;
    this.total = wordCount(n);
    this.list = words(n);
    this.listed = 0;
    this.page = 0;
    this.follow = true;
    this.named = 0;
    this.phase = 'idle';        // idle | listing | listed | giving | settling | done
    this.giveT = 0;
    this.settleT = 0;
    this.dur = Math.max(LIST_MIN_S, this.total / LIST_RATE);
  }

  get pages() { return Math.max(1, Math.ceil(this.total / TRAY_SLOTS)); }
  get want() { return Math.min(BEAD_N, this.total); }
  get spares() { return Math.max(0, this.total - this.want); }
  get unnamed() { return BEAD_N - this.named; }
  /** The word bead i was given, or '' while it has none. */
  wordFor(i) { return i < this.named ? this.list[i] : ''; }
  /** A tray tile pops as the listing front passes it, and only while it runs.
   *  Named apart from popFor(i) below: both were called popFor, and the second
   *  silently won, so the tile's own curve was unreachable. */
  tilePopFor(k) {
    if (this.phase !== 'listing') return 1;
    const u = (this.listed - 1 - k) / 6;
    return u >= 0 && u < 1 ? 1 + 0.4 * (1 - u) * (1 - u) : 1;
  }
  /** Pop scale for the i-th bead's tag: 1 until it lands, then it settles. */
  popFor(i) {
    if (i >= this.named) return 1;
    const u = (this.giveT - i * GIVE_STEP) / 0.4;
    return u >= 0 && u < 1 ? 1 + 0.35 * (1 - u) * (1 - u) : 1;
  }

  startList() { if (this.phase === 'idle') this.phase = 'listing'; }
  startGive() { if (this.phase === 'listed') { this.phase = 'giving'; this.giveT = 0; this.named = 0; } }

  turnPage(dir = 1) {
    if (this.pages < 2) return;
    this.page = Math.max(0, Math.min(this.pages - 1, this.page + dir));
    this.follow = false;
  }

  /** Advances the run; returns 'listed' or 'gave' on the frame a phase ends. */
  step(d) {
    if (this.phase === 'listing') {
      this.listed = Math.min(this.total, this.listed + (this.total / this.dur) * d);
      if (this.follow) this.page = Math.min(this.pages - 1, Math.floor(this.listed / TRAY_SLOTS));
      if (this.listed >= this.total - 1e-6) { this.listed = this.total; this.phase = 'listed'; return 'listed'; }
    } else if (this.phase === 'giving') {
      this.giveT += d;
      this.named = Math.min(this.want, Math.floor(this.giveT / GIVE_STEP) + 1);
      if (this.named >= this.want) { this.phase = 'settling'; this.settleT = 0; }
    } else if (this.phase === 'settling') {
      this.settleT += d;
      if (this.settleT >= SETTLE_S) { this.phase = 'done'; return 'gave'; }
    }
    return '';
  }

  busy() { return this.phase === 'listing' || this.phase === 'giving' || this.phase === 'settling'; }
}

// -- The counting model: WordCounterScene-labelled ------------------------------------

const RUNG_S = [0.9, 1.3, 1.9, 2.6];      // seconds one rung takes to count on screen

/** The explain ladder: counts 4, 16, 64, 256 up the rungs, bead by bead. */
export class RungLadder {
  constructor() { this.n = 1; this.t = 0; }
  set(n) { this.n = Math.max(1, Math.min(4, n)); this.t = 0; }
  again() { this.t = 0; }
  get dur() { return RUNG_S[this.n - 1]; }
  /** Smoothed progress 0..1 of the counting. */
  get u() { return Math.min(1, this.t / this.dur); }
  get count() { const u = this.u; return RUNGS[this.n - 1].count * (u * u * (3 - 2 * u)); }
  get whole() { return Math.floor(this.count); }
  get named() { return Math.min(BEAD_N, this.whole); }
  get spares() { return Math.max(0, this.whole - BEAD_N); }
  /** Pop scale for the i-th bead, from the count sweeping past it. */
  popFor(i) {
    const u = (this.count - i) / 3;
    return u >= 0 && u < 1 ? 1 + 0.3 * (1 - u) * (1 - u) : 1;
  }
  step(d) { if (this.t < this.dur) this.t = Math.min(this.dur, this.t + d); }
  busy() { return this.t < this.dur; }
}

// -- Kabir's overlapping code -----------------------------------------------------------

/** First letter picks one of five beads; second and third give the synonyms. */
const CODON_PAT = [0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4];
export const CODON_TABLE = Array.from({ length: 64 }, (_, k) =>
  ((k >> 4) & 3) * 5 + CODON_PAT[((k >> 2) & 3) * 4 + (k & 3)]);

/** The message on screen: twelve letters, read 3 at a time (four beads) or shifted by one (ten beads). */
export const MSG = 'AUGCAAGGUUCA';
export const MSG_N = MSG.length;
/** The letter the "change one letter" button touches. A middle letter belongs to
 *  three overlapping codons and to one non-overlapping codon, so changing it
 *  moves one bead in the real code and three in Kabir's. */
export const CHANGE_I = 4;
/** Recipes in the bin, drawn once from all 20^3 three-bead recipes (seed 10). */
export const BIN_N = 20;
export const BIN_SEED = 10;

function enc(str) { return str.split('').map((ch) => letterIdx(ch)); }

/** The beads a message reads as: step 3 (no overlap) or step 1 (Kabir's overlap). */
export function readBeads(msg, step) {
  const m = enc(msg);
  const out = [];
  for (let i = 0; i + 2 < m.length; i += step) out.push(CODON_TABLE[m[i] * 16 + m[i + 1] * 4 + m[i + 2]]);
  return out;
}

/** The codon indices a message reads as, for the frame drawn under the strip. */
export function readStarts(step) {
  const out = [];
  for (let i = 0; i + 2 < MSG_N; i += step) out.push(i);
  return out;
}

const SPELL = (() => {
  const two = new Set(), three = new Set();
  for (let m = 0; m < 4 ** 4; m++) {
    const a = (m >> 6) & 3, b = (m >> 4) & 3, c = (m >> 2) & 3, d = m & 3;
    two.add(`${CODON_TABLE[a * 16 + b * 4 + c]},${CODON_TABLE[b * 16 + c * 4 + d]}`);
  }
  for (let m = 0; m < 4 ** 5; m++) {
    const seq = [];
    for (let i = 0; i < 3; i++) {
      const a = (m >> (2 * (4 - i))) & 3, b = (m >> (2 * (3 - i))) & 3, c = (m >> (2 * (2 - i))) & 3;
      seq.push(CODON_TABLE[a * 16 + b * 4 + c]);
    }
    three.add(seq.join(','));
  }
  return { two, three, threeCount: three.size };
})();
/** How many three-bead recipes Kabir's table can spell at all: 384 of 8000. */
export const SPELLABLE_3 = SPELL.threeCount;
export const RECIPES_3 = BEAD_N ** 3;
export const MESSAGES_3 = 4 ** 5;

const BIN = (() => {
  const rnd = mulberry32(BIN_SEED);
  const seen = new Set(), out = [];
  let guard = 0;
  while (out.length < BIN_N && guard++ < 5000) {
    const r = [0, 1, 2].map(() => Math.floor(rnd() * BEAD_N));
    const key = r.join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
})();
export function binRecipe(i) { return BIN[i]; }

const SPELL_STEP = 0.26;
const SPELL_TAIL = 0.5;
const READ_STEP = 0.12;
const READ_S = 1.2;
const FLASH_S = 2.2;

/**
 * The what-if: the same message read two ways, and the bin of twenty recipes
 * the code has to spell. mode 'on' is Kabir's overlap (step 1), 'off' is the
 * real code (step 3, so any bead can follow any bead).
 */
export class Overlap {
  constructor() {
    this.msg = MSG;
    this.mode = 'on';
    this.filled = 0;
    this.phase = 'idle';          // idle | reading | spelling | settling | done
    this.afterRead = 'idle';
    this.t = 0;
    this.readT = 0;
    this._cursor = 0;
    this.settleT = 0;
    this.changed = 0;
    this.moved = [];
    this.changeT = -1;
  }

  get readStep() { return this.mode === 'on' ? 1 : 3; }   // named readStep: step() is the tick
  get beads() { return readBeads(this.msg, this.readStep); }
  get starts() { return readStarts(this.readStep); }
  /** Which codon the reader's frame is on: it sweeps the message on every run. */
  get cursor() {
    const n = this.starts.length;
    if (this.phase === 'reading') return Math.max(0, Math.min(n - 1, Math.floor(this.readT / READ_STEP)));
    return this._cursor;
  }
  /** How many beads a recipe's leading run can reach under the current frame. */
  prefixOf(r) {
    if (this.mode === 'off') return r.length;
    if (SPELL.three.has(r.join(','))) return 3;
    if (SPELL.two.has(r.slice(0, 2).join(','))) return 2;
    return 1;
  }

  setMode(m) {
    this.mode = m;
    this.filled = 0;
    this.phase = 'idle';
    this.t = 0;
    this.readT = 0;
    this._cursor = 0;
    this.settleT = 0;
    this.changed = 0;
    this.moved = [];
    this.changeT = -1;
  }

  /** Change the middle letter: one bead moves in the real code, three in Kabir's. */
  changeLetter(i = CHANGE_I) {
    const before = this.beads;
    const s = this.msg.split('');
    s[i] = LETTER_NEXT[s[i]];
    this.msg = s.join('');
    const after = this.beads;
    this.moved = after.map((b, k) => (b !== before[k] ? k : -1)).filter((k) => k >= 0);
    this.changed = this.moved.length;
    this.changeT = 0;
    this.phase = 'reading';
    this.afterRead = 'idle';
    this.t = 0;
    this.readT = 0;
    this._cursor = 0;
    return this.changed;
  }

  spell() {
    if (this.phase !== 'idle' && this.phase !== 'done' && this.phase !== 'reading') return;
    this.phase = 'reading';
    this.afterRead = 'spelling';
    this.t = 0;
    this.readT = 0;
    this._cursor = 0;
    this.filled = 0;
  }

  step(d) {
    if (this.changeT >= 0 && this.changeT < FLASH_S) this.changeT += d;
    if (this.phase === 'reading') {
      this.t += d;
      this.readT = this.t;
      this._cursor = this.cursor;
      if (this.t >= READ_S) { this.phase = this.afterRead; this.t = 0; if (this.phase === 'spelling') this.filled = 0; }
    } else if (this.phase === 'spelling') {
      this.t += d;
      this.filled = Math.min(BIN_N, Math.floor(this.t / SPELL_STEP) + 1);
      if (this.filled >= BIN_N) { this.phase = 'settling'; this.settleT = 0; }
    } else if (this.phase === 'settling') {
      this.settleT += d;
      if (this.settleT >= SPELL_TAIL) this.phase = 'done';
    }
  }

  busy() {
    return this.phase === 'reading' || this.phase === 'spelling' || this.phase === 'settling'
      || (this.changeT >= 0 && this.changeT < FLASH_S);
  }
  /** Beads spelled so far, and how many the code could never spell. */
  tally() {
    let ok = 0;
    for (let i = 0; i < this.filled; i++) if (this.prefixOf(BIN[i]) === 3) ok++;
    return { ok, done: this.filled };
  }
}

/** A short code a bin slot can carry: a tick when spelled, a cross when stuck. */
export function drawMark(ctx, c, x, y, ok, r = 8) {
  ctx.strokeStyle = ok ? c.good : c.bad;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y); ctx.lineTo(x - r * 0.1, y + r * 0.4); ctx.lineTo(x + r * 0.5, y - r * 0.45);
  } else {
    ctx.moveTo(x - r * 0.4, y - r * 0.4); ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4); ctx.lineTo(x - r * 0.4, y + r * 0.4);
  }
  ctx.stroke();
}

