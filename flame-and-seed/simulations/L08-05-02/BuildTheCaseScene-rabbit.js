/**
 * BuildTheCaseScene-rabbit - blk-l08-05-02-s05 (what-if). Kabir's breaking
 * case: he puts a rabbit fossil under the fish, where no mammal has ever been
 * found, and the case cracks. The learner predicts first, then turns the dial
 * and watches the one thing that would break the fossil drawer either break it
 * or not turn up.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup  - Kabir holds a rabbit bone over the column; a dashed ghost sits
 *              in the layer below the first fish, and the case on the bench is
 *              still whole. "predict: what would that do to the case?" Every
 *              control is hidden, so the prediction is committed to first.
 *   1 run    - the rabbit dial. OFF: the ghost stays empty and the sweep finds
 *              nothing. ON: the rabbit drops into the layer below the fish, the
 *              column shakes, the crack opens right across the case, and the
 *              fossil-drawer witness takes a cross.
 *   2 nails  - whichever answer is on the table stays; the dial stays live, and
 *              two short takeaway chips pop.
 *
 * Canvas: a rabbit sinking through rock, a column shaking and a crack growing
 * across a card are all motion, so this is a canvas scene. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, H, rr, pill, popAt, mix, alpha, darken, drawWall, drawShelf } from '../shared/StoryKit.js';
import {
  COL, COL_READ, LAYER_FOOT, N_BANDS, MAX_MA, FISH_BAND, BANDS, bandMid, bandTop,
  drawColumn, drawColumnLens, drawAppearList, drawMark, drawCrack, drawKabir, drawRabbit,
  drawWitness, WITNESSES, yearsOf, quiet, caseFull,
  SWEEP_S, FINDINGS, CASE_CHIP, FIND_YEARS,
} from './CaseKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const RCOL = { x: 20, y: 84, w: 176, h: 264 };        // the column
const RREAD = { x: 208, y: 84, w: 168, h: 264 };      // what the sweep has reached
const CASE = { x: 20, y: 372, w: 380, h: 84 };         // Kabir's case, on the bench
const SLOT = { w: 88, gap: 6, x: 26, y: 430 };
// drawKabir anchors the bottom of the neck at y, and the drawing stops about a
// unit and a half above that, so y sits just under the shelf line at 508: any
// higher and he floats clear of the bench with bare wall under his chin.
const KABIR = { x: 600, y: 510, s: 0.66 };
const GHOST_BAND = FISH_BAND + 1;        // the layer below the first fish
const SHAKE_S = 1.3;                      // the column's shake when the case breaks
const SINK_S = 1.5;                       // the rabbit's own fall
const DIG_S = 6;                          // the sweep looking for a fossil that is not there
const CRACK_S = 0.9;
const NOT_FOUND = `no rabbit in ${FIND_YEARS} years`;
const BREAKS = 'the order would be wrong';
const PREDICT = 'predict first';

export class BuildTheCaseSceneRabbit extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir puts a rabbit fossil in a rock layer older than the first fish. With the rabbit placed, the case '
    + 'cracks: a mammal below the fish would mean the order in the rock was wrong, which is the one thing that '
    + 'would break the fossil drawer. Switch the rabbit off and the sweep runs down the whole column and finds '
    + 'nothing: no such fossil has turned up in two centuries of digging on every continent. Evolution names the '
    + 'case that would break it, and none has turned up.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's rabbit: OUT", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's rabbit: IN", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'dig', label: 'Run the dig' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._placed = false;
    this._t = -1;              // the scripted run, or -1
    this._shake = 0;
    this._crack = 0;
    this._won = -1;
    this._lit = 0;
    this._u = 1;
    this._litT = 1;
  }

  enter(stage) {
    this._t = -1;
    this._shake = 0;
    this._crack = 0;
    this._won = -1;
    // the setup beat shows the whole column, so the wrong layer is visible
    this._lit = N_BANDS;
    this._u = 1;
    this._litT = 1;
    // the run beat waits for the dial: the learner acts first, the world follows
    if (stage === S_NAILS) this._go();
  }

  getControlValue() { return undefined; }
  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._placed = id === 'on';
      this._go();
    } else if (id === 'dig') this._go();
    this.requestUiUpdate?.();
  }

  /** The one run: drop the rabbit if it is placed, then sweep the column. */
  _go() {
    this._t = 0;
    this._shake = 0;
    this._crack = 0;
    this._lit = 0;
    this._u = 0;
    this._litT = 1;
  }

  update(d) {
    // the verdict chip keeps popping after the run, so its clock runs either way
    if (this._won >= 0 && this._won < 1.6) this._won += d;
    if (this._t < 0) return;
    this._t += d;
    const sink = this._placed ? SINK_S : 0;
    const shakeEnd = sink + (this._placed ? SHAKE_S : 0);
    const digStart = shakeEnd;
    if (this._placed && this._t < shakeEnd) this._shake = Math.max(0, 1 - (this._t - sink) / SHAKE_S);
    else this._shake = 0;
    this._crack = this._placed ? Math.max(0, Math.min(1, (this._t - sink * 0.4) / CRACK_S)) : 0;
    const u = Math.max(0, Math.min(1, (this._t - digStart) / DIG_S));
    this._u = u;
    this._lit = Math.min(N_BANDS, Math.floor(u * N_BANDS));
    if (this._t >= digStart + DIG_S + 0.4) {
      this._t = -1;
      this._u = 1;
      this._lit = N_BANDS;
      if (this._won < 0) {
        this._won = 0;
        // the case is not broken: that is the result worth marking
        if (!this._placed) this.celebrate(108, 240, 26);
      }
    }
  }

  busy() { return this._t >= 0 || (this._won >= 0 && this._won < 1.4); }

  pointerUp(p) {
    if (this.stage === S_SETUP || this.busy()) return;
    // tapping the ghost slot is the same as turning the dial on
    const gy = bandMid(GHOST_BAND, RCOL);
    if (p.x >= RCOL.x - 10 && p.x <= RCOL.x + RCOL.w + 10 && p.y >= gy - 30 && p.y <= gy + 30) {
      this.mode = 'on';
      this._dialled = true;
      this._placed = true;
      this._go();
      this.requestUiUpdate?.();
    }
  }

  // -- the frame ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 664, 508);
    this._drawCase(ctx, c, t);
    this._drawColumn(ctx, c, t);
    this._drawFoot(ctx, c, t);
    if (this.stage === S_NAILS && this._won >= 0) this._drawNails(ctx, c, t);
  }

  /**
   * The case, a long tray under the column with the four witnesses in it. The
   * crack runs right across the tray when the rabbit goes into the wrong layer,
   * and takes the first witness with it.
   */
  _drawCase(ctx, c, t) {
    const b = CASE;
    const broken = this._placed;
    rr(ctx, b.x, b.y + 6, b.w, b.h, 11);
    ctx.fillStyle = darken(mix(c.bgSurface, c.waste, 0.4), 0.4);
    ctx.fill();
    rr(ctx, b.x, b.y, b.w, b.h, 11);
    ctx.fillStyle = broken ? mix(c.bgSurface, c.bad, 0.16) : mix(c.bgSurface, c.waste, 0.2);
    ctx.fill();
    ctx.strokeStyle = broken ? c.bad : alpha(c.stroke, 0.85);
    ctx.lineWidth = 3;
    ctx.stroke();
    pill(ctx, c, "Kabir's case", b.x + 16, b.y + 18, { bg: c.wood, size: 15, align: 'left' });
    WITNESSES.forEach((w, i) => {
      const lost = broken && i === 0;
      const x = SLOT.x + i * (SLOT.w + SLOT.gap);
      rr(ctx, x, SLOT.y - 15, SLOT.w, 30, 8);
      ctx.fillStyle = lost ? mix(c.bgSurface, c.bad, 0.32) : mix(c.bgSurface, c.good, 0.2);
      ctx.fill();
      pill(ctx, c, w.short, x + SLOT.w / 2, SLOT.y,
        { bg: lost ? c.bad : c.good, size: 14 });
    });
    if (this._crack > 0) {
      // the crack drops straight through the first witness, the one it breaks
      drawCrack(ctx, c, b.x + 70, b.y + 2, b.x + 70, b.y + b.h - 2, this._crack, t);
    }
  }

  /** The column, the ghost slot, and the rabbit when it is in. */
  _drawColumn(ctx, c, t) {
    const sh = this._shake;
    const dx = sh * 5 * Math.sin(t * 38);
    ctx.save();
    ctx.translate(dx, 0);
    drawColumn(ctx, c, { lit: this._lit, litT: this._litT, t, box: RCOL });
    // the Lens only rides the column once a dig is under way
    if (this._t >= 0) drawColumnLens(ctx, c, this._u, t, RCOL);
    // the empty slot, waiting: a dashed ring round the layer below the fish
    const gy = bandMid(GHOST_BAND, RCOL);
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = this._placed ? alpha(c.bad, 0.5) : alpha(c.warning, 0.9);
    ctx.beginPath();
    ctx.ellipse(RCOL.x + RCOL.w * 0.23, gy, 22, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (!this._placed && this.stage !== S_SETUP) {
      pill(ctx, c, 'empty', RCOL.x + RCOL.w * 0.23, gy, { bg: quiet(c, 0.5), size: 14 });
    }
    // the rabbit, on its way down
    if (this._placed) {
      const u = Math.max(0, Math.min(1, this._t / SINK_S));
      const ry = RCOL.y + 30 + u * (gy - RCOL.y - 30);
      drawRabbit(ctx, c, RCOL.x + RCOL.w * 0.23, ry, 15, c.bad, { t, ear: 1, mood: 'oops', alpha: 0.35 + 0.65 * u });
    }
    ctx.restore();
    drawAppearList(ctx, c, this._lit,
      this._t >= 0 && !this._placed ? 'looking...' : `${yearsOf(this._u)} Ma back`, RREAD);
  }

  /** Kabir, the prediction, and the one line the beat ends on. */
  _drawFoot(ctx, c, t) {
    if (this.stage === S_SETUP) {
      drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, 'oops', t);
      pill(ctx, c, 'just one rabbit', 542, 330, { bg: c.s2, size: 15 });
      pill(ctx, c, PREDICT, 542, 362, { bg: c.warning, size: 15 });
      pill(ctx, c, 'under the fish', 542, 394, { bg: c.accent, size: 15 });
      return;
    }
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, this._placed ? 'proud' : 'think', t);
    if (this.busy()) {
      pill(ctx, c, this._placed ? 'dropping it in' : 'sweeping the column', 542, 330,
        { bg: c.accent, size: 15 });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then run', 542, 330,
        { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      return;
    }
    if (this._won != null && this._won >= 0) {
      const p = popAt(this._won, 0.1);
      if (p) {
        pill(ctx, c, this._placed ? BREAKS : NOT_FOUND, 542, 330,
          { bg: this._placed ? c.bad : c.good, size: 15, ...p });
      }
    }
  }

  /** The last beat: what naming a breaking case is worth. */
  _drawNails(ctx, c, t) {
    if (this._won < 0.2) return;
    const a = popAt(this._won, 0.3);
    if (a) pill(ctx, c, 'names what would break it', 542, 330, { bg: c.s5, size: 15, ...a });
    const b = popAt(this._won, 0.7);
    if (b) pill(ctx, c, 'none has turned up', 542, 362, { bg: c.good, size: 15, ...b });
  }
}
