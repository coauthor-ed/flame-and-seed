/**
 * CalvinLollipopScene-no-freeze - blk-l05-10-03-s05 (what-if). The same run
 * with a different pot. Drained into boiling alcohol the enzymes unfold, the
 * wheel stops where it stood, and the paper shows only what had the label at
 * that second, in the order the label got there. Drained into cold water the
 * enzymes keep working while the sample is prepared, so by the time it is on
 * the paper the label is everywhere: every spot dark, the order gone.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir's rig, the wheel still turning, the paper blank; the
 *              learner commits to a prediction before the dial appears.
 *   1 run   - the dial: which pot the algae are drained into. The run plays.
 *   2 nails - the result stays up; a good experiment stops time.
 *
 * Canvas: the wheel turning or stopping, the pour and the paper coming up dark
 * are motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, drawCard, mix } from '../shared/StoryKit.js';
import {
  LAY, SPOTS, TIMES, N_SPOTS, Trace, drawLab, drawSun, drawFlask, drawBeaker, drawSyringe,
  drawStrip, paperOf, inkOf,
} from './CalvinKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
/** A wider paper and a verdict card: this scene is one comparison, so both earn their room. */
const PAPER = { x: 300, y: 100, w: 100, h: 300 };
const SPOT_Y = [140, 196, 252, 308, 364];
const SPOT_X = 350;
const NAME_X = 412;
const CARD = { x: 506, y: 100, w: 158, h: 300 };
/** The same sample second in both worlds, so only the pot differs. */
const AT = 5;

export class CalvinLollipopSceneNoFreeze extends StoryScene {
  static CONTINUOUS = true;        // the wheel under the light turns from the first beat, and the what-if is watching it stop; a parked loop would show it frozen in mid-turn
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The same labelled run, two pots. Dial off: the algae are drained into boiling alcohol, the enzymes unfold, ' +
    'the wheel stops where it stood, and the paper shows only the two compounds that had the label at five ' +
    'seconds, in the order the label reached them. Dial on: the sample goes into cold water, the enzymes keep ' +
    'working while it is prepared, and the label has spread through everything on the wheel and beyond: all five ' +
    'spots equally dark, a smear past the bottom, and the order lost. A good experiment stops time.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Cold water: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Cold water: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Take the sample' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._tr = new Trace();
    this._dialled = false;
    this._foundAge = -1;
  }

  enter(stage) {
    this.mode = 'off';
    this._dialled = stage !== S_RUN;
    this._foundAge = -1;
    // The nails beat opens on the good run, the one the slide says returns the
    // order; the dial stays live so the other can be put back.
    this._tr = stage === S_NAILS
      ? new Trace({ injected: true, spots: 2, frozen: 1, still: true, fixed: AT, sec: AT })
      : new Trace({ injected: true, fixed: AT, sec: AT });
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'run' && this._tr.phase !== 'idle'; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._tr = new Trace({ injected: true, hold: id === 'on', still: this.stage === S_NAILS, fixed: AT, sec: AT });
      this._foundAge = -1;
    } else if (id === 'run') {
      this._tr.take(this.mode === 'on');
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._tr.step(d);
    if (this._foundAge >= 0) this._foundAge += d;
    if (this._foundAge < 0 && this.mode === 'off' && this._tr.phase === 'idle' && this._tr.taken > 0) {
      this._foundAge = 0;
      this.celebrate(SPOT_X, 250, 30);
    }
  }

  busy() {
    const tr = this._tr;
    if (tr.phase !== 'idle') return true;
    if (tr.easing) return true;                  // the wheel coasting to a halt
    if (this._foundAge >= 0 && this._foundAge < 1.4) return true;
    return false;
  }

  draw(ctx, c, t) {
    const tr = this._tr;
    const on = this.mode === 'on';
    drawLab(ctx, c, t, { lights: tr.lights });
    drawSun(ctx, c, t, tr.lights);
    drawFlask(ctx, c, t, {
      angle: tr.angle, lit: tr.dark, coins: Math.round(tr.coins * 6), lights: tr.lights,
    });
    drawSyringe(ctx, c, t, { injected: true });
    drawBeaker(ctx, c, t, { boiling: !on, full: tr.taken ? 1 : 0.25, algae: tr.taken, frozen: tr.frozen > 0.5 });
    drawStrip(ctx, c, t, { dark: tr.dark, front: tr.front, smear: tr.smear, box: PAPER, spotY: SPOT_Y, spotX: SPOT_X });
    this._drawNames(ctx, c, t);
    this._drawCard(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  // -- pieces -----------------------------------------------------------------------

  _drawNames(ctx, c, t) {
    const lost = this.mode === 'on';
    for (let i = 0; i < N_SPOTS; i++) {
      if (this._tr.dark[i] < 0.5) continue;
      const y = SPOT_Y[i];
      ctx.beginPath();
      ctx.arc(NAME_X - 12, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = mix(paperOf(c), inkOf(c), 0.75);
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(SPOTS[i].name, NAME_X, y);
      if (lost) {
        // order gone: the names survive, but they no longer say when
        ctx.beginPath();
        ctx.moveTo(NAME_X - 20, y);
        ctx.lineTo(NAME_X + 82, y);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }

  _drawCard(ctx, c, t) {
    const on = this.mode === 'on';
    const done = this._tr.taken > 0 && this._tr.phase === 'idle';
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'the paper', CARD.x + CARD.w / 2, CARD.y + 22, { bg: c.labelMuted, size: 14 });
    if (this.stage === S_SETUP) return;          // nothing to read yet: the learner predicts
    if (!done) {
      const q = popAt(this.age, 0.2);
      const msg = on ? 'they keep going' : 'enzymes unfold';
      if (q) pill(ctx, c, msg, CARD.x + CARD.w / 2, CARD.y + 96, { bg: on ? c.warning : c.accent, size: 14, ...q });
      return;
    }
    if (on) {
      pill(ctx, c, 'every spot dark', CARD.x + CARD.w / 2, CARD.y + 66, { bg: c.warning, size: 14 });
      pill(ctx, c, 'order is lost', CARD.x + CARD.w / 2, CARD.y + 106, { bg: c.bad, size: 15 });
      pill(ctx, c, 'and beyond', CARD.x + CARD.w / 2, CARD.y + 146, { bg: c.labelMuted, size: 14 });
      const q = popAt(this.age, 0.9);
      if (q) pill(ctx, c, 'nothing learned', CARD.x + CARD.w / 2, CARD.y + 186, { bg: c.bad, size: 14, ...q });
      return;
    }
    pill(ctx, c, 'order returns', CARD.x + CARD.w / 2, CARD.y + 66, { bg: c.good, size: 15 });
    for (let i = 0; i < N_SPOTS; i++) {
      const y = CARD.y + 108 + i * 34;
      const got = this._tr.dark[i] > 0.5;
      pill(ctx, c, `${TIMES[i]} s`, CARD.x + 44, y, { bg: got ? c.accent : c.labelMuted, size: 14 });
      ctx.beginPath();
      ctx.arc(CARD.x + 122, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = got ? c.good : mix(c.bgSurface, c.labelMuted, 0.3);
      ctx.fill();
      if (got) {
        ctx.beginPath();
        ctx.moveTo(CARD.x + 118, y);
        ctx.lineTo(CARD.x + 121, y + 4);
        ctx.lineTo(CARD.x + 127, y - 4);
        ctx.strokeStyle = c.bgDeep;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
  }

  _drawChips(ctx, c, t) {
    const on = this.mode === 'on';
    const tr = this._tr;
    const done = tr.taken > 0 && tr.phase === 'idle';
    pill(ctx, c, 'labelled CO2 in', 16, LAY.top, { bg: c.s4, size: 15, align: 'left' });
    const pot = done ? (on ? 'in the pot: running' : 'in the pot: frozen') : (on ? 'cold water' : 'boiling alcohol');
    pill(ctx, c, pot, 247, LAY.chipY, { bg: on ? c.water : c.warning, size: 14 });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'the wheel is still turning', 500, 440, { bg: c.labelMuted, size: 14 });
      const p = popAt(this.age, 0.7);
      if (p) pill(ctx, c, 'predict: what does the paper show?', 500, 476, { bg: c.accent, size: 15, ...p });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then sample', 664, 452, {
        bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
      });
      return;
    }
    if (!done) {
      const pouring = tr.phase !== 'idle';
      pill(ctx, c, pouring ? 'draining the algae' : 'now take the sample', 664, 452, {
        bg: c.accent, size: 15, align: 'right', scale: pouring ? 1 : 1 + 0.05 * Math.sin(t * 5),
      });
      return;
    }
    pill(ctx, c, `sampled at ${AT} s`, 664, 28, { bg: c.labelMuted, size: 14, align: 'right' });
    if (this.stage === S_NAILS) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'a good experiment stops time', 664, 414, { bg: c.good, size: 15, align: 'right', ...p });
      const q = popAt(this.age, 1.4);
      if (q) pill(ctx, c, on ? 'enzymes unfold in boiling alcohol' : 'frozen where it stood', 664, 452, {
        bg: c.s5, size: 15, align: 'right', ...q,
      });
      return;
    }
    pill(ctx, c, on ? 'nothing learned: order lost' : 'the paper reads in order', 664, 452, {
      bg: on ? c.warning : c.good, size: 15, align: 'right',
    });
  }
}
