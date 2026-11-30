/**
 * RutherfordBoxScene-slider - blk-l01-03-02-s06 (what-if). Slide the positive
 * charge of the target from a soft spread-out cloud to a tiny hard core and
 * watch what the aimed particle does: forward wobbles grow into big
 * deflections, and only at the very end of the dial does anything come back.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the model is all spread out; the predict question and a place to
 *             plant a guess on the dial. Controls hidden.
 *   1 run   - the dial. Every move re-fires the stream; the card says whether
 *             the aimed particle came back. Nothing comes back until the charge
 *             is almost all in the core.
 *   2 nails - the dial at the hard end, the bounce on the ring, and the two
 *             takeaways: a hard, tiny core; the atom has a centre.
 *
 * Canvas: the target tightening, the stream bending, one particle turning
 * round. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt } from '../shared/StoryKit.js';
import {
  AIM, RING_R, Beam, traceOne, drawBox, drawGun, drawTarget, drawRing, drawPlay, drawRecord,
  drawBeamCone, drawDialV,
} from './RutherfordKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const DIAL = { x: 566, y0: 312, y1: 430 };
const STREAM_N = 20;

export class RutherfordBoxSceneSlider extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = true;      // the learner drags the dial itself
  static ARIA_LABEL =
    'The positive charge of the target slid from a soft spread-out cloud to a tiny hard core. As it concentrates, the ' +
    'particles that pass near the middle are thrown further and further off line. Nothing comes back until almost all ' +
    'of the charge is in the core, and from about 95% of the charge in the core onward the particle aimed dead centre ' +
    'is turned right round.';

  static CONTROLS = [
    { type: 'slider', id: 'conc', label: 'Charge in the core:', min: 0, max: 100, step: 1, value: 0, suffix: '%' },
    { type: 'button', id: 'again', label: 'Fire the stream again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._beam = new Beam(0);
    this._k = 0;
    this._dialled = false;
    this._wantFire = false;
    this._guess = null;
    this._drag = false;
    this._bounced = false;   // has the setting now on the dial sent one back?
    this._firstBounce = this._findBounce();
  }

  /** The smallest concentration at which the aimed particle is turned round. */
  _findBounce() {
    for (let i = 1; i <= 100; i++) if (traceOne(i / 100, 0, { keep: false }).back) return i / 100;
    return 1;
  }

  enter(stage) {
    this._beam.reset();
    this._bounced = false;
    this._wantFire = false;
    this._dialled = stage === S_NAILS;
    this._k = stage === S_SETUP ? 0 : stage === S_RUN ? 0.35 : 1;
    this._beam.setConc(this._k);
    this._fire();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  // The dial is never disabled: a learner dragging it must be able to land on
  // 0 or 100, and the extreme is always the last value of the drag. A move
  // during a stream redraws the target at once and queues the next stream for
  // the moment the current one lands (update), instead of being dropped.
  isControlDisabled(id) { return id === 'again' && this._beam.busy; }
  getControlValue(id) { return id === 'conc' ? Math.round(this._k * 100) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'conc') this._setK(Number(value) / 100);
    else if (id === 'again') this._wantFire = true;
    this.requestUiUpdate?.();
  }

  /** Only the learner turning the dial, which is what marks the dial as used. */
  _setK(k) {
    this._k = Math.max(0, Math.min(1, Number.isFinite(k) ? k : 0));
    this._beam.setConc(this._k);
    this._bounced = false;    // a new setting asks the question again
    this._dialled = true;
    this._wantFire = true;
    if (!this._beam.busy) this._fire();
  }

  _fire() {
    if (this._beam.busy) return;
    this._wantFire = false;
    this._beam.fireStream(STREAM_N, { aimedSlot: 5 });
  }

  pointerDown(p) {
    if (this.stage === S_SETUP) { this._guessAt(p); return; }
    if (Math.abs(p.x - DIAL.x) < 40 && p.y > DIAL.y0 - 30 && p.y < DIAL.y1 + 30) this._drag = true;
    this._dialAt(p);
  }

  pointerMove(p) {
    if (!this._drag) return false;
    this._dialAt(p);
    return false;
  }

  pointerUp(p) {
    if (this._drag) this._dialAt(p);
    this._drag = false;
  }

  _dialAt(p) {
    this._setK((p.y - DIAL.y0) / (DIAL.y1 - DIAL.y0));
  }

  _guessAt(p) {
    if (Math.abs(p.x - DIAL.x) > 46 || p.y < DIAL.y0 - 30 || p.y > DIAL.y1 + 30) return;
    this._guess = Math.max(0, Math.min(1, (p.y - DIAL.y0) / (DIAL.y1 - DIAL.y0)));
    this.requestUiUpdate?.();
  }

  update(d) {
    const end = this._beam.step(d);
    if (this._wantFire && !this._beam.busy) this._fire();
    if (end === 'stream' && this._beam.play.parts[5]?.tr?.back && !this._bounced) {
      this._bounced = true;
      this.celebrate(AIM.x - RING_R + 20, AIM.y, 34);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._beam.busy; }

  draw(ctx, c, t) {
    const beam = this._beam;
    // A reading only counts while it belongs to the setting now on the dial: a
    // stream fired before the last drag step is on its way out, not the answer.
    const fresh = beam.play != null && Math.abs(beam.play.conc - this._k) < 0.005;
    const back = fresh ? (beam.play.parts[5]?.tr?.back ?? false) : false;
    const pending = !fresh;
    drawBox(ctx, c, t);
    drawBeamCone(ctx, c, beam.busy ? 1 : 0.3);
    drawRing(ctx, c, beam.tally.bins);
    drawTarget(ctx, c, AIM.x, AIM.y, AIM.R, this._k, t, { glow: beam.busy ? 1 : 0.8 });
    drawPlay(ctx, c, beam);
    drawGun(ctx, c, t, beam.busy ? 0.5 : 0, beam.busy ? 0.5 : 0);
    drawRecord(ctx, c, [{ name: 'aimed centre', fired: 1, back: back ? 1 : 0, pips: 0, pending }], { title: 'the aimed one' });
    drawDialV(ctx, c, DIAL.x, DIAL.y0, DIAL.y1, this._k, { guess: this._guess, t });
    this._drawChips(ctx, c, t, back, pending);
  }

  _drawChips(ctx, c, t, back, pending) {
    const bx = 246, by = 476;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    const kPct = `${Math.round(this._k * 100)}%`;
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, 'predict: where does the first one bounce back?', bx, by, { bg: c.warning, size: 15, ...q });
      pill(ctx, c, this._guess == null ? 'tap to guess' : `guess: ${Math.round(this._guess * 100)}%`, 566, 470,
        { bg: this._guess == null ? c.accent : c.accent, size: 14, ...(this._guess == null ? pulse : {}) });
      return;
    }
    pill(ctx, c, `core: ${kPct}`, 566, 470, { bg: c.labelMuted, size: 14 });
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.3), q2 = popAt(this.age, 0.9);
      if (q) pill(ctx, c, 'a hard, tiny core', bx - 100, by, { bg: c.warning, size: 15, ...q });
      if (q2) pill(ctx, c, 'the atom has a centre', bx + 110, by, { bg: c.good, size: 15, ...q2 });
      return;
    }
    if (this._beam.busy) {
      pill(ctx, c, 'firing', bx, by, { bg: c.accent, size: 15 });
      return;
    }
    if (this._bounced) {
      const q = popAt(this.age, 0.2);
      if (q) pill(ctx, c, 'one came back', bx, by, { bg: c.good, size: 16, ...q });
      return;
    }
    if (this._dialled) {
      if (pending) {
        pill(ctx, c, 'firing', bx, by, { bg: c.accent, size: 15 });
        return;
      }
      pill(ctx, c, back ? 'coming back' : 'still going through', bx, by, { bg: back ? c.warning : c.labelMuted, size: 15 });
      return;
    }
    pill(ctx, c, 'turn the dial', bx, by, { bg: c.accent, size: 15, ...pulse });
  }
}
