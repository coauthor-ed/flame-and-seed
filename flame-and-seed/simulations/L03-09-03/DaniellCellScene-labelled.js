/**
 * DaniellCellScene-labelled - blk-l03-09-03-s04 (explain). One beat per paragraph:
 * the energy a cell delivers is its volts times the charge that fell; that energy
 * is free energy, and a voltmeter reads the same number the Hill was drawing;
 * the two beakers keep the half-reactions clean and the strips lose and gain mass
 * exactly as the charge predicts; the paper strip is the salt bridge and pulling
 * it out kills the lamp; this is the Daniell cell, and it ran the first telegraph
 * wires; and the takeaway, volts times charge.
 *
 * Beats (splitSteps() counts 6):
 *   0 Volts x charge - two dials. A steep fall for a few electrons is little; a
 *                       gentle fall for a great many is more. The discovery fires
 *                       confetti when the learner puts those two together.
 *   1 Free energy   - the Hill's drop, and a meter on the wire reading the same
 *                       1.1 V. "Run it again" rolls the ball down again.
 *   2 Mass          - the same cell, with a charge dial: the strips thin and plate
 *                       in step with it, and one mole of electrons is 96 500 C.
 *   3 Salt bridge   - pull the bridge out mid-run: the lamp dies at once.
 *   4 Telegraph     - 1836 to 1866: a key, a wire and a sounder, a tray of cells.
 *   5 Nail          - the takeaway, with the two dials still live.
 *
 * Canvas: the ball down the Hill, the drifting ions, the pulse on the wire are all
 * continuous motion, so canvas. Chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, rr, darken, drawWall, drawShelf } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Cell, LAY, FALLS, ELECTRONS, F_PER_MOL, ZN_PER_MOL_G, ZN_PER_C, CU_PER_C,
  drawCell, drawTerm, drawOp, drawMeter, drawVoltsHill, drawElectronTray, drawTelegraph,
  drawJarCell, drawMark, drawCellCard, cellRows, fmtC, fmtG, fmtJ,
} from './DaniellCellKit.js';

const S_MULT = 0, S_FREE = 1, S_MASS = 2, S_BRIDGE = 3, S_HISTORY = 4, S_NAIL = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_MULT, dwellMs: null }],
  [{ idx: S_FREE, dwellMs: null }],
  [{ idx: S_MASS, dwellMs: null }],
  [{ idx: S_BRIDGE, dwellMs: null }],
  [{ idx: S_HISTORY, dwellMs: null }],
  [{ idx: S_NAIL, dwellMs: null }],
];

const TERM = { w: 152, h: 96, y: 118, xs: [58, 264, 470] };
const SWEEP_C = 2160;            // six hours at 100 mA
const HILL = { x0: 48, x1: 396, y: 244 };
const TG = { x0: 128, x1: 596, y: 196 };

export class DaniellCellSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy() - only the replays move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Energy from a cell is its volts multiplied by the charge that passed, so a steep fall with a few ' +
    'electrons gives little and a gentle fall with a great many gives more. Those volts are the free-energy ' +
    'drop of the reaction per unit of charge, which is the number the Hill was drawing and the number a ' +
    'voltmeter reads. The two beakers keep the half-reactions clean: the zinc strip dissolves and the copper strip ' +
    'plates, and their masses follow the charge, with one mole of electrons taking half a mole of zinc off. ' +
    'The paper strip is the salt bridge that lets ions cross and balance the two beakers; pull it out and the ' +
    'lamp dies at once. This two-beaker cell is Daniell cell, which ran the first telegraph wires.';

  static CONTROLS = [
    // The first option of each select is the one the constructor starts on, so it
    // is listed first: the bar mounts on options[0] and must agree with the model.
    { type: 'select', id: 'volts', label: 'The fall:', options: [
      { value: 'cell', label: 'this cell: 1.1 V' },
      { value: 'steep', label: 'steep: 1.5 V' },
      { value: 'gentle', label: 'gentle: 0.6 V' },
    ] },
    { type: 'select', id: 'charge', label: 'Electrons:', options: [
      { value: 'some', label: 'some: 60 C' },
      { value: 'few', label: 'a few: 6 C' },
      { value: 'many', label: 'a great many: 600 C' },
    ] },
    { type: 'slider', id: 'mass', label: 'Charge passed:', min: 0, max: 2500, step: 10, value: 0, suffix: ' C' },
    { type: 'button', id: 'again', label: 'Run it again' },
    { type: 'button', id: 'out', label: 'Pull the bridge' },
    { type: 'button', id: 'back', label: 'Put the bridge back' },
  ];

  constructor(container, config) {
    super(container, config);
    this._fall = 'cell';
    this._many = 'some';
    this._cell = new Cell();
    this._ph = 0;
    this._seq = null;        // { kind, t, dur } - the replay running now
    this._bOut = 0;
    this._pulled = false;
    this._found = false;
    this._verdictAge = -1;
    this._wait = 0;
  }

  // -- Beats ---------------------------------------------------------------------------

  enter(stage) {
    this._cell.reset();
    this._ph = 0;
    this._seq = null;
    this._bOut = 0;
    this._pulled = false;
    this._verdictAge = -1;
    if (stage === S_MASS) this._cell.setCharge(0);
    if (stage === S_BRIDGE) { this._cell.glow = 1; this._wait = 0.6; }
  }

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'volts') return st !== S_MULT && st !== S_FREE && st !== S_NAIL;
    if (id === 'charge') return st !== S_MULT && st !== S_NAIL;
    if (id === 'mass') return st !== S_MASS;
    if (id === 'again') return st !== S_FREE && st !== S_MASS && st !== S_HISTORY;
    if (id === 'out') return st !== S_BRIDGE;
    if (id === 'back') return st !== S_BRIDGE || !this._pulled;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'out' || id === 'back') return false;
    return this._seq != null || this._cell.running || this._cell.settling;
  }

  getControlValue(id) {
    if (id === 'volts') return this._fall;
    if (id === 'charge') return this._many;
    if (id === 'mass') return Math.min(2500, Math.round(this._cell.Q / 10) * 10);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'volts') this._fall = value;
    else if (id === 'charge') {
      this._many = value;
      if (this._fall === 'gentle' && value === 'many' && !this._found) {
        this._found = true;
        this.celebrate(TERM.xs[2] + TERM.w / 2, TERM.y - 10, 30);
      }
    } else if (id === 'mass') {
      this._seq = null;
      this._cell.setCharge(value);
    } else if (id === 'again') {
      if (this.stage === S_FREE) this._seq = { kind: 'hill', t: 0, dur: 1.6 };
      else if (this.stage === S_MASS) this._seq = { kind: 'sweep', t: 0, dur: 6 };
      else if (this.stage === S_HISTORY) this._seq = { kind: 'key', t: 0, dur: 2.6 };
    } else if (id === 'out') {
      this._pulled = true;
      this._verdictAge = 0;
      this._cell.pullBridge();
    } else if (id === 'back') {
      this._pulled = false;
      this._cell.putBridge();
      this._startRun();
    }
    this.requestUiUpdate?.();
  }

  /** The cell starts a beat and a half after the stage begins, so the pull can be mid-run. */
  _startRun() { this._wait = 0.6; }

  // -- Pointer ------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage !== S_BRIDGE || this._pulled) return;
    if (p.x > LAY.lx + 40 && p.x < LAY.rx - 40 && p.y > LAY.bridgeY - 26 && p.y < LAY.bridgeSag + 24) {
      this._pulled = true;
      this._verdictAge = 0;
      this._cell.pullBridge();
      this.requestUiUpdate?.();
    }
  }

  // -- Model --------------------------------------------------------------------------

  busy() {
    if (this._seq) return true;
    if (this._cell.running || this._cell.settling) return true;
    if (this._wait > 0) return true;
    if (Math.abs(this._bOut - (this._pulled ? 1 : 0)) > 0.002) return true;
    if (this._verdictAge >= 0 && this._verdictAge < 1.4) return true;
    return false;
  }

  update(d) {
    const cell = this._cell;
    if (cell.running) this._ph += d;
    cell.step(d);
    if (this._wait > 0) {
      this._wait -= d;
      if (this._wait <= 0 && this.stage === S_BRIDGE && !this._pulled) this._cell.run(60, 4);
    }
    if (this._seq) {
      this._seq.t += d;
      if (this._seq.kind === 'sweep') cell.setCharge(Math.min(SWEEP_C, (this._seq.t / this._seq.dur) * SWEEP_C));
      if (this._seq.t >= this._seq.dur) this._seq = null;
    }
    const bt = this._pulled ? 1 : 0;
    if (Math.abs(this._bOut - bt) > 0.002) {
      this._bOut += Math.sign(bt - this._bOut) * Math.min(Math.abs(bt - this._bOut), d / 0.5);
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  // -- Draw ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, 'volts \u00d7 charge', 20, 28, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this.stage === S_MULT) this._mult(ctx, c, t);
    else if (this.stage === S_FREE) this._free(ctx, c, t);
    else if (this.stage === S_MASS) this._mass(ctx, c, t);
    else if (this.stage === S_BRIDGE) this._bridge(ctx, c, t);
    else if (this.stage === S_HISTORY) this._history(ctx, c, t);
    else this._nail(ctx, c, t);
  }

  /** The three terms, with the two dials under them. */
  _terms(ctx, c, o = {}) {
    const f = FALLS[this._fall], q = ELECTRONS[this._many];
    const e = f.v * q.q;
    drawTerm(ctx, c, TERM.xs[0], TERM.y, TERM.w, TERM.h, { value: `${f.v.toFixed(1)} V`, label: 'volts', col: c.s2 });
    drawOp(ctx, c, TERM.xs[0] + TERM.w + 27, TERM.y + TERM.h / 2, '\u00d7');
    drawTerm(ctx, c, TERM.xs[1], TERM.y, TERM.w, TERM.h, { value: fmtC(q.q), label: 'charge', col: c.s1 });
    drawOp(ctx, c, TERM.xs[1] + TERM.w + 27, TERM.y + TERM.h / 2, '=');
    drawTerm(ctx, c, TERM.xs[2], TERM.y, TERM.w, TERM.h,
      { value: fmtJ(e), label: 'energy', col: c.s3, glow: true });
    return { f, q, e };
  }

  // Beat 0: volts times charge, and the claim in two halves.
  _mult(ctx, c, t) {
    drawShelf(ctx, c, 8, 672, 372);
    const { f, q } = this._terms(ctx, c);
    // Left: the drop, as a Hill. Right: the charge, as a tray of electrons.
    const drop = f.drop * 0.62;
    drawVoltsHill(ctx, c, 30, 350, 296, drop, 1, { bottom: 356, col: c.s2 });
    pill(ctx, c, 'the steepness', 190, 250, { bg: c.s2, size: 15 });
    drawElectronTray(ctx, c, 384, 262, 236, q.dots);
    pill(ctx, c, `${fmtC(q.q)} fell`, 502, 240, { bg: c.s1, size: 15 });
    pill(ctx, c, 'how many', 502, 336, { bg: c.labelMuted, size: 14 });
    // The claim, in two halves.
    pill(ctx, c, 'a steep fall, a few: little', 330, 424, { bg: c.labelMuted, size: 15 });
    if (this._found) {
      const p = popAt(this.age, 0.2);
      if (p) pill(ctx, c, 'a gentle fall, a great many: more', 330, 466,
        { bg: c.good, size: 17, display: true, ...p });
    } else {
      pill(ctx, c, 'try a gentle fall and a great many', 330, 466,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // Beat 1: the free-energy drop, and the meter that reads the same number.
  _free(ctx, c, t) {
    drawShelf(ctx, c, 8, 672, 402);
    const f = FALLS[this._fall];
    const k = this._seq?.kind === 'hill' ? Math.min(1, this._seq.t / this._seq.dur) : 1;
    const yR = HILL.y + f.drop;
    drawVoltsHill(ctx, c, HILL.x0, HILL.x1, HILL.y, f.drop, k, { col: c.s3, bottom: 392 });
    pill(ctx, c, 'before', HILL.x0 + 46, HILL.y + 32, { bg: c.s1, size: 15 });
    pill(ctx, c, 'after', HILL.x1 - 48, yR + 30, { bg: c.s3, size: 15 });
    pill(ctx, c, 'free energy falls', 238, 146, { bg: c.s3, size: 15 });
    pill(ctx, c, `the fall: ${f.v.toFixed(1)} V`, 104, 206, { bg: c.s2, size: 15 });
    // The meter, on its own, reading the same number. No wire is drawn across the
    // Hill and the meter: a plain wire would short the cell, which is the s03 beat
    // with the bare wire on the load dial, and a voltmeter reads the cell's volts
    // only because it draws almost nothing.
    drawMeter(ctx, c, 556, 232, f.v, { w: 132, h: 64, leads: false });
    pill(ctx, c, 'a voltmeter', 556, 310, { bg: c.labelMuted, size: 15 });
    const p = popAt(this.age, 0.5);
    if (p) pill(ctx, c, 'the same number', 556, 344, { bg: c.good, size: 15, ...p });
  }

  // Beat 2: the strips change mass exactly as the charge says.
  _mass(ctx, c, t) {
    const cell = this._cell;
    const q = cell.Q;
    drawCell(ctx, c, { cell, t, ph: this._ph, labels: false });
    pill(ctx, c, 'Zn strip', LAY.lx, 424, { bg: c.s3, size: 15 });
    pill(ctx, c, 'Cu strip', LAY.rx, 424, { bg: c.s8, size: 15 });
    drawCellCard(ctx, c, LAY.col.x, 24, LAY.col.w, [
      { label: 'charge', value: fmtC(q), col: c.s1 },
      { label: 'zinc lost', value: fmtG(q * ZN_PER_C), col: c.s3 },
      { label: 'copper plated', value: fmtG(q * CU_PER_C), col: c.s8 },
    ], { title: 'the charge passed' });
    pill(ctx, c, `${F_PER_MOL} C = 1 mol e-`, 530, 200, { bg: c.s1, size: 15 });
    pill(ctx, c, `= ${ZN_PER_MOL_G} g of zinc`, 530, 236, { bg: c.s3, size: 15 });
    if (q < 5) {
      pill(ctx, c, 'turn the charge dial', 530, 300,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      drawMark(ctx, c, 648, 190, true);
    }
    pill(ctx, c, this._seq?.kind === 'sweep' ? '6 h of cell in 6 s' : `${fmtC(q)} passed`,
      203, 462, { bg: this._seq?.kind === 'sweep' ? c.labelMuted : c.s1, size: 15 });
  }

  // Beat 3: the paper strip is the salt bridge.
  _bridge(ctx, c, t) {
    const cell = this._cell;
    drawCell(ctx, c, { cell, t, ph: this._ph, out: this._bOut });
    pill(ctx, c, 'zinc ions pile up', LAY.lx, 462, { bg: c.s3, size: 14 });
    pill(ctx, c, 'copper ions go', LAY.rx, 462, { bg: c.s8, size: 14 });
    drawCellCard(ctx, c, LAY.col.x, 24, LAY.col.w, cellRows(cell, c), { title: 'the cell' });
    if (!this._pulled) {
      pill(ctx, c, 'pull the bridge', 530, 250,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const p = popAt(this._verdictAge, 0.1);
      if (p) pill(ctx, c, 'the lamp dies at once', 530, 250, { bg: c.bad, size: 15, ...p });
      pill(ctx, c, 'the charge stops here', 530, 290, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, 'ions stranded each side', 530, 330, { bg: c.labelMuted, size: 15 });
      drawMark(ctx, c, 648, 250, false);
    }
  }

  // Beat 4: 1836 to 1866, and the wires this cell ran.
  _history(ctx, c, t) {
    const k = this._seq?.kind === 'key' ? Math.min(1, this._seq.t / this._seq.dur) : 1;
    pill(ctx, c, '1836', 120, 60, { bg: c.s2, size: 15 });
    pill(ctx, c, '30 years', 340, 60, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, '1866', 566, 60, { bg: c.s1, size: 15 });
    ctx.save();
    ctx.setLineDash([5, 7]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(168, 60); ctx.lineTo(292, 60);
    ctx.moveTo(388, 60); ctx.lineTo(514, 60);
    ctx.stroke();
    ctx.restore();
    drawTelegraph(ctx, c, { x0: TG.x0, x1: TG.x1, y: TG.y, k });
    pill(ctx, c, 'a cell like this one ran the wires', 340, 336, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'Daniell\'s two beakers', 130, 386, { bg: c.s2, size: 15 });
    pill(ctx, c, 'the Atlantic cable', 566, 386, { bg: c.s1, size: 15 });
    // A tray of cells, the way a telegraph line was powered.
    rr(ctx, 48, 440, 210, 56, 8);
    ctx.fillStyle = darken(c.wood, 0.42);
    ctx.fill();
    rr(ctx, 48, 434, 210, 56, 8);
    ctx.fillStyle = darken(c.wood, 0.24);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const hot = k > 0.2 + i * 0.2;
      drawJarCell(ctx, c, 100 + i * 54, 490, 0.7, { leftHot: hot, rightHot: hot });
    }
    pill(ctx, c, 'a tray of cells', 153, 508, { bg: c.labelMuted, size: 14 });
  }

  // Beat 5: the takeaway, with both dials still live.
  _nail(ctx, c, t) {
    drawShelf(ctx, c, 8, 672, 424);
    this._terms(ctx, c);
    pill(ctx, c, 'volts: the free-energy drop', 340, 262, { bg: c.s2, size: 15 });
    pill(ctx, c, 'charge: how many electrons fell', 340, 302, { bg: c.s1, size: 15 });
    drawKabir(ctx, c, 596, 424, 0.62, this._found ? 'proud' : 'think', t);
    pill(ctx, c, 'Kabir', 596, 330, { bg: c.s4, size: 14 });
    const p = popAt(this.age, 0.3);
    if (p) pill(ctx, c, 'volts \u00d7 charge = energy', 330, 372,
      { bg: c.good, size: 20, display: true, ...p });
  }
}
