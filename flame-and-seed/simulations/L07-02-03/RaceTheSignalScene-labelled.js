/**
 * RaceTheSignalScene-labelled - blk-l07-02-03-s03 (explain). The same four
 * cables, one paragraph at a time, with the part that paragraph names picked
 * out: the lockout that makes the wave one way, the thickness that makes it
 * fast, the sleeve with gaps that makes it jump. The one live control is the
 * lockout dial, so the learner can set the direction back and forth while the
 * same cable is on screen.
 *
 * Beats (splitSteps counts 4):
 *   0 Direction - poke the middle and watch: two waves, one each way, and
 *                  neither can turn back, because the spot behind is locked.
 *   1 Speed     - the flip's reach, drawn as a fading band behind the front, is
 *                  longer on a thick cable, so its neighbours fire sooner.
 *   2 Sleeve    - the wrap with a bare gap every 2 mm: the covered stretch
 *                  cannot fire, and the flip crosses it as a fading nudge.
 *   3 Nails     - the two takeaway chips, one way and ten times faster.
 *
 * Canvas: a wave running a cable is continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, rr, drawCard, leader, sparkle } from '../shared/StoryKit.js';
import {
  Wave, CABLES, drawBench, drawLane, drawReadout, drawRecordRow, hintPulse,
  LOCKOUT_MS, CABLE_MM, LANE_X0, LANE_X1, VERDICT_S, N_SPOT,
  mmX, spotX, isGap, SLEEVE_RUNS, ARROW_R, ARROW_L, drawPadlock,
} from './SignalKit.js';

const S_DIR = 0, S_FAST = 1, S_WRAP = 2, S_NAILS = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_DIR, dwellMs: null }],
  [{ idx: S_FAST, dwellMs: null }],
  [{ idx: S_WRAP, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const LANE = 168;
const CARD = { x: 40, w: 600, h: 58 };
const CHIPS = 350;   // the takeaway chips sit here, above the readouts

export class RaceTheSignalSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One nerve cable at a time, with the part each paragraph names picked out. Poke the middle and two waves run, ' +
    'one each way, and neither turns back, because each spot is locked for 1.5 milliseconds after it fires. On a ' +
    'thick cable the flip carries 3.2 millimetres before it fades, four times the reach of a thin cable, so the ' +
    'thick cable runs at 25 metres per second against the thin one at 5. Under a myelin sleeve the covered stretch ' +
    'cannot fire at all: the flip crosses it as a fading nudge and refires at full strength at each bare gap, so a ' +
    'cable a hundredth of a millimetre thick runs at 50 metres per second.';

  static CONTROLS = [
    { type: 'select', id: 'lock', label: 'Gate lockout:', options: [
      { value: 'none', label: '0 ms (none)' },
      { value: 'some', label: '1.5 ms' },
    ] },
    { type: 'button', id: 'poke', label: 'Poke the middle' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lock = 'some';
    this._w = null;
    this._verdict = null;
    this._verdictAge = -1;
    this._log = [];
    this._shown = 0;
    this._shownAt = 0;
    this._cheered = false;
    this._ran = false;
  }

  enter(stage) {
    this._verdict = null;
    this._verdictAge = -1;
    this._shown = 0;
    this._cheered = false;
    this._ran = false;
    this._lock = 'some';
    this._make();
  }

  _make() {
    const st = this.stage;
    const spec = st === S_FAST ? 'thick' : st === S_WRAP || st === S_NAILS ? 'sleeved' : 'thin';
    this._w = new Wave({ spec, lock: this._lock === 'none' ? 0 : LOCKOUT_MS });
  }

  isControlHidden() { return false; }

  getControlValue(id) { return id === 'lock' ? this._lock : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'lock') {
      this._lock = value;
      this._make();
    } else if (id === 'poke') {
      this._ran = true;
      this._w.poke(CABLE_MM / 2);
      this._verdict = null;
      this._verdictAge = -1;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._goes()) return;
    if (p.y > LANE - 44 && p.y < LANE + 66) {
      this._ran = true;
      this._w.poke(CABLE_MM / 2);
      this._verdict = null;
      this._verdictAge = -1;
    }
  }

  _goes() { return this._w.settling; }

  update(d) {
    this._w.step(d);
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._goes() || this._verdict || !this._ran) return;
    if (this.stage === S_DIR) {
      this._verdict = this._lock === 'none' ? 'both ways' : 'one way only';
      this._verdictAge = 0;
    }
  }

  busy() { return this._goes() || (this._verdictAge >= 0 && this._verdictAge < VERDICT_S); }

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    const st = this.stage;
    const w = this._w;
    const spec = CABLES[w.spec.id];

    pill(ctx, c, TITLES[st], 16, 30, { bg: c.labelMuted, size: 15, align: 'left' });
    if (st === S_NAILS) this._drawNails(ctx, c, t);
    drawLane(ctx, c, LANE, spec, w, t, { showName: true, showSpeed: false });

    if (st === S_DIR) this._dir(ctx, c, t, w);
    else if (st === S_FAST) this._fast(ctx, c, t, w);
    else if (st === S_WRAP) this._wrap(ctx, c, t, w);

    if (st !== S_NAILS && !this._goes() && !this._verdict) {
      pill(ctx, c, 'poke the middle', 340, 268, { bg: c.accent, size: 15, scale: hintPulse(t) });
    }
  }

  // -- beat 0: direction ---------------------------------------------------------

  _dir(ctx, c, t, w) {
    // the locked spot behind the front, picked out with a padlock
    let behind = -1;
    for (let i = 0; i < N_SPOT; i++) if (w.lockT[i] > 0.1) behind = i;
    const lead = w.lead;
    if (behind >= 0 && lead && this._lock !== 'none') {
      const x = spotX(behind);
      drawPadlock(ctx, c, x, LANE - 46, 0.7, true, t);
      pill(ctx, c, 'locked 1.5 ms', x, LANE - 76, { bg: c.s6, size: 14 });
      leader(ctx, x, LANE - 60, x, LANE + 4, c.s6, 0.85);
    }
    // the two fronts, named
    if (w.fronts.length >= 2) {
      for (const f of w.fronts) {
        const x = mmX(f.x);
        const col = f.dir > 0 ? c.s1 : c.s2;
        pill(ctx, c, f.dir > 0 ? ARROW_R : ARROW_L, x, LANE + 54, { bg: col, size: 15 });
      }
    }
    this._readout(ctx, c, {
      left: { label: 'the lockout', value: this._lock === 'none' ? '0 ms' : '1.5 ms', col: this._lock === 'none' ? c.s6 : c.s1 },
      right: { label: 'the wave', value: this._verdict ?? '?', col: this._verdict ? c.good : c.accent },
    });
    if (this._verdict) {
      const q = popAt(this._verdictAge, 0.1);
      if (q) {
        pill(ctx, c, this._verdict, 340, CHIPS, { bg: c.good, size: 16, ...q });
        pill(ctx, c, this._lock === 'none' ? 'and back again' : 'and it cannot turn back', 340, CHIPS + 34,
          { bg: this._lock === 'none' ? c.warning : c.s6, size: 14, ...popAt(this._verdictAge, 0.5) });
      }
    }
  }

  // -- beat 1: speed -------------------------------------------------------------

  _fast(ctx, c, t, w) {
    // the flip's reach: a fading band behind the front, longer on a thick cable
    const lead = w.lead;
    if (lead) {
      const x0 = mmX(lead.x - w.spec.lam), x1 = mmX(lead.x);
      ctx.save();
      rr(ctx, LANE_X0, LANE - 26, LANE_X1 - LANE_X0, 20, 10);
      ctx.clip();
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, mix(c.bgDeep, c.s1, 0));
      g.addColorStop(1, mix(c.bgDeep, c.s1, 0.55));
      ctx.fillStyle = g;
      ctx.fillRect(x0, LANE - 26, x1 - x0, 20);
      ctx.restore();
      pill(ctx, c, `the flip carries ${w.spec.lam} mm`, (x0 + x1) / 2, LANE - 38, { bg: c.s1, size: 14 });
    }
    // the pair is a comparison, not a pass and a fail: the thin cable is not
    // wrong, it is thinner, so it gets the "less" mark and not a cross
    drawRecordRow(ctx, c, CARD.x, 300, 292, { text: 'thin, bare', value: '0.8 mm', col: c.s1, mark: 'less' });
    drawRecordRow(ctx, c, CARD.x + 308, 300, 292, { text: 'thick, bare', value: '3.2 mm', col: c.s2 });
    this._readout(ctx, c, {
      left: { label: 'thin, bare', value: '5 m/s', col: c.s1 },
      right: { label: 'thick, bare', value: '25 m/s', col: c.s2 },
    });
    pill(ctx, c, 'carries further, fires sooner', 340, 358, { bg: c.good, size: 15 });
    pill(ctx, c, 'a 1 mm nerve, like the squid', 340, 392, { bg: c.labelMuted, size: 14 });
  }

  // -- beat 2: the sleeve -------------------------------------------------------

  _wrap(ctx, c, t, w) {
    // the covered stretch cannot fire: name it, and name a gap
    const [a, b] = SLEEVE_RUNS[0];
    const midX = (spotX(a) + spotX(b)) / 2;
    pill(ctx, c, 'covered: cannot fire', midX + 40, LANE - 96, { bg: c.s6, size: 14 });
    leader(ctx, midX + 40, LANE - 82, midX, LANE - 16, c.s6, 0.85);
    const gx = spotX(0);
    pill(ctx, c, 'bare gap', gx + 66, LANE + 62, { bg: c.s1, size: 14 });
    leader(ctx, gx + 66, LANE + 50, gx, LANE + 22, c.s1, 0.85);
    // a gap that fires, blazing
    for (let i = 0; i < N_SPOT; i++) {
      if (isGap(i) && w.gate[i] > 0.4) sparkle(ctx, spotX(i), LANE + 8, 11, c.s2);
    }
    this._readout(ctx, c, {
      left: { label: 'sleeved, thin', value: '50 m/s', col: c.s2 },
      right: { label: 'the wave appears', value: 'at the gaps', col: c.good },
    });
    pill(ctx, c, 'it jumps from gap to gap', 340, 358, { bg: c.good, size: 15 });
    pill(ctx, c, 'a hundredth of a mm, 50 m/s', 340, 392, { bg: c.labelMuted, size: 14 });
  }

  // -- beat 3: the takeaway -----------------------------------------------------

  _drawNails(ctx, c, t) {
    drawCard(ctx, c, 60, 300, 560, 148);
    pill(ctx, c, 'the lockout makes it one way', 340, 340, { bg: c.s1, size: 17, ...(popAt(this.age, 0.1) || {}) });
    pill(ctx, c, 'the sleeve makes it jump', 340, 382, { bg: c.s2, size: 17, ...(popAt(this.age, 0.6) || {}) });
    pill(ctx, c, 'ten times faster than the same cable bare', 340, 422, { bg: c.good, size: 15, ...(popAt(this.age, 1.1) || {}) });
    if (this.age > 1.4 && !this._cheered) { this._cheered = true; this.celebrate(340, 300); }
  }

  // -- shared readout row -------------------------------------------------------

  _readout(ctx, c, o) {
    const y = 424;
    drawReadout(ctx, c, CARD.x, y, 292, 78, { label: o.left.label, value: o.left.value, col: o.left.col, big: 24 });
    drawReadout(ctx, c, CARD.x + 308, y, 292, 78, { label: o.right.label, value: o.right.value, col: o.right.col, big: 24 });
  }
}

const TITLES = {
  [S_DIR]: 'direction first',
  [S_FAST]: 'speed: thick carries further',
  [S_WRAP]: 'insulation: a sleeve with gaps',
  [S_NAILS]: 'what this nails',
};
