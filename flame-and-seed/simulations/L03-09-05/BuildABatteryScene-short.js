/**
 * BuildABatteryScene (preset: short) - Book III.9.5, "The short circuit".
 * blk-l03-09-05-s02 (observe, 5 beats) and blk-l03-09-05-s03 (what-if, 3 beats).
 * The III.9.1 cell at bench size, hung on a wire with a load between the
 * terminals: a motor lifting a weight, an LED, a bare wire, nothing. One
 * simulated minute per run; the three readouts - work done, heat made, zinc
 * used - are what the learner is asked to read. The diya panel at the right
 * draws the flame as the same circuit, and says so: a drawing.
 *
 * Observe beats (slide paragraphs; splitSteps counts 5):
 *   0 Lens    - the honesty card: the cell as before; work = the weight
 *               lifted, heat = two thermometers; the panel is a drawing, not a fact.
 *   1 Motor   - run one minute. Most of the fall climbs the weight.
 *   2 LED     - run one minute. Light instead of lift.
 *   3 Wire    - run one minute. All heat, zinc fast, work zero; touch the wire.
 *   4 None    - run one minute with no load. No current anywhere - and the
 *               volts are still there, because they belong to the two metals.
 *
 * What-if beats (STEP setup / run / nails):
 *   setup - Kabir stares at the panel. Predict: same zinc, same fall - where
 *           does the energy go?
 *   run   - the dial turns: motor, then the bare wire.
 *   nails - a flame is a short circuit. The verdict pops and the panel lights up.
 *
 * Canvas: electrons pouring through the short, a weight climbing, thermometer
 * columns rising, zinc bitten away - all motion, so canvas. Labels are chips
 * only, and the readout numbers appear once the minute ends, never while they
 * are still changing.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { font, popAt, drawFlame } from '../shared/StoryKit.js';
import {
  Cell, L, LOADS, drawCell, drawChipRow,
} from './ShortCircuitKit.js';

const S_LENS = 0, S_MOTOR = 1, S_LED = 2, S_WIRE = 3, S_NONE = 4;
const W_SETUP = 10, W_RUN = 11, W_NAILS = 12;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_MOTOR, dwellMs: null }],
  [{ idx: S_LED, dwellMs: null }],
  [{ idx: S_WIRE, dwellMs: null }],
  [{ idx: S_NONE, dwellMs: null }],
];
const MAPW = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

function loadChip(c, load) {
  return { motor: c.s5, led: c.warning, wire: c.bad, none: c.s2 }[load] ?? c.s2;
}

export class BuildABatteryScene extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 5: BEAT_STEP_MAP, 3: MAPW };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'The zinc-copper cell on the bench, with a load on the wire between the terminals. Run one simulated minute with ' +
    'the motor: most of the fall lifts the weight and a little warms the water. Run it with the LED: light instead of ' +
    'lift. Run it with a bare wire: the electrons pour through, every bit becomes heat, the zinc is used up much ' +
    'faster, and the work-done readout stays at zero. Run it with no load: no current at all - and the volts are ' +
    'still there, because they are a property of the two metals, not of the path. Beside the bench, a panel draws ' +
    'the diya flame as the same circuit with no wire and no load - a drawing, and the point of the lesson.';

  static CONTROLS = [
    { type: 'select', id: 'load', label: 'Load:', options: [
      { value: 'led', label: 'LED' }, { value: 'motor', label: 'motor with weight' },
      { value: 'wire', label: 'bare wire' }, { value: 'none', label: 'none' },
    ] },
    { type: 'button', id: 'run', label: 'Run one minute' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new Cell();
    this._hold = 0;
    this._endAge = -1;
    this._verdictAge = -1;
    this._hitT = 0;
    this._touched = false;
  }

  // -- Beats -------------------------------------------------------------------------

  enter(stage) {
    const cell = this._cell;
    let load = 'none', auto = false;
    if (stage === S_MOTOR) { load = 'motor'; auto = true; }
    else if (stage === S_LED) { load = 'led'; auto = true; }
    else if (stage === S_WIRE) { load = 'wire'; auto = true; }
    else if (stage === S_NONE) { load = 'none'; auto = true; }
    else if (stage === W_RUN) { load = 'motor'; auto = true; }
    else if (stage === W_NAILS) { load = 'wire'; auto = true; }
    cell.reset({ load });
    this._hold = auto ? 0.5 : 0;
    this._endAge = -1;
    this._verdictAge = -1;
    this._hitT = 0;
    this._touched = false;
  }

  lensRows(c) {
    return [
      { text: 'work: the weight goes up', sub: 'heat: water and wire',
        icon: (ctx, x, y) => {
          ctx.fillStyle = c.s5;
          ctx.fillRect(x - 13, y - 3, 26, 11);
          ctx.strokeStyle = c.labelMuted;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, y - 13);
          ctx.lineTo(x, y - 3);
          ctx.stroke();
        } },
      { text: 'two thermometers', sub: 'one in the water, one on the wire',
        icon: (ctx, x, y) => {
          ctx.fillStyle = c.water;
          ctx.fillRect(x - 2, y - 11, 4, 16);
          ctx.beginPath();
          ctx.arc(x, y + 8, 5, 0, Math.PI * 2);
          ctx.fillStyle = c.flame;
          ctx.fill();
        } },
      { text: 'the diya panel is a drawing', sub: 'not a fact about wicks',
        icon: (ctx, x, y, t) => drawFlame(ctx, c, x, y + 11, 0.4, t) },
    ];
  }

  update(d) {
    if (this._hitT > 0) this._hitT = Math.max(0, this._hitT - d);
    if (this._hold > 0) {
      this._hold -= d;
      if (this._hold <= 0) { this._hold = 0; this._cell.start(); }
    }
    if (this._cell.step(d) === 'end') {
      this._endAge = 0;
      if (this.stage === W_NAILS) {
        this._verdictAge = 0;
        this.celebrate(530, 230, 30);
      }
      this.requestUiUpdate?.();
    }
    if (this._endAge >= 0) this._endAge += d;
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  // A minute always ends; so does every hold. The scene comes to rest,
  // so CONTINUOUS stays false and busy() carries the keepAwake.
  busy() { return this._hold > 0 || this._cell.running || this._hitT > 0; }

  // -- Controls ------------------------------------------------------------------------

  isControlHidden(id) {
    void id;
    return this.stage === S_LENS || this.stage === W_SETUP;
  }

  getControlValue(id) {
    return id === 'load' ? this._cell.load : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'load') this._cell.start(value);
    else if (id === 'run') this._cell.start();
    this._endAge = -1;
    this._hitT = 0;
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const onWire = (Math.abs(p.y - L.topY) < 13 && p.x > L.znX - 10 && p.x < L.bendX + 12)
      || (Math.abs(p.y - L.midY) < 13 && p.x > L.cuX - 10 && p.x < L.bendX + 12);
    if (onWire) { this._hitT = 1.4; this._touched = true; return; }
    if (Math.hypot(p.x - L.loadX, p.y - L.topY) < 32) {
      this._cell.start();
      this._endAge = -1;
    }
  }

  // -- Frame ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    const cell = this._cell, st = this.stage;
    const showRead = st !== S_LENS && st !== W_SETUP;
    const nailed = st === W_NAILS && cell.load === 'wire' && this._endAge >= 0.2;
    drawCell(ctx, c, cell, t, {
      readout: showRead ? { endAge: this._endAge } : null,
      panel: { accent: st === W_SETUP || st === W_NAILS, link: nailed },
    });

    // The settled temperatures, read once the minute has ended.
    if (showRead && this._endAge >= 0.2) {
      ctx.textAlign = 'center';
      ctx.font = font(c, 800, 12);
      const a = popAt(this._endAge, 0.2), b = popAt(this._endAge, 0.35);
      if (a) {
        ctx.globalAlpha = a.alpha;
        ctx.fillStyle = c.label;
        ctx.fillText(`+${cell.waterC.toFixed(1)} \u00b0C`, L.waterTh.x, L.waterY - 52);
      }
      if (b) {
        ctx.globalAlpha = b.alpha;
        ctx.fillStyle = c.label;
        ctx.fillText(`+${Math.round(cell.wireC)} \u00b0C`, L.wireTh.x, L.wireTh.y + 80);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }

    // Two chip rows under the panel: one prompt at a time, and the load's name.
    const row1 = [], row2 = [];
    let verdict = null;
    if (this._verdictAge >= 0) {
      verdict = { text: 'a flame = a short circuit', bg: c.good, size: 15, pop: popAt(this._verdictAge, 0) };
      // Matches the panel's own standing chip ("all of it: heat + light"):
      // a claim of heat alone would contradict the slide it sits beside.
      row2.push({ text: 'the fall goes to heat + light', bg: c.s2, size: 12, pop: popAt(this._verdictAge, 0.5) });
    } else if (st === W_SETUP) {
      row1.push({ text: 'where does the energy go?', bg: c.accent, pulse: true });
    } else if (st === W_RUN && this._endAge >= 0 && cell.load === 'motor') {
      row1.push({ text: 'turn the dial: bare wire', bg: c.accent, pulse: true });
    } else if (st === S_WIRE && this._hitT > 0) {
      row1.push({ text: cell.load === 'wire' ? 'hot, not warm' : 'warm', bg: c.bad });
    } else if (st === S_WIRE && this._endAge >= 0 && !this._touched) {
      row1.push({ text: 'touch the wire', bg: c.accent, pulse: true });
    } else if (st === S_NONE && this._endAge >= 0.6) {
      // Opening the path kills the current, not the volts: III.9.2's reading
      // is a property of the two metals, so the meter would still read 1.1 V
      // across the open strips. Two short chips, one per row - the full
      // sentence will not fit the 260px the chip rows have.
      row1.push({ text: 'no path, no current', bg: c.bad, pop: popAt(this._endAge, 0.6) });
      row2.push({ text: 'the volts are still there', bg: c.s2, size: 12, pop: popAt(this._endAge, 0.8) });
    }
    // The load's name rides the row whenever a run is on the table; the lens
    // beat has no run to name - and the pre-beat paint of this stage must not
    // put a chip in row 1 that the 3-beat slide's beat 0 would then share.
    drawChipRow(ctx, c, verdict ? [verdict] : row1, L.chipY[0],
      st === S_LENS ? null : { text: LOADS[cell.load].name, bg: loadChip(c, cell.load) }, t);
    drawChipRow(ctx, c, row2, L.chipY[1], null, t);
  }
}