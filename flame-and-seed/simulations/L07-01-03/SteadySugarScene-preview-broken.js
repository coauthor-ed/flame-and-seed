/**
 * SteadySugarScene-preview-broken - blk-l07-01-03-s05 (what-if). The preview of
 * tomorrow's duel: the same morning of blood glucose played three ways, with
 * the two-sided control intact, with the insulin never made, and with the
 * insulin made but the cell walls blind to it. Two different faults, one
 * sign.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - the morning in the band, and Kabir's question: which sign do
 *              both faults share? Every control is hidden until the learner has
 *              committed to a prediction.
 *   1 run   - the dial: leave it intact, or break the control at the gland, or
 *              at the cell wall. The line climbs out of the band and the fault
 *              is marked where it is. Held for tomorrow.
 *   2 nails  - both faults side by side, with their peaks: the same sign,
 *              two causes.
 *
 * Canvas: the line climbing out of the band, and a hormone arriving at a cell
 * wall that will not answer it, are the whole point, so they are drawn.
 * Chips only, no sentences.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Day, drawChart, drawTargetCell, drawPancreas, drawCluster, drawTravel,
  drawBench, crossMark, tickMark, clamp01,
} from './SteadySugarKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
/** How much of the morning each run plays, in hours. */
const TO_HOUR = 10.5;
const BENCH = { x: 24, y: 210, w: 632, h: 240 };

const CHART = { x: 64, y: 40, w: 580, h: 130 };
const PANC = { x: 176, y: 318 };
const CELL = { x: 468, y: 312, r: 50 };
const FAULTS = {
  intact: { name: 'intact', col: 's3' },
  noinsulin: { name: 'no insulin', col: 's5' },
  blind: { name: 'blind walls', col: 's4' },
};

export class SteadySugarScenePreviewBroken extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives no Lens card for this slide
  static ARIA_LABEL =
    'A preview of the morning played three ways. With both sides of the control working, the line after breakfast ' +
    'rises to about 120 and comes back into the band of 70 to 140. Take the insulin away and the same breakfast ' +
    'takes the line to about 170. Make the insulin but leave the cell walls blind to it and the line still climbs, ' +
    'to about 150. The same sign, two different causes: the hormone is missing, or the receptor is. Held for the ' +
    'next lesson.';

  static CONTROLS = [
    { type: 'button', id: 'intact', label: 'Control: intact', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'noinsulin', label: 'Break 1: no insulin', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'blind', label: 'Break 2: blind walls', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._day = new Day();
    this.mode = 'intact';
    this._dialled = false;
    this._seen = { intact: false, noinsulin: false, blind: false };
    this._foundAge = -1;
    this._peak = { intact: 0, noinsulin: 0, blind: 0 };
  }

  enter(stage) {
    // Nothing runs until the learner turns the dial (S4.1), so every beat mounts
    // still. The two faults' peaks are worked out once, here, for the nails beat.
    this._day.reset(0, { brk: 'none', auto: true });
    this._peak.intact = this._simulate('intact');
    this._peak.noinsulin = this._simulate('noinsulin');
    this._peak.blind = this._simulate('blind');
    if (stage === S_NAILS && this._seen.noinsulin && this._seen.blind) this._foundAge = 0;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._day.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (!FAULTS[id]) return;
    this._dialled = true;
    this._play(id);
    this.requestUiUpdate?.();
  }

  _play(id) {
    this.mode = id;
    this._seen[id] = true;
    this._day.reset(0, { brk: id, auto: true });
    this._day.run(TO_HOUR);
  }

  /** The same morning, worked out off screen: the peak each fault reaches. */
  _simulate(brk) {
    const d = new Day();
    d.reset(0, { brk, auto: true });
    d.run(TO_HOUR);
    let n = 0;
    while (d.busy && n < 4000) { d.step(1 / 60); n++; }
    return Math.round(d.high);
  }

  update(d) {
    if (this._foundAge >= 0) this._foundAge += d;
    this._day.step(d);
    if (this._foundAge === 0 && this._seen.noinsulin && this._seen.blind) {
      this._foundAge = 0.001;
      this.celebrate(340, 320, 28);
    }
  }

  busy() { return this._day.busy; }

  // -- drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    const d = this._day;
    drawWall(ctx, c);
    drawBench(ctx, c, BENCH.x, BENCH.y, BENCH.w, BENCH.h, c.s4);
    const head = this._head();
    if (head) pill(ctx, c, head, 22, 22, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, this._state(), 658, 22, { bg: this._stateCol(c), size: 15, align: 'right' });
    drawChart(ctx, c, { x: CHART.x, y: CHART.y, w: CHART.w, h: CHART.h, day: d, g: d.g, part: 0 });
    if (this.stage === S_NAILS) this._twoFaults(ctx, c, t);
    else this._body(ctx, c, t);
    this._foot(ctx, c, t);
  }

  _head() {
    return ['the morning, played', 'turn the dial: break it', 'one sign, two causes'][this.stage] || '';
  }

  _state() {
    const d = this._day;
    if (this.stage === S_NAILS) return 'the same sign';
    if (d.running) return 'the morning runs';
    if (!d.done) return 'in the band';
    if (d.inBand) return 'back in the band';
    return `${d.offBy} too high`;
  }

  _stateCol(c) {
    const d = this._day;
    if (this.stage === S_NAILS) return c.warning;
    if (d.running) return c.accent;
    if (!d.done || d.inBand) return c.good;
    return c.bad;
  }

  /** The gland, one cell, and the hormone travelling between them. */
  _body(ctx, c, t) {
    const d = this._day;
    const brk = d.brk;
    const spots = drawPancreas(ctx, c, PANC.x, PANC.y, 0.95, { t, insulin: d.B, glucagon: 0 });
    drawCluster(ctx, c, spots.top.x, spots.top.y, 15, { amount: d.B, col: c.s5, t });
    pill(ctx, c, 'the pancreas', PANC.x, 396, { bg: c.labelMuted, size: 14 });
    // noinsulin: the wall is fine, but there is nothing to land on it. blind:
    // the hormone arrives, sits on the receptor, and nothing opens.
    const bound = brk === 'blind' ? 0.9 : brk === 'noinsulin' ? 0 : clamp01(d.B * 1.2);
    const carriers = brk === 'none' ? clamp01(d.B * 1.2) : 0;
    drawTargetCell(ctx, c, CELL.x, CELL.y, CELL.r, {
      col: c.s4, t, hormone: c.s5, bound, carriers,
      inside: 0.3, mood: brk === 'none' ? 'happy' : 'oops',
    });
    pill(ctx, c, 'a muscle cell', CELL.x, 396, { bg: c.labelMuted, size: 14 });
    if (brk !== 'noinsulin') {
      const u = clamp01(d.runT / 3.4);
      for (let i = 0; i < 3; i++) {
        const uu = clamp01((u - i * 0.16) / 0.5);
        if (uu <= 0) continue;
        drawTravel(ctx, c, spots.top.x, spots.top.y, CELL.x - CELL.r + 6, CELL.y + 14, uu, c.s5, 8, brk === 'blind' ? 46 : 16);
      }
    }
    if (d.done) {
      if (brk === 'noinsulin') {
        crossMark(ctx, spots.top.x, spots.top.y, 24, c.bad);
        pill(ctx, c, 'no insulin made', PANC.x, 426, { bg: c.bad, size: 15 });
      } else if (brk === 'blind') {
        crossMark(ctx, CELL.x + CELL.r - 6, CELL.y - 6, 20, c.bad);
        pill(ctx, c, 'the walls ignore it', CELL.x, 426, { bg: c.bad, size: 15 });
      } else {
        const g = pill(ctx, c, 'nothing is broken', 322, 426, { bg: c.good, size: 15 });
        tickMark(ctx, g.x0 - 17, 426, 8, c.good);
      }
    }
    if (this.stage === S_SETUP) drawKabir(ctx, c, 94, 492, 0.52, 'think', t);
  }

  /** The nails beat: the two faults, the one sign. */
  _twoFaults(ctx, c, t) {
    const cards = [
      { x: 40, brk: 'noinsulin', cause: 'the gland makes none' },
      { x: 364, brk: 'blind', cause: 'the walls ignore it' },
    ];
    for (const card of cards) {
      drawCard(ctx, c, card.x, 236, 276, 186, 0.97);
      pill(ctx, c, FAULTS[card.brk].name, card.x + 138, 264, { bg: c[FAULTS[card.brk].col], size: 15 });
      if (card.brk === 'noinsulin') {
        const spots = drawPancreas(ctx, c, card.x + 138, 322, 0.46, { t, insulin: 0, glucagon: 0 });
        crossMark(ctx, spots.top.x, spots.top.y, 13, c.bad);
      } else {
        drawTargetCell(ctx, c, card.x + 138, 320, 32, {
          col: c.s4, t, hormone: c.s5, bound: 0, carriers: 0, inside: 0.65, mood: 'oops',
        });
        crossMark(ctx, card.x + 138 + 28, 316, 12, c.bad);
      }
      pill(ctx, c, card.cause, card.x + 138, 372, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, `sugar high: ${this._peak[card.brk]}`, card.x + 138, 402, { bg: c.bad, size: 15 });
    }
    pill(ctx, c, 'one sign', 340, 224, { bg: c.bad, size: 15 });
    pill(ctx, c, 'two causes', 340, 456, { bg: c.warning, size: 15 });
    pill(ctx, c, 'held for tomorrow', 340, 488, { bg: c.s5, size: 15 });
    if (this._foundAge >= 0) {
      const q = popAt(this._foundAge, 0.1);
      if (q) pill(ctx, c, 'same sugar, two faults', 340, 200, { bg: c.good, size: 15, ...q });
    }
  }

  /** The beat's own call to action. */
  _foot(ctx, c, t) {
    const d = this._day;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: same sign?', 388, 234, { bg: c.warning, size: 15 });
      pill(ctx, c, 'two ways to break it', 388, 458, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (this.stage === S_RUN) {
      pill(ctx, c, 'held for tomorrow', 340, 490, { bg: c.s5, size: 15 });
      if (!this._dialled && !d.running) {
        pill(ctx, c, 'turn the dial, then it runs', 340, 462, {
          bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
        });
      }
    }
  }
}
