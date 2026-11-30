/**
 * TurgorScene-no-fence - blk-l05-02-04-s06 (what-if). Kabir's world, where the
 * cellulose fence can be taken off any cell. The dial is the fence itself: with
 * it on, a plant cell in pure water goes firm and a blood cell in strong salt
 * water holds its shape; with it off, the plant cell swells and bursts like a
 * blood cell, and the blood cell in salt water has nothing at all to hold it.
 *
 * Beats (three STEP ids, splitSteps() counts 3):
 *   0 setup  - Kabir's fenceless plant cell in the rain and the question, with
 *              every control hidden until the learner has made a prediction.
 *   1 run    - the fence dial. Two cells side by side: the plant cell in pure
 *              water, a blood cell in strong salt water. Every result is marked
 *              against what really happens.
 *   2 nails  - the same two cells with the loose grip named: a fence stops a
 *              cell bursting, and does nothing at all to stop it shrinking.
 *
 * Canvas: a swelling skin, a tearing one and a shrinking one, with Kabir
 * watching. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { Cell, SALT, drawDish, drawCell, drawMark, drawPanel, popScale } from './TurgorKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const PATCH = { x: 24, y: 86, w: 314, h: 294 };
const PATCH_B = { x: 342, y: 86, w: 314, h: 294 };
const AT_A = { x: 181, y: 228, r: 72 };
const AT_B = { x: 499, y: 228, r: 72 };
const TALLY = { x: 24, y: 390, w: 632, h: 90 };
const SHELF = 384;

export class TurgorSceneNoFence extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's world, where the cellulose fence can be taken off any cell. The setup beat asks what a plant cell " +
    'with no fence does in pure water, and hides the dial until the learner answers. The dial puts the fence on or ' +
    'off. With the fence on, the plant cell in pure water swells until the pressure on the fence stops it, and it ' +
    'stands firm; a blood cell with a fence in strong salt water keeps its shape but its skin still pulls away and ' +
    'shrinks, because a fence stops bursting, not shrinking. With the fence off, the plant cell swells and bursts, ' +
    'and the blood cell in salt water has nothing to hold it. The nails beat names the fence a pressure vessel.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Fence: removed', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Fence: in place', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Put them in' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._pick = null;
    this._dialled = false;
    this._plant = new Cell({ kind: 'plant', fence: true, channels: true, bath: 0 });
    this._blood = new Cell({ kind: 'blood', fence: false, channels: true, bath: SALT });
    this._wasDone = false;
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    this._pick = null;
    this._dialled = false;
    this._wasDone = false;
    // Setup is Kabir's world: the fence is already off the plant cell.
    this.mode = stage === S_SETUP ? 'off' : 'on';
    this._reset();
    // The nails beat shows the result, not the run, so it is already there.
    if (stage === S_NAILS) {
      this._plant.snap();
      this._blood.snap();
      this._wasDone = true;
    }
    this.requestUiUpdate?.();
  }

  _reset() {
    const on = this.mode === 'on';
    this._plant.reset({ kind: 'plant', fence: on, channels: true, bath: 0 });
    this._blood.reset({ kind: 'blood', fence: on, channels: true, bath: SALT });
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'off' || id === 'on') return this.stage === S_SETUP ? !this._pick : false;
    if (id === 'run') return this.stage !== S_RUN;
    return true;
  }
  isControlDisabled() { return this._moving(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._wasDone = false;
      this._reset();
      this._plant.go();
      this._blood.go();
    } else if (id === 'run') {
      this._reset();
      this._plant.go();
      this._blood.go();
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: the prediction has to be made before the dial appears ---------------

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pick) return;
    const on = (y) => y > 430 && y < 520;
    if (p.y < 430) return;
    this._pick = p.x < 340 ? 'firm' : 'burst';
    this.requestUiUpdate?.();
  }

  _moving() { return this._plant.busy || this._blood.busy; }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    if (this.stage === S_SETUP) return;
    this._plant.step(d);
    this._blood.step(d);
    if (this._plant.done && this._blood.done && !this._wasDone) {
      this._wasDone = true;
      this.celebrate(340, 240, 28);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._moving(); }

  // -- Draw -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SETUP) { this._setup(ctx, c, t); return; }
    this._pair(ctx, c, t);
  }

  // Setup: Kabir, the fence about to come off, and a prediction to make first.
  _setup(ctx, c, t) {
    drawShelf(ctx, c, 14, 666, 400);
    drawPanel(ctx, c, { x: 24, y: 70, w: 632, h: 300 }, "Kabir's world", c.s5);
    drawDish(ctx, c, { x: 320, y: 104, w: 320, h: 222 }, { salt: 0, surface: 30, t });
    drawKabir(ctx, c, 150, 330, 0.62, 'think', t);
    pill(ctx, c, 'take the fence off', 150, 152, { bg: c.s5, size: 15 });
    pill(ctx, c, 'any cell', 150, 182, { bg: c.labelMuted, size: 14 });
    // the plant cell, its fence drawn as a ghost: it is already off
    drawCell(ctx, c, { cx: 480, cy: 220, r: 58, cell: this._plant, t, ghost: true });
    pill(ctx, c, 'the rain', 480, 128, { bg: c.s1, size: 14 });
    pill(ctx, c, 'a plant cell', 480, 308, { bg: c.s3, size: 15 });
    pill(ctx, c, 'no fence', 336, 214, { bg: c.warning, size: 14, align: 'left' });

    pill(ctx, c, this._pick ? 'your answer' : 'predict first', 340, 424,
      { bg: c.warning, size: 15, scale: this._pick ? 1 : 1 + 0.05 * Math.sin(t * 5) });
    const chosen = this._pick;
    pill(ctx, c, 'it stands firm', 190, 462, { bg: chosen === 'firm' ? c.good : c.labelMuted, size: 15 });
    pill(ctx, c, 'it bursts', 490, 462, { bg: chosen === 'burst' ? c.good : c.labelMuted, size: 15 });
    if (chosen) drawMark(ctx, c, chosen === 'firm' ? 74 : 382, 462, true, 10);
  }

  // Run and nails: the two cells, side by side, and the tally.
  _pair(ctx, c, t) {
    const on = this.mode === 'on';
    drawShelf(ctx, c, 14, 666, SHELF);
    drawDish(ctx, c, PATCH, { salt: 0, surface: 34, t });
    drawDish(ctx, c, PATCH_B, { salt: SALT, surface: 34, t });
    drawCell(ctx, c, { cx: AT_A.x, cy: AT_A.y, r: AT_A.r, cell: this._plant, t });
    drawCell(ctx, c, { cx: AT_B.x, cy: AT_B.y, r: AT_B.r, cell: this._blood, t });
    if (!on) pill(ctx, c, 'no fence', AT_A.x, 120, { bg: c.warning, size: 15 });
    pill(ctx, c, 'a plant cell', AT_A.x, 340, { bg: c.s3, size: 14 });
    pill(ctx, c, 'pure water', AT_A.x, 366, { bg: c.s1, size: 14 });
    pill(ctx, c, 'a blood cell', AT_B.x, 340, { bg: c.meat, size: 14 });
    pill(ctx, c, 'strong salt water', AT_B.x, 366, { bg: c.s2, size: 14 });
    if (on && this._blood.detached) pill(ctx, c, 'shape kept, skin gone', AT_B.x, 120, { bg: c.warning, size: 15 });
    this._tally(ctx, c, t);
  }

  _tally(ctx, c, t) {
    const on = this.mode === 'on';
    drawPanel(ctx, c, TALLY, 'what each cell did', c.accent);
    const say = (k) => (k.burst ? 'burst' : k.firm ? 'firm' : k.detached ? 'skin in, shape kept' : 'holding');
    const rows = [
      { k: this._plant, name: 'plant cell', real: on },
      { k: this._blood, name: 'blood cell', real: !on },
    ];
    rows.forEach((row, i) => {
      const y = TALLY.y + 50 + i * 24;
      pill(ctx, c, row.name, TALLY.x + 16, y, { bg: c.s5, size: 14, align: 'left' });
      const col = row.k.burst ? c.bad : row.k.detached ? c.warning : c.good;
      pill(ctx, c, row.k.done ? say(row.k) : (row.k.busy ? 'going' : 'not yet'), TALLY.x + 460, y,
        { bg: row.k.done ? col : c.labelMuted, size: 15, align: 'right' });
      // the tick says whether this is what really happens to that cell
      if (row.k.done) drawMark(ctx, c, TALLY.x + 484, y, row.real, 9);
    });
    pill(ctx, c, on ? 'fence in place' : 'fence removed', 24, 30,
      { bg: on ? c.mold : c.warning, size: 15, align: 'left' });
    pill(ctx, c, on ? 'real: plant cells have fences' : 'real: only plant cells have fences', 656, 30,
      { bg: on ? c.good : c.bad, size: 15, align: 'right' });
    if (this.stage === S_NAILS) {
      const since = this._plant.t - this._plant.finished;
      const q = since < 0.5 ? popScale(since) : null;
      pill(ctx, c, 'a fence stops bursting', 190, 504, { bg: c.warning, size: 15, ...(q ?? {}) });
      pill(ctx, c, 'not shrinking', 496, 504, { bg: c.s5, size: 15 });
      pill(ctx, c, 'animals: no fences', 640, TALLY.y + 20, { bg: c.accent, size: 14, align: 'right' });
      return;
    }
    if (this._moving()) { pill(ctx, c, 'running', 340, 504, { bg: c.accent, size: 15 }); return; }
    if (!this._dialled) { pill(ctx, c, 'turn the dial', 340, 504, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) }); return; }
    pill(ctx, c, on ? 'take the fence off' : 'put the fence back', 340, 504,
      { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
