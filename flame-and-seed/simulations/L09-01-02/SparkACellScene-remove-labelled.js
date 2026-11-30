/**
 * SparkACellScene-remove-labelled - blk-l09-01-02-s04 (explain). The loop
 * once more, with what each part does hung on it: the tape and the
 * machines, the energy caught in steps as coins, the wall that keeps the
 * inside different, and the copying that lets the kind change.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Loop    - the ring of four, with a bead running round it.
 *   1 Books   - a chip per part lights up one at a time as the paragraph names it.
 *   2 Kind    - the four parts, and what a living thing is made of.
 *   3 Arrows  - each arrow of the loop, and the card that has not got it.
 *   4 Closed  - the ring goes green, the four jobs speak, confetti.
 *
 * Canvas: a bead going round the loop is the model, and the part chips arriving
 * one at a time is the paragraph being read; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  alpha, mix, darken, lighten, ellipse, rr, pill, popAt, drawCard,
} from '../shared/StoryKit.js';
import {
  DECK, CARD_COL, drawBench, drawTape, drawRibosome, drawTurbine, drawCardFace, drawWallChip, drawLoopRing,
} from './SparkCellKit.js';

const S_LOOP = 0, S_BOOKS = 1, S_KIND = 2, S_ARROWS = 3, S_CLOSED = 4;

const BEAT_STEP_MAP = [
  [{ idx: S_LOOP, dwellMs: null }],
  [{ idx: S_BOOKS, dwellMs: null }],
  [{ idx: S_KIND, dwellMs: null }],
  [{ idx: S_ARROWS, dwellMs: null }],
  [{ idx: S_CLOSED, dwellMs: null }],
];

// The loop's four parts, round the ring, in the order the closing sentence gives.
// The ring: centred and big for the loop beats, pushed left and small for the arrows beat.
const RING = { cx: 340, cy: 244, r: 134 };
const RING_SMALL = { cx: 122, cy: 258, r: 58 };
const PARTS = [
  { id: 'tape', tag: 'the tape', role: 'holds the recipes', clock: 10.5, col: 's4' },
  { id: 'machines', tag: 'the machines', role: 'built from the tape', clock: 1.5, col: 's5' },
  { id: 'energy', tag: 'the energy', role: 'caught in steps, as coins', clock: 4.5, col: 's2' },
  { id: 'wall', tag: 'the wall', role: "keeps the inside different", clock: 7.5, col: 's1' },
];
// What each part does for the loop, as blk-l09-01-02-s04 beat 1 gives it.
const BOOKS = [
  { id: 'tape', books: ['copied with small slips'], col: 's4' },
  { id: 'machines', books: ['catch energy'], col: 's5' },
  { id: 'energy', books: ['pays to build and copy'], col: 's2' },
  { id: 'wall', books: ['holds it in one place'], col: 's1' },
];
/** The six arrows of the loop, and the cards that never got that one. */
const ARROWS = [
  { tag: 'a wall', missing: ['flame', 'virus', 'cloud'] },
  { tag: 'energy caught in steps', missing: ['flame', 'boiled'] },
  { tag: 'a tape', missing: ['robot', 'salt'] },
  { tag: 'machines built from the tape', missing: ['boiled', 'robot', 'virus'] },
  { tag: 'copying', missing: ['mule', 'robot'] },
  { tag: 'a kind that changes', missing: ['mule'] },
];

const at = (clock, rad, ring = RING) => {
  const a = (clock / 12) * Math.PI * 2 - Math.PI / 2;
  return { x: ring.cx + Math.cos(a) * rad, y: ring.cy + Math.sin(a) * rad, a };
};

export class SparkACellSceneRemoveLabelled extends StoryScene {
  static CONTINUOUS = false;      // the bead's lap is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A ring of four stations with a bead going round it: the tape, the machines, the energy caught in steps as ' +
    'coins, and the wall that keeps the inside different. A chip lights up on each in turn: the tape is copied ' +
    'with small slips, the machines catch energy, the coins pay to build and copy, and the wall holds it all in ' +
    'one place. Then the six arrows of the loop are shown one at a time, each with the Prologue cards that ' +
    'never got that arrow, and the ring closes green: only the live seed has all six.';

  static CONTROLS = [
    { type: 'button', id: 'round', label: 'Send the bead round' },
    { type: 'button', id: 'cards', label: 'Lay out the cards' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lap = 0;              // seconds the bead has been going round
    this._going = false;
    this._cards = 0;            // 0 hidden, 1 the deck fanned out along the bottom
    this._pulse = -1;           // seconds since the ring closed
  }

  enter(stage) {
    this._lap = 0;
    this._going = false;
    this._cards = 0;
    this._pulse = stage === S_CLOSED ? 0 : -1;   // the ring closes, and that is the moment
    if (stage === S_CLOSED) this.celebrate(RING.cx, RING.cy, 30);
    this.requestUiUpdate?.();
  }

  isControlHidden() { return false; }
  isControlDisabled(id) { return id === 'round' && this._going; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'round') { this._going = true; this._lap = 0; }
    else if (id === 'cards') { this._cards = this._cards ? 0 : 1; if (this._cards) this._going = true; }
    this.requestUiUpdate?.();
  }

  pointerUp() {
    this._going = true;
    this._lap = 0;
  }

  update(d) {
    if (!this._going) return;
    this._lap += d;
    if (this._lap > LAP_S) { this._going = false; this._lap = LAP_S; }
  }

  busy() { return this._going || (this._pulse >= 0 && this._pulse < PULSE_S); }

  // -- Draw ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const stage = this.stage;
    if (this._pulse >= 0 && this._pulse < PULSE_S) this._pulse += 1 / 60;
    if (stage === S_KIND) this._drawKind(ctx, c, t);
    else this._drawLoop(ctx, c, t);
    this._drawCards(ctx, c, t);
  }

  /** The ring, its four parts, and the bead going round it. */
  _drawLoop(ctx, c, t) {
    const stage = this.stage;
    const lit = stage >= S_CLOSED;
    const R = stage === S_ARROWS ? RING_SMALL : RING;
    const col = lit ? c.good : c.accent;
    drawLoopRing(ctx, c, { cx: R.cx, cy: R.cy, r: R.r, turns: 4, gap: 0.34, col });
    if (lit) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(R.cx, R.cy, R.r, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.good, 0.45);
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
    // the bead: the one thing that goes round
    const u = this._going ? this._lap / LAP_S : (t * 0.08) % 1;
    const ba = -Math.PI / 2 + u * Math.PI * 2;
    const bx = R.cx + Math.cos(ba) * R.r, by = R.cy + Math.sin(ba) * R.r;
    ellipse(ctx, bx, by + 2, 10, 6);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ellipse(ctx, bx, by, 10, 6);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, bx - 2.5, by - 1.6, 3.6, 1.8, -0.3);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
    // the four parts of the loop, on the ring
    if (stage !== S_KIND) PARTS.forEach((p, i) => this._part(ctx, c, p, i, t, lit, R, stage >= S_ARROWS));
    // the part chips, one part at a time
    if (stage >= S_BOOKS && stage < S_ARROWS) {
      BOOKS.forEach((b, i) => {
        const s = at(PARTS[i].clock, RING.r + 62);
        const p = popAt(this.age, 0.3 + i * 0.45);
        if (!p) return;
        pill(ctx, c, b.books.join('  '), s.x, s.y, { bg: c[b.col], size: 14, ...p });
      });

    }
    // what the beat is about
    if (stage === S_ARROWS) {
      pill(ctx, c, 'one arrow at a time', 476, 34, { bg: c.accent, size: 15 });
      pill(ctx, c, 'the loop', RING_SMALL.cx, 132, { bg: c.accent, size: 15 });
      drawCardFace(ctx, c, 'seed', RING_SMALL.cx, RING_SMALL.cy, 0.92, t);
      this._drawArrows(ctx, c, t);
    } else if (stage !== S_CLOSED) {
      // the closing beat has its own headline ("only the seed has all six"),
      // in this same slot - the generic one would sit under it
      pill(ctx, c, stage === S_BOOKS ? 'what each part does' : 'the loop, closed',
        RING.cx, 34, { bg: c.accent, size: 15 });
    }
    if (stage === S_CLOSED) {
      const a0 = this._pulse < 0 ? this.age : this._pulse;
      [['builds machines', 0], ['catches energy', 0.25], ['keeps the wall', 0.5], ['copies the tape', 0.75]]
        .forEach(([txt, k], i) => {
          const p = popAt(a0, k);
          if (p) pill(ctx, c, txt, RING.cx, 186 + i * 42, { bg: c.good, size: 15, ...p });
        });
      const q = popAt(a0, 1.1);
      if (q) {
        drawCardFace(ctx, c, 'seed', RING.cx, 452, 1.5, t);
        pill(ctx, c, 'the live seed: every arrow', RING.cx, 500, { bg: c.good, size: 15, ...q });
      }
      const p = popAt(a0, 0.1);
      if (p) pill(ctx, c, 'only the seed has all six', RING.cx, 34, { bg: c.good, size: 15, ...p });
      void t;
    }
  }

  /** One station: its drawing on the ring, its name chip just inside it. */
  _part(ctx, c, p, i, t, lit, R = RING, bare = false) {
    const col = lit ? c.good : c[p.col];
    const s = at(p.clock, R.r, R);
    const n = at(p.clock, R.r - 52, R);
    const pop = popAt(this.age, 0.1 + i * 0.2);
    const k = R === RING_SMALL ? 0.5 : 1;
    if (p.id === 'tape') drawTape(ctx, c, s.x, s.y, 0.86 * k, t, { beads: 13 });
    else if (p.id === 'machines') drawRibosome(ctx, c, s.x, s.y, 0.9 * k, t, {});
    else if (p.id === 'energy') drawTurbine(ctx, c, s.x, s.y, 0.72 * k, t, { live: 1 });
    else drawWallChip(ctx, c, s.x, s.y, s.a + Math.PI / 2, 0.95 * k);
    if (pop && !bare) pill(ctx, c, p.tag, n.x, n.y, { bg: col, size: 15, ...pop });
  }

  /** Beat 3: the six arrows, each with the cards that never got that one. */
  _drawArrows(ctx, c, t) {
    const x0 = 204, w = 460, rowH = 58;
    ARROWS.forEach((a, i) => {
      const y = 58 + i * rowH;
      const pop = popAt(this.age, i * 0.45);
      if (!pop) return;
      rr(ctx, x0, y, w, rowH - 8, 9);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.5);
      ctx.fill();
      pill(ctx, c, a.tag, x0 + 12, y + 14, { bg: c.accent, size: 14, align: 'left' });
      let px = x0 + 12;
      a.missing.forEach((id, k) => {
        const p = popAt(this.age, i * 0.45 + 0.18 + k * 0.1);
        if (!p) return;
        drawCardFace(ctx, c, id, px + 11, y + 38, 0.38, t);
        ctx.beginPath();
        ctx.moveTo(px + 27, y + 32); ctx.lineTo(px + 33, y + 44);
        ctx.moveTo(px + 33, y + 32); ctx.lineTo(px + 27, y + 44);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();
        px += 36;
        px += pill(ctx, c, DECK[id].tag, px, y + 38, { bg: c.bad, size: 14, align: 'left', ...p }).w + 10;
      });
    });
    const p = popAt(this.age, 3.4);
    if (p) pill(ctx, c, 'the live seed: all six', x0 + w / 2, 58 + 6 * rowH + 4, { bg: c.good, size: 15, ...p });
  }

  /** Beat 2: what a living thing is made of, beside a seed that is doing it. */
  _drawKind(ctx, c, t) {
    pill(ctx, c, 'a walled bit of chemistry', RING.cx, 34, { bg: c.accent, size: 15 });
    drawCardFace(ctx, c, 'seed', 172, 236, 2.3, t);
    pill(ctx, c, 'the live seed', 172, 320, { bg: c.good, size: 15 });
    const rows = [
      ['a wall', c.s1, 396, 168], ['energy, in steps', c.s2, 556, 168],
      ['a tape', c.s4, 396, 232], ['copies with small errors', c.s5, 556, 232],
    ];
    rows.forEach((r, i) => {
      const p = popAt(this.age, 0.3 + i * 0.4);
      if (!p) return;
      pill(ctx, c, r[0], r[2], r[3], { bg: r[1], size: 15, ...p });
    });
    const p2 = popAt(this.age, 2.2);
    if (p2) pill(ctx, c, 'keeps building itself', 476, 300, { bg: c.accent, size: 15, ...p2 });
    const p3 = popAt(this.age, 2.7);
    if (p3) pill(ctx, c, 'every arrow of the loop', 476, 340, { bg: c.labelMuted, size: 14, ...p3 });
  }

  /** The deck along the bottom, when the learner asks for it. */
  _drawCards(ctx, c, t) {
    if (!this._cards) return;
    const ids = ['flame', 'boiled', 'dryseed', 'mule', 'machine'];
    pill(ctx, c, "the Prologue's deck", 60, 396, { bg: c.labelMuted, size: 14, align: 'left' });
    ids.forEach((id, i) => {
      const x = 108 + i * 116;
      drawCard(ctx, c, x - 52, 412, 104, 92, 0.96);
      drawCardFace(ctx, c, id, x, 452, 0.8, t);
      pill(ctx, c, DECK[id].tag, x, 490, { bg: CARD_COL(c, id), size: 14 });
    });
  }
}

const LAP_S = 4.0;
const PULSE_S = 1.6;
