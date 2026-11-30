/**
 * SabotageKit - lesson L06-04-05, "Ribosome sabotage": three ways to spoil the
 * machine that reads the message, and what each one costs the cell.
 *
 * The kit holds everything the two scenes of this lesson share:
 *   MSG, WRONG_CODON, CUT_AT     the message on the bench and the two places a
 *                                letter or a bead can be tampered with
 *   anticodonOf, readChain       the pairing and the reading, in real genetics
 *   Saboteur                     the run model: dock, check, join, shift, stop
 *   drawStrip, drawRibosome,     the apparatus: the message threaded through two
 *   drawTrna, drawWedge,         subunits, a clover leaf carrying a bead, a
 *   drawChainRow, drawCell       wedge in a slot, a chain of beads, two cells
 *   drawCheckCard, drawRecord    the two cards that hold the evidence
 *   L, J                         the bench layout, and the layout of the cells
 *
 * Numbers this lesson's scenes own (the batch log carries the same list):
 *   the message is 18 letters, AUG AAA UUC UUA AUC UAA, and it is read as five
 *   beads - methionine, lysine, phenylalanine, leucine, isoleucine - then stop;
 *   AAA is the second codon and names lysine, so a tRNA carrying alanine (A) on
 *   its anticodon UUU is the charging error the slide describes;
 *   the one-letter cut is made at slot 3, the first A of that AAA codon, and it
 *   shifts the frame: AUG/M AAU/N UCU/S UAA/stop, so one bead is right, two are
 *   wrong and the chain stops after three;
 *   the three-letter cut at the same place takes the whole AAA codon away and
 *   keeps the frame: M F L I, four beads, the rest still correct;
 *   the wedge is the antibiotic, drawn as a wedge. It fills the bacterial A slot
 *   and does not fill the human one; the bacterium gets no chain at all;
 *   real charging enzymes are wrong about one time in 10 000, the slide's number;
 *   the bacterial ribosome is drawn at 1.0 and the human one at 1.15, the two
 *   sizes behind 70S and 80S.
 *
 * Not a scene: no class here extends StoryScene. Colours are theme tokens and
 * mixes of them only. The code table and the bead colours are the course's own,
 * imported rather than copied.
 */
import {
  rr, ellipse, blob, font, pill, mix, alpha, darken, lighten,
  drawCard, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { beadOfCodon, baseCol } from '../L06-03-02/CodebreakerKit.js';
import { beadCol, chainBead } from '../L04-05-02/ChainBuilderKit.js';
import { drawKabir } from '../shared/CastKit.js';

export { beadOfCodon, baseCol, beadCol, chainBead, drawKabir };

// -- The message and the two cuts --------------------------------------------

export const MSG = 'AUGAAAUUCUUAAUCUAA';
export const WRONG_CODON = 'AAA';      // the second codon of the message
export const RIGHT_BEAD = 'K';         // lysine, what AAA names
export const WRONG_BEAD = 'A';         // alanine, forced on by the learner
export const WRONG_ROW = 1;            // the row of the chain it lands in
export const CUT_AT = 3;               // the first A of that AAA codon
export const REAL_ERRORS = '1 in 10 000';
export const BACT_S = 1.0;             // 70S, drawn as the smaller one
export const HUMAN_S = 1.15;           // 80S, drawn a little bigger

const PAIR = { A: 'U', U: 'A', G: 'C', C: 'G' };

/** The anticodon that pairs with a codon: complementary, and read the other way. */
export function anticodonOf(codon) {
  return String(codon).split('').map((b) => PAIR[b] ?? 'N').reverse().join('');
}

/** The chain the message gives, read three letters at a time from the start. */
export function readChain(msg) {
  const rows = [];
  for (let i = 0; i + 2 < msg.length; i += 3) {
    const codon = msg.slice(i, i + 3);
    const bead = beadOfCodon(codon);
    rows.push({ codon, bead, stop: !bead, anti: anticodonOf(codon) });
    if (!bead) break;
  }
  return rows;
}

/** The five beads the untouched message gives, as the scene's own reference. */
export function writtenBeads() {
  return readChain(MSG).filter((r) => r.bead).map((r) => r.bead);
}

// -- Layout, in the 680 x 520 design space -----------------------------------

export const L = {
  chipY: 26,
  check: { x: 24, y: 48, w: 520, h: 100 },
  strip: { x0: 142, y: 246, pitch: 22, n: MSG.length },
  rib: { y: 190, smallY: 330, slotDX: 48, antiY: 274, half: 82 },
  chain: { y: 366, x: 46, pitch: 38, r: 15 },
  record: { x: 24, y: 396, w: 632, h: 98 },
  benchY: 502,
  kabir: { x: 600, y: 132, s: 0.46 },
};

/** The jamming beat: two cells side by side on the bench. */
export const J = {
  cards: [{ x: 24, y: 150, w: 300, h: 312 }, { x: 356, y: 150, w: 300, h: 312 }],
  titleY: 172,
  cellY: 222,
  cellS: 0.44,
  ribY: 330,
  ribS: 0.42,
  chainY: 420,
  noteY: 446,
  bottleY: 92,
};

export function letterX(j) {
  return L.strip.x0 + L.strip.pitch / 2 + j * L.strip.pitch;
}

/** The ribosome stands over the middle letter of the codon being read. */
export function ribXFor(k) {
  return letterX(3 * k + 1) - L.rib.slotDX;
}

/** Slot 0, 1, 2 of a ribosome standing at ribX: E, P, A. */
export function slotX(ribX, which) {
  return ribX + (which - 1) * L.rib.slotDX;
}

/** The model names a tone; the draw code wants a token. */
export function tone(c, name) {
  if (name === 'good') return c.good;
  if (name === 'bad') return c.bad;
  if (name === 'accent') return c.accent;
  if (name === 'muted') return c.labelMuted;
  return c.warning;
}

/** The three letters of the codon a cut starts in, so a chip can name it. */
export function codonNameAt(at) {
  const first = Math.max(0, Math.floor(at / 3) * 3);
  return MSG.slice(first, first + 3);
}

/** Which message letter is under a tap, or -1. */
export function stripHit(p) {
  const s = L.strip;
  for (let j = 0; j < s.n; j++) {
    if (Math.abs(p.x - letterX(j)) <= s.pitch / 2 + 2 && Math.abs(p.y - s.y) <= 18) return j;
  }
  return -1;
}

// -- The run model -----------------------------------------------------------

/** Seconds each phase takes. The check is slow on the wrong bead: that is the
 *  moment the slide is about. */
const DUR = { dock: 0.20, check: 0.30, checkLong: 0.85, join: 0.26, shift: 0.16, stop: 0.45, jam: 0.9 };

export const SABOTAGE_LABEL = {
  wrong: 'wrong bead',
  one: 'one letter',
  three: 'three letters',
  jam: 'the wedge',
};

export class Saboteur {
  constructor() {
    this.reset();
  }

  reset() {
    this.sabotage = null;
    this.target = 'bacterium';
    this.lookAtBead = false;
    this.forced = false;         // has the learner put the wrong bead on by hand?
    this.cutAt = CUT_AT;
    this.cutN = 0;
    this.beads = [];
    this.log = [];
    this.i = -1;
    this.phase = 'idle';
    this.t = 0;
    this.jammed = false;
    this.ejected = false;
    this.done = false;
    this.running = false;
    this._build();
  }

  _build() {
    this.cutSet = new Set();
    for (let j = 0; j < MSG.length; j++) {
      if (j >= this.cutAt && j < this.cutAt + this.cutN) this.cutSet.add(j);
    }
    this.slots = [];
    for (let j = 0; j < MSG.length; j++) if (!this.cutSet.has(j)) this.slots.push(j);
    this.msg = this.slots.map((j) => MSG[j]).join('');
    this.rows = readChain(this.msg);
    for (let k = 0; k < this.rows.length; k++) {
      this.rows[k].slots = this.slots.slice(k * 3, k * 3 + 3);
    }
    this.leftover = this.msg.slice(this.rows.length * 3);
    this.leftoverSlots = this.slots.slice(this.rows.length * 3);
  }

  /** Cut n consecutive letters out of the message, starting at slot `at`. */
  cut(n, at) {
    this.cutN = n;
    this.cutAt = Math.max(0, Math.min(MSG.length - n, at | 0));
    this.beads = [];
    this.log = [];
    this.done = false;
    this.phase = 'idle';
    this._build();
    return this.msg;
  }

  /** Arm one of the three sabotages and get the machine ready for a run. */
  arm(sabotage) {
    this.sabotage = sabotage;
    this.forced = false;
    this.cutN = sabotage === 'three' ? 3 : sabotage === 'one' ? 1 : 0;
    this.beads = [];
    this.log = [];
    this.done = false;
    this.jammed = false;
    this.ejected = false;
    this.phase = 'idle';
    this._build();
  }

  setTarget(target) {
    this.target = target;
  }

  /** Turn the what-if dial: does the ribosome look at the bead as well? */
  setLookAtBead(on) {
    this.lookAtBead = !!on;
  }

  get busy() {
    return this.phase !== 'idle';
  }

  /** The wedge fills the bacterial slot and not the human one. */
  get jammedHere() {
    return this.sabotage === 'jam' && this.target === 'bacterium';
  }

  /** The bead the ribosome really puts in the chain for row k. */
  beadFor(k) {
    const row = this.rows[k];
    if (!row || !row.bead) return null;
    if (this.sabotage === 'wrong' && this.forced && k === WRONG_ROW && !this.lookAtBead) {
      return { code: WRONG_BEAD, wrong: true };
    }
    return { code: row.bead, wrong: false };
  }

  /** The bead the message should have given, whatever the sabotage. */
  shouldFor(k) {
    const row = this.rows[k];
    return row && row.bead ? { code: row.bead, wrong: false } : null;
  }

  row() {
    return this.rows[this.i] ?? null;
  }

  /**
   * Which row of the chain the machine is standing at. After the last shift `i`
   * has run one past the end, so it is clamped: the ribosome stops over the stop
   * codon rather than sliding off the message.
   */
  get at() {
    if (this.i < 0) return 0;
    return Math.min(this.i, this.rows.length - 1);
  }

  /**
   * Put the model straight to the end of a run, without animating it. The last
   * beat of the what-if has to show a result even when the lesson is resumed
   * straight onto it, and a machine that is still moving would be a slideshow.
   */
  settle(sabotage) {
    this.arm(sabotage);
    this.forced = sabotage === 'wrong';
    this.jammed = this.jammedHere;
    for (let k = 0; k < this.rows.length; k++) {
      const row = this.rows[k];
      if (!row.bead) break;
      // a jammed ribosome makes no chain at all, so the last beat of the what-if
      // cannot settle the wedge run with a full chain still on the bench
      if (this.jammed) break;
      if (sabotage === 'wrong' && k === WRONG_ROW && this.lookAtBead) {
        this.ejected = true;
        break;
      }
      const b = this.beadFor(k);
      if (b) this.beads.push(b);
    }
    this.i = Math.max(0, this.rows.length - 1);
    this.done = true;
    this.running = false;
  }

  run() {
    if (this.phase !== 'idle') return false;
    this.beads = [];
    this.log = [];
    this.i = -1;
    this.t = 0;
    this.done = false;
    this.jammed = false;
    this.ejected = false;
    this.running = true;
    this.phase = this.jammedHere ? 'jam' : 'dock';
    return true;
  }

  _dur() {
    if (this.phase === 'check') {
      return this.sabotage === 'wrong' && this.i === WRONG_ROW ? DUR.checkLong : DUR.check;
    }
    return DUR[this.phase] ?? 0.2;
  }

  /** How far through the current phase we are, 0..1. */
  get u() {
    return Math.min(1, this.t / this._dur());
  }

  step(d) {
    if (this.phase === 'idle') return null;
    this.t += d;
    if (this.t < this._dur()) return null;
    const ended = this.phase;
    this.t = 0;
    this._advance(ended);
    return ended;
  }

  _advance(ended) {
    const row = this.row();
    if (ended === 'jam') {
      this.jammed = true;
      this.phase = 'stop';
      return;
    }
    if (ended === 'dock') {
      this.phase = 'check';
      return;
    }
    if (ended === 'check') {
      // the what-if world: the ribosome looks at the bead and throws the tRNA out
      if (this.sabotage === 'wrong' && this.forced && this.i === WRONG_ROW && this.lookAtBead) {
        this.ejected = true;
        this.phase = 'stop';
        return;
      }
      this.phase = 'join';
      return;
    }
    if (ended === 'join') {
      const b = this.beadFor(this.i);
      if (b) {
        this.beads.push(b);
        this.log.push(b.code);
      }
      this.phase = 'shift';
      return;
    }
    if (ended === 'shift') {
      this.i += 1;
      if ((row && row.stop) || this.i >= this.rows.length) this.phase = 'stop';
      else this.phase = 'dock';
      return;
    }
    if (ended === 'stop') {
      this.phase = 'idle';
      this.running = false;
      this.done = true;
    }
  }

  /**
   * How the chain on the bench compares with the chain the untouched message
   * gives. The two are lined up the only honest way: the longest run of beads
   * the two have in common, in the same order. A frame shift leaves beads that
   * match nothing (broken) and beads never made (missing); a three-letter cut
   * leaves nothing broken and one bead missing.
   */
  tally() {
    const ref = writtenBeads();
    const got = this.beads.map((b) => b.code);
    const n = ref.length;
    const m = got.length;
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        dp[i][j] = ref[i - 1] === got[j - 1]
          ? dp[i - 1][j - 1] + 1
          : Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    const correct = dp[n][m];
    return { correct, broken: m - correct, missing: n - m };
  }

  /** One short line for the log card, or null while there is nothing to say. */
  verdict() {
    if (!this.done) return null;
    if (this.jammed) return { text: 'the wedge jams the A slot', col: 'bad' };
    if (this.ejected) return { text: 'the wrong tRNA is thrown out', col: 'good' };
    if (this.sabotage === 'wrong') return { text: 'the ribosome is satisfied', col: 'warning' };
    if (this.cutN === 1) return { text: 'frame lost', col: 'warning' };
    const t = this.tally();
    if (this.cutN === 3) return { text: `frame kept, ${t.missing} bead missing`, col: 'good' };
    if (t.broken) return { text: 'beads in the wrong places', col: 'warning' };
    if (t.missing) return { text: `${t.missing} bead missing`, col: 'good' };
    return { text: 'the chain, as written', col: 'good' };
  }
}

// -- The bench ---------------------------------------------------------------

/** The wall and the bench every scene in this lesson stands on. */
export function drawBench(ctx, c) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 14, 666, L.benchY);
}

/**
 * The message, threaded through the ribosome. o: { app }
 * A cut letter keeps its place with a plate and a pair of blades, so the shift of
 * the frame shows: the bracket of the codon being read straddles the blades.
 */
export function drawStrip(ctx, c, o = {}) {
  const app = o.app;
  const s = L.strip;
  const cutSet = app ? app.cutSet : new Set();
  const row = app ? app.rows[app.i >= 0 ? app.at : (o.focus ?? 0)] : null;
  const cur = row ? row.slots : null;
  const readTo = app ? app.i * 3 : 0;
  for (let j = 0; j < s.n; j++) {
    const x = letterX(j);
    if (x < -14 || x > 694) continue;
    const gone = cutSet.has(j);
    const inCodon = !!cur && cur.indexOf(j) >= 0;
    const spent = !!app && !gone && app.slots.indexOf(j) < readTo && app.i >= 0;
    const tile = gone
      ? mix(c.bgSurface, c.stroke, 0.5)
      : inCodon
        ? c.accent
        : spent
          ? mix(c.bgSurface, c.stroke, 0.3)
          : c.labelMuted;
    // the lift is a stroke, never a second rect: a filled rect under a letter
    // would be taken for that letter's plate
    ctx.save();
    ctx.strokeStyle = darken(tile, 0.45);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 6, s.y + 13);
    ctx.lineTo(x + 6, s.y + 13);
    ctx.stroke();
    ctx.restore();
    rr(ctx, x - 9, s.y - 11, 18, 22, 6);
    ctx.fillStyle = tile;
    ctx.fill();
    ctx.fillStyle = gone || spent ? c.label : c.bgDeep;
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(MSG[j], x, s.y + 1);
    if (gone) drawBlades(ctx, c, x, s.y);
  }
  // the bracket under the anticodon loop, over the three letters of the codon
  if (cur && cur.length === 3) {
    const a = letterX(cur[0]) - 11;
    const b = letterX(cur[2]) + 11;
    const y = s.y + 48;
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a, y - 8);
    ctx.lineTo(a, y);
    ctx.lineTo(b, y);
    ctx.lineTo(b, y - 8);
    ctx.stroke();
    ctx.restore();
  }
  // the letters no codon of this reading reaches
  for (let i = 0; i < (app ? app.leftoverSlots.length : 0); i++) {
    const lx = letterX(app.leftoverSlots[i]);
    if (lx > 656) break;
    rr(ctx, lx - 9, s.y - 11, 18, 22, 6);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3);
    ctx.fill();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(app.leftover[i], lx, s.y + 1);
  }
}

/** Two blades over a letter that has been cut out. */
function drawBlades(ctx, c, x, y) {
  ctx.save();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x - 7 * s, y - 8);
    ctx.lineTo(x + 7 * s, y + 8);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The ribosome: two subunits cut open, three slots between them, a face on the
 * small subunit looking up at the codon. o: { x, y, s, jam, mood, slots, fold }
 * The origin is the middle of the big subunit; the message runs RIB.msg below
 * it, and on the bench the origin sits at L.rib.y so the message lands on the
 * strip. Every mark is in canvas coordinates, never under a transform.
 */
export const RIB = { msg: 56, small: 140, big: -12 };

export function drawRibosome(ctx, c, o = {}) {
  const s = o.s ?? 1;
  const x = o.x ?? 210;
  const oy = o.y ?? L.rib.y;
  const col = o.col ?? c.s5;
  const jam = !!o.jam;
  ctx.save();
  ctx.translate(x, oy);
  ctx.scale(s, s);
  // the small subunit, under the message
  ctx.beginPath();
  blob(ctx, 0, RIB.small + 6, 74, 23, 7, 0.05, 1.1);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, 0, RIB.small, 74, 23, 7, 0.05, 1.1);
  ctx.fillStyle = mix(col, c.bgDeep, 0.3);
  ctx.fill();
  // the big subunit, over it
  ctx.beginPath();
  blob(ctx, 0, RIB.big + 6, 82, 46, 9, 0.05, 2.4);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, 0, RIB.big, 82, 46, 9, 0.05, 2.4);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -30, RIB.big - 30, 20, 8, -0.4);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  // the big subunit is cut open, so its inside is a shade lighter and the bead
  // riding in it reads against it
  ctx.beginPath();
  ellipse(ctx, 0, RIB.big + 6, 64, 34, 0);
  ctx.fillStyle = lighten(col, 0.14);
  ctx.fill();
  // the folds of RNA inside the big subunit: strokes, never fills, so nothing
  // here can be taken for a label's plate
  ctx.save();
  ctx.strokeStyle = darken(col, 0.24);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const [dx, dy, w, h] of [[-46, -18, 26, 20], [32, -24, 30, 22], [-6, -34, 22, 15]]) {
    ctx.beginPath();
    ctx.ellipse(dx, RIB.big + dy, w, h, 0.5, 0.4, Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.restore();
  // the three slots, cut open between the subunits
  for (const k of [-1, 0, 1]) {
    const sx = k * L.rib.slotDX;
    rr(ctx, sx - 26, RIB.msg - 24, 52, 48, 14);
    ctx.fillStyle = mix(c.bgDeep, col, 0.3);
    ctx.fill();
    // the fold in the wall of the A slot: the bacterial one has a lip, the human
    // one a notch, and the wedge only finds the first
    if (o.fold && k === 1) {
      ctx.beginPath();
      ctx.moveTo(sx + 26, RIB.msg - 24);
      ctx.lineTo(sx + 26 + (o.fold === 'bacterium' ? 11 : -11), RIB.msg);
      ctx.lineTo(sx + 26, RIB.msg + 24);
      ctx.closePath();
      ctx.fillStyle = mix(c.bgDeep, col, 0.55);
      ctx.fill();
    }
  }
  // the face, on the small subunit, looking up at the message
  const fy = RIB.small;
  if (jam) {
    // a jammed ribosome gets one bold cross over the whole face, which reads at
    // any size where two little crosses do not
    ctx.strokeStyle = darken(col, 0.6);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, fy - 11);
    ctx.lineTo(20, fy + 11);
    ctx.moveTo(20, fy - 11);
    ctx.lineTo(-20, fy + 11);
    ctx.stroke();
  } else {
    for (const sgn of [-1, 1]) {
      ellipse(ctx, sgn * 21, fy - 2, 8, 9.5);
      ctx.fillStyle = lighten(col, 0.7);
      ctx.fill();
      ellipse(ctx, sgn * 21 + (o.mood === 'think' ? sgn * 2 : 0), fy, 4.6, 5.2);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
    ctx.strokeStyle = darken(col, 0.75);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (o.mood === 'oops') {
      ctx.arc(0, fy + 7, 9, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.arc(0, fy + 3, 8, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
  if (o.slots) {
    for (let k = -1; k <= 1; k++) {
      const sx = x + k * L.rib.slotDX * s;
      const sy = oy + (RIB.msg - 38) * s;
      rr(ctx, sx - 10, sy - 10, 20, 20, 6);
      ctx.fillStyle = mix(c.bgDeep, col, 0.1);
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 14, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(['E', 'P', 'A'][k + 1], sx, sy + 1);
    }
  }
}

/**
 * A clover leaf. The origin (x, y) is the slot, where the message runs.
 * o: { x, y, anti, bead, wrong, scale }
 * The anticodon loop sits just under the message and the bead on the acceptor
 * end, up inside the big subunit. Every mark is placed in canvas coordinates,
 * never under a transform: the legibility check reads the coordinates passed to
 * fillText as if they were canvas coordinates.
 */
export function drawTrna(ctx, c, o = {}) {
  const s = o.scale ?? 1;
  const x = o.x;
  const y = o.y;
  const col = o.col ?? c.s4;
  const ap = o.antiPitch ?? 36;
  const arm = (ap / 2 + 16) * s;
  // the anticodon stem, in two arms that pass either side of the codon instead
  // of over it: the letters of the message stay readable
  ctx.save();
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 11 * s;
  ctx.lineCap = 'round';
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sgn * 13 * s, y - 32 * s);
    ctx.lineTo(x + sgn * arm, y + 10 * s);
    ctx.stroke();
  }
  ctx.strokeStyle = col;
  ctx.lineWidth = 7 * s;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sgn * 13 * s, y - 34 * s);
    ctx.lineTo(x + sgn * arm, y + 8 * s);
    ctx.stroke();
  }
  ctx.restore();
  // the two upper lobes
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    blob(ctx, x + sgn * 17 * s, y - 44 * s, 16 * s, 14 * s, 6, 0.06, sgn + 1);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    blob(ctx, x + sgn * 17 * s, y - 49 * s, 16 * s, 14 * s, 6, 0.06, sgn + 1);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ellipse(ctx, x - 18 * s, y - 55 * s, 6 * s, 3 * s, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // the anticodon loop, three letters directly under the codon it is reading
  if (o.anti) {
    const lw = ap + 32;
    rr(ctx, x - lw / 2 * s, y + 16 * s, lw * s, 26 * s, 13 * s);
    ctx.fillStyle = darken(mix(c.bgSurface, col, 0.5), 0.3);
    ctx.fill();
    rr(ctx, x - lw / 2 * s, y + 12 * s, lw * s, 26 * s, 13 * s);
    ctx.fillStyle = mix(c.bgSurface, col, 0.5);
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, Math.max(14, Math.round(15 * s)), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) ctx.fillText(o.anti[i], x + (-ap / 2 + i * (ap / 2)) * s, y + 25 * s);
  }
  if (o.bead) {
    const by = y - 84 * s;
    chainBead(ctx, c, o.bead, x, by, 16 * s, {});
    if (o.wrong) {
      ctx.save();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, by, 21 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/** The antibiotic: a wedge, drawn as a wedge. */
export function drawWedge(ctx, c, o = {}) {
  const s = o.s ?? 1;
  const col = o.col ?? c.wood;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.rot ?? 0);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-22, -10);
  ctx.lineTo(22, -10);
  ctx.lineTo(10, 16);
  ctx.lineTo(-10, 16);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-22, -16);
  ctx.lineTo(22, -16);
  ctx.lineTo(10, 10);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-15, -13);
  ctx.lineTo(15, -13);
  ctx.lineTo(11, -5);
  ctx.lineTo(-11, -5);
  ctx.closePath();
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  ctx.restore();
}

/** The medicine bottle, waiting above the two cells. */
export function drawBottle(ctx, c, o = {}) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.tipped ? -0.55 : 0);
  rr(ctx, -12, -46, 24, 13, 5);
  ctx.fillStyle = c.waste;
  ctx.fill();
  rr(ctx, -18, -36, 36, 50, 10);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.5);
  ctx.fill();
  rr(ctx, -14, -22, 28, 32, 7);
  ctx.fillStyle = mix(c.bgSurface, c.wood, 0.4);
  ctx.fill();
  drawWedge(ctx, c, { x: 0, y: -6, s: 0.55, rot: 0.25 });
  ellipse(ctx, -9, -30, 4, 7, -0.4);
  ctx.fillStyle = lighten(c.glass, 0.5);
  ctx.fill();
  ctx.restore();
}

/**
 * A chain of beads. o: { x, y, beads, r, pitch }
 * A bead in the wrong place gets a warning ring and a cross over its letter.
 */
export function drawChainRow(ctx, c, o = {}) {
  const beads = o.beads ?? [];
  const r = o.r ?? 15;
  const pitch = o.pitch ?? 38;
  for (let i = 0; i < beads.length - 1; i++) {
    ctx.save();
    ctx.strokeStyle = darken(c.meat, 0.2);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(o.x + i * pitch + r - 2, o.y);
    ctx.lineTo(o.x + (i + 1) * pitch - r + 2, o.y);
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < beads.length; i++) {
    const x = o.x + i * pitch;
    chainBead(ctx, c, beads[i].code ?? beads[i], x, o.y, r, {});
    if (beads[i].wrong) {
      ctx.save();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, o.y, r + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 5, o.y - 5);
      ctx.lineTo(x + 5, o.y + 5);
      ctx.moveTo(x + 5, o.y - 5);
      ctx.lineTo(x - 5, o.y + 5);
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }
}

/** A tick or a cross, small enough for a slot. */
export function drawTick(ctx, c, x, y, ok, r = 11) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, r * 0.32);
  ctx.strokeStyle = ok ? c.good : c.bad;
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.5, y + r * 0.05);
    ctx.lineTo(x - r * 0.1, y + r * 0.45);
    ctx.lineTo(x + r * 0.55, y - r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.45, y - r * 0.45);
    ctx.lineTo(x + r * 0.45, y + r * 0.45);
    ctx.moveTo(x + r * 0.45, y - r * 0.45);
    ctx.lineTo(x - r * 0.45, y + r * 0.45);
  }
  ctx.stroke();
  ctx.restore();
}

// -- The two cells (the jamming beat) ----------------------------------------

/**
 * A cell with a face, and the state of its ribosome. o: { x, y, kind, mood, s }
 * kind: 'bacterium' (a rod) or 'human' (a round cell with a nucleus)
 */
export function drawCell(ctx, c, o = {}) {
  const x = o.x;
  const y = o.y;
  const s = o.s ?? 1;
  const mood = o.mood ?? 'ok';
  const col = o.kind === 'bacterium' ? c.s6 : c.water;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (o.kind === 'bacterium') {
    rr(ctx, -78, -38, 156, 82, 41);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, -78, -46, 156, 82, 41);
    ctx.fillStyle = col;
    ctx.fill();
    // the wall, as a stroke so it is never read as a text plate
    ctx.save();
    ctx.strokeStyle = darken(col, 0.22);
    ctx.lineWidth = 4;
    ctx.beginPath();
    rr(ctx, -64, -32, 128, 54, 27);
    ctx.stroke();
    ctx.restore();
    ellipse(ctx, -42, -30, 19, 7, -0.4);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 8, 76, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-28, -10, 27, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s5, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-28, -14, 27, 0, Math.PI * 2);
    ctx.fillStyle = c.s5;
    ctx.fill();
    ellipse(ctx, -37, -25, 10, 5, -0.5);
    ctx.fillStyle = lighten(c.s5, 0.45);
    ctx.fill();
    ellipse(ctx, 28, -36, 21, 8, -0.4);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fill();
  }
  // the face
  const ink = darken(col, 0.75);
  const ex = o.kind === 'bacterium' ? 30 : 38;
  const ey = o.kind === 'bacterium' ? -8 : -2;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (mood === 'dead') {
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(ex + sgn * 16 - 6, ey - 6);
      ctx.lineTo(ex + sgn * 16 + 6, ey + 6);
      ctx.moveTo(ex + sgn * 16 + 6, ey - 6);
      ctx.lineTo(ex + sgn * 16 - 6, ey + 6);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(ex - 16, ey + 32);
    ctx.quadraticCurveTo(ex, ey + 20, ex + 16, ey + 32);
    ctx.stroke();
  } else {
    for (const sgn of [-1, 1]) {
      ellipse(ctx, ex + sgn * 16, ey, 7.5, 9);
      ctx.fillStyle = lighten(col, 0.85);
      ctx.fill();
      ellipse(ctx, ex + sgn * 16 + 2, ey + 2, 4.4, 5);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(ex, ey + 18, 8, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

// -- The cards ---------------------------------------------------------------

/**
 * The check, the way the slide puts it: the codon above, the anticodon below, the
 * links between them, and the bead the ribosome never looks at.
 * o: { codon, anti, ok, bead, wrong }
 */
export function drawCheckCard(ctx, c, o = {}) {
  const b = o.box ?? L.check;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, 'the one check', b.x + 16, b.y + 15, { bg: c.accent, size: 14, align: 'left' });
  const cx0 = b.x + 126;
  const topY = b.y + 34;
  const botY = b.y + 78;
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('codon', b.x + 18, topY);
  ctx.fillText('anticodon', b.x + 18, botY);
  const codon = o.codon ?? 'AAA';
  const anti = o.anti ?? 'UUU';
  for (let i = 0; i < 3; i++) {
    const x = cx0 + i * 36;
    rr(ctx, x - 15, topY - 15, 30, 30, 8);
    ctx.fillStyle = c.accent;
    ctx.fill();
    rr(ctx, x - 15, botY - 15, 30, 30, 8);
    ctx.fillStyle = c.s2;
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 16, true);
    ctx.textAlign = 'center';
    ctx.fillText(codon[i] ?? '-', x, topY + 1);
    ctx.fillText(anti[i] ?? '-', x, botY + 1);
    ctx.save();
    ctx.strokeStyle = o.ok === false ? c.bad : c.good;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, topY + 18);
    ctx.lineTo(x, botY - 18);
    ctx.stroke();
    ctx.restore();
  }
  if (o.ok !== null && o.ok !== undefined) drawTick(ctx, c, cx0 + 120, b.y + 56, o.ok);
  if (o.bead) {
    chainBead(ctx, c, o.bead, cx0 + 160, b.y + 56, 17, {});
    if (o.wrong || o.reject) {
      ctx.save();
      ctx.strokeStyle = o.reject ? c.bad : c.warning;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx0 + 160, b.y + 56, 22, 0, Math.PI * 2);
      ctx.stroke();
      if (o.reject) drawTick(ctx, c, cx0 + 160, b.y + 56, false, 9);
      ctx.restore();
    }
    pill(ctx, c, o.reject ? 'bead: thrown out' : 'bead: not checked', cx0 + 198, b.y + 56, {
      bg: o.reject ? c.bad : o.wrong ? c.warning : c.labelMuted,
      size: 14,
      align: 'left',
    });
  }
}

/**
 * The record: the chain the message should give, the tallies, and the log.
 * o: { want, tally, lines, verdict }
 */
export function drawRecord(ctx, c, o = {}) {
  const b = L.record;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, 'as written', b.x + 16, b.y + 24, { bg: c.labelMuted, size: 14, align: 'left' });
  const want = o.want ?? [];
  for (let i = 0; i < want.length; i++) {
    chainBead(ctx, c, want[i], b.x + 132 + i * 30, b.y + 24, 12);
  }
  const t = o.tally;
  if (t) {
    let x = b.x + 276;
    const chips = [
      { text: `correct ${t.correct}`, col: c.good },
      { text: `broken ${t.broken}`, col: t.broken ? c.warning : c.labelMuted },
    ];
    if (t.missing) chips.push({ text: `${t.missing} bead${t.missing === 1 ? '' : 's'} missing`, col: c.accent });
    for (const ch of chips) {
      const r = pill(ctx, c, ch.text, x, b.y + 24, { bg: ch.col, size: 14, align: 'left' });
      x += r.w + 8;
    }
  }
  let x = b.x + 16;
  const y = b.y + 62;
  if (o.chain != null) {
    const n = o.chain;
    x += pill(ctx, c, n ? `chain: ${n} bead${n === 1 ? '' : 's'}` : 'chain: not made yet', x, y, {
      bg: n ? c.s4 : c.labelMuted, size: 14, align: 'left',
    }).w + 8;
  }
  for (const ln of o.lines ?? []) {
    const r = pill(ctx, c, ln.text, x, y, { bg: ln.col, size: 14, align: 'left' });
    x += r.w + 8;
  }
}

/** One of the three sabotage cards, for the prediction beat of the what-if. */export function drawSabotageCard(ctx, c, o = {}) {
  const b = o.box;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, o.title, b.x + b.w / 2, b.y + 22, { bg: o.col, size: 15 });
  if (o.mark) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 44, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.mark, b.x + b.w / 2, b.y + 86);
  }
  if (o.icon) o.icon(ctx, c, b.x + b.w / 2, b.y + 150);
  if (o.note) pill(ctx, c, o.note, b.x + b.w / 2, b.y + b.h - 24, { bg: c.labelMuted, size: 14 });
}

/** Icon: the right bead and the wrong bead, side by side. */
export function iconWrongBead(ctx, c, x, y) {
  chainBead(ctx, c, 'K', x - 38, y, 18);
  ctx.save();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(x + 8, y);
  ctx.stroke();
  ctx.restore();
  chainBead(ctx, c, 'A', x + 38, y, 18);
  ctx.save();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x + 38, y, 23, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Icon: a strip with one letter cut out. */
export function iconCut(ctx, c, x, y) {
  const letters = 'AUGAA';
  for (let i = 0; i < 5; i++) {
    const bx = x - 56 + i * 26;
    const gone = i === 2;
    rr(ctx, bx - 10, y - 14, 20, 28, 6);
    ctx.fillStyle = gone ? mix(c.bgSurface, c.stroke, 0.5) : c.labelMuted;
    ctx.fill();
    ctx.fillStyle = gone ? c.label : c.bgDeep;
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letters[i], bx, y + 1);
    if (gone) drawBlades(ctx, c, bx, y);
  }
}

/** Icon: a wedge over an open slot. */
export function iconWedge(ctx, c, x, y) {
  rr(ctx, x - 38, y - 24, 76, 48, 13);
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.6);
  ctx.fill();
  rr(ctx, x + 10, y - 16, 20, 32, 9);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  drawWedge(ctx, c, { x, y: y - 38, s: 0.9 });
}

// -- Two more drawings the explain scene needs --------------------------------

/**
 * A charging enzyme: a protein with two pockets. The clover leaf sits in the
 * first pocket; the bead it picked is in the second, and `eject` (0..1) throws
 * a wrong one out of it. o: { x, y, s, anti, bead, eject, wrong }
 */
export function drawEnzyme(ctx, c, o = {}) {
  const s = o.s ?? 1;
  const col = o.col ?? c.s3;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.scale(s, s);
  // the body, with a hollow for each pocket
  ctx.beginPath();
  blob(ctx, 0, 0, 62, 48, 8, 0.05, 3.1);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, 0, -5, 62, 48, 8, 0.05, 3.1);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -30, -30, 20, 8, -0.4);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  for (const dx of [-30, 30]) {
    ctx.beginPath();
    ctx.arc(dx, -2, 20, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, col, 0.3);
    ctx.fill();
  }
  ctx.restore();
  if (o.anti) {
    // the pocket clover is too small to letter, and its anticodon is already on
    // the check card, so it goes in bare
    drawTrna(ctx, c, { x: o.x - 30 * s, y: o.y + 16 * s, anti: null, scale: 0.5 * s, bead: null });
  }
  if (o.bead) {
    const u = Math.max(0, Math.min(1, o.eject ?? 0));
    const bx = o.x + 30 * s + 76 * s * u;
    const by = o.y - 2 * s - Math.sin(u * Math.PI) * 58 * s;
    chainBead(ctx, c, o.bead, bx, by, 13 * s, {});
    if (o.wrong) {
      ctx.save();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bx, by, 18 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/**
 * A small strip for the explain scene: the message with `cut.n` letters cut at
 * `cut.at`, drawn at a chosen pitch. o: { x, y, pitch, at, n, hot }
 */
export function drawMiniStrip(ctx, c, o = {}) {
  const pitch = o.pitch ?? 16;
  const y = o.y ?? 60;
  for (let j = 0; j < MSG.length; j++) {
    const x = o.x + pitch / 2 + j * pitch;
    const gone = j >= o.at && j < o.at + o.n;
    const hot = !!o.hot && !gone && (j - o.at) % 3 === 0;
    rr(ctx, x - pitch / 2 + 1, y - 10, pitch - 2, 20, 5);
    ctx.fillStyle = gone ? mix(c.bgSurface, c.stroke, 0.5) : hot ? c.accent : c.labelMuted;
    ctx.fill();
    ctx.fillStyle = gone || hot ? c.label : c.bgDeep;
    ctx.font = font(c, 800, 14, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(MSG[j], x, y + 1);
    if (gone) drawBlades(ctx, c, x, y);
  }
}

