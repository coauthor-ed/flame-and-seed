/**
 * GroupSpotterScene-no-groups - blk-l04-03-01-s05 (what-if). Kabir's
 * random-group world: the very same hydroxyl, hung on the very same two-carbon
 * chain, four times over. Switch the dial on and the spotter's tests stop
 * agreeing with each other; switched off they all say the same thing, and the
 * chemist can predict the next one.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the four identical molecules and the four empty tumblers; predict.
 *   1 run   - the dial; the four tests play out, one after another.
 *   2 nails - the pattern, or the absence of one; the rules go back in.
 *
 * Canvas: drops falling into four glasses; the chemist's face. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  RESULT, Spotter, SPOT_SEED, drawWall, drawCard, drawSkeleton, drawGlass, drawToken, drawChemist,
  pill, popAt, mix,
} from './GroupKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const CARD_A = { x: 12, y: 40, w: 656, h: 196 };
const CARD_B = { x: 12, y: 248, w: 656, h: 252 };
const TOP = [205, 340, 475, 600];
const TUM = [200, 350, 500, 615];
const TUM_Y = 458, TUM_W = 100, TUM_H = 120;
const STRIP = 288;              // the call-to-action / takeaway strip on card B

export class GroupSpotterSceneNoGroups extends StoryScene {
  static CONTINUOUS = false;   // one run of four tests, then it rests
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's random-group world. The same hydroxyl on the same two-carbon chain, four times over. In our world all " +
    'four answer "mixes", so the fifth can be predicted. Switch the dial on and the same group mixes on one molecule ' +
    'and floats on the next: the spotter\'s tests give no pattern, nothing can be predicted from a drawing, and the ' +
    'chemist gives up. Switch it back and the groups carry their jobs with them.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Random groups: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Random groups: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the four tests' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._spot = new Spotter(SPOT_SEED);
    this._dialled = false;
    this._fired = -1;
  }

  enter(stage) {
    this._fired = -1;
    if (stage === S_NAILS) {
      // The slide's own ending: Kabir puts the rules back before the takeaway.
      this.mode = 'off';
      this._dialled = true;
      this._spot.setWorld('real');
      this._spot.go();
    } else if (stage === S_RUN && this._dialled) this._spot.go();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._spot.busy; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._spot.setWorld(id === 'on' ? 'random' : 'real');
      this._spot.go();
    } else if (id === 'run') this._spot.go();
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._spot.step(d) === 'done') this.requestUiUpdate?.();
    if (this.stage === S_NAILS && this._fired < 0 && this._spot.landed >= 4 && this.mode === 'off') {
      this._fired = this.age;
      this.celebrate(340, 300, 30);
    }
  }

  busy() { return this._spot.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const random = this.mode === 'on';
    const res = this._spot.results();
    // Card A: the same molecule, four times.
    drawCard(ctx, c, CARD_A.x, CARD_A.y, CARD_A.w, CARD_A.h);
    drawKabir(ctx, c, 66, CARD_A.y + CARD_A.h - 8, 0.62, random ? 'oops' : 'think', t);
    TOP.forEach((x, i) => {
      const g = drawSkeleton(ctx, c, 'spirit', { cx: x, cy: 138, k: 0.75, t, hidH: true, fit: true });
      for (const o of g.centres) {
        ctx.save();
        if (random) ctx.globalAlpha *= 0.45 + 0.55 * Math.abs(Math.sin(t * 3 + i * 1.3));
        ctx.beginPath();
        ctx.arc(o.x, o.y, 22, 0, Math.PI * 2);
        ctx.strokeStyle = random ? c.bad : c.s5;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    });
    // Card B: the four tests, and the chemist.
    drawCard(ctx, c, CARD_B.x, CARD_B.y, CARD_B.w, CARD_B.h);
    drawChemist(ctx, c, 70, CARD_B.y + CARD_B.h - 16, 0.95, random ? 'giveup' : 'ok', t);
    TUM.forEach((x, i) => {
      const p = this._spot.p(i);
      const out = res[i];
      const shown = p >= 1 ? out : null;
      const tint = shown === 'mixes' ? mix(c.bgSurface, c.s1, 0.72) : null;
      const box = drawGlass(ctx, c, x, TUM_Y, TUM_W, TUM_H, { level: 0.6, tint, t });
      if (p > 0 && p < 1) {
        const y0 = box.top - 30, y1 = box.ySurf - 6;
        drawToken(ctx, c, x, y0 + (y1 - y0) * p, 15, c.s1, 1);
      } else if (shown === 'floats') {
        drawToken(ctx, c, x, box.ySurf - 4, 15, c.s1, 1);
      }
      if (shown) {
        const q = popAt(this._spot.u - this._spot.landedAt[i], 0);
        pill(ctx, c, RESULT[shown].word, x, 484,
          { bg: RESULT[shown].ok ? c.good : c.bad, size: 15, ...(q || {}) });
      } else {
        pill(ctx, c, '?', x, 484, { bg: c.labelMuted, size: 15 });
      }
    });
    this._chips(ctx, c, t, random, res);
  }

  /** The state word on card A, and the strip on card B. */
  _chips(ctx, c, t, random, res) {
    const st = this.stage;
    const agree = new Set(res).size === 1;
    const state = st === S_NAILS || (st === S_RUN && this._dialled)
      ? (agree ? 'same group, same answer' : 'same group, no pattern')
      : 'the same molecule, four times';
    pill(ctx, c, state, CARD_A.x + 16, CARD_A.y + 22, { bg: st === S_SETUP ? c.labelMuted : agree ? c.good : c.bad, size: 15, align: 'left' });
    if (st === S_SETUP) {
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'predict: what would the next one do?', 340, STRIP, { bg: c.accent, size: 15, ...q });
      return;
    }
    if (st === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 340, STRIP, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (st === S_RUN) return;
    // nails: the rule, in two labels
    let x = 190;
    for (const [text, bg, at] of [['groups are portable', c.s5, 0.6], ['learn a group once', c.accent, 1.5]]) {
      const q = popAt(this.age, at);
      if (!q) continue;
      x += pill(ctx, c, text, x, STRIP, { bg, size: 15, align: 'left', ...q }).w + 10;
    }
    pill(ctx, c, random ? 'kabir: no rules' : 'our world', 16, 24, { bg: random ? c.bad : c.good, size: 15, align: 'left' });
  }
}
