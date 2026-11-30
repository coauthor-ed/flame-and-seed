/**
 * EnergyJarScene - blk-l03-04-02-s02 (observe). Ajji's pan on a flame. The
 * learner pours heat in, says which of the two bins it should go into, and reads
 * the thermometer. Water warms and the number moves. Ice at zero refuses the
 * jiggle bin until the lattice is gone. Water at 100 refuses it too.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens    - the bins are a picture, one dot is many molecules, the flame
 *                puts 550 J into the pan every second.
 *   1 Water   - pour heat into 5 g of water at 20 degrees, assign it to jiggle,
 *                watch the number climb. Oil and iron are on the dial to try.
 *   2 Ice     - the sim refuses jiggle on ice at zero. Switch to grips and the
 *                ice melts with the thermometer dead still.
 *   3 Boiling - water already at 100. Find the second place heat goes in
 *                without moving the temperature.
 *
 * Canvas: molecules that jostle, a lattice that comes apart bond by bond, and
 * energy fluid running down a pipe into one bin or the other. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, drawClockIcon } from '../shared/StoryKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';
import {
  Pan, Crowd, LAY, BIN_TAGS, MASS_G, RATE_J, SUBSTANCES,
  kiloJ, substanceCol, drawContents, drawGlass, drawStove, drawThermometer, drawBin,
  drawBinValue, drawEnergyRun, drawTempCard, drawGauge, drawLog, drawPlateaus,
} from './EnergyJarKit.js';

const S_LENS = 0, S_WATER = 1, S_ICE = 2, S_BOIL = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_ICE, dwellMs: null }],
  [{ idx: S_BOIL, dwellMs: null }],
];

export class EnergyJarScene extends StoryScene {
  static CONTINUOUS = true;   // the molecules never stop jiggling: that IS the model (jiggle is temperature)
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A pan of five grams on a flame, with a crowd of molecules inside and two labelled bins, jiggle and grips. ' +
    'Pour heat in and choose the bin it goes into. Water at 20 degrees takes it into jiggle and the thermometer ' +
    'climbs to 100. Ice at zero refuses the jiggle bin: the heat must go into grips, the ice melts, and the ' +
    'thermometer does not move at all. Water at 100 refuses it as well while it boils.';

  static CONTROLS = [
    { type: 'select', id: 'substance', label: 'In the pan:', options: [
      { value: 'water', label: 'water, 20 \u00b0C' }, { value: 'ice', label: 'ice, 0 \u00b0C' },
      { value: 'oil', label: 'oil, 20 \u00b0C' }, { value: 'iron', label: 'iron, 20 \u00b0C' },
    ] },
    { type: 'button', id: 'jiggle', label: 'Heat to jiggle', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'grips', label: 'Heat to grips', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'pour', label: 'Pour heat' },
    { type: 'button', id: 'stop', label: 'Stop the flame' },
    { type: 'button', id: 'clear', label: 'Empty the pan' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'jiggle';
    this._subKey = 'water';
    this._pan = new Pan('water');
    this._crowd = this._newCrowd();
    this._log = [];
    this._found = { melt: false, boil: false };
    this._note = '';
    this._noteAge = -1;
    this._refused = false;
    this._refuseAge = 9;
    this._acted = false;
    this._hud = this._snap();
    this._hudWait = 0.5;
  }

  _newCrowd() {
    return new Crowd({ box: LAY.crowd, cols: 5, rows: 5, r: 11, seed: 21 });
  }

  // -- The numbers the chips read, held still for a moment after every change ------

  _snap() {
    const p = this._pan;
    return { jig: p.binJiggle, grip: p.binGrips, T: p.T, frac: p.progress };
  }

  _holdHud() { this._hudWait = 0.5; this._hud = this._snap(); }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.fillStyle = c.s2; g.fillRect(x - 18, y - 11, 13, 22); g.fillStyle = c.s5; g.fillRect(x + 5, y - 11, 13, 22); },
        text: 'the bins are a picture', sub: 'no fluid really moves' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.water; g.fill(); },
        text: 'one dot is many molecules', sub: 'the Crowd from II.4' },
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: `the flame puts ${RATE_J} J a second`, sub: 'a real kitchen flame is slower' },
    ];
  }

  // -- Beats -----------------------------------------------------------------------

  enter(stage) {
    this._log = [];
    this._found = { melt: false, boil: false };
    this._refused = false;
    this._refuseAge = 9;
    this._acted = false;
    this._note = '';
    this._noteAge = -1;
    this._subKey = stage === S_ICE ? 'ice' : 'water';
    this._pan.reset(this._subKey);
    this.mode = stage === S_BOIL ? 'grips' : 'jiggle';
    this._crowd = this._newCrowd();
    if (stage === S_BOIL) {
      // Water only reaches 100 degrees if the ice was melted first, so the record
      // already carries the 0 degree plateau. The learner is here for the second.
      this._pan.T = 100;
      this._pan.startT = 0;
      this._pan.binGrips = MASS_G * 334;
      this._pan.binJiggle = MASS_G * 4.18 * 100;
      this._pan.markBoiling();
      this._found.melt = true;
      this._log = [
        { text: 'ice 5 g: 0 \u2192 0 \u00b0C', n: kiloJ(MASS_G * 334), bin: 'grips' },
        { text: 'water: 0 \u2192 100 \u00b0C', n: kiloJ(MASS_G * 4.18 * 100), bin: 'jiggle' },
      ];
      this._acted = true;
    }
    this._holdHud();
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    // Beats 2 and 3 lock the pan to ice at zero and to water at 100, so the
    // select is only offered on the beat whose text names a choice of substance.
    if (id === 'substance') return this.stage !== S_WATER;
    return false;
  }
  isControlDisabled(id) {
    if (id === 'stop') return !this._pan.pouring;
    if (id === 'pour' || id === 'clear') return this._pan.pouring;
    return false;
  }
  getControlValue(id) { return id === 'substance' ? this._subKey : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'substance' && SUBSTANCES[value]) {
      this._subKey = value;
      this._reset();
      this._acted = true;
    } else if (id === 'jiggle' || id === 'grips') {
      this._tryBin(id);
    } else if (id === 'pour') {
      this._start();
    } else if (id === 'stop') {
      this._pan.pouring = false;
    } else if (id === 'clear') {
      this._reset();
    }
    this._holdHud();
    this.requestUiUpdate?.();
  }

  _reset() {
    this._pan.reset(this._subKey);
    this._crowd = this._newCrowd();
    this._log = [];
    this._note = '';
    this._noteAge = -1;
  }

  /** The sim refuses the jiggle bin whenever a change of state is waiting. */
  _tryBin(id) {
    if (id === 'jiggle' && this._pan.blocked()) {
      this._refused = true;
      this._refuseAge = 0;
      this.requestUiUpdate?.();
      return;
    }
    this.mode = id;
    if (id === 'grips' && !this._pan.blocked()) {
      this._note = 'no grips to fill here';
      this._noteAge = 0;
    }
  }

  _start() {
    if (this._pan.pouring) return;
    if (this.mode === 'jiggle' && this._pan.blocked()) {
      this._refused = true;
      this._refuseAge = 0;
      return;
    }
    this._pan.pouring = true;
    this._pan.inRun = 0;
    this._pan.inJiggleRun = 0;
    this._pan.startT = this._pan.T;
    this._acted = true;
    this._refused = false;
    this._note = '';
    this._noteAge = 0;
  }

  // -- Pointer -----------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const b = LAY.bins;
    const near = (box) => p.x > box.x - 12 && p.x < box.x + box.w + 12 && p.y > box.y - 12 && p.y < box.y + box.h + 12;
    if (near(b.jig)) this._tryBin('jiggle');
    else if (near(b.grip)) this._tryBin('grips');
    else if (p.y > 372 && p.y < 404 && p.x > 70 && p.x < 220) {
      if (this._pan.pouring) this._pan.pouring = false; else this._start();
    }
  }

  // -- Frame --------------------------------------------------------------------------

  busy() { return this._pan.pouring; }

  update(d) {
    if (this._refused) this._refuseAge += d;
    if (this._noteAge >= 0) this._noteAge += d;
    if (this._pan.pouring) {
      const ev = this._pan.step(d, this.mode);
      if (ev) this._onEvent(ev);
    }
    const p = this._pan;
    this._crowd.update(d, { temp: p.T, phase: p.phase, frac: p.progress, oneBin: false, broke: false });
    this._hudWait -= d;
    if (this._hudWait <= 0) { this._hudWait = 0.55; this._hud = this._snap(); }
  }

  _onEvent(ev) {
    const p = this._pan;
    const F = (t, n, bin) => ({ text: t, n, bin });
    if (ev === 'melted') {
      this._note = 'melted: 0 \u00b0C held';
      this._log.unshift(F('ice 5 g: 0 \u2192 0 \u00b0C', kiloJ(MASS_G * 334), 'grips'));
      if (!this._found.melt) { this._found.melt = true; this.celebrate(LAY.flame.x, 300, 18); }
    } else if (ev === 'boil-start') {
      this._note = 'at 100 \u00b0C now';
      // The run's own numbers, like the generic branch below. This beat can be
      // reached from water at 20, where the pour really delivered 5\u00b74.18\u00b780, and
      // a hard-coded 0 \u2192 100 would put 2.1 kJ in the record beside a jiggle bin
      // reading 1.7.
      this._log.unshift(F(`water: ${Math.round(p.startT)} \u2192 100 \u00b0C`, kiloJ(p.inRun), 'jiggle'));
    } else if (ev === 'boil-shown') {
      this._note = 'still 100 \u00b0C';
      this._log.unshift(F(`boiled ${Math.round(p.frac * 100)}%`, kiloJ(MASS_G * 2257 * p.frac), 'grips'));
      if (!this._found.boil) { this._found.boil = true; this.celebrate(LAY.bins.grip.x + 80, 250, 30); }
    } else {
      this._note = p.s.capNote;
      this._log.unshift(F(`${p.s.label}: ${Math.round(p.startT)} \u2192 ${Math.round(p.T)} \u00b0C`, kiloJ(p.inRun), 'jiggle'));
    }
    this._noteAge = 0;
    if (this._log.length > 3) this._log.pop();
    this._holdHud();
    this.requestUiUpdate?.();
  }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 302, LAY.bench);

    // the sim's plumbing, behind everything on the right
    drawEnergyRun(ctx, c, {
      riser: LAY.riser, pipe: LAY.pipe, bins: LAY.bins,
      active: this.mode, lit: this._pan.pouring, panTop: LAY.pan.y0 - 8, binTop: LAY.bins.jig.y,
    });

    // the pan and its crowd
    const sub = SUBSTANCES[this._subKey];
    const subc = substanceCol(c, this._subKey);
    drawContents(ctx, c, LAY.pan, { phase: this._pan.phase, col: subc, t, ph: 3, top: this._crowd.top, boiling: this._pan.blocked() && this._pan.phase === 'liquid' });
    this._crowd.draw(ctx, c, t, { col: subc, phase: this._pan.phase, frac: this._pan.progress, mood: this._mood() });
    drawGlass(ctx, c, LAY.pan);
    drawStove(ctx, c, LAY.flame.x, LAY.flame.y, t, this._pan.pouring);
    drawThermometer(ctx, c, LAY.thermo.x, LAY.thermo.yTop, LAY.thermo.yBot, this._hud.T);
    drawSeed(ctx, c, 34, 356, 1.5, t, { ang: 0.05, shoot: 1 });

    if (this.stage === S_LENS) return;

    pill(ctx, c, `${this._pan.name} \u00b7 ${MASS_G} g`, (LAY.pan.x0 + LAY.pan.x1) / 2, LAY.pan.y0 - 22, { bg: subc, size: 15 });

    drawBin(ctx, c, LAY.bins.jig, { ...BIN_TAGS.jig, col: c.s1, value: this._hud.jig, active: this.mode === 'jiggle', gone: false, t });
    drawBin(ctx, c, LAY.bins.grip, { ...BIN_TAGS.grip, col: c.s5, value: this._hud.grip, active: this.mode === 'grips', gone: false, t });
    drawBinValue(ctx, c, LAY.bins.jig, kiloJ(this._hud.jig), c.s1);
    drawBinValue(ctx, c, LAY.bins.grip, kiloJ(this._hud.grip), c.s5);

    drawTempCard(ctx, c, LAY.temp, this._hud.T, { note: this._noteAge >= 0 && this._noteAge < 6 ? this._note : null });
    drawGauge(ctx, c, LAY.gauge, { label: this._gaugeLabel(), frac: this._hud.frac, col: this._pan.blocked() || this._pan.progress > 0 ? c.s5 : c.s1 });
    drawLog(ctx, c, LAY.log, this._log.map((r) => ({ text: r.text, n: r.n, col: r.bin === 'grips' ? c.s5 : c.s1 })));
    drawPlateaus(ctx, c, LAY.plateaus, this._found);

    if (this._refused && this._refuseAge < 2.6) {
      const fade = Math.max(0, 1 - this._refuseAge / 2.6);
      pill(ctx, c, 'no: a change of state is waiting', 648, 60,
        { bg: c.bad, size: 15, align: 'right', alpha: fade, scale: 1 + 0.04 * Math.sin(this._refuseAge * 24) * fade });
    }
    this._drawHint(ctx, c, t);
  }

  _mood() {
    const p = this._pan;
    if (p.blocked()) return 'strain';
    if (p.T > 70) return 'hot';
    return 'ok';
  }

  _gaugeLabel() {
    const p = this._pan;
    if (p.phase === 'gas') return 'steamed';
    if (p.blocked() || p.progress > 0) return p.phase === 'solid' ? 'melting' : 'boiling';
    return 'warming';
  }

  _drawHint(ctx, c, t) {
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    let text = null;
    let bg = c.accent;
    if (this.stage === S_ICE) {
      text = this._refused ? 'now the grips bin' : 'try the jiggle bin on ice';
      bg = this._refused ? c.good : c.accent;
    } else if (this.stage === S_BOIL) {
      text = 'pour, and watch the number';
    } else if (this.stage === S_WATER) {
      text = 'pour heat into the jiggle bin';
    }
    if (!text || (this._acted && !(this.stage === S_ICE && this._refused))) return;
    pill(ctx, c, text, 648, 26, { bg, size: 15, align: 'right', scale: pulse });
  }
}
