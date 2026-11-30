/**
 * EnergyJarScene-labelled - blk-l03-04-02-s03 (explain). The same pan, but
 * pulled apart: the jiggle bin on one side, the grips bin on the other, and the
 * pan in the middle with leaders running into it. Beat 2 replays the whole story
 * of one pour - ice melts at zero with the thermometer dead still, the melt water
 * warms to 100, and then it boils at 100 with the thermometer dead still again.
 * Beat 3 names the heat content enthalpy, and beat 4 nails the two plateaus.
 *
 * Beats (splitSteps counts 5):
 *   0 Two bins - jiggle and grips named with leaders into an ice lattice; a
 *                bracket ties them together as one internal energy.
 *   1 Jiggle   - pour into liquid water: mostly jiggle, the thermometer climbs.
 *   2 Grips    - one scripted pour: 0 degrees flat, then warming, then 100
 *                degrees flat again. All of it grips.
 *   3 Enthalpy - the heat content of a substance at ordinary, constant pressure.
 *   4 Nails    - melting and boiling are all grips and no jiggle.
 *
 * Canvas: the pan in the middle with a bin on each side is the diagram the
 * paragraph describes, and every label has a leader to the thing it names.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, leader, popAt, alpha, mix } from '../shared/StoryKit.js';
import {
  Pan, Crowd, LAB, BIN_TAGS, MASS_G, RATE_J, BOIL_SHOW, SUBSTANCES,
  kiloJ, drawContents, drawGlass, drawStove, drawThermometer, drawBin, drawBinValue,
  drawLabRuns, drawMiniTemp, drawMiniGauge, drawBracket, drawEnthalpyCard,
} from './EnergyJarKit.js';

const S_BINS = 0, S_JIGGLE = 1, S_GRIPS = 2, S_ENTH = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_BINS, dwellMs: null }],
  [{ idx: S_JIGGLE, dwellMs: null }],
  [{ idx: S_GRIPS, dwellMs: null }],
  [{ idx: S_ENTH, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The replay runs at twice the real flame, and says so. */
const RATE = RATE_J * 2;
const MELT_S = (MASS_G * 334) / RATE;          // 1.5 s: ice at zero, thermometer flat
const WARM_S = (MASS_G * 4.18 * 100) / RATE;   // 1.9 s: zero to 100 (beat 2 melts ice at 0)
const BOIL_S = 4.0;                            // then 100 flat again
const SCRIPT_S = MELT_S + WARM_S + BOIL_S;
/**
 * Beat 1 pours into water, and water starts at 20, so its climb is 80 degrees
 * and not 100. WARM_S is the wrong window for it: run the full 1.9 s and the
 * pan reaches 100 a third of a second early, sits on its boiling point for the
 * rest, and the phase-change override hands every one of those joules to grips.
 * The beat would come to rest with the thermometer pinned, 0.4 kJ in the grips
 * bin and the gauge reading "boiling", under a caption that says the
 * thermometer moves. So beat 1 gets its own window, and stops just short.
 */
const WATER_WARM_S = (MASS_G * 4.18 * (100 - SUBSTANCES.water.start)) / RATE;   // 1.5 s: 20 to 100
/** How far short of the boiling point beat 1 stops, so the resting frame is
 *  plainly still climbing rather than sitting on the 100 tick. */
const WATER_WARM_GAP = 0.1;

export class EnergyJarSceneLabelled extends StoryScene {
  static CONTINUOUS = true;   // the molecules never stop jiggling: that IS the model (jiggle is temperature)
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A pan in the middle with a jiggle bin on one side and a grips bin on the other. In liquid water, poured heat ' +
    'goes mostly into jiggle and the thermometer rises. In ice at zero it goes into grips: the lattice comes apart ' +
    'and the thermometer does not move. The melt water then warms to 100, and at 100 it boils with the thermometer ' +
    'still not moving. Chemists call the heat content at ordinary pressure enthalpy: it goes down when a reaction ' +
    'gives out heat and up when it takes heat in.';

  static CONTROLS = [
    { type: 'button', id: 'jiggle', label: 'Heat to jiggle', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'grips', label: 'Heat to grips', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Pour again' },
    { type: 'button', id: 'stop', label: 'Stop the flame' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'giggle';
    this._pan = new Pan('ice');
    this._crowd = new Crowd({ box: LAB.crowd, cols: 5, rows: 5, r: 10, seed: 33 });
    this._found = { melt: false, boil: false };
    this._play = 0;
    this._playing = false;
    this._hud = this._snap();
    this._hudWait = 0.5;
  }

  _snap() {
    const p = this._pan;
    return { jig: p.binJiggle, grip: p.binGrips, T: p.T, frac: p.progress, waiting: p.blocked() };
  }
  // A quarter of a second: the replay runs at 2x, and the readout must not lag
  // the number the learner is watching. Still longer than the draw check's 83 ms.
  _holdHud() { this._hudWait = 0.25; this._hud = this._snap(); }

  // -- Beats -----------------------------------------------------------------------

  enter(stage) {
    this._pan.reset(stage === S_BINS || stage === S_GRIPS ? 'ice' : 'water');
    this._crowd = new Crowd({ box: LAB.crowd, cols: 5, rows: 5, r: 10, seed: 33 });
    this._found = { melt: false, boil: false };
    this._play = 0;
    this._playing = false;
    this.mode = stage === S_BINS || stage === S_JIGGLE ? 'jiggle' : 'grips';
    if (stage === S_JIGGLE) { this._playing = true; this._play = 0; }
    if (stage === S_GRIPS) { this._playing = true; this._play = 0; }
    this._holdHud();
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------

  isControlHidden() { return false; }
  isControlDisabled(id) {
    if (id === 'stop') return !this._playing;
    if (id === 'again') return this._playing;
    return false;
  }

  onControlChange(id) {
    if (this.isControlDisabled(id)) return;
    if (id === 'jiggle' || id === 'grips') {
      this.mode = id;
      if (this._playing) { this._playing = false; this._pan.pouring = false; }
    } else if (id === 'again') {
      this._restart();
    } else if (id === 'stop') {
      this._playing = false;
      this._pan.pouring = false;
    }
    this._holdHud();
    this.requestUiUpdate?.();
  }

  _restart() {
    this._pan.reset(this._pan.key);
    this._crowd = new Crowd({ box: LAB.crowd, cols: 5, rows: 5, r: 10, seed: 33 });
    this._found = { melt: false, boil: false };
    this._play = 0;
    this._playing = true;
    this.mode = this._pan.key === 'ice' ? 'grips' : 'jiggle';
    this._holdHud();
  }

  pointerUp(p) {
    const b = LAB.bins;
    const near = (box) => p.x > box.x - 12 && p.x < box.x + box.w + 12 && p.y > box.y - 12 && p.y < box.y + box.h + 12;
    if (near(b.jig)) this.onControlChange('jiggle');
    else if (near(b.grip)) this.onControlChange('grips');
  }

  // -- Frame --------------------------------------------------------------------------

  busy() { return this._playing; }

  update(d) {
    if (this._playing) this._play += d;
    this._script(d);
    const p = this._pan;
    this._crowd.update(d, { temp: p.T, phase: p.phase, frac: p.progress, oneBin: false, broke: false });
    this._hudWait -= d;
    if (this._hudWait <= 0) { this._hudWait = 0.25; this._hud = this._snap(); }
  }

  /**
   * The scripted pour. Beat 1 is a single jiggle pour into water; beat 2 walks
   * the whole story of one pour into ice: grips while the lattice is going, then
   * jiggle as the melt water warms, then grips again as it boils.
   */
  _script(d) {
    if (!this._playing) return;
    const p = this._pan;
    if (this.stage === S_JIGGLE) {
      this.mode = 'jiggle';
      p.pouring = true;
      p.step(d, 'jiggle', RATE);
      if (this._play > WATER_WARM_S - WATER_WARM_GAP) { this._playing = false; p.pouring = false; }
      return;
    }
    if (this.stage !== S_GRIPS) return;
    const t = this._play;
    p.pouring = true;
    if (t < MELT_S) this.mode = 'grips';
    else if (t < MELT_S + WARM_S) this.mode = 'jiggle';
    else this.mode = 'grips';
    p.step(d, this.mode, RATE);
    if (p.phase === 'liquid' && p.frac > 0 && !this._found.melt) { this._found.melt = true; this.celebrate(LAB.pan.x1 / 2, 250, 16); }
    // stop on the boil only: blocked() is also true all through the melt
    if (t > SCRIPT_S || (p.phase === 'liquid' && p.blocked() && p.frac >= BOIL_SHOW * 0.8)) { this._playing = false; p.pouring = false; }
  }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, LAB.benchX[0], LAB.benchX[1], LAB.bench);

    drawLabRuns(ctx, c, {
      bins: LAB.bins, pan: LAB.pan, rail: LAB.rail, panTop: LAB.pan.y0 - 8,
      active: this.mode, lit: this._playing, t,
    });

    const p = this._pan;
    const subc = SUBSTANCES[p.key].col === 'glass' ? c.glass : c.water;
    drawContents(ctx, c, LAB.pan, {
      phase: p.phase, col: subc, t, ph: 1, top: this._crowd.top,
      boiling: this._playing && this._hud.waiting && p.phase === 'liquid',
    });
    this._crowd.draw(ctx, c, t, { col: subc, phase: p.phase, frac: p.progress, mood: p.blocked() ? 'strain' : (p.T > 70 ? 'hot' : 'ok') });
    drawGlass(ctx, c, LAB.pan);
    drawStove(ctx, c, LAB.flame.x, LAB.flame.y, t, this._playing);
    drawThermometer(ctx, c, LAB.thermo.x, LAB.thermo.yTop, LAB.thermo.yBot, this._hud.T, { ticks: false });

    drawBin(ctx, c, LAB.bins.jig, { ...BIN_TAGS.jig, col: c.s1, value: this._hud.jig, active: this.mode === 'jiggle', gone: false, t });
    drawBin(ctx, c, LAB.bins.grip, { ...BIN_TAGS.grip, col: c.s5, value: this._hud.grip, active: this.mode === 'grips', gone: false, t });
    drawBinValue(ctx, c, LAB.bins.jig, kiloJ(this._hud.jig), c.s1);
    drawBinValue(ctx, c, LAB.bins.grip, kiloJ(this._hud.grip), c.s5);

    drawMiniTemp(ctx, c, LAB.readL, this._hud.T);
    drawMiniGauge(ctx, c, LAB.readR, { label: this._gaugeLabel(), frac: this._hud.frac, col: this._hud.waiting || this._hud.frac > 0 ? c.s5 : c.s1 });

    this._drawLeaders(ctx, c, t);
    this._drawStage(ctx, c, t);
  }

  /** Leader lines from each bin's label into the thing the bin names. */
  _drawLeaders(ctx, c, t) {
    const jig = LAB.bins.jig, grip = LAB.bins.grip;
    const m = this._crowd.m;
    const target = m[Math.floor(m.length * 0.42)] || m[0];
    leader(ctx, jig.x + jig.w - 6, jig.y + 34, target.x + 4, target.y, c.s1, 0.85);
    if (this._pan.phase === 'solid' && this._pan.progress < 0.9) {
      const b = this._crowd.bonds[Math.floor(this._crowd.bonds.length / 2)];
      const a0 = this._crowd.m[b.a], b0 = this._crowd.m[b.b];
      leader(ctx, grip.x + 6, grip.y + 34, (a0.x + b0.x) / 2, (a0.y + b0.y) / 2, c.s5, 0.85);
    }
  }

  _gaugeLabel() {
    const p = this._pan;
    if (p.phase === 'gas') return 'steamed';
    if (this._hud.waiting || this._hud.frac > 0) return p.phase === 'solid' ? 'melting' : 'boiling';
    return 'warming';
  }

  /** The words that belong to this beat, low on the board, out of the way. */
  _drawStage(ctx, c, t) {
    const y1 = LAB.lower, y2 = LAB.lower + 38;
    if (this.stage === S_BINS) {
      drawBracket(ctx, c, LAB.bins.jig.x + LAB.bins.jig.w / 2, LAB.bins.grip.x + LAB.bins.grip.w / 2, y1 + 32, c.labelMuted);
      pill(ctx, c, 'internal energy', 340, y1 + 8, { bg: c.accent, size: 15 });
      pill(ctx, c, 'both, in every substance', 340, LAB.strip, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (this.stage === S_JIGGLE) {
      const q = popAt(this.age, 0.3);
      pill(ctx, c, 'mostly into jiggle', 340, y1, { bg: c.s1, size: 16, ...(q || {}) });
      pill(ctx, c, 'the thermometer moves', 340, y2, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (this.stage === S_GRIPS) {
      const t2 = this._play;
      let top = 'melting at 0 \u00b0C', sub = 'all of it into grips', col = c.s5;
      if (t2 >= MELT_S && t2 < MELT_S + WARM_S) { top = 'warming 0 to 100'; sub = 'now into jiggle'; col = c.s1; }
      else if (t2 >= MELT_S + WARM_S) { top = 'boiling at 100 \u00b0C'; sub = 'all of it into grips'; }
      pill(ctx, c, top, 340, y1, { bg: col, size: 16 });
      pill(ctx, c, sub, 340, y2, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'replay: 2\u00d7 faster', 648, LAB.strip, { bg: c.labelMuted, size: 14, align: 'right' });
      return;
    }
    if (this.stage === S_ENTH) {
      const q = popAt(this.age, 0.2);
      if (q) drawEnthalpyCard(ctx, c, 140, y1 - 8, 400, this.age, 104);
      pill(ctx, c, 'and on the Hill', 648, LAB.strip, { bg: c.accent, size: 14, align: 'right' });
      return;
    }
    // the nails
    const q = popAt(this.age, 0.25);
    if (q) {
      pill(ctx, c, 'melting: all grips', 238, y1, { bg: c.s5, size: 15, ...q });
      pill(ctx, c, 'boiling: all grips', 442, y1, { bg: c.s5, size: 15, ...q });
    }
    const r = popAt(this.age, 0.7);
    if (r) pill(ctx, c, 'and no jiggle at all', 340, y2, { bg: c.accent, size: 15, ...r });
  }
}
