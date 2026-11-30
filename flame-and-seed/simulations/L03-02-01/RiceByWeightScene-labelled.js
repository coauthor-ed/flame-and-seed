/**
 * RiceByWeightScene-labelled - blk-l03-02-01-s03 (explain). Why the shopkeeper's
 * trick works: grains of a kind weigh about the same, and atoms of one isotope
 * weigh exactly the same, so the same three presses count either. Then the six
 * numbers chemists hang on the yardstick, what those numbers mean, what they do
 * to water, and the count that lands on thirty whatever the atom weighs.
 *
 * Beats (splitSteps counts 5):
 *   0 Shop   - the wedding sack: too many to count by hand, so weigh ten, weigh
 *              the sack, divide. The ten lands and the division fills the card.
 *   1 Table  - the six numbers, popping in one at a time: hydrogen first at 1,
 *              then carbon 12, oxygen 16, sodium 23, chlorine 35.5 (the only
 *              fraction, because chlorine is a mix of two isotopes), iron 56.
 *   2 Compare- the beam balance that says what the number means: one hydrogen
 *              against as many of the chosen element as it takes to level it.
 *   3 Water  - two hydrogens and one oxygen: 2 and 16, which is 1 and 8.
 *   4 Count  - thirty atoms of the chosen element, weighed and divided: the jar
 *              reads thirty times one atom, whatever the element weighs.
 *
 * Canvas: grains landing, six atom characters on cards, dots flying onto a
 * balance pan, a mass bar filling. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, alpha, mix, darken, lighten, font, rr, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAY, GRAINS, ELEMENTS, ELEMENT_IDS, elOf, elColor, atomBag, drawBalance, drawAtomScale,
  drawBeamScale, drawSack, drawDish, drawHeap, drawGrain, drawAtomDot, drawDotGrid,
  drawRecordCard, drawMassBar, WeighApp, fmt, mass, u, ATOM_BAG,
} from './RiceByWeightKit.js';

const S_SHOP = 0, S_TABLE = 1, S_CMP = 2, S_WATER = 3, S_COUNT = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_SHOP, dwellMs: null }],
  [{ idx: S_TABLE, dwellMs: null }],
  [{ idx: S_CMP, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_COUNT, dwellMs: null }],
];
/** The six cards of the table, in the slide's order, on two rows of three. */
const CARDS = ELEMENT_IDS.map((sym, i) => ({
  sym,
  x: 34 + (i % 3) * 214,
  y: 90 + Math.floor(i / 3) * 156,
  w: 196, h: 140,
}));
const FILL_S = 0.9;         // how long the chosen element takes to load the far pan
const SPLIT_S = 1.1;        // the 2 : 16 bar settling to its true share
const POP = { scale: 1, alpha: 1 };
/** Width of a symbol chip in the beat-4 gallery, for the tap test and the draw. */
function symW(sym) { return sym.length * 15 * 0.55 + 24; }

export class RiceByWeightSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Why counting by weighing works. A wedding sack of rice is too many to count by hand: ten grains weigh 0.3 ' +
    'grams, so one is 0.03, and the 600 gram sack holds 20,000. Atoms of the same isotope weigh exactly the same, ' +
    'so chemists count them the same way, measuring each atom against one twelfth of a carbon-12 atom: carbon 12, ' +
    'oxygen 16, sodium 23, chlorine 35.5 because it is a mix of two isotopes, and iron 56. Hydrogen, the ' +
    'lightest, comes out nearest 1, so it is the usual yardstick and the number is a comparison with no unit: ' +
    'one carbon balances twelve hydrogens. Water is two hydrogens and one oxygen, masses 2 and 16, which is 1 ' +
    'to 8, so water is always 1 gram of hydrogen for every 8 of oxygen. Thirty atoms always weigh thirty times ' +
    'one atom, so weighing and dividing counts them whatever they weigh.';

  static CONTROLS = [
    { type: 'select', id: 'element', label: 'Element:', options: ELEMENTS.map((e) => ({ value: e.sym, label: e.name })) },
    { type: 'button', id: 'weigh', label: 'Weigh and divide' },
    { type: 'button', id: 'split', label: 'Split it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._shop = new WeighApp();
    this._el = 'H';
    this._fill = 0;          // how many of the chosen element are on the far pan
    this._fillAge = 99;
    this._splitAge = -1;
    this._countAge = -1;
    this._celebrated = false;
  }

  // -- Beats ------------------------------------------------------------------

  enter(stage) {
    this._fill = 0;
    this._fillAge = stage === S_CMP ? 0 : 99;
    this._splitAge = stage === S_WATER ? 0 : -1;
    this._countAge = -1;
    this._celebrated = false;
    this._shop.stop();
    this._shop.resetNumbers();
    // The tally of what has been weighed belongs to this beat, or a lesson
    // resumed here arrives with ticks from a weighing nobody watched here.
    this._shop.clearTally();
    if (stage === S_SHOP) {
      this._shop.kind = 'grain';
      this._shop.sample = 'rice';
      this._shop.start();
    }
    // The last beat has to be complete the moment it is reached, so its numbers
    // are laid down on entry; the button replays the weighing in front of them.
    if (stage === S_COUNT) {
      this._shop.kind = 'atom';
      this._shop.el = this._el;
      this._shop.weighNow();
      this._countAge = 0;
    }
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'weigh') return st !== S_SHOP && st !== S_COUNT;
    if (id === 'split') return st !== S_WATER;
    if (id === 'element') return st === S_SHOP || st === S_WATER;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'split') return this._splitAge >= 0;
    if (id === 'weigh') return this._shop.busy;
    return false;
  }

  getControlValue(id) { return id === 'element' ? this._el : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'element') this._pick(value);
    else if (id === 'weigh') {
      if (this.stage === S_COUNT) this._shop.resetNumbers();
      if (this._shop.start()) this._countAge = -1;
    } else if (id === 'split') this._splitAge = 0;
    this.requestUiUpdate?.();
  }

  _pick(sym) {
    this._el = sym;
    this._fill = 0;
    this._fillAge = 0;
    if (this.stage === S_COUNT) {
      this._shop.el = sym;
      this._shop.resetNumbers();
      this._shop.weighNow();
      this._countAge = 0;
      this._celebrated = false;
    }
  }

  // -- Pointer ----------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_TABLE) {
      const card = CARDS.find((k) => p.x > k.x && p.x < k.x + k.w && p.y > k.y && p.y < k.y + k.h);
      if (card) this._pick(card.sym);
      return;
    }
    if (this.stage !== S_COUNT || p.y < 470) return;
    let x = 128;
    for (let i = 0; i < ELEMENT_IDS.length; i++) {
      const w = symW(ELEMENT_IDS[i]);
      if (p.x > x - 4 && p.x < x + w + 4) { this._pick(ELEMENT_IDS[i]); return; }
      x += w + 10;
    }
  }

  // -- Frame ------------------------------------------------------------------

  update(d) {
    if (this._shop.advance(d) === 'divide') this._countAge = 0;
    if (this._countAge >= 0) this._countAge += d;
    if (this._splitAge >= 0) this._splitAge += d;
    if (this.stage === S_CMP) {
      this._fillAge += d;
      const n = elOf(this._el).m;
      this._fill = Math.min(n, (this._fillAge / FILL_S) * n);
    }
    if (this.stage === S_COUNT && !this._celebrated && this._countAge > 0.8) {
      this._celebrated = true;
      this.celebrate(LAY.scaleX, 250, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._shop.busy) return true;
    if (this.stage === S_CMP && this._fillAge < FILL_S) return true;
    return this.stage === S_WATER && this._splitAge >= 0 && this._splitAge < SPLIT_S;
  }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 6, 674, LAY.counter);
    drawKabir(ctx, c, LAY.kabir.x, LAY.kabir.y, LAY.kabir.s, this._shop.busy ? 'think' : 'proud', t);
    if (this.stage === S_SHOP) this._drawShop(ctx, c, t);
    else if (this.stage === S_TABLE) this._drawTable(ctx, c, t);
    else if (this.stage === S_CMP) this._drawCompare(ctx, c, t);
    else if (this.stage === S_WATER) this._drawWater(ctx, c, t);
    else this._drawCount(ctx, c, t);
  }

  /** Beat 0: the wedding sack, too many to count, and the three presses. */
  _drawShop(ctx, c, t) {
    const a = this._shop;
    const g = GRAINS.rice;
    pill(ctx, c, 'a wedding sack of rice', 24, LAY.chipY, { bg: c.warning, size: 15, align: 'left' });
    drawSack(ctx, c, 140, LAY.counter, 132, 122, {
      col: mix(c.wood, c.bgSurface, 0.26),
      contents: (g2, cx2, cy2) => {
        for (let k = 0; k < 8; k++) {
          drawGrain(g2, c, cx2 - 44 + ((k * 37) % 88), cy2 - 4 - ((k * 53) % 26), 6.5,
            { col: c.s2, shape: g.shape, rot: ((k * 29) % 100) / 100 - 0.5 });
        }
      },
    });
    drawHeap(ctx, c, 226, LAY.counter, 86, 20, { col: c.s2, shape: g.shape, n: 14, seed: 9 });
    pill(ctx, c, 'too many to count', 150, LAY.counter + 27, { bg: c.bad, size: 14 });
    drawBalance(ctx, c, LAY.scaleX, LAY.scaleY, a.phase === 0 ? a.tenU * a.tenK : (a.bagU || a.tenU));
    drawDish(ctx, c, LAY.scaleX, LAY.scaleY - 2, 122);
    for (let i = 0; i < a.landed; i++) {
      drawGrain(ctx, c, LAY.scaleX + ((i % 5) - 2) * 23, LAY.scaleY - 10 - Math.floor(i / 5) * 12, 5.5,
        { col: c.s2, shape: g.shape, rot: ((i * 41) % 100) / 60 - 0.8 });
    }
    pill(ctx, c, 'the ten', LAY.scaleX, LAY.counter + 27, { bg: c.labelMuted, size: 14 });
    drawRecordCard(ctx, c, LAY.card, {
      rows: [
        ['the ten', mass(a.tenU), a.tenU > 0],
        ['one grain', mass(a.oneU), a.oneU > 0],
        ['the sack', mass(a.bagU), a.bagU > 0],
      ],
      line: a.oneU > 0 ? `${mass(a.bagU)} \u00f7 ${mass(a.oneU)}` : 'weigh it, then divide',
      big: a.count ? fmt(a.count) : null,
      note: 'grains in the sack',
      pop: a.count ? 1 : 1,
    });
    if (!a.busy && a.count) {
      const q = popAt(this._countAge, 0) ?? POP;
      pill(ctx, c, 'weigh, divide, done', 128, LAY.footY, { bg: c.good, size: 14, align: 'left', ...q });
    } else {
      pill(ctx, c, 'weighing the ten', 128, LAY.footY, { bg: c.warning, size: 14, align: 'left' });
    }
  }

  /** Beat 1: the six numbers, each on its own card, popping in one at a time. */
  _drawTable(ctx, c, t) {
    pill(ctx, c, 'relative atomic mass', 24, LAY.chipY, { bg: c.accent, size: 15, align: 'left' });
    CARDS.forEach((card, i) => {
      const e = elOf(card.sym);
      const q = popAt(this.age, 0.25 + i * 0.2);
      const h = elColor(c, card.sym);
      const on = card.sym === this._el;
      ctx.save();
      ctx.globalAlpha *= q ? q.alpha : 0;
      rr(ctx, card.x + 4, card.y + 5, card.w, card.h, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.35);
      ctx.fill();
      rr(ctx, card.x, card.y, card.w, card.h, 11);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = card.sym === 'H' || on ? c.accent : alpha(c.stroke, 0.8);
      ctx.lineWidth = card.sym === 'H' || on ? 3 : 2;
      ctx.stroke();
      drawAtomDot(ctx, c, card.sym, card.x + card.w / 2, card.y + 40, 16, t, { col: h, mood: 'happy' });
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16);
      ctx.fillText(e.name, card.x + card.w / 2, card.y + 74);
      ctx.fillStyle = card.sym === 'H' ? c.accent : c.label;
      ctx.font = font(c, 800, 26, true);
      ctx.fillText(String(e.m), card.x + card.w / 2, card.y + 102);
      if (card.sym === 'Cl' || card.sym === 'H') {
        ctx.fillStyle = card.sym === 'H' ? c.accent : c.warning;
        ctx.font = font(c, 700, 14);
        ctx.fillText(card.sym === 'H' ? 'the yardstick' : 'two isotopes', card.x + card.w / 2, card.y + 126);
      }
      ctx.restore();
    });
    pill(ctx, c, 'hydrogen is the yardstick', 128, LAY.footY, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, 'tap a card to use it', 380, LAY.footY, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
  }

  /** Beat 2: one hydrogen against as many of the chosen atom as it takes. */
  _drawCompare(ctx, c, t) {
    const e = elOf(this._el);
    const n = e.m;
    const k = n > 0 ? this._fill / n : 1;
    pill(ctx, c, 'relative atomic mass', 24, LAY.chipY, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'no unit', 656, LAY.chipY, { bg: c.warning, size: 15, align: 'right' });
    pill(ctx, c, 'how many hydrogens balance one?', 24, LAY.hintY, { bg: c.accent, size: 15, align: 'left' });
    const beam = drawBeamScale(ctx, c, 340, 214, {
      tilt: (k - 1) * 0.2,
      left: (g2, c2, x, y) => drawAtomDot(g2, c2, 'H', x, y - 6, 11, t, { mood: 'happy' }),
      right: (g2, c2, x, y) => {
        const m = Math.max(0, Math.round(this._fill));
        if (m > 0) drawDotGrid(g2, c2, m, x, y, elColor(c2, this._el), { per: 8, step: 10, r: 5 });
      },
    });
    pill(ctx, c, 'the yardstick: 1 H', beam.left.x, 344, { bg: c.glass, size: 14 });
    pill(ctx, c, k >= 1 ? `${n} \u00d7 ${e.name}` : 'filling', beam.right.x, 344, { bg: elColor(c, this._el), size: 14 });
    if (k >= 1) {
      const line = n === 1 ? 'hydrogen is the yardstick' : `${n} hydrogens balance 1 ${e.name}`;
      pill(ctx, c, line, 340, 392, { bg: c.good, size: 16 });
    }
    pill(ctx, c, 'change the element, watch the pan fill', 128, LAY.footY,
      { bg: c.raised, ink: c.label, size: 14, align: 'left' });
  }

  /** Beat 3: water. Two hydrogens and one oxygen, and 2 to 16 is 1 to 8. */
  _drawWater(ctx, c, t) {
    const k = this._splitAge < 0 ? 0 : Math.min(1, this._splitAge / SPLIT_S);
    const share = (2 / 18) * (0.6 + 0.4 * k);
    pill(ctx, c, 'water', 24, LAY.chipY, { bg: c.accent, size: 15, align: 'left' });
    const ox = 340, oy = 196;
    // water's own angle: 104.5 degrees, so the hydrogens sit wider than they sit low
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(ox + s * 20, oy + 15);
      ctx.lineTo(ox + s * 71, oy + 46);
      ctx.strokeStyle = alpha(c.labelMuted, 0.9);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      drawAtomDot(ctx, c, 'H', ox + s * 79, oy + 61, 14, t, { mood: 'happy' });
    }
    drawAtomDot(ctx, c, 'O', ox, oy, 24, t, { mood: 'happy' });
    pill(ctx, c, '1 oxygen', ox, oy - 44, { bg: elColor(c, 'O'), size: 14 });
    drawMassBar(ctx, c, 190, 312, 300, 30, [
      { frac: share, col: c.glass },
      { frac: 1 - share, col: elColor(c, 'O') },
    ], { frame: true });
    pill(ctx, c, 'H: 2', 206, 358, { bg: c.raised, ink: c.label, size: 14 });
    pill(ctx, c, 'O: 16', 380, 358, { bg: c.raised, ink: c.label, size: 14 });
    const q = popAt(this._splitAge, SPLIT_S - 0.2);
    if (q) {
      pill(ctx, c, '2 to 16 is 1 to 8', 340, 400, { bg: c.warning, size: 15, ...q });
      pill(ctx, c, '1 g of H for every 8 g of O', 340, 436, { bg: c.good, size: 16, ...q });
    }
  }

  /** Beat 4: thirty atoms, weighed and divided. */
  _drawCount(ctx, c, t) {
    const a = this._shop;
    const e = elOf(this._el);
    const bag = atomBag(this._el);
    pill(ctx, c, 'thirty atoms of one element', 24, LAY.chipY, { bg: c.accent, size: 15, align: 'left' });
    drawAtomScale(ctx, c, LAY.scaleX, LAY.scaleY, a.bagU || bag.bagU);
    pill(ctx, c, 'imaginary balance', LAY.scaleX, LAY.counter + 27, { bg: c.accent, size: 14 });
    const box = { x0: LAY.scaleX - 56, x1: LAY.scaleX + 56, y0: LAY.scaleY - 88, y1: LAY.scaleY };
    for (let k = 0; k < ATOM_BAG; k++) {
      drawAtomDot(ctx, c, this._el, LAY.scaleX + ((k % 6) - 2.5) * 17, box.y0 + 32 + Math.floor(k / 6) * 13, 5.5, t,
        { mood: 'happy', alpha: a.busy && a.phase < 1 ? 0.35 : 1 });
    }
    this._drawBellJar(ctx, c, box);
    drawRecordCard(ctx, c, LAY.card, {
      rows: [
        [`ten ${e.name} atoms`, u(a.tenU || bag.tenU), true],
        ['one atom', u(a.oneU || bag.m), true],
        ['the jar', u(a.bagU || bag.bagU), true],
      ],
      line: `${u(a.bagU || bag.bagU)} \u00f7 ${u(a.oneU || bag.m)}`,
      big: String(a.count || ATOM_BAG),
      note: 'atoms in the jar',
      pop: 1,
    });
    let x = 128;
    ELEMENT_IDS.forEach((sym) => {
      const sel = sym === this._el;
      x += pill(ctx, c, sym, x, LAY.footY, {
        bg: sel ? elColor(c, sym) : c.raised, ink: sel ? c.bgDeep : c.label, size: 15,
      }).w + 10;
    });
    pill(ctx, c, 'thirty, every time', x, LAY.footY, { bg: c.good, size: 14, align: 'left' });
  }

  /** The bell jar, drawn, never weighed. */
  _drawBellJar(ctx, c, box) {
    const w = box.x1 - box.x0, r = w / 2;
    ctx.beginPath();
    ctx.moveTo(box.x0, box.y1);
    ctx.lineTo(box.x0, box.y0 + r);
    ctx.arc(box.x0 + r, box.y0 + r, r, Math.PI, 0);
    ctx.lineTo(box.x1, box.y1);
    ctx.closePath();
    ctx.fillStyle = alpha(c.glass, 0.12);
    ctx.fill();
    ctx.strokeStyle = alpha(c.glass, 0.85);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(box.x0 + r, box.y0 + r, r - 18, Math.PI * 1.12, Math.PI * 1.4);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.8);
    ctx.stroke();
  }
}
