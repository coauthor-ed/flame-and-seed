/**
 * SkeletonSpotterScene-labelled - blk-l04-01-04-s03 (explain). The words of the
 * slide put on the board, one paragraph at a time: a six-carbon zigzag and its
 * fourteen hydrogens, a branch, a ring, a double line, the rule itself, and
 * what a letter in a drawing means.
 *
 * Beats (splitSteps counts 6):
 *   0 Zigzag  - four bends, two ends: six carbons, three hydrogens at each end,
 *               two on each of the four in the middle, fourteen in all.
 *   1 Branch  - a corner with three lines meeting: three neighbours, one hydrogen.
 *   2 Ring    - six corners, two neighbours each, two hydrogens: twelve.
 *   3 Double  - a double line is a double bond, so each of its two carbons
 *               carries one hydrogen fewer.
 *   4 Rule    - the four drawings again, small, and the four bonds that fill.
 *   5 Letter  - a letter in a drawing is an atom that is not carbon.
 *
 * Canvas: the board and the model filling in one hydrogen at a time; labels are
 * chips only. The live control hides the hydrogens and brings them back, so the
 * key moment can be replayed on any beat.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, font, drawCard, leader } from '../shared/StoryKit.js';
import {
  BOARD, drawBoard, drawSketch, drawReal, drawCarbon, placeSk, fitK,
  SKEL, LETTER_CHAIN, revealDur, hCount, cCount, elCol,
} from './SkeletonKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const S_ZIGZAG = 0, S_BRANCH = 1, S_RING = 2, S_DOUBLE = 3, S_RULE = 4, S_LETTER = 5;
const HEAD_Y = 100, FOOT_Y = 356;
/** Where each beat's molecule sits. The hydrogens reach 48px past the drawing. */
const SPOT = { x: 340, y: 228, w: 440, h: 130, kMin: 50, kMax: 88 };
const SIDE = { x: 214, y: 250, w: 300, h: 150, kMin: 40, kMax: 64 };
const STAGES = [SKEL.hexane, SKEL.isopentane, SKEL.cyclohexane, SKEL.butene, SKEL.butane, LETTER_CHAIN];

export class SkeletonSpotterSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() covers the hydrogens filling in
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;      // the stub gives this scene no Lens card
  static ARIA_LABEL =
    'A skeleton drawing put on a board, one step at a time. A zigzag with four bends and two ends is six carbons: ' +
    'three hydrogens at each end, two on each of the four in the middle, fourteen in all. A corner with three lines ' +
    'meeting has one hydrogen. A ring of six corners has two hydrogens on each carbon, twelve. A double line spends ' +
    'two bonds, so each of its two carbons carries one hydrogen fewer. Every corner and end is a carbon, and the ' +
    'hydrogens are whatever fills each carbon to four bonds. A letter in a drawing is an atom that is not carbon.';

  // Two buttons, one showing at a time, so the bar's label always names the
  // action the button will take. A single fixed label goes stale the moment the
  // learner presses it, and then the bar contradicts the board.
  static CONTROLS = [
    { type: 'button', id: 'hide', label: 'Hide the hydrogens' },
    { type: 'button', id: 'show', label: 'Show the hydrogens' },
  ];

  constructor(container, config) {
    super(container, config);
    this._showH = true;
    this._t = -1;
    this._dur = 1.2;
  }

  enter(stage) {
    this._showH = true;
    this._startFill(STAGES[stage] ?? SKEL.hexane);
  }

  isControlHidden(id) {
    if (this.stage === S_RULE) return true;
    if (id === 'show') return this._showH;
    if (id === 'hide') return !this._showH;
    return false;
  }

  isControlDisabled() {
    return this._t >= 0;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'hide' || id === 'show') {
      this._showH = id === 'show';
      if (this._showH) this._startFill(STAGES[this.stage] ?? SKEL.hexane);
    }
    this.requestUiUpdate?.();
  }

  _startFill(sk) {
    this._dur = revealDur(hCount(sk, 4));
    this._t = 0;
  }

  update(d) {
    if (this._t < 0) return;
    this._t += d;
    if (this._t > this._dur) this._t = -1;
  }

  busy() {
    return this._t >= 0;
  }

  draw(ctx, c, t) {
    drawBoard(ctx, c, BOARD);
    const st = this.stage;
    if (st === S_ZIGZAG) this._drawZigzag(ctx, c);
    else if (st === S_BRANCH) this._drawBranch(ctx, c);
    else if (st === S_RING) this._drawRing(ctx, c);
    else if (st === S_DOUBLE) this._drawDouble(ctx, c);
    else if (st === S_RULE) this._drawRule(ctx, c, t);
    else this._drawLetter(ctx, c);
    this._drawFooter(ctx, c, t);
  }

  /** The shared shape: the shorthand, and the model it stands for. */
  _molecule(ctx, c, sk, box, o = {}) {
    const k = fitK(sk, box.w, box.h, box.kMin, box.kMax);
    const pts = placeSk(sk, box.x, box.y, k);
    const u = this._showH ? this._t : -1;
    ctx.save();
    ctx.globalAlpha = this._showH ? Math.max(0, 1 - u / 0.3) : 1;
    drawSketch(ctx, c, sk, { pts, hot: o.hot, hotBond: o.hotBond });
    ctx.restore();
    if (this._showH) drawReal(ctx, c, sk, { pts, t: u, hot: o.hot, face: true });
    return pts;
  }

  /** Two corner chips: what this drawing is, and what it counts. */
  _head(ctx, c, title, total) {
    pill(ctx, c, title, 44, HEAD_Y, { bg: c.accent, size: 15, align: 'left' });
    if (total) pill(ctx, c, total, 636, HEAD_Y, { bg: c.s2, size: 15, align: 'right' });
  }

  _foot(ctx, c, left, right) {
    pill(ctx, c, left, 200, FOOT_Y, { bg: c.s1, size: 15 });
    pill(ctx, c, right, 480, FOOT_Y, { bg: c.good, size: 15 });
  }

  // -- beat 0: four bends, two ends -------------------------------------------------
  _drawZigzag(ctx, c) {
    this._molecule(ctx, c, SKEL.hexane, SPOT);
    this._head(ctx, c, 'four bends, two ends', '6 C, 14 H');
    this._foot(ctx, c, 'ends: 3 hydrogens', 'middles: 2 hydrogens');
  }

  // -- beat 1: a branch -------------------------------------------------------------
  _drawBranch(ctx, c) {
    this._molecule(ctx, c, SKEL.isopentane, { ...SPOT, kMax: 76 }, { hot: 1 });
    this._head(ctx, c, 'a corner with three lines', '5 C, 12 H');
    pill(ctx, c, 'three neighbours', 200, FOOT_Y, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'one hydrogen', 480, FOOT_Y, { bg: c.accent, size: 15 });
  }

  // -- beat 2: a ring ---------------------------------------------------------------
  _drawRing(ctx, c) {
    this._molecule(ctx, c, SKEL.cyclohexane, { ...SPOT, h: 120, kMax: 66 });
    this._head(ctx, c, 'a ring of six corners', '6 C, 12 H');
    this._foot(ctx, c, 'no ends at all', 'two hydrogens each');
  }

  // -- beat 3: a double line --------------------------------------------------------
  _drawDouble(ctx, c) {
    this._molecule(ctx, c, SKEL.butane, SIDE);
    this._molecule(ctx, c, SKEL.butene, { ...SIDE, x: 496 }, { hotBond: 1 });
    pill(ctx, c, 'one bond', 214, 150, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'two lines', 496, 150, { bg: c.accent, size: 15 });
    pill(ctx, c, '10 hydrogens', 214, FOOT_Y, { bg: c.labelMuted, size: 16 });
    pill(ctx, c, '8 hydrogens', 496, FOOT_Y, { bg: c.s2, size: 16 });
    const p = popAt(this.age, 0.9);
    if (p) pill(ctx, c, 'one fewer, each', 355, HEAD_Y, { bg: c.bad, size: 15, ...p });
  }

  // -- beat 4: the rule -------------------------------------------------------------
  _drawRule(ctx, c, t) {
    pill(ctx, c, 'fill every carbon to four bonds', 340, HEAD_Y, { bg: c.accent, size: 16 });
    const gallery = [SKEL.butane, SKEL.isopentane, SKEL.cyclohexane, SKEL.butene];
    for (let i = 0; i < gallery.length; i++) {
      const sk = gallery[i];
      const x = 44 + i * 150;
      drawCard(ctx, c, x, 128, 140, 112);
      drawSketch(ctx, c, sk, { pts: placeSk(sk, x + 70, 158, fitK(sk, 104, 42, 20, 42)) });
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 14);
      ctx.fillText(sk.tag, x + 70, 194);
      ctx.fillStyle = c.s2;
      ctx.font = font(c, 800, 15);
      ctx.fillText(`${hCount(sk, 4)} hydrogens`, x + 70, 218);
    }
    this._compass(ctx, c, 340, 296, 34);
    pill(ctx, c, 'every corner and end', 124, 296, { bg: c.s1, size: 15 });
    pill(ctx, c, 'is a carbon', 580, 296, { bg: c.s1, size: 15 });
  }

  /**
   * One carbon and its four bonds: two in the page, one wedge coming out of it,
   * one dashed line going in behind. That is the thing every hydrogen fills up.
   */
  _compass(ctx, c, x, y, r) {
    const reach = r + 34;
    const inPage = [-Math.PI * 0.66, -Math.PI * 0.34];
    const wedge = Math.PI * 0.84;
    const behind = Math.PI * 0.16;
    ctx.save();
    ctx.lineCap = 'round';
    for (const ang of inPage) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * reach, y + Math.sin(ang) * reach);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(wedge - 0.07) * reach, y + Math.sin(wedge - 0.07) * reach);
    ctx.lineTo(x + Math.cos(wedge + 0.07) * reach, y + Math.sin(wedge + 0.07) * reach);
    ctx.closePath();
    ctx.fillStyle = alpha(c.label, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(behind) * reach, y + Math.sin(behind) * reach);
    ctx.strokeStyle = alpha(c.label, 0.55);
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const ang of [...inPage, wedge, behind]) {
      ctx.beginPath();
      ctx.arc(x + Math.cos(ang) * reach, y + Math.sin(ang) * reach, 8, 0, Math.PI * 2);
      ctx.fillStyle = elCol(c, 'H');
      ctx.fill();
    }
    ctx.restore();
    drawCarbon(ctx, c, x, y, r, { col: elCol(c, 'C'), face: true });
  }

  // -- beat 5: a letter --------------------------------------------------------------
  _drawLetter(ctx, c) {
    const sk = LETTER_CHAIN;
    const pts = this._molecule(ctx, c, sk, SPOT);
    const lx = pts[sk.letter][0], ly = pts[sk.letter][1];
    this._head(ctx, c, 'a letter, not a corner', null);
    const p = popAt(this.age, 0.8);
    if (p) {
      pill(ctx, c, 'not carbon', 500, FOOT_Y, { bg: c.s1, size: 15, ...p });
      leader(ctx, lx, ly + 30, lx, FOOT_Y - 24, c.s1, 0.8);
    }
    pill(ctx, c, 'the next rungs', 200, FOOT_Y, { bg: c.s2, size: 15 });
  }

  /** The live control said on the board as well as in the bar. */
  _drawFooter(ctx, c, t) {
    if (this.stage === S_RULE) return;
    if (this._showH) {
      pill(ctx, c, 'hide the hydrogens', 636, 470, { bg: c.labelMuted, size: 14, align: 'right' });
    } else {
      pill(ctx, c, 'show the hydrogens', 636, 470, { bg: c.accent, size: 14, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
