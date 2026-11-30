/**
 * LaddooKitchenScene - blk-l03-02-04-s02 (observe). Run Ajji's laddoo kitchen
 * with 6, 2, 5 and read which ingredient is gone, then hunt for a stock where
 * sugar runs out first and for one that leaves nothing over, then switch to the
 * molecule kitchen and find the water from 3 mol H2 and 2 mol O2.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - cups and laddoos at real size; the molecule kitchen swaps cups
 *              for moles; nothing is slowed.
 *   1 Run    - 6, 2, 5. Make: scoops go in, 24 laddoos pile up, the ghee dish
 *              empties and the log records the run.
 *   2 Find   - change the stock: sugar first, then nothing left over (confetti).
 *   3 Moles  - 2 H2 + O2 gives 2 H2O; 3 mol and 2 mol in stock; how much water,
 *              and what is left.
 *
 * Canvas: scoops flying, laddoos piling up and gas balls joining into water are
 * all motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, rr, mix, darken, lighten, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAYOUT, ING, Kitchen, MolKitchen, cook, num, waterRun, runVerdict, drawLog, drawMolLog, drawBoard, cardText, drawMark,
} from './LaddooKit.js';

const S_LENS = 0, S_RUN = 1, S_FIND = 2, S_MOL = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
  [{ idx: S_MOL, dwellMs: null }],
];

const READ_X = LAYOUT.read.x, READ_Y = LAYOUT.read.y, READ_W = LAYOUT.read.w, READ_H = LAYOUT.read.h;
const HINT_X = 208;

export class LaddooKitchenScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Ajji\'s laddoo kitchen. The recipe is 2 cups of besan, 1 cup of ghee and 1 cup of sugar for 12 laddoos, and ' +
    'the shelf holds 6, 2 and 5. Besan allows 3 batches, ghee 2 and sugar 5, so the kitchen makes 2 batches, ' +
    '24 laddoos, and the ghee runs out first; 2 cups of besan and 3 cups of sugar are left over. Change the stock ' +
    'to make sugar run out first, and to 4, 2, 2 to leave nothing over at all. The molecule kitchen runs the same ' +
    'arithmetic in moles: 2 hydrogen plus 1 oxygen gives 2 water, so 3 mol of hydrogen and 2 mol of oxygen make ' +
    '3 mol of water, 54 grams, with half a mole of oxygen left over.';

  static CONTROLS = [
    { type: 'slider', id: 'besan', label: 'besan', min: 0, max: 8, step: 1, value: 6, suffix: ' cups' },
    { type: 'slider', id: 'ghee', label: 'ghee', min: 0, max: 8, step: 1, value: 2, suffix: ' cups' },
    { type: 'slider', id: 'sugar', label: 'sugar', min: 0, max: 8, step: 1, value: 5, suffix: ' cups' },
    { type: 'button', id: 'make', label: 'Make' },
    { type: 'slider', id: 'h2', label: 'H2', min: 0.5, max: 4, step: 0.5, value: 3, suffix: ' mol' },
    { type: 'slider', id: 'o2', label: 'O2', min: 0.5, max: 4, step: 0.5, value: 2, suffix: ' mol' },
    { type: 'button', id: 'kitchen', label: 'Laddoo kitchen', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'molecules', label: 'Molecule kitchen', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'kitchen';
    this._kit = new Kitchen();
    this._mol = new MolKitchen(3, 2);
    this._log = [];
    this._molLog = [];
    this._sugarAt = -1;
    this._noneAt = -1;
    this._doneAt = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => { rr(g, x - 15, y - 12, 30, 24, 5); g.fillStyle = c.broth; g.fill(); },
        text: 'cups and laddoos: real size',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            g.beginPath(); g.arc(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 3.4, 0, Math.PI * 2);
            g.fillStyle = i % 2 ? c.labelMuted : c.s6; g.fill();
          }
        },
        text: 'moles stand in for cups', sub: 'the molecule kitchen is a swap',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fillStyle = c.accent; g.fill();
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y - 5); g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.stroke();
        },
        text: 'nothing is slowed', sub: 'a batch is a batch',
      },
    ];
  }

  enter(stage) {
    if (stage === S_LENS) {
      this._kit.set(6, 2, 5);
      this._mol.set(3, 2);
      this._log = [];
      this._molLog = [];
      this._sugarAt = -1;
      this._noneAt = -1;
      this._doneAt = -1;
      this.mode = 'kitchen';
    }
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'kitchen' || id === 'molecules') return this.stage < S_FIND;
    if (id === 'make') return false;
    if (this.mode === 'molecules') return id !== 'h2' && id !== 'o2';
    return id === 'h2' || id === 'o2';
  }

  isControlDisabled() { return this._kit.busy || this._mol.busy; }

  getControlValue(id) {
    const s = this._kit.stock;
    if (id === 'besan') return s.besan;
    if (id === 'ghee') return s.ghee;
    if (id === 'sugar') return s.sugar;
    if (id === 'h2') return this._mol.h2;
    if (id === 'o2') return this._mol.o2;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const s = this._kit.stock;
    if (id === 'besan' || id === 'ghee' || id === 'sugar') {
      const v = Math.max(0, Math.min(8, Math.round(Number(value) || 0)));
      this._kit.set(id === 'besan' ? v : s.besan, id === 'ghee' ? v : s.ghee, id === 'sugar' ? v : s.sugar);
      this._doneAt = -1;
    } else if (id === 'h2' || id === 'o2') {
      const v = Math.max(0.5, Math.min(4, Number(value) || 0.5));
      this._mol.set(id === 'h2' ? v : this._mol.h2, id === 'o2' ? v : this._mol.o2);
      this._doneAt = -1;
    } else if (id === 'make') {
      if (this.mode === 'molecules') this._mol.run(); else this._kit.run();
      this._doneAt = -1;
    } else if (id === 'kitchen' || id === 'molecules') {
      this.mode = id;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this.isControlDisabled()) return;
    if (this.mode === 'molecules') {
      const m = LAYOUT.mix;
      if (Math.hypot(p.x - m.x, p.y - m.y) < m.r + 18) this.onControlChange('make', true);
      return;
    }
    if (Math.hypot(p.x - LAYOUT.pan.x, p.y - (LAYOUT.pan.y + 14)) < LAYOUT.pan.r + 12) {
      this.onControlChange('make', true);
    }
  }

  update(d) {
    const kitEvent = this._kit.step(d);
    if (kitEvent === 'done') {
      const r = this._kit.res;
      this._log.push({ ...this._kit.stock, ...r });
      this._doneAt = this.clock;
      if (r.noneLeft && this._noneAt < 0) {
        this._noneAt = this.clock;
        this.celebrate(LAYOUT.plate.x, LAYOUT.plate.y - 40, 30);
      }
      if (r.sugarFirst && this._sugarAt < 0) this._sugarAt = this.clock;
      this.requestUiUpdate?.();
    }
    const molEvent = this._mol.step(d);
    if (molEvent === 'done') {
      const r = this._mol.res;
      this._molLog.push({ h2: this._mol.h2, o2: this._mol.o2, water: r.water,
        left: leftText(r), excess: r.hLeft > 0.001 || r.oLeft > 0.001 });
      this._doneAt = this.clock;
      this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._kit.busy || this._mol.busy) return true;
    return this._doneAt >= 0 && this.clock - this._doneAt < 0.4;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.mode === 'molecules') this._drawMoleculeKitchen(ctx, c, t);
    else this._drawLaddooKitchen(ctx, c, t);
    if (this.stage === S_LENS) return;
    if (this.mode === 'molecules') {
      drawMolLog(ctx, c, LAYOUT.log.x, LAYOUT.log.y, LAYOUT.log.w, this._molLog, { highlight: this._doneAt >= 0 });
    } else {
      drawLog(ctx, c, LAYOUT.log.x, LAYOUT.log.y, LAYOUT.log.w, this._log, { highlight: this._doneAt >= 0 });
    }
    this._drawReadout(ctx, c, t);
    drawKabir(ctx, c, 572, 516, 0.6, this._mood(), t);
    this._drawFinds(ctx, c, t);
    this._drawHint(ctx, c, t);
  }

  _mood() {
    if (this._noneAt >= 0) return 'proud';
    if (this._kit.busy || this._mol.busy) return 'think';
    return 'think';
  }

  // -- the laddoo kitchen -------------------------------------------------------------

  _drawLaddooKitchen(ctx, c, t) {
    this._kit.draw(ctx, c, t);
    const r = this._kit.res;
    // One chip under each dish: what is in it right now.
    ING.forEach((ing, i) => {
      const b = LAYOUT.bowls[i];
      const inIt = this._kit.inDish[ing.key];
      const isLimit = this._kit.done && r.limit === ing.key;
      const txt = inIt > 0 ? `${ing.name} ${num(inIt)}` : this._kit.ran ? `${ing.name}: gone` : `${ing.name} 0`;
      pill(ctx, c, txt, b.x, LAYOUT.dishChipY, { bg: isLimit ? c.warning : c.labelMuted, size: 15 });
    });
    pill(ctx, c, this._kit.done ? `${r.made} batches of 12` : 'the plate is empty',
      LAYOUT.plate.x, LAYOUT.benchLabelY,
      { bg: this._kit.done && r.made > 0 ? c.good : c.labelMuted, size: 15 });
    this._recipeChip(ctx, c);
  }

  _recipeChip(ctx, c) {
    pill(ctx, c, 'laddoo kitchen', 20, 34, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'recipe: 2 \u00b7 1 \u00b7 1 \u2192 12 laddoos', 20, 74, { bg: c.labelMuted, size: 15, align: 'left' });
  }

  // -- the molecule kitchen ------------------------------------------------------------

  _drawMoleculeKitchen(ctx, c, t) {
    this._mol.draw(ctx, c, t);
    // One row of chips under the shelf: what is in stock, and the recipe.
    const y = LAYOUT.mStockY;
    let x = 20;
    x += pill(ctx, c, `${num(this._mol.h2)} mol H2`, x, y, { bg: c.labelMuted, size: 15, align: 'left' }).w + 10;
    x += pill(ctx, c, '2 H2 + O2 \u2192 2 H2O', x, y, { bg: c.labelMuted, size: 15, align: 'left' }).w + 10;
    pill(ctx, c, `${num(this._mol.o2)} mol O2`, x, y, { bg: c.s6, size: 15, align: 'left' });
    const r = this._mol.res;
    const seen = this._mol.done || this._molLog.length > 0;
    pill(ctx, c, seen ? `${num(r.water)} mol water` : 'no water yet',
      LAYOUT.beaker.x, LAYOUT.benchLabelY, { bg: seen ? c.water : c.labelMuted, size: 15 });
    const left = leftText(r);
    pill(ctx, c, seen ? left : 'the excess jar', LAYOUT.leftJar.x, LAYOUT.benchLabelY,
      { bg: seen && left === 'nothing left' ? c.good : c.warning, size: 15 });
    pill(ctx, c, 'molecule kitchen', 20, 34, { bg: c.accent, size: 15, align: 'left' });
  }

  // -- the readout card -----------------------------------------------------------------

  _drawReadout(ctx, c, t) {
    drawBoard(ctx, c, READ_X, READ_Y, READ_W, READ_H);
    if (this.mode === 'molecules') {
      const r = this._mol.res;
      const seen = this._mol.done || this._molLog.length > 0;
      cardText(ctx, c, seen ? `${num(r.water)} mol` : 'water', READ_X + 16, READ_Y + 30, { size: 26, display: true });
      cardText(ctx, c, seen ? `${num(r.grams)} g of water` : 'how much water?', READ_X + 16, READ_Y + 58,
        { size: 15, muted: !seen });
      const lim = !seen ? 'make it to find out'
        : r.limit ? `${r.limit} runs out first` : 'nothing left over';
      pill(ctx, c, lim, READ_X + 16, READ_Y + 80,
        { bg: !seen ? c.labelMuted : r.limit ? c.warning : c.good, size: 14, align: 'left' });
    } else {
      const r = this._kit.res;
      const seen = this._kit.done || this._log.length > 0;
      cardText(ctx, c, seen ? `${r.laddoos}` : 'laddoos', READ_X + 16, READ_Y + 30, { size: 26, display: true });
      const lim = seen ? runVerdict(r, { sep: ': ', exact: 'the recipe, exact' }) : 'nothing cooked yet';
      pill(ctx, c, lim, READ_X + 16, READ_Y + 58,
        { bg: !seen || r.made === 0 ? c.labelMuted : r.limit ? c.warning : c.good, size: 15, align: 'left' });
      const any = r.left.besan + r.left.ghee + r.left.sugar > 0;
      pill(ctx, c, any ? 'the rest sits unused' : 'nothing left over', READ_X + 16, READ_Y + 80,
        { bg: any ? c.labelMuted : c.good, size: 14, align: 'left' });
    }
  }

  // -- the two finds, and the one hint ---------------------------------------------------

  _drawFinds(ctx, c, t) {
    if (this._noneAt < 0 && this._sugarAt < 0) return;
    let x = 16;
    if (this._sugarAt >= 0) {
      const p = popAt(this.clock - this._sugarAt, 0);
      if (p) x += this._findChip(ctx, c, 'sugar first', x, c.warning, p).w + 10;
    }
    if (this._noneAt >= 0) {
      const p = popAt(this.clock - this._noneAt, 0.2);
      if (p) this._findChip(ctx, c, 'nothing left over', x, c.good, p);
    }
  }

  /**
   * One find's chip, with its tick drawn as strokes inside the chip. A \u2713
   * glyph is tofu without the course font, so the mark is stroked, the way
   * LaddooKitchenScene-labelled draws its own. It pops with the chip, and
   * wears the chip's ink, so it reads as part of the chip.
   */
  _findChip(ctx, c, text, x, bg, p) {
    const box = pill(ctx, c, text, x, LAYOUT.findY, { bg, size: 15, align: 'left', ...p });
    const mx = box.x0 + box.w - 16, my = box.y0 + box.h / 2;
    ctx.save();
    ctx.globalAlpha *= p.alpha;
    ctx.translate(mx, my);
    ctx.scale(p.scale, p.scale);
    ctx.translate(-mx, -my);
    drawMark(ctx, { ...c, good: c.bgDeep }, true, mx, my, 0.45);
    ctx.restore();
    return box;
  }

  _hint() {
    if (this.mode === 'molecules') {
      if (!this._molLog.length) return 'make the water';
      return null;
    }
    if (!this._log.length) return 'make the laddoos';
    if (this.stage === S_RUN) return this._noneAt >= 0 ? null : 'try another stock';
    if (this.stage === S_FIND) {
      if (this._sugarAt < 0) return 'find: sugar runs out first';
      if (this._noneAt < 0) return 'now: nothing left over';
      return 'switch to the molecule kitchen';
    }
    if (this.stage === S_MOL) return 'switch to the molecule kitchen';
    return null;
  }

  _drawHint(ctx, c, t) {
    const h = this._hint();
    if (!h) return;
    pill(ctx, c, h, HINT_X, LAYOUT.hintY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}

function leftText(r) {
  const parts = [];
  if (r.hLeft > 0.001) parts.push(`${num(r.hLeft)} mol H2`);
  if (r.oLeft > 0.001) parts.push(`${num(r.oLeft)} mol O2`);
  return parts.length ? parts.join(' + ') : 'nothing left';
}
