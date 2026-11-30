/**
 * MoleCounterScene-small-dozen - blk-l03-02-02-s06 (what-if). Kabir's mole is a
 * thousand atoms, because a dozen is not big enough for a balance to see. Turn
 * the dial and his pile reads 0.0 g, the water recipe cannot be weighed out, and
 * the ladder of counts shows the first one a balance can read.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 Setup  - Kabir's guesses on a number line, the predict-first question, and
 *              every control hidden until a prediction is locked in.
 *   1 Run    - the mole-dial. Real: 6.022 x 10^23 atoms, 1.0 g, 18 g of water.
 *              Kabir's: 1 000 atoms, 1.7 x 10^-21 g, a recipe no kitchen can weigh.
 *   2 Nails  - the ladder of counts, from a dozen up to a mole. Only the last rung
 *              moves the balance.
 *
 * Canvas: the dial is drawn on the canvas so its position reads in a still, a
 * pile of atoms goes on the balance, and the ladder is a real object. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, alpha, leader } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  AVOGADRO, AVOGADRO_SHORT, MASS_H, KABIR_N, gramsFor, massOf, drawBalance,
  drawCountLadder, drawDial, drawTick, drawCross, drawAtomFace,
} from './MoleKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const CAP = [1.2, 2.2, 0.9];

/** Kabir's guesses along a log number line from 1 to 10^24. */
const GUESSES = [
  { n: 12, label: 'a dozen' },
  { n: 1e3, label: 'a thousand' },
  { n: 1e9, label: 'a billion' },
  { n: 1e15, label: '10^15' },
  { n: 1e21, label: '10^21' },
];
const LINE = { x0: 80, x1: 640, y: 250 };
const lineX = (n) => LINE.x0 + (Math.log10(n) / 24) * (LINE.x1 - LINE.x0);

export class MoleCounterSceneSmallDozen extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() covers the dial turn and the ladder sweep
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s small mole. His guesses climb a number line towards a count big enough for a balance. Turn the dial ' +
    'and the pile on the balance is either Avogadro\'s number, 602,200,000,000,000,000,000,000 atoms, which reads ' +
    '1.0 gram, or a thousand atoms, which is 1.7 times ten to the minus twenty-one grams and reads 0.0. So in ' +
    'Kabir\'s world the recipe for water, 2 H2 plus O2 giving 2 H2O, needs 3 times ten to the minus twenty grams ' +
    'instead of 18, and no kitchen can weigh it. The ladder shows that a dozen, a thousand, and even a thousand ' +
    'million million all read 0.0 grams: the first count a balance can read is a mole.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Real mole: 6.022 \u00d7 10^23', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's mole: a thousand", inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._pick = null;          // the locked-in prediction: 'gram' or 'small'
    this._p = 0;
    this._cap = CAP[0];
    this._hits = [];
  }

  enter(stage) {
    this._p = 0;
    this._cap = CAP[stage] ?? 1.2;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }
  getControlValue() { return undefined; }

  _replay() {
    this._p = 0;
    this.requestUiUpdate?.();
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._replay();
      if (this.stage === S_NAILS && id === 'on') this.celebrate(0, 0, 0);
    }
    this.requestUiUpdate?.();
  }

  _tap(x, y, id) {
    const hit = this._hits.find((h) => Math.abs(x - h.x) < h.w / 2 && Math.abs(y - h.y) < h.h / 2);
    if (!hit) return false;
    this._pick = hit.id;
    this.requestUiUpdate?.();
    return true;
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) {
      this._tap(p.x, p.y, 'gram') || this._tap(p.x, p.y, 'small');
      return;
    }
    // A tap on the dial flips it.
    if (Math.hypot(p.x - 76, p.y - 440) < 40) {
      this.mode = this.mode === 'on' ? 'off' : 'on';
      this._dialled = true;
      this._replay();
      this.requestUiUpdate?.();
    }
  }

  update(d) { this._p = Math.min(this._cap, this._p + d); }

  busy() { return this._p < this._cap; }

  // -- Beat 0: the guesses, and a prediction locked in ------------------------------------

  _beatSetup(ctx, c, t) {
    const q = popAt(this.age, 0.35);
    if (q) pill(ctx, c, 'predict: what does a mole of H weigh here?', 372, 40, { bg: c.warning, size: 16, ...q });
    // The number line, in powers of ten.
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 1);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(LINE.x0, LINE.y);
    ctx.lineTo(LINE.x1, LINE.y);
    ctx.stroke();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    for (let e = 0; e <= 24; e += 4) {
      const x = LINE.x0 + (e / 24) * (LINE.x1 - LINE.x0);
      ctx.beginPath();
      ctx.moveTo(x, LINE.y - 7);
      ctx.lineTo(x, LINE.y + 7);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = c.labelMuted;
    ctx.font = '700 14px ' + c.fontBody;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', LINE.x0, LINE.y + 22);
    ctx.textAlign = 'right';
    ctx.fillText('10^24', LINE.x1, LINE.y + 22);
    // Kabir's trail of guesses, staggered so the chips never collide.
    GUESSES.forEach((g, i) => {
      const x = lineX(g.n);
      const cy = i % 2 ? 224 : 196;
      ctx.save();
      ctx.strokeStyle = alpha(c.labelMuted, 0.9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, LINE.y - 4);
      ctx.lineTo(x, cy + 12);
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(x, LINE.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = c.labelMuted;
      ctx.fill();
      pill(ctx, c, g.label, x, cy, { bg: c.s5, size: 14 });
    });
    // Where he has not got to yet.
    const tx = lineX(AVOGADRO);
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, LINE.y - 16);
    ctx.lineTo(tx, LINE.y + 16);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'big enough to weigh', 640, 168, { bg: c.accent, size: 14, align: 'right' });
    leader(ctx, tx, LINE.y - 18, 640 - 150, 168, c.accent, 0.8);
    pill(ctx, c, "Kabir's rule", 16, 40, { bg: c.s4, size: 15, align: 'left' });
    const tq = popAt(this.age, 0.6);
    if (tq) pill(ctx, c, 'tries a bigger one', 340, 132, { bg: c.labelMuted, size: 15, ...tq });
    // The two answers the learner may commit to.
    const a = pill(ctx, c, '1 gram', 232, 470, { bg: this._pick === 'gram' ? c.good : c.labelMuted, size: 16 });
    const b = pill(ctx, c, 'too small to weigh', 452, 470, { bg: this._pick === 'small' ? c.good : c.labelMuted, size: 16 });
    this._hits = [{ id: 'gram', x: 232, y: 470, w: a.w, h: a.h }, { id: 'small', x: 452, y: 470, w: b.w, h: b.h }];
    if (this._pick) {
      drawTick(ctx, c, this._pick === 'gram' ? 232 - a.w / 2 - 16 : 452 - b.w / 2 - 16, 470, 9, c.good);
      pill(ctx, c, 'prediction locked', 232, 502, { bg: c.labelMuted, size: 14 });
    } else {
      pill(ctx, c, 'tap your answer to lock it in', 452, 502, {
        bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
    drawKabir(ctx, c, 110, 402, 0.52, this._pick ? 'proud' : 'think', t);
  }

  // -- Beat 1: the dial, and the balance that cannot see his mole ----------------------------

  _beatRun(ctx, c, t) {
    const kabir = this.mode === 'on';
    const settled = this._p >= 1.1;
    // The pile on the pan: the same nine drawn atoms in both worlds, a sample of
    // whichever count is in force. The chip says which.
    const shiver = !settled ? 0 : 0;
    for (let i = 0; i < 9; i++) {
      const row = i % 3, col = (i / 3) | 0;
      const j = (kabir && !settled ? Math.sin(this.age * 22 + i) * 2.2 : 0) + shiver;
      drawAtomFace(ctx, c, 'H', 170 + (col - 1) * 28 + j, 330 - row * 19 - 12, 11, t, { mood: settled ? 'happy' : 'sad' });
    }
    drawBalance(ctx, c, 170, 330, kabir ? 0 : settled ? MASS_H : 0, { s: 0.9 });
    pill(ctx, c, 'weigh a mole of hydrogen', 16, 40, { bg: c.labelMuted, size: 15, align: 'left' });
    const count = kabir ? `${KABIR_N} atoms` : AVOGADRO_SHORT;
    pill(ctx, c, count, 170, 268, { bg: kabir ? c.bad : c.s1, size: 15 });
    const g = kabir ? gramsFor(KABIR_N, 1) : gramsFor(AVOGADRO, 1);
    const rp = popAt(this._p, 1.1);
    if (settled) pill(ctx, c, g, 170, 236, { bg: kabir ? c.bad : c.good, size: 16, ...(rp ?? {}) });
    else if (!this._dialled) pill(ctx, c, 'turn the dial, then read it', 170, 236, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });

    // The record card: what a mole weighs, and what the water recipe needs.
    drawCard(ctx, c, 350, 110, 314, 288);
    pill(ctx, c, 'the water recipe', 364, 132, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, '2 H2 + O2 \u2192 2 H2O', 507, 170, { bg: c.s7, size: 15 });
    ctx.fillStyle = c.labelMuted;
    ctx.font = '700 14px ' + c.fontBody;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('a mole of water is 18 g', 507, 206);
    const wq = kabir ? gramsFor(KABIR_N, 18) : '18.0 g';
    pill(ctx, c, wq, 507, 244, { bg: kabir ? c.bad : c.good, size: 17 });
    pill(ctx, c, 'weigh this much water', 507, 278, { bg: c.labelMuted, size: 14 });
    if (kabir) pill(ctx, c, '20 more zeroes', 507, 312, { bg: c.bad, size: 15 });
    else pill(ctx, c, 'a kitchen can do this', 507, 312, { bg: c.good, size: 15 });
    pill(ctx, c, kabir ? 'the balance reads 0.0 g' : 'the balance reads 1.0 g', 507, 346, {
      bg: kabir ? c.bad : c.good, size: 15,
    });
    if (settled) {
      pill(ctx, c, kabir ? 'his mole cannot be weighed' : 'a mole turns atoms into grams', 507, 376, {
        bg: kabir ? c.bad : c.good, size: 15,
      });
      if (kabir) drawCross(ctx, c, 366, 376, 9, c.bad);
      else drawTick(ctx, c, 366, 376, 9, c.good);
    }
    drawKabir(ctx, c, 310, 402, 0.55, settled ? (kabir ? 'oops' : 'proud') : 'think', t);
    // The dial itself, so its position reads in a still.
    drawDial(ctx, c, 76, 440, kabir, t);
    this._hits = [];
  }

  // -- Beat 2: the ladder of counts a balance can read ---------------------------------------

  _beatNails(ctx, c, t) {
    const kabir = this.mode === 'on';
    const rungs = [
      { label: 'a dozen \u00b7 12', grams: massOf(12, 1), col: c.labelMuted },
      { label: "Kabir's mole \u00b7 1 000", grams: massOf(KABIR_N, 1), col: kabir ? c.bad : c.labelMuted },
      { label: '10^15 atoms', grams: massOf(1e15, 1), col: c.labelMuted },
      { label: '10^20 atoms', grams: massOf(1e20, 1), col: c.labelMuted },
      { label: 'a mole \u00b7 6.022 \u00d7 10^23', grams: MASS_H, col: c.s1, big: true },
    ];
    const rows = drawCountLadder(ctx, c, { x: 70, y: 120, w: 560, h: 280 }, rungs, { t });
    pill(ctx, c, 'same handful, every rung', 350, 100, { bg: c.labelMuted, size: 14 });
    // The learner's prediction, marked on the rung it is about.
    if (this._pick) {
      const r = this._pick === 'gram' ? rows[4] : rows[1];
      const right = this._pick === 'gram';
      if (right) drawTick(ctx, c, r.x - 22, r.y, 10, c.good);
      else drawCross(ctx, c, r.x - 22, r.y, 10, c.bad);
    }
    // A sweep down the ladder while the dial is being read.
    if (this._p < this._cap) {
      const k = this._p / this._cap;
      const y = 130 + k * 260;
      ctx.save();
      ctx.strokeStyle = alpha(c.warning, 1 - k * 0.6);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(84, y);
      ctx.lineTo(636, y);
      ctx.stroke();
      ctx.restore();
    }
    pill(ctx, c, 'the smallest count that reads a whole gram', 350, 448, { bg: c.good, size: 16 });
    pill(ctx, c, 'every rung above it still reads 0.0 g', 350, 486, { bg: c.labelMuted, size: 14 });
    drawKabir(ctx, c, 618, 148, 0.45, kabir ? 'oops' : 'proud', t);
    drawDial(ctx, c, 76, 440, kabir, t);
    this._hits = [];
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 668, 402);
    if (this.stage === S_SETUP) this._beatSetup(ctx, c, t);
    else if (this.stage === S_RUN) this._beatRun(ctx, c, t);
    else this._beatNails(ctx, c, t);
  }
}
