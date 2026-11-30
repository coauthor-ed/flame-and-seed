/**
 * PeaGardenScene-two-trait-labelled - blk-l08-02-03-s04 (explain). The
 * paragraph-by-paragraph replay of the nine-to-three-to-three-to-one result:
 * the four things one TtRr can hand on, the sixteen boxes coloured and counted,
 * the two factors visibly not travelling together, three-to-one times
 * three-to-one, and III.8's two coins for the counting.
 *
 * Beats (splitSteps() counts 5):
 *   0 Four  - one TtRr, and the four choices it makes: TR, Tr, tR or tr, each a
 *             quarter. Two parents, four choices each, sixteen boxes.
 *   1 Colour- the boxes arrive one at a time and are coloured by what each one
 *             shows. The tally reads nine, three, three, one.
 *   2 Apart  - the two factors do not travel together: the ring walks the twelve
 *             boxes that are tall, then the twelve that are round, and they are
 *             not the same twelve.
 *   3 Three - each pair of factors gives three to one, and the two multiply into
 *             nine, three, three, one.
 *   4 Coins - III.8's counting again: two coins, four outcomes; two traits,
 *             sixteen boxes. The button walks the four pairs round in turn, so
 *             it says "next", not "toss": nothing here is left to chance.
 *
 * Canvas: boxes arriving, a coin turning, plants standing in the kinds' own
 * colours. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix } from '../shared/StoryKit.js';
import {
  KINDS, GAMETES, SQUARE, SQUARE_COUNTS, BoxFill, kindCol, fadeIn,
  drawGarden, drawPeaPlant, drawPeaMark, drawPunnett, drawTallyCard, drawRatioBar, drawCoin,
} from './PeaGardenKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_FOUR = 0, S_COLOUR = 1, S_APART = 2, S_THREE = 3, S_COINS = 4;

// Three columns, one record card:
//   x  22.. 196   what a TtRr hands on (b0) / one plant of each kind (b1-b3)
//   x 212.. 416   the sixteen-box square
//   x 436.. 664   the beat's own panel
//   y 356.. 502   the record card, four columns of 150
// Three columns above one full-width record:
//   x  22.. 200   the parent and the four gametes it hands on, on every beat -
//                 they are what the square is made of, so they stay on screen
//   x 214.. 430   the sixteen-box square
//   x 448.. 664   whatever this beat is arguing
//   y 356.. 502   the record card, four columns of 150
const SQ = { x0: 214, y0: 106, cell: 40 };
const CARD = { x: 20, y: 356, w: 640, h: 146 };
const LEFT = { x: 22, w: 178 };
const SIDE = { x: 448, w: 216 };
/** How long the ring rests on each box of the twelve it is walking. */
const RING_STEP = 0.5;

export class PeaGardenSceneTwoTraitLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One double hybrid, TtRr, hands on TR, Tr, tR or tr, each a quarter of the time, so two parents give sixteen ' +
    'boxes. Coloured by what they show, those boxes read nine tall round, three tall wrinkled, three short round ' +
    'and one short wrinkled: nine to three to three to one. The height factor and the shape factor travel apart - ' +
    'the twelve tall boxes and the twelve round boxes are not the same twelve - and each pair of factors gives ' +
    'three to one, so the two multiply. Two coins give four outcomes; two traits give sixteen boxes.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Colour the boxes again' },
    { type: 'button', id: 'toss', label: 'Next pair of coins' },
  ];

  constructor(container, config) {
    super(container, config);
    this._fill = new BoxFill(4);
    this._toss = { phase: 'idle', pt: 0, from: ['H', 'H'], to: ['H', 'H'] };
    this._cheered = false;
    this._ringAt = -1;
  }

  enter(stage) {
    // Everything the learner can read as progress clears on every beat change,
    // so arriving straight at a beat and walking to it land on one frame.
    this._cheered = false;
    this._ringAt = -1;
    if (stage >= S_COLOUR && stage <= S_THREE) this._fill.start();
    if (stage === S_FOUR) this._fill.reset();
    // The coins beat shows the square already full: arriving straight at it must
    // not leave sixteen empty boxes that the slow walk filled.
    if (stage === S_COINS) {
      this._fill.reset();
      this._fill.phase = 'done';
      this._toss.phase = 'idle'; this._toss.pt = 0; this._toss.to = ['H', 'H'];
    }
  }

  isControlHidden(id) {
    if (id === 'toss') return this.stage !== S_COINS;
    return this.stage === S_FOUR || this.stage === S_COINS;
  }

  isControlDisabled(id) {
    if (id === 'again') return this._fill.busy;
    if (id === 'toss') return this._toss.phase !== 'idle';
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') { this._fill.start(); this._cheered = false; this._ringAt = -1; }
    else if (id === 'toss') this._tossCoins();
    this.requestUiUpdate?.();
  }

  _tossCoins() {
    const o = this._toss;
    o.from = o.to.slice();
    // the four pairs get shown in turn, so a learner pressing twice sees all four
    const order = [['H', 'H'], ['H', 'T'], ['T', 'H'], ['T', 'T']];
    o.to = order[(order.findIndex((p) => p[0] === o.to[0] && p[1] === o.to[1]) + 1) % 4];
    o.phase = 'toss';
    o.pt = 0;
  }

  update(d) {
    const ended = this._fill.step(d);
    if (ended === 'done') {
      this.requestUiUpdate?.();
      if (this.stage === S_COLOUR && !this._cheered) {
        this._cheered = true;
        this.celebrate(SQ.x0 + 84, SQ.y0 + 86, 28);
      }
    }
    // The ring walks its twelve boxes and then stops on the last one. It is a
    // pointer at a finished thing, not a run, so it holds rather than counting
    // for ever - busy() has nothing to keep awake for it either way.
    if (this.stage === S_APART && this._ringAt < 0 && this._fill.lit(15) >= 1) this._ringAt = 0;
    else if (this._ringAt >= 0) this._ringAt = Math.min(RING_STEP * 12, this._ringAt + d);
    const o = this._toss;
    if (o.phase === 'toss') {
      o.pt += d;
      if (o.pt >= 0.9) { o.phase = 'idle'; o.pt = 0; this.requestUiUpdate?.(); }
    }
  }

  busy() { return this._fill.busy || this._toss.phase === 'toss'; }

  /**
   * The ring the "travel apart" beat walks: first the twelve boxes that are
   * tall, then the twelve that are round. The two sets are deliberately
   * different twelve, which is the whole point of the paragraph.
   */
  _ringed(i, c) {
    if (this.stage !== S_APART || this._ringAt < 0) return null;
    const box = SQUARE[i];
    const pick = Math.floor(this._ringAt / RING_STEP);
    if (pick < 12) return SQUARE.filter((b) => KINDS[b.kind].tall)[pick] === box ? c.accent : null;
    return SQUARE.filter((b) => KINDS[b.kind].round)[pick - 12] === box ? c.warning : null;
  }

  draw(ctx, c, t) {
    drawGarden(ctx, c, t, { ground: false });

    // -- the square, filling in from beat 1 -------------------------------------
    drawPunnett(ctx, c, {
      x0: SQ.x0, y0: SQ.y0, cell: SQ.cell, cells: SQUARE, gametes: GAMETES,
      lit: (i) => (this.stage === S_FOUR ? 0 : this._fill.lit(i)),
      ringed: (i) => this._ringed(i, c),
    });
    pill(ctx, c, '16 boxes', SQ.x0 + 84, SQ.y0 - 22, { bg: c.s5, size: 15 });
    if (this.stage === S_FOUR) {
      const p = fadeIn(this.age, 0.6);
      // Under the square, not across it: at SQ.y0 + 84 the chip lay over the
      // third row of boxes and its label over a cell's letters.
      if (p) pill(ctx, c, 'empty until they fill', SQ.x0 + 84, SQ.y0 + 182, { bg: c.accent, size: 15, ...p });
    }
    if (this.stage === S_APART && this._ringAt >= 0) {
      const tall = Math.floor(this._ringAt / RING_STEP) < 12;
      pill(ctx, c, tall ? 'twelve are tall' : 'twelve are round', SQ.x0 + 84, 322,
        { bg: tall ? c.accent : c.warning, size: 15 });
    }

    this._drawGametes(ctx, c, t);
    this._drawSide(ctx, c, t);
    this._drawRecord(ctx, c);

    pill(ctx, c, 'TtRr by TtRr', 22, 30, { bg: c.s3, size: 15, align: 'left' });
  }

  /**
   * The parent and the four things it hands on, on every beat. They are what
   * the sixteen boxes are made of, so they stay up; on beat 0 they arrive one
   * by one, and afterwards they are simply part of the furniture.
   */
  _drawGametes(ctx, c, t) {
    const x = LEFT.x + LEFT.w / 2;
    const g = this.stage === S_FOUR ? popAt(this.age, 0.2) : null;
    drawPeaPlant(ctx, c, x, 176, 62, 0, { t, ph: 0.4, grow: g ? g.scale : 1 });
    pill(ctx, c, 'TtRr', x, 196, { bg: kindCol(c, 0), size: 15 });
    pill(ctx, c, this.stage === S_FOUR ? 'hands on' : 'four choices, one TtRr', x, 232,
      { bg: c.labelMuted, size: 14 });
    for (let i = 0; i < 4; i++) {
      const p = this.stage === S_FOUR ? fadeIn(this.age, 0.6 + i * 0.16) : null;
      pill(ctx, c, GAMETES[i], x - 60 + i * 40, 282, { bg: c.s5, size: 18, display: true, ...(p || {}) });
    }
    pill(ctx, c, 'each a quarter', x, 314, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'two parents', x, 342, { bg: c.s2, size: 15 });
  }

  _drawRecord(ctx, c) {
    const counted = this.stage === S_FOUR ? null : SQUARE_COUNTS;
    drawTallyCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, {
      title: 'the boxes, counted',
      mark: true,
      run: counted,
      square: null,
      pop: counted ? [0.3, 0.55, 0.8, 1.05].map((k) => (this._fill.lit(15) >= 1 ? this.age - k : -1)) : null,
      foot: this.stage === S_THREE ? 'three times three, and so on' : null,
      footCol: c.s5,
    });
  }

  _drawSide(ctx, c, t) {
    if (this.stage === S_COLOUR) this._drawColours(ctx, c);
    else if (this.stage === S_APART || this.stage === S_THREE) this._drawThreeToOne(ctx, c, t);
    else if (this.stage === S_COINS) this._drawCoins(ctx, c, t);
  }

  /** Beat 1: how the sixteen boxes split between the four colours. */
  _drawColours(ctx, c) {
    const x = SIDE.x + SIDE.w / 2;
    pill(ctx, c, 'colour by what it shows', x, 92, { bg: c.s3, size: 15 });
    for (let k = 0; k < 4; k++) {
      const y = 144 + k * 48;
      const p = fadeIn(this.age, 0.5 + k * 0.3);
      drawPeaMark(ctx, c, x - 4, y, 14, k);
      pill(ctx, c, `${SQUARE_COUNTS[k]} of 16`, x + 20, y, { bg: kindCol(c, k), size: 15, align: 'left', ...(p || {}) });
    }
    pill(ctx, c, '9 : 3 : 3 : 1', x, 330, { bg: c.good, size: 18, display: true });
  }

  _drawThreeToOne(ctx, c, t) {
    const x = SIDE.x + SIDE.w / 2;
    pill(ctx, c, 'each pair on its own', x, 92, { bg: c.s3, size: 15 });
    const rows = [{ name: 'height', col: c.s1 }, { name: 'shape', col: c.s2 }];
    for (let i = 0; i < 2; i++) {
      const y = 146 + i * 70;
      const p = popAt(this.age, 0.3 + i * 0.3);
      pill(ctx, c, rows[i].name, x - 56, y - 24, { bg: rows[i].col, size: 15 });
      drawRatioBar(ctx, c, x - 56, y, 84, 22, rows[i].col, mix(c.bgDeep, c.labelMuted, 0.4), { grow: p?.scale ?? 0 });
      pill(ctx, c, '3 : 1', x + 58, y, { bg: rows[i].col, size: 15 });
    }
    if (this.stage === S_THREE) {
      const m = fadeIn(this.age, 1.1);
      pill(ctx, c, 'times', x, 266, { bg: c.labelMuted, size: 15, ...(m || {}) });
      for (let k = 0; k < 4; k++) {
        const p = fadeIn(this.age, 1.4 + k * 0.22);
        pill(ctx, c, String(SQUARE_COUNTS[k]), x - 69 + k * 46, 300,
          { bg: kindCol(c, k), size: 22, display: true, ...(p || {}) });
      }
      pill(ctx, c, '9 : 3 : 3 : 1', x, 336, { bg: c.good, size: 18, display: true });
    } else {
      const p = fadeIn(this.age, 1.2);
      pill(ctx, c, 'not the same twelve', x, 292, { bg: c.warning, size: 15, ...(p || {}) });
    }
  }

  _drawCoins(ctx, c, t) {
    const o = this._toss;
    const x = SIDE.x + SIDE.w / 2;
    pill(ctx, c, 'two coins, four outcomes', x, 92, { bg: c.s3, size: 15 });
    const spin = o.phase === 'toss' ? Math.min(1, o.pt / 0.8) : 1;
    const face = (i) => (o.phase === 'toss' ? o.from[i] : o.to[i]);
    drawCoin(ctx, c, x - 44, 156, 34, face(0), spin);
    drawCoin(ctx, c, x + 44, 156, 34, face(1), spin);
    const pairs = [['H', 'H'], ['H', 'T'], ['T', 'H'], ['T', 'T']];
    for (let i = 0; i < 4; i++) {
      const on = o.phase === 'idle' && o.to[0] === pairs[i][0] && o.to[1] === pairs[i][1];
      pill(ctx, c, pairs[i][0] + pairs[i][1], x - 34 + (i % 2) * 68, 226 + ((i / 2) | 0) * 42,
        { bg: on ? c.good : c.labelMuted, size: 16, display: true });
    }
    const p = fadeIn(this.age, 0.4);
    pill(ctx, c, '4 outcomes', x, 300, { bg: c.s2, size: 16, ...(p || {}) });
    pill(ctx, c, 'two traits: 16 boxes', x, 336, { bg: c.s5, size: 16 });
  }
}
