/**
 * BuildTheReflexScene-no-transmitter - blk-l07-02-04-s05 (what-if). Kabir's
 * world: the vesicles at the tip are empty, so the wave reaches the tip,
 * calcium enters and the vesicles fuse and spill nothing. The receptors across
 * the gap stay shut, no wave starts in the motor neuron, and the hand stays on
 * the diya - while the pain still reaches the brain, because the sensory branch
 * carries it up on synapses the sim has left working.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the real circuit, hand on the diya; the prediction is forced:
 *             "the wave arrives at the tip; does the muscle move?"
 *   1 run   - the dial. OFF: the real reflex, hand off the flame in 30 ms.
 *             ON: the vesicles are empty, the gap goes silent, the hand stays.
 *   2 nails - the result on screen with the takeaway chips; the dial stays live.
 *
 * Canvas: the wave, the fusing vesicles and the muscle are motion; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, mix, darken, lighten } from '../shared/StoryKit.js';
import {
  Arc, Synapse, drawArc, drawStopwatch,
  colNeuron, colMotor, colGap, colWave,
  PULL_MS, FEEL_MS,
} from './ReflexKit.js';

const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: STEP_SETUP, dwellMs: null }],
  [{ idx: STEP_RUN, dwellMs: null }],
  [{ idx: STEP_NAILS, dwellMs: null }],
];

const CARD = { x: 452, y: 44, w: 212, h: 214 };
const INSET = { x: 452, y: 276, w: 212, h: 152 };

export class BuildTheReflexSceneNoTransmitter extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The reflex arc, with a dial for the vesicles at the nerve tip. Off, the tip is full: the wave arrives, ' +
    'neurotransmitter crosses the gap, the muscle fires and the hand is off the flame thirty milliseconds after ' +
    'the touch. On, the vesicles are empty: the wave reaches the tip and the vesicles fuse and spill nothing, the ' +
    'receptors across the gap stay shut, no wave starts in the motor neuron and the hand stays on the diya. The ' +
    'pain still reaches the brain a moment later, because the sensory branch to the brain has its own synapses, ' +
    'which this model leaves working. The gap needs a molecule to cross it. A wave cannot.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Empty vesicles: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Empty vesicles: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Touch the diya again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';               // the host highlights the button whose id === mode
    this._syn = new Synapse();
    // The circuit is placed at construction, and again on every enter(), so the
    // setup beat is never a bare arm and spine: the learner is asked to predict
    // what a wave arriving at the tip will do, so the tip has to be on screen.
    this._arc = new Arc().place('sensory').place('motor');
    this._dialled = false;
    this._doneAge = -1;
  }

  enter(stage) {
    this._doneAge = -1;
    this._dialled = false;
    if (stage === STEP_NAILS) this.mode = 'on';
    this._arc.place('sensory').place('motor');
    this._syn.reset('none').fire();
    // The setup beat forces the prediction, so nothing runs there. The nails beat
    // is reached straight from a fresh mount too, so it replays the run itself
    // and the result is on screen with the chips.
    if (stage === STEP_NAILS) this._run();
    this.requestUiUpdate?.();
  }

  /** Reset the circuit to the dial's world and play the run from the touch. */
  _run() {
    this._arc.reset({ empty: this.mode === 'on' });
    this._arc.place('sensory').place('motor');
    this._arc.fire();
    this._arc.addBranch();
    this._syn.reset('none').fire();
    this._doneAge = -1;
  }

  isControlHidden() { return this.stage === STEP_SETUP; }
  isControlDisabled() { return this._arc.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._run();
    } else if (id === 'run') {
      this._run();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._arc.step(d);
    this._syn.step(d);
    if (this._arc.pulled && this._doneAge < 0) this._doneAge = 0;
    if (this._doneAge >= 0) this._doneAge += d;
  }

  busy() {
    if (this._arc.busy || this._syn.busy) return true;
    if (this._doneAge >= 0 && this._doneAge < 1.6) return true;
    return false;
  }

  draw(ctx, c, t) {
    const on = this.mode === 'on';
    drawArc(ctx, c, t, this._arc);
    this._drawInset(ctx, c, t, on);
    drawStopwatch(ctx, c, {
      x: CARD.x, y: CARD.y, w: CARD.w, h: CARD.h,
      pullMs: on ? null : this._arc.pullMs, feelMs: this._arc.feelMs,
      running: this._arc.running, hand: Math.min(1, this._arc.t / 2.2),
    });
    pill(ctx, c, on ? "Kabir's world" : 'our world', 16, 30, {
      bg: on ? c.flame : c.good, size: 15, align: 'left',
    });
    this._drawStatus(ctx, c, t, on);
  }

  /**
   * One status row along the bottom, chained by measured width, so the beat's
   * own words never crowd each other or the apparatus above.
   */
  _drawStatus(ctx, c, t, on) {
    const st = this.stage;
    let x = 24;
    const y = 500;
    const put = (text, bg, q) => {
      const b = pill(ctx, c, text, x, y, { bg, size: 15, align: 'left', ...(q ?? {}) });
      x = b.x0 + b.w + 10;
    };
    if (st === STEP_SETUP) {
      const q = popAt(this.age, 0.5);
      if (q) put('the wave arrives at the tip', c.labelMuted, q);
      const q2 = popAt(this.age, 1.0);
      if (q2) put('predict: does the muscle move?', c.warning, q2);
      return;
    }
    if (st === STEP_NAILS) {
      const a = this.age;
      const q = popAt(a, 0.3);
      if (q) put('the gap needs a molecule', colGap(c), q);
      const q2 = popAt(a, 0.9);
      if (q2) put('not the wave', c.labelMuted, q2);
      const q3 = popAt(a, 1.5);
      if (q3) put('chemistry, not electricity', c.warning, q3);
      return;
    }
    if (this._arc.running) {
      put('the wave is running', colWave(c));
    } else if (on && this._arc.gapDone) {
      const q = popAt(this._arc.feelAge, 0.3);
      put('the hand stays on the diya', c.bad, q);
      if (this._arc.felt) put(`the brain still reports it: ${FEEL_MS} ms`, c.warning, q);
    } else if (on) {
      put('empty vesicles: the gap goes quiet', c.labelMuted);
    } else if (this._arc.pulled) {
      const q = popAt(this._arc.pullAge, 0.3);
      put(`hand off the flame: ${PULL_MS} ms`, c.good, q);
    } else {
      put('touch the diya', c.accent, { scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (st === STEP_RUN && !this._dialled) {
      put('turn the dial, then run', c.accent, { scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    // what the gap itself is doing, under the inset
    if (on && this._syn.stuckAt) pill(ctx, c, 'nothing crossed', 558, 486, { bg: c.bad, size: 14 });
    else if (!on && this._syn.passed) pill(ctx, c, 'the next wave starts', 558, 486, { bg: c.good, size: 14 });
  }

  /**
   * A small look at the gap itself, so the learner can see the receptors stay
   * shut. Drawn from the same Synapse model as the other two scenes.
   */
  _drawInset(ctx, c, t, on) {
    const I = INSET;
    const s2 = this._syn;
    const p = { x: I.x + 14, y: I.y + 16, w: I.w - 28, h: I.h - 24 };
    rr(ctx, p.x + 3, p.y + 4, p.w, p.h, 11);
    ctx.fillStyle = darken(c.bgDeep, 0.22);
    ctx.fill();
    rr(ctx, p.x, p.y, p.w, p.h, 11);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4);
    ctx.fill();
    pill(ctx, c, 'at the gap', p.x + p.w / 2, p.y - 16, { bg: colGap(c), size: 14 });
    const cy = p.y + p.h / 2;
    const bx = p.x + 52;
    // the sending end, its wall of vesicles, the cleft, and the far wall
    ctx.beginPath();
    ctx.arc(bx, cy, 38, 0, Math.PI * 2);
    ctx.fillStyle = colNeuron(c);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, cy, 34, 0, Math.PI * 2);
    ctx.fillStyle = darken(colNeuron(c), 0.2);
    ctx.fill();
    const fused = s2.seg('fuse');
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + 0.4;
      const vx = bx + Math.cos(a) * 18;
      const vy = cy + Math.sin(a) * 18 * (1 + fused * fused * 0.5);
      ctx.beginPath();
      ctx.arc(vx, vy, 8, 0, Math.PI * 2);
      ctx.fillStyle = on ? mix(c.bgSurface, colGap(c), 0.32) : colGap(c);
      ctx.fill();
      if (!on) {
        for (let d = 0; d < 3; d++) {
          const da = d * 2.1 + k;
          ctx.beginPath();
          ctx.arc(vx + Math.cos(da) * 3.2, vy + Math.sin(da) * 3.2, 2, 0, Math.PI * 2);
          ctx.fillStyle = colWave(c);
          ctx.fill();
        }
      }
    }
    const wx = bx + 40, px = p.x + p.w - 30;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(wx, cy - 44);
    ctx.lineTo(wx, cy + 44);
    ctx.strokeStyle = alpha(c.label, 0.3);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.stroke();
    ctx.restore();
    rr(ctx, px - 8, cy - 48, 16, 96, 8);
    ctx.fillStyle = colMotor(c);
    ctx.fill();
    const open = on ? 0 : s2.seg('open');
    for (let k = 0; k < 3; k++) {
      const ry = cy - 28 + k * 28;
      ctx.save();
      ctx.translate(px - 8, ry);
      ctx.rotate(-open * 0.9);
      rr(ctx, 0, -11, 13, 22, 5);
      ctx.fillStyle = darken(colMotor(c), 0.3);
      ctx.fill();
      rr(ctx, 0, -14, 13, 22, 5);
      ctx.fillStyle = open > 0.5 ? lighten(colMotor(c), 0.2) : colMotor(c);
      ctx.fill();
      ctx.restore();
    }
    if (!on && s2.seg('cross') > 0) {
      const u = Math.min(1, s2.seg('cross') * 1.4);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        beadOf(ctx, c, wx + (px - wx) * u, cy + Math.sin(a) * 16 * (1 - u), 5, colGap(c));
      }
    }
    pill(ctx, c, on ? 'vesicles: empty' : 'vesicles: full', p.x + p.w / 2, p.y + p.h + 26, {
      bg: on ? c.flame : c.labelMuted, size: 14,
    });
  }
}

/** A small filled dot with a cushion: the kit's bead, for the inset's molecules. */
function beadOf(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.22, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
}
