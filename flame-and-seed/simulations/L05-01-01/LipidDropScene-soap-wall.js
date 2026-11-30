/**
 * LipidDropScene-soap-wall - blk-l05-01-01-s06 (what-if). Kabir's world: soap
 * in the water makes balls and more balls and no bubble at all. Turn the dial
 * and give every molecule a second tail, and the same water builds a wall.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the dial is hidden and the learner must commit: can a one-tailed
 *             molecule make a wall around anything? Kabir's guess is on the bench.
 *   1 run   - the dial appears. One tail per head: a pile of solid balls with
 *             no room inside anything. Two tails: a sheet that closes into a
 *             bubble, water in and water out. A tick marks the answer.
 *   2 nails - both answers stay on screen with the second tail as the whole
 *             difference, and the dial stays live for comparison.
 *
 * Canvas: molecules falling through water, balls packing, a sheet closing into
 * a ring. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, ellipse, alpha, darken, lighten, outBack, drawWall } from '../shared/StoryKit.js';
import { LIP, Drop } from './LipidKit.js';
import { drawTank, drawCounter, tick, cross } from '../L04-03-04/SoapKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const TANK = { x0: 296, y0: 158, x1: 656, y1: 428, surf: 206 };
const BENCH_Y = 428;
const DIAL = { x: 474, y: 76, r: 34 };
const SOAP_N = 28;            // two full micelles
const WALL_N = 36;            // 18 slots: a sheet long enough to close
const NEEDLE_S = 0.45;

export class LipidDropSceneSoapWall extends StoryScene {
  static CONTINUOUS = false;  // comes to rest: every pack is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir tips soap into a tank of water. With one oily tail per head the molecules pack into small solid balls ' +
    'with tails pointing to a centre and nothing inside, so no wall is made. With a second tail on every molecule ' +
    'the same water builds a two-layer sheet that curls into a closed bubble with water inside and water outside. ' +
    'Two tails per head is the whole difference between a ball and a bag.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Tails per head: 1', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Tails per head: 2', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Tip them in' },
  ];

  constructor(container, config) {
    super(container, config);
    this._drop = new Drop(TANK, { seed: 404, s: 0.95 });
    this.mode = 'off';           // read by the host to light the active dial button
    this._dialled = false;
    this._done = false;
    this._won = false;
    this._needle = 1;            // how far the needle has swung
    this._needleFrom = 0;       // where it swung from
    this._needleVal = 0;        // where it is now, 0 = one tail, 1 = two tails
    this._doneAge = -1;
  }

  // -- Beats and controls -----------------------------------------------------------

  enter(stage) {
    this._done = false;
    this._won = false;
    this._doneAge = -1;
    if (stage === S_SETUP) {
      this.mode = 'off';
      this._dialled = false;
      this._needle = this._needleFrom = this._needleVal = 0;
      this._drop.reset();
      this._drop.tip(1, SOAP_N);
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._drop.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this._needleFrom = this._needle;
      this._needle = 0;
      this.mode = id;
      this._dialled = true;
      this._run();
    } else if (id === 'run') {
      this._run();
    }
    this.requestUiUpdate?.();
  }

  _run() {
    this._drop.reset();
    this._done = false;
    this._won = false;
    this._doneAge = -1;
    this._drop.tip(this.mode === 'on' ? 2 : 1, this.mode === 'on' ? WALL_N : SOAP_N);
  }

  // -- Model --------------------------------------------------------------------------

  update(d) {
    if (this._needle < 1) this._needle = Math.min(1, this._needle + d / NEEDLE_S);
    const target = this.mode === 'on' ? 1 : 0;
    this._needleVal = this._needleFrom + (target - this._needleFrom) * outBack(this._needle);
    if (this._doneAge >= 0) this._doneAge += d;
    this._drop.step(d);
    if (this._drop.busy || this._done) return;
    this._done = true;
    this._doneAge = 0;
    if (this.mode === 'on' && this._drop.result === 'bubble' && !this._won) {
      this._won = true;
      this.celebrate(this._drop.mem.cx, this._drop.mem.ringY, 30);
    }
  }

  busy() { return this._drop.busy || this._needle < 1; }

  // -- Draw ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawCounter(ctx, c, BENCH_Y);
    drawTank(ctx, c, TANK);
    this._drop.draw(ctx, c, t);
    if (this._drop.mem.closed) this._bubbleFace(ctx, c);
    drawKabir(ctx, c, 128, BENCH_Y, 0.68, this._mood(), t);
    if (this.stage === S_SETUP) {
      this._drawQuestion(ctx, c);
      const p = popAt(this.age, 1.2);
      if (p) pill(ctx, c, 'soap in the water', 476, 134, { bg: c.labelMuted, size: 15, ...p });
    } else {
      this._drawDial(ctx, c);
      this._drawVerdicts(ctx, c);
      if (this.stage === S_NAILS) pill(ctx, c, 'a cleaning agent, or a skin', 476, 462, { bg: c.s3, size: 15 });
    }
  }

  _mood() {
    if (this.stage === S_SETUP) return 'think';
    return this.mode === 'on' ? 'proud' : 'oops';
  }

  _drawQuestion(ctx, c) {
    const p = popAt(this.age, 0.3);
    if (p) pill(ctx, c, 'can one tail make a wall?', 146, 56, { bg: c.warning, size: 15, ...p });
    const q = popAt(this.age, 0.9);
    if (q) pill(ctx, c, 'Kabir: a ball, not a bag', 146, 112, { bg: c.labelMuted, size: 15, ...q });
  }

  _bubbleFace(ctx, c) {
    const m = this._drop.mem;
    const ink = darken(c.water, 0.72);
    const cy = m.ringY;
    const r = Math.max(6, m.R - 1.7 * LIP.tail * m.s);
    const ey = cy - r * 0.12, er = Math.max(3, r * 0.125);
    for (const s of [-1, 1]) {
      ellipse(ctx, m.cx + s * r * 0.36, ey, er, er * 1.25);
      ctx.fillStyle = ink;
      ctx.fill();
      ellipse(ctx, m.cx + s * r * 0.36 - er * 0.36, ey - er * 0.4, er * 0.3, er * 0.26, -0.5);
      ctx.fillStyle = lighten(c.water, 0.6);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(m.cx, cy + r * 0.16, r * 0.3, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(2.5, r * 0.075);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  /** A real dial: a plate with a needle that swings from one tail to two. */
  _drawDial(ctx, c) {
    const v = this._needleVal;
    ctx.beginPath();
    ctx.arc(DIAL.x + 3, DIAL.y + 5, DIAL.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.r, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
    const nx = DIAL.x + (v - 0.5) * 46;
    const ny = DIAL.y - 8 - (1 - Math.abs(v - 0.5) * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(DIAL.x, DIAL.y + 6);
    ctx.lineTo(nx, ny);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(nx, ny, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y + 6, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.labelMuted;
    ctx.fill();
    const on = this.mode === 'on';
    pill(ctx, c, '1 tail', 368, 76, { bg: on ? darken(c.labelMuted, 0.3) : c.s1, size: 15 });
    pill(ctx, c, '2 tails', 580, 76, { bg: on ? c.s1 : darken(c.labelMuted, 0.3), size: 15 });
    if (!this._dialled && !this._drop.busy) {
      pill(ctx, c, 'turn the dial', DIAL.x, 134, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(this.clock * 5),
      });
    }
  }

  /**
   * Both answers sit in fixed places, so nothing moves and nothing rewords: the
   * dial only changes which line is lit, and a tick marks the true one. The tick
   * and the verdict pill also wait for the dial: on arrival the tank still holds
   * the setup beat's soap, and scoring that state would answer the prediction
   * the slide asked for in writing before the learner has turned anything.
   */
  _drawVerdicts(ctx, c) {
    const on = this.mode === 'on';
    const settled = this._done && this._dialled;
    for (const r of [{ y: 56, text: '1 tail: a solid ball', lit: !on, good: false },
                     { y: 112, text: '2 tails: a bubble', lit: on, good: true }]) {
      const w = pill(ctx, c, r.text, 146, r.y, { bg: r.lit ? c.s1 : darken(c.labelMuted, 0.3), size: 15 });
      if (settled && r.lit) {
        if (r.good) tick(ctx, w.x0 - 18, r.y, 8, c.good);
        else cross(ctx, w.x0 - 18, r.y, 8, c.bad);
      }
    }
    if (!settled) return;
    if (this.stage === S_NAILS) {
      const q = popAt(this._doneAge, 0.2);
      if (q) pill(ctx, c, 'a ball becomes a bag', 146, 210, { bg: c.good, size: 15, ...q });
    } else {
      const p = popAt(this._doneAge, 0.1);
      if (p) pill(ctx, c, 'a wall needs two tails', 146, 210, { bg: c.accent, size: 15, ...p });
    }
  }
}
