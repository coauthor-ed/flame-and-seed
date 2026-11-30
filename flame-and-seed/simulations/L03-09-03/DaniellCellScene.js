/**
 * DaniellCellScene - blk-l03-09-03-s03 (observe). Run Ajji's 1836 Daniell cell on
 * the bench: a zinc strip in zinc sulphate, a copper strip in copper sulphate, a
 * wire over the top through a lamp, and a paper salt bridge between the two
 * liquids. Read volts, charge and energy after a minute and after ten minutes,
 * weigh both strips before and after a long run, then pull the bridge out
 * mid-run and watch the lamp die.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - the beakers and bridge are real-sized; the time is squeezed; the
 *               cut-away shows ions; the lamp is a stand-in, not a real LED.
 *   1 Minute  - pick a load, run the cell for a minute, read volts / charge /
 *               energy.
 *   2 Ten min - run on to ten minutes: the volts do not move, the charge does.
 *   3 Weigh   - weigh both strips, run six hours, weigh them again: 0.7 g off the
 *               zinc, 0.7 g onto the copper.
 *   4 Bridge  - the cell runs; pull the salt bridge and the lamp dies at once.
 *
 * Canvas: the run, the drifting ions and the electrons in the wire are all
 * continuous motion, so canvas. Chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawClockIcon } from '../shared/StoryKit.js';
import { drawRunLog } from '../shared/HillKit.js';
import { drawBalance, grams } from '../shared/LabKit.js';
import {
  Cell, LAY, BAL, RUN, LOADS, drawCell, drawIon, drawCellCard, cellRows, drawMark,
  fmtC, fmtJ, znMass, cuMass,
} from './DaniellCellKit.js';

const S_LENS = 0, S_MINUTE = 1, S_TENMIN = 2, S_WEIGH = 3, S_BRIDGE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_MINUTE, dwellMs: null }],
  [{ idx: S_TENMIN, dwellMs: null }],
  [{ idx: S_WEIGH, dwellMs: null }],
  [{ idx: S_BRIDGE, dwellMs: null }],
];

/** The weighing, as a timeline of wall seconds: [from, to, what]. */
const WEIGH_STEPS = [
  [0.0, 0.6, 'znOut'], [0.6, 0.9, 'hold'], [0.9, 1.5, 'znBack'],
  [1.5, 2.1, 'cuOut'], [2.1, 2.4, 'hold'], [2.4, 3.0, 'cuBack'],
  [3.0, 9.0, 'run'],
  [9.0, 9.6, 'znOut'], [9.6, 9.9, 'hold'], [9.9, 10.5, 'znBack'],
  [10.5, 11.1, 'cuOut'], [11.1, 999, 'cuStay'],
];
const WEIGH_END = 12.0;

export class DaniellCellScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy() - only the runs move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A Daniell cell: a zinc strip in zinc sulphate on the left and a copper strip in copper sulphate on the ' +
    'right, joined by a wire through a lamp and a paper salt bridge between the liquids. Run it for a minute ' +
    'and it passes 6 coulombs at 1.1 volts, which is 6.6 joules. Ten minutes gives ten times the charge and ' +
    'the same volts. After six hours the zinc strip is 0.7 grams lighter and the copper strip 0.7 grams ' +
    'heavier. Pull the salt bridge out and the lamp goes out at once.';

  static CONTROLS = [
    { type: 'select', id: 'load', label: 'Load:', options: [
      { value: 'lamp', label: 'lamp' },
      { value: 'motor', label: 'motor' },
      { value: 'bare', label: 'bare wire' },
    ] },
    { type: 'button', id: 'minute', label: 'Run 1 min' },
    { type: 'button', id: 'ten', label: 'Run to 10 min' },
    { type: 'button', id: 'weigh', label: 'Weigh the strips' },
    { type: 'button', id: 'out', label: 'Pull the bridge' },
    { type: 'button', id: 'back', label: 'Put the bridge back' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new Cell();
    this._ph = 0;          // electron and ion phase, advanced only while the cell runs
    this._log = [];
    this._run = null;      // the run label for the row the log will take
    this._verdictAge = -1;
    this._pulledAge = -1;
    this._weighT = -1;
    this._weighDone = false;
    this._bOut = 0;
    this._pulled = false;
    this._wait = 0;
    this._cheered = false;
    this._last = -1;
  }

  // -- The Lens ------------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'time: 6 h of cell in 6 s', sub: 'a real run takes hours' },
      { icon: (g, x, y) => drawIon(g, c, x, y, 11, c.s3, 1), text: 'the cut-away shows the ions', sub: 'real ions are too small to see' },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 13, Math.PI, 0);
          g.lineTo(x + 13, y + 2);
          g.quadraticCurveTo(x, y + 8, x - 13, y + 2);
          g.closePath();
          g.fillStyle = c.warning;
          g.fill();
        },
        text: 'the lamp is a stand-in',
        sub: 'one cell is 1.1 V; a real red LED wants about 2',
      },
    ];
  }

  // -- Beats ---------------------------------------------------------------------------

  enter(stage) {
    // "Run for ten minutes. Read again" needs the minute's reading, so the same
    // cell and the same run log carry over from the minute beat. Every other move
    // starts fresh, which is what a resumed lesson (landing straight on any beat)
    // has to render correctly.
    const keep = stage === S_TENMIN && this._last === S_MINUTE;
    this._last = stage;
    if (!keep) {
      this._cell.reset();
      this._ph = 0;
      this._log = [];
      this._run = null;
      this._verdictAge = -1;
      this._pulledAge = -1;
      this._weighT = -1;
      this._weighDone = false;
      this._bOut = 0;
      this._pulled = false;
      this._cheered = false;
    }
    this._wait = stage === S_BRIDGE ? 0.5 : 0;
  }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'load') return st !== S_MINUTE && st !== S_TENMIN && st !== S_WEIGH;
    if (id === 'minute') return st !== S_MINUTE && st !== S_TENMIN;
    if (id === 'ten') return st !== S_TENMIN;
    if (id === 'weigh') return st !== S_WEIGH;
    if (id === 'out') return st !== S_BRIDGE;
    if (id === 'back') return st !== S_BRIDGE || !this._pulled;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'out' || id === 'back') return false;    // the pull is meant to be mid-run
    if (this._weighT >= 0) return true;
    return this._cell.running || this._cell.settling;
  }

  getControlValue(id) {
    return id === 'load' ? this._cell.load : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const cell = this._cell;
    if (id === 'load') {
      cell.load = value;
      cell.hold();
    } else if (id === 'minute') {
      this._startRun(RUN.minute);
    } else if (id === 'ten') {
      this._startRun(RUN.ten);
    } else if (id === 'weigh') {
      cell.load = 'lamp';
      this._weighT = 0;
      this._weighDone = false;
      this._run = { label: RUN.long.label, at: 3.0 };
    } else if (id === 'out') {
      this._pull();
    } else if (id === 'back') {
      this._pulled = false;
      cell.putBridge();
      this._startRun(RUN.minute);
    }
    this.requestUiUpdate?.();
  }

  _pull() {
    this._pulled = true;
    this._pulledAge = 0;
    this._wait = 0;
    this._cell.pullBridge();
  }

  _startRun(r) {
    if (this._cell.cs >= r.cellS) { this._verdictAge = 0; return; }   // already there: just re-read
    this._cell.run(r.cellS, r.play);
    this._run = { label: r.label, at: this._clock };
  }

  // -- Pointer ------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage !== S_BRIDGE || this._pulled) return;
    // The salt bridge, lying between the two beakers.
    if (p.x > LAY.lx + 40 && p.x < LAY.rx - 40 && p.y > LAY.bridgeY - 26 && p.y < LAY.bridgeSag + 24) {
      this._pull();
      this.requestUiUpdate?.();
    }
  }

  // -- Model --------------------------------------------------------------------------

  busy() {
    if (this._weighT >= 0 && !this._weighDone) return true;
    if (this._wait > 0) return true;
    if (Math.abs(this._bOut - (this._pulled ? 1 : 0)) > 0.002) return true;
    if (this._pulledAge >= 0 && this._pulledAge < 1.2) return true;
    return this._cell.running || this._cell.settling;
  }

  update(d) {
    const cell = this._cell;
    if (cell.running) this._ph += d;
    if (cell.step(d) === 'done') this._logRun();
    if (this._weighT >= 0 && !this._weighDone) this._weigh(d);
    if (this._wait > 0) {
      this._wait -= d;
      if (this._wait <= 0 && !this._pulled) this._startRun(RUN.minute);
    }
    const bt = this._pulled ? 1 : 0;
    if (Math.abs(this._bOut - bt) > 0.002) {
      this._bOut += Math.sign(bt - this._bOut) * Math.min(Math.abs(bt - this._bOut), d / 0.5);
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._pulledAge >= 0) this._pulledAge += d;
    if (this.stage === S_TENMIN && this._verdictAge >= 0 && this._log.length >= 2 && !this._cheered) {
      this._cheered = true;
      this.celebrate(LAY.col.x + LAY.col.w / 2, 120, 28);
    }
  }

  _logRun() {
    const cell = this._cell;
    this._log.push({
      text: `${LOADS[cell.load].label} \u00b7 ${this._run?.label ?? 'run'}`,
      n: `${fmtC(cell.charge)} \u00b7 ${fmtJ(cell.energyJ)}`,
      q: cell.charge, e: cell.energyJ, v: cell.volts,
    });
    this._run = null;
    this._verdictAge = 0;
    this.requestUiUpdate?.();
  }

  /** The weighing timeline: where each strip is and whether the run is going. */
  _weighState() {
    const t = this._weighT;
    if (t < 0) return { znK: 0, cuK: 0, on: null, live: false, done: false };
    let znK = 0, cuK = 0, on = null;
    for (const [t0, t1, what] of WEIGH_STEPS) {
      if (t < t0 || t >= t1) continue;
      const k = (t - t0) / (t1 - t0);
      if (what === 'znOut') { znK = k; on = 'zn'; }
      else if (what === 'znBack') { znK = 1 - k; }
      else if (what === 'cuOut') { cuK = k; on = 'cu'; }
      else if (what === 'cuBack') { cuK = 1 - k; }
      else if (what === 'cuStay') { cuK = 1; on = 'cu'; }
    }
    return { znK, cuK, on, live: true, done: this._weighDone };
  }

  _weigh(d) {
    this._weighT += d;
    if (this._run && this._weighT >= this._run.at && !this._cell.running) {
      this._cell.run(RUN.long.cellS, RUN.long.play);
    }
    if (this._weighT >= WEIGH_END && !this._weighDone) {
      this._weighT = WEIGH_END;
      this._weighDone = true;
      this._verdictAge = 0;
      this.requestUiUpdate?.();
    }
  }

  // -- Draw ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this._weighState();
    drawCell(ctx, c, {
      cell: this._cell, t, ph: this._ph, out: this._bOut,
      znK: st.znK, cuK: st.cuK, onBalance: st.on,
      meter: this.stage !== S_LENS,
    });
    if (this.stage === S_WEIGH) this._balance(ctx, c, st);
    pill(ctx, c, 'Daniell cell', 20, 28, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this.stage === S_LENS) return;
    this._rightColumn(ctx, c, t, st);
  }

  /** Ajji's balance, with whatever strip is lying on it. */
  _balance(ctx, c, st) {
    const cell = this._cell;
    const onZn = st.on === 'zn', onCu = st.on === 'cu';
    const reading = onZn ? znMass(cell) : onCu ? cuMass(cell) : 0;
    drawBalance(ctx, c, BAL.x, BAL.y, reading, { s: BAL.s });
    if (st.on) {
      pill(ctx, c, `${st.on === 'zn' ? 'zinc' : 'copper'}: ${grams(reading)}`,
        BAL.x, BAL.y + 88, { bg: st.on === 'zn' ? c.s3 : c.s8, size: 15, display: true });
    }
  }

  _rightColumn(ctx, c, t, st) {
    const col = LAY.col;
    const cx = col.x + col.w / 2;
    drawCellCard(ctx, c, col.x, LAY.cardY, col.w, cellRows(this._cell, c), { title: 'the cell' });
    let y = LAY.logY;
    if (this._log.length) y += drawRunLog(ctx, c, col.x, y, col.w, 'your runs', this._log) + 14;
    const timeTxt = this.stage === S_TENMIN ? '10 min of cell in 7 s'
      : this.stage === S_WEIGH ? '6 h of cell in 6 s' : '1 min of cell in 4 s';
    pill(ctx, c, timeTxt, cx, y, { bg: c.labelMuted, size: 14 });
    const hy = y + 40;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this.stage === S_MINUTE) {
      if (this._verdictAge < 0) {
        pill(ctx, c, 'run it for a minute', cx, hy, { bg: c.accent, size: 15, ...pulse });
      } else {
        const p = popAt(this._verdictAge, 0);
        if (p) pill(ctx, c, 'the lamp glowed', cx, hy, { bg: c.good, size: 15, ...p });
      }
    } else if (this.stage === S_TENMIN) {
      if (this._verdictAge < 0 || this._log.length < 2) {
        pill(ctx, c, 'run it on to ten minutes', cx, hy, { bg: c.accent, size: 15, ...pulse });
      } else {
        const a = this._log[0], b = this._log[this._log.length - 1];
        const p = popAt(this._verdictAge, 0);
        if (p) pill(ctx, c, `volts: ${a.v.toFixed(1)} V \u2192 ${b.v.toFixed(1)} V`, cx, hy,
          { bg: c.warning, size: 15, ...p });
        const p2 = popAt(this._verdictAge, 0.25);
        if (p2) pill(ctx, c, `charge: ${fmtC(a.q)} \u2192 ${fmtC(b.q)}`, cx, hy + 40,
          { bg: c.s1, size: 15, ...p2 });
      }
    } else if (this.stage === S_WEIGH) {
      if (this._verdictAge < 0) {
        pill(ctx, c, 'weigh both strips, then run', cx, hy, { bg: c.accent, size: 15, ...pulse });
      } else {
        const p = popAt(this._verdictAge, 0);
        if (p) pill(ctx, c, 'zinc: -0.7 g', cx, hy, { bg: c.s3, size: 15, ...p });
        const p2 = popAt(this._verdictAge, 0.25);
        if (p2) pill(ctx, c, 'copper: +0.7 g', cx, hy + 40, { bg: c.s8, size: 15, ...p2 });
        drawMark(ctx, c, col.x + col.w - 16, hy + 20, true);
      }
    } else if (!this._pulled) {
      pill(ctx, c, 'pull the salt bridge', cx, hy, { bg: c.accent, size: 15, ...pulse });
    } else {
      const p = popAt(this._pulledAge, 0.1);
      if (p) pill(ctx, c, 'the lamp: dead', cx, hy, { bg: c.bad, size: 15, ...p });
      pill(ctx, c, 'ions cannot cross', cx, hy + 40, { bg: c.labelMuted, size: 15 });
      drawMark(ctx, c, col.x + col.w - 16, hy + 20, false);
    }
  }
}
