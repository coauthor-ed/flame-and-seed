/**
 * SkeletonSpotterScene-three-bond-carbon - blk-l04-01-04-s05 (what-if). Kabir's
 * world where every carbon takes three bonds instead of four: the six-carbon
 * zigzag loses hydrogens (ends two, middles one: eight) and every carbon
 * becomes a flat triangle, so the whole chain lies in one plane and the zigzag
 * stops meaning a 3D shape. The drawings stop meaning what they mean.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - our world, with the prediction the learner must commit to first.
 *   1 run   - the "three bonds" dial: the chain flattens, the count drops.
 *   2 nails - the result held on screen, with the rule it nails. Both captions
 *             wait on the dial: with it off the beat asks for it rather than
 *             asserting the conclusion over a board that is working.
 *
 * Canvas: a chain that warps between a 3D zigzag, casting shadows on the page,
 * and a flat triangle-by-triangle plane; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawCard } from '../shared/StoryKit.js';
import { drawBenchCard } from '../shared/CarbonKit.js';
import { BOARD, drawBoard, FlatChain, drawWallSketch } from './SkeletonKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
/** The model sits on its own panel so nothing runs under the readout card. */
const PANEL = { x: 40, y: 104, w: 300, h: 176 };
const CHAIN = { x: 186, y: 176, s: 42 };
const CARD = { x: 352, y: 112, w: 288 };
const WALL = { x: 40, y: 288, w: 600, h: 90 };

export class SkeletonSpotterSceneThreeBondCarbon extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() covers the warp only
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;      // a what-if opens on its prediction, not on a card
  static ARIA_LABEL =
    'Kabir\'s three-bond world, on a dial. Our world: a six-carbon zigzag whose carbons bond in four directions, ' +
    'with three hydrogens at each end and two on each of the four in the middle, fourteen in all, and the chain ' +
    'zigzagging in and out of the page. Switched to three bonds, every carbon becomes a flat triangle, the whole ' +
    'chain lies in one plane, the ends carry two hydrogens and the middles one, and there are eight.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Three-bond carbon: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Three-bond carbon: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._chain = new FlatChain(6);
    this._dialled = false;
    this._landed = false;
    this._onAt = -1;   // age at which the dial was last put on
  }

  enter(stage) {
    // The nails beat holds whatever the dial was left on, so the result stays up.
    if (stage === S_NAILS) return;
    this.mode = 'off';
    this._dialled = false;
    this._landed = false;
    this._onAt = -1;
    this._chain.set(false);
  }

  isControlHidden() {
    return this.stage === S_SETUP;
  }

  isControlDisabled() {
    return this._chain.busy;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      this.mode = id;
      this._dialled = true;
      this._landed = false;
      if (id === 'on') this._onAt = this.age;
      this._chain.set(id === 'on');
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._chain.step(d);
    if (this._chain.goal === 1 && !this._chain.busy && !this._landed) {
      this._landed = true;
      this.celebrate(186, 166, 12);
    }
  }

  busy() {
    return this._chain.busy;
  }

  draw(ctx, c, t) {
    drawBoard(ctx, c, BOARD);
    const on = this.mode === 'on';
    pill(ctx, c, 'the six-carbon zigzag', 44, 90, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, on ? 'three bonds' : 'four bonds', 636, 90, { bg: on ? c.bad : c.good, size: 15, align: 'right' });
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    ctx.clip();
    this._chain.draw(ctx, c, CHAIN);
    ctx.restore();
    pill(ctx, c, on ? 'all in one plane' : 'in and out of the page', 190, 266,
      { bg: on ? c.accent : c.labelMuted, size: 14 });
    drawBenchCard(ctx, c, CARD.x, CARD.y, CARD.w, [
      { label: 'carbons', text: String(this._chain.n) },
      { label: 'hydrogens', text: String(this._chain.count()), col: on ? c.s2 : c.label },
      { label: 'shape', text: on ? 'one flat plane' : '3D zigzag' },
    ], 'the six carbons');
    pill(ctx, c, on ? '6 fewer hydrogens' : 'four bonds each', CARD.x + CARD.w / 2, 258,
      { bg: on ? c.bad : c.labelMuted, size: 15 });
    this._drawWall(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  /** The shorthand on the wall, which is what the counterfactual breaks. */
  _drawWall(ctx, c) {
    drawCard(ctx, c, WALL.x, WALL.y, WALL.w, WALL.h);
    drawWallSketch(ctx, c, this._chain, { x: WALL.x + 46, y: WALL.y + 62, w: 280 });
    pill(ctx, c, 'the drawing', WALL.x + 40, WALL.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this.mode === 'on') {
      pill(ctx, c, 'the drawing lies', WALL.x + WALL.w - 22, WALL.y + 18, { bg: c.bad, size: 14, align: 'right' });
      const cx = WALL.x + 22, cy2 = WALL.y + 62;
      ctx.save();
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy2 - 13);
      ctx.lineTo(cx + 13, cy2 + 13);
      ctx.moveTo(cx + 13, cy2 - 13);
      ctx.lineTo(cx - 13, cy2 + 13);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawFoot(ctx, c, t) {
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'predict: three bonds, how many hydrogens?', 340, 424, { bg: c.warning, size: 15, ...p });
      return;
    }
    if (this.stage === S_NAILS) {
      // The conclusion is only true once the dial is on. On a timer it walked a
      // learner who never touched the dial past it, telling them every drawing is
      // wrong over a board that was drawing them all correctly.
      if (this.mode !== 'on') {
        const ask = this._dialled ? 'put it on to see it break' : 'turn the dial';
        pill(ctx, c, ask, 340, 424, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      // Timed from the dial, not from the beat, so the captions pop in whenever
      // the learner finally puts it on.
      const since = this._onAt >= 0 ? this.age - this._onAt : this.age;
      const a = popAt(since, 0.5);
      if (a) pill(ctx, c, 'four bonds, no more and no less', 340, 424, { bg: c.good, size: 15, ...a });
      const b = popAt(since, 1.3);
      if (b) pill(ctx, c, 'every drawing: wrong', 340, 468, { bg: c.bad, size: 15, ...b });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 424, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
