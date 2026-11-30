/**
 * ChargeTrafficScene-kabir-liquid - blk-l01-04-02-s05 (what-if). The six
 * glasses from the kitchen test, in a world where electricity really is a
 * liquid: the model lights every wet glass, and the three that stay dark in
 * the real kitchen are the three it gets wrong. Predict first, then turn the
 * dial and watch it break.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the six glasses, every LED unknown, and the question. All the
 *             controls stay hidden until the learner has committed to a pick:
 *             they tap the glass they think lights.
 *   1 run   - the "electricity is a liquid" dial. ON: blue fluid flows into
 *             every wet glass and every LED lights. The three the model gets
 *             wrong wear a red cross, and the real kitchen's answers are on
 *             the board beside it.
 *   2 nails - the model stands, the counts stand, and the reason is a chip.
 *
 * Canvas: six cells of the kitchen rig with fluid or ions moving in them;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, leader } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { GLASSES, GLASS_IDS, drawBench, drawMiniCell, crossMark } from './ChargeKit.js';

const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: STEP_SETUP, dwellMs: null }],
  [{ idx: STEP_RUN, dwellMs: null }],
  [{ idx: STEP_NAILS, dwellMs: null }],
];
const COLS = [170, 380, 590];
const ROWS = [148, 320];
const cellAt = (i) => ({ cx: COLS[i % 3], y: ROWS[Math.floor(i / 3)] });

export class ChargeTrafficSceneKabirLiquid extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The six glasses from the kitchen test, distilled water, tap water, salt water, sugar water, nimbu pani and ' +
    'mustard oil. With Kabir\'s liquid-electricity model on, fluid flows into every wet glass and all six lamps ' +
    'light. The real kitchen says three of them stay dark: distilled water, sugar water and mustard oil, and ' +
    'those three wear a red cross. Turn the model off and the three real results light as they really did.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Liquid-electricity model: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Liquid-electricity model: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';          // read by the host to highlight the live dial button
    this._pick = null;
    this._dialled = false;
    this._confettiAt = -1;
    this._lastChange = -9;
  }

  enter(stage) {
    this.mode = 'off';
    this._dialled = stage !== STEP_SETUP;
    this._confettiAt = -1;
    this._lastChange = -9;
    if (stage !== STEP_SETUP) this._pick = null;   // the prediction is the setup beat's
  }

  isControlHidden() { return this.stage === STEP_SETUP; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      const first = this.mode !== id;
      this.mode = id;
      this._dialled = true;
      if (first && id === 'on' && this.stage === STEP_RUN) this.celebrate(340, 120, 30);
    }
    this._lastChange = this.clock;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== STEP_SETUP) return;
    const i = GLASS_IDS.findIndex((id, k) => {
      const { cx, y } = cellAt(k);
      return Math.abs(p.x - cx) < 52 && p.y > y - 44 && p.y < y + 92;
    });
    if (i >= 0) {
      this._pick = this._pick === GLASS_IDS[i] ? null : GLASS_IDS[i];
      this._lastChange = this.clock;
      this.requestUiUpdate?.();
    }
  }

  busy() { return false; }

  /** What a cell shows: the model's answer, and the real one. */
  _cellState(id) {
    const g = GLASSES[id];
    const real = g.really;
    const modelLit = this.mode === 'on' ? true : real;
    return { modelLit, real, wrong: modelLit && !real };
  }

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const st = this.stage;
    const age = st === STEP_SETUP ? 0.1 : this.age;   // the setup beat rests: no pop on load
    const model = this.mode === 'on';

    drawKabir(ctx, c, 48, 128, 0.55, model ? 'proud' : st === STEP_NAILS ? 'oops' : 'think', t);
    pill(ctx, c, 'Kabir: electricity is a liquid', 200, 40, { bg: c.s4, size: 15 });
    leader(ctx, 130, 44, 82, 96, alpha(c.s4, 0.8));

    GLASS_IDS.forEach((id, i) => {
      const { cx, y } = cellAt(i);
      const q = st === STEP_SETUP ? { scale: 1, alpha: 1 } : popAt(age, 0.1 + i * 0.12);
      if (!q) return;
      const s = this._cellState(id);
      const lit = st === STEP_SETUP ? 0 : model ? 1 : (s.real ? (id === 'salt' ? 0.55 : id === 'tap' ? 0.1 : 0.3) : 0);
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      drawMiniCell(ctx, c, cx, y, id, lit, model, t, { picked: st === STEP_SETUP && this._pick === id });
      ctx.restore();
      if (st === STEP_SETUP) {
        pill(ctx, c, '?', cx + 46, y - 30, { bg: c.warning, size: 15, ...q });
      } else if (!s.real) {
        crossMark(ctx, c, cx + 46, y - 30, 18);
      }
      pill(ctx, c, GLASSES[id].short, cx, y + 92, { bg: model && s.wrong ? c.s6 : c.labelMuted, size: 14, ...q });
      if (st !== STEP_SETUP) {
        pill(ctx, c, s.real ? 'really lit' : 'really dark', cx, y + 116, { bg: s.real ? c.s3 : c.s6, size: 14, ...q });
      }
    });

    this._drawBand(ctx, c, t, age);
  }

  _drawBand(ctx, c, t, age) {
    const st = this.stage;
    if (st === STEP_SETUP) {
      const q = popAt(age, 0.2);
      if (q) pill(ctx, c, 'predict: does sugar water conduct?', 340, 78, { bg: c.warning, size: 15, ...q });
      if (this.age > 1) {
        // Down in the clear band under the second row: at y = 108 this chip ran
        // straight through the two "?" markers on the first row's lamps.
        pill(ctx, c, this._pick ? `you say: ${GLASSES[this._pick].short} lights` : 'tap the glass you think lights',
          340, 470, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      pill(ctx, c, 'six glasses, one question', 340, 502, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (st === STEP_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial, then read the board', 340, 78, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        pill(ctx, c, 'the model: every wet glass lights', 340, 108, { bg: c.s4, size: 15 });
        return;
      }
      const q = popAt(age, 0.25);
      const wrong = GLASS_IDS.filter((id) => this._cellState(id).wrong).length;
      const dark = GLASS_IDS.filter((id) => !GLASSES[id].really).length;
      if (this.mode === 'on') {
        if (q) pill(ctx, c, 'every wet glass lights', 340, 78, { bg: c.s4, size: 15, ...q });
        if (q) pill(ctx, c, `wrong on ${wrong} of 6`, 340, 108, { bg: c.s6, size: 16, ...q });
      } else {
        if (q) pill(ctx, c, 'the kitchen, as measured', 340, 78, { bg: c.s3, size: 15, ...q });
        if (q) pill(ctx, c, `${6 - dark} lit, ${dark} dark`, 340, 108, { bg: c.labelMuted, size: 15, ...q });
      }
      this._drawPickVerdict(ctx, c, t);
      return;
    }
    // nails
    const q = popAt(age, 0.3);
    if (q) pill(ctx, c, 'no carriers, no flow', 470, 40, { bg: c.accent, size: 15, ...q });
    if (q) pill(ctx, c, 'current = charged things moving', 470, 78, { bg: c.s5, size: 15, ...q });
    this._drawPickVerdict(ctx, c, t);
  }

  /** The learner's own pick, marked against what really happened. */
  _drawPickVerdict(ctx, c, t) {
    if (!this._pick) return;
    const i = GLASS_IDS.indexOf(this._pick);
    const { cx, y } = cellAt(i);
    const s = this._cellState(this._pick);
    const modelSays = 'lights';
    const reallySays = s.real ? 'lights' : 'stays dark';
    pill(ctx, c, `model: ${modelSays}`, cx - 60, y + 140, { bg: c.s4, size: 13 });
    pill(ctx, c, `really: ${reallySays}`, cx + 62, y + 140, { bg: s.real ? c.s3 : c.s6, size: 13 });
    leader(ctx, cx - 60, y + 132, cx, y + 100, alpha(c.labelMuted, 0.6));
  }
}
