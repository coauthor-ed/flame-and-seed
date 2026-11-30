/**
 * StaircaseScene-labelled - blk-l05-06-01-s04 (explain). The same cell, replayed
 * one beat at a time: one step cooks it, two steps still cook it, ten steps
 * spread the heat, thirty steps are what the seed does - and past thirty there
 * is nothing left to gain.
 *
 * Beats (splitSteps() counts 7):
 *   0 One step   - 1 ATP, 89 coins of heat at once, 69 C, every enzyme unfolds.
 *   1 Two steps  - 2 ATP, 88 coins of heat, 63 C: still enough to cook.
 *   2 Ten steps  - 10 ATP, the heat in ten small pieces the water carries away.
 *   3 Thirty     - 30 ATP, 60 coins of heat, 39 C. The diya's fall, in thirty small falls.
 *   4 The name   - cellular respiration: the same equation, one word of difference.
 *   5 The line   - one drop would cook it; the flame takes the drop.
 *   6 The ceiling- past thirty a step is too small to lift a coin. Try it.
 *
 * Canvas: each beat drops the glucose again, so the heat and the fold are shown
 * happening rather than asserted; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, popAt, pill, rr, mix, alpha, font, darken,
  COOK_AT, CEILING, CEIL_K, READOUT, caught, heatOf,
  cellLayout, drawCellBox, drawCellThermo, drawCellHeat, drawDiya, drawEnzyme,
  drawStairEnds, drawStaircase, drawReadout, drawCeilingChart, spotlight, Drop,
} from './StaircaseKit.js';

const S_ONE = 0, S_TWO = 1, S_TEN = 2, S_THIRTY = 3, S_NAME = 4, S_LINE = 5, S_CEIL = 6;
const BEAT_STEP_MAP = [
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_TEN, dwellMs: null }],
  [{ idx: S_THIRTY, dwellMs: null }],
  [{ idx: S_NAME, dwellMs: null }],
  [{ idx: S_LINE, dwellMs: null }],
  [{ idx: S_CEIL, dwellMs: null }],
];
const BOX = { x: 24, y: 62, w: 372, h: 340 };
const PANEL = { x: 412, y: 230, w: 244, h: 172 };
const N_FOR = [1, 2, 10, 30, 30, 30, 30];
const LEAD = [
  { text: 'the flame, inside a wall', bg: 'bad' },
  { text: 'still cooks', bg: 'bad' },
  { text: 'the water carries it away', bg: 'good' },
  { text: 'the cell stays at 37', bg: 'good' },
  { text: 'cellular respiration', bg: 'accent', size: 19 },
  { text: 'one drop would cook it', bg: 'bad' },
  { text: 'past 30: nothing more', bg: 'warning' },
];
const SUPPORT = [
  [{ text: 'short circuit', bg: 'labelMuted' }],
  [{ text: 'short circuit', bg: 'labelMuted' }],
  [{ text: 'ten small pieces', bg: 's2' }],
  [{ text: 'this is what the seed does', bg: 's2' }],
  [{ text: 'one word: steps', bg: 'warning' }],
  [{ text: 'the flame takes the drop', bg: 'warning' }, { text: '30 steps: 30 coins', bg: 'good' }],
  [{ text: 'the real staircase: about 30', bg: 's5' }],
];

export class StaircaseSceneLabelled extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One glucose burned inside a cell, replayed step by step. With one step the wheel catches one ATP and the other ' +
    'eighty-nine coins arrive as heat at once: the water climbs to 69 degrees and every enzyme unfolds, a short ' +
    'circuit, the flame done inside a wall. Two steps still cook, at 63 degrees. Ten steps catch ten ATP and the heat ' +
    'comes in ten small pieces the water carries away, leaving 45 degrees. Thirty steps catch thirty ATP, with sixty ' +
    'coins still going to heat, holding 39 - this is what the seed does, the diya\'s fall in thirty small falls. ' +
    'Burning glucose in small steps inside a cell is cellular respiration, the same equation as the flame, and the ' +
    'whole difference is the number of steps. Past thirty steps each step is too small to recharge a coin and nothing ' +
    'more is gained.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Drop it again' },
    // a count of steps, not a percentage: the scene's own readouts say "N steps"
    { type: 'slider', id: 'steps', label: 'Steps:', min: 1, max: CEIL_K, step: 1, value: CEILING, suffix: '' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lay = cellLayout(BOX);
    this._n = CEILING;
    this._drop = new Drop(1);
    this._resT = -1;
    this._show = 1;
    this._cheered = false;
  }

  enter(stage) {
    this._n = N_FOR[Math.max(0, Math.min(6, stage))];
    this._show = this._n;
    this._drop = new Drop(this._n);
    this._drop.run();
    this._resT = -1;
    this._cheered = false;
  }

  isControlHidden(id) { return id === 'steps' && this.stage !== S_CEIL; }
  isControlDisabled() { return this._drop.busy; }
  getControlValue(id) { return id === 'steps' ? this._n : undefined; }

  /** The steps this beat replays, and the treads actually drawn. */
  _steps() { return this.stage >= S_NAME ? 30 : this._n; }
  _shown() { return this.stage === S_CEIL ? this._show : this._steps(); }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'run') { this._drop.run(); this._resT = -1; }
    else if (id === 'steps') {
      this._n = value; this._show = value;
      this._drop = new Drop(value); this._drop.run(); this._resT = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._resT >= 0) this._resT = Math.min(1.2, this._resT + d);
    this._drop.drawSteps(this._shown());
    if (this._drop.step(d, this._lay.stair) !== 'done') return;
    this._resT = 0;
    if (this.stage === S_THIRTY && !this._cheered) {
      this._cheered = true;
      this.celebrate(BOX.x + BOX.w / 2, 180, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._drop.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 406);
    const L = this._lay;
    const d = this._drop;
    const temp = d.shown;
    const cooked = d.phase === 'done' && d.peak >= COOK_AT;
    const steps = this._steps();
    const show = this._shown();

    drawCellBox(ctx, c, BOX);
    drawCellHeat(ctx, c, BOX, Math.max(0, (temp - 46) / 30), t);
    drawCellThermo(ctx, c, L.thermoX, L.stair.y0 - 6, L.stair.y1 + 6, temp);
    drawStaircase(ctx, c, L.stair, {
      n: d.n, show, u: d.u * (show / Math.max(1, d.n)), live: d.phase === 'run', spin: d.spin,
      caught: d.caught, pops: d.pops, heats: d.heats,
    });
    drawStairEnds(ctx, c, L.stair, { t });
    pill(ctx, c, 'glucose', L.stair.x0 + 48, L.topY, { bg: c.broth, size: 15, align: 'left' });
    for (let i = 0; i < 3; i++) drawEnzyme(ctx, c, BOX.x + 58 + i * 62, L.enzY, 13, cooked ? 1 : 0, t, i);
    pill(ctx, c, cooked ? 'enzymes unfolded' : 'enzymes folded', BOX.x + 156, BOX.y + BOX.h - 18,
      { bg: cooked ? c.bad : c.s5, size: 14 });
    pill(ctx, c, 'CO2 + water', 322, L.enzY, { bg: c.water, size: 14 });

    const landed = d.phase === 'done';
    drawReadout(ctx, c, {
      atp: landed ? caught(steps) : null,
      heat: landed ? heatOf(steps) : null,
      temp: landed ? Math.round(d.peak) : null,
      tempShown: temp,
    });
    this._panel(ctx, c, t);
    this._band(ctx, c, t);
  }

  /** The right-hand panel: the comparison on beats 4-5, the ceiling chart on 6. */
  _panel(ctx, c, t) {
    if (this.stage === S_CEIL) {
      drawCeilingChart(ctx, c, PANEL, this._show);
      return;
    }
    if (this.stage < S_NAME) {
      spotlight(ctx, c, READOUT.x, READOUT.y, READOUT.w, READOUT.h, t);
      return;
    }
    rr(ctx, PANEL.x + 3, PANEL.y + 5, PANEL.w, PANEL.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    // the flame and the seed: the same drop, a different number of steps
    pill(ctx, c, 'the same equation', PANEL.x + 12, PANEL.y + 20, { bg: c.s5, size: 14, align: 'left' });
    drawDiya(ctx, c, PANEL.x + 50, PANEL.y + 86, 0.52, t);
    pill(ctx, c, '1 step', PANEL.x + 168, PANEL.y + 66, { bg: c.s6, size: 14 });
    pill(ctx, c, 'all heat', PANEL.x + 168, PANEL.y + 92, { bg: c.labelMuted, size: 14 });
    this._miniCell(ctx, c, PANEL.x + 50, PANEL.y + 140);
    pill(ctx, c, '30 steps', PANEL.x + 168, PANEL.y + 126, { bg: c.s3, size: 14 });
    pill(ctx, c, '30 coins', PANEL.x + 168, PANEL.y + 152, { bg: c.s3, size: 14 });
  }

  /** A tiny cell with its staircase, for the comparison panel. */
  _miniCell(ctx, c, x, y) {
    const w = 78, h = 46;
    rr(ctx, x - w / 2, y - h / 2, w, h, 9);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.2);
    ctx.fill();
    ctx.strokeStyle = mix(c.glass, c.bgSurface, 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = c.s3;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      ctx.lineTo(x - w / 2 + 6 + k * ((w - 12) / 5), y - h / 2 + 7 + k * 6);
      ctx.lineTo(x - w / 2 + 6 + (k + 1) * ((w - 12) / 5), y - h / 2 + 7 + k * 6);
    }
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(x - w / 2 + 6 + (k + 0.5) * ((w - 12) / 5), y - h / 2 + 7 + k * 6 - 3, 3, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
    }
  }

  /** The band under the bench: this beat's claim, then what it rests on. */
  _band(ctx, c, t) {
    const lead = LEAD[Math.max(0, Math.min(6, this.stage))];
    const sup = SUPPORT[Math.max(0, Math.min(6, this.stage))];
    const q = popAt(this.age, 0.35);
    if (q) pill(ctx, c, lead.text, 340, 434, { bg: c[lead.bg], size: lead.size ?? 16, ...q });
    ctx.font = font(c, 800, 15);
    let total = 0;
    for (const f of sup) total += ctx.measureText(f.text).width + 24;
    total += 8 * (sup.length - 1);
    let x = 340 - total / 2;
    sup.forEach((f, i) => {
      const w = ctx.measureText(f.text).width + 24;
      const r = popAt(this.age, 0.6 + i * 0.14);
      if (r) pill(ctx, c, f.text, x + w / 2, 476, { bg: c[f.bg], size: 15, ...r });
      x += w + 8;
    });
  }
}
