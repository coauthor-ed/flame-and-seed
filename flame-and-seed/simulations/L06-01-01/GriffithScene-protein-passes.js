/**
 * GriffithScene-protein-passes - blk-l06-01-01-s06 (what-if). The same mixture
 * of heat-killed smooth and live rough, but with a dial on what the transforming
 * principle is. Turn it to a protein and the heat that kills the cells unfolds
 * it, nothing passes, the mouse lives. Turn it to something that survives the
 * heat and the coat comes back, the mouse dies, and the plate grows smooth.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the smooth culture in the tube, the heat dial, and the question
 *             the slide asks first: does it survive? Every control is hidden
 *             until the learner has committed. The live rough only goes into the
 *             tube once the smooth cells are dead, at the model's mix phase.
 *   1 run   - the dial appears. Turning it heats the mixture and runs the whole
 *             thing, and the result panel fills in as the mouse and the plate
 *             answer.
 *   2 nails - the result stays on screen with two short takeaways, and the dial
 *             stays live so it can be run again either way.
 *
 * Canvas: the flame climbs, the dial needle swings, the protein falls open into
 * a tangle or the heat-proof coil carries a coat into a rough cell, and the
 * needle lunges into the mouse. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawTile } from '../shared/LabKit.js';
import {
  pill, popAt, mix, drawWall, drawShelf, drawCard,
  drawMouse, drawSyringe, drawPlate, drawPrinciple, drawTube, drawTempDial,
  deadColour, deadChip, strainColour, plateSites, PrincipleLab, KILL_C, SMOOTH, ROUGH, drawKabir,
} from './GriffithKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const STATION = { x: 14, y: 12, w: 236, h: 318 };
const TUBE = { x: 82, y: 264, h: 210, w: 84 };
const DIAL = { x: 188, y: 128, r: 32 };
const MOUSE = { x: 330, y: 452, s: 0.95 };
const SYRINGE = { x: 354, y: 348, rot: 2.54, s: 0.8, lunge: 60 };
const PLATE = { x: 566, y: 428, rx: 86, ry: 32 };
const SITES = plateSites(9, 7);
const DEAD_CELLS = [
  { dx: -14, dy: 0.62, r: 12, kind: SMOOTH, dead: true },
  { dx: 14, dy: 0.8, r: 12, kind: SMOOTH, dead: true },
  { dx: 0, dy: 0.95, r: 12, kind: SMOOTH, dead: true },
];
const LIVE_CELLS = [
  { dx: -16, dy: 0.12, r: 12, kind: ROUGH, coat: 0 },
  { dx: 16, dy: 0.26, r: 12, kind: ROUGH, coat: 0 },
  { dx: 0, dy: 0.36, r: 12, kind: ROUGH, coat: 0 },
];

export class GriffithSceneProteinPasses extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if on Griffith\'s mixture of heat-killed smooth and live rough bacteria. With a protein as the ' +
    'transforming principle, the heat that kills the cells unfolds every protein, nothing passes into the rough ' +
    'cells, the mouse lives and no plate grows smooth. With a heat-proof principle the coat is carried across, the ' +
    'mouse dies and the blood grows smooth bacteria.';

  static CONTROLS = [
    { type: 'button', id: 'protein', label: 'Principle: a protein', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'heatproof', label: 'Principle: heat-proof', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lab = new PrincipleLab(9);
    this.mode = 'protein';     // the host highlights the dial button whose id this is
    this._dialled = false;
    this._found = false;
  }

  enter(stage) {
    // The nails beat keeps whatever the run found, so the result stays on screen
    // beside the takeaways. Landing straight on it gives a fresh, un-run lab, and
    // every readout then reads "not yet" - which is the honest picture.
    if (stage !== S_NAILS) {
      this._lab.reset();
      this._dialled = false;
      this._found = false;
    }
    // The control bar highlights the button whose id is `mode`, so it has to
    // follow the dial the learner actually left on. Resetting the lab does not
    // touch _lab.principle, and the nails beat preserves the run - so read the
    // principle back rather than pinning the highlight to "a protein".
    this.mode = this._lab.principle;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._lab.busy(); }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    const lab = this._lab;
    if (id === 'protein' || id === 'heatproof') {
      this.mode = id;
      this._dialled = true;
      this._found = false;
      lab.setPrinciple(id);
      lab.run();
    } else if (id === 'run') {
      this._found = false;
      lab.run();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const ev = this._lab.step(d);
    if (ev === 'grown' && !this._found) {
      this._found = true;
      this.celebrate(PLATE.x, PLATE.y - 16, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._lab.busy(); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 670, 448);
    this._drawStation(ctx, c, t);
    drawTile(ctx, c, MOUSE.x, 448, 176);
    drawMouse(ctx, c, MOUSE.x, MOUSE.y, MOUSE.s, { t, dead: this._lab.mouse === 'dead' });
    const lab = this._lab;
    const jab = (lab.phase === 'mouse' || lab.phase === 'plate') ? 1 : 0;
    drawSyringe(ctx, c,
      SYRINGE.x + Math.cos(SYRINGE.rot) * SYRINGE.lunge * jab,
      SYRINGE.y + Math.sin(SYRINGE.rot) * SYRINGE.lunge * jab,
      SYRINGE.rot, { s: SYRINGE.s, load: mix(strainColour(c, ROUGH), deadColour(c), 0.5) });
    this._drawPlate(ctx, c, t);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else this._drawResult(ctx, c, t);
  }

  // -- the mixture in the tube, and the dial that heats it -----------------------------
  _drawStation(ctx, c, t) {
    const lab = this._lab;
    drawCard(ctx, c, STATION.x, STATION.y, STATION.w, STATION.h);
    pill(ctx, c, lab.mixed ? 'the mixture' : 'the smooth culture', STATION.x + 10, STATION.y + 20,
      { bg: c.labelMuted, size: 14, align: 'left' });
    const coat = lab.coat();
    // The live rough is not in the tube while it boils. Boiling kills any cell
    // in the broth, so a heat-proof principle can only reach a live cell that
    // went in afterwards - which is the order s02 gives: the smooth strain is
    // heated until it is dead, "and then" mixed with live rough. For the same
    // reason the smooth cells are drawn alive until the heat starts on them.
    const cells = lab.mixed
      ? [...DEAD_CELLS, ...LIVE_CELLS.map((k, i) => ({ ...k, coat: i === 2 ? coat : coat * 0.7 }))]
      : DEAD_CELLS.map((k) => ({ ...k, dead: lab.heat > 0 }));
    drawTube(ctx, c, TUBE.x, TUBE.y, TUBE.h, TUBE.w, {
      t,
      cells,
      flame: 0.25 + 0.75 * lab.heat,
    });
    // the principle itself, and where it has got to
    const k = lab.travel();
    let px, py;
    if (lab.heatProof) {
      px = TUBE.x - 6 + 12 * k;
      py = 152 + 36 * k + Math.sin(t * 3) * 2;
    } else {
      const kk = Math.min(1, k * 1.2);
      px = TUBE.x - 6 + 12 * kk;
      py = 152 + 26 * kk + kk * kk * 30;
    }
    if (this.stage !== S_SETUP || this._dialled) {
      drawPrinciple(ctx, c, px, py, 1.6, lab.principle, t, { unfold: lab.heatProof ? 0 : lab.heat });
    }
    drawTempDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, lab.heat);
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'the something', 186, 200, { bg: c.accent, size: 14 });
      pill(ctx, c, `dead at ${KILL_C} \u00b0C`, 184, 240, { bg: deadChip(c), size: 14 });
    } else {
      pill(ctx, c, lab.heatProof ? 'heat-proof' : 'a protein', DIAL.x, 200, {
        bg: lab.heatProof ? c.s5 : c.s2, size: 15,
      });
      if (lab.heat > 0.05) pill(ctx, c, `${KILL_C} \u00b0C`, DIAL.x, 240, { bg: c.flame, size: 15 });
    }
    const inTube = lab.phase === 'mix' ? 'live rough goes in'
      : lab.mixed ? 'dead smooth + live rough'
        : lab.heat > 0 ? 'smooth cells, boiling'
          : 'live smooth, to be killed';
    pill(ctx, c, inTube, 132, 300, { bg: c.labelMuted, size: 14 });
  }

  // -- the plate of blood ----------------------------------------------------------------
  _drawPlate(ctx, c, t) {
    const lab = this._lab;
    drawPlate(ctx, c, PLATE.x, PLATE.y, PLATE.rx, PLATE.ry, { sites: SITES, colonies: lab.plateColonies() });
    if (lab.plate) pill(ctx, c, `grows ${lab.plate}`, PLATE.x, 492, { bg: strainColour(c, lab.plate), size: 15 });
    else pill(ctx, c, 'no plate yet', PLATE.x, 492, { bg: c.labelMuted, size: 14 });
  }

  // -- setup: the question, asked before anything moves ------------------------------------
  _drawSetup(ctx, c, t) {
    drawKabir(ctx, c, 580, 176, 0.85, 'think', t);
    pill(ctx, c, `predict: passes ${KILL_C} \u00b0C?`, 556, 240, {
      bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
    });
    pill(ctx, c, 'then read the mouse', 556, 282, { bg: c.labelMuted, size: 14 });
  }

  // -- run and nails: the result panel --------------------------------------------------
  _drawResult(ctx, c, t) {
    const lab = this._lab;
    const nails = this.stage === S_NAILS;
    const top = 12;
    const h = nails ? 318 : 232;
    drawCard(ctx, c, 300, top, 368, h);
    pill(ctx, c, nails ? 'what this nails' : 'the result', 312, top + 22, {
      bg: c.labelMuted, size: 14, align: 'left',
    });
    const coat = lab.coat();
    const rows = [
      ['the mouse', lab.mouse === 'dead' ? 'dies' : lab.mouse === 'alive' ? 'lives' : 'not yet',
        lab.mouse === 'dead' ? c.bad : lab.mouse === 'alive' ? c.good : c.labelMuted],
      ['the rough cells', coat > 0.5 ? 'now coated' : 'bare, no coat', coat > 0.5 ? c.good : c.labelMuted],
      ['what grows', lab.plate ? lab.plate : lab.mouse === 'alive' ? 'no plate yet' : 'not yet',
        lab.plate ? c.good : c.labelMuted],
    ];
    rows.forEach((r, i) => {
      const y = top + 70 + i * 60;
      pill(ctx, c, r[0], 312, y, { bg: c.labelMuted, size: 15, align: 'left' });
      const shown = lab.busy() && i === 0 && lab.phase !== 'mouse' && lab.phase !== 'plate' ? 'not yet' : r[1];
      pill(ctx, c, shown, 486, y, { bg: r[2], size: 15, align: 'left' });
    });
    if (nails) {
      // The verdict belongs to a run, not to the dial. hp is the *selected*
      // principle, which defaults to "a protein", so a learner who reaches the
      // nails without turning anything used to be told "nothing passed" and
      // "a protein is tangled" directly under three rows reading "not yet".
      // Nothing is claimed until the mouse has actually been read.
      const hp = lab.heatProof;
      const ran = !lab.busy() && lab.mouse !== 'unknown';
      if (!ran) {
        pill(ctx, c, 'turn the dial, then read', 484, top + 254, {
          bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
        });
      } else {
        const q1 = popAt(this.age, 0.3);
        if (q1) pill(ctx, c, hp ? 'it survived the heat' : 'nothing passed', 484, top + 254, {
          bg: hp ? c.good : c.bad, size: 15, ...q1,
        });
        const q2 = popAt(this.age, 0.8);
        if (q2) pill(ctx, c, hp ? 'so not a protein' : 'a protein is tangled', 484, top + 292, {
          bg: hp ? c.accent : c.labelMuted, size: 15, ...q2,
        });
      }
    }
    if (this.stage === S_RUN && !this._dialled && !lab.busy()) {
      pill(ctx, c, 'turn the dial', 484, 316, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
