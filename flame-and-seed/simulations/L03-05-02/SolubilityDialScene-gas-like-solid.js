/**
 * SolubilityDialScene-gas-like-solid - blk-l03-05-02-s06 (what-if). Kabir's
 * warm-fizz world, where warmth holds MORE gas, so everything the real world
 * does the other way round: fridge drinks lie flat and warm ones fizz, fish
 * crowd into the hot pools and gasp in the cold, and a pan on the stove takes
 * air in instead of giving it up.
 *
 * Beats (three STEP ids, splitSteps() counts 3):
 *   0 setup  - the situation and the question, with every control hidden so the
 *              prediction has to be made first.
 *   1 run    - the dial. Cold drinks go flat, warm ones fizz; the pond fills
 *              the wrong end; the pan pulls air in.
 *   2 nails  - the same three pictures with the loose grip named, and every
 *              result marked against what really happens.
 *
 * Canvas: bottles fizzle, fish move, bubbles climb and air is drawn down into
 * the pan. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawMark } from './SolubilityKit.js';
import { drawFish, drawPond, drawBottle, drawPan, drawGasRun } from './FizzyKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const LAND_S = 1.3;            // seconds the world takes to show its result
const SETTLE_S = 2.0;          // and the cap, so the field stops changing
const SETUP_FIZZ = 0.5;        // both bottles, unopened and unjudged, on the setup beat
const A = { x: 20, y: 58, w: 320, h: 210 };
const B = { x: 344, y: 58, w: 316, h: 210 };
const C = { x: 20, y: 282, w: 320, h: 188 };
const D = { x: 344, y: 282, w: 316, h: 188 };
/** What the real world does with each of the three pictures. */
const TRUTH = [
  { key: 'drink', text: 'a cold drink fizzes' },
  { key: 'pond', text: 'fish crowd the cold' },
  { key: 'pan', text: 'a warming pan gives up air' },
];

export class SolubilityDialSceneGasLikeSolid extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s world, where warmth holds more gas instead of less. The dial switches between the two worlds. ' +
    'In the real world a drink from the fridge fizzes when it is opened and one left on the counter lies ' +
    'flat; in Kabir\'s world the cold one lies flat and the warm one fizzes. In the real world fish crowd the ' +
    'cold end of a pond and only gasp in warm still water; in Kabir\'s world they crowd the hot end and gasp ' +
    'in the cold. In the real world a pan of water on the stove gives up its dissolved air as it warms; in ' +
    'Kabir\'s world it draws air in. Every real measurement comes out the other way round.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Gases dissolve more when warm: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Gases dissolve more when warm: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._since = 0;
    this._fired = false;
  }

  enter(stage) {
    this.mode = stage === S_SETUP ? 'on' : 'off';
    this._dialled = false;
    this._since = 0;
    this._fired = false;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'off' && id !== 'on') return;
    this.mode = id;
    this._dialled = true;
    this._since = 0;
    this._fired = false;
    this.requestUiUpdate?.();
  }

  update(d) {
    this._since = Math.min(SETTLE_S, this._since + d);
    if (!this._fired && this._since > LAND_S && (this._dialled || this.stage === S_NAILS)) {
      this._fired = true;
      this.celebrate(340, 250, 30);
    }
  }

  busy() { return this._since < LAND_S + 0.5; }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SETUP) { this._setup(ctx, c, t); return; }
    this._drinks(ctx, c, t);
    this._pond(ctx, c, t);
    this._pan(ctx, c, t);
    this._truth(ctx, c);
    pill(ctx, c, this._worldName(), 24, 30, { bg: this.mode === 'on' ? c.s5 : c.good, size: 15, align: 'left' });
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 656, 30, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this.stage === S_NAILS) {
      const q = popAt(this._since, 0.5);
      if (q) pill(ctx, c, 'the grip is weak', 200, 494, { bg: c.s5, size: 15, ...q });
      const q2 = popAt(this._since, 0.9);
      if (q2) pill(ctx, c, 'cold holds more', 480, 494, { bg: c.s1, size: 15, ...q2 });
    }
  }

  _worldName() {
    return this.mode === 'on' ? "Kabir's world: warm holds more" : 'the real world';
  }

  // -- Setup: the drinks, the question, nothing to turn ------------------------

  _setup(ctx, c, t) {
    drawCard(ctx, c, 96, 84, 488, 320);
    pill(ctx, c, "Kabir's world", 112, 108, { bg: c.s5, size: 15, align: 'left' });
    drawKabir(ctx, c, 176, 322, 0.6, 'think', t);
    pill(ctx, c, 'I prefer the real one', 112, 150, { bg: c.labelMuted, size: 14, align: 'left' });
    // Both bottles are drawn the same, and neither carries a verdict. The beat
    // asks the learner to predict, so the canvas must not answer it first.
    drawBottle(ctx, c, 344, 340, 96, 152, SETUP_FIZZ, t);
    drawBottle(ctx, c, 492, 340, 96, 152, SETUP_FIZZ, t);
    pill(ctx, c, 'from the fridge', 344, 368, { bg: c.s1, size: 15 });
    pill(ctx, c, 'off the counter', 492, 368, { bg: c.flame, size: 15 });
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, 'in the fridge: fizz or flat?', 340, 440, { bg: c.warning, size: 15, ...q });
  }

  /** Fizz strength of the cold (i) and warm (j) bottle under the current world. */
  _fizz(which) {
    const kabir = this.mode === 'on';
    const real = which === 0 ? 1 : 0.06;
    const other = which === 0 ? 0.05 : 1;
    return kabir ? other : real;
  }

  // -- The three pictures ------------------------------------------------------

  _drinks(ctx, c, t) {
    drawCard(ctx, c, A.x, A.y, A.w, A.h);
    pill(ctx, c, 'the drinks', A.x + 12, A.y + 20, { bg: c.labelMuted, size: 15, align: 'left' });
    drawMark(ctx, c, A.x + A.w - 18, A.y + 20, this.mode === 'off', 8);
    drawBottle(ctx, c, A.x + 86, A.y + 158, 74, 96, this._fizz(0), t);
    drawBottle(ctx, c, A.x + 234, A.y + 158, 74, 96, this._fizz(1), t);
    // Both bottles are right or both are wrong: the dial cannot break one
    // without breaking the other, so they take the same verdict colour.
    const say = this.mode === 'off' ? c.good : c.bad;
    pill(ctx, c, this._fizz(0) > 0.5 ? 'fridge: fizzes' : 'fridge: flat', A.x + 86, A.y + 182, { bg: say, size: 14 });
    pill(ctx, c, this._fizz(1) > 0.5 ? 'counter: fizzes' : 'counter: flat', A.x + 234, A.y + 182, { bg: say, size: 14 });
  }

  _pond(ctx, c, t) {
    drawCard(ctx, c, B.x, B.y, B.w, B.h);
    pill(ctx, c, 'the pond', B.x + 12, B.y + 20, { bg: c.labelMuted, size: 15, align: 'left' });
    drawMark(ctx, c, B.x + B.w - 18, B.y + 20, this.mode === 'off', 8);
    const box = { x: B.x + 12, y: B.y + 38, w: B.w - 24, h: 96 };
    drawPond(ctx, c, box);
    // In the real world the cold end is where the fish want to be; in Kabir's
    // world it is the warm end, and the other end is where they suffocate.
    const warm = this.mode === 'on';
    const crowdX = warm ? box.x + 62 : box.x + box.w - 74;
    const gaspX = warm ? box.x + box.w - 66 : box.x + 74;
    for (let i = 0; i < 2; i += 1) {
      const jx = crowdX + i * 26 + Math.sin(t * 3.2 + i * 2) * 2;
      drawFish(ctx, c, jx, box.y + 70 + (i % 2) * 7, 0.6, c.s5, 'calm', t + i * 1.3);
    }
    drawFish(ctx, c, gaspX, box.y + 48, 0.66, c.s5, 'gasping', t);
    pill(ctx, c, 'warm end', box.x + 44, B.y + 156, { bg: c.warning, size: 14, ink: c.bgDeep });
    pill(ctx, c, 'cold end', box.x + box.w - 48, B.y + 156, { bg: c.s1, size: 14 });
    pill(ctx, c, warm ? 'fish crowd the warm' : 'fish crowd the cold', B.x + B.w / 2, B.y + 186, {
      bg: warm ? c.bad : c.good, size: 15,
    });
  }

  _pan(ctx, c, t) {
    drawCard(ctx, c, C.x, C.y, C.w, C.h);
    pill(ctx, c, 'the pan', C.x + 12, C.y + 20, { bg: c.labelMuted, size: 15, align: 'left' });
    drawMark(ctx, c, C.x + C.w - 18, C.y + 20, this.mode === 'off', 8);
    const cx = C.x + 160, baseY = C.y + 122;
    pill(ctx, c, this.mode === 'on' ? 'air goes in' : 'air comes out', C.x + 178, C.y + 20, {
      bg: this.mode === 'on' ? c.bad : c.good, size: 15,
    });
    drawPan(ctx, c, { cx, baseY, w: 180, h: 32, t });
    pill(ctx, c, 'as it warms', cx, C.y + 56, { bg: c.flame, size: 14 });
    if (this.mode === 'on') {
      drawGasRun(ctx, c, { x0: cx, y0: C.y + 70, x1: cx, y1: baseY - 34, n: 5, up: false, col: c.s1, t });
    } else {
      drawGasRun(ctx, c, { x0: cx, y0: baseY - 34, x1: cx, y1: C.y + 68, n: 5, up: true, col: c.s1, t });
    }
  }

  _truth(ctx, c) {
    drawCard(ctx, c, D.x, D.y, D.w, D.h);
    pill(ctx, c, 'what really happens', D.x + 12, D.y + 20, { bg: c.labelMuted, size: 15, align: 'left' });
    const ok = this.mode === 'off';
    TRUTH.forEach((row, i) => {
      const y = D.y + 62 + i * 40;
      pill(ctx, c, row.text, D.x + 46, y, { bg: mix(c.bgSurface, c.stroke, 0.35), ink: c.label, size: 14, align: 'left' });
      drawMark(ctx, c, D.x + 24, y, ok, 7);
    });
    pill(ctx, c, ok ? 'this is the real world' : 'every one the other way', D.x + D.w / 2, D.y + 168, {
      bg: ok ? c.good : c.bad, size: 15,
    });
  }
}
