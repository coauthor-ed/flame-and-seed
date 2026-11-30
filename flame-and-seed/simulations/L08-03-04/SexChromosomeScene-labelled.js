/**
 * SexChromosomeScene-labelled - blk-l08-03-04-s03 (explain). The slide's four
 * paragraphs, one at a time, each with the thing it names picked out: the
 * pair itself, the one switch on Y, a pair that will not part, and then the
 * whole line in one chain of chips.
 *
 * Beats (splitSteps() counts 4):
 *   0 X and Y - the pair at true relative size, an egg that can only carry X,
 *               a sperm that carries X or Y, and the square's two equal boxes.
 *               Nothing about the mother, the timing or the food changes it.
 *   1 Switch  - one gene on Y throws the male pathway on early; without it the
 *               default runs. X carries hundreds of genes both sexes need: a
 *               boy has one copy, a girl two.
 *   2 Fails   - a pair that will not part at the line-up. A gamete with two of
 *               a pair or none; a child with three or one. Three of the
 *               twenty-first survives, the rest do not, XXY and XO live.
 *   3 Line    - the whole bold line as a chain, with the arrows that join it.
 *
 * Canvas: the switch throwing, the pair failing to part, and the chain filling
 * in are all motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, alpha, mix, rr, ellipse } from '../shared/StoryKit.js';
import { drawBench, drawField, drawStepBadge } from '../L08-01-03/MitosisKit.js';
import {
  LAY, MeiosisRun, drawKaryotype, drawGamete, drawRun, drawSquare, drawBaby, drawSwitch,
  drawCheckpoint, arrowMark, pairName,
} from './SexChromKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_PAIR = 0, S_SWITCH = 1, S_FAILS = 2, S_LINE = 3;

/** How long each beat's little script runs for; the loop parks after it. */
const SCRIPT = [3.0, 3.4, 0, 3.6];
const TAGS = ['X and Y', 'one switch on Y', 'nondisjunction', 'the whole line'];
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export class SexChromosomeSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The twenty-third pair at true relative size: X is long, Y is short. A girl is XX, a boy is XY. Every egg ' +
    'carries an X; a sperm carries an X or a Y, half and half, and it is the sperm that decides. Punnett\'s square ' +
    'has two boxes, XX and XY, and they are equal; nothing about the mother, the timing or the food changes it. Y is ' +
    'small and carries few genes, but one of them throws the male pathway on early in development: with the switch ' +
    'on the child is a boy, with it off the default pathway runs and the child is a girl. X carries hundreds of ' +
    'genes that both sexes need, so a boy has one copy of each and a girl two. Sometimes a pair fails to part at ' +
    'the line-up and a gamete comes out with two of that chromosome or none, so a child has three or one. Three of ' +
    'the twenty-first pair survives; most other pairs do not; XXY and XO children live too.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Run it again' }];

  constructor(container, config) {
    super(container, config);
    this._run = new MeiosisRun();
  }

  enter(stage) {
    this._from = 0;
    if (stage === S_FAILS) this._run.start({ a: 'A', b: 'B', ndj: true });
    else this._run.reset({ a: 'X', b: 'X' });
    this.requestUiUpdate?.();
  }

  isControlHidden() { return false; }
  isControlDisabled() { return this._run.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._from = this.age;
      if (this.stage === S_FAILS) this._run.start({ a: 'A', b: 'B', ndj: true });
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const was = this._run.busy;
    this._run.step(d);
    if (was && !this._run.busy && this.stage === S_FAILS) this._from = this.age;
  }

  /** True while the run is playing or the beat's own script is still going. */
  busy() {
    return this._run.busy || (this.age - this._from) < SCRIPT[this.stage];
  }

  // -- draw ------------------------------------------------------------------------

  draw(ctx, c, t) {
    const a = this.age - this._from;
    drawWall(ctx, c);
    drawKaryotype(ctx, c, {
      x: LAY.karyo.x0, y: LAY.karyo.y, pitch: LAY.karyo.pitch, rod: LAY.karyo.rod,
      hot: 23, ms: ['X', 'Y'], copies: 2, hotK: 0.8,
    });
    pill(ctx, c, TAGS[this.stage], 22, 24, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, '23 pairs', 664, 24, { bg: c.labelMuted, size: 14, align: 'right' });
    if (this.stage === S_PAIR) this._beat0(ctx, c, t, a);
    else if (this.stage === S_SWITCH) this._beat1(ctx, c, t, a);
    else if (this.stage === S_FAILS) this._beat2(ctx, c, t, a);
    else this._beat3(ctx, c, t, a);
  }

  /** Paragraph one: the pair, the egg, the sperm, and the square's two boxes. */
  _beat0(ctx, c, t, a) {
    // the egg: one X, and only one
    drawCard(ctx, c, 24, 116, 132, 164);
    const p0 = popAt(a, 0.2);
    pill(ctx, c, 'every egg', 40, 116, { bg: c.labelMuted, size: 14, align: 'left' });
    gam(ctx, c, 90, 190, { rods: ['X'], r: 36, k: 0.66 }, p0);
    if (p0) pill(ctx, c, 'one X', 90, 248, { bg: c.s1, size: 15, ...p0 });
    // the sperm: an X or a Y, half and half
    drawCard(ctx, c, 166, 116, 132, 164);
    const p1 = popAt(a, 0.6);
    pill(ctx, c, 'sperm', 182, 116, { bg: c.labelMuted, size: 14, align: 'left' });
    gam(ctx, c, 200, 190, { rods: ['X'], r: 30, k: 0.62 }, p1);
    gam(ctx, c, 264, 190, { rods: ['Y'], r: 30, k: 0.62 }, p1);
    if (p1) pill(ctx, c, 'half and half', 232, 248, { bg: c.s8, size: 15, ...p1 });
    // the square, with its two equal boxes
    const p2 = popAt(a, 1.1);
    const SQ = { x: 316, y: 128, headW: 42, headH: 40, cw: 140, ch: 96 };
    if (p2) {
      drawSquare(ctx, c, {
        ...SQ, t,
        top: [{ rods: ['X'] }, { rods: ['X'] }],
        side: [{ rods: ['X'] }, { rods: ['Y'] }],
        cells: [[0, 1], [2, 3]].map((row) => row.map((k) => ({
          label: k < 2 ? 'XX' : 'XY', read: true, bg: k < 2 ? c.s1 : c.s8,
        }))),
        sel: -1,
      });
      pill(ctx, c, 'sperm down', SQ.x + 21, 112, { bg: c.s8, size: 14 });
      pill(ctx, c, 'eggs across', 560, 112, { bg: c.s1, size: 14 });
      pill(ctx, c, 'two boxes, equal', 490, 380, { bg: c.s5, size: 15 });
      pill(ctx, c, 'the sperm decides: at random', 490, 414, { bg: c.warning, size: 15 });
    }
    // and the three things that do not change it
    const p3 = popAt(a, 1.8);
    if (p3) {
      ['the mother', 'the timing', 'the food'].forEach((who, i) => {
        const y = 326 + i * 38;
        drawStepBadge(ctx, c, 42, y, false);
        pill(ctx, c, `${who}: no effect`, 168, y, { bg: c.labelMuted, size: 15, ...p3 });
      });
      pill(ctx, c, "the father's gamete decides", 168, 464, { bg: c.good, size: 15, ...p3 });
    }
    void t;
  }

  /** Paragraph two: the one switch on Y, and the X copies a boy and a girl get. */
  _beat1(ctx, c, t, a) {
    // X and Y at true relative size, with the switch under the small one
    rodIn(ctx, c, 110, 200, 48, c.s1);
    rodIn(ctx, c, 170, 215, 17.5, c.s8);
    pill(ctx, c, 'X', 110, 248, { bg: c.s1, size: 15 });
    pill(ctx, c, 'Y', 170, 248, { bg: c.s8, size: 15 });
    const p1 = popAt(a, 0.3);
    if (p1) pill(ctx, c, 'Y: one switch', 140, 300, { bg: c.warning, size: 15, ...p1 });
    // two rows: the switch thrown, and the switch not thrown
    const on = a > 1.2;
    drawCard(ctx, c, 310, 116, 354, 118);
    const p2 = popAt(a, 0.7);
    if (p2) {
      drawSwitch(ctx, c, 330, 150, 84, 34, on);
      arrowMark(ctx, c, 432, 167, c.accent);
      drawBaby(ctx, c, 480, 170, 30, { mood: 'ok', t, swatch: c.s8 });
      pill(ctx, c, 'XY, a boy', 596, 152, { bg: c.s8, size: 16 });
      pill(ctx, c, 'one X copy', 596, 194, { bg: c.s5, size: 14 });
      pill(ctx, c, on ? 'male pathway' : 'waiting', 380, 206, { bg: on ? c.good : c.labelMuted, size: 14 });
    }
    drawCard(ctx, c, 310, 246, 354, 118);
    const p3 = popAt(a, 1.3);
    if (p3) {
      drawSwitch(ctx, c, 330, 280, 84, 34, !on);
      arrowMark(ctx, c, 432, 297, c.accent);
      drawBaby(ctx, c, 480, 300, 30, { mood: 'ok', t, ph: 2, swatch: c.s1 });
      pill(ctx, c, 'XX, a girl', 596, 282, { bg: c.s1, size: 16 });
      pill(ctx, c, 'two X copies', 596, 324, { bg: c.s5, size: 14 });
      pill(ctx, c, on ? 'default pathway' : 'waiting', 380, 336, { bg: on ? c.accent : c.labelMuted, size: 14 });
    }
    const p4 = popAt(a, 2.1);
    if (p4) {
      pill(ctx, c, 'X: hundreds of genes, both sexes need them', 340, 414, { bg: c.s1, size: 15, ...p4 });
      pill(ctx, c, 'one copy, two copies: it matters later', 340, 456, { bg: c.labelMuted, size: 14, ...p4 });
    }
  }

  /** Paragraph three: the pair that will not part, and what the children get. */
  _beat2(ctx, c, t, a) {
    const cell = { x: 150, y: 250, r: 88 };
    drawBench(ctx, c, 24, 356, 252, 20);
    drawField(ctx, c, cell.x, cell.y, cell.r, t);
    drawRun(ctx, c, this._run, cell, t);
    const q = popAt(a, 0.3);
    if (q) {
      pill(ctx, c, 'the pair will not part', cell.x, 122, { bg: c.bad, size: 15, ...q });
      pill(ctx, c, pairName(21), cell.x, 398, { bg: c.s3, size: 15 });
    }
    if (this._run.i >= 3) pill(ctx, c, 'nothing', cell.x + cell.r * 0.52, cell.y, { bg: c.bad, size: 15 });
    // the twenty-first pair: three of it, and it survives
    drawCard(ctx, c, 310, 116, 354, 144);
    pill(ctx, c, pairName(21), 326, 116, { bg: c.s3, size: 14, align: 'left' });
    const p1 = popAt(a, 0.6);
    if (p1) {
      const rods = [['A', 'B'], ['A', 'B'], [], []];
      rods.forEach((r, i) => gam(ctx, c, 384 + i * 56, 170, { rods: r, r: 25, k: 1.1 }, p1));
      pill(ctx, c, 'two of a pair, or none', 487, 208, { bg: c.s5, size: 14, ...p1 });
      drawStepBadge(ctx, c, 340, 240, true);
      pill(ctx, c, 'three of 21: it survives', 500, 240, { bg: c.good, size: 15 });
    }
    // the twenty-third pair: XXY and XO, both of which live
    drawCard(ctx, c, 310, 272, 354, 118);
    pill(ctx, c, 'the twenty-third pair', 326, 272, { bg: c.s1, size: 14, align: 'left' });
    const p2 = popAt(a, 1.2);
    if (p2) {
      gam(ctx, c, 366, 334, { rods: ['X', 'Y'], r: 23, k: 0.62 }, p2);
      drawStepBadge(ctx, c, 340, 368, true);
      pill(ctx, c, 'XXY: lives', 440, 368, { bg: c.good, size: 14 });
      gam(ctx, c, 546, 334, { rods: [], r: 23 }, p2);
      drawStepBadge(ctx, c, 520, 368, true);
      pill(ctx, c, 'XO: lives', 610, 368, { bg: c.good, size: 14 });
    }
    // and the ones that do not
    drawCard(ctx, c, 310, 402, 354, 66);
    const p3 = popAt(a, 1.8);
    if (p3) {
      drawStepBadge(ctx, c, 340, 435, false);
      pill(ctx, c, 'most other pairs: does not survive', 512, 435, { bg: c.bad, size: 15, ...p3 });
    }
  }

  /** The bold line, as a chain. */
  _beat3(ctx, c, t, a) {
    // row one: egg and sperm make the child
    const nodes = [
      { x: 24, w: 168, title: 'egg: X', draw: (g, cx, cy) => drawGamete(g, c, cx, cy, { rods: ['X'], r: 30, k: 0.55 }) },
      { x: 216, w: 168, title: 'sperm: X or Y', draw: (g, cx, cy) => {
        drawGamete(g, c, cx - 34, cy, { rods: ['X'], r: 26, k: 0.48 });
        drawGamete(g, c, cx + 34, cy, { rods: ['Y'], r: 26, k: 0.48 });
      } },
      { x: 408, w: 256, title: 'XX or XY', draw: (g, cx, cy) => {
        drawBaby(g, c, cx - 46, cy, 30, { mood: 'ok', t, swatch: c.s1 });
        drawBaby(g, c, cx + 46, cy, 30, { mood: 'ok', t, ph: 2, swatch: c.s8 });
      } },
    ];
    nodes.forEach((n, i) => {
      const p = popAt(a, 0.2 + i * 0.35);
      drawCard(ctx, c, n.x, 120, n.w, 128, p ? p.alpha : 0);
      pill(ctx, c, n.title, n.x + n.w / 2, 132, { bg: i === 2 ? c.good : c.s5, size: 15 });
      if (p) n.draw(ctx, n.x + n.w / 2, 196);
      if (i < 2) arrowMark(ctx, c, n.x + n.w + 12, 184, c.accent);
    });
    // row two: a pair that fails to part, and the count that follows
    const row2 = [
      { x: 24, w: 168, title: 'a pair fails to part', draw: (g, cx, cy) => {
        drawCheckpoint(g, c, cx, cy, 30, 1, true);
      } },
      { x: 216, w: 168, title: 'two, or none', draw: (g, cx, cy) => {
        drawGamete(g, c, cx - 34, cy, { rods: ['A', 'B'], r: 26, k: 0.48 });
        drawGamete(g, c, cx + 34, cy, { rods: [], r: 26 });
      } },
      { x: 408, w: 256, title: 'three, or one', draw: (g, cx, cy) => {
        drawBaby(g, c, cx - 46, cy - 14, 30, { mood: 'think', t, ph: 1, swatch: c.s3 });
        drawBaby(g, c, cx + 46, cy - 14, 30, { mood: 'think', t, ph: 3, swatch: c.s4 });
        pill(g, c, '3', cx - 46, cy + 46, { bg: c.warning, size: 16 });
        pill(g, c, '1', cx + 46, cy + 46, { bg: c.s5, size: 16 });
      } },
    ];
    row2.forEach((n, i) => {
      const p = popAt(a, 1.3 + i * 0.35);
      drawCard(ctx, c, n.x, 286, n.w, 150, p ? p.alpha : 0);
      pill(ctx, c, n.title, n.x + n.w / 2, 298, { bg: i === 2 ? c.warning : c.s5, size: 15 });
      if (p) n.draw(ctx, n.x + n.w / 2, 356);
      if (i < 2) arrowMark(ctx, c, n.x + n.w + 12, 360, c.accent);
    });
    const p = popAt(a, 2.6);
    if (p) pill(ctx, c, "the sperm decides, at random", 340, 476, { bg: c.good, size: 16, ...p });
  }
}

/** A gamete that pops in with the chip beside it. */
function gam(ctx, c, x, y, o, p) {
  drawGamete(ctx, c, x, y, p ? { ...o, sc: p.scale, alpha: p.alpha } : o);
}

/** A rod, at true size, for the size comparison. */
function rodIn(ctx, c, x, y, len, col) {
  rr(ctx, x - 4, y - len / 2 + 3, 9, len + 3, 4.5);
  ctx.fillStyle = mix(col, c.bgDeep, 0.35); ctx.fill();
  rr(ctx, x - 4, y - len / 2, 9, len, 4.5);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - 1.6, y - len / 2 + 6, 1.6, Math.max(2, len * 0.2), 0);
  ctx.fillStyle = alpha(col, 0.75); ctx.fill();
}
