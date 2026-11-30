/**
 * FlameColourScene-any-colour - blk-l01-03-01-s05 (what-if). Kabir's world,
 * where the colour depends only on how hot the flame is: turn the dial ON,
 * slide the heat up, and every element passes through the same yellow, green
 * and blue - nothing can be identified. Our world is marked beside it: the
 * colour never changes.
 *
 * Beats (the three STEP ids, splitSteps counts 3):
 *   0 setup - Kabir's rule "hotter = yellower"; predict first: could the flame
 *             test identify anything? Controls hidden.
 *   1 run   - the dial (Kabir's rule OFF/ON) and the flame-heat slider. ON: all
 *             five flames share one colour at every heat; the verdict lands at
 *             full heat: "identifies: nothing". OFF (our world): the colours
 *             stay fixed however hot it burns.
 *   2 nails - the rule crossed out: "not how hot"; the colour is locked into
 *             the atom. The dial and slider stay live.
 *
 * Canvas: five flames that flicker, swell with the heat and shift colour.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawThermo } from '../shared/HillKit.js';
import { ELEMENT_ORDER, ELEMENTS, elCol, kabirCol, drawDiya, drawFlameCol, drawEmbers } from './FlameKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const COUNTER_Y = 380;
const ST_X = (i) => 150 + i * 110;

export class FlameColourSceneAnyColour extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s guess: hotter means yellower. With his rule switched on, turning the flame up shifts every ' +
    'element through the same yellow, then green, then blue, so all five flames always match and nothing can ' +
    'be identified. With the rule off - our world - each flame keeps its own colour however hot it burns, ' +
    'so the colour is locked into the atom, not set by the heat.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's rule: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's rule: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'slider', id: 'heat', label: 'Flame heat:', min: 0, max: 1, step: 0.05, value: 0, suffix: '' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._slid = false;
    this._heat = 0;          // the slider's value
    this._shown = 0;         // the eased heat the flames draw at
    this._mixT = 0;          // 0 = our world, 1 = Kabir's world
    this._worldMix = 0;
    this._verdictAt = -1;
  }

  enter(stage) {
    if (stage === S_SETUP) {
      this.mode = 'off';
      this._dialled = false;
      this._slid = false;
      this._heat = 0;
      this._mixT = 0;
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }
  getControlValue(id) { return id === 'heat' ? this._heat : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._mixT = id === 'on' ? 1 : 0;
    } else if (id === 'heat') {
      this._heat = +value;
      this._slid = true;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._shown += (this._heat - this._shown) * Math.min(1, d * 5);
    if (Math.abs(this._heat - this._shown) < 0.004) this._shown = this._heat;
    this._worldMix += (this._mixT - this._worldMix) * Math.min(1, d * 6);
    if (Math.abs(this._mixT - this._worldMix) < 0.004) this._worldMix = this._mixT;
    if (this.stage >= S_RUN && this.mode === 'on' && this._shown > 0.92 && this._verdictAt < 0) {
      this._verdictAt = this.clock;
      this._burst.fire(340, 200, [this.colors.bad, this.colors.warning, this.colors.s6], 22);
      this.requestUiUpdate?.();
    }
  }

  busy() {
    return Math.abs(this._heat - this._shown) > 0.012 || Math.abs(this._mixT - this._worldMix) > 0.01;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    const age = this.age;
    drawShelf(ctx, c, 12, 668, COUNTER_Y);
    drawShelf(ctx, c, 12, 668, COUNTER_Y);
    // The heat gauge, planted on the bench: it rises with the slider and takes the flame's colour.
    ctx.save();
    ctx.translate(648, 366);
    ctx.scale(1.7, 1.7);
    drawThermo(ctx, c, 0, 0, this._shown, mix(elCol(c, 'sodium'), kabirCol(c, this._shown), this._worldMix));
    ctx.restore();
    pill(ctx, c, 'heat', 648, COUNTER_Y + 40, { bg: c.labelMuted, size: 14 });
    // Five little flames, one per element: ours fixed, Kabir's a pure function of heat.
    ELEMENT_ORDER.forEach((el, i) => {
      const x = ST_X(i);
      const col = mix(elCol(c, el), kabirCol(c, this._shown), this._worldMix);
      drawDiya(ctx, c, x, COUNTER_Y, t, { scale: 1.15 });
      drawFlameCol(ctx, c, x, COUNTER_Y - 14, 1.05 + this._shown * 1.15, t, col, { ph: i * 1.9 });
      pill(ctx, c, ELEMENTS[el].name, x, COUNTER_Y + 40, { bg: c.labelMuted, size: 14 });
    });
    drawKabir(ctx, c, 62, 512, 0.75, st === S_NAILS ? 'oops' : st === S_RUN ? 'think' : 'proud', t);
    const ruleQ = popAt(age, 0.4);
    if (ruleQ) pill(ctx, c, 'hotter = yellower', 20, 42, { bg: c.warning, size: 14, align: 'left', ...ruleQ });
    if (st === S_NAILS) {
      const q = popAt(age, 0.2);
      if (q) pill(ctx, c, 'not how hot', 20, 80, { bg: c.bad, size: 15, align: 'left', ...q });
      const q2 = popAt(age, 0.7);
      if (q2) pill(ctx, c, 'locked in the atom', 340, 176, { bg: c.good, size: 15, ...q2 });
    }
    this._drawChips(ctx, c, t, age);
  }

  _drawChips(ctx, c, t, age) {
    const st = this.stage;
    if (st === S_SETUP) {
      pill(ctx, c, 'predict: identify anything?', 340, 44, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 40, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (!this._slid) {
      pill(ctx, c, 'slide the heat', 340, 76, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this.mode === 'on') {
      if (this._shown > 0.45) pill(ctx, c, 'all flames: one colour', 340, 96, { bg: c.warning, size: 15 });
      if (this._verdictAt >= 0) {
        const q = popAt(this.clock - this._verdictAt, 0.2);
        if (q) pill(ctx, c, 'identifies: nothing', 340, 136, { bg: c.bad, size: 16, ...q });
      }
    } else if (this._shown > 0.45) {
      pill(ctx, c, 'our world: colour stays', 648, 40, { bg: c.good, size: 14, align: 'right' });
    }
  }
}