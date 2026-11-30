/**
 * BookScene - blk-l06-06-06-s02 (observe). Ajji's cookbook goes on the bench
 * beside a live seed, a boiled seed and a flame. Put the same five questions to
 * each one, one at a time, and read the five answers off the Ledger page.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - the tape is drawn a hundred million times life size; a "reads
 *              it" tick means the sample acted on its own instructions; all
 *              four samples get the same five questions, flame included.
 *   1 Cookbook - run it. It carries, in exact order, and waits for a cook.
 *   2 Live seed - run it. It carries, reads with machines of its own, builds,
 *              copies, and throws a switch when a signal arrives.
 *   3 Boiled seed - the same tape, letter for letter, and nothing works.
 *   4 Flame - the control. It burns beautifully and carries none.
 *
 * Canvas: the probe has to be watched working - a reader gripping a tape, beads
 * chaining up, a second tape appearing, a lever throwing - and that is motion,
 * not a picture. Labels are chips and the five row names; the why stays in the
 * slide markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt } from '../shared/StoryKit.js';
import {
  Ledger, LAY, SAMPLES, LIVE, READ_ROW, RUN_LEAD, STEP_S, PROBE_R, colCx, sampleOptions,
  drawLedger, drawBench, drawProbe, probeStage, drawBadge, drawBot, drawTape,
} from './BookKit.js';

const S_LENS = 0, S_BOOK = 1, S_SEED = 2, S_BOILED = 3, S_FLAME = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BOOK, dwellMs: null }],
  [{ idx: S_SEED, dwellMs: null }],
  [{ idx: S_BOILED, dwellMs: null }],
  [{ idx: S_FLAME, dwellMs: null }],
];
/** Each read-and-run beat brings its own sample to the bench. */
const BEAT_SAMPLE = { [S_BOOK]: 0, [S_SEED]: 1, [S_BOILED]: 2, [S_FLAME]: 3 };

export class BookScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Four samples on a bench - a cookbook, a live seed, a boiled seed and a flame - and a notebook page with five '
    + 'questions down the side: carries information, reads it unaided, builds from it, copies it, responds. Pick a '
    + 'sample and run it, and a probe works through the five while the cells fill in. The cookbook carries its '
    + 'instructions in exact order and then does nothing with them; a printer makes the copy, not the book. The live '
    + 'seed is the only sample that ticks all five: it carries a tape, reads it with machines built from the tape, '
    + 'builds every protein, copies the tape page by page, and throws a switch when a signal arrives. The boiled seed '
    + 'has the very same tape, letter for letter, but the heat has unfolded its readers, so it carries one tick and no '
    + 'more. The flame carries none of the five.';

  static CONTROLS = [
    { type: 'select', id: 'sample', label: 'Sample:', options: sampleOptions() },
    { type: 'button', id: 'run', label: 'Run the sample' },
  ];

  constructor(container, config) {
    super(container, config);
    this._led = new Ledger();
    this._cheered = false;
  }

  // -- the Lens, three rows, one fact each -------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => drawTape(g, c, x, y, 13, 1, 0, { col: c.s1 }),
        text: 'tape: drawn a hundred million times',
        sub: 'one copy in one cell is about 2 m long',
      },
      {
        icon: (g, x, y) => drawBot(g, c, x, y, 12, 0, { work: 1, grip: 1 }),
        text: 'a reads-it tick means: acted alone',
        sub: 'no cook, nothing from outside',
      },
      {
        icon: (g, x, y) => {
          drawBadge(g, c, x - 12, y, true, 0.78);
          drawBadge(g, c, x + 12, y, false, 0.78);
        },
        text: 'same five, all four samples',
        sub: 'the flame is asked too',
      },
    ];
  }

  // -- beats ---------------------------------------------------------------------

  enter(stage) {
    const k = BEAT_SAMPLE[stage];
    if (k != null) this._led.pick(SAMPLES[k].id);
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._led.active; }
  getControlValue(id) { return id === 'sample' ? SAMPLES[this._led.sel].id : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sample') {
      if (this._led.pick(value)) this._led.t = 0;
    } else if (id === 'run') {
      this._led.run();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._led.active) return;
    for (let k = 0; k < LAY.slots.length; k++) {
      if (Math.abs(p.x - LAY.slots[k]) < 66 && p.y > LAY.ground - 130 && p.y < LAY.nameY + 16) {
        this._led.pick(SAMPLES[k].id);
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- the run --------------------------------------------------------------------

  update(d) {
    const ev = this._led.step(d);
    if (ev === 'end' && this._led.complete && !this._cheered) {
      this._cheered = true;
      this.celebrate(colCx(LIVE), LAY.rowY[READ_ROW], 40);
      this.celebrate(LAY.slots[LIVE], LAY.ground - 40, 26);
    }
  }

  busy() { return this._led.active; }

  // -- the frame --------------------------------------------------------------------

  draw(ctx, c, t) {
    const led = this._led;
    drawBench(ctx, c, led, { sel: led.sel, t });
    if (led.active && led.q >= 0) {
      probeStage(ctx, c, LAY.slots[led.sel], LAY.probeY, PROBE_R);
      drawProbe(ctx, c, LAY.slots[led.sel], LAY.probeY, PROBE_R, led.q,
        SAMPLES[led.sel].id, (led.t - RUN_LEAD - led.q * STEP_S) / STEP_S, t);
    }
    drawLedger(ctx, c, led, { sel: led.sel, q: led.active ? led.q : -1, pop: led.popAge });
    if (this.stage === S_LENS) return;

    pill(ctx, c, 'the four samples', 30, LAY.headY, { bg: c.s8, size: 14, align: 'left' });

    if (led.complete) {
      const p = popAt(this.age, 0.2);
      if (p) {
        pill(ctx, c, 'reads unaided: live seed only', LAY.centre, LAY.headY, { bg: c.good, size: 15, ...p });
      }
    } else if (!led.active && !led.ran(led.sel)) {
      pill(ctx, c, 'tap it, then run it', LAY.centre, LAY.headY, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }
}
