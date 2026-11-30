import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawShelf, drawCard, sparkle } from '../shared/StoryKit.js';
import { drawCharge } from '../shared/HillKit.js';
import { LAB_ITEMS, OUTCOMES, drawPairPanel, drawChargeBoard, drawHairHead, drawLabObject, drawLabBackdrop } from './StaticLabKit.js';

const BEAT_STEP_MAP = [0, 1, 2, 3, 4, 5].map((i) => [{ idx: i, dwellMs: null }]);
const S_EXAMPLES = 0, S_KINDS = 1, S_NAMES = 2, S_RULES = 3, S_TAKE = 4, S_MOVE = 5;
const RUB_S = 3;

export class StaticLabSceneRule extends StoryScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The static lab explains the rule in six steps: rubbed balloons, combs and silk share one kind of charge, the glass rod and wool share the other, like charges push apart, opposite charges pull together, and a neutral object is balanced. Rubbing moves charge from hair to balloon.';
  static CONTROLS = [{ type: 'button', id: 'again', label: 'Rub again' }];

  constructor(container, config) {
    super(container, config);
    this._rubU = RUB_S;
    this._rubDone = true;
    this._celebrated = false;
  }

  enter(stage) {
    this._rubU = stage === S_MOVE ? RUB_S : 0;
    this._rubDone = stage === S_MOVE;
    this._celebrated = false;
  }

  isControlHidden() { return this.stage !== S_MOVE; }
  isControlDisabled() { return this._rubU < RUB_S; }

  onControlChange(id) {
    if (!this._guard(id) || id !== 'again') return;
    this._rubU = 0;
    this._rubDone = false;
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this.stage === S_TAKE && !this._celebrated && this.age > 0.3) {
      this._celebrated = true;
      this.celebrate(340, 210, 30);
    }
    if (this.stage === S_MOVE && this._rubU < RUB_S) this._rubU = Math.min(RUB_S, this._rubU + d);
    if (this.stage === S_MOVE && this._rubU >= RUB_S) this._rubDone = true;
  }

  busy() { return (this.stage < S_MOVE && this.age < 4) || (this.stage === S_MOVE && this._rubU < RUB_S); }

  draw(ctx, c, t) {
    drawLabBackdrop(ctx, c, t);
    drawShelf(ctx, c, 18, 662, 78);
    const title = [
      'two rubbed pairs', 'exactly two kinds', 'the names: + and -',
      'three rules', 'the short rule', 'rubbing moves charge',
    ][this.stage];
    const q = popAt(this.age, 0.2);
    if (q) pill(ctx, c, title, 340, 30, { bg: this.stage === S_TAKE ? c.good : c.accent, size: 15, ...q });
    if (this.stage === S_EXAMPLES) this._drawExamples(ctx, c, t);
    else if (this.stage === S_KINDS) this._drawKinds(ctx, c, t);
    else if (this.stage === S_NAMES) this._drawNames(ctx, c, t);
    else if (this.stage === S_RULES) this._drawRules(ctx, c, t);
    else if (this.stage === S_TAKE) this._drawTake(ctx, c, t);
    else this._drawMove(ctx, c, t);
  }

  _drawExamples(ctx, c, t) {
    drawCard(ctx, c, 24, 112, 304, 270);
    drawCard(ctx, c, 352, 112, 304, 270);
    pill(ctx, c, 'same rubbed things', 176, 132, { bg: c.s6, size: 15 });
    pill(ctx, c, 'different rubbed things', 504, 132, { bg: c.s3, size: 15 });
    const motion = Math.max(0, Math.min(1, (this.age - 0.25) / 1.1));
    drawPairPanel(ctx, c, 'balloon', 'balloon', 176, 270, 'repel', t, { motion });
    drawPairPanel(ctx, c, 'balloon', 'rod', 504, 270, 'attract', t, { motion });
  }

  _drawKinds(ctx, c, t) {
    drawChargeBoard(ctx, c, this.stage, t, this.age);
    pill(ctx, c, 'A + B, never a third', 340, 382, { bg: c.warning, size: 15 });
  }

  _drawNames(ctx, c, t) {
    drawChargeBoard(ctx, c, this.stage, t, this.age);
    pill(ctx, c, 'red and blue would work too', 340, 382, { bg: c.warning, size: 15 });
  }

  _drawRules(ctx, c, t) {
    const rows = [
      { y: 182, a: 'balloon', b: 'comb', out: 'repel', tag: 'same' },
      { y: 294, a: 'balloon', b: 'rod', out: 'attract', tag: 'different' },
      { y: 406, a: 'plain', b: 'balloon', out: 'tug', tag: 'unrubbed' },
    ];
    rows.forEach((row, i) => {
      const q = popAt(this.age, 0.2 + i * 0.35);
      if (!q) return;
      drawCard(ctx, c, 38, row.y - 42, 604, 78, q.alpha);
      pill(ctx, c, row.tag, 84, row.y, { bg: i === 0 ? c.s6 : i === 1 ? c.s3 : c.warning, size: 14, ...q });
      const motion = Math.max(0, Math.min(1, (this.age - 0.2 - i * 0.35) / 0.9));
      drawPairPanel(ctx, c, row.a, row.b, 360, row.y - 8, row.out, t, { threadTop: row.y - 36, arrowY: row.y - 26, showResult: false, motion });
      pill(ctx, c, OUTCOMES[row.out].short, 570, row.y, { bg: row.out === 'repel' ? c.s6 : row.out === 'attract' ? c.s3 : c.warning, size: 14, ...q });
    });
  }

  _drawTake(ctx, c, t) {
    drawCard(ctx, c, 30, 120, 290, 244);
    drawCard(ctx, c, 360, 120, 290, 244);
    pill(ctx, c, 'same kind', 175, 142, { bg: c.s6, size: 15 });
    pill(ctx, c, 'different kind', 505, 142, { bg: c.s3, size: 15 });
    const motion = Math.max(0, Math.min(1, (this.age - 0.35) / 0.9));
    drawPairPanel(ctx, c, 'balloon', 'comb', 175, 270, 'repel', t, { motion });
    drawPairPanel(ctx, c, 'rod', 'silk', 505, 270, 'attract', t, { motion });
    const q = popAt(this.age, 0.45);
    if (q) {
      pill(ctx, c, 'same: push apart', 175, 392, { bg: c.s6, size: 16, ...q });
      pill(ctx, c, 'different: pull together', 505, 392, { bg: c.s3, size: 15, ...q });
    }
    pill(ctx, c, 'the rule', 340, 460, { bg: c.good, size: 15 });
  }

  _drawMove(ctx, c, t) {
    const u = Math.min(1, this._rubU / 1.5);
    drawCard(ctx, c, 20, 112, 640, 290);
    drawHairHead(ctx, c, 150, 280, 1.5, t, false);
    drawLabObject(ctx, c, 'balloon', 500, 236, 1.15, { showCharge: false });
    pill(ctx, c, 'hair', 150, 350, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'balloon', 500, 318, { bg: c.labelMuted, size: 15 });
    for (let i = 0; i < 3; i++) {
      const p = Math.max(0, Math.min(1, u * 1.35 - i * 0.18));
      const x = 185 + p * 260;
      const y = 248 - p * 22 - i * 5;
      ctx.save();
      ctx.globalAlpha = 0.4 + p * 0.6;
      drawCharge(ctx, c, x, y, 8, -1);
      ctx.restore();
    }
    drawCharge(ctx, c, 195, 237, 10, 1);
    drawCharge(ctx, c, 458, 191, 12, -1);
    if (this._rubU < 1.5) sparkle(ctx, 185 + u * 260, 226 - u * 22, 8, c.warning);
    pill(ctx, c, 'extra +', 204, 180, { bg: c.s6, size: 14 });
    pill(ctx, c, 'extra -', 452, 145, { bg: c.s1, size: 14 });
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, this._rubDone ? 'charge moved, not created' : 'moving a little', 340, 430, { bg: this._rubDone ? c.good : c.warning, size: 15, ...q });
    if (this._rubDone) pill(ctx, c, 'hair reaches balloon', 340, 470, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 5) });
  }
}
