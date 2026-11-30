/**
 * LeafColourScene (preset: green-only) - blk-l05-09-05-s02 (observe) and
 * blk-l05-09-05-s03 (what-if). Both slides carry three beats, so one map has
 * to read beside both texts: the Lens card, the week, the comparison. Pick a
 * filter, run a week, and read the mass off Ajji's balance.
 *
 * Beats (splitSteps() counts 3 on each of the two attaching slides):
 *   0 Lens    - the lesson's own hook, three seedlings under three cellophane
 *               filters; the Lens card beside it names the week the rest of the
 *               model runs, five seedlings on one balance, four seconds; the
 *               sheets pass a band of colours, as cellophane does.
 *   1 Week    - pick a filter, run the week, read the balance. Sugar made and
 *               oxygen given out fill in beside it.
 *   2 Compare - the five weeks side by side: green against red, green against
 *               the dark. Green's own chip pops only once green has been run.
 *
 * Canvas: a plant grows for four seconds under a beam the colour of its sheet,
 * so a run has to play rather than be told. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, darken, lighten, drawCard } from '../shared/StoryKit.js';
import { drawBalance } from '../shared/LabKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  WeekModel, FILTERS, FILTER_IDS, DAYS, POT, SHEET, LAMP, SOIL_Y, TRIO, CARD, READ, RUNS,
  DIAL_X, DIAL_Y, filterCol, gainText, drawBench, drawBeam, drawLamp, drawSheet, drawPot,
  drawSeedling, drawWeekDots, drawDial, runCard,
} from './LeafColourKit.js';

const S_LENS = 0, S_WEEK = 1, S_COMPARE = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_WEEK, dwellMs: null }],
  [{ idx: S_COMPARE, dwellMs: null }],
];

/** The three-seedling bench the Lens beat opens on, after the lesson's hook. */
const TRIO_IDS = ['green', 'red', 'blue'];
const PLANT_S = 1.15;
const POT_TAP = { x0: 120, x1: 290, y0: 196, y1: 432 };
const READ_ROWS = [100, 132, 164];

export class LeafColourSceneGreenOnly extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Three seedlings on a bench under coloured cellophane filters, each read on one balance after a week. ' +
    'Green light: 0.18 grams gained, 180 milligrams of sugar, 193 milligrams of oxygen, smaller and a little ' +
    'paler than the red one. Red and blue light: 0.27 grams each. White light: 0.34 grams, the best of the five. ' +
    'No light at all: 0.04 grams lost, and no sugar and no oxygen at all. ' +
    'Green is the worst light for a plant that is not darkness.';

  static CONTROLS = [
    { type: 'button', id: 'green', label: 'Green', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'red', label: 'Red', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'blue', label: 'Blue', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'white', label: 'White', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'none', label: 'No light', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run a week' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new WeekModel();
    this.mode = 'green';
    this._hold = {};        // live readouts, refreshed about once a second
    this._foundAge = -1;    // green measured against the dark
    this._allAge = -1;      // all five weeks run
    this._dialBoxes = [];
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => { g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 6) * 10, y + Math.sin(t * 6) * 10); g.stroke(); },
        text: 'a week in four seconds' },
      { icon: (g, x, y) => { rr(g, x - 17, y - 11, 34, 22, 6); g.fillStyle = mix(c.s3, c.bgDeep, 0.1); g.fill(); rr(g, x - 13, y - 7, 8, 14, 4); g.fillStyle = c.bgDeep; g.fill(); },
        text: 'filters pass a band of colour', sub: 'as real cellophane does' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fillStyle = c.mold; g.fill(); g.beginPath(); g.moveTo(x, y + 12); g.lineTo(x, y + 21); g.strokeStyle = c.mold; g.lineWidth = 3; g.stroke(); },
        text: 'one balance, five seedlings' },
    ];
  }

  // -- setup and controls ---------------------------------------------------------

  enter() {
    this._m = new WeekModel();
    this._hold = {};
    this._foundAge = -1;
    this._allAge = -1;
    this.mode = 'green';
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled(id) { return id === 'run' && (this._m.busy() || this._m.has(this._m.filter)); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') this._runWeek();
    else if (FILTER_IDS.includes(id)) this._pick(id);
    this.requestUiUpdate?.();
  }

  _pick(id) {
    if (this._m.busy() || !this._m.pick(id)) return;
    this.mode = id;
    this._hold = {};
    this.requestUiUpdate?.();
  }

  _runWeek() {
    if (this._m.busy() || this._m.has(this._m.filter)) return;
    this._m.start();
    this._hold = {};
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const hit = this._dialBoxes.find((b) => p.x >= b.x0 && p.x <= b.x1 && Math.abs(p.y - DIAL_Y) < 18);
    if (hit) { this._pick(hit.id); return; }
    if (p.x >= POT_TAP.x0 && p.x <= POT_TAP.x1 && p.y >= POT_TAP.y0 && p.y <= POT_TAP.y1) this._runWeek();
  }

  // -- the frame ------------------------------------------------------------------

  update(d) {
    if (this._foundAge >= 0) this._foundAge += d;
    if (this._allAge >= 0) this._allAge += d;
    if (this._m.step(d) !== 'done') return;
    this._hold = {};
    const r = this._m.results;
    if (this._foundAge < 0 && r.green && r.none) {
      this._foundAge = 0;
      this.celebrate(POT.x, 300, 26);
    }
    if (this._allAge < 0 && this._m.doneCount() === FILTERS.length) {
      this._allAge = 0;
      this.celebrate(508, 330, 20);
    }
  }

  busy() { return this._m.busy(); }

  /** A live number, redrawn about once a second so it never reads as a flicker. */
  _holdText(key, make) {
    const h = this._hold, now = this.clock, cur = h[key];
    if (cur && now - cur.at < 0.9) return cur.text;
    const text = make();
    if (!cur || cur.text !== text) h[key] = { text, at: now };
    else cur.at = now;
    return text;
  }

  // -- drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    if (this.stage === S_LENS) { this._drawTrio(ctx, c, t); return; }
    this._drawWeek(ctx, c, t);
    this._drawReadCard(ctx, c);
    runCard(ctx, c, this._m, {
      title: this.stage === S_COMPARE ? 'five weeks, one balance' : 'your five weeks',
    });
    this._drawChips(ctx, c, t);
  }

  /** Beat 0: the lesson's own bench, three seedlings under three sheets. */
  _drawTrio(ctx, c, t) {
    drawLamp(ctx, c, 340, 58, 1.0, c.warning, true, t);
    drawBeam(ctx, c, 340, 96, 404, 40, 300, c.warning, 0.85);
    TRIO.forEach((x, i) => {
      const id = TRIO_IDS[i], col = filterCol(c, id);
      drawSheet(ctx, c, x - 53, 288, 106, 58, col);
      drawPot(ctx, c, x, 484, 96, 80);
      drawSeedling(ctx, c, x, 408, 0.8, { grow: 0.24, pale: 0, stretch: 1, t });
    });
    TRIO.forEach((x, i) => {
      pill(ctx, c, TRIO_IDS[i], x, 500, { bg: filterCol(c, TRIO_IDS[i]), size: 15 });
    });
    pill(ctx, c, 'a week in four seconds', 16, 26, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'one pot each', 16, 58, { bg: c.labelMuted, size: 15, align: 'left' });
  }

  /** Beats 1 and 2: the one pot the learner chose, under its own filter. */
  _drawWeek(ctx, c, t) {
    const m = this._m;
    const id = m.filter;
    const col = filterCol(c, id);
    if (id === 'none') {
      drawLamp(ctx, c, LAMP.x, LAMP.y, 1.15, c.warning, false, t);
      // No filter at all means a box with its lid on: the one way to say dark
      // that reads the same in a bright room and a dim one.
      rr(ctx, 124, 168, 152, 190, 10);
      ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.5);
      ctx.fill();
      ctx.strokeStyle = darken(c.stroke, 0.1);
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      rr(ctx, 116, 156, 168, 18, 8);
      ctx.fillStyle = darken(c.stroke, 0.3);
      ctx.fill();
      rr(ctx, 122, 159, 156, 6, 3);
      ctx.fillStyle = lighten(c.stroke, 0.2);
      ctx.fill();
      pill(ctx, c, 'lid on: no light', 200, 132, { bg: c.bgSurface, size: 14, ink: c.label });
    } else {
      drawLamp(ctx, c, LAMP.x, LAMP.y, 1.15, col, true, t);
      drawBeam(ctx, c, LAMP.x, 100, SHEET.y, 30, 100, c.warning, 0.8);
      drawBeam(ctx, c, LAMP.x, SHEET.y + SHEET.h, SOIL_Y + 6, 108, 152, col, 0.6);
      drawSheet(ctx, c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, col, true);
      pill(ctx, c, id, 200, SHEET.y + SHEET.h / 2, { bg: col, size: 15 });
    }
    drawPot(ctx, c, POT.x, POT.y1, POT.w, POT.h);
    drawSeedling(ctx, c, POT.x, SOIL_Y, PLANT_S, {
      grow: m.grow(), pale: m.pale(), stretch: m.stretch(), t,
    });
    drawBalance(ctx, c, POT.x, POT.y1, m.mass, { s: 0.8 });
    pill(ctx, c, 'a week', 56, 102, { bg: c.labelMuted, size: 14 });
    drawWeekDots(ctx, c, 56, 140, m.day / DAYS, col);
    drawKabir(ctx, c, 62, 320, 0.52, m.has(id) ? 'proud' : 'think', t);
  }

  _drawReadCard(ctx, c) {
    const m = this._m;
    const x = CARD.x, y = READ.y, w = CARD.w;
    drawCard(ctx, c, x, y, w, READ.h);
    pill(ctx, c, 'the balance says', x + 10, y + 16, { bg: c.accent, size: 14, align: 'left' });
    const n = m.numbers();
    const row = (ry, name, value) => {
      pill(ctx, c, name, x + 12, ry, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, value, x + w - 12, ry, {
        bg: n ? mix(c.bgSurface, c.good, 0.22) : mix(c.bgSurface, c.stroke, 0.3),
        size: 15, align: 'right', ink: c.label,
      });
    };
    row(READ_ROWS[0], 'mass gained', n ? this._holdText('mass', () => gainText(n.mass)) : '?');
    // Sugar is the same gain in other units: a plant's new dry mass is mostly
    // carbohydrate, not all of it, so the row says "about" rather than
    // standing there looking like a second, agreeing measurement.
    row(READ_ROWS[1], 'sugar made (about)', n ? this._holdText('sugar', () => `${n.sugar} mg`) : '? mg');
    row(READ_ROWS[2], 'oxygen out', n ? this._holdText('oxygen', () => `${n.o2} mg`) : '? mg');
  }

  _drawChips(ctx, c, t) {
    const m = this._m;
    pill(ctx, c, `filter: ${m.filter}`, 16, 26, { bg: filterCol(c, m.filter), size: 15, align: 'left' });
    const hint = this._hint();
    if (hint) pill(ctx, c, hint, 16, 58, { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
    this._dialBoxes = drawDial(ctx, c, DIAL_X, DIAL_Y, m, t);
    if (this.stage !== S_COMPARE) return;
    const r = m.results;
    const a = this._foundAge >= 0 ? popAt(this._foundAge, 0.1) : null;
    const b = this._allAge >= 0 ? popAt(this._allAge, 0.15) : null;
    const y0 = RUNS.y + RUNS.h - 50;
    if (r.green) {
      if (a) pill(ctx, c, 'green: least of the lights', CARD.x + CARD.w / 2, y0, { bg: c.warning, size: 14, ...a });
    } else if (!hint) {
      pill(ctx, c, 'run green first', CARD.x + CARD.w / 2, y0, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (b) pill(ctx, c, 'five weeks, one balance', CARD.x + CARD.w / 2, y0 + 28, { bg: c.good, size: 14, ...b });
    else if (r.none) pill(ctx, c, 'no light: no sugar at all', CARD.x + CARD.w / 2, y0 + 28, { bg: c.s5, size: 14 });
    else if (r.green && r.red) pill(ctx, c, 'green is not dark', CARD.x + CARD.w / 2, y0 + 28, { bg: c.good, size: 14 });
  }

  /** The one thing this beat is waiting for. */
  _hint() {
    const m = this._m;
    if (m.busy()) return null;
    if (m.doneCount() === FILTERS.length) return null;
    if (this.stage === S_COMPARE && !m.has('green')) return 'green first';
    return m.has(m.filter) ? 'next filter' : 'run a week';
  }
}
