/**
 * BalloonBuilderScene (preset: lone-pair-off) - blk-l02-02-03-s05 (what-if). Kabir
 * switches the lone pairs off. Water straightens like a stick and ammonia lies
 * flat, and the reading jumps from 104.5 to 180.
 *
 * Beats (the three STEPs, splitSteps() counts 3):
 *   0 setup  - the real world, both molecules bent, and the question: predict
 *              what shape water snaps into if the lone pairs stop pushing. The
 *              dial is hidden until the learner has committed.
 *   1 run    - the dial. ON is the real world. OFF is Kabir's: water 180,
 *              ammonia 120, each reading printed against the real one.
 *   2 nails  - the result stays up; the takeaway chips name what moved.
 *
 * Canvas: two clouds re-spreading as the dial changes the world is continuous
 * motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { Cloud, MOLES, drawBench, drawMolecule } from './BalloonKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const SLOT = [188, 492];
const CY = 232;
const R = 64;
const CARD = { y: 390, w: 244, h: 104 };
const STAND = { top: CY + R * 1.16 + 10, base: 354 };
const CHIP_1 = 86;
const CHIP_2 = 116;
/** The measured angle for water, then ammonia - what the real world gives. */
const REAL = [104.5, 106.7];
const KEYS = ['water', 'ammonia'];

export class BalloonBuilderSceneLonePairOff extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's world with the lone pairs switched off. In the real world water is bent at 104.5 degrees and ammonia at " +
    '106.7, because lone pairs push the hydrogens down. Switch the lone pairs off and nothing is left pushing, ' +
    'so the shared pairs spread as far apart as they can: water goes straight at 180 degrees and ammonia lies flat ' +
    "at 120. Each of Kabir's readings is printed against the real measurement beside it, and every one of them goes " +
    'the other way.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Lone pairs push: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Lone pairs push: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._dialled = false;
    this._got = {};
    this._won = -1;
    this._world('on');
  }

  /**
   * Only the setup beat resets. The learner carries the dial they turned on the
   * run beat through to the last beat, where the result has to stay on screen;
   * a fresh mount still lands on the real world, because setup enters this beat.
   */
  enter(stage) {
    if (stage !== S_SETUP) return;
    this._got = {};
    this._won = -1;
    this._dialled = false;
    this._world('on');
    this.requestUiUpdate?.();
  }

  /** Build both molecules in the chosen world and let them spread. */
  _world(push) {
    this.mode = push;
    if (push === 'on') this._won = -1;      // the finding belongs to Kabir's world
    this._clouds = KEYS.map((k) => new Cloud(k, { lone: push === 'on' }));
    this._clouds.forEach((m) => m.release());
  }

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._clouds.some((m) => !m.done); }

  onControlChange(id) {
    if (!this._guard(id) || (id !== 'off' && id !== 'on')) return;
    this._dialled = true;
    this._got = {};
    this._world(id);
    this.requestUiUpdate?.();
  }

  pointerDown() {
    if (this.stage === S_SETUP || this._clouds.some((m) => !m.done)) return;
    this._clouds.forEach((m) => { m.retie(); m.release(); });
    this._got = {};
  }

  update(d) {
    for (let i = 0; i < this._clouds.length; i++) {
      const m = this._clouds[i];
      m.advance(d, this.clock);
      if (m.angle > 0 && this._got[i] == null) {
        this._got[i] = m.angle;
        if (this.mode === 'off' && i === 0 && this._won < 0) {
          this._won = this.clock;
          this.celebrate(SLOT[0], CY - 50, 30);
        }
        this.requestUiUpdate?.();
      }
    }
  }

  busy() { return this._clouds.some((m) => !m.done); }

  draw(ctx, c, t) {
    const kabir = this.mode === 'off';
    drawBench(ctx, c, { x0: 24, x1: 656, y: 368 });
    this._clouds.forEach((m, i) => {
      drawMolecule(ctx, c, m, SLOT[i], CY, t, {
        R, tip: 15, core: 21, stand: STAND,
        arc: m.angle > 0 ? (kabir ? c.bad : c.accent) : null,
        arcText: m.angle > 0 ? `${m.angle.toFixed(1)}\u00b0` : null,
        arcPop: m.settledAt,
      });
      pill(ctx, c, `${MOLES[m.key].name} \u00b7 ${MOLES[m.key].formula}`, SLOT[i], 44, { bg: c.labelMuted, size: 15 });
      this._card(ctx, c, i, m);
    });
    drawKabir(ctx, c, 340, 68, 0.44, this._mood(), t);
    this._chips(ctx, c, t);
  }

  _mood() {
    if (this.mode === 'off') return 'proud';
    if (this.stage === S_NAILS) return 'oops';
    return 'think';
  }

  /** The reading, and how it stands against the real measurement. */
  _card(ctx, c, i, m) {
    const x = SLOT[i] - CARD.w / 2;
    const real = REAL[i];
    const got = this._got[i];
    const kabir = this.mode === 'off';
    drawCard(ctx, c, x, CARD.y, CARD.w, CARD.h);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText('H-X-H angle', x + 16, CARD.y + 22);
    // The measured value is only worth printing in Kabir's world, where the
    // reading and the measurement are supposed to disagree. In the real world
    // they are the same number, and printing both put two "real" angles in one
    // card with nothing to say why they differed.
    if (kabir) {
      ctx.textAlign = 'right';
      ctx.fillStyle = c.bad;
      ctx.fillText(`real ${real.toFixed(1)}\u00b0`, x + CARD.w - 16, CARD.y + 22);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = got != null ? (kabir ? c.bad : c.label) : c.labelMuted;
    ctx.font = font(c, 800, 40, true);
    ctx.fillText(got != null ? `${got.toFixed(1)}\u00b0` : '?\u00b0', x + 16, CARD.y + 58);
    ctx.textAlign = 'left';
    ctx.fillStyle = got == null ? c.labelMuted : c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(kabir ? (i === 0 ? 'straight' : 'flat') : MOLES[m.key].shape, x + 16, CARD.y + 94);
    if (got != null) {
      pill(ctx, c, kabir ? 'not real' : 'the real one', x + CARD.w - 14, CARD.y + 94,
        { bg: kabir ? c.bad : c.good, size: 14, align: 'right' });
    }
  }

  _chips(ctx, c, t) {
    const kabir = this.mode === 'off';
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'predict: straight or bent?', 340, CHIP_1, { bg: c.warning, size: 16, ...q });
      pill(ctx, c, 'two lone pairs, pushing', 340, CHIP_2, { bg: c.s5, size: 15 });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, CHIP_1, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this.stage === S_RUN) {
      pill(ctx, c, kabir ? 'lone pairs off: water straight, ammonia flat' : 'lone pairs on: both bent', 340, CHIP_1,
        { bg: kabir ? c.bad : c.good, size: 15 });
      return;
    }
    const at = this._won >= 0 ? this._won : this.age;
    const q = popAt(at, 0);
    if (q) pill(ctx, c, kabir ? 'without the lone pairs: straight' : 'two lone pairs push both down', 340, CHIP_1, { bg: kabir ? c.bad : c.good, size: 15, ...q });
    const q2 = popAt(at, 0.7);
    if (q2) pill(ctx, c, kabir ? 'every real measurement: the other way' : 'count the lone pairs', 340, CHIP_2, { bg: c.warning, size: 15, ...q2 });
  }
}
