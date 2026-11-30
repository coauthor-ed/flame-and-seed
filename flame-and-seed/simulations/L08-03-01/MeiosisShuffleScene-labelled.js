/**
 * MeiosisShuffleScene-labelled - blk-l08-03-01-s04 (explain). The same cell as
 * the observe slide, one paragraph at a time: what a gamete is, what a
 * homologous pair is with its T and t on it, the dance that separates the
 * pairs, Mendel's first law read off that dance, and the rule the whole slide
 * ends on.
 *
 * Beats (splitSteps() counts 5):
 *   0 Gamete  - a gamete on its own, pollen sperm or egg, with one chromosome
 *               from each pair: 2 of the cell's 4, and a moong's 22 going to 11.
 *   1 Pair    - pair one pulled large, T on one rod and t on the other: the
 *               same genes in the same order, one from each parent, same-shaped.
 *   2 Dance   - the halving dance played through: the pairs line up, they
 *               separate, each gamete has one of each at random. Replayable.
 *   3 Law     - Mendel's first law seen from outside: two factors because there
 *               are two chromosomes of each pair, and one at random because
 *               meiosis puts one of each pair into every gamete.
 *   4 Rule    - the child, the pairs back, and the four tags the slide ends on.
 *
 * Canvas: the same cell as the observe slide, because the same chromosomes have
 * to be the same chromosomes; the parts that matter are drawn large and every
 * label is a chip, never a sentence.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt, mix, rr, alpha, darken, font } from '../shared/StoryKit.js';
import {
  CELL_A, N_PAIRS, pairCol, MOONG, HUMAN, MeiosisRun, drawRun, drawGamete, drawField,
  drawBench, drawLabelledRod, drawCell, drawChrom, ARROW,
} from './MeiosisKit.js';
import { drawCellFace } from '../L05-03-01/MacrophageKit.js';

const S_TERM = 0, S_PAIR = 1, S_DANCE = 2, S_LAW = 3, S_RULE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_TERM, dwellMs: null }],
  [{ idx: S_PAIR, dwellMs: null }],
  [{ idx: S_DANCE, dwellMs: null }],
  [{ idx: S_LAW, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
];

const FIELD_R = 150;
const PANEL = { x: 368, y: 36, w: 296, h: 416 };
const DANCE_STEPS = [
  { id: 'line', label: 'the pairs line up', chip: 'the pairs line up' },
  { id: 'pull', label: 'the pairs separate', chip: 'the pairs separate' },
  { id: 'made', label: 'one of each, at random', chip: 'one of each pair' },
];
const SWAP_S = 0.5;

export class MeiosisShuffleSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One plant cell of two homologous pairs, labelled part by part. A gamete, which is pollen, sperm or egg, '
    + 'carries one chromosome from each pair: two of the cell four, and a moong cell halves from 22 to 11. The two '
    + 'chromosomes of a pair carry the same genes in the same order, one from the mother and one from the father, T '
    + 'and t on one pair here, and a matching pair like that is a homologous pair. The halving dance lines the pairs '
    + 'up and separates them, so every gamete gets one of each pair, chosen at random, and fertilisation joins two '
    + 'halves and puts the pairs back. Mendel\'s first law is that same dance seen from outside: two factors because '
    + 'there are two chromosomes of each pair, and one of them at random.';

  static CONTROLS = [
    { type: 'button', id: 'roll', label: 'Roll another gamete' },
    { type: 'button', id: 'dance', label: 'Watch the dance again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new MeiosisRun(N_PAIRS, CELL_A);
  }

  enter(stage) {
    this._flip = 0;
    this._swapT = 1;
    this._madeAt = -1;
    this._joinedAt = -1;
    this._ruleAt = -1;
    this._run.reset('halving');
    if (stage === S_DANCE) this._run.make();
    else if (stage === S_RULE) { this._run.finish(); this._ruleAt = 0; this.celebrate(190, 150, 34); }
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'dance') return !(this.stage === S_DANCE || this.stage === S_RULE);
    return !(this.stage === S_TERM || this.stage === S_PAIR || this.stage === S_LAW);
  }
  isControlDisabled() { return this._run.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'roll') { this._flip = 1 - this._flip; this._swapT = 0; }
    else if (id === 'dance') {
      this._madeAt = -1;
      this._joinedAt = -1;
      this._run.reset('halving');
      this._run.make();
    }
    this.requestUiUpdate?.();
  }

  // -- the model --------------------------------------------------------------

  update(d) {
    const ended = this._run.step(d);
    if (ended === 'made') { this._madeAt = 0; this.celebrate(CELL_A.x, CELL_A.y - 70, 30); }
    if (ended === 'joined') this._joinedAt = 0;
    if (this._swapT < 1) this._swapT = Math.min(1, this._swapT + d / SWAP_S);
    if (this._madeAt >= 0) this._madeAt = Math.min(3, this._madeAt + d);
    if (this._joinedAt >= 0) this._joinedAt = Math.min(3, this._joinedAt + d);
    if (this._ruleAt >= 0) this._ruleAt = Math.min(2, this._ruleAt + d);
  }

  busy() { return this._run.busy || this._swapT < 1 || (this._ruleAt >= 0 && this._ruleAt < 1.7); }

  // -- draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawField(ctx, c, CELL_A.x, CELL_A.y, FIELD_R, t);
    drawBench(ctx, c, 16, 392, 348, 38);
    if (this.stage === S_TERM) this._gamete(ctx, c, t);
    else if (this.stage === S_PAIR) this._pair(ctx, c, t);
    else drawRun(ctx, c, this._run, t);
    if (this.stage === S_TERM) pill(ctx, c, 'a gamete', 190, 411, { bg: c.s1, size: 16 });
    else if (this.stage === S_PAIR) pill(ctx, c, 'a homologous pair', 190, 411, { bg: c.s1, size: 16 });
    else if (this._run.busy) pill(ctx, c, this._run.chip, 190, 411, { bg: c.warning, size: 15 });
    else pill(ctx, c, this._run.chip, 190, 411, { bg: c.s5, size: 15 });
    this._panel(ctx, c, t);
  }

  /** Beat 0: one gamete, big, with the two rods crossing each other on a roll. */
  _gamete(ctx, c, t) {
    const x = CELL_A.x, y = CELL_A.y, r = 96;
    drawCell(ctx, c, x, y, r, r * 0.9, { face: null, t, ph: 0 });
    const set = this._flip ? [1, 0] : [0, 1];
    const k = this._swapT;
    for (let i = 0; i < 2; i++) {
      const from = this._flip ? 30 : -30;
      const to = -from;
      const px = from + (to - from) * (i === 0 ? k : 1 - k);
      drawChrom(ctx, c, x + px, y + 22, pairCol(c, set[i]), { len: 46, w: 26, ph: set[i] });
    }
    drawCellFace(ctx, c, x, y - r * 0.58, r * 0.34, 'full', t);
  }

  /** Beat 1: pair one pulled large, with its letter on each rod. */
  _pair(ctx, c, t) {
    const x = CELL_A.x, y = CELL_A.y + 8;
    drawCell(ctx, c, x, y, 124, 106, { face: null, t, ph: 0 });
    const top = pairCol(c, 1);
    drawCellFace(ctx, c, x - 78, y - 48, 19, 'full', t);
    for (const dx of [-24, 24]) drawChrom(ctx, c, x + dx, y - 68, top, { len: 28, w: 17 });
    pill(ctx, c, 'pair 2', x, y - 100, { bg: top, size: 14 });
    drawLabelledRod(ctx, c, x - 48, y + 14, pairCol(c, 0), 'T', 72);
    drawLabelledRod(ctx, c, x + 48, y + 14, pairCol(c, 0), 't', 72);
    pill(ctx, c, 'mother', x - 48, y + 66, { bg: c.s5, size: 15 });
    pill(ctx, c, 'father', x + 48, y + 66, { bg: c.s7, size: 15 });
  }

  // -- the panel of tags -------------------------------------------------------

  _panel(ctx, c, t) {
    const { x, y, w, h } = PANEL;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4); ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    const mid = x + w / 2;
    if (this.stage === S_TERM) {
      pill(ctx, c, 'gamete', mid, y + 30, { bg: c.s1, size: 17 });
      this._tags(ctx, c, [y + 84, y + 128, y + 172], [
        'pollen, sperm or egg', 'one of every pair', 'half the count',
      ]);
      this._rule(ctx, c, x, y, w, 212);
      pill(ctx, c, `this cell: 4 ${ARROW} 2`, mid, y + 254, { bg: c.s7, size: 15 });
      pill(ctx, c, `a moong cell: ${MOONG.chrom} ${ARROW} ${MOONG.pairs}`, mid, y + 300, { bg: c.s7, size: 15 });
      pill(ctx, c, `a human cell: ${HUMAN.chrom} ${ARROW} ${HUMAN.pairs}`, mid, y + 346, { bg: c.s7, size: 15 });
    } else if (this.stage === S_PAIR) {
      pill(ctx, c, 'homologous pair', mid, y + 30, { bg: c.s1, size: 17 });
      this._tags(ctx, c, [y + 84, y + 128, y + 172], [
        'same genes, same order', 'one from each parent', 'the same shape',
      ]);
      this._rule(ctx, c, x, y, w, 212);
      this._drawPairInset(ctx, c, mid, y + 288);
    } else if (this.stage === S_DANCE) {
      pill(ctx, c, 'meiosis', mid, y + 30, { bg: c.s1, size: 17 });
      const cur = this._run.state === 'made' || this._run.state === 'joining' || this._run.state === 'joined'
        ? 'made' : this._run.phase;
      DANCE_STEPS.forEach((s, i) => {
        const on = cur === s.id;
        pill(ctx, c, s.label, mid, y + 82 + i * 46, { bg: on ? c.warning : c.raised, ink: on ? c.bgDeep : c.labelMuted, size: 15 });
      });
      this._rule(ctx, c, x, y, w, 200);
      const done = this._joinedAt >= 0;
      const q = popAt(this._madeAt, 0.2);
      if (q) pill(ctx, c, 'one of each pair, every time', mid, y + 240, { bg: c.good, size: 15, ...q });
      pill(ctx, c, 'fertilisation: two halves join', mid, y + 292, { bg: done ? c.good : c.raised, ink: done ? c.bgDeep : c.labelMuted, size: 14 });
      pill(ctx, c, 'the pairs are back', mid, y + 330, { bg: done ? c.good : c.raised, ink: done ? c.bgDeep : c.labelMuted, size: 14 });
    } else if (this.stage === S_LAW) {
      pill(ctx, c, "Mendel's first law", mid, y + 30, { bg: c.s1, size: 17 });
      drawGamete(ctx, c, mid, y + 126, 58, this._flip ? [1, 0] : [0, 1], N_PAIRS, t, { ph: 0.4, scale: 0.62, dy: 12 });
      this._rule(ctx, c, x, y, w, 212);
      this._tags(ctx, c, [y + 256, y + 300, y + 344], [
        'two factors, two chromosomes', 'one of each, at random', 'a different mix',
      ]);
    } else {
      pill(ctx, c, 'the rule', mid, y + 30, { bg: c.s1, size: 17 });
      const tags = [
        ['one of every pair', c.good], ['half the count', c.s7],
        ['meiosis makes the half', c.s5], ['fertilisation restores them', c.s4],
      ];
      tags.forEach(([text, bg], i) => {
        const q = popAt(this._ruleAt, 0.25 * i);
        if (q) pill(ctx, c, text, mid, y + 96 + i * 72, { bg, size: 15, ...q });
      });
      pill(ctx, c, '4 chromosomes', 190, 462, { bg: c.good, size: 16 });
    }
  }

  _tags(ctx, c, ys, texts) {
    const mid = PANEL.x + PANEL.w / 2;
    texts.forEach((text, i) => pill(ctx, c, text, mid, ys[i], { bg: c.s5, size: 15 }));
  }

  _rule(ctx, c, x, y, w, dy) {
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + dy);
    ctx.lineTo(x + w - 22, y + dy);
    ctx.stroke();
    ctx.restore();
  }

  /** A pair drawn small inside the panel, for the beat that names it. */
  _drawPairInset(ctx, c, x, y) {
    const col = c.s1;
    for (const dx of [-32, 32]) {
      rr(ctx, x + dx - 14, y - 32, 28, 64, 12);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      rr(ctx, x + dx - 13, y - 34, 26, 64, 11);
      ctx.fillStyle = col; ctx.fill();
    }
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 21);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('T', x - 32, y - 2);
    ctx.fillText('t', x + 32, y - 2);
    pill(ctx, c, 'same shape', x, y + 52, { bg: c.bgDeep, ink: c.labelMuted, size: 14 });
  }
}
