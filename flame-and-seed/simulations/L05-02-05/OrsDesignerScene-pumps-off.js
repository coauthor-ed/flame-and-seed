/**
 * OrsDesignerScene-pumps-off - blk-l05-02-05-s03 (what-if). Kabir's sabotage:
 * the same cell, the same salt and sugar in the gut, and one dial - the
 * sodium-potassium pumps. Switch them off and the gradient the whole design
 * leans on goes with them: the carrier stops, the water stops following, the
 * cell fills and bursts, and every cell in the lining goes the same way.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the gut already holds salt and sugar and the cell is whole;
 *             "predict: what stops them?". Controls hidden, so the prediction is
 *             committed before the dial appears.
 *   1 run   - the dial. OFF: the pump stops, the carrier stops, nothing crosses,
 *             the cell swells and bursts, and the whole row of gut cells goes
 *             with it. ON: the full run - 2.9 g of salt, 9.0 g of sugar and
 *             953 mL of water into the blood, confetti.
 *   2 nails - the burst stays on screen; "the pump is upstream" and "one
 *             gradient, everything" pop. The dial is still live.
 *
 * Canvas: the rotor stopping, the carrier locking, water reversing and cells
 * swelling open are continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  L, VERDICTS, OrsRun, drawBench, drawCell, drawChamberTags, drawMolChips, drawDial,
  drawPour, drawCarrierRun, drawWater, drawSwell, drawCellRow, grams, millis,
} from './OrsKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

// the shared cell diagram keeps its usual size; the rest is laid out around it
const DIAL_X = 616, DIAL_Y = 76, DIAL_R = 22;
const KABIR_X = 76, KABIR_Y = 114;
const ROW_X = 214, ROW_Y = 400, ROW_W = 48, ROW_H = 44, ROW_GAP = 14;
const ROW_END = ROW_X + 5 * ROW_W + 4 * ROW_GAP;
const CHIPS_Y = 464, VERDICT_Y = 500, NAILS_Y = 464;

export class OrsDesignerScenePumpsOff extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The same gut-lining cell with salt and sugar in the gut, and a dial for the sodium-potassium pumps. ' +
    'With the pumps on, the carrier brings 2.9 grams of salt and 9.0 grams of sugar into the cell and 953 ' +
    'millilitres of water follow them into the blood. With the pumps off, sodium inside the cell climbs to ' +
    'match outside, the sodium-glucose carrier stops because sodium is no longer falling in, glucose stops, ' +
    'no water follows, and the cell fills with sodium and water, swells and bursts - and so does every cell in ' +
    'the gut lining.';

  static CONTROLS = [
    { type: 'button', id: 'pump_on', label: 'Pumps: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'pump_off', label: 'Pumps: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run it' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'pump_on';
    this._dialled = false;
    this._dial = 1;
    this._cell = new OrsRun({ drink: 'both', pumps: true });
    this._doneAt = -99;
    this._winnerAt = -99;
  }

  enter(stage) {
    this._dialled = stage === S_NAILS;
    // this.age, not this.clock: age restarts on every beat, so a stamp taken on
    // it is the same however long the earlier beats were watched, and the
    // "all five gone" and verdict pills pop from the moment of arrival.
    this._doneAt = -99;
    this._winnerAt = -99;
    const dead = stage === S_NAILS;
    this.mode = dead ? 'pump_off' : 'pump_on';
    this._dial = dead ? -1 : 1;
    this._cell.reset({ drink: 'both', pumps: !dead });
    this._cell.pour = 1;
    this._cell.gutLevel = 1;
    if (dead) {                       // the burst the beat nails, already at rest
      this._cell.swell = 1;
      this._cell.burst = 1;
      this._cell.phase = 'done';
      this._cell.t = 9;
      this._cell.row = [1, 1, 1, 1, 1];
      this._cell.shown = { ...this._cell.result };
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) {
    if (this._cell.busy) return true;
    return id === 'again' && (this.stage === S_NAILS || !this._dialled);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'pump_on' || id === 'pump_off') {
      this.mode = id;
      this._dialled = true;
      this._restart();
      this._cell.start();
    } else if (id === 'again') this._restart(), this._cell.start();
    this.requestUiUpdate?.();
  }

  _restart() {
    this._doneAt = -99;
    this._cell.reset({ drink: 'both', pumps: this.mode === 'pump_on' });
    this._cell.pour = 1;
    this._cell.gutLevel = 1;
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (Math.hypot(p.x - DIAL_X, p.y - DIAL_Y) < 44) this.onControlChange(this.mode === 'pump_on' ? 'pump_off' : 'pump_on');
    else if (p.x > ROW_X - 20 && p.x < ROW_END + 20 && p.y > ROW_Y - 24 && p.y < ROW_Y + ROW_H + 24) this.onControlChange('again');
  }

  update(d) {
    const target = this.mode === 'pump_on' ? 1 : -1;
    this._dial += (target - this._dial) * Math.min(1, d * 9);
    if (Math.abs(target - this._dial) < 0.002) this._dial = target;
    this._cell.step(d);
    if (this._cell.done && this._doneAt < 0) {
      this._doneAt = this.age;
      if (!this._cell.dead && this._winnerAt < 0) {
        this._winnerAt = this.age;
        this.celebrate(L.centreX, 210, 34);
      }
    }
  }

  busy() { return this._cell.busy || this._dial !== (this.mode === 'pump_on' ? 1 : -1); }

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    const run = this._cell;
    drawCell(ctx, c, t, { run });
    drawChamberTags(ctx, c, t);
    drawMolChips(ctx, c, run.drink, run.pumps, 46);
    drawPour(ctx, c, run, t);
    drawCarrierRun(ctx, c, run, t);
    drawWater(ctx, c, run, t);
    drawSwell(ctx, c, run, t);
    drawKabir(ctx, c, KABIR_X, KABIR_Y, 0.95, this._mood(run), t);
    pill(ctx, c, this._line(), 296, 44, { bg: c.labelMuted, size: 15 });
    if (this.stage !== S_SETUP) {
      drawDial(ctx, c, DIAL_X, DIAL_Y, DIAL_R, this.mode === 'pump_on', 'pumps', this._dial, false, t, true);
    }
    drawCellRow(ctx, c, { row: run.row, y: ROW_Y, n: 5, w: ROW_W, h: ROW_H, gap: ROW_GAP, x: ROW_X });
    if (run.row.some((v) => v > 0)) {
      const q = popAt(this.age - this._doneAt, 0.2);
      if (q) pill(ctx, c, 'all five gone', ROW_END + 66, ROW_Y + ROW_H / 2, { bg: c.bad, size: 15, ...q });
    } else {
      pill(ctx, c, 'the gut lining', ROW_X - 24, ROW_Y + ROW_H / 2, { bg: c.s2, size: 15, align: 'right' });
    }
    this._drawResults(ctx, c, t, run);
  }

  _mood(run) {
    if (this.stage === S_SETUP) return 'think';
    return run.dead ? 'oops' : 'proud';
  }

  _line() {
    if (this.stage === S_SETUP) return 'all of it ran on that gradient';
    if (this._cell.dead) return 'the gradient is gone';
    return 'the gradient does it';
  }

  /** What reached the blood, as chips that are held, never a value that changes each frame. */
  _drawResults(ctx, c, t, run) {
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.4), q2 = popAt(this.age, 0.9);
      if (q) pill(ctx, c, 'the pump is upstream', 196, NAILS_Y, { bg: c.accent, size: 16, ...q });
      if (q2) pill(ctx, c, 'one gradient, everything', 512, NAILS_Y, { bg: c.s3, size: 16, ...q2 });
      const q3 = popAt(this.age, 0.2);
      if (q3) pill(ctx, c, VERDICTS.dead.text, L.centreX, VERDICT_Y, { bg: c.bad, size: 17, ...q3 });
      return;
    }
    const s = run.dead ? { na: 0, gl: 0, water: 0 } : run.shown;
    const rows = [
      ['sodium', grams(s.na), s.na > 2 ? 'good' : s.na > 0.5 ? 'warning' : 'empty'],
      ['glucose', grams(s.gl), s.gl > 5 ? 'good' : s.gl > 0.5 ? 'warning' : 'empty'],
      ['water', millis(s.water), s.water < 0 ? 'bad' : s.water > 400 ? 'good' : s.water > 1 ? 'warning' : 'empty'],
    ];
    let x = 30;
    for (const [name, val, key] of rows) {
      x += pill(ctx, c, `${name} ${val}`, x, CHIPS_Y, {
        bg: key === 'empty' ? mix(c.bgDeep, c.labelMuted, 0.8) : c[key], size: 15, align: 'left',
      }).w + 12;
    }
    if (run.done) {
      const v = VERDICTS[run.dead ? 'dead' : 'both'];
      const q = popAt(this.age - this._doneAt, 0.15);
      if (q) pill(ctx, c, v.text, L.centreX, VERDICT_Y, { bg: c[v.col], size: 17, ...q });
      return;
    }
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.8);
      if (q) pill(ctx, c, 'predict: what stops them?', L.centreX, VERDICT_Y, { bg: c.warning, size: 16, ...q });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial', L.centreX, VERDICT_Y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (run.busy) {
      pill(ctx, c, run.dead ? 'nothing crosses' : 'drinking', L.centreX, VERDICT_Y, { bg: c.accent, size: 15 });
    } else {
      pill(ctx, c, 'run it again', L.centreX, VERDICT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
