/**
 * RestingVoltageScene - blk-l07-02-01-s02 (observe). Build the resting cell on
 * a slab of the wall: place the sodium-potassium pumps, then potassium leak
 * channels, then one sodium channel, and read what each batch does to the
 * voltage. The reading is the real Goldman voltage of the levels on screen.
 *
 * The wall card also names the leak every real membrane carries and the dials
 * do not: the "always open" line, one potassium channel and a trace of sodium.
 * That is what sets the first beat's -80 mV, not the pumps, and the card says
 * so where the learner is already looking.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens  - the Lens card: the cell is 1000x too big, the wall is the real
 *              bilayer with the real proteins in it, the voltmeter is ours.
 *   1 Pumps - pumps only. The pump tips the inside a few millivolts negative;
 *              the always-open potassium channel does the rest, and the needle
 *              sits near -80. Run, and read the four ion levels and the needle.
 *   2 K leak- a few potassium leak channels. The needle swings further in, and
 *              the leak drains what the pump piles up. Add more, and run.
 *   3 Na leak- one sodium leak channel. The needle comes back out, to -70.
 *   4 Tune  - tune the counts until the needle sits steady near -70 mV, inside
 *              negative. That finding is the one celebration.
 *
 * Canvas: ions crossing the wall, the pump flipping and the needle swinging are
 * continuous, so the loop is kept awake for every run; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawClockIcon, rr, mix } from '../shared/StoryKit.js';
import {
  Rest, WALL, GL, PUMP_COL, naCol, kCol, paintWall, drawMV, drawLevels, drawWallChips,
  drawBack, NA_OUT, K_OUT, BG_K, BG_NA, PUMP_MAX, KLEAK_MAX, NALEAK_MAX, TARGET, Latch,
} from './RestingKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_PUMPS = 1, S_KLEAK = 2, S_NALEAK = 3, S_TUNE = 4;

/** What each beat opens with, as the slide's own paragraph asks for it. */
const START = [
  { p: 4, k: 0, na: 0 },
  { p: 4, k: 0, na: 0 },
  { p: 4, k: 4, na: 0 },
  { p: 4, k: 24, na: 0 },
  { p: 4, k: 4, na: 1 },
];

const RUN_MAX = 18;        // s: a run gives up rather than drift for ever
const HOLD_S = 1.2;        // s steady before the run calls it done
const POP_S = 1.6;         // s of confetti to let finish

export class RestingVoltageScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A slab of a nerve cell wall, with ion crowds either side, a sodium-potassium pump, potassium and sodium leak ' +
    'channels and a voltmeter on two leads. Every real wall already carries a potassium channel that never shuts, ' +
    'and a trace of sodium; the wall card names them as always open. Place pumps only and the inside goes about ' +
    'minus 80 millivolts: the pump tips it a few millivolts negative, and the always-open potassium channel ' +
    'does the rest. Add potassium leak channels and the needle swings further in, near minus 95. Add one sodium ' +
    'leak channel and it comes back out: about 24 potassium channels and one sodium channel hold the voltage ' +
    'steady near minus 70 millivolts, inside negative.';

  static CONTROLS = [
    { type: 'slider', id: 'pump', label: 'Pumps:', min: 0, max: PUMP_MAX, step: 1, value: 4, suffix: '' },
    { type: 'slider', id: 'kleak', label: 'K leak channels:', min: 0, max: KLEAK_MAX, step: 2, value: 0, suffix: '' },
    { type: 'slider', id: 'naleak', label: 'Na leak channels:', min: 0, max: NALEAK_MAX, step: 1, value: 0, suffix: '' },
    { type: 'button', id: 'run', label: 'Run the cell' },
    { type: 'button', id: 'reset', label: 'Reset the levels' },
  ];

  constructor(container, config) {
    super(container, config);
    this._r = new Rest();
    this._mvL = new Latch(0.5);
    this._naL = new Latch(1.2);
    this._kL = new Latch(1.2);
    this._runOn = false;
    this._runT = 0;
    this._restT = 0;
    this._foundAt = -1;
    this.mode = '';
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: 'the cell is 1000\u00d7 too big', sub: 'a real one can be a metre long' },
      { icon: (g, x, y) => {
          rr(g, x - 17, y - 12, 34, 24, 7);
          g.fillStyle = mix(c.bgDeep, c.s3, 0.35); g.fill();
          rr(g, x - 13, y - 8, 26, 16, 5);
          g.fillStyle = c.bgSurface; g.fill();
        },
        text: 'the wall is the real bilayer', sub: 'with its pumps and channels in it' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 11, Math.PI, 0); g.strokeStyle = c.warning; g.lineWidth = 3; g.stroke();
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y - 6); g.stroke();
        },
        text: 'the voltmeter is ours', sub: 'a real cell carries no meter' },
    ];
  }

  enter(stage) {
    const s = START[stage] || START[1];
    this._r.reset(s.p, s.k, s.na);
    this._mvL.reset(); this._naL.reset(); this._kL.reset();
    this._runOn = false; this._runT = 0; this._restT = 0; this._foundAt = -1;
    this.mode = '';
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return false; }

  getControlValue(id) {
    if (id === 'pump') return this._r.nP;
    if (id === 'kleak') return this._r.nK;
    if (id === 'naleak') return this._r.nNa;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pump') this._r.nP = Number(value);
    else if (id === 'kleak') this._r.nK = Number(value);
    else if (id === 'naleak') this._r.nNa = Number(value);
    else if (id === 'run') this._start();
    else if (id === 'reset') {
      const s = START[this.stage] || START[1];
      this._r.reset(s.p, s.k, s.na);
      this._runOn = false; this._runT = 0; this._restT = 0; this._foundAt = -1;
      this.mode = '';
    }
    // a dial the learner just moved deserves a reading at once
    this._mvL.reset(); this._naL.reset(); this._kL.reset();
    this._restT = 0;
    this.requestUiUpdate?.();
  }

  _start() {
    this._runOn = true;
    this._r.on = true;
    this._runT = 0; this._restT = 0;
    this._foundAt = -1;
    this.mode = 'run';
    this.requestUiUpdate?.();
  }

  _end() {
    this._runOn = false;
    this._r.on = false;
    this.mode = '';
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._runOn) return;
    const d = GL.dish;
    if (p.x >= d.x && p.x <= d.x + d.w && p.y >= d.y && p.y <= d.y + d.h) this._start();
  }

  update(d) {
    if (this._runOn) {
      this._runT += d;
      this._r.step(d);
      if (this._r.settled) this._restT += d; else this._restT = 0;
      // the discovery: the voltage sitting still on minus seventy
      if (this._restT > 0.35 && this._r.onTarget && this._foundAt < 0) {
        this._foundAt = 0;
        this.celebrate(GL.cellIn.x + GL.cellIn.w / 2, 250, 34);
        this.requestUiUpdate?.();
      }
      if (this._restT >= HOLD_S || this._runT >= RUN_MAX) this._end();
    }
    if (this._foundAt >= 0) this._foundAt = Math.min(this._foundAt + d, POP_S);
  }

  busy() { return this._runOn || (this._foundAt >= 0 && this._foundAt < POP_S); }

  draw(ctx, c, t) {
    const r = this._r, a = this.age;
    drawBack(ctx, c);
    paintWall(ctx, c, { rest: r, t });
    const mv = this._mvL.get(a, () => r.v);
    drawMV(ctx, c, WALL.meter, mv, { text: `${mv.toFixed(0)} mV`, flat: r.flat });
    drawLevels(ctx, c, WALL.card, 'levels, mmol/L', {
      na: this._naL.get(a, () => r.naIn.toFixed(0)),
      naOut: `${NA_OUT}`,
      k: this._kL.get(a, () => r.kIn.toFixed(0)),
      kOut: `${K_OUT}`,
    });
    drawWallChips(ctx, c, WALL.note, this._wall(c));
    pill(ctx, c, 'outside', 78, 156, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the cell', 330, 156, { bg: c.s5, size: 14 });
    pill(ctx, c, this._state(), 16, 30, { bg: this._stateCol(c), size: 15, align: 'left' });
    this._banner(ctx, c, t, a);
  }

  /** The three dials, as a record the learner can read against the needle,
   *  and then the leak every real wall carries and no dial does: the always-open
   *  pair is what the first beat's -80 mV is made of, so it is named here. */
  _wall(c) {
    const r = this._r;
    return [
      [`sodium-pump: ${r.nP}`, 0, c[PUMP_COL]],
      [`K leak: ${r.nK}`, 0, kCol(c)],
      [`Na leak: ${r.nNa}`, 0, naCol(c)],
      [`always open: ${BG_K} K, ${BG_NA} Na`, 0, c.labelMuted],
    ];
  }

  _state() { return this._runOn ? 'running' : this._r.t > 0 ? 'read' : 'not run yet'; }
  _stateCol(c) {
    if (this._runOn) return c.warning;
    return this._r.t > 0 ? c.good : c.labelMuted;
  }

  _banner(ctx, c, t, a) {
    if (this._foundAt >= 0) {
      const p = popAt(this._foundAt, 0.2);
      pill(ctx, c, `resting cell: ${TARGET} mV`, 300, 30, { bg: c.good, size: 16, ...p });
      if (this._foundAt > 0.9) pill(ctx, c, 'inside negative', 300, 62, { bg: c.accent, size: 15 });
      return;
    }
    if (this._runOn) {
      const p = popAt(this._runT, 0);
      if (p) pill(ctx, c, 'watch the needle', 300, 30, { bg: c.warning, size: 15, ...p });
      return;
    }
    const ask = this._ask(c);
    if (ask) pill(ctx, c, ask.text, 300, 30, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  /** What this beat is waiting for. Empty once the run has been read. */
  _ask(c) {
    if (this.stage === S_LENS) return null;
    if (this._r.t === 0) return { text: 'press run, then read' };
    if (this.stage === S_KLEAK) return { text: 'add more, then run' };
    if (this.stage === S_NALEAK) return { text: 'one sodium channel is enough' };
    if (this.stage === S_TUNE) return { text: 'tune to -70 mV' };
    return null;
  }
}
