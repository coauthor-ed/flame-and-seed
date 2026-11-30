/**
 * GrowTheColonyScene (preset: find-labelled) - blk-l07-03-02-s03 (explain).
 * The same threshold, taken apart: one bacterium's wall, the switch dimers
 * standing on it with their two pockets, the glow genes' tape inside, and the
 * response curve the learner traces by dosing the signal in.
 *
 * Beats (splitSteps counts 4):
 *   0 Few bent  - the signal drifting in and leaving; few dimers bent, the
 *                  genes' tape empty and the glow meter at zero.
 *   1 The flip  - the loop drawn back from the switched-on cell to the signal;
 *                  sweeping the signal runs it to full and pops the threshold.
 *   2 The pocket- the fit dial live. The curve at the old setting stays on the
 *                  card as a ghost, so the threshold visibly slides.
 *   3 The lesson- the two ends of the curve named, and the pocket and the loop
 *                  tagged on the cell.
 *
 * Canvas: the signal drifting and binding, dimers folding over, the genes'
 * tape filling, the curve being traced. Labels are chips and readings only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, drawWall, drawShelf, drawCard, darken } from '../shared/StoryKit.js';
import {
  SwitchCell, GLOW_CARD, REC_CARD, PLOT, FIT_DEF, FIT_MIN, FIT_MAX, MAX_UM, DIMERS,
  glowCol, signalCol, fitWord, um, curveAt, drawDropper, drawFallingDrop, drawZoomCell,
  drawSweep, drawMeter, genesChipY, thrFromCurve,
} from './ColonyKit.js';

const S_FEW = 0, S_FLIP = 1, S_POCKET = 2, S_LESSON = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_FEW, dwellMs: null }],
  [{ idx: S_FLIP, dwellMs: null }],
  [{ idx: S_POCKET, dwellMs: null }],
  [{ idx: S_LESSON, dwellMs: null }],
];

const CELL = { x: 198, y: 296, r: 146 };
const BENCH_Y = 452;
const TOP_Y = 28;
const HINT_Y = 486;
const row = (i) => 396 + i * 26;

const sxOf = (conc) => PLOT.x0 + ((PLOT.x1 - PLOT.x0) * Math.max(0, Math.min(MAX_UM, conc))) / MAX_UM;
const syOf = (g) => PLOT.y1 - (PLOT.y1 - PLOT.y0) * Math.max(0, Math.min(1, g));

export class GrowTheColonySceneFindLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest between sweeps: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One bacterium under the Lens, with switch dimers standing on its wall, each with two pockets, and the glow ' +
    'genes tape inside. Dose the signal in and watch: a few dimers bend, the genes start copying, and at 5.4 ' +
    'micromolar the glow jumps from nothing to full, because the cells with the switch on make more signal, ' +
    'which bends more dimers and makes more signal again. The pocket sets where that jump happens: a tighter ' +
    'pocket needs only 1.8 micromolar, a looser one needs 7.8. A threshold is the concentration at which the ' +
    'switch flips from mostly off to mostly on.';

  static CONTROLS = [
    { type: 'button', id: 'sweep', label: 'Drop the signal in' },
    // the units are the ones the canvas chips already use: "signal 5.4 uM", "fit 5 of 10"
    { type: 'slider', id: 'signal', label: 'Signal:', min: 0, max: 12, step: 0.2, value: 0, suffix: ' \u00b5M' },
    { type: 'slider', id: 'fit', label: 'Pocket fit:', min: FIT_MIN, max: FIT_MAX, step: 1, value: FIT_DEF, suffix: ' of 10' },
    { type: 'button', id: 'again', label: 'Empty the dish' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = null;
  }

  enter(stage) {
    if (!this._cell) {
      this._cell = new SwitchCell(FIT_DEF);
      this._ghost = null;
      this._flipAt = -1;
      this._flipFit = -1;
    }
    this._cell.sweeping = false;
  }

  // -- controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'fit') return this.stage < S_POCKET;
    return false;
  }

  isControlDisabled(id) { return id !== 'again' && this._cell.busy; }

  getControlValue(id) {
    if (id === 'signal') return Math.round(this._cell.S * 10) / 10;
    if (id === 'fit') return this._cell.fit;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sweep') this._sweep();
    else if (id === 'signal') this._setSignal(value);
    else if (id === 'fit') this._setFit(value | 0);
    else if (id === 'again') { this._cell.reset(); this._ghost = null; this._flipAt = -1; this._flipFit = -1; }
    this.requestUiUpdate?.();
  }

  _sweep() {
    this._cell.sweep();
    this._flipFit = -1;
    this.requestUiUpdate?.();
  }

  _setSignal(S) {
    this._cell.sweeping = false;
    this._cell.setSignal(S);
  }

  _setFit(fit) {
    this._ghost = curveAt(this._cell.fit);
    this._cell.fit = fit;
    this._flipFit = -1;
  }

  // -- model ------------------------------------------------------------------

  update(d) {
    const ev = this._cell.step(d);
    if (ev !== 'flip') return;
    if (this._flipFit === this._cell.fit) return;
    this._flipFit = this._cell.fit;
    this._flipAt = this.clock;
    this.celebrate(CELL.x, CELL.y - 40, 26);
    this.requestUiUpdate?.();
  }

  busy() { return this._cell.busy; }

  // -- drawing ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 386, BENCH_Y);
    const cell = this._cell;
    drawZoomCell(ctx, c, t, { box: CELL, fit: cell.fit, bent: cell.bent, rate: cell.glow });
    drawDropper(ctx, c, CELL.x, 44, t, { dip: cell.busy ? 1 : 0 });
    if (cell.busy) {
      drawFallingDrop(ctx, c, CELL.x, 132, 214, (t * 1.5) % 1, t);
    }
    pill(ctx, c, 'glow genes', CELL.x, genesChipY(CELL), { bg: c.s5, size: 15 });
    pill(ctx, c, `signal ${um(cell.S)}`, 16, TOP_Y, { bg: signalCol(c), size: 14, align: 'left' });
    if (this.stage >= S_POCKET) {
      pill(ctx, c, `fit ${cell.fit} of 10`, 386, TOP_Y, { bg: c.s5, size: 14, align: 'right' });
    }
    this._drawBeatChips(ctx, c, t);
    this._drawGlowCard(ctx, c, t);
    this._drawCurve(ctx, c, t);
    this._drawRecord(ctx, c, t);
    this._drawHint(ctx, c, t);
  }

  /**
   * The loop, from the switched-on cell back up to the signal around it: a cell
   * with the switch on makes more signal, and that signal bends more dimers.
   * This is the feedback that sharpens the flip. The arrow leaves the cell
   * because the signal is made inside it; the glow genes make light, not
   * signal. The label says which way round the loop runs.
   */
  _drawLoop(ctx, c, t) {
    const on = this.stage >= S_FLIP;
    const x0 = CELL.x - 8, y0 = CELL.y + CELL.r * 0.3;
    const x1 = CELL.x - CELL.r * 0.62, y1 = CELL.y - CELL.r * 0.42;
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(CELL.x - CELL.r * 0.92, CELL.y + CELL.r * 0.1, x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    const a = Math.atan2(y1 - (CELL.y + CELL.r * 0.1), x1 - (CELL.x - CELL.r * 0.92));
    ctx.translate(x1, y1);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-13, -7); ctx.lineTo(-13, 7);
    ctx.closePath();
    ctx.fillStyle = c.good;
    ctx.fill();
    ctx.restore();
    if (on) pill(ctx, c, 'more signal made', CELL.x - CELL.r * 0.5, CELL.y - CELL.r * 0.02, { bg: c.good, size: 14 });
  }

  _drawBeatChips(ctx, c, t) {
    const st = this.stage;
    if (st === S_FEW) {
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'few bent', CELL.x + CELL.r * 0.42, CELL.y - CELL.r * 0.56, { bg: c.labelMuted, size: 15, ...q });
      return;
    }
    this._drawLoop(ctx, c, t);
    if (st === S_FLIP) {
      const q = popAt(this.age, 0.7);
      if (q) pill(ctx, c, 'in pairs', CELL.x + CELL.r * 0.42, CELL.y - CELL.r * 0.62, { bg: c.accent, size: 15, ...q });
      return;
    }
    if (st === S_POCKET) {
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, `pocket: ${fitWord(this._cell.fit)}`, CELL.x + CELL.r * 0.42, CELL.y - CELL.r * 0.56, { bg: c.s5, size: 15, ...q });
      return;
    }
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'pocket', CELL.x + CELL.r * 0.42, CELL.y - CELL.r * 0.56, { bg: c.s5, size: 15, ...q });
  }

  _drawGlowCard(ctx, c, t) {
    const cell = this._cell;
    const { x, y, w, h } = GLOW_CARD;
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, 'the glow', x + 12, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    const q = this._flipAt >= 0 ? popAt(this.clock - this._flipAt, 0) : null;
    pill(ctx, c, `${Math.round(cell.glow * 100)}%`, x + w - 12, y + 20, {
      bg: cell.glow >= 0.5 ? glowCol(c) : c.labelMuted, size: 22, display: true, align: 'right', ...(q ?? {}),
    });
    drawMeter(ctx, c, x + 16, y + 44, w - 32, 14, cell.glow, glowCol(c));
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`bent: ${Math.round(cell.bent * DIMERS)} of ${DIMERS}`, x + 16, y + 80);
    ctx.textAlign = 'right';
    ctx.fillText(`copy: ${Math.round(cell.glow * 100)}%`, x + w - 16, y + 80);
  }

  /** The response curve, traced by the signal as it climbs, with the threshold marked. */
  _drawCurve(ctx, c, t) {
    const cell = this._cell;
    const curve = curveAt(cell.fit);
    const shown = curve.filter((p) => p.c <= cell.S + 1e-6);
    const here = shown.length ? shown[shown.length - 1] : null;
    drawSweep(ctx, c, shown, { ghost: this._ghost, thr: -1, title: 'glow vs signal', emptyText: 'as the signal climbs' });
    if (this.stage >= S_FLIP) {
      const thr = thrFromCurve(curve);
      if (thr > 0) {
        const tx = Math.max(PLOT.x0 + 48, Math.min(PLOT.x1 - 48, sxOf(thr)));
        pill(ctx, c, `threshold ${um(thr)}`, tx, PLOT.y0 - 16, { bg: c.warning, size: 15 });
      }
    }
    if (here && cell.S > 0) {
      const px = sxOf(here.c), py = syOf(here.g);
      ctx.beginPath(); ctx.arc(px, py + 3, 8, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.warning, 0.35); ctx.fill();
      ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fillStyle = c.warning; ctx.fill();
    }
    if (this.stage === S_LESSON) {
      pill(ctx, c, 'mostly off', PLOT.x0 + 46, PLOT.y1 - 16, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'mostly on', PLOT.x1 - 46, PLOT.y0 + 16, { bg: glowCol(c), size: 14 });
    }
  }

  _drawRecord(ctx, c, t) {
    const cell = this._cell;
    const { x, y, w, h } = REC_CARD;
    drawCard(ctx, c, x, y, w, h);
    // kept short: the "the flip" chip pops in on this same row, to the right
    const titles = {
      [S_FEW]: 'the switch', [S_FLIP]: 'why it flips', [S_POCKET]: 'the pocket', [S_LESSON]: 'the threshold',
    };
    pill(ctx, c, titles[this.stage], x + 12, y + 17, { bg: c.labelMuted, size: 14, align: 'left' });
    const lines = {
      [S_FEW]: ['rarely finds it', 'leaves soon', `bent: ${Math.round(cell.bent * DIMERS)} of ${DIMERS}`],
      [S_FLIP]: ['pairs: 2 pockets', 'signal makes signal', 'below: nothing'],
      [S_POCKET]: ['loose fit: higher', 'tight fit: lower', 'one change in the tape'],
      [S_LESSON]: ['mostly off to mostly on', 'the pocket sets it', 'feedback sharpens it'],
    }[this.stage];
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    lines.forEach((s, i) => {
      ctx.fillStyle = i === lines.length - 1 ? c.label : c.labelMuted;
      ctx.font = font(c, i === lines.length - 1 ? 800 : 700, 14);
      ctx.fillText(s, x + 16, row(i));
    });
    if (this._flipAt >= 0) {
      const q = popAt(this.clock - this._flipAt, 0.2);
      if (q) pill(ctx, c, 'the flip', x + w - 16, y + 17, { bg: c.good, size: 14, align: 'right', ...q });
    }
  }

  _drawHint(ctx, c, t) {
    if (this._cell.busy) return;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this._cell.glow < 0.5) {
      pill(ctx, c, this._cell.S > 0 ? 'more signal' : 'drop the signal in', CELL.x, HINT_Y, { bg: c.accent, size: 15, ...pulse });
    } else if (this.stage === S_POCKET) {
      pill(ctx, c, 'turn the fit, watch the jump', CELL.x, HINT_Y, { bg: c.accent, size: 15, ...pulse });
    } else {
      pill(ctx, c, 'sweep it again', CELL.x, HINT_Y, { bg: c.labelMuted, size: 15 });
    }
  }
}
