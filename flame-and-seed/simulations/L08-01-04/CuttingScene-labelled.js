/**
 * CuttingScene-labelled - blk-l08-01-04-s04 (explain). Replays what the
 * comparison found: a clone is a living thing made by mitosis alone, it is
 * fast and needs no partner, and every copy is nearly the same, so a field of
 * them is a field with one set of locks.
 *
 * Beats (splitSteps counts 4):
 *   0 A clone is a mitosis - the first plant, and the three ways this lesson
 *     makes one by division: a cutting, a bud, a healed half. Press Cut again
 *     and another copy joins the shelf below, and the strip gains two amber
 *     cells for it.
 *   1 Fast, no partner - the same plant cut again and again in a line, out to
 *     a banana bunch and an alphonso mango. No seed, no pollen, one season.
 *   2 The cost - a row of eight identical plants, every one wearing the same
 *     lock, and the one key that fits all of them. The few slips a copy makes
 *     are the only difference left, and they are slow.
 *   3 The whole claim - four chips over a row of near-identical plants: made by
 *     mitosis alone, fast, no partner, nearly all the same.
 *
 * Canvas: copies springing onto the shelf, a lock badge on every plant, a key
 * hovering over the row. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, rr, ellipse, mix, lighten, darken, alpha, outBack } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  STRIP, WINDOW_CHIP, drawTapeRow, drawBenchBackdrop, drawBenchTop,
  drawMoongPlant, drawYeastBud, drawHydraBody, drawLock, drawSmallPlant,
} from './CuttingKit.js';

const S_CLONE = 0, S_FAST = 1, S_COST = 2, S_TAKE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_CLONE, dwellMs: null }],
  [{ idx: S_FAST, dwellMs: null }],
  [{ idx: S_COST, dwellMs: null }],
  [{ idx: S_TAKE, dwellMs: null }],
];

const MAX_COPIES = 7;
/** The first fourteen cells of the region. Each new copy takes two of them. */
const FLAG_SET = [2, 5, 8, 11, 14, 17, 3, 6, 9, 12, 15, 18, 1, 7];
const CARD = { x: 24, y: 320, w: 632, h: 184 };
const SHELF_A = 232;             // the beat's own picture stands on this shelf
const SHELF_B = 292;             // the learner's copies stand on this one
const FIG_Y = 230;
const COPY_Y = 290;
const copyX = (i) => 110 + i * 80;

export class CuttingSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What the comparison found. A clone is a new living thing made by mitosis alone: a cutting, a yeast bud, or ' +
    'each half of a cut hydra, carrying its parent\'s tape with a couple of letters different. Cloning is fast and ' +
    'needs no partner, so the Cavendish banana you buy is a cutting of one plant and the alphonso mango on your ' +
    'table is a graft from one. The cost is that every clone is nearly the same: a field of them is a field with one ' +
    'set of locks, waiting for one key, and the few slips a copy makes are the only difference left, and they are ' +
    'slow.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Cut again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._copies = 2;      // two copies exist when the scene opens
    this._born = 0.9;      // seconds since the newest copy appeared (saturates at 0.9)
    this._celebrated = false;
  }

  enter(stage) {
    if (stage === S_CLONE) { this._copies = 2; this._celebrated = false; }
    this._born = 0.9;
  }

  isControlDisabled() { return this._copies >= MAX_COPIES; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this._cut();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._copies >= MAX_COPIES) return;
    if (p.y > 236 && p.y < 306 && p.x > 24 && p.x < 656) this._cut();
  }

  _cut() {
    this._copies = Math.min(MAX_COPIES, this._copies + 1);
    this._born = 0;
  }

  update(d) {
    if (this._born < 0.9) this._born = Math.min(0.9, this._born + d);
    if (!this._celebrated && this._copies >= 4) {
      this._celebrated = true;
      this.celebrate(340, 150, 30);
    }
  }

  busy() { return this._born < 0.9; }

  /** The cells this many copies have flagged on the strip: two each. */
  get flags() { return FLAG_SET.slice(0, Math.min(FLAG_SET.length, this._copies * 2)); }
  get slipCount() { return this.flags.length; }
  get newest() { return this._born < 0.9 ? outBack(Math.min(1, this._born / 0.55)) : 1; }

  // -- Draw ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBenchBackdrop(ctx, c, t);
    const titles = {
      [S_CLONE]: 'a clone: made by mitosis alone',
      [S_FAST]: 'fast, and no partner',
      [S_COST]: 'nearly all the same',
      [S_TAKE]: 'what the comparison found',
    };
    pill(ctx, c, titles[this.stage] ?? 'clones', W / 2, 30, { bg: c.s5, size: 15 });
    if (this.stage === S_CLONE) this._drawFamily(ctx, c, t);
    else if (this.stage === S_FAST) this._drawChain(ctx, c, t);
    else if (this.stage === S_COST) this._drawCost(ctx, c, t);
    else this._drawTake(ctx, c, t);
    this._drawShelf(ctx, c, t);
    this._drawStrip(ctx, c, t);
  }

  /** Beat 0: one parent, and the three ways of copying it by division. */
  _drawFamily(ctx, c, t) {
    drawBenchTop(ctx, c, 24, 656, SHELF_A);
    const at = [340, 480, 620];
    pill(ctx, c, 'the first plant', 140, 72, { bg: c.s3, size: 15 });
    drawMoongPlant(ctx, c, 140, FIG_Y, 0.85, { grow: 1, t, pod: true });
    // the lineage: one line out of the parent, a drop into each copy
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(140, 150);
    ctx.lineTo(620, 150);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const x of at) {
      ctx.beginPath();
      ctx.moveTo(x, 150);
      ctx.lineTo(x, 168);
      ctx.stroke();
    }
    ctx.restore();
    const kids = [
      { x: at[0], chip: 'a cutting', at: 0.25 },
      { x: at[1], chip: 'a yeast bud', at: 0.55 },
      { x: at[2], chip: 'a hydra half', at: 0.85 },
    ];
    for (let i = 0; i < kids.length; i++) {
      const k = kids[i];
      const a = popAt(this.age, k.at);
      pill(ctx, c, k.chip, k.x, 72, { bg: c.warning, size: 15, ...(a || {}) });
      if (i === 0) drawMoongPlant(ctx, c, k.x, FIG_Y, 0.8, { grow: 1, t, pod: false });
      else if (i === 1) drawYeastBud(ctx, c, k.x, FIG_Y, 0.85, { grow: 1, t });
      else {
        drawHydraBody(ctx, c, k.x - 20, FIG_Y - 3, 0.8, { tent: 0, half: true, t });
        drawHydraBody(ctx, c, k.x + 20, FIG_Y - 3, 0.8, { tent: 1, half: true, t });
      }
    }
    pill(ctx, c, "each carries its parent's tape", 380, 116, { bg: c.s7, size: 14, ...(popAt(this.age, 1.2) || {}) });
  }

  /** Beat 1: the line of cuttings, and the two fruits at the end of it. */
  _drawChain(ctx, c, t) {
    drawBenchTop(ctx, c, 24, 656, SHELF_A);
    const chain = [80, 180, 280, 375, 465];
    const n = Math.min(this._copies + 1, chain.length);
    drawMoongPlant(ctx, c, chain[0], FIG_Y, 0.72, { grow: 1, t, pod: true });
    pill(ctx, c, 'one plant', chain[0], 72, { bg: c.s3, size: 15 });
    for (let i = 1; i < n; i++) {
      const x = chain[i];
      const pop = i === n - 1 ? this.newest : 1;
      drawMoongPlant(ctx, c, x, FIG_Y, 0.62 * pop, { grow: 1, t, pod: false });
      this._arrow(ctx, c, chain[i - 1] + 22, x - 24, 198);
    }
    pill(ctx, c, 'a cutting of a cutting of a cutting', 280, 116, { bg: c.s5, size: 14, ...(popAt(this.age, 0.3) || {}) });
    this._drawFruit(ctx, c, 552, FIG_Y - 4, 'banana', t);
    this._drawFruit(ctx, c, 624, FIG_Y - 4, 'mango', t);
    let px = 40;
    const chips = [
      { text: 'no seed', bg: c.s1 },
      { text: 'no pollen', bg: c.s7 },
      { text: 'a season, not a decade', bg: c.s2 },
    ];
    for (let i = 0; i < chips.length; i++) {
      const a = popAt(this.age, 0.45 + i * 0.25);
      const box = pill(ctx, c, chips[i].text, px, 152, { bg: chips[i].bg, size: 15, align: 'left', ...(a || {}) });
      px += box.w + 10;
    }
    drawKabir(ctx, c, 648, 126, 0.44, 'think', t);
  }

  _arrow(ctx, c, x0, x1, y) {
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1, y - 7);
    ctx.lineTo(x1 + 8, y);
    ctx.lineTo(x1, y + 7);
    ctx.closePath();
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.restore();
  }

  /** A banana bunch and an alphonso mango: the two the slide names. */
  _drawFruit(ctx, c, x, y, kind, t) {
    if (kind === 'banana') {
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = darken(c.s2, 0.3);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x - 5 + i * 5, y - 24);
        ctx.quadraticCurveTo(x - 2 + i * 5, y - 4, x + 3 + i * 5, y + 14);
        ctx.stroke();
        ctx.strokeStyle = c.s2;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 5 + i * 5, y - 24);
        ctx.quadraticCurveTo(x - 2 + i * 5, y - 4, x + 3 + i * 5, y + 14);
        ctx.stroke();
        ctx.restore();
      }
      rr(ctx, x - 8, y - 33, 22, 10, 5);
      ctx.fillStyle = mix(c.waste, c.s3, 0.5);
      ctx.fill();
      pill(ctx, c, 'banana', x, 252, { bg: c.s2, size: 14 });
    } else {
      ellipse(ctx, x, y + 2, 15, 18, 0.1);
      ctx.fillStyle = darken(c.s8, 0.3);
      ctx.fill();
      ellipse(ctx, x, y, 14, 17, 0.1);
      ctx.fillStyle = mix(c.s8, c.warning, 0.45);
      ctx.fill();
      ellipse(ctx, x - 5, y - 6, 4, 5, -0.4);
      ctx.fillStyle = lighten(c.s8, 0.5);
      ctx.fill();
      ctx.strokeStyle = darken(c.s3, 0.2);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y - 16);
      ctx.quadraticCurveTo(x + 3, y - 26, x + 9, y - 30);
      ctx.stroke();
      pill(ctx, c, 'mango', x, 252, { bg: c.s8, size: 14 });
    }
  }

  /** Beat 2: the cost. Eight copies, one lock, one key. */
  _drawCost(ctx, c, t) {
    pill(ctx, c, 'all eight: the same lock', 330, 72, { bg: c.warning, size: 15, ...(popAt(this.age, 0.2) || {}) });
    pill(ctx, c, 'the few slips, and slow', 330, 108, { bg: c.s2, size: 15, ...(popAt(this.age, 0.5) || {}) });
    for (let i = 0; i < 8; i++) {
      const x = 92 + i * 64;
      drawSmallPlant(ctx, c, x, 216, 1.05, { t, face: true });
      drawLock(ctx, c, x, 178, 10, 0, { col: c.s1 });
    }
    drawBenchTop(ctx, c, 24, 656, 224);
    const kx = 606, ky = 158;
    ctx.save();
    ctx.strokeStyle = c.s1;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(kx - 14, ky, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(kx - 1, ky);
    ctx.lineTo(kx + 30, ky);
    ctx.moveTo(kx + 18, ky);
    ctx.lineTo(kx + 18, ky + 10);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'one key', kx - 6, ky + 36, { bg: c.s1, size: 15 });
    pill(ctx, c, 'it fits all eight', 330, 246, { bg: c.s6, size: 15, ...(popAt(this.age, 0.9) || {}) });
  }

  /** Beat 3: the claim, in four chips, over a row of near-identical plants. */
  _drawTake(ctx, c, t) {
    let px = 28;
    const chips = [
      { text: 'made by mitosis alone', bg: c.s1 },
      { text: 'fast', bg: c.s2 },
      { text: 'no partner', bg: c.s7 },
      { text: 'nearly all the same', bg: c.warning },
    ];
    for (let i = 0; i < chips.length; i++) {
      const a = popAt(this.age, 0.2 + i * 0.3);
      const box = pill(ctx, c, chips[i].text, px, 90, { bg: chips[i].bg, size: 15, align: 'left', ...(a || {}) });
      px += box.w + 10;
    }
    pill(ctx, c, "a parent's tape, and a handful of slips", 340, 132, { bg: c.s3, size: 15, ...(popAt(this.age, 1.3) || {}) });
    drawBenchTop(ctx, c, 24, 656, SHELF_A);
    const at = [150, 300, 450, 600];
    for (let i = 0; i < 4; i++) {
      const pop = i === 3 ? this.newest : 1;
      drawMoongPlant(ctx, c, at[i], FIG_Y, 0.78 * pop, { grow: 1, t, face: i === 3, pod: i === 0 });
      if (i < 3) this._arrow(ctx, c, at[i] + 26, at[i + 1] - 28, 196);
    }
    pill(ctx, c, 'a few letters apart, and no further', 340, 246, { bg: c.s5, size: 14, ...(popAt(this.age, 1.6) || {}) });
  }

  /** The learner's own copies, on the lower shelf: one more each time. */
  _drawShelf(ctx, c, t) {
    drawBenchTop(ctx, c, 24, 656, SHELF_B);
    pill(ctx, c, 'copies', 24, 268, { bg: c.s5, size: 14, align: 'left' });
    for (let i = 0; i < MAX_COPIES; i++) {
      if (i >= this._copies) break;
      const pop = i === this._copies - 1 ? this.newest : 1;
      drawMoongPlant(ctx, c, copyX(i), COPY_Y, 0.34 * pop, { grow: 1, t, face: false, pod: false });
    }
    if (this._copies >= MAX_COPIES) {
      pill(ctx, c, 'as many as you like: all the same', 340, 246, { bg: c.warning, size: 14 });
    }
  }

  _drawStrip(ctx, c, t) {
    const { x, y, w, h } = CARD;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'one tape, every copy', x + 16, y + 20, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, WINDOW_CHIP, x + w - 16, y + 20, { bg: c.s7, size: 14, align: 'right' });
    const o = { offset: 0, done: true, flags: this.flags, key: 'cutting' };
    pill(ctx, c, 'parent', x + 44, STRIP.y0, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, `${this._copies} cop${this._copies === 1 ? 'y' : 'ies'}`, x + 44, STRIP.y1, { bg: c.labelMuted, size: 14 });
    drawTapeRow(ctx, c, STRIP.y0, { ...o, parent: true });
    drawTapeRow(ctx, c, STRIP.y1, o);
    if (this._copies < MAX_COPIES) {
      pill(ctx, c, 'cut again', W / 2, 448, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, 'the tape never really changes', W / 2, 448, { bg: c.warning, size: 15 });
    }
    const late = this.age - 1.6;
    if (late > 0) pill(ctx, c, `${this.slipCount} different, and all but the plant`, W / 2, 478, { bg: c.good, size: 15, alpha: Math.min(1, late / 0.4) });
  }
}
