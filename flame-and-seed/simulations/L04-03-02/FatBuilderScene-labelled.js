/**
 * FatBuilderScene-labelled - blk-l04-03-02-s03 (explain). The words of the
 * lesson, one paragraph at a time: the ester link close up, what a fatty acid
 * is, three tails on one glycerol, three waters out and three waters back in,
 * and the finished fat named part by part.
 *
 * Beats (five paragraphs, splitSteps() counts 5):
 *   0 Ester   - a carboxyl's O-H meets a hydroxyl's O-H; the spare O-H and the
 *               spare H leave together as one water; an oxygen joins the two.
 *   1 Acid    - a long chain with a carboxyl on the end; the length dial counts
 *               12 to 18 carbons; the acid end is the only polar spot on it.
 *   2 Three   - glycerol takes three acids: three tails, a triglyceride, and
 *               the five things in the kitchen that are triglycerides.
 *   3 Water   - three waters leave when a fat is built and go back in when it
 *               is digested; the two buttons run the same move both ways.
 *   4 Named   - the finished fat: glycerol, three ester links, three tails.
 *
 * Canvas: a chain unrolling and three waters flying back into three links are
 * continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, darken, leader, drawShelf } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  GLY_STEP, OR, HR, formulaOf,
  fatGraph, acidGraph, linkGraph, placeGraph, drawGraph, drawBall, drawWater,
  drawBench, drawBenchCard, arcPoint,
} from './FatKit.js';

const S_ESTER = 0, S_ACID = 1, S_THREE = 2, S_WATER = 3, S_NAMED = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_ESTER, dwellMs: null }],
  [{ idx: S_ACID, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_NAMED, dwellMs: null }],
];

const SHELF_Y = 466;
const TAIL = 250;                   // px the long tails are drawn over here
const FAT = { x: 250, y: 168 };     // the glycerol's middle carbon, beats 2 to 4
const DIGEST = { x: 250, y: 200 };
const WATCH = { x: 80, y: 300, s: 0.3 };
const LINK = { x: 300, y: 250 };
const RUN_S = 2.4;                  // seconds for any one of these scripted runs
const THINGS = ['ghee', 'mustard oil', 'diya oil', 'peanut', 'moong seed'];

export class FatBuilderSceneLabelled extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'How a fat is put together. A carboxyl and a hydroxyl join: the carboxyl keeps one oxygen, the hydroxyl keeps ' +
    'its oxygen, and the leftover O-H and hydrogen leave together as a water molecule. What is left is an ester ' +
    'link, and the two are now joined through an oxygen. A fatty acid is a long hydrocarbon chain with a carboxyl ' +
    'on the end, usually twelve to eighteen carbons, and that acid end is the only polar spot on it. Glycerol has ' +
    'three hydroxyls, so three fatty acids give a triglyceride: three tails on one glycerol, which is what ghee, ' +
    'mustard oil, diya oil, peanut fat and the fat in a moong seed all are. Three waters leave when the fat is ' +
    'built, and three go back in when it is digested, undoing the ester links.';

  static CONTROLS = [
    { type: 'button', id: 'snap', label: 'Snap it again' },
    // Carbon count, not a percentage: the label already names the unit and the
    // chip on the canvas reads "N carbons", so the bare number is the whole value.
    { type: 'slider', id: 'len', label: 'Tail length (carbons):', min: 12, max: 18, step: 1, value: 16, suffix: '' },
    { type: 'button', id: 'again', label: 'Grow the tails again' },
    { type: 'button', id: 'in', label: 'Add the water back' },
    { type: 'button', id: 'out', label: 'Take the water out' },
  ];

  constructor(container, config) {
    super(container, config);
    this._p = 0;          // 0..1 through whatever scripted run this beat has
    this._go = false;
    this._n = 16;         // the tail length the slider has set
    this._split = 0;      // 0 = the fat is whole, 1 = three acids and a glycerol again
    this._doneAge = -1;
  }

  enter(stage) {
    this._go = false;
    this._p = 0;
    this._doneAge = -1;
    if (stage === S_ESTER || stage === S_THREE) this._go = true;
    if (stage === S_WATER) this._split = 0;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (id === 'snap') return this.stage !== S_ESTER;
    if (id === 'len') return this.stage !== S_ACID;
    if (id === 'again') return this.stage !== S_THREE;
    if (id === 'in' || id === 'out') return this.stage !== S_WATER;
    return true;
  }

  isControlDisabled() { return this._go; }

  getControlValue(id) { return id === 'len' ? this._n : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'len') { this._n = Math.max(12, Math.min(18, Number(value) || 16)); this._p = 1; }
    else if (id === 'snap' || id === 'again') { this._p = 0; this._go = true; }
    else if (id === 'in') { this._split = 1; this._p = 0; this._go = true; }
    else if (id === 'out') { this._split = 0; this._p = 0; this._go = true; }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._doneAge >= 0) this._doneAge += d;
    if (!this._go) return;
    this._p = Math.min(1, this._p + d / RUN_S);
    if (this._p < 1) return;
    this._go = false;
    this._doneAge = 0;
    if (this.stage === S_WATER) {
      this.celebrate(430, 210, 26);
    } else if (this.stage === S_THREE) {
      this.celebrate(420, 190, 26);
    }
  }

  busy() { return this._go; }

  draw(ctx, c, t) {
    drawBench(ctx, c, SHELF_Y);
    drawKabir(ctx, c, WATCH.x, WATCH.y, WATCH.s, this._go ? 'think' : 'proud', t);
    drawShelf(ctx, c, WATCH.x - 60, WATCH.x + 60, WATCH.y);
    if (this.stage === S_ESTER) this._drawEster(ctx, c, t);
    else if (this.stage === S_ACID) this._drawAcid(ctx, c, t);
    else this._drawFat(ctx, c, t);
    this._chips(ctx, c, t);
  }

  // -- beat 0: one ester link, close up --------------------------------------------
  _drawEster(ctx, c, t) {
    const u = this._p;
    const K = 1.5;                                   // the close-up is drawn large
    const g = placeGraph(linkGraph(0, 0), 300, 280, K, 0, 0);
    if (u <= 0.42) {
      drawGraph(ctx, c, g);
      return;
    }
    // The three spare pieces come together and become one water.
    const spare = [g.oh, g.hh, g.h1].map((i) => g.atoms[i]);
    spare.forEach((a) => { a.gone = true; });
    drawGraph(ctx, c, g);
    const s2 = Math.min(1, (u - 0.42) / 0.34);
    const e = s2 * s2 * (3 - 2 * s2);
    const JOIN = { x: 444, y: 362 };
    ctx.save();
    ctx.globalAlpha *= Math.max(0, 1 - e * 1.3);
    for (const a of spare) {
      const k = a.r * (1 - e * 0.45);
      drawBall(ctx, c, a.el, a.x + (JOIN.x - a.x) * e, a.y + (JOIN.y - a.y) * e, k,
        { letter: a.el === 'O' });
    }
    ctx.restore();
    if (u <= 0.76) {
      drawWater(ctx, c, JOIN.x, JOIN.y, 0.34 + 0.58 * e, { face: true });
    } else {
      const q = arcPoint(JOIN, { x: 200, y: 350 }, (u - 0.76) / 0.24, 0);
      drawWater(ctx, c, q.x, q.y, 0.92, { face: true });
      pill(ctx, c, 'one water', q.x, q.y - 42, { bg: c.water, size: 15 });
    }
  }

  /**
   * The fatty acid the length dial has set. Every later beat draws this one, so a
   * length the learner chose on the acid beat is still the length they are shown
   * on the triglyceride and on the formula card.
   */
  _acid() {
    return { id: 'custom', n: this._n, kinked: false, name: 'fatty acid', tag: `${this._n} C` };
  }

  // -- beat 1: what a fatty acid is -------------------------------------------------
  _drawAcid(ctx, c, t) {
    const acid = this._acid();
    drawGraph(ctx, c, acidGraph(150, 244, acid, { tailLen: 380 }));
    pill(ctx, c, 'carboxyl: the polar spot', 150, 130, { bg: c.accent, size: 15 });
    leader(ctx, 150, 144, 150, 186, c.accent, 0.75);
    pill(ctx, c, 'the rest: fuel', 500, 130, { bg: c.labelMuted, size: 15 });
    leader(ctx, 500, 144, 500, 222, c.labelMuted, 0.7);
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, `${this._n} carbons`, 340, 342, { bg: c.good, size: 18, ...q });
  }

  // -- beats 2 to 4: the whole fat ----------------------------------------------------
  _drawFat(ctx, c, t) {
    const acid = this._acid();
    if (this.stage === S_WATER) return this._drawWater(ctx, c, t, acid);
    const grow = this.stage === S_THREE ? Math.min(1, this._p * 1.3) : 1;
    const g = fatGraph(FAT.x, FAT.y, { acid, links: 3, tailLen: TAIL, grow });
    if (this.stage === S_NAMED) this._nameParts(g, c);
    drawGraph(ctx, c, g);
    if (this.stage === S_THREE) {
      pill(ctx, c, 'a triglyceride', W / 2, 26, { bg: c.accent, size: 17 });
      let px = 196;
      THINGS.forEach((name, i) => {
        const k = popAt(this.age, 0.7 + i * 0.18);
        if (k) px += pill(ctx, c, name, px, 430, { bg: c.good, size: 14, align: 'left', ...k }).w + 8;
      });
      const l = popAt(this.age, 0.4);
      if (l) pill(ctx, c, '3 tails, 3 links', W / 2, 320, { bg: c.labelMuted, size: 15, ...l });
    }
    if (this.stage === S_NAMED) this._namedChips(ctx, c, acid);
  }

  /** Rings on the three named parts: backbone, the links, and the tails. */
  _nameParts(g, c) {
    for (const s of g.sites) {
      g.atoms[s.c].o = { ring: c.warning };
      g.atoms[s.o].o = { ring: c.accent };
      g.atoms[s.chain[4].i].o = { ring: c.good };
    }
  }

  _namedChips(ctx, c, acid) {
    let px = 196;
    for (const [text, col] of [['glycerol', c.warning], ['3 ester links', c.accent], ['3 tails', c.good]]) {
      px += pill(ctx, c, text, px, 444, { bg: col, size: 15, align: 'left' }).w + 10;
    }
    pill(ctx, c, '3 waters out', 196, 400, { bg: c.water, size: 15, align: 'left' });
    drawBenchCard(ctx, c, 452, 300, 204, [
      { label: 'formula', text: formulaOf(acid, 3), col: c.good },
      { label: 'ester links', text: '3' },
      { label: 'waters out', text: '3' },
    ], 'the fat');
  }

  /** Beat 3: the three waters, out and back in. */
  _drawWater(ctx, c, t, acid) {
    const sp = Math.min(1, this._go ? this._p : 1);
    const e = sp * sp * (3 - 2 * sp);
    const toSplit = this._split > 0.5;
    const split = toSplit ? sp : 1 - sp;
    // The copy of the state the run starts from holds full alpha until the
    // cross-fade takes over, whichever way the run is going. Fading the other
    // one in first would snap the molecule before it had moved.
    const whole = toSplit ? 1 - e : e;
    const apart = toSplit ? e : 1 - e;
    const opts = { acid, links: 3, tailLen: 230, splitX: 40, splitY: 130 };
    if (whole > 0.02) {
      ctx.save();
      ctx.globalAlpha *= whole;
      drawGraph(ctx, c, fatGraph(DIGEST.x, DIGEST.y, opts));
      ctx.restore();
    }
    if (apart > 0.02) {
      ctx.save();
      ctx.globalAlpha *= apart;
      drawGraph(ctx, c, fatGraph(DIGEST.x, DIGEST.y, { ...opts, split }));
      ctx.restore();
    }
    // The three waters: up above the fat, or dropping onto the three links.
    for (let k = 0; k < 3; k++) {
      const pk = Math.max(0, Math.min(1, (split - k * 0.12) / 0.76));
      if (pk <= 0) continue;
      const away = { x: 118 + k * 92, y: 78 };
      const link = { x: DIGEST.x + 59, y: DIGEST.y + (k - 1) * GLY_STEP };
      const p = arcPoint(away, link, pk, 40);
      drawWater(ctx, c, p.x, p.y, 0.9 * (1 - pk * 0.92), { face: true });
    }
    if (this._go) return;
    if (this._doneAge < 2.4) {
      const q = popAt(this._doneAge, 0.1);
      if (q) pill(ctx, c, this._split > 0.5 ? 'real: it comes apart' : 'build: 3 waters out', 340, 430,
        { bg: this._split > 0.5 ? c.water : c.good, size: 15, ...q });
    } else if (this._split > 0.5) {
      pill(ctx, c, 'a glycerol, and three acids free', 340, 430, { bg: c.labelMuted, size: 15 });
    }
  }

  // -- chips -----------------------------------------------------------------------------
  _chips(ctx, c, t) {
    if (this.stage === S_ESTER) {
      pill(ctx, c, 'an ester link', 340, 26, { bg: c.accent, size: 17 });
      leader(ctx, 300, 40, 354, 252, c.accent, 0.6);
      if (this._p > 0.42 && this._p <= 0.76) pill(ctx, c, 'one water', 444, 414, { bg: c.water, size: 15 });
      return;
    }
    if (this.stage === S_ACID) {
      pill(ctx, c, 'a fatty acid', W / 2, 26, { bg: c.accent, size: 17 });
      pill(ctx, c, '12 to 18 carbons is usual', W / 2, 404, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (this.stage === S_WATER) {
      pill(ctx, c, 'build: 3 waters out', 24, 26, { bg: c.good, size: 15, align: 'left' });
      pill(ctx, c, 'digest: 3 waters back', 656, 26, { bg: c.water, size: 15, align: 'right' });
      if (!this._go && this._split < 0.5 && this._doneAge >= 2.4) {
        pill(ctx, c, 'add the water back', 340, 430, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      }
    }
  }
}
