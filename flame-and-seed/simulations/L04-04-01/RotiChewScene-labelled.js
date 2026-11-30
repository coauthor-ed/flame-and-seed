/**
 * RotiChewScene (labelled) - blk-l04-04-01-s04 (explain). The glucose inside
 * what your saliva snips off, with the words laid on: six carbons, five
 * hydroxyls and one double-bonded oxygen, the III.3 score of zero, why it
 * loves water, the ring it curls into, the family it belongs to, and the
 * roti's long chain of glucose after glucose.
 *
 * Beats (splitSteps() counts 6):
 *   0 Chain  - the open chain, its hydroxyls and its C=O, and the score: 0.
 *   1 Water  - five hydroxyls: it dissolves at once, and the tongue says it fits.
 *   2 Ring   - the end carbon bends round to the oxygen on C5: five C and one O
 *              in a ring that opens and closes; both are glucose.
 *   3 Family - glucose, fructose (five-ring) and galactose (one hydroxyl the
 *              other way): isomers, same formula.
 *   4 Rule   - a short carbon chain crowded with hydroxyls; glucose is the one
 *              every living thing runs on.
 *   5 Chain  - the roti's long chain, glucose after glucose, one ring at a time.
 *
 * Canvas: molecules morphing, dissolving and popping off a chain are all
 * continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, mix, lighten, leader, blob, drawWall, drawShelf } from '../shared/StoryKit.js';
import {
  drawSugar, drawBead, drawBud, drawString, drawGlass, drawSweetBar, drawRecord,
} from './RotiChewKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const S_CHAIN = 0, S_WATER = 1, S_RING = 2, S_FAMILY = 3, S_RULE = 4, S_LONG = 5;

const GLASS = { x: 74, y: 432, w: 190, h: 214 };
const RINGS = 14;                       // rings on the roti's chain, beat 5
const RING_X0 = 40, RING_DX = 46, RING_Y = 300;
const CARD = { x: 440, y: 96, w: 220 };

export class RotiChewSceneLabelled extends StoryScene {
  static CONTINUOUS = false;     // every sequence here is bounded; busy() says when
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What your saliva snips off is a pair of glucose units joined together: maltose, the sweet taste of the ' +
    'chewed roti. Take the pair apart and there is glucose underneath it: six carbons, five of them carrying a ' +
    'hydroxyl and the last a double-bonded oxygen, which is why the carbons score zero on average. Five ' +
    'hydroxyls make it dissolve at once and fit the tongue\'s sweet detector. In water it curls into a six-sided ' +
    'ring of five carbons and one oxygen, opening and closing, and both forms are glucose. Fructose and galactose ' +
    'are isomers: the same formula, a different arrangement. A sugar is a short carbon chain crowded with ' +
    'hydroxyls, and the roti is glucose after glucose after glucose.';

  static CONTROLS = [
    { type: 'button', id: 'flip', label: 'Turn it over' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._seq = 0;          // seconds into this beat's sequence
    this._seqLen = 0;
    this._ring = 0;         // 0 open chain, 1 ring
    this._spin = 0;
    this._spinFrom = 0;
    this._rot = 0;
    this._drop = 0;
    this._diss = 0;
    this._pops = [];
    this._ruleAge = -1;
  }

  enter(stage) {
    this._seq = 0;
    this._rot = 0;
    this._spin = 0;
    this._drop = 0;
    this._diss = 0;
    this._pops = [];
    this._ruleAge = -1;
    this._ring = stage === S_RING ? 0 : (stage === S_WATER ? 0 : 1);
    this._seqLen = stage === S_WATER ? 2.6 : stage === S_RING ? 9.4 : stage === S_LONG ? 8.2 : 0;
  }

  isControlHidden(id) {
    if (id === 'again') return ![S_WATER, S_RING, S_LONG].includes(this.stage);
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'flip') { this._spinFrom = this._rot; this._spin = 2.4; }
    else if (id === 'again') this.enter(this.stage);
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._spin > 0) {
      this._spin = Math.max(0, this._spin - d);
      this._rot = this._spinFrom + (1 - this._spin / 2.4) * Math.PI * 2;
    }
    if (this._seq < this._seqLen) this._seq = Math.min(this._seqLen, this._seq + d);
    if (this.stage === S_WATER) {
      this._drop = Math.min(1, this._seq / 1.3);
      this._diss = Math.max(0, Math.min(1, (this._seq - 1.2) / 1.2));
    }
    if (this.stage === S_RING) {
      this._ring = this._seq >= this._seqLen ? 1 : ringAt(this._seq % RING_CYCLE);
    }
    if (this.stage === S_LONG) {
      const n = Math.min(RINGS, Math.floor(this._seq / 2));
      while (this._pops.length < n) this._pops.push({ seed: this._pops.length, age: 0 });
      for (const p of this._pops) p.age += d;
    }
    if (this._ruleAge < 0 && this.stage === S_RULE && this.age > 1.2) {
      this._ruleAge = 0;
      this.celebrate(470, 300, 28);
    }
    if (this._ruleAge >= 0) this._ruleAge += d;
  }

  busy() {
    if (this._spin > 0) return true;
    if (this._seq < this._seqLen) return true;
    if (this._pops.length && this._pops.some((p) => p.age < 1.4)) return true;
    return false;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 18, 662, 462);
    const st = this.stage;
    if (st === S_CHAIN) this._drawChainBeat(ctx, c, t);
    if (st === S_WATER) this._drawWaterBeat(ctx, c, t);
    if (st === S_RING) this._drawRingBeat(ctx, c, t);
    if (st === S_FAMILY) this._drawFamilyBeat(ctx, c, t);
    if (st === S_RULE) this._drawRuleBeat(ctx, c, t);
    if (st === S_LONG) this._drawLongBeat(ctx, c, t);
  }

  // -- 0: the open chain and its score --------------------------------------------------------

  _drawChainBeat(ctx, c, t) {
    const m = drawSugar(ctx, c, { cx: 240, cy: 244, s: 2.2, rot: this._rot, ring: 0, kind: 'glucose' });
    const oh = m.carbons[2], co = m.anoO, c1 = m.carbons[0];
    const a = pill(ctx, c, 'hydroxyl', 40, 404, { bg: c.s6, size: 15, align: 'left' });
    pill(ctx, c, 'x5', a.x0 + a.w + 8, 404, { bg: c.s6, size: 15, align: 'left' });
    leader(ctx, 182, 408, oh.x + 6, oh.y + 44, alpha(c.labelMuted, 0.9));
    pill(ctx, c, 'double-bonded O', 400, 64, { bg: c.s6, size: 15, align: 'left' });
    leader(ctx, 416, 78, co.x + 15, co.y - 13, alpha(c.labelMuted, 0.9));
    pill(ctx, c, 'C1', c1.x, c1.y - 46, { bg: c.s5, size: 14 });
    drawRecord(ctx, c, CARD, 'the carbon scores', [
      { label: 'C1', text: '+1', col: c.warning },
      { label: 'C2 C3 C4 C5', text: '0 each' },
      { label: 'C6', text: '\u22121', col: c.s1 },
      { label: 'average', text: '0', col: c.good },
    ]);
    const p = popAt(this.age, 0.5);
    if (p) pill(ctx, c, 'six carbons', 240, 438, { bg: c.accent, size: 15, ...p });
  }


  // -- 1: five hydroxyls, and water -------------------------------------------------------------

  _drawWaterBeat(ctx, c, t) {
    const g = drawGlass(ctx, c, GLASS.x, GLASS.y, GLASS.w, GLASS.h, { level: 0.66 });
    // dissolved sugar, adrift in the water
    for (let i = 0; i < 7; i++) {
      if (this._diss * 7 < i + 1) break;
      const ph = (i * 1.7) % 1;
      const dx = GLASS.x + 22 + ((i * 47) % (GLASS.w - 44));
      const dy = g.waterTop + 18 + ((i * 31) % 108) + Math.sin(t * 0.8 + i) * 4;
      drawBead(ctx, c, dx + ph * 6, dy, 7, { alpha: 0.9 });
    }
    const fall = this._drop * (this._drop * (3 - 2 * this._drop));
    if (this._diss < 0.75) {
      drawSugar(ctx, c, {
        cx: GLASS.x + GLASS.w / 2, cy: 168 + fall * 110, s: 1.5 - fall * 0.5,
        rot: this._rot, ring: 0, kind: 'glucose', alpha: 1 - this._diss * 1.3,
      });
    }
    const p = popAt(this.age, 1.5);
    if (p) pill(ctx, c, 'dissolves at once', GLASS.x + GLASS.w / 2, 182, { bg: c.good, size: 15, ...p });
    // The tongue: a dome with a cushion, and taste buds along its crest.
    const crest = (x) => 402 - 56 * Math.exp(-(((x - 524) / 160) ** 2));
    const tongue = (dy, col) => {
      ctx.beginPath();
      ctx.moveTo(384, 406 + dy);
      for (let x = 384; x <= 664; x += 10) ctx.lineTo(x, crest(x) + dy);
      ctx.lineTo(664, 406 + dy);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    };
    tongue(6, mix(c.meat, c.bgDeep, 0.42));
    tongue(0, mix(c.meat, c.bgSurface, 0.12));
    ctx.beginPath();
    for (let x = 390; x <= 658; x += 10) {
      if (x === 390) ctx.moveTo(x, crest(x) + 3); else ctx.lineTo(x, crest(x) + 3);
    }
    ctx.strokeStyle = alpha(lighten(c.meat, 0.42), 0.55);
    ctx.lineWidth = 4;
    ctx.stroke();
    const lit = this._diss > 0.4 ? 4 : 0;
    for (let i = 0; i < 10; i++) drawBud(ctx, c, 418 + i * 24, crest(418 + i * 24) + 18, i < lit, t, i);
    const q = popAt(this.age, 2.0);
    if (q) pill(ctx, c, 'the tongue: a fit', 524, 244, { bg: c.good, size: 15, ...q });
    drawSweetBar(ctx, c, 424, 190, 164, this._diss > 0.4 ? 6.5 : 0.3, { title: 'sweetness' });
    pill(ctx, c, this._diss > 0.4 ? '6.5' : '0.3', 660, 190,
      { bg: this._diss > 0.4 ? c.good : c.labelMuted, size: 15, align: 'right' });
    pill(ctx, c, '5 hydroxyls', 40, 40, { bg: c.s6, size: 15, align: 'left' });
  }

  // -- 2: the ring ------------------------------------------------------------------------------

  _drawRingBeat(ctx, c, t) {
    drawSugar(ctx, c, { cx: 340, cy: 240, s: 2.6, rot: this._rot, ring: this._ring, kind: 'glucose' });
    const ringed = this._ring > 0.5;
    pill(ctx, c, ringed ? 'ring: 5 C and 1 O' : 'open chain', 340, 84,
      { bg: ringed ? c.s2 : c.labelMuted, size: 16 });
    const p = popAt(this.age, 1.1);
    if (p) pill(ctx, c, 'both are glucose', 240, 420, { bg: c.good, size: 15, ...p });
    const q = popAt(this.age, 2.2);
    if (q) pill(ctx, c, 'the ring opens and closes', 520, 420, { bg: c.s5, size: 15, ...q });
  }

  // -- 3: the family ----------------------------------------------------------------------------

  _drawFamilyBeat(ctx, c, t) {
    const kinds = ['glucose', 'fructose', 'galactose'];
    let gal = null;
    kinds.forEach((k, i) => {
      const cx = 140 + i * 200;
      const m = drawSugar(ctx, c, {
        cx, cy: 236, s: 1.45, rot: this._rot, ring: 1, kind: k, mark: i === 2 ? 3 : undefined,
      });
      if (i === 2) gal = m;
      pill(ctx, c, k, cx, 372, { bg: i === 0 ? c.s2 : c.s4, size: 15 });
    });
    pill(ctx, c, 'same formula: C6H12O6', 340, 84, { bg: c.accent, size: 16 });
    pill(ctx, c, 'isomers', 340, 128, { bg: c.s5, size: 15 });
    const p = popAt(this.age, 1.0);
    if (p) {
      pill(ctx, c, 'this one, the other way', 524, 424, { bg: c.s6, size: 15, ...p });
      // The leader aims at the marked hydroxyl itself, which galactose sends
      // out past C4 rather than straight down off the ring.
      if (gal) leader(ctx, 560, 350, gal.marked.x + 9, gal.marked.y + 12, alpha(c.accent, 0.9));
    }
    pill(ctx, c, 'all three: sugars', 240, 424, { bg: c.good, size: 15 });
  }

  // -- 4: the rule ------------------------------------------------------------------------------

  _drawRuleBeat(ctx, c, t) {
    drawSugar(ctx, c, { cx: 156, cy: 250, s: 1.5, rot: this._rot, ring: 1, kind: 'glucose' });
    drawRecord(ctx, c, { x: 300, y: 150, w: 340 }, 'what makes a sugar', [
      { label: 'carbons', text: 'a short chain' },
      { label: 'oxygen', text: 'crowded with -OH', col: c.s6 },
      { label: 'in water', text: 'dissolves at once', col: c.good },
      { label: 'on the tongue', text: 'sweet', col: c.good },
    ]);
    const p = this._ruleAge >= 0 ? popAt(this._ruleAge, 0) : null;
    if (p) pill(ctx, c, 'glucose: what we all run on', 470, 356, { bg: c.good, size: 16, ...p });
    pill(ctx, c, 'a sugar', 156, 372, { bg: c.s2, size: 16 });
  }

  // -- 5: the roti's chain ------------------------------------------------------------------------

  _drawLongBeat(ctx, c, t) {
    // the roti the chain is hiding inside
    ctx.save();
    blob(ctx, 340, RING_Y + 6, 316, 62, 9, 0.035, 1.2);
    ctx.fillStyle = mix(c.bgSurface, c.wood, 0.3);
    ctx.fill();
    blob(ctx, 340, RING_Y - 2, 316, 58, 9, 0.035, 1.2);
    ctx.fillStyle = mix(c.bgSurface, c.wood, 0.42);
    ctx.fill();
    ctx.restore();
    const pts = [];
    for (let i = 0; i < RINGS; i++) pts.push({ x: RING_X0 + i * RING_DX, y: RING_Y + Math.sin(i * 0.7) * 8 });
    // the string runs only between the rings that are still there
    const first = this._pops.length ? this._pops.length : 0;
    drawString(ctx, c, pts.slice(first), mix(c.label, c.stroke, 0.5));
    for (let i = 0; i < RINGS; i++) {
      const p = pts[i];
      const gone = this._pops.find((q) => q.seed === i);
      if (!gone) drawBead(ctx, c, p.x, p.y, 21, { live: 0 });
    }
    for (const q of this._pops) {
      const p = pts[q.seed];
      const u = Math.max(0, Math.min(1, q.age / 1.4));
      drawBead(ctx, c, p.x + u * 90, p.y - u * 130, 21, { alpha: 1 - u * 0.6, live: 0.9 });
    }
    pill(ctx, c, 'glucose, glucose, glucose', 340, 88, { bg: c.s2, size: 17 });
    pill(ctx, c, 'one ring: one sugar', 40, 40, { bg: c.s6, size: 15, align: 'left' });
    const p = popAt(this.age, 1.0);
    if (p) pill(ctx, c, 'tomorrow: what joins them', 340, 424, { bg: c.labelMuted, size: 15, ...p });
  }
}

/** Ring fraction over one 3.2 s cycle: open, closing, ringed, opening, open. */
const RING_CYCLE = 3.2;
function ringAt(u) {
  if (u < 0.8) return 0;
  if (u < 1.3) return (u - 0.8) / 0.5;
  if (u < 2.6) return 1;
  return 1 - (u - 2.6) / 0.6;
}
