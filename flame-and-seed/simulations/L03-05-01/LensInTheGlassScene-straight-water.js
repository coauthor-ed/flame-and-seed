/**
 * LensInTheGlassScene-straight-water - blk-l03-05-01-s05 (what-if). Kabir
 * straightens the water: the H-O-H angle goes to 180, every molecule loses its
 * net pull, and the charged side that grips a salt lattice is gone. Three
 * glasses then answer the question at once - salt, sugar and oil in that water -
 * and every result is marked against what really happens in real, bent water.
 *
 * Beats (the slide's three STEPs, splitSteps counts 3):
 *   0 setup - one glass of straight water with the salt waiting on the surface,
 *             Kabir pleased with himself, the prediction chip, and the dial
 *             hidden until the learner has committed. The salt drops only when
 *             the learner taps the glass, so the answer cannot land first.
 *   1 run   - the dial. OFF is real bent water at 104 degrees; ON is Kabir's
 *             straight water at 180. All three glasses resolve in each world,
 *             and each prints what real water does with the same thing.
 *   2 nails - the results held: the charged side does the work, O-H still finds a
 *             little sugar, and the uncharged oil has nothing to fight.
 *
 * Canvas: the molecules bend or straighten, the lattice holds or comes apart,
 * the oil layer spreads or sits - the dial changes all of it, so canvas.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { Mix, straightPlan, STRAIGHT_CASES, REAL_RES, glassBox, stateCol, stateChip, drawMolecule } from './LensInTheGlassKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const DEG = { off: 104, on: 180 };
const PANES = [
  { x: 20, w: 200, id: 'salt', name: 'salt', tag: 'the lattice' },
  { x: 240, w: 200, id: 'sugar', name: 'sugar', tag: 'the O-H spots' },
  { x: 460, w: 200, id: 'oil', name: 'oil', tag: 'no charged sides' },
];
const paneGlass = (i) => glassBox(PANES[i].x + 16, 232, PANES[i].w - 32, 140, 34);
const PANE = { y: 88, h: 318, name: 104, mol: 178, res: 212, real: 388 };
const SOLO = glassBox(200, 150, 300, 268, 74);
const STRIP = 496;
const NAILS = ['the charged side does it', 'O-H finds sugar', 'nothing to fight'];

export class LensInTheGlassSceneStraightWater extends StoryScene {
  static CONTINUOUS = false;    // comes to rest: see busy() - only the runs move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s dial: the water molecule straight instead of bent. With bent water at 104 degrees, salt dissolves, ' +
    'sugar dissolves and oil floats on top. Turn the dial to straight water at 180 degrees: the O-H bonds and lone ' +
    'pairs are still there, but the two pulls cancel and the molecule has no charged side, so the salt crystal sits whole at the bottom, a little sugar still goes because hydrogen bonds ' +
    'form at the O-H spots, and the uncharged oil has nothing to keep it out, so it spreads through. Every result ' +
    'is marked against what really happens in real water.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Real water: bent 104\u00b0', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s rule: straight 180\u00b0', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Drop all three again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._mix = STRAIGHT_CASES.map((k, i) => new Mix(paneGlass(i), straightPlan(k.id, false), 5 + i));
    this._solo = new Mix(SOLO, straightPlan('salt', false), 5);
    this._dialled = false;
    this._popped = false;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._dialled = stage === S_NAILS;
    if (stage === S_SETUP) {
      this.mode = 'on';
      this._popped = false;
      // Built but not dropped: the salt waits on the surface while the learner
      // makes the prediction the slide asks for. A tap on the glass runs it.
      this._solo = new Mix(SOLO, straightPlan('salt', false), 5);
      return;
    }
    if (stage === S_NAILS) { this.mode = 'on'; this._run('on'); return; }
    this.mode = 'off';
    this._run('off');
  }

  /** Build the three glasses for a world and start them. */
  _run(mode) {
    this._popped = false;
    this._mix = STRAIGHT_CASES.map((k, i) => new Mix(paneGlass(i), straightPlan(k.id, mode === 'off'), 5 + i));
    this._mix.forEach((m) => m.drop());
  }

  // -- Controls --------------------------------------------------------------------

  isControlHidden(id) { return this.stage === S_SETUP || id === 'run'; }
  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._run(id);
    } else if (id === 'run') {
      this._popped = false;
      this._mix.forEach((m) => m.drop());
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) {
      // The beat's whole move is the prediction, so the answer waits for a tap.
      if (p.x > SOLO.x && p.x < SOLO.x + SOLO.w && p.y > SOLO.y && p.y < SOLO.y + SOLO.h
          && !this._solo.busy) {
        this._solo.drop();
        this.requestUiUpdate?.();
      }
      return;
    }
    for (let i = 0; i < PANES.length; i++) {
      if (p.x > PANES[i].x && p.x < PANES[i].x + PANES[i].w && p.y > PANE.y && p.y < PANE.y + PANE.h) {
        this._mix[i].drop();
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Frame ------------------------------------------------------------------------

  update(d) {
    if (this.stage === S_SETUP) return this._solo.step(d);
    this._mix.forEach((m) => m.step(d));
    // The counterfactual resolving is the find: confetti once, the first time
    // all three glasses land in Kabir's straight water.
    if (!this._popped && this.mode === 'on' && this._mix.every((m) => m.done)) {
      this._popped = true;
      this.celebrate(340, 300, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this.stage === S_SETUP ? this._solo.busy : this._mix.some((m) => m.busy); }

  // -- Draw -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawHeader(ctx, c, t);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else {
      drawShelf(ctx, c, 8, 672, PANE.y + PANE.h);
      PANES.forEach((pane, i) => this._drawPane(ctx, c, t, pane, i));
    }
    this._drawStrip(ctx, c, t);
  }

  _drawHeader(ctx, c, t) {
    const deg = DEG[this.mode];
    pill(ctx, c, `H-O-H ${deg}\u00b0`, 110, 34, { bg: this.mode === 'on' ? c.s8 : c.accent, size: 16 });
    pill(ctx, c, this.mode === 'on' ? 'no net pull' : 'the bend adds up', 110, 66, { bg: c.labelMuted, size: 14 });
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.3);
      pill(ctx, c, 'does salt dissolve in straight water?', 450, 46, { bg: c.warning, size: 15, ...(q || { scale: 1 }) });
      if (!this._solo.done) pill(ctx, c, 'the dial is locked until you guess', 450, 78, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 1.1);
      if (q) pill(ctx, c, 'the bend is the job', 450, 46, { bg: c.accent, size: 16, ...q });
      return;
    }
    if (!this._dialled && !this.busy()) {
      pill(ctx, c, 'turn the dial', 450, 46, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** Beat 0: one glass, one salt crystal, and Kabir. */
  _drawSetup(ctx, c, t) {
    this._solo.draw(ctx, c, t);
    pill(ctx, c, 'salt in straight water', SOLO.x + 16, SOLO.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._solo.done) {
      const q = popAt(this._solo.t - this._solo.runS, 0);
      pill(ctx, c, stateChip(this._solo.res), SOLO.x + SOLO.w / 2, SOLO.y + SOLO.air - 16, {
        bg: stateCol(c, this._solo.res), size: 16, ...(q || {}),
      });
    }
    if (this._solo.done) pill(ctx, c, 'no charged side to grip an ion', SOLO.x + SOLO.w / 2, 452, { bg: c.s8, size: 15 });
    drawKabir(ctx, c, 112, 466, 0.5, this._solo.done ? 'oops' : 'proud', t);
    pill(ctx, c, 'Kabir', 112, 494, { bg: c.s4, size: 14 });
  }

  /** Beats 1 and 2: the same molecule over three glasses, side by side. */
  _drawPane(ctx, c, t, pane, i) {
    const m = this._mix[i];
    const cx = pane.x + pane.w / 2;
    drawCard(ctx, c, pane.x, PANE.y, pane.w, PANE.h);
    pill(ctx, c, pane.name, cx, PANE.name, { bg: c.labelMuted, size: 15 });
    drawMolecule(ctx, c, cx, PANE.mol, DEG[this.mode], {
      t, len: 42, rO: 15, rH: 9, labels: false, arrow: 0, charges: this.mode !== 'on',
    });
    m.draw(ctx, c, t);
    pill(ctx, c, pane.tag, cx, 250, { bg: c.labelMuted, size: 14 });
    if (!m.done) return;
    const res = m.res;
    const at = m.t - m.runS;
    const q = popAt(at, 0);
    if (q) pill(ctx, c, stateChip(res), cx, PANE.res, { bg: stateCol(c, res), size: 15, ...q });
    const real = REAL_RES[pane.id];
    const same = real === res;
    const r = popAt(at, 0.45);
    if (!r) return;
    pill(ctx, c, same ? 'real water: the same' : `real water: ${stateChip(real)}`, cx, PANE.real, {
      bg: same ? c.good : c.bad, size: 14, ...r,
    });
  }

  _drawStrip(ctx, c, t) {
    if (this.stage === S_SETUP) {
      if (!this._solo.done) pill(ctx, c, 'guess, then tap the glass', 400, STRIP, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this.stage === S_NAILS) {
      let x = 20;
      NAILS.forEach((text, i) => {
        const q = popAt(this.age, 0.2 + i * 0.3);
        if (!q) return;
        x += pill(ctx, c, text, x, STRIP, { bg: c.good, size: 15, align: 'left', ...q }).w + 10;
      });
      return;
    }
    pill(ctx, c, this.mode === 'on' ? 'straight: no charged side' : 'bent: the world we measured', 340, STRIP, {
      bg: c.labelMuted, size: 14,
    });
    if (this._dialled || this.busy()) return;
    pill(ctx, c, 'tap a glass to drop it again', 340, 470, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
