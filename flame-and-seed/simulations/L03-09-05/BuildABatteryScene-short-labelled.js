/**
 * BuildABatteryScene (preset: short-labelled) - blk-l03-09-05-s04 (explain).
 * Five paragraphs, five beats, no dials: the picture carries each line.
 *
 * Beats (splitSteps counts the paragraphs):
 *   0 The short  - the terminals wired straight together, the minute runs:
 *                  heat everywhere, zinc fast, work zero.
 *   1 The diya   - the panel lights up and the leader says it plain: the same
 *                  circuit, no wire, no motor, no load.
 *   2 The seed   - the sugar is the same fuel with the same fall. Short it and
 *                  it cooks; the seed does not cook. So: a load inside.
 *   3 The claim  - the two lines, on chips: a flame is a short circuit; a
 *                  living thing must have a load.
 *   4 Warm, not on fire - the seed is warm. It is not on fire. The load is
 *                  unnamed - that is Book V - but it must exist.
 *
 * Everything moves where the line moves (a run, a heat rise) and comes to
 * rest where the line rests; labels are chips and tags only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { font, pill, popAt } from '../shared/StoryKit.js';
import { Cell, L, drawCell, drawChipRow } from './ShortCircuitKit.js';

const E_SHORT = 0, E_DIYA = 1, E_SEED = 2, E_CLAIM = 3, E_WARM = 4;
const BEAT_STEP_MAP = [
  [{ idx: E_SHORT, dwellMs: null }],
  [{ idx: E_DIYA, dwellMs: null }],
  [{ idx: E_SEED, dwellMs: null }],
  [{ idx: E_CLAIM, dwellMs: null }],
  [{ idx: E_WARM, dwellMs: null }],
];

export class BuildABatterySceneShortLabelled extends StoryScene {
  static CONTINUOUS = false;             // each beat comes to rest; see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The cell with its two terminals wired straight together: the electrons still fall, the zinc still dissolves, and ' +
    'the minute ends with everything as heat - the water and the wire warm, the work-done readout at zero. Beside it, ' +
    'the diya panel: fuel giving electrons to oxygen with no wire and no load, the whole fall become heat and light. ' +
    'And the seed: the same fuel, the same fall, and the seed is warm rather than on fire, so a load must be inside it.';

  static CONTROLS = [];

  constructor(container, config) {
    super(container, config);
    this._cell = new Cell();
    this._hold = 0;
    this._lead = 0;
    this._endAge = -1;
  }

  enter(stage) {
    this._cell.reset({ load: 'wire' });
    this._hold = stage === E_SHORT ? 0.5 : 0;
    // The last four beats draw nothing that moves, so nothing used to keep the
    // frame loop awake: the scene parked on its first frame, this.age never got
    // past 0 and every chip gated on popAt(age, ...) stayed undrawn. A lead-in
    // as long as the last chip's pop threshold plus its 0.35 s grow.
    this._lead = stage === E_SHORT ? 0 : 1.4;
    this._endAge = -1;
  }

  update(d) {
    if (this._lead > 0) this._lead = Math.max(0, this._lead - d);
    if (this._hold > 0) {
      this._hold -= d;
      if (this._hold <= 0) { this._hold = 0; this._cell.start('wire'); }
    }
    if (this._cell.step(d) === 'end') this._endAge = 0;
    if (this._endAge >= 0) this._endAge += d;
  }

  busy() { return this._hold > 0 || this._lead > 0 || this._cell.running; }

  draw(ctx, c, t) {
    const cell = this._cell, st = this.stage, a = this.age;
    drawCell(ctx, c, cell, t, {
      readout: { endAge: this._endAge },
      panel: { accent: st >= E_DIYA, link: st === E_DIYA || st === E_CLAIM },
    });

    // Beat 0: the settled temperatures, read once the minute has ended.
    if (st === E_SHORT && this._endAge >= 0.2) {
      ctx.textAlign = 'center';
      ctx.font = font(c, 800, 12);
      const p = popAt(this._endAge, 0.2), q = popAt(this._endAge, 0.35);
      if (p) {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = c.label;
        ctx.fillText(`+${cell.waterC.toFixed(1)} \u00b0C`, L.waterTh.x, L.waterY - 52);
      }
      if (q) {
        ctx.globalAlpha = q.alpha;
        ctx.fillStyle = c.label;
        ctx.fillText(`+${Math.round(cell.wireC)} \u00b0C`, L.wireTh.x, L.wireTh.y + 80);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }

    // Beat 1: the panel is the same circuit - say it, and draw the line.
    if (st === E_DIYA) {
      const p = popAt(a, 0.15);
      if (p) pill(ctx, c, 'the same circuit', 530, 116, { bg: c.accent, size: 13, scale: p.scale, alpha: p.alpha });
    }

    // Beats 2-4: the seed's block, at the foot of the panel.
    if (st >= E_SEED) {
      const p = popAt(a, 0.15);
      if (p) {
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.ellipse(424, 368, 15, 10, 0.4, 0, Math.PI * 2);
        ctx.fillStyle = c.broth;
        ctx.fill();
        pill(ctx, c, 'sugar: same fuel, same fall', 545, 368, { bg: c.s2, size: 12, scale: p.scale, alpha: p.alpha });
        ctx.globalAlpha = 1;
      }
      if (st === E_SEED) {
        const q = popAt(a, 0.5);
        if (q) {
          pill(ctx, c, 'short it: it cooks', 462, 394, { bg: c.bad, size: 11, scale: q.scale, alpha: q.alpha });
          pill(ctx, c, 'it does not cook', 590, 394, { bg: c.good, size: 11, scale: q.scale, alpha: q.alpha });
        }
      }
      if (st === E_WARM) {
        const q = popAt(a, 0.3);
        if (q) pill(ctx, c, 'warm, not on fire', 530, 394, { bg: c.good, size: 12, scale: q.scale, alpha: q.alpha });
      }
    }

    // What each beat says underneath, once, on chips.
    const row1 = [], row2 = [];
    if (st === E_SHORT && this._endAge >= 0.5) {
      row1.push({ text: 'lifts nothing', bg: c.bad, pop: popAt(this._endAge, 0.5) });
    } else if (st === E_DIYA) {
      row1.push({ text: 'no wire, no motor, no load', bg: c.s2, size: 12, pop: popAt(a, 0.45) });
    } else if (st === E_SEED) {
      row1.push({ text: 'so: a load inside', bg: c.accent, pop: popAt(a, 0.85) });
    } else if (st === E_CLAIM) {
      row1.push({ text: 'a flame is a short circuit', bg: c.good, size: 15, pop: popAt(a, 0.15) });
      row2.push({ text: 'a living thing needs a load', bg: c.accent, pop: popAt(a, 0.5) });
    } else if (st === E_WARM) {
      row1.push({ text: 'the load: unnamed, for now', bg: c.s5, size: 12, pop: popAt(a, 0.6) });
    }
    drawChipRow(ctx, c, row1.filter((it) => it.pop), L.chipY[0], null, t);
    drawChipRow(ctx, c, row2.filter((it) => it.pop), L.chipY[1], null, t);
  }
}
