/**
 * LaddooKitchenScene-labelled - blk-l03-02-04-s03 (explain). Replays the
 * laddoo kitchen result one paragraph at a time: which ingredient each stock
 * allows, which one runs out first and so sets the limit, then the same
 * arithmetic in moles, and finally a jar of extra hydrogen that changes nothing.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Shelf   - 6, 2, 5 makes three, two and five batches; the kitchen makes two
 *                batches, 24 laddoos, and the ghee is gone.
 *   1 Name    - the first ingredient to run out is the limiting reagent; the
 *                other two are in excess.
 *   2 Moles   - 3 mol H2 would make 3 mol of water, 2 mol O2 would make 4;
 *                hydrogen runs out first: 3 mol, 54 g, 0.5 mol of O2 left.
 *   3 Stops   - the pan stops when the first reactant is gone, and that sets
 *                how much product there is.
 *   4 Extra   - extra hydrogen sits there; the water stays at 4 mol.
 *
 * Canvas: the scoops, the laddoo heap and the gas balls joining are the motion;
 * "Make again" replays whichever beat you are on. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, rr, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawMark } from '../L01-01-04/RecipeKit.js';
import {
  LAYOUT, ING, Kitchen, MolKitchen, num, drawBoard, cardText,
} from './LaddooKit.js';

const S_SHELF = 0, S_NAME = 1, S_MOLES = 2, S_STOPS = 3, S_EXTRA = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_SHELF, dwellMs: null }],
  [{ idx: S_NAME, dwellMs: null }],
  [{ idx: S_MOLES, dwellMs: null }],
  [{ idx: S_STOPS, dwellMs: null }],
  [{ idx: S_EXTRA, dwellMs: null }],
];

const PANEL = { x: 430, y: 24, w: 236, h: 344 };
const PX = PANEL.x + 14, PW = PANEL.w - 28;
const HINT_X = 208;

export class LaddooKitchenSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The laddoo kitchen again, with the words on it. Six cups of besan is three batches, two cups of ghee is two ' +
    'batches and five cups of sugar is five, so the kitchen makes two batches, 24 laddoos, and the ghee runs out ' +
    'first: it is the limiting reagent, and the besan and sugar are in excess. The molecule kitchen does the same ' +
    'in moles: 3 mol of hydrogen would make 3 mol of water, 2 mol of oxygen would make 4, so hydrogen runs out ' +
    'first and 3 mol of water, 54 grams, is made with half a mole of oxygen left over. Adding more hydrogen to a ' +
    'stock where oxygen is the limit does not make more water; it just sits there.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Make again' },
    { type: 'button', id: 'more', label: 'Add 1 mol H2' },
  ];

  constructor(container, config) {
    super(container, config);
    this._kit = new Kitchen();
    this._mol = new MolKitchen(3, 2);
    this._added = 0;
    this._sinceDone = -1;
  }

  enter(stage) {
    this._sinceDone = -1;
    this._added = 0;
    // Both kitchens are reset on every beat, including the one this beat does
    // not use: a run left half-played from a beat nobody watched would otherwise
    // show up as progress on this one.
    this._kit.reset();
    this._mol.reset();
    if (stage === S_MOLES) {
      this._mol.set(3, 2);
      this._mol.run();
    } else if (stage === S_EXTRA) {
      this._mol.set(5, 2);
      this._mol.run();
    } else {
      this._kit.set(6, 2, 5);
      this._kit.run();
    }
  }

  isControlHidden(id) { return id === 'more' && this.stage !== S_EXTRA; }
  isControlDisabled() { return this._kit.busy || this._mol.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._sinceDone = -1;
    if (id === 'again') {
      if (this._moles()) this._mol.run(); else this._kit.run();
    } else if (id === 'more') {
      this._added++;
      this._mol.set(Math.min(8, this._mol.h2 + 1), this._mol.o2);
      this._mol.finish();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.isControlDisabled()) return;
    if (this._moles()) {
      const m = LAYOUT.mix;
      if (Math.hypot(p.x - m.x, p.y - m.y) < m.r + 18) this.onControlChange('again');
    } else if (Math.hypot(p.x - LAYOUT.pan.x, p.y - (LAYOUT.pan.y + 16)) < LAYOUT.pan.r + 12) {
      this.onControlChange('again');
    }
  }

  _moles() { return this.stage === S_MOLES || this.stage === S_EXTRA; }

  update(d) {
    if (this._kit.step(d) === 'done' || this._mol.step(d) === 'done') this._sinceDone = 0;
    // Capped at 1 s, well past the 0.4 s the settle needs: a stamp on the
    // engine clock would read a different number on a lesson that was walked
    // to this beat than on one resumed straight onto it.
    else if (this._sinceDone >= 0) this._sinceDone = Math.min(1, this._sinceDone + d);
  }

  busy() {
    if (this._kit.busy || this._mol.busy) return true;
    return this._sinceDone >= 0 && this._sinceDone < 0.4;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this._moles()) this._drawMolecules(ctx, c, t);
    else this._drawLaddoos(ctx, c, t);
    this._drawPanel(ctx, c, t);
    drawKabir(ctx, c, 572, 516, 0.6, this._mood(), t);
    this._drawTakeaway(ctx, c, t);
  }

  _mood() {
    if (this.stage === S_EXTRA && this._added > 0) return 'oops';
    if (this.stage === S_NAME) return 'think';
    return 'proud';
  }

  // -- the laddoo side ------------------------------------------------------------------

  _drawLaddoos(ctx, c, t) {
    this._kit.draw(ctx, c, t);
    const r = this._kit.res;
    const nameIt = this.stage === S_NAME || this.stage === S_STOPS;
    // The chips carry the beat's fixed answer, never the run's live level, so the
    // same word is not in the same place twice while the scoops are still flying.
    ING.forEach((ing, i) => {
      const b = LAYOUT.bowls[i];
      const left = r.left[ing.key];
      const isLimit = r.limit === ing.key;
      let txt = left > 0 ? `${ing.name} ${num(left)}` : `${ing.name}: gone`;
      const bg = isLimit ? c.warning : c.labelMuted;
      if (nameIt && isLimit) txt = 'the limit';
      else if (nameIt && left > 0) txt = 'in excess';
      pill(ctx, c, txt, b.x, LAYOUT.dishChipY, { bg, size: 15 });
      if (nameIt && isLimit) {
        // A ring round the dish that set the limit, and a tick beside it.
        ctx.beginPath();
        ctx.ellipse(b.x, LAYOUT.bowlY - 11, b.r + 9, 15, 0, 0, Math.PI * 2);
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.stroke();
        const g = popAt(this.age, 0.2);
        if (g) {
          ctx.save();
          ctx.globalAlpha *= g.alpha;
          drawMark(ctx, c, true, b.x, LAYOUT.bowlY - 34, 0.8);
          ctx.restore();
        }
      }
    });
    pill(ctx, c, 'laddoo kitchen', 20, 34, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, '2 besan \u00b7 1 ghee \u00b7 1 sugar \u2192 12', 20, 74, { bg: c.labelMuted, size: 15, align: 'left' });
  }

  // -- the molecule side ------------------------------------------------------------------

  _drawMolecules(ctx, c, t) {
    this._mol.draw(ctx, c, t);
    const y = LAYOUT.mStockY;
    let x = 20;
    x += pill(ctx, c, `${num(this._mol.h2)} mol H2`, x, y, { bg: c.labelMuted, size: 15, align: 'left' }).w + 10;
    x += pill(ctx, c, '2 H2 + O2 \u2192 2 H2O', x, y, { bg: c.labelMuted, size: 15, align: 'left' }).w + 10;
    pill(ctx, c, `${num(this._mol.o2)} mol O2`, x, y, { bg: c.s6, size: 15, align: 'left' });
    const r = this._mol.res;
    pill(ctx, c, `${num(r.water)} mol water`, LAYOUT.beaker.x, LAYOUT.benchLabelY, { bg: c.water, size: 15 });
    const left = excessText(r);
    pill(ctx, c, left, LAYOUT.leftJar.x, LAYOUT.benchLabelY,
      { bg: left === 'nothing left' ? c.good : c.warning, size: 15 });
    pill(ctx, c, 'molecule kitchen', 20, 34, { bg: c.accent, size: 15, align: 'left' });
  }

  // -- the right-hand board, one beat at a time ------------------------------------------------

  _drawPanel(ctx, c, t) {
    drawBoard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h, this._panelTitle(), 1, c.labelMuted);
    if (this._moles()) this._molePanel(ctx, c, t);
    else this._laddooPanel(ctx, c, t);
  }

  _panelTitle() {
    if (this.stage === S_MOLES) return 'each on its own';
    if (this.stage === S_EXTRA) return 'the stock, in moles';
    return 'the shelf, in cups';
  }

  _rule(ctx, c, y) {
    rr(ctx, PX, y, PW, 2, 1);
    ctx.fillStyle = alpha(c.stroke, 0.7);
    ctx.fill();
  }

  _laddooPanel(ctx, c, t) {
    const r = this._kit.res;
    const a = this.age;
    // How many batches each stock allows.
    ING.forEach((ing, i) => {
      const n = r.b[ing.key];
      const lo = Math.min(r.b.besan, r.b.ghee, r.b.sugar);
      const q = popAt(a, 0.15 + i * 0.2);
      const y = PANEL.y + 46 + i * 30;
      if (!q) return;
      pill(ctx, c, `${n} batches`, PX + PW, y, { bg: n === lo ? c.warning : c.labelMuted, size: 14, align: 'right', ...q });
      cardText(ctx, c, `${ing.name} ${this._kit.stock[ing.key]}`, PX, y, q);
    });
    this._rule(ctx, c, PANEL.y + 46 + 3 * 30 + 10);
    const y = PANEL.y + 46 + 3 * 30 + 50;
    if (this.stage === S_SHELF) {
      const q = popAt(a, 1.1);
      if (q) cardText(ctx, c, `${r.laddoos} laddoos`, PX, y, { size: 26, display: true, ...q });
      pill(ctx, c, `${r.made} batches`, PX, y + 36, { bg: c.accent, size: 15, align: 'left', ...q });
      pill(ctx, c, 'ghee is gone', PX + PW, y + 74, { bg: c.warning, size: 15, align: 'right', ...popAt(a, 1.5) });
      pill(ctx, c, `besan ${num(r.left.besan)}, sugar ${num(r.left.sugar)} left`, PX, y + 112,
        { bg: c.labelMuted, size: 14, align: 'left', ...popAt(a, 1.9) });
    } else {
      const q = popAt(a, 0.2);
      if (q) {
        cardText(ctx, c, 'ghee', PX, y, { size: 22, display: true, ...q });
        pill(ctx, c, 'runs out first', PX + PW, y, { bg: c.warning, size: 15, align: 'right', ...q });
      }
      cardText(ctx, c, 'the limiting reagent', PX, y + 36, { size: 15, ...popAt(a, 0.5) });
      const q2 = popAt(a, 0.9);
      if (q2) {
        cardText(ctx, c, 'besan, sugar', PX, y + 74, { size: 15, muted: true, ...q2 });
        pill(ctx, c, 'in excess', PX + PW, y + 74, { bg: c.labelMuted, size: 14, align: 'right', ...q2 });
      }
      pill(ctx, c, 'it sets the count', PX + PW / 2, y + 116, { bg: c.accent, size: 15, ...popAt(a, 1.4) });
    }
  }

  _molePanel(ctx, c, t) {
    const r = this._mol.res;
    const a = this.age;
    const row = (i, left, right, bg, at) => {
      const q = popAt(a, at);
      if (!q) return;
      const ry = PANEL.y + 46 + i * 30;
      cardText(ctx, c, left, PX, ry, { size: 15, ...q });
      pill(ctx, c, right, PX + PW, ry, { bg, size: 14, align: 'right', ...q });
    };
    const moles = this.stage === S_MOLES;
    row(0, `${num(this._mol.h2)} mol H2`, moles ? `${num(r.byH)} mol water` : 'in excess', c.labelMuted, 0.15);
    row(1, `${num(this._mol.o2)} mol O2`, moles ? `${num(r.byO)} mol water` : 'the limit',
      moles ? c.labelMuted : c.warning, 0.35);
    this._rule(ctx, c, PANEL.y + 46 + 2 * 30 + 10);
    const y = PANEL.y + 46 + 2 * 30 + 50;
    const at = moles ? 1.1 : 0.9;
    const q = popAt(a, at);
    if (q) cardText(ctx, c, `${num(r.water)} mol water`, PX, y, { size: 26, display: true, ...q });
    cardText(ctx, c, `${num(r.grams)} g`, PX, y + 36, { size: 15, muted: true, ...popAt(a, at + 0.2) });
    pill(ctx, c, moles ? 'H2 runs out' : 'O2 runs out', PX + PW, y + 36,
      { bg: c.warning, size: 15, align: 'right', ...popAt(a, at + 0.4) });
    const left = excessText(r);
    pill(ctx, c, left, PX, y + 74, { bg: left === 'nothing left' ? c.good : c.warning, size: 14, align: 'left', ...popAt(a, at + 0.8) });
    if (!moles && this._added > 0) {
      pill(ctx, c, 'water: still 4 mol', PX + PW, y + 112, { bg: c.accent, size: 14, align: 'right', ...popAt(a, at + 1.1) });
    }
  }

  // -- the one takeaway chip, and the replay hint ---------------------------------------------

  _takeaway(c) {
    if (this.stage === S_SHELF) return null;
    if (this.stage === S_NAME) return ['ghee set the limit', c.warning];
    if (this.stage === S_MOLES) return ['3 mol, 54 g, 0.5 mol left', c.good];
    if (this.stage === S_STOPS) return ['the first one gone stops it', c.accent];
    return this._added > 0 ? ['extra H2 just sits there', c.accent] : ['add a mole of H2', c.accent];
  }

  _drawTakeaway(ctx, c, t) {
    const tk = this._takeaway(c);
    if (tk) {
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, tk[0], HINT_X, LAYOUT.hintY, { bg: tk[1], size: 15, ...q });
    } else if (!this._kit.busy && !this._mol.busy) {
      pill(ctx, c, 'make again to watch it', HINT_X, LAYOUT.hintY,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}

function excessText(r) {
  const parts = [];
  if (r.hLeft > 0.001) parts.push(`${num(r.hLeft)} mol H2`);
  if (r.oLeft > 0.001) parts.push(`${num(r.oLeft)} mol O2`);
  return parts.length ? `${parts.join(' + ')} left` : 'nothing left';
}
