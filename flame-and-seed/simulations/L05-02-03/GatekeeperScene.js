/**
 * GatekeeperScene - blk-l05-02-03-s02 (observe). The cell as a box: a dish of
 * outside fluid, the wall across the middle of it with two channels and one
 * pump, and a voltmeter added on two leads. Watch the ions level with the pump
 * off, then find the pump rate that holds them still, then cut the coins, then
 * open the leaks wider and read what the pump costs.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens  - the Lens card: minutes drawn as seconds, a meter added, the two
 *              ions coloured apart.
 *   1 Off   - the pump off: sodium climbs inside, potassium falls, the needle
 *              swings back to zero. Nothing to do but watch.
 *   2 Hold  - the pump on low. Raise it until the ions hold still; that rate is
 *              the discovery, and it is celebrated.
 *   3 Cut   - the coins full, the pump holding. Cut the ATP and time how long
 *              the crowd holds before it runs away.
 *   4 Leak  - back to the holding rate. Raise the leak and the pump has to work
 *              harder, and the cost goes up with it.
 *
 * Canvas: ions crossing the wall, the pump flipping and the needle moving are
 * continuous, so the loop never parks; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt } from '../shared/StoryKit.js';
import {
  L, Gate, Latch, TURN, PUMP_MAX, leader, drawTurnTrack,
  drawBack, drawDish, drawCell, drawCoinPile, drawReadouts,
} from './GatekeeperKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_OFF = 1, S_HOLD = 2, S_CUT = 3, S_LEAK = 4;

/** Each beat opens with the dials the slide's own paragraph asks for. */
const START = [
  { pump: 0, atp: 1, leak: 0.6 },
  { pump: 0, atp: 1, leak: 0.6 },
  { pump: 2, atp: 1, leak: 0.6 },
  { pump: 6, atp: 1, leak: 0.6 },
  { pump: 6, atp: 1, leak: 0.6 },
];

export class GatekeeperScene extends StoryScene {
  static CONTINUOUS = true;   // a living cell never stops: the leak and the pump run for ever
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A cell drawn as a box in a dish, with a wall holding two ion channels and one flipping sodium-potassium pump, ' +
    'and a voltmeter on two leads. With the pump off, sodium climbs inside and potassium falls, and the charge ' +
    'across the wall falls from about minus 0.07 volts to zero. Raise the pump and there is one rate that holds the ' +
    'ions still: ten times more sodium outside than in, thirty times more potassium inside than out, and a third of ' +
    'your food spent. Cut the ATP and the gradient runs away. Raise the leak and the pump must turn faster, costing more.';

  static CONTROLS = [
    // the pump dial is a rate, the same rate the card reads as "ATP spent /s"
    { type: 'slider', id: 'pump', label: 'Pump:', min: 0, max: PUMP_MAX, step: 0.5, value: 0, suffix: ' /s' },
    { type: 'slider', id: 'atp', label: 'ATP supply:', min: 0, max: 100, step: 5, value: 100 },
    // the leak dial is a percentage of the resting leak, so the bar's own % is the unit
    { type: 'slider', id: 'leak', label: 'Channel leak:', min: 20, max: 120, step: 5, value: 60, suffix: '%' },
    { type: 'button', id: 'fill', label: 'Fill the cell again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._g = new Gate();
    this._naL = new Latch();
    this._kL = new Latch();
    this._phL = new Latch(0.3);
    this._stL = new Latch(0.3);
    this._foundAt = -1;      // the holding rate has been found
    this._cutAt = -1;        // the coins were cut
    this._heldFor = 0;       // seconds the crowd held after the cut
    this._heldDone = false;  // ...and that clock has stopped, the crowd is running
    this._holdFrom = 1;      // the gradient the crowd was holding when it was cut
    this._costAt = -1;       // the cost of a leakier cell has been read
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.accent; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 2.5; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x, y); g.lineTo(x + 5, y - 6); g.stroke();
        },
        text: 'minutes drawn as seconds', sub: 'one turn of the pump is really 100' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 10, Math.PI, 0); g.strokeStyle = c.accent; g.lineWidth = 3; g.stroke();
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + 7, y - 5); g.stroke();
        },
        text: 'a voltmeter is added outside', sub: 'a real cell carries no meter' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 6, y, 6, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x + 6, y, 6, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
        },
        text: 'the two ions in two colours', sub: 'real ions have no colour' },
    ];
  }

  enter(stage) {
    const s = START[stage];
    this._g.reset();
    if (s) { this._g.pump = s.pump; this._g.atp = s.atp; this._g.leak = s.leak; }
    this._naL.reset(); this._kL.reset(); this._phL.reset(); this._stL.reset();
    this._foundAt = -1; this._cutAt = -1; this._heldFor = 0; this._heldDone = false;
    this._holdFrom = 1; this._costAt = -1;
  }

  isControlHidden() { return this.stage === S_LENS; }

  getControlValue(id) {
    if (id === 'pump') return this._g.pump;
    if (id === 'atp') return this._g.atp * 100;
    if (id === 'leak') return Math.round(this._g.leak * 100);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const g = this._g;
    if (id === 'pump') g.pump = Number(value);
    else if (id === 'atp') g.atp = Number(value) / 100;
    else if (id === 'leak') g.leak = Number(value) / 100;
    else if (id === 'fill') {
      const s = START[this.stage] || START[1];
      g.reset();
      g.pump = s.pump; g.atp = s.atp; g.leak = s.leak;
      this._cutAt = -1; this._heldFor = 0; this._heldDone = false; this._holdFrom = 1;
      this._foundAt = -1; this._costAt = -1;
      this._naL.reset(); this._kL.reset(); this._phL.reset(); this._stL.reset();
    }
    // a dial the learner just moved deserves a new reading at once
    this._naL.reset(); this._kL.reset(); this._stL.reset();
    this.requestUiUpdate?.();
  }

  /**
   * Has this beat earned a verdict yet? The leak beat opens on the old holding
   * rate, so a crowd that reads "holding" the moment the beat starts is the
   * model sitting still, not the learner having found anything. Nothing is
   * celebrated or costed until the leak is genuinely open.
   */
  _earned() {
    return this.stage === S_HOLD || (this.stage === S_LEAK && this._g.leak > 0.75);
  }

  update(d) {
    const g = this._g;
    g.step(d);
    // the discovery: a rate that holds the crowd still, on the beats that ask
    // for one
    if (this._earned() && g.steady && g.awake && this._foundAt < 0) {
      this._foundAt = 0;
      this.celebrate(L.cellIn.x + L.cellIn.w / 2, 208, 40);
    }
    if (this._foundAt >= 0) this._foundAt += d;
    // beat 3: the coins are cut, so time how long the crowd holds. The clock
    // runs against the measured gradient, not the running total: a tenth of
    // the difference gone is the crowd leaving, and the reading stops there.
    if (this.stage === S_CUT) {
      if (g.atp <= 0.001 && this._cutAt < 0) { this._cutAt = 0; this._holdFrom = g.gradStrength; }
      if (this._cutAt >= 0 && !this._heldDone) {
        if (g.gradStrength > this._holdFrom - 0.1) this._heldFor += d;
        else {
          this._heldDone = true;
          this._naL.reset(); this._kL.reset(); this._phL.reset(); this._stL.reset();
        }
      }
    }
    if (this._cutAt >= 0) this._cutAt += d;
    // beat 4: the cost reading is a verdict on the crowd holding at the new
    // leak, not a timer on the leak dial. Opening the leak wide while the pump
    // is still at the old rate is a crowd losing ground, not a cost.
    if (this.stage === S_LEAK && this._costAt < 0 && this._earned()
        && g.steady && g.onTarget && Math.abs(g.pump - g.holdRate) < 0.5) this._costAt = 0;
    if (this._costAt >= 0) this._costAt += d;
  }

  busy() {
    return (this._cutAt >= 0 && !this._heldDone)
      || (this._costAt >= 0 && this._costAt < 1.4);
  }

  draw(ctx, c, t) {
    const g = this._g;
    const a = this.age;
    drawBack(ctx, c);
    drawDish(ctx, c);
    drawCell(ctx, c, { gate: g, t, glow: g.charge });
    drawCoinPile(ctx, c, g.awake ? g.rate * 1.8 : 0);
    drawReadouts(ctx, c, g, a, { rows: this._rows(c, a) });
    if (this.stage === S_LENS) return;

    const st = this._stL.get(a, () => this._state());
    pill(ctx, c, st, 16, 30, { bg: this._stateCol(st), size: 15, align: 'left' });
    pill(ctx, c, 'outside', 78, 156, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the cell', 330, 156, { bg: c.s4, size: 14 });
    // what the wall is doing, in the lanes the ion crowds leave clear
    pill(ctx, c, 'ATP', 256, 344, { bg: c.warning, size: 14 });
    if (g.awake) {
      leader(ctx, 300, 330, 262, 302, c.accent, 0.7);
      pill(ctx, c, this._phL.get(a, () => (TURN[g.phase] || TURN[0]).chip), 348, 344, { bg: c.accent, size: 14 });
    }
    drawTurnTrack(ctx, c, 296, 392, g.phase, c.s4);
    this._banner(ctx, c, t);
  }

  _rows(c, a) {
    const g = this._g;
    return [
      ['sodium', this._naL.get(a, () => `${g.naRatio.toFixed(1)}\u00d7 out`), c.s1],
      ['potassium', this._kL.get(a, () => `${g.kRatio.toFixed(1)}\u00d7 in`), c.s3],
      ['ATP spent', `${g.coinsPerSec.toFixed(1)} /s`, c.warning],
      ['of your food', `${g.foodPct}%`, c.accent],
    ];
  }

  _state() {
    const g = this._g;
    if (g.pump <= 0.01) return 'pump off';
    if (!g.awake) return 'no coins';
    return g.steady ? 'holding' : 'pumping';
  }

  _stateCol(state) {
    const c = this.colors;
    if (state === 'pump off') return c.bad;
    if (state === 'no coins') return c.labelMuted;
    return state === 'holding' ? c.good : c.s4;
  }

  /** One banner at a time, so two labels can never share the top strip. */
  _banner(ctx, c, t) {
    const g = this._g;
    if (this.stage === S_HOLD && this._foundAt < 0) {
      pill(ctx, c, 'raise the pump', 250, 30, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      return;
    }
    if (this.stage === S_CUT && g.atp > 0.001) {
      pill(ctx, c, 'cut the ATP', 250, 30, { bg: c.warning, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      return;
    }
    if (this.stage === S_LEAK && this._costAt < 0) {
      pill(ctx, c, 'raise the leak', 250, 30, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      return;
    }
    if (this._costAt >= 0) {
      const q = popAt(this._costAt, 0.3);
      if (q) pill(ctx, c, `leakier: ${g.coinsPerSec.toFixed(1)} /s`, 250, 30, { bg: c.warning, size: 14, ...q });
      return;
    }
    if (this.stage === S_CUT && this._heldDone) {
      pill(ctx, c, `held ${this._heldFor.toFixed(1)} s`, 250, 30, { bg: c.good, size: 15 });
      return;
    }
    if (this._foundAt >= 0) {
      const q = popAt(this._foundAt, 0);
      if (q) pill(ctx, c, 'the ions hold still', 250, 30, { bg: c.good, size: 15, ...q });
    }
  }
}
