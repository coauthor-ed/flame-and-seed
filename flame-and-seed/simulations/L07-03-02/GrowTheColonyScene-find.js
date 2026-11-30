/**
 * GrowTheColonyScene (preset: find) - blk-l07-03-02-s02 (observe). Ajji's dish
 * of bacteria, too few to glow by themselves, and a dropper of pure signal.
 * Add the signal a drop at a time, read the glow after each, and find the
 * concentration where the colony flips from off to on.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens card - 61 cells too few to glow alone; one drop is 0.6 uM; the
 *                  pocket's fit is a dial, not a molecule.
 *   1 Add drops - the dish dark, the glow meter empty, the record empty. The
 *                  learner drops signal in and watches the glow meter and the
 *                  sweep card fill; confetti at the flip.
 *   2 Open the Lens - the magnified cell on the membrane: the switch dimers,
 *                  their two pockets, and how many are bent. The dropper and
 *                  the sweep keep working behind it.
 *   3 The pocket sets it - the fit dial live. Each setting starts a fresh
 *                  sweep and the last one stays on the card as a ghost line,
 *                  so the jump visibly moves.
 *
 * Canvas: drops falling, cells lighting one by one, dimers folding over.
 * Labels are chips and readings only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, drawWall, drawShelf, drawCard, mix } from '../shared/StoryKit.js';
import {
  Dish, DISH, INSET, GLOW_CARD, REC_CARD, FIT_DEF, FIT_MIN, FIT_MAX,
  dimCol, glowCol, fitWord, um, drawDish, drawDropper, drawFallingDrop, drawZoomCell,
  drawSweep, drawMeter, FALL_S, DIMERS, tickMark,
} from './ColonyKit.js';

const S_LENS = 0, S_SWEEP = 1, S_IN = 2, S_FIT = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SWEEP, dwellMs: null }],
  [{ idx: S_IN, dwellMs: null }],
  [{ idx: S_FIT, dwellMs: null }],
];

const BENCH_Y = 440;
const TOP_Y = 28;
const HINT_Y = 492;
const row = (i) => 396 + i * 28;      // the record card's rows

export class GrowTheColonySceneFind extends StoryScene {
  static CONTINUOUS = false;   // comes to rest between drops: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A dish of 61 bacteria, too few to glow on their own, and a dropper of signal: one drop is 0.6 micromolar. ' +
    'Add drops and read the glow after each. The glow stays at zero for many drops, then jumps from about half ' +
    'to full within one or two drops; at the default pocket fit that happens at 5.4 micromolar, the ninth drop. ' +
    'Open the Lens on one cell to watch the fraction of switch dimers bent in both pockets climb slowly while the ' +
    'glow jumps. Turn the pocket fit up and the threshold falls to 1.8 micromolar; turn it down and it rises to ' +
    '7.8 micromolar.';

  static CONTROLS = [
    { type: 'button', id: 'drop', label: 'Add a drop' },
    { type: 'button', id: 'lens', label: 'Lens on the switch' },
    { type: 'slider', id: 'fit', label: 'Pocket fit:', min: FIT_MIN, max: FIT_MAX, step: 1, value: FIT_DEF, suffix: ' of 10' },
    { type: 'button', id: 'again', label: 'Fresh dish' },
  ];

  constructor(container, config) {
    super(container, config);
    this._dish = null;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          for (const [dx, dy] of [[-11, 4], [2, -5], [12, 6]]) {
            g.beginPath(); g.arc(x + dx, y + dy, 5.4, 0, Math.PI * 2);
            g.fillStyle = dimCol(c); g.fill();
          }
        },
        text: '61 cells: too few to glow alone',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x, y - 11);
          g.quadraticCurveTo(x + 8, y - 1, x + 6, y + 6);
          g.arc(x, y + 6, 6, 0, Math.PI);
          g.quadraticCurveTo(x - 8, y - 1, x, y - 11);
          g.closePath();
          g.fillStyle = c.s2; g.fill();
        },
        text: 'one drop = 0.6 \u00b5M of signal',
      },
      {
        icon: (g, x, y) => {
          g.fillStyle = mix(c.s5, c.glass, 0.25);
          g.beginPath(); g.arc(x - 5, y - 5, 4.4, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(x + 5, y - 5, 4.4, 0, Math.PI * 2); g.fill();
          g.fillStyle = c.s2;
          g.beginPath(); g.arc(x - 5, y - 5, 2.6, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(x + 5, y - 5, 2.6, 0, Math.PI * 2); g.fill();
        },
        text: 'the pocket\'s fit is a dial',
      },
    ];
  }

  enter(stage) {
    if (!this._dish) {
      this._dish = new Dish(FIT_DEF);
      this._lens = false;
      this._ghost = [];
      this._ladder = {};
      this._flipAt = -1;
      this._pct = 0;
      this._pctAt = -1;
    }
    if (stage === S_FIT) this._lens = true;
  }

  // -- controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'lens') return this.stage < S_IN;
    if (id === 'fit') return this.stage !== S_FIT;
    return false;
  }

  isControlDisabled(id) { return this._dish.busy; }

  getControlValue(id) { return id === 'fit' ? this._dish.fit : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'drop') this._addDrop();
    else if (id === 'lens') this._lens = !this._lens;
    else if (id === 'fit') { this._dish.fit = value | 0; this._restart(); }
    else if (id === 'again') this._restart();
    this.requestUiUpdate?.();
  }

  _addDrop() {
    if (this._dish.addDrop()) { this._flipAt = -1; this._pctAt = this.clock; this.requestUiUpdate?.(); }
  }

  _restart() {
    if (this._dish.pts.length) this._ghost = this._dish.pts;
    const fit = this._dish.fit;
    this._dish.reset(fit);
    this._flipAt = -1;
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._dish.busy) return;
    const dInset = Math.hypot(p.x - INSET.x, p.y - INSET.y) < INSET.r + 4;
    if (this._lens && dInset) { this._lens = false; this.requestUiUpdate?.(); return; }
    const inDish = Math.hypot(p.x - DISH.x, p.y - DISH.y) < DISH.r + 10;
    if (inDish) this._addDrop();
    else if (Math.abs(p.x - DISH.x) < 22 && p.y > 40 && p.y < 132) this._addDrop();   // the dropper
  }

  // -- model ------------------------------------------------------------------

  update(d) {
    // the readout is sampled, not per-frame: it steps in 5% and holds, so the
    // number and the meter never disagree by more than one step
    const pct = Math.round(this._dish.shown * 20) * 5;
    if (pct !== this._pct && this.clock - this._pctAt > 0.28) {
      this._pct = pct;
      this._pctAt = this.clock;
    }
    const ev = this._dish.step(d);
    if (!ev) return;
    if (ev === 'flip') {
      this._ladder[this._dish.fit] = this._dish.conc;
      this._flipAt = this.clock;
      this.celebrate(DISH.x, DISH.y - 30, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._dish.busy; }

  // -- drawing ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const dish = this._dish;
    drawShelf(ctx, c, 12, 400, BENCH_Y);
    drawDish(ctx, c, t, {
      conc: dish.conc, shown: dish.shown, splash: dish.splash,
    });
    if (this.stage === S_LENS) return;

    drawDropper(ctx, c, DISH.x, 52, t, { dip: dish.phase === 'fall' ? 1 : 0 });
    if (dish.phase === 'fall') {
      drawFallingDrop(ctx, c, DISH.x, 138, 264, dish.t / FALL_S, t);
    }
    if (this._lens) {
      drawZoomCell(ctx, c, t, { fit: dish.fit, bent: dish.bentShown, rate: dish.shown });
      pill(ctx, c, 'glow genes', INSET.x, INSET.y + INSET.r * 0.66, { bg: c.s5, size: 15 });
    }

    // top strip: what has gone in, and how the pocket is set
    pill(ctx, c, `signal ${um(dish.conc)}`, 16, TOP_Y, { bg: c.s2, size: 14, align: 'left' });
    if (this.stage === S_FIT) {
      pill(ctx, c, `pocket: ${fitWord(dish.fit)}`, 396, TOP_Y, { bg: c.s5, size: 14, align: 'right' });
    }
    this._drawGlowCard(ctx, c, t);
    drawSweep(ctx, c, this._dish.pts, { ghost: this._ghost, thr: this._dish.thr, title: 'your sweep' });
    this._drawRecord(ctx, c, t);
    this._drawHint(ctx, c, t);
  }

  _drawGlowCard(ctx, c, t) {
    const dish = this._dish;
    const { x, y, w, h } = GLOW_CARD;
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, 'the glow', x + 12, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, `${this._pct}%`, x + w - 12, y + 20, {
      bg: this._pct >= 50 ? glowCol(c) : c.labelMuted, size: 22, display: true, align: 'right',
    });
    drawMeter(ctx, c, x + 16, y + 44, w - 32, 14, Math.max(dish.shown, this._pct / 100), glowCol(c));
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`drops: ${dish.drops}`, x + 16, y + 80);
    if (this._lens) {
      ctx.textAlign = 'right';
      ctx.fillText(`bent: ${Math.round(dish.bentShown * DIMERS)} of ${DIMERS}`, x + w - 16, y + 80);
    }
  }

  _drawRecord(ctx, c, t) {
    const dish = this._dish;
    const { x, y, w, h } = REC_CARD;
    drawCard(ctx, c, x, y, w, h);
    const title = this.stage === S_IN ? 'on the switch' : this.stage === S_FIT ? 'thresholds by fit' : 'your record';
    pill(ctx, c, title, x + 12, y + 17, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.textBaseline = 'middle';
    if (this.stage === S_FIT) { this._drawLadder(ctx, c); return; }
    if (this.stage === S_IN) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.fillText(`bent: ${Math.round(dish.bentShown * DIMERS)} of ${DIMERS}`, x + 16, row(0));
      ctx.fillText(`genes: ${dish.shown > 0.5 ? 'on' : 'off'}`, x + 16, row(1));
      ctx.fillText('dimer: 2 pockets', x + 16, row(2));
      return;
    }
    const found = dish.thr >= 0;
    const q = found ? popAt(this.clock - this._flipAt, 0) : null;
    ctx.textAlign = 'left';
    if (found) {
      ctx.fillStyle = c.warning;
      ctx.font = font(c, 800, 15);
      ctx.fillText(`threshold: ${um(dish.thr)}`, x + 16, row(0));
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      const wide = dish.flipWidth;
      ctx.fillText(wide > 0 ? `off to on: ${wide} drop${wide === 1 ? '' : 's'}` : 'off to on: 1 drop', x + 16, row(1));
      ctx.fillText(`in ${dish.drops} drop${dish.drops === 1 ? '' : 's'} of signal`, x + 16, row(2));
    } else {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.fillText('threshold: not yet', x + 16, row(0));
      ctx.fillText(dish.drops ? 'keep dropping, then read' : 'add a drop, then read', x + 16, row(1));
    }
    if (q) {
      pill(ctx, c, 'the flip', x + w - 16, y + 17, { bg: c.good, size: 14, align: 'right', ...q });
    }
  }

  /** Ten slots, one per fit, in two columns: what the pocket did to the threshold. */
  _drawLadder(ctx, c) {
    const { x } = REC_CARD;
    ctx.textBaseline = 'middle';
    for (let fit = FIT_MIN; fit <= FIT_MAX; fit++) {
      const i = fit - 1;
      const cx = x + 16 + (i < 5 ? 0 : 118);
      const cy = 396 + (i % 5) * 20;
      const got = this._ladder[fit];
      // A drawn tick on the ones already tried, never the U+2713 character:
      // that code point lives in the dingbats block and a font stack with no
      // glyph for it renders an empty box.
      let tx = cx;
      if (got != null) {
        tickMark(ctx, cx + 5, cy, 5.5, c.good);
        tx = cx + 16;
      }
      ctx.font = font(c, got != null ? 800 : 700, 14);
      ctx.fillStyle = got != null ? c.label : c.labelMuted;
      ctx.textAlign = 'left';
      ctx.fillText(got != null ? `${fit} \u2192 ${got.toFixed(1)}` : `${fit} \u2192 ?`, tx, cy);
    }
  }

  _drawHint(ctx, c, t) {
    const dish = this._dish;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this.stage === S_IN && !this._lens) {
      pill(ctx, c, 'open the Lens on one cell', DISH.x, HINT_Y, { bg: c.accent, size: 15, ...pulse });
      return;
    }
    if (dish.busy || dish.full) return;
    if (dish.thr < 0) {
      pill(ctx, c, dish.drops ? 'keep dropping, then read' : 'add a drop, then read', DISH.x, HINT_Y, { bg: c.accent, size: 15, ...pulse });
    } else if (this.stage === S_FIT) {
      pill(ctx, c, 'turn the fit, find it again', DISH.x, HINT_Y, { bg: c.accent, size: 15, ...pulse });
    } else {
      pill(ctx, c, 'fresh dish, then sweep again', DISH.x, HINT_Y, { bg: c.labelMuted, size: 15 });
    }
  }
}
