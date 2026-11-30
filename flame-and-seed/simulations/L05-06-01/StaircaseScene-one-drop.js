/**
 * StaircaseScene-one-drop - blk-l05-06-01-s06 (what-if). Kabir sets one step
 * inside a seed and cooks it. Predict what the seed looks like after one
 * glucose, then turn the dial: with his one-step rule the water spikes, every
 * enzyme unfolds and the seed is boiled - and the diya beside it is perfectly
 * fine with the same drop, because a flame has nothing inside to cook.
 *
 * Beats (STEP ids, splitSteps() counts 3):
 *   0 setup - one step in the seed, the question, three answers to tap.
 *   1 run   - the dial. ON: one step, 1 coin, 69 C, boiled, then the diya.
 *             OFF: the real seed's thirty steps, 30 coins, 60 to heat, 39 C.
 *   2 nails - the result stays; the difference is the number of steps.
 *
 * Canvas: the drop falls, the water heats and the enzymes melt; the diya burns
 * on the other side of the duel. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, popAt, pill, rr, alpha, font,
  CEILING, COOK_AT, caught, heatOf,
  cellLayout, drawCellBox, drawCellThermo, drawCellHeat, drawCross, drawDiya,
  drawEnzyme, drawKabir, drawStairEnds, drawStaircase, drawTick, Drop,
} from './StaircaseKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const CELL = { x: 24, y: 54, w: 300, h: 316 };
const DUEL = { x: 348, y: 54, w: 308, h: 316 };
const DEGC = `${String.fromCharCode(0xb0)}C`;
const PICKS = [
  { key: 'boiled', text: 'boiled', col: 's6' },
  { key: 'asleep', text: 'asleep', col: 's5' },
  { key: 'sprouted', text: 'sprouted', col: 's2' },
];

export class StaircaseSceneOneDrop extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if. Kabir sets one step inside a seed. With his rule on, one glucose gives one ATP and the other ' +
    'eighty-nine coins arrive as heat at once: the water spikes to 69 degrees, every enzyme unfolds and the seed is ' +
    'boiled within a second. Beside it the diya burns the same drop with no wall around it, and the heat simply ' +
    'leaves as light, because a flame has nothing inside to unfold. With his rule off the real seed takes thirty ' +
    'steps, catches thirty ATP, sends the other sixty coins to heat and stays at 39 degrees. The difference between ' +
    'flame and seed is the number of steps.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's one step: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's one step: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'cook', label: 'Cook one glucose' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lay = cellLayout(CELL);
    this.mode = 'off';
    this._dialled = false;
    this._pick = null;
    this._n = 1;
    this._drop = new Drop(1);
    this._resT = -1;
    this._revealT = -1;
    this._pickBoxes = [];
  }

  enter(stage) {
    if (stage !== S_SETUP) return;
    this.mode = 'off';
    this._dialled = false;
    this._n = 1;
    this._drop = new Drop(1);
    this._resT = -1;
    this._revealT = -1;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._drop.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._n = id === 'on' ? 1 : CEILING;
      this._drop = new Drop(this._n);
      this._drop.run();
    } else if (id === 'cook') {
      this._drop = new Drop(this._n);
      this._drop.run();
    }
    this._resT = -1;
    this._revealT = -1;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._drop.busy) return;
    if (this.stage === S_SETUP) {
      if (this._pick) return;
      for (const b of this._pickBoxes) {
        if (p.x >= b.x0 && p.x <= b.x0 + b.w && p.y >= b.y0 && p.y <= b.y0 + b.h) {
          this._pick = b.key;
          this.requestUiUpdate?.();
          return;
        }
      }
      return;
    }
    if (this._dialled) {
      this._drop = new Drop(this._n);
      this._drop.run();
      this._resT = -1;
      this._revealT = -1;
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    if (this._resT >= 0) this._resT = Math.min(1.2, this._resT + d);
    if (this._revealT >= 0) this._revealT = Math.min(1.2, this._revealT + d);
    if (this._drop.step(d, this._lay.stair) !== 'done') return;
    this._resT = 0;
    if (this._revealT < 0) {
      this._revealT = 0;
      if (this.mode === 'on') this.celebrate(CELL.x + CELL.w / 2, 210, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._drop.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 374);
    const L = this._lay;
    const d = this._drop;
    const temp = d.shown;
    const landed = d.phase === 'done';
    const cooked = landed && d.peak >= COOK_AT;

    drawCellBox(ctx, c, CELL);
    drawCellHeat(ctx, c, CELL, Math.max(0, (temp - 46) / 30), t);
    drawCellThermo(ctx, c, L.thermoX, L.stair.y0 - 6, L.stair.y1 + 6, temp);
    drawStaircase(ctx, c, L.stair, {
      n: d.n, show: d.n, u: d.u, live: d.phase === 'run', spin: d.spin,
      caught: d.caught, pops: d.pops, heats: d.heats,
    });
    drawStairEnds(ctx, c, L.stair, { t });
    pill(ctx, c, 'glucose', L.stair.x0 + 48, L.topY, { bg: c.broth, size: 15, align: 'left' });
    pill(ctx, c, 'the seed', CELL.x + CELL.w - 20, CELL.y + 20, { bg: c.s5, size: 15, align: 'right' });
    for (let i = 0; i < 3; i++) drawEnzyme(ctx, c, CELL.x + 54 + i * 60, L.enzY, 13, cooked ? 1 : 0, t, i);
    pill(ctx, c, cooked ? 'enzymes unfolded' : 'enzymes folded', CELL.x + 150, CELL.y + CELL.h - 18,
      { bg: cooked ? c.bad : c.s5, size: 14 });
    this._result(ctx, c, landed);
    this._duel(ctx, c, t);
    this._band(ctx, c, t);
    this._kabir(ctx, c, t);
  }

  /** The three numbers the seed came out with, under the cell. */
  _result(ctx, c, landed) {
    const n = caught(this._n);
    const cells = landed ? [
      { text: `${n} coin${n === 1 ? '' : 's'}`, bg: c.warning, size: 15 },
      { text: `${heatOf(this._n)} to heat`, bg: c.flame, size: 15 },
      { text: `${Math.round(this._drop.peak)} ${DEGC}`, bg: c.s1, size: 15 },
    ] : [{ text: 'not run yet', bg: c.labelMuted, size: 15 }];
    ctx.font = font(c, 800, 14);
    let total = 0;
    for (const r of cells) total += ctx.measureText(r.text).width + 24;
    total += 8 * (cells.length - 1);
    let x = CELL.x + CELL.w / 2 - total / 2;
    for (const r of cells) {
      const w = ctx.measureText(r.text).width + 24;
      pill(ctx, c, r.text, x + w / 2, 406, { bg: r.bg, size: r.size });
      x += w + 8;
    }
  }

  /** The other side of the duel: a dark card until the run reveals the diya. */
  _duel(ctx, c, t) {
    if (this._revealT < 0) {
      rr(ctx, DUEL.x, DUEL.y, DUEL.w, DUEL.h, 16);
      ctx.strokeStyle = alpha(c.stroke, 0.7);
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
      pill(ctx, c, 'the other side', DUEL.x + DUEL.w / 2, DUEL.y + 34, { bg: c.labelMuted, size: 15 });
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 72, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', DUEL.x + DUEL.w / 2, DUEL.y + 170);
      pill(ctx, c, 'still hidden', DUEL.x + DUEL.w / 2, DUEL.y + 262, { bg: c.labelMuted, size: 15 });
      return;
    }
    rr(ctx, DUEL.x, DUEL.y, DUEL.w, DUEL.h, 16);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 3;
    ctx.stroke();
    pill(ctx, c, 'the diya', DUEL.x + DUEL.w / 2, DUEL.y + 34, { bg: c.flame, size: 16 });
    pill(ctx, c, 'same drop', DUEL.x + DUEL.w / 2, DUEL.y + 70, { bg: c.labelMuted, size: 15 });
    const q = popAt(this._revealT, 0.1);
    drawDiya(ctx, c, DUEL.x + 100, DUEL.y + 168, 1.25, t);
    if (q) pill(ctx, c, 'no wall', DUEL.x + 252, DUEL.y + 172, { bg: c.warning, size: 15, ...q });
    if (q) pill(ctx, c, 'heat leaves', DUEL.x + 252, DUEL.y + 208, { bg: c.flame, size: 15, ...q });
    if (q) pill(ctx, c, 'as light', DUEL.x + 252, DUEL.y + 244, { bg: c.flame, size: 15, ...q });
    if (q) pill(ctx, c, 'nothing to cook', DUEL.x + DUEL.w / 2, DUEL.y + 290, { bg: c.good, size: 15, ...q });
  }

  /** The right-hand band: the question, the answers, then the verdict. */
  _band(ctx, c, t) {
    this._pickBoxes = [];
    const cx = DUEL.x + DUEL.w / 2;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: one glucose in the seed?', cx, 406,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      const widths = this._widths(ctx, c, 16, PICKS.map((p) => p.text));
      let x = cx - (widths.reduce((a, b) => a + b, 0) + 8 * (PICKS.length - 1)) / 2;
      PICKS.forEach((p, i) => {
        const hot = this._pick === p.key;
        const b = pill(ctx, c, p.text, x + widths[i] / 2, 440,
          { bg: hot ? c[p.col] : c.labelMuted, size: 16, scale: hot ? 1.08 : 1 });
        this._pickBoxes.push({ key: p.key, x0: b.x0, y0: b.y0, w: b.w, h: b.h });
        x += widths[i] + 8;
      });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', cx, 406, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      pill(ctx, c, 'then cook one glucose', cx, 440, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (this._resT < 0) {
      pill(ctx, c, this.mode === 'on' ? 'one step' : 'thirty steps', cx, 406, { bg: c.s5, size: 16 });
      pill(ctx, c, 'cooking...', cx, 440, { bg: c.labelMuted, size: 15 });
      return;
    }
    const on = this.mode === 'on';
    const q = popAt(this._resT, 0);
    if (q) pill(ctx, c, on ? 'the seed is boiled' : 'the seed stays cool', cx, 406,
      { bg: on ? c.bad : c.good, size: 17, ...q });
    if (this.stage === S_NAILS) {
      const r = popAt(this._resT, 0.25);
      if (r) pill(ctx, c, 'the number of steps', cx, 440, { bg: c.accent, size: 16, ...r });
      return;
    }
    const widths = this._widths(ctx, c, 15, PICKS.map((p) => p.text));
    const mark = on ? 26 : 0;
    // the marks sit to the right of each chip, so the group is nudged left to stay centred
    const mid = cx - (on ? 18 : 0);
    let x = mid - (widths.reduce((a, b) => a + b, 0) + mark * PICKS.length + 8 * (PICKS.length - 1)) / 2;
    PICKS.forEach((p, i) => {
      pill(ctx, c, p.text, x + widths[i] / 2, 440, { bg: on ? c[p.col] : c.labelMuted, size: 15 });
      if (on) {
        if (p.key === 'boiled') drawTick(ctx, c, x + widths[i] + 13, 440, 9, c.good);
        else drawCross(ctx, c, x + widths[i] + 13, 440, 9, c.bad);
      }
      x += widths[i] + mark + 8;
    });
    if (!on) {
      const r = popAt(this._resT, 0.3);
      if (r) pill(ctx, c, 'the real measurement: the other way', cx, 476, { bg: c.bad, size: 14, ...r });
    }
  }

  _widths(ctx, c, size, texts) {
    ctx.font = font(c, 800, size);
    return texts.map((t) => ctx.measureText(t).width + 24);
  }

  _kabir(ctx, c, t) {
    const wrong = this._resT >= 0 && this.mode === 'on';
    const mood = this.stage === S_NAILS || wrong ? 'oops' : 'proud';
    drawKabir(ctx, c, 70, 500, 0.5, mood, t);
    const b = pill(ctx, c, 'nothing inside to unfold', 214, 498, { bg: c.s6, size: 14 });
    if (wrong) drawCross(ctx, c, b.x0 + b.w + 16, 498, 11, c.bad);
  }
}
