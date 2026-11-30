import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawDial, drawPairPanel, drawPaperBits, drawHairHead, drawComb, drawLabBackdrop } from './StaticLabKit.js';

const BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const RUN_S = 3.8;

export class StaticLabSceneOneKind extends StoryScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir imagines a world with one kind of charge. When the dial is on, every rubbed object pushes every other one away, so no two rubbed objects ever pull together. The unrubbed paper bits still jump up to the comb: that pull does not need a second kind.';
  static CONTROLS = [
    { type: 'button', id: 'off', label: 'One kind: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'One kind: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._dialAngle = -1;
    this._runU = -1;
    this._finished = false;
    this._celebrated = false;
  }

  enter(stage) {
    this.mode = stage === S_NAILS ? 'on' : 'off';
    this._dialled = stage === S_NAILS;
    this._dialAngle = this.mode === 'on' ? 1 : -1;
    this._runU = stage === S_NAILS ? RUN_S : -1;
    this._finished = false;
    this._celebrated = false;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._runU = 0;
      this._finished = false;
      this._celebrated = false;
      this.requestUiUpdate?.();
    }
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (Math.hypot(p.x - 74, p.y - 104) < 48) this.onControlChange(this.mode === 'on' ? 'off' : 'on');
    else if (p.x > 210 && p.x < 520 && p.y > 130 && p.y < 295) this.onControlChange(this.mode === 'on' ? 'off' : 'on');
  }

  update(d) {
    const target = this.mode === 'on' ? 1 : -1;
    this._dialAngle += (target - this._dialAngle) * Math.min(1, d * 10);
    if (Math.abs(target - this._dialAngle) < 0.002) this._dialAngle = target;
    if (this._runU >= 0 && this._runU < RUN_S) this._runU = Math.min(RUN_S, this._runU + d);
    if (this._runU >= RUN_S && !this._finished) {
      this._finished = true;
      if (this.mode === 'on' && !this._celebrated) {
        this._celebrated = true;
        this.celebrate(340, 250, 34);
      }
    }
  }

  busy() { return this._dialAngle !== (this.mode === 'on' ? 1 : -1) || (this._runU >= 0 && this._runU < RUN_S); }

  draw(ctx, c, t) {
    drawLabBackdrop(ctx, c, t);
    drawShelf(ctx, c, 18, 662, 78);
    const on = this.mode === 'on';
    const q = popAt(this.age, 0.25);
    if (q) pill(ctx, c, this.stage === S_SETUP ? 'Kabir: one kind' : this.stage === S_NAILS ? 'one kind: push only' : 'turn the dial', 340, 30, { bg: this.stage === S_NAILS ? c.bad : c.accent, size: 15, ...q });
    if (this.stage !== S_SETUP) drawDial(ctx, c, 74, 104, 32, on, 'one kind', this._dialAngle, this.stage === S_RUN && !this._dialled, t);
    drawCard(ctx, c, 178, 104, 476, 190);
    const showSigns = this.stage !== S_SETUP && !on;
    const progress = this._runU < 0 ? 0 : Math.min(1, this._runU / RUN_S);
    const outcome = this.stage === S_SETUP ? null : on ? 'repel' : 'attract';
    drawPairPanel(ctx, c, 'balloon', 'rod', 416, 238, outcome, t, { showCharge: showSigns, motion: this.stage === S_SETUP ? 0 : progress, toward: on ? false : true });
    if (this.stage === S_SETUP) {
      drawKabir(ctx, c, 108, 294, 1.15, 'proud', t);
      drawCard(ctx, c, 32, 118, 140, 92);
      pill(ctx, c, 'one kind', 102, 143, { bg: c.warning, size: 15 });
      pill(ctx, c, 'no + and -', 102, 177, { bg: c.labelMuted, size: 14 });
      const p = popAt(this.age, 0.8);
      if (p) pill(ctx, c, 'predict: push or pull?', 340, 330, { bg: c.warning, size: 15, ...p });
    } else {
      this._drawEvidence(ctx, c, t, on);
    }
    if (this.stage === S_NAILS) {
      const p = popAt(this.age, 0.45), p2 = popAt(this.age, 0.95);
      if (p) pill(ctx, c, 'no two rubbed ones pull', 340, 454, { bg: c.bad, size: 15, ...p });
      if (p2) pill(ctx, c, 'unrubbed still pulled in', 340, 488, { bg: c.good, size: 15, ...p2 });
    }
  }

  _drawEvidence(ctx, c, t, on) {
    drawCard(ctx, c, 24, 320, 300, 132);
    drawCard(ctx, c, 356, 320, 300, 132);
    pill(ctx, c, 'paper bits', 174, 338, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'Kabir\'s hair', 400, 338, { bg: c.labelMuted, size: 14 });
    drawComb(ctx, c, 174, 375, 0.72);
    // The bits are unrubbed, so induction pulls them in whether there is one sign
// or two. Only the pull-on-a-rubbed-object is what the dial changes, and that
// is what the pair panel above already shows.
const spread = 22 + Math.sin(t * 2) * 2;
    drawPaperBits(ctx, c, 174, 402, spread, t);
    drawHairHead(ctx, c, 506, 398, 1.05, t, on);
    pill(ctx, c, 'jump up', 174, 435, { bg: c.good, size: 14 });
    pill(ctx, c, on ? 'stays up' : 'reaches', 506, 435, { bg: on ? c.warning : c.good, size: 14 });
  }
}
