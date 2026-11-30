/**
 * RestingVoltageScene-no-pump - blk-l07-02-01-s05 (what-if). Kabir's world
 * with the sodium-potassium pumps taken out. The gradients fade, the voltage
 * drifts to zero, and the cable has nothing stored to spend. His sim-hand does
 * not flinch over the diya, because the hand was never the point.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup  - the charged cell on the bench, Kabir's hand over the diya, and
 *              the question on a chip. Every control is hidden, so the
 *              prediction is committed to before the dial appears.
 *   1 run    - the "no-pump world" dial. ON removes the pumps and the needle
 *              walks to zero over a few seconds; the cable's stored charge goes
 *              with it. The result is what the real cell does, and the scene
 *              says so.
 *   2 nails  - the flat reading stays up, the ATP coins show that nothing is
 *              being spent at all, and the takeaway chips pop in. The dial
 *              stays live.
 *
 * Canvas: the needle walking to zero, the ions levelling and the stored charge
 * fading out of the cable are continuous; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawClockIcon, drawWall, drawShelf } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Rest, BENCH, CONC, DRAIN_GAIN, drawNeuron, drawMV,
  drawDiya, drawHand, drawCoin, Latch,
} from './RestingKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** The resting cell the dial starts from: 24 potassium channels, one sodium. */
const CELL = { p: 4, k: 24, na: 1 };
const DRAIN_MAX = 22;       // s: the drain is given a limit, not left to drift
const POP_S = 3.4;   // s: long enough for the last nail to pop in before the loop parks

export class RestingVoltageSceneNoPump extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s what-if: the sodium-potassium pumps taken out of a nerve cell. With the pumps on, the voltmeter reads ' +
    'about minus 70 millivolts and the long cable holds that charge. With the pumps removed, potassium drifts out ' +
    'and sodium drifts in, the gradients fade over minutes to hours, and the needle walks to zero: the battery is ' +
    'flat and there is nothing stored along the cable to send. His hand does not flinch over the diya. A nerve ' +
    'spends a large share of its own ATP keeping this battery charged, at rest and after every wave.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'No-pump world: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'No-pump world: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Drain it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._r = new Rest(CELL.p, CELL.k, CELL.na, CONC);
    this._mvL = new Latch(0.5);
    this._drainT = 0;
    this._flatAt = -1;
  }

  _setWorld(mode) {
    this.mode = mode;
    this._drainT = 0;
    this._flatAt = -1;
    if (mode === 'on') {
      this._r.reset(0, CELL.k, CELL.na, DRAIN_GAIN);
      this._r.on = true;
    } else {
      this._r.reset(CELL.p, CELL.k, CELL.na, CONC);
      this._r.on = true;
    }
    this._mvL.reset();
    this.requestUiUpdate?.();
  }

  enter(stage) {
    this._mvL.reset();
    if (stage === S_NAILS && this.mode === 'on') return;   // the nails keep what was found
    this._dialled = false;
    this._setWorld('off');
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }
  getControlValue(id) { return id === 'off' || id === 'on' ? this.mode : undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this._dialled = true;
      this._setWorld(id);
    } else if (id === 'again') {
      this._dialled = true;
      this._setWorld(this.mode);
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const r = this._r;
    // the pop-in clock runs whatever the model is doing, or the chips that
    // follow the verdict would never arrive
    if (this._flatAt >= 0) this._flatAt = Math.min(this._flatAt + d, POP_S);
    if (!r.on) return;
    this._drainT += d;
    r.step(d);
    // the resolve moment: the battery is flat
    if (this.mode === 'on' && r.flat && this._flatAt < 0) {
      this._flatAt = 0;
      this.celebrate(BENCH.meter.x + BENCH.meter.w / 2, BENCH.meter.y + 60, 28);
      this.requestUiUpdate?.();
    }
    // the off world settles and then genuinely rests; the on world is given a limit
    if (this.mode === 'off' && this._drainT > 1.2 && r.settled) r.on = false;
    if (this.mode === 'on' && (r.flat || this._drainT > DRAIN_MAX)) r.on = false;
  }

  busy() { return this._r.on || (this._flatAt >= 0 && this._flatAt < POP_S); }

  draw(ctx, c, t) {
    const r = this._r, a = this.age, on = this.mode === 'on';
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 670, BENCH.shelf);
    drawNeuron(ctx, c, { t, L: BENCH, lit: Math.max(0, -r.v) / 90 });
    drawKabir(ctx, c, BENCH.kabir.x, BENCH.kabir.y, BENCH.kabir.s, on ? 'proud' : 'think', t);
    pill(ctx, c, 'Kabir', 158, 62, { bg: c.s8, size: 15 });
    drawDiya(ctx, c, BENCH.diya.x, BENCH.diya.y, t);
    drawHand(ctx, c, BENCH.hand.x, BENCH.hand.y, { flinch: false });
    const mv = this._mvL.get(a, () => r.v);
    drawMV(ctx, c, BENCH.meter, mv, { text: `${mv.toFixed(0)} mV`, flat: r.flat, leads: false });
    this._coins(ctx, c, on, a);
    pill(ctx, c, this._state(), 16, 30, { bg: this._stateCol(c), size: 15, align: 'left' });
    this._banner(ctx, c, t, a);
  }

  /** The ATP the pump spends every second to hold the charge: six coins. */
  _coins(ctx, c, on, a) {
    const p = popAt(a, this.stage === S_NAILS ? 0.1 : 0.6);
    if (!p) return;
    const n = 6;
    for (let i = 0; i < n; i++) {
      // no pump, no turn, nothing spent: the whole point of the what-if
      const spent = !on;
      const x = BENCH.coins.x + i * 24;
      if (spent) {
        drawCoin(ctx, c, x, BENCH.coins.y, 10, true);
      } else {
        drawCoin(ctx, c, x, BENCH.coins.y, 10, true);
        ctx.globalAlpha = 0.35;
        drawCoin(ctx, c, x, BENCH.coins.y, 10, false);
        ctx.globalAlpha = 1;
      }
    }
    pill(ctx, c, on ? 'ATP: nothing spent' : 'ATP: spent to hold this', BENCH.coins.x + 96, BENCH.coins.y - 26,
      { bg: on ? c.waste : c.warning, size: 14, ...p });
  }

  _state() {
    if (this.stage === S_SETUP) return 'pumps on';
    if (this.mode === 'off') return 'our cell: charged';
    return this._flatAt >= 0 ? 'flat' : 'draining';
  }
  _stateCol(c) {
    if (this.stage === S_SETUP) return c.s4;
    if (this.mode === 'off') return c.good;
    return this._flatAt >= 0 ? c.warning : c.accent;
  }

  _banner(ctx, c, t, a) {
    if (this.stage === S_SETUP) {
      const p = popAt(a, 0.4);
      if (p) pill(ctx, c, 'predict: the voltage, and how fast?', 400, 44, { bg: c.warning, size: 15, ...p });
      pill(ctx, c, 'his hand does not flinch', BENCH.hand.x, BENCH.hand.y - 40,
        { bg: c.labelMuted, size: 14, scale: 1 + 0.04 * Math.sin(t * 5) });
      return;
    }
    if (this.mode === 'off') {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 400, 44, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      pill(ctx, c, 'our cell: -70 mV, held', 400, 44, { bg: c.good, size: 15 });
      return;
    }
    if (this._flatAt < 0) {
      pill(ctx, c, 'leaking, both ways', 400, 44, { bg: c.warning, size: 15 });
      const q = popAt(this._drainT, 0.8);
      if (q) {
        const box = pill(ctx, c, 'minutes to hours, as seconds', 420, 74, { bg: c.labelMuted, size: 14, ...q });
        drawClockIcon(ctx, c, box.x0 - 16, 74, t);
      }
      return;
    }
    const p = popAt(this._flatAt, 0.25);
    pill(ctx, c, 'battery flat', 400, 44, { bg: c.warning, size: 16, ...p });
    const q = popAt(this._flatAt, 0.7);
    if (q) pill(ctx, c, 'nothing stored to spend', 400, 74, { bg: c.bad, size: 15, ...q });
    const s = popAt(this._flatAt, 1.1);
    if (s) pill(ctx, c, 'this is what really happens', 400, 104, { bg: c.good, size: 14, ...s });
    if (this.stage === S_NAILS) this._takeaways(ctx, c);
  }

  /** The two takeaways of the nails beat, chained by measured width. */
  _takeaways(ctx, c) {
    const chips = [
      { text: 'a battery, kept charged', bg: c.accent, at: 1.5 },
      { text: 'nerves spend a lot of ATP', bg: c.s4, at: 2.2 },
    ];
    let x = 206;
    for (const ch of chips) {
      const s = popAt(this._flatAt, ch.at);
      if (!s) continue;
      x += pill(ctx, c, ch.text, x, 200, { bg: ch.bg, size: 14, align: 'left', ...s }).w + 8;
    }
  }
}
