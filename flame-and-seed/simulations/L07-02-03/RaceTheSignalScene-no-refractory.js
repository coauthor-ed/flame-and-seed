/**
 * RaceTheSignalScene-no-refractory - blk-l07-02-03-s05 (what-if). Kabir's rule:
 * set the gate lockout to zero. With nothing locked, a spot can refire the
 * moment its neighbour flips, so a wave sets off the spot behind it as well,
 * bounces off the ends, collides, and the cable rings like a struck bell. The
 * sim's muscle downstream seizes. With the lockout restored the same cable
 * carries one clean wave and the muscle lets go.
 *
 * Beats (three STEPs, splitSteps counts 3):
 *   0 setup - the predict question, all controls hidden: what happens when a
 *              wave reaches the end of the cable?
 *   1 run   - the dial appears. OFF: the cable rings, the muscle seizes. ON: one
 *              clean wave, the muscle lets go.
 *   2 nails - the result stays on screen; two takeaway chips pop in.
 *
 * Canvas: a wave running a cable, a muscle clamping and a firing count racing
 * up are all continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Wave, CABLES, drawBench, drawLane, drawMuscleFibre,
  hintPulse, VERDICT_S, CABLE_MM, drawReadout,
} from './SignalKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const LANE = 150;
// Kabir stands at the left of the bench, clear of the cable, which runs from
// LANE_X0 to LANE_X1. The muscle sits below the cable's far end.
const MUSCLE = { x0: 412, x1: 636, y0: 250, y1: 344 };
const MUS_TAG = (MUSCLE.x0 + MUSCLE.x1) / 2;
const ROW = { x: 40, y: 396, w: 600, h: 78 };
const SPEC = CABLES.thin;

export class RaceTheSignalSceneNoRefractory extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir sets the gate lockout to zero and his nerve cable rings. With nothing locked, a wave sets off the spot ' +
    'behind it as well, so waves run both ways, bounce off the ends and collide, and the firing count climbs into ' +
    'the hundreds while the muscle at the far end seizes and will not let go. With the lockout restored to 1.5 ' +
    'milliseconds, one clean wave runs the length of the cable and the muscle makes a single twitch and relaxes.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's lockout: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's lockout: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'go', label: 'Poke the middle' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._w = null;
    this._dialled = false;
    this._ran = false;
    this._fired = 0;
    this._heldFired = 0;
    this._contract = 0;
    this._seized = false;
    this._verdict = null;
    this._verdictAge = -1;
    this._celebrated = false;
  }

  enter(stage) {
    this._dialled = false;
    this._fired = 0;
    this._contract = 0;
    this._seized = false;
    this._verdict = null;
    this._verdictAge = -1;
    this._celebrated = false;
    // The setup beat's chips say the lockout is off, and the readout keys off
    // the same setting, so the beat has to start in the world its own labels
    // describe. Left on 'on', the cards drew the ringing world's answer in
    // green next to red chips saying the lockout was off.
    if (stage === S_SETUP) this.mode = 'off';
    this._make();
  }

  _make() {
    this._w = new Wave({ spec: 'thin', lock: this.mode === 'off' ? 0 : undefined });
  }

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    if (id === 'go' && this.stage === S_NAILS) return false;
    return false;
  }

  isControlDisabled() { return this._goes(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._make();
      this._fired = 0;
      this._contract = 0;
      this._seized = false;
      this._verdict = null;
      this._verdictAge = -1;
      this._celebrated = false;
    } else if (id === 'go') {
      this._ran = true;
      this._w.poke(CABLE_MM / 2);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP || this._goes()) return;
    if (p.y > LANE - 44 && p.y < LANE + 66) { this._ran = true; this._w.poke(CABLE_MM / 2); }
  }

  _goes() { return this._w.settling; }

  update(d) {
    this._w.step(d);
    this._fired = this._w.fires;
    if (!this._w.busy) this._heldFired = this._w.fires;
    if (this._verdictAge >= 0) this._verdictAge += d;

    // the muscle: it answers every wave that reaches it, and in the ringing
    // world it never gets a chance to let go
    const off = this.mode === 'off';
    if (off && this._w.ringing) this._contract = Math.min(1, this._contract + d * 0.9);
    else if (this._w.busy) this._contract = Math.min(0.55, this._contract + d * 2.2);
    else this._contract = Math.max(0, this._contract - d * 1.5);
    if (off && !this._w.busy && this._w.fires > 1) this._seized = true;

    if (this._goes() || this._verdict || !this._ran) return;
    if (this.stage === S_RUN || this.stage === S_NAILS) {
      this._verdict = off ? 'it only rings' : 'one way, then quiet';
      this._verdictAge = 0;
    }
  }

  busy() { return this._goes() || (this._verdictAge >= 0 && this._verdictAge < VERDICT_S); }

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    const off = this.mode === 'off';

    // Kabir, tucked behind the left end of the bench so he never covers the cable
    drawKabir(ctx, c, 58, 152, 0.78, this.stage === S_SETUP ? 'proud' : 'think', t);

    if (this.stage === S_SETUP) {
      pill(ctx, c, 'Kabir sets the lockout to zero', 16, 30, { bg: c.s6, size: 15, align: 'left' });
      pill(ctx, c, 'the lockout is off', 16, 62, { bg: c.s6, size: 14, align: 'left' });
    } else {
      pill(ctx, c, off ? "Kabir's rule: lockout OFF" : 'lockout restored: 1.5 ms', 16, 30,
        { bg: off ? c.s6 : c.s1, size: 15, align: 'left' });
    }

    drawLane(ctx, c, LANE, SPEC, this._w, t, { showName: true, showSpeed: false });

    // the muscle, downstream of the cable's far end, and how it is doing
    const lead = this._w.lead;
    drawMuscleFibre(ctx, c, MUSCLE, {
      contract: this._contract,
      arrived: this._w.reached >= CABLE_MM - 0.3,
      wave: lead && lead.x > CABLE_MM - 1.2 ? (lead.x - (CABLE_MM - 1.2)) / 1.2 : -1,
      mood: this._seized ? 'tired' : this._contract > 0.3 ? 'work' : 'slack',
      seized: this._seized,
    }, t);
    pill(ctx, c, this._seized ? 'the muscle: seized' : 'the muscle', MUS_TAG, MUSCLE.y1 + 18,
      { bg: this._seized ? c.bad : c.labelMuted, size: 14 });

    this._readout(ctx, c, t);

    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: what happens at the end?', 250, 214, { bg: c.warning, size: 15, ...(popAt(this.age, 0.5) || {}) });
      return;
    }
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial, then poke', 250, 214, { bg: c.accent, size: 15, scale: hintPulse(t) });
    }
    if (this._verdict && this.stage !== S_NAILS) {
      pill(ctx, c, this._verdict, 250, 214, { bg: c.good, size: 16, ...(popAt(this._verdictAge, 0.1) || {}) });
      if (this._verdictAge > 0.45 && this._fired > 0) {
        pill(ctx, c, `fired ${this._fired} times`, 250, 250, { bg: off ? c.warning : c.labelMuted, size: 14, ...popAt(this._verdictAge, 0.45) });
      }
    }
    if (this.stage === S_NAILS) this._drawNails(ctx, c, t);
  }

  _readout(ctx, c, t) {
    const off = this.mode === 'off';
    const col = off ? c.bad : c.good;
    // No live number: it would be rewritten every frame in a fixed place. The
    // count is a row of pips that fills during the run, and the total arrives
    // as one chip when the run ends.
    const fired = this._w.busy ? this._fired : this._fired;
    drawReadout(ctx, c, ROW.x, ROW.y, 292, ROW.h, {
      label: 'firings', value: off ? 'no end' : 'one per spot', col, big: 22,
      sub: off ? 'and counting' : 'then quiet',
    });
    // the pips: one per 25 firings, so the row fills as the cable rings
    const px = ROW.x + 30;
    for (let i = 0; i < 10; i++) {
      const on = fired > i * 25;
      ctx.beginPath();
      ctx.arc(px + i * 24, ROW.y + 40, 7, 0, Math.PI * 2);
      if (on) { ctx.fillStyle = col; ctx.fill(); }
      else { ctx.strokeStyle = alpha(col, 0.55); ctx.lineWidth = 2.5; ctx.stroke(); }
    }
    drawReadout(ctx, c, ROW.x + 308, ROW.y, 292, ROW.h, {
      label: 'the muscle', col, big: 24,
      value: this._seized ? 'seized' : this._w.reached >= CABLE_MM - 0.3 ? 'one twitch' : 'waiting',
    });
  }

  _drawNails(ctx, c, t) {
    const off = this.mode === 'off';
    pill(ctx, c, off ? 'no lockout: it can only ring' : 'the lockout makes it one way', 250, 214,
      { bg: off ? c.bad : c.good, size: 16, ...(popAt(this.age, 0.1) || {}) });
    pill(ctx, c, off ? 'it never settles' : 'and then it is quiet', 250, 250,
      { bg: c.labelMuted, size: 14, ...(popAt(this.age, 0.6) || {}) });
    if (!this._celebrated && this.age > 1.2) {
      this._celebrated = true;
      this.celebrate(400, 300);
    }
  }
}

