/**
 * ReadTheTapeKit - lesson L06-03-03, "Spare words": reading a real message of
 * the tape in three-letter words, the start codon, the three stops, and the
 * spare words that soak up a typo.
 *
 * The code itself is not redrawn here. Everything about the sixty-four codons,
 * the twenty beads, their colours, their names and the wall chart already
 * exists in L06-03-02/CodebreakerKit.js, so this Kit imports those and adds
 * only what this lesson needs:
 *
 *   MESSAGES      the three messages of the slide, each four codons long and
 *                 each beginning with AUG and ending in a stop.
 *   TapeRun       the run: the frame locked on the start, one codon at a time,
 *                 the bead for each, and the chain let go at the stop.
 *   codonsForBead every codon that names one bead: its spare words.
 *   drawTape      the message as a strip of letter tiles, the ones already read
 *                 dimmed, the codon being read lit, the typo letter ringed.
 *   drawCaliper   the reading frame: two arms that clamp three letters.
 *   drawHeads     the three message heads, for finding the codon they share.
 *   drawBlock     one block of sixteen codons of the wall chart, for the
 *                 look-up, with the codon being read ringed.
 *   drawChain     the chain of beads the reading has produced.
 *   drawBeadRack  one bead in the middle and every codon that names it, its
 *                 third letter ringed: the spare words of that bead.
 *   drawReaders   a moong seed, a bacterium, a bee and Kabir, each reading the
 *                 same table: the shared code.
 *   drawPadlock   the lock on tomorrow's run, for the what-if.
 *   drawDial      the OFF/ON dial on the bench, like the other what-ifs.
 *
 * Numbers (the scene's own; the batch log carries them):
 *   each message is four codons, twelve letters, so it fits the bench and one
 *   short read; a real gene's message is hundreds of codons, which is what the
 *   Lens card admits;
 *   a codon takes CODON_S = 0.45 s on screen;
 *   sixty-one of the sixty-four codons name one of the twenty beads; the three
 *   that name none are UAA, UAG and UGA; methionine and tryptophan have one
 *   codon each, the other eighteen beads have two to six.
 *
 * Not a scene: no class here extends StoryScene. Colours are theme tokens and
 * mixes of them only.
 */
import {
  W, rr, ellipse, blob, font, pill, popAt, mix, alpha, darken, lighten, drawCard,
} from '../shared/StoryKit.js';
import {
  beadOfCodon, isStopCodon, aaName, allCodons, blockOf, baseCol, drawMark, chainBead,
  drawKabir, beadCol, AMINO,
} from '../L06-03-02/CodebreakerKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';

export {
  beadOfCodon, isStopCodon, aaName, allCodons, blockOf, baseCol, drawMark,
  chainBead, drawKabir, beadCol, AMINO,
};

/** The codon almost every message begins with, and the three that name no bead. */
export const START = 'AUG';
export const STOPS = ['UAA', 'UAG', 'UGA'];
/** Seconds one codon takes on screen. */
export const CODON_S = 0.45;
/** The third letters, in table order. */
export const THIRD = ['U', 'C', 'A', 'G'];

/**
 * The three messages of the slide. Each is four codons: the start, two beads
 * and a stop, so the whole chain and its release fit one bench.
 */
export const MESSAGES = [
  { key: 'a', tag: 'message 1', codons: ['AUG', 'AAA', 'GGC', 'UAA'] },
  { key: 'b', tag: 'message 2', codons: ['AUG', 'UUC', 'GCA', 'UAA'] },
  { key: 'c', tag: 'message 3', codons: ['AUG', 'AAG', 'CGA', 'UGA'] },
];

export const MSG_BY_KEY = Object.fromEntries(MESSAGES.map((m) => [m.key, m]));

/** The whole message as one string of letters, the way it sits on the tape. */
export function tapeOf(msg) {
  return msg.codons.join('');
}

/** The beads a message names, up to the first stop. */
export function chainOf(msg) {
  const out = [];
  for (const cd of msg.codons) {
    const bead = beadOfCodon(cd);
    if (!bead) return out;
    out.push(bead);
  }
  return out;
}

/** Every codon that names this bead, in the table's own order. */
export function codonsForBead(code) {
  return allCodons().filter((cd) => beadOfCodon(cd) === code);
}

/** How many spare words a bead has: how many codons name it. */
export function sparesOf(code) {
  return codonsForBead(code).length;
}

/** The same codon with a different third letter. */
export function setThird(codon, letter) {
  return codon.slice(0, 2) + letter;
}

/** The third letters a codon could have instead of the one it has. */
export function otherThirds(codon) {
  return THIRD.filter((l) => l !== codon[2]);
}

/** The first codon of a message, as three letters. */
export function headOf(i) {
  return MESSAGES[i].codons[0];
}

// -- The counts of the whole table -------------------------------------------

/** Sixty-one codons name a bead; three do not; twenty beads are named. */
export const TABLE_COUNTS = (() => {
  let named = 0;
  const beads = new Set();
  for (const cd of allCodons()) {
    const b = beadOfCodon(cd);
    if (b) { named += 1; beads.add(b); }
  }
  return { total: 64, named, stops: 64 - named, beads: beads.size };
})();

/** How many of the twenty beads have more than one codon. */
export const SPARE_COUNT = AMINO.filter((a) => sparesOf(a.code) > 1).length;

// -- Layout, in the 680 x 520 design space ------------------------------------

/** The observe scene's bench, top to bottom: the tape, the chain it is making,
 *  the four readings, and the whole table as sixty-four little tiles. */
export const OBS = {
  chipsY: 22,
  tape: { x: 24, y: 40, w: 632, h: 68 },
  tile: { w: 22, h: 26, pitch: 28 },
  codonY: 128,
  rowY: 152,
  chain: { y: 176, r: 18, pitch: 104 },
  readings: { x: 24, y: 222, w: 632, h: 100, cw: 150 },
  map: { x: 24, y: 330, w: 632, h: 142, pitch: 22, sq: 18, gap: 18 },
  benchY: 506,
};

/** The explain scene: one main panel and one panel under it. */
export const EXP = {
  chipsY: 22,
  main: { x: 24, y: 44, w: 632, h: 244 },
  sub: { x: 24, y: 300, w: 632, h: 180 },
  benchY: 508,
};

/** The what-if: the message on top, the tally and the lock side by side, the
 *  dial on the bench under them. */
export const WH = {
  chipsY: 22,
  main: { x: 24, y: 44, w: 632, h: 138 },
  tally: { x: 24, y: 194, w: 300, h: 172 },
  lock: { x: 340, y: 194, w: 316, h: 172 },
  dial: { x: 24, y: 378, w: 632, h: 100 },
  benchY: 508,
};

// -- The run -----------------------------------------------------------------

/**
 * The reading of one message. The frame starts locked on the start codon; each
 * step pops one bead onto the chain; a codon that names no bead lets the chain
 * go. A third-letter typo rewrites the tape and the reading is done again.
 */
export class TapeRun {
  constructor(key = 'a') {
    this.reset(key);
  }

  /** Start again from `key`, with the tape as the slide wrote it. */
  reset(key = this.key ?? 'a') {
    const msg = MSG_BY_KEY[key] ?? MESSAGES[0];
    this.key = msg.key;
    this.msg = msg;
    this.orig = tapeOf(msg);
    this.codons = msg.codons.slice();
    this.edit = null;              // { i, from, to } once a third letter changed
    this.k = 0;
    this.at = 0;
    this.chain = [];
    this.going = false;
    this.released = false;
    this.noStop = false;
    this.last = null;              // the codon the frame just read
    this.finishedAt = -1;          // seconds since the chain let go
  }

  /** Change the third letter of codon `i`, then read again from the start. */
  typo(i, letter) {
    if (!Number.isInteger(i) || i < 1 || i >= this.codons.length) return false;
    const cd = this.codons[i];
    if (letter === cd[2] || !THIRD.includes(letter)) return false;
    this.unTypo();
    this.edit = { i, from: cd[2], to: letter };
    this.codons[i] = setThird(cd, letter);
    this.start();
    return true;
  }

  /** Put the tape back the way the slide wrote it. */
  unTypo() {
    if (!this.edit) return;
    this.codons[this.edit.i] = setThird(this.codons[this.edit.i], this.edit.from);
    this.edit = null;
  }

  /** The whole tape, as one string of letters. */
  get tape() {
    return this.codons.join('');
  }

  start() {
    this.k = 0;
    this.at = 0;
    this.chain = [];
    this.going = false;
    this.released = false;
    this.noStop = false;
    this.finishedAt = -1;
    this.last = null;
    this.going = true;
  }

  /** The codon under the frame, or null when the run is not going. */
  get current() {
    return this.going ? this.codons[this.at] ?? null : null;
  }

  /** True while a bead is on its way: the frame holds one that is not on the
   *  chain yet. */
  reading() {
    return this.going && !isStopCodon(this.codons[this.at] ?? '');
  }

  /** Advance. Returns 'bead', 'stop' or 'end' when something happens. */
  step(d) {
    if (!this.going) return null;
    this.k += d;
    this.last = this.codons[this.at] ?? null;
    if (this.k < CODON_S) return null;
    this.k = 0;
    const cd = this.codons[this.at];
    this.at += 1;
    if (isStopCodon(cd)) {
      this.going = false;
      this.released = true;
      this.finishedAt = 0;
      return 'stop';
    }
    this.chain.push(beadOfCodon(cd));
    if (this.at >= this.codons.length) {
      this.going = false;
      this.released = true;
      this.noStop = true;
      this.finishedAt = 0;
      return 'end';
    }
    return 'bead';
  }

  /** The bead the frame is carrying right now, for the pop. */
  carrying() {
    if (!this.going) return null;
    const cd = this.codons[this.at];
    const bead = beadOfCodon(cd);
    if (!bead) return null;
    const u = Math.min(1, this.k / CODON_S);
    return { bead, u, pop: u < 0.35 ? 0.6 + 0.4 * (u / 0.35) : 1 };
  }

  /** Does the typo give the same chain as the message as written? */
  sameChain() {
    if (!this.edit || this.released === false) return false;
    const before = chainOf(this.msg);
    return before.length === this.chain.length && before.every((b, i) => b === this.chain[i]);
  }

  /** The chain the message gives, for the "as written" row. */
  get origChain() {
    return chainOf(this.msg);
  }

  /** True while the reading is playing out, and for a moment after the chain
   *  lets go, so the verdict chip and the confetti finish. */
  busy() {
    return this.going || (this.finishedAt >= 0 && this.finishedAt < 1.6);
  }
}

// -- The tape ----------------------------------------------------------------

/**
 * A row of letter tiles. o: {
 *   x, y, letters, w, h, pitch, state (a function (i) -> 'read' | 'live' |
 *   'wait' | 'typo'), byBase (colour each tile by its own base letter) }
 */
export function drawLetters(ctx, c, o) {
  const pitch = o.pitch ?? 28;
  const w = o.w ?? 22;
  const h = o.h ?? 26;
  const letters = o.letters ?? '';
  const n = letters.length;
  const x0 = o.x ?? Math.round((W - n * pitch) / 2);
  const y = o.y ?? 0;
  for (let j = 0; j < n; j++) {
    const x = x0 + j * pitch;
    const st = o.state ? o.state(j) : 'wait';
    const tile = st === 'read' ? mix(c.bgSurface, c.stroke, 0.5)
      : o.byBase && st !== 'typo' ? baseCol(c, letters[j])
        : st === 'live' ? c.accent : c.labelMuted;
    // the lift is a stroke under the tile, never a second filled rect: a filled
    // rect under a letter is taken for the letter's plate
    ctx.save();
    ctx.strokeStyle = darken(tile, 0.45);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 6, y + h / 2 + 2);
    ctx.lineTo(x + 6, y + h / 2 + 2);
    ctx.stroke();
    ctx.restore();
    rr(ctx, x, y, w, h, 6);
    ctx.fillStyle = tile;
    ctx.fill();
    ctx.fillStyle = st === 'read' ? c.label : c.bgDeep;
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letters[j], x + w / 2, y + h / 2 + 1);
    if (st === 'typo') {
      ctx.save();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      rr(ctx, x - 3, y - 3, w + 6, h + 6, 8);
      ctx.stroke();
      ctx.restore();
      drawMark(ctx, c, x + w - 2, y - 1, true, 7);
    }
  }
  return { x0, y, pitch, w, h, n };
}

/**
 * The whole message on its card: the strip, the frame's arms over the codon
 * being read, and the 5' and 3' ends. `run` is a TapeRun.
 */
export function drawTape(ctx, c, run, o = {}) {
  const b = o.box ?? OBS.tape;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  const t = OBS.tile;
  const n = run.tape.length;
  const x0 = Math.round(b.x + (b.w - n * t.pitch) / 2);
  const y = b.y + 18;
  const ty = run.edit ? run.edit.i * 3 + 2 : -1;
  drawLetters(ctx, c, {
    x: x0, y, letters: run.tape, w: t.w, h: t.h, pitch: t.pitch,
    state: (j) => {
      if (j === ty) return 'typo';
      if (run.at > Math.floor(j / 3)) return 'read';
      if (run.going && j >= run.at * 3 && j < run.at * 3 + 3) return 'live';
      return 'wait';
    },
  });
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText("5'", b.x + 16, y + t.h / 2 + 1);
  ctx.textAlign = 'right';
  ctx.fillText("3'", b.x + b.w - 16, y + t.h / 2 + 1);
  if (run.going) drawCaliper(ctx, c, x0 + run.at * 3 * t.pitch, y, t);
  return { x0, y };
}

/** The reading frame: two arms that clamp the three letters being read.
 *  `a` fades it, for the frame parked on a codon the reading has finished. */
export function drawCaliper(ctx, c, x, y, t, a = 1) {
  const w = t.pitch * 3;
  const h = t.h;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 7, y + h + 10);
  ctx.lineTo(x - 7, y - 7);
  ctx.lineTo(x + w + 7, y - 7);
  ctx.lineTo(x + w + 7, y + h + 10);
  ctx.stroke();
  ctx.fillStyle = c.accent;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + h + 15);
  ctx.lineTo(x + w / 2 - 7, y + h + 4);
  ctx.lineTo(x + w / 2 + 7, y + h + 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * The three message heads, for the beat that asks which codon they all share.
 * Returns the three boxes in design coordinates.
 */
export function drawHeads(ctx, c, o = {}) {
  const b = o.box ?? { x: 24, y: 56, w: 632, h: 116 };
  const cw = 196;
  const gap = (b.w - 3 * cw) / 2;
  const boxes = [];
  for (let i = 0; i < 3; i++) {
    const x = b.x + i * (cw + gap);
    const hot = o.hot === i || o.hot === 'all';
    drawCard(ctx, c, x, b.y, cw, b.h);
    pill(ctx, c, MESSAGES[i].tag, x + cw / 2, b.y + 22, { bg: c.labelMuted, size: 14 });
    drawLetters(ctx, c, {
      x: x + (cw - 3 * 30) / 2, y: b.y + 52, letters: headOf(i), w: 24, h: 28, pitch: 30,
      byBase: true, state: hot ? () => 'live' : () => 'wait',
    });
    // a blank rule where the answer will go, so the card does not jump
    const ly = b.y + b.h - 18;
    if (hot) {
      pill(ctx, c, 'the one they share', x + cw / 2, ly, { bg: c.good, size: 14 });
    } else {
      ctx.save();
      ctx.strokeStyle = alpha(c.stroke, 0.9);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(x + 34, ly); ctx.lineTo(x + cw - 34, ly);
      ctx.stroke();
      ctx.restore();
    }
    boxes.push({ x, y: b.y, w: cw, h: b.h });
  }
  return boxes;
}

/** Which head a tap at (x, y) lands in, or -1. */
export function hitHead(boxes, p) {
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return i;
  }
  return -1;
}

// -- The whole table, sixty-four little tiles ---------------------------------

/** Where tile k of the whole table sits, in design coordinates. `k` runs in the
 *  table's own order: four blocks of sixteen, first base U, C, A, G. */
/** The tile grid's own numbers, so any panel box can carry a copy of the map. */
const MAP_GRID = { pitch: 22, sq: 18, gap: 18 };

export function mapCell(k, box = OBS.map) {
  const m = { ...MAP_GRID, ...box };
  const block = Math.floor(k / 16);
  const inBlock = k % 16;
  const bw = 4 * m.pitch - (m.pitch - m.sq);
  const x0 = m.x + Math.round((m.w - (4 * bw + 3 * m.gap)) / 2);
  return {
    x: x0 + block * (bw + m.gap) + (inBlock % 4) * m.pitch,
    y: m.y + 36 + Math.floor(inBlock / 4) * m.pitch,
  };
}

/**
 * All sixty-four codons as a row of four blocks of sixteen little tiles, each
 * tile carrying the letter of the bead its codon names. The spare words are
 * the tiles that share a letter.
 *
 * o: { hi (the codon being read), also (codons that share its bead), dim }
 */
export function drawTableMap(ctx, c, o = {}) {
  const m = { ...MAP_GRID, ...(o.box ?? OBS.map) };
  drawCard(ctx, c, m.x, m.y, m.w, m.h);
  pill(ctx, c, o.tag ?? 'the whole table', m.x + 12, m.y + 22, { bg: c.labelMuted, size: 15, align: 'left' });
  if (o.note) pill(ctx, c, o.note, m.x + m.w - 12, m.y + 22, { bg: o.noteCol ?? c.accent, size: 15, align: 'right' });
  const also = new Set(o.also ?? []);
  const codons = allCodons();
  for (let k = 0; k < codons.length; k++) {
    const cd = codons[k];
    const bead = beadOfCodon(cd);
    const p = mapCell(k, m);
    rr(ctx, p.x, p.y, m.sq, m.sq, 4);
    ctx.fillStyle = bead ? beadCol(c, bead) : c.warning;
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 14, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bead ?? '0', p.x + m.sq / 2, p.y + m.sq / 2);
    if (cd === o.hi) {
      ctx.save();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      rr(ctx, p.x - 2, p.y - 2, m.sq + 4, m.sq + 4, 6);
      ctx.stroke();
      ctx.restore();
    } else if (also.has(cd)) {
      ctx.save();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2;
      rr(ctx, p.x - 1, p.y - 1, m.sq + 2, m.sq + 2, 5);
      ctx.stroke();
      ctx.restore();
    }
  }
  // the block heads, under the tiles, so a tile can be found again by eye
  for (let b = 0; b < 4; b++) {
    const p = mapCell(b * 16, m);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(['U...', 'C...', 'A...', 'G...'][b], p.x + (3 * m.pitch + m.sq) / 2, m.y + 124);
  }
}

/** Which tile of the map a tap at (x, y) lands on, or null. */
export function hitMap(p, box = OBS.map) {
  const m = { ...MAP_GRID, ...box };
  for (let k = 0; k < 64; k++) {
    const c0 = mapCell(k, m);
    if (p.x >= c0.x - 3 && p.x <= c0.x + m.sq + 3 && p.y >= c0.y - 3 && p.y <= c0.y + m.sq + 3) {
      return allCodons()[k];
    }
  }
  return null;
}

// -- The chain ---------------------------------------------------------------

/** Where bead i of a chain of n sits, in design coordinates. */
export function beadAt(i, n = 3) {
  const ch = OBS.chain;
  const span = (n - 1) * ch.pitch;
  return { x: W / 2 - span / 2 + i * ch.pitch, y: ch.y, r: ch.r };
}

/**
 * The chain of beads the reading has produced. o: { chain, n, ageAt (seconds
 * since bead i landed), lit (a bead to glow) }
 */
export function drawChain(ctx, c, o = {}) {
  const chain = o.chain ?? [];
  const n = Math.max(chain.length, o.n ?? 3);
  for (let i = 0; i < chain.length; i++) {
    const p = beadAt(i, n);
    if (i > 0) {
      const q = beadAt(i - 1, n);
      ctx.save();
      ctx.strokeStyle = alpha(c.stroke, 0.95);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(q.x + 16, q.y);
      ctx.lineTo(p.x - 16, p.y);
      ctx.stroke();
      ctx.restore();
    }
    const age = o.ageAt ? o.ageAt(i) : 1;
    const pop = age > 0 ? popAt(age, 0) : { scale: 0.01, alpha: 0.01 };
    chainBead(ctx, c, chain[i], p.x, p.y, p.r, { ...(pop || {}), glow: o.lit === chain[i] });
  }
  return chain.length;
}

// -- The three reading frames ------------------------------------------------

/**
 * The same tape cut three ways. For each starting point: the first three
 * letters, and the beads that come out before the reader stops.
 */
export function framesOf(msg) {
  const tape = tapeOf(msg);
  return [0, 1, 2].map((f) => {
    const codons = [];
    for (let i = f; i + 3 <= tape.length; i += 3) codons.push(tape.slice(i, i + 3));
    const beads = [];
    let stop = null;
    for (const cd of codons) {
      const b = beadOfCodon(cd);
      if (!b) { stop = cd; break; }
      beads.push(b);
    }
    return { f, head: tape.slice(f, f + 3), beads, stop };
  });
}

/**
 * The three frames as three columns: which letters the reader starts on, and
 * the chain each one gives. o: { box, msg, on (the frame that is right) }
 */
export function drawFrames(ctx, c, o) {
  const b = o.box;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  const frames = framesOf(o.msg);
  const cx = [b.x + 116, b.x + b.w / 2, b.x + b.w - 116];
  frames.forEach((fr, i) => {
    const x = cx[i];
    const on = o.on === i;
    pill(ctx, c, ['1st letter', '2nd letter', '3rd letter'][i], x, b.y + 30,
      { bg: on ? c.good : c.labelMuted, size: 15 });
    drawLetters(ctx, c, {
      x: x - 39, y: b.y + 58, letters: fr.head, w: 18, h: 22, pitch: 26, byBase: true,
      state: on ? () => 'live' : () => 'wait',
    });
    if (!fr.beads.length) {
      pill(ctx, c, 'no bead', x, b.y + 122, { bg: c.bad, size: 15 });
    } else {
      const n = fr.beads.length;
      const pitch = 30;
      for (let k = 0; k < n; k++) {
        const bx = x - ((n - 1) * pitch) / 2 + k * pitch;
        if (k > 0) {
          ctx.save();
          ctx.strokeStyle = alpha(c.stroke, 0.95);
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx - pitch + 13, b.y + 122);
          ctx.lineTo(bx - 13, b.y + 122);
          ctx.stroke();
          ctx.restore();
        }
        const pop = popAt((o.age ?? 1) - i * 0.5, 0);
        chainBead(ctx, c, fr.beads[k], bx, b.y + 122, 13, pop || {});
      }
      // The only reading that runs into a full stop is the right one, so this
      // is a neutral tag and not the red cross the old drawMark call put here.
      if (fr.stop) {
        pill(ctx, c, 'stop', x + ((n - 1) * pitch) / 2 + 46, b.y + 122,
          { bg: c.labelMuted, size: 13 });
      }
    }
  });
}

// -- One bead and its spare words --------------------------------------------

/**
 * A bead in the middle, and every codon that names it in a row above, each
 * with its third letter ringed. o: { code, y, x0, pitch, hi, beadX, beadY }
 */
export function drawBeadRack(ctx, c, o) {
  const code = o.code;
  const all = codonsForBead(code);
  const y = o.y ?? 0;
  const pitch = o.pitch ?? 56;
  const n = all.length;
  const show = Math.max(1, Math.min(n, Math.round(o.show ?? n)));
  const x0 = o.x0 ?? Math.round((W - (n - 1) * pitch - 50) / 2);
  for (let i = 0; i < show; i++) {
    const cd = all[i];
    const x = x0 + i * pitch;
    const hot = o.hi === cd;
    pill(ctx, c, cd, x, y, { bg: hot ? c.accent : c.labelMuted, size: 16, display: true });
    ctx.save();
    ctx.strokeStyle = hot ? c.accent : c.warning;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + 13, y + 1, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const bx = o.beadX ?? Math.round(x0 + (n - 1) * pitch / 2);
  const by = o.beadY ?? y + 60;
  const r = o.beadR ?? 24;
  const pop = popAt(o.age ?? 1, 0);
  chainBead(ctx, c, code, bx, by, r, pop || {});
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 16);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(aaName(code), bx, by + r + 6);
  return { codons: all, bx, by };
}

/**
 * A right-aligned pill with a drawn tick on its left, once a message has been
 * read to the stop. The tick is a stroke, not the U+2713 character: that code
 * point lives in the dingbats block, and a font stack with no glyph for it
 * renders an empty box. `pill()` centres its text in a fixed-width shape, so
 * the pill is built here to leave room for the mark.
 */
export function tickPillLeft(ctx, c, text, xRight, y, o = {}) {
  const size = o.size ?? 15;
  const bg = o.bg ?? c.accent;
  const ink = o.ink ?? c.bgDeep;
  ctx.save();
  ctx.font = font(c, 800, size);
  const tw = ctx.measureText(text).width;
  const h = size + 13;
  const w = tw + 24 + 20;                 // room for the tick on the left
  const x0 = xRight - w, y0 = y - h / 2;
  rr(ctx, x0, y0 + 3, w, h, h / 2);
  ctx.fillStyle = darken(bg, 0.35);
  ctx.fill();
  rr(ctx, x0, y0, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const tx = x0 + 16, ty = y + 1;
  ctx.beginPath();
  ctx.moveTo(tx - 4.5, ty);
  ctx.lineTo(tx - 1, ty + 4);
  ctx.lineTo(tx + 5, ty - 4.5);
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + 26, y + 1);
  ctx.restore();
  return { x0, y0, w, h };
}

/**
 * All twenty beads in a row, each with the number of codons that name it, the
 * chosen one lit. o: { box, code }
 */
export function drawBeadRow(ctx, c, o) {
  const b = o.box;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, 'the twenty beads, and their spare words', b.x + 12, b.y + 22,
    { bg: c.labelMuted, size: 15, align: 'left' });
  const n = AMINO.length;
  const pitch = 30;
  const x0 = b.x + Math.round((b.w - (n - 1) * pitch) / 2);
  for (let i = 0; i < n; i++) {
    const a = AMINO[i];
    const x = x0 + i * pitch;
    const on = o.code === a.code;
    if (on) {
      ctx.save();
      ctx.globalAlpha *= 0.28;
      ctx.beginPath();
      ctx.arc(x, b.y + 76, 17, 0, Math.PI * 2);
      ctx.fillStyle = c.accent;
      ctx.fill();
      ctx.restore();
    }
    chainBead(ctx, c, a.code, x, b.y + 76, 12, { glow: on });
    const k = sparesOf(a.code);
    ctx.fillStyle = on ? c.accent : c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(String(k), x, b.y + 92);
  }
}

// -- The shared table: four readers ------------------------------------------

/** A bee: a striped body, two wings, a face. */
export function drawBee(ctx, c, x, y, s, t) {
  const body = c.s2;
  ctx.save();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, x + sgn * 9 * s, y - 9 * s, 10 * s, 5.5 * s, -0.5 * sgn);
    ctx.fillStyle = alpha(lighten(c.glass, 0.3), 0.75);
    ctx.fill();
  }
  ellipse(ctx, x, y + 1.5 * s, 15 * s, 10 * s);
  ctx.fillStyle = darken(body, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, 15 * s, 10 * s);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.save();
  ellipse(ctx, x, y, 15 * s, 10 * s);
  ctx.clip();
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  for (const dx of [-5, 4]) ctx.fillRect(x + dx * s, y - 11 * s, 4 * s, 22 * s);
  ctx.restore();
  ellipse(ctx, x - 5 * s, y - 4.5 * s, 5 * s, 2.4 * s, -0.4);
  ctx.fillStyle = lighten(body, 0.5);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, x + sgn * 9 * s, y - 1 * s, 3.2 * s, 3.6 * s);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  ctx.strokeStyle = darken(body, 0.6);
  ctx.lineWidth = 2 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y + 3 * s, 3.4 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** A bacterium with a face: the shared microbe body, drawn large. */
export function drawBacterium(ctx, c, x, y, r, col, t, glow = false) {
  const ph = 0.7;
  const wob = 0.1 + 0.05 * Math.sin(t * 3 + ph);
  ctx.save();
  if (glow) {
    ctx.beginPath();
    ctx.arc(x, y, r + 10, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.accent, 0.3);
    ctx.fill();
  }
  blob(ctx, x, y + r * 0.2, r, r * 0.86, 6, wob, ph + t * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.86, 6, wob, ph + t * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.3, y - r * 0.04, r * 0.13, r * 0.15);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  ctx.strokeStyle = darken(col, 0.65);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y + r * 0.3, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/**
 * Four readers of the same table, on four plinths: a moong seed, a bacterium,
 * a bee and Kabir. o: { box, on (index lit), codon, t }
 */
export function drawReaders(ctx, c, o = {}) {
  const b = o.box ?? { x: 24, y: 96, w: 632, h: 150 };
  const cw = 136;
  const gap = (b.w - 4 * cw) / 3;
  const who = ['moong seed', 'bacterium', 'bee', 'Kabir'];
  for (let i = 0; i < 4; i++) {
    const x = b.x + i * (cw + gap);
    const on = o.on === i;
    rr(ctx, x, b.y + b.h - 14, cw, 12, 6);
    ctx.fillStyle = darken(c.wood, 0.4);
    ctx.fill();
    rr(ctx, x, b.y + b.h - 19, cw, 12, 6);
    ctx.fillStyle = c.wood;
    ctx.fill();
    const cx = x + cw / 2;
    const cy = b.y + b.h - 62;
    if (i === 0) {
      drawSeed(ctx, c, cx, cy, 1.7, o.t ?? 0, { ang: -0.15, root: 0.5, shoot: 0.3, glow: on });
    } else if (i === 1) {
      drawBacterium(ctx, c, cx, cy, 25, c.s3, o.t ?? 0, on);
    } else if (i === 2) {
      drawBee(ctx, c, cx, cy, 1.5, o.t ?? 0);
      if (on) {
        ctx.save();
        ctx.globalAlpha *= 0.3;
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, Math.PI * 2);
        ctx.fillStyle = c.accent;
        ctx.fill();
        ctx.restore();
      }
    } else {
      drawKabir(ctx, c, cx, b.y + b.h - 19, 0.7, on ? 'think' : 'proud', o.t ?? 0);
    }
    pill(ctx, c, who[i], cx, b.y + b.h + 6, { bg: on ? c.accent : c.labelMuted, size: 15 });
    if (o.codon) {
      pill(ctx, c, o.codon, cx, b.y - 8, { bg: on ? c.good : c.labelMuted, size: 15 });
    }
  }
}

// -- The what-if furniture ---------------------------------------------------

/** A padlock, for the result this lesson promises and tomorrow keeps. */
export function drawPadlock(ctx, c, x, y, s = 1) {
  const body = c.labelMuted;
  ctx.save();
  ctx.strokeStyle = darken(body, 0.35);
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y - 12 * s, 11 * s, Math.PI, 0);
  ctx.stroke();
  rr(ctx, x - 17 * s, y - 4 * s, 34 * s, 28 * s, 7);
  ctx.fillStyle = darken(body, 0.3);
  ctx.fill();
  rr(ctx, x - 17 * s, y - 8 * s, 34 * s, 28 * s, 7);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 6 * s, 4.4 * s, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.fillRect(x - 1.6 * s, y + 6 * s, 3.2 * s, 7 * s);
  ctx.restore();
}

/**
 * The three codons that name no bead, as three plates, one lit at a time.
 * o: { box, on (index lit) }
 */
export function drawStops(ctx, c, o) {
  const b = o.box;
  const cw = 190;
  const gap = (b.w - 3 * cw) / 2;
  const ph = b.h - 24;
  for (let i = 0; i < 3; i++) {
    const x = b.x + i * (cw + gap);
    const on = o.on === i;
    rr(ctx, x, b.y + 16, cw, ph, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, b.y + 12, cw, ph, 12);
    ctx.fillStyle = on ? mix(c.bgSurface, c.bad, 0.18) : c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = on ? c.bad : alpha(c.stroke, 0.8);
    ctx.lineWidth = on ? 4 : 2;
    ctx.stroke();
    const letters = STOPS[i];
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = baseCol(c, letters[k]);
      ctx.font = font(c, 800, 26, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letters[k], x + cw / 2 + (k - 1) * 24, b.y + 58);
    }
    pill(ctx, c, 'no bead', x + cw / 2, b.y + 104, { bg: on ? c.bad : c.labelMuted, size: 15 });
    pill(ctx, c, on ? 'the reader stops' : 'names nothing', x + cw / 2, b.y + 140,
      { bg: on ? c.warning : c.labelMuted, size: 14 });
  }
}

/**
 * The OFF/ON dial on the bench, like every other what-if in the course.
 * o: { box, title, mode }
 */
export function drawDial(ctx, c, o) {
  const b = o.box ?? WH.dial;
  rr(ctx, b.x, b.y + 5, b.w, b.h, 12);
  ctx.fillStyle = darken(c.raised, 0.4);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  pill(ctx, c, o.title, b.x + b.w / 2, b.y + 24, { bg: c.labelMuted, size: 15 });
  const bw = 150;
  const gap = 22;
  const y0 = b.y + 50;
  const x0 = b.x + (b.w - 2 * bw - gap) / 2;
  for (const [i, id] of ['off', 'on'].entries()) {
    const on = o.mode === id;
    const x = x0 + i * (bw + gap);
    rr(ctx, x, y0, bw, 36, 11);
    ctx.fillStyle = on ? darken(c.accent, 0.3) : mix(c.bgSurface, c.stroke, 0.35);
    ctx.fill();
    ctx.strokeStyle = on ? c.accent : alpha(c.stroke, 0.8);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = on ? c.bgDeep : c.labelMuted;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(id === 'off' ? 'OFF' : 'ON', x + bw / 2, y0 + 19);
  }
  return { x0, y0, bw, gap };
}

/** Which half of the dial a tap at (x, y) lands in: 'off', 'on' or null. */
export function hitDial(geo, p) {
  for (const [i, id] of ['off', 'on'].entries()) {
    const x = geo.x0 + i * (geo.bw + geo.gap);
    if (p.x >= x && p.x <= x + geo.bw && p.y >= geo.y0 && p.y <= geo.y0 + 36) return id;
  }
  return null;
}
