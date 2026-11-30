/**
 * OrsDesignerScene - blk-l05-02-05-s02 (observe). Ajji's bench for designing
 * ORS: one gut-lining cell, the gut on its left and the blood on its right, and
 * three readouts - sodium, glucose and water that reach the blood. Drink the
 * glasses one at a time, then switch the pumps off and watch the cell.
 *
 * Beats (splitSteps counts 7):
 *   0 Lens     - the cell at a thousand times; only sodium and glucose are drawn,
 *                so the blood side is drawn at 200 mmol per litre.
 *   1 Water    - drink water only. Nothing to carry anything: a trickle.
 *   2 Salt     - drink salt only. The wall stops the sodium.
 *   3 Sugar    - drink sugar only. Glucose's own carrier crawls.
 *   4 Both     - drink salt and sugar. All three readouts climb; confetti.
 *   5 Double   - drink double sugar. The gut is sweeter than the blood, so the
 *                water goes back out into the gut.
 *   6 Sabotage - the pump dial appears. With salt and sugar already in the gut,
 *                turn the pumps off: nothing crosses, the cell swells and bursts.
 *
 * The select also carries a sports drink (three times the sugar, a fifth of the
 * salt), the one q-l05-02-05-s05 asks about; it is not on any slide's list.
 *
 * Canvas: the carrier flipping, dots crossing the membrane, water streaming
 * through the channels and a cell swelling open are all continuous motion.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, sparkle, leader } from '../shared/StoryKit.js';
import {
  L, DRINKS, DRINK_IDS, VERDICTS, CAR_Y, EXIT_Y, CH_A_Y,
  OrsRun, drawBench, drawCell, drawChamberTags, drawMolChips, drawGlass, drawDial,
  drawPour, drawCarrierRun, drawLeak, drawSlowGlucose, drawWater, drawSwell,
  drawReadouts, drawRecord,
} from './OrsKit.js';

const S_LENS = 0, S_WATER = 1, S_SALT = 2, S_SUGAR = 3, S_BOTH = 4, S_DOUBLE = 5, S_SABOTAGE = 6;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_SALT, dwellMs: null }],
  [{ idx: S_SUGAR, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
  [{ idx: S_DOUBLE, dwellMs: null }],
  [{ idx: S_SABOTAGE, dwellMs: null }],
];
const BEAT_DRINK = {
  [S_LENS]: 'both', [S_WATER]: 'water', [S_SALT]: 'salt', [S_SUGAR]: 'sugar',
  [S_BOTH]: 'both', [S_DOUBLE]: 'double', [S_SABOTAGE]: 'both',
};
const GLASS_X = 70, GLASS_Y = L.chY1 - 8;

export class OrsDesignerScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A gut-lining cell between the gut and the blood, with a sodium-potassium pump on the blood side, a ' +
    'sodium-glucose carrier on the gut side, and water channels. Water only brings a 22 millilitre trickle and ' +
    'no salt or sugar. Salt only: the wall stops the sodium, 0.1 grams gets in. Sugar only: 1.3 grams, too slow. ' +
    'Salt and sugar together: 2.9 grams of salt, 9.0 grams of sugar and 953 millilitres of water reach the blood. ' +
    'Double sugar: the same salt and sugar, but 86 millilitres of water go the wrong way, out into the gut. ' +
    'A sports drink, three times the sugar and a fifth of the salt, brings only 0.6 grams of salt and 1.8 grams ' +
    'of sugar and sends 1568 millilitres of water the wrong way. Switch the pumps off and nothing crosses at all: ' +
    'the cell fills, swells and bursts.';

  static CONTROLS = [
    { type: 'select', id: 'drink', label: 'Glass:', options: DRINK_IDS.map((id) => ({ value: id, label: DRINKS[id].name })) },
    { type: 'button', id: 'drink_it', label: 'Drink it' },
    { type: 'button', id: 'pump_on', label: 'Pumps: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'pump_off', label: 'Pumps: OFF', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new OrsRun({ drink: 'both' });
    this._results = {};
    this._doneAt = -99;
    this._winnerAt = -99;
    this._dialled = false;
    this._dial = -1;
    this.mode = 'pump_on';
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { rr(g, x - 8, y - 26, 16, 52, 7); g.fillStyle = mix(c.bgDeep, c.s1, 0.55); g.fill(); },
        text: 'one gut cell, 1000\u00d7 life size' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.s5; g.fill();
          g.strokeStyle = mix(c.bgDeep, c.s5, 0.4); g.lineWidth = 2.5; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x - 3.5, y + 1); g.lineTo(x + 3.5, y + 1);
          g.moveTo(x, y - 3.5); g.lineTo(x, y + 5.5); g.stroke();
        },
        text: 'sodium drawn violet', sub: 'real sodium ions have no colour' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.water; g.fill(); },
        text: 'blood side: sugar + salt only', sub: 'drawn at 200, above real plasma' },
    ];
  }

  enter(stage) {
    this.mode = 'pump_on';
    this._dialled = false;
    this._dial = -1;
    this._doneAt = -99;
    // cleared with _doneAt, so the winning recipe is celebrated on whichever
    // beat the learner watches it run, not only the first one they happened
    // to see
    this._winnerAt = -99;
    this._cell.reset({ drink: BEAT_DRINK[stage] ?? 'both', pumps: true });
    // the sabotage beat opens with the glass already drunk
    if (stage === S_SABOTAGE) { this._cell.pour = 1; this._cell.gutLevel = 1; }
    // the beat's reset is what the Glass: select reads, so the bar has to be
    // told. Without this the select keeps the value it was first built with
    // while the canvas runs a different drink.
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'pump_on' || id === 'pump_off') return st !== S_SABOTAGE;
    return st === S_SABOTAGE;
  }

  isControlDisabled() { return this._cell.busy; }

  getControlValue(id) { return id === 'drink' ? this._cell.drink : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'drink') {
      this._cell.reset({ drink: DRINKS[value] ? value : 'both', pumps: true });
      this._doneAt = -99;
    } else if (id === 'drink_it') {
      this._cell.start();
    } else if (id === 'pump_on' || id === 'pump_off') {
      this.mode = id;
      this._dialled = true;
      this._cell.reset({ drink: 'both', pumps: id === 'pump_on' });
      this._cell.pour = 1;
      this._cell.gutLevel = 1;
      this._doneAt = -99;
      if (id === 'pump_off') this._cell.start();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this.stage === S_SABOTAGE || this._cell.busy) return;
    if (Math.hypot(p.x - GLASS_X, p.y - (GLASS_Y - 30)) < 54) this.onControlChange('drink_it', true);
  }

  update(d) {
    const target = this.mode === 'pump_on' ? 1 : -1;
    this._dial += (target - this._dial) * Math.min(1, d * 9);
    if (Math.abs(target - this._dial) < 0.002) this._dial = target;
    this._cell.step(d);
    if (this._cell.done && this._doneAt < 0) this._settle();
  }

  _settle() {
    // this.age, not this.clock: age restarts on every beat, so the stamp is the
    // same however the learner got to this beat and the pills pop on arrival
    this._doneAt = this.age;
    const r = this._cell;
    if (!r.dead) this._results[r.drink] = r.result;
    if (!r.dead && r.drink === 'both' && this._winnerAt < 0) {
      this._winnerAt = this.age;
      this.celebrate(L.centreX, 224, 34);
    }
  }

  busy() { return this._cell.busy || this._dial !== (this.mode === 'pump_on' ? 1 : -1); }

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    const run = this._cell;
    drawCell(ctx, c, t, { run });
    drawChamberTags(ctx, c, t);
    if (this.stage !== S_SABOTAGE) drawMolChips(ctx, c, run.drink, run.pumps);
    drawPour(ctx, c, run, t);
    drawLeak(ctx, c, run, t);
    drawSlowGlucose(ctx, c, run);
    drawCarrierRun(ctx, c, run, t);
    drawWater(ctx, c, run, t);
    drawSwell(ctx, c, run, t);
    if (this.stage !== S_SABOTAGE) this._drawGlass(ctx, c, t, run);
    drawReadouts(ctx, c, { shown: run.shown });
    drawRecord(ctx, c, this._results);
    this._partLabels(ctx, c, run);
    if (this.stage === S_LENS) return;
    this._drawChips(ctx, c, t, run);
  }

  _drawGlass(ctx, c, t, run) {
    const pouring = run.pour > 0 && run.pour < 1;
    const back = run.phase === 'pour' ? 0 : Math.min(1, Math.max(0, (run.t - 1) / 0.45));
    const tilt = run.gutLevel > 0 ? 1.12 * Math.min(1, run.pour * 3) * (1 - back) : 0;
    const dropTo = L.chY1 - Math.max(0, (L.chY1 - L.chY0 - 8) * run.gutLevel) + 4;
    drawGlass(ctx, c, GLASS_X, GLASS_Y, {
      tilt,
      fill: Math.max(0, 1 - Math.min(1, run.pour * 1.3)),
      stream: pouring ? Math.min(1, run.pour * 2.2) : 0,
      dropTo: Math.max(dropTo, GLASS_Y - 6),
    });
  }

  /** The three proteins the slide names, tagged once and joined by a leader. */
  _partLabels(ctx, c, run) {
    if (this.stage === S_LENS) return;
    leader(ctx, 182, CAR_Y - 34, 224, CAR_Y - 10, c.s3);
    pill(ctx, c, 'the carrier', 150, CAR_Y - 34, { bg: c.s3, size: 14 });
    leader(ctx, 508, CAR_Y - 34, 456, CAR_Y - 10, c.s8);
    pill(ctx, c, 'the pump', 540, CAR_Y - 34, { bg: c.s8, size: 14 });
    leader(ctx, 194, 250, 232, CH_A_Y - 8, c.s1);
    pill(ctx, c, 'water channels', 140, 250, { bg: c.s1, size: 14 });
    leader(ctx, 456, 292, 456, EXIT_Y + 14, c.s6);
    pill(ctx, c, 'out to blood', 505, 292, { bg: c.s6, size: 14 });
    if (run.dead) pill(ctx, c, 'inside: catches up', L.centreX, 120, { bg: c.bad, size: 14 });
    if (this.stage === S_SABOTAGE) pill(ctx, c, 'salt + sugar', 140, 306, { bg: c.s2, size: 15 });
  }

  _drawChips(ctx, c, t, run) {
    if (this.stage === S_SABOTAGE) drawDial(ctx, c, 88, 76, 22, this.mode === 'pump_on', 'pumps', this._dial, false, t, true);
    if (run.done) {
      const age = this.age - this._doneAt;
      const v = VERDICTS[run.dead ? 'burst' : run.drink];
      const q = popAt(age, 0.1);
      if (q) pill(ctx, c, v.text, 250, L.verdictY, { bg: c[v.col], size: 16, ...q });
      if (q && !run.dead && run.result.water > 400) {
        const r = pill(ctx, c, 'sugar rides in on salt', 512, L.verdictY, { bg: c.s3, size: 15, ...q });
        if (q.alpha >= 1) sparkle(ctx, r.x0 - 11, L.verdictY, 6, c.s3);
      }
      if (run.dead) {
        const q2 = popAt(age, 0.45);
        if (q2) pill(ctx, c, 'nothing follows', 500, L.verdictY, { bg: c.bad, size: 15, ...q2 });
      }
      return;
    }
    if (run.busy) {
      const word = run.dead ? (run.phase === 'move' ? 'nothing crosses' : run.phase === 'swell' ? 'the cell fills' : 'it bursts') : 'drinking';
      const q = popAt(this.age, 0);
      if (q) pill(ctx, c, word, L.centreX, L.verdictY, { bg: c.accent, size: 15, ...q });
      return;
    }
    if (this.stage === S_SABOTAGE) {
      if (!this._dialled) pill(ctx, c, 'turn the pumps off', 400, L.verdictY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      else pill(ctx, c, 'the cell is still whole', 400, L.verdictY, { bg: c.labelMuted, size: 15 });
      return;
    }
    pill(ctx, c, 'tap the glass', GLASS_X + 44, L.verdictY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    pill(ctx, c, DRINKS[run.drink].name, 476, L.verdictY, { bg: c.s2, size: 15 });
  }
}
