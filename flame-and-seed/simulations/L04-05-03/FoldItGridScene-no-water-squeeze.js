/**
 * FoldItGridScene-no-water-squeeze - blk-l04-05-03-s05 (what-if). Kabir's world
 * where water does not squeeze the oily beads. Three copies of the same chain are
 * dropped in at once: with the water on they all fold the same way, every time;
 * with it off they each wander off somewhere different and nothing collapses.
 *
 * Beats (the slide's three STEP ids, splitSteps() counts 3):
 *   0 setup - Kabir's rule is off. Controls hidden, and the question is a chip:
 *             does the chain still fold?
 *   1 run   - the "water squeezes oil" dial. Three copies run side by side, and
 *             the result says which world this is.
 *   2 nails - the three copies stay on screen under the takeaway chips.
 *
 * Canvas: three chains folding at once is continuous motion, so the picture has
 * to move. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { WANDER_SEQ, Wander, drawBench, drawTank, drawScoreBar, pill, popAt } from './FoldItKit.js';
import { drawKabir } from '../shared/CastKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const COLS = 8, ROWS = 6, CELL = 24;
const TANK_W = COLS * CELL + 24, TANK_H = ROWS * CELL + 24;
const GAP = 8, Y0 = 118;
const X0 = (680 - 3 * TANK_W - 2 * GAP) / 2;
/** The three little tanks, left to right: same grid the pathway was found on. */
function tankX(i) { return X0 + i * (TANK_W + GAP); }
function subGrid(i) { return { cols: COLS, rows: ROWS, cell: CELL, x: tankX(i) + 12, y: Y0 + 12 }; }
const COPY_X = [0, 1, 2].map((i) => tankX(i) + TANK_W / 2);

export class FoldItGridSceneNoWaterSqueeze extends StoryScene {
  static CONTINUOUS = false;          // the run is covered by busy(); then it parks
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Three copies of the same protein chain dropped into water, side by side. With the dial on, water squeezes ' +
    'the oily beads together and all three copies fold into the same shape, the same way every time. With the dial ' +
    'off there is nothing to squeeze the oily beads, so each copy wanders off on its own: a few charges pair, a ' +
    'helix flickers and unwinds, and the three copies end in three different loose tangles.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Water squeezes oil: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Water squeezes oil: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._copies = [0, 1, 2].map((i) => new Wander({ seq: WANDER_SEQ, cols: COLS, rows: ROWS, water: false, seed: i + 1 }));
  }

  enter(stage) {
    this._cheer = false;
    this._firstLand = -1;
  }

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._copies.some((w) => w.busy); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._startCopies();
    } else if (id === 'again') {
      this._dialled = true;
      this._startCopies();
    }
    this.requestUiUpdate?.();
  }

  /** Three copies, all the same sequence. Water on: one seed, so one fold. Off: three. */
  _startCopies() {
    const water = this.mode === 'on';
    this._copies = [0, 1, 2].map((i) => {
      const w = new Wander({ seq: WANDER_SEQ, cols: COLS, rows: ROWS, water, seed: i + 1 });
      w.start();
      return w;
    });
    this._cheer = false;
  }

  update(d) {
    for (const w of this._copies) w.advance(d);
    if (this.stage === S_NAILS) return;
    const done = this._copies.every((w) => w.done);
    if (done && this._firstLand < 0) {
      this._firstLand = 0;
      if (this.mode === 'on') {
        this.celebrate(tankX(1) + TANK_W / 2, Y0 + TANK_H / 2, 30);
      }
    }
    if (this._firstLand >= 0) this._firstLand = Math.min(1.2, this._firstLand + d);
  }

  busy() { return this._copies.some((w) => w.busy) || (this._firstLand >= 0 && this._firstLand < 1.2); }

  draw(ctx, c, t) {
    drawBench(ctx, c, 500);
    for (let i = 0; i < 3; i++) drawTank(ctx, c, subGrid(i), { t, n: 3, ripple: i * 2.1 });

    const water = this.mode === 'on';
    const anyDone = this._copies.some((w) => w.done);
    for (let i = 0; i < 3; i++) {
      const w = this._copies[i];
      w.draw(ctx, c, subGrid(i), { t, simple: true });
      const st = w.stats;
      const folded = w.done && st.oilyOut === 0;
      const label = !w.done
        ? `copy ${i + 1} \u00b7 folding`
        : folded ? `copy ${i + 1} \u00b7 folded` : `copy ${i + 1} \u00b7 tangled`;
      pill(ctx, c, label, COPY_X[i], Y0 + TANK_H + 24, {
        bg: !w.done ? c.accent : folded ? c.good : c.labelMuted, size: 14,
      });
      drawScoreBar(ctx, c, tankX(i) + 18, Y0 + TANK_H + 44, TANK_W - 36, 12, w.progress, {
        col: w.done ? (folded ? c.good : c.warning) : c.accent,
      });
    }

    // top: the dial, and what the three copies are for
    pill(ctx, c, water ? 'water squeezes the oily beads' : 'no squeeze on the oily beads', 340, 30, {
      bg: water ? c.good : c.warning, size: 15,
    });
    pill(ctx, c, 'three copies of the same chain', 340, 66, { bg: c.labelMuted, size: 14 });

    // Kabir, with the rule
    drawKabir(ctx, c, 66, 496, 0.72, water ? 'proud' : 'think', t);

    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, "Kabir's rule is off", 420, 372, { bg: c.warning, size: 15, ...q });
      const q2 = popAt(this.age, 0.9);
      if (q2) pill(ctx, c, 'predict: does it fold?', 420, 404, { bg: c.accent, size: 15, ...q2 });
      return;
    }

    if (this.stage === S_RUN && !this._dialled && !anyDone) {
      pill(ctx, c, 'turn the dial', 420, 372, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }

    // the result, and then what it nails
    const st = this._copies[0].stats;
    const foldedAll = this._copies.every((w) => w.stats.oilyOut === 0);
    let line = null, bg = c.labelMuted;
    if (anyDone) {
      if (water) { line = foldedAll ? 'all three fold the same way' : 'all three end alike'; bg = c.good; }
      else { line = 'no two copies the same'; bg = c.warning; }
    }
    if (line) {
      const pop = popAt(this._firstLand >= 0 ? this._firstLand : 9, 0);
      pill(ctx, c, line, 420, 372, { bg, size: 15, ...pop });
    } else if (water) {
      pill(ctx, c, `oily still loose \u00b7 ${st.oilyOut}`, 420, 372, { bg: c.warning, size: 15 });
    }

    if (this.stage === S_NAILS) {
      const chips = water
        ? ['water is the sculptor', 'one shape, every time']
        : ['no squeeze, no fold', 'no single fold'];
      chips.forEach((txt, i) => {
        const q = popAt(this.age, 0.35 + i * 0.5);
        if (q) pill(ctx, c, txt, 420, 412 + i * 40, { bg: i === 0 ? c.accent : c.labelMuted, size: 15, ...q });
      });
    }
  }
}
