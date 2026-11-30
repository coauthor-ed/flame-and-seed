/**
 * GatekeeperScene-preview-off - blk-l05-02-03-s05 (what-if). Kabir wants to
 * turn the pumps off and see. In the world where the pumps are off, the
 * sodium that was held outside leaks in, the potassium inside pours out, and
 * the inside's salt rises. Water follows the salt in, the cell swells, and the
 * meter falls to zero: no gradient, no battery.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup  - the cell holding its gradient, and Kabir's question on a chip.
 *              Every control is hidden, so the prediction is committed to first.
 *   1 run    - the "No-pump world" dial. Turning it on levels the ions in a few
 *              seconds and the water follows them in; the meter drops to zero.
 *   2 nails  - the result stays on screen with the takeaway chips, and the dial
 *              stays live so the two worlds can be compared.
 *
 * Canvas: ions running in through the wall, a water level rising and a
 * membrane straining are continuous, so the loop never parks.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt } from '../shared/StoryKit.js';
import {
  L, Gate, Latch, NA_COL, K_COL, drawBack, drawDish, drawCell, drawReadouts, leader,
} from './GatekeeperKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** How far the wall is straining, 0 held, 1 full. */
const STRAIN_MAX = 0.04;

export class GatekeeperScenePreviewOff extends StoryScene {
  static CONTINUOUS = true;   // the wall keeps leaking whatever the dial says
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s what-if: the sodium-potassium pumps turned off. In the real cell the potassium is held thirty times more ' +
    'crowded inside and the meter reads about minus 0.07 volts. With the pumps off the sodium outside leaks in through ' +
    'the channels and the potassium pours out, and inside a few seconds the ions are levelled: the meter reads zero, ' +
    'the salt inside has risen, and the water has followed the salt into the cell, which swells. A gradient is a ' +
    'battery; take the pumps away and there is no battery.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'No-pump world: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'No-pump world: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Start again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';              // the host lights the button whose id matches
    this._dialled = false;
    this._g = new Gate();
    this._naL = new Latch();
    this._kL = new Latch();
    this._wL = new Latch();
    this._stL = new Latch(0.3);
    this._flatAt = -1;
    this._waterAt = -1;
  }

  enter(stage) {
    this._naL.reset(); this._kL.reset(); this._wL.reset(); this._stL.reset();
    if (stage === S_NAILS) return;      // the nails beat keeps the result the learner built
    this._setMode('off');
    this._dialled = false;
    this._g.reset();
    this._g.pump = 6; this._g.atp = 1; this._g.leak = 0.6;
    this._flatAt = -1; this._waterAt = -1;
  }

  _setMode(mode) {
    this.mode = mode;
    // the dial changes the world, not the drawing: OFF is our own cell, ON is
    // the previewed one where every pump in the body is switched off
    this._g.pump = mode === 'on' ? 0 : 6;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }
  getControlValue(id) { return id === 'off' || id === 'on' ? this.mode : undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this._dialled = true;
      this._setMode(id);
      this._g.reset();
      this._g.atp = 1; this._g.leak = 0.6;
      this._flatAt = -1; this._waterAt = -1;
      this._naL.reset(); this._kL.reset(); this._wL.reset(); this._stL.reset();
    } else if (id === 'again') {
      this._g.reset();
      this._g.pump = this.mode === 'on' ? 0 : 6;
      this._g.atp = 1; this._g.leak = 0.6;
      this._flatAt = -1; this._waterAt = -1;
      this._naL.reset(); this._kL.reset(); this._wL.reset(); this._stL.reset();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._g.step(d);
    if (this.mode !== 'on') return;
    if (this._g.flat && this._flatAt < 0) {
      this._flatAt = 0;
      this.celebrate(L.cellIn.x + L.cellIn.w / 2, L.pumpY - 20, 30);
    }
    if (this._flatAt >= 0) this._flatAt += d;
    if (this._waterAt < 0 && this._g.gradStrength < 0.55) this._waterAt = 0;
    if (this._waterAt >= 0) this._waterAt += d;
  }

  busy() { return (this._flatAt >= 0 && this._flatAt < 1.4) || (this._waterAt >= 0 && this._waterAt < 1.4); }

  draw(ctx, c, t) {
    const g = this._g;
    const a = this.age;
    const off = this.mode === 'on';
    drawBack(ctx, c);
    drawDish(ctx, c);
    // the water only matters in the previewed world, and it rises as the salt
    // difference does: with the pump gone, sodium is crowding in from outside,
    // the inside's solute goes up, and the water comes in with it
    const held = g.gradStrength;
    drawCell(ctx, c, {
      gate: g, t, glow: g.charge,
      wob: off ? STRAIN_MAX * (1 - held) : 0,
      water: off ? g.waterLevel : null,
    });
    drawReadouts(ctx, c, g, a, { rows: this._rows(c, a) });
    pill(ctx, c, 'outside', 78, 156, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the cell', 330, 156, { bg: c.s4, size: 14 });
    pill(ctx, c, this._stL.get(a, () => (off ? 'no-pump world' : 'our world')), 16, 30,
      { bg: off ? c.flame : c.good, size: 15, align: 'left' });
    this._banner(ctx, c, t, a, off, held);
  }

  _rows(c, a) {
    const g = this._g;
    return [
      ['sodium', this._naL.get(a, () => `${g.naRatio.toFixed(1)}\u00d7 out`), c[NA_COL]],
      ['potassium', this._kL.get(a, () => `${g.kRatio.toFixed(1)}\u00d7 in`), c[K_COL]],
      ['cell volume', this._wL.get(a, () => `${g.swellPct}%`), c.water],
      ['the pump', g.awake ? `${g.coinsPerSec.toFixed(1)} /s` : 'off', c.accent],
    ];
  }

  _banner(ctx, c, t, a, off, held) {
    if (this.stage === S_SETUP) {
      const p = popAt(a, 0.5);
      if (p) pill(ctx, c, 'where does the water go?', 300, 30, { bg: c.warning, size: 15, ...p });
      return;
    }
    if (!off) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 300, 30, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      } else {
        pill(ctx, c, 'our cell: the gradient holds', 300, 30, { bg: c.good, size: 15 });
      }
      return;
    }
    // the previewed world: one idea at a time in the top strip, so two chips
    // never share it. Each one returns, so the next replaces it rather than
    // landing on top of it.
    if (this._flatAt >= 0) {
      const r = popAt(this._flatAt, 0.3);
      if (r) pill(ctx, c, 'no gradient, no battery', 300, 30, { bg: c.good, size: 15, ...r });
      if (this.stage === S_NAILS) this._takeaways(ctx, c);
      return;
    }
    // the salt is coming in, and the water comes in with it: the chip and its
    // leader are the same moment, so they arrive together
    if (held < 0.55) {
      const q = popAt(a, 1.2);
      if (q) leader(ctx, 240, 46, 254, 200, c.water, 0.6);
      if (q) pill(ctx, c, 'the water follows the salt in', 300, 30, { bg: c.water, size: 14, ...q });
      return;
    }
    const p = popAt(a, 0.3);
    if (p) pill(ctx, c, 'ions levelling', 300, 30, { bg: c.warning, size: 15, ...p });
  }

  /** The two takeaways, chained by measured width so they never overlap. */
  _takeaways(ctx, c) {
    const chips = [
      { text: 'a pump is what holds the salt out', bg: c.accent, at: 1.4 },
      { text: 'the leak is the point', bg: c.s3, at: 2.2 },
    ];
    let x = 36;
    for (const ch of chips) {
      const s = popAt(this._flatAt, ch.at);
      if (!s) continue;
      x += pill(ctx, c, ch.text, x, 484, { bg: ch.bg, size: 14, align: 'left', ...s }).w + 8;
    }
  }
}
