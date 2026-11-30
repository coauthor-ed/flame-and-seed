/**
 * RustDialScene-labelled - blk-l03-03-01-s04 (explain). The nine paragraphs of
 * the slide, one beat each: how much rust each of the four nails makes, why
 * oxygen is slow through water, why the waterline is where it happens, what
 * salt adds, what the rust itself is, the apple's cut face three ways, the word
 * oxidation, the first-pass definition, and the promise that the definition
 * gets bigger tomorrow.
 *
 * Beats (splitSteps() counts 9):
 *   0 Amounts   - the four nails rust, each tagged with how much it makes.
 *   1 Through    - oxygen reaching iron easily through air and only slowly
 *                  through water, which is why the submerged nail runs short.
 *   2 Waterline - oxygen arriving from the air, water from below: the ring
 *                 marks where the two meet on the same nail.
 *   3 Salt      - the same waterline in salt water, and the charge that runs
 *                 along it: rusting is partly an electrical business.
 *   4 Iron oxide- the magnified view of iron leaving and oxygen joining, and the
 *                 black on the steel wool: the same family.
 *   5 The apple - one cut face open, one covered, one with nimbu on it.
 *   6 Oxidation - iron, wax in a candle, apple flesh: three things, one word.
 *   7 First pass- the definition, with rust, browning and burning under it.
 *   8 Tomorrow  - first pass stamped, oxygen shrunk to a guest star.
 *
 * Canvas: every beat plays a short scripted move (rust creeping, oxygen
 * arriving, a face browning) and Run it again replays it. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard, leader, rr, ellipse, lighten, alpha, font } from '../shared/StoryKit.js';
import { drawWool, makeWool, drawCandle } from '../L01-01-01/BurnKit.js';
import {
  NAILS, BIG, Readout, rustFrac, drawNail, drawStation, drawCutaway, drawAppleHalf,
  drawCloche, drawRing, drawTick,
} from './RustKit.js';
import { jarBox } from '../shared/LabKit.js';

const S_AMOUNT = 0, S_THROUGH = 1, S_LINE = 2, S_SALT = 3, S_OXIDE = 4, S_APPLE = 5, S_WORD = 6, S_FIRST = 7, S_NEXT = 8;
const BEAT_STEP_MAP = [
  [{ idx: S_AMOUNT, dwellMs: null }],
  [{ idx: S_THROUGH, dwellMs: null }],
  [{ idx: S_LINE, dwellMs: null }],
  [{ idx: S_SALT, dwellMs: null }],
  [{ idx: S_OXIDE, dwellMs: null }],
  [{ idx: S_APPLE, dwellMs: null }],
  [{ idx: S_WORD, dwellMs: null }],
  [{ idx: S_FIRST, dwellMs: null }],
  [{ idx: S_NEXT, dwellMs: null }],
];
const ANIM_S = 4.2;
const WORDS = ['almost none', 'a little', 'a lot', 'the most'];

export class RustDialSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Nine labelled steps. The four nails after thirty days: dry air almost none, still water a little, half in and ' +
    'half out a lot, salt water the most and fastest. Rust needs oxygen and water at the same spot on the metal, and ' +
    'oxygen walks in through air but crosses water slowly, which is why the nail kept under the surface runs short ' +
    'of it. The half-wet nail has both at the waterline, where wet metal meets air, and that is where the rust ' +
    'starts. Salt water conducts, and rusting is partly an electrical business, so salt speeds it. Magnified, iron ' +
    'atoms leave the nail and ' +
    'oxygen atoms join them, which is iron oxide, the same black stuff as on burned steel wool. A cut apple browns ' +
    'in the air, stays pale under a cover, and stays pale with lemon juice on it. Iron, candle wax and apple flesh ' +
    'are all oxidised. Oxidation, the first time round, means a thing joining with oxygen: rust, browning and ' +
    'burning. Keep the words first pass, because tomorrow the definition gets bigger.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._anim = 1;
    this._playing = false;
    this._wool = makeWool(5);
    this._wool2 = makeWool(19);
    this._q = [0, 1, 2, 3].map(() => new Readout(0.01, 0.5));
    this._fired = false;
  }

  enter() {
    this._q.forEach((q) => q.set(0));
    this._anim = 0;
    this._playing = true;
    this._fired = false;
  }

  isControlHidden() { return this.stage === S_NEXT; }
  isControlDisabled() { return this._playing; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') { this._anim = 0; this._playing = true; this._fired = false; }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (!this._playing) return;
    this._anim = Math.min(1, this._anim + d / ANIM_S);
    for (let i = 0; i < 4; i++) this._q[i].push(rustFrac(NAILS[i], this._anim), d);
    if (this._anim >= 1) {
      this._playing = false;
      // the final push can land inside a Readout's hold and never be taken, and
      // update() stops here, so the chips would freeze a notch short of the
      // month's own figures - and short of the verdict words that now wait for it
      for (let i = 0; i < 4; i++) this._q[i].set(rustFrac(NAILS[i], this._anim));
      if (this.stage === S_FIRST && !this._fired) { this._fired = true; this.celebrate(340, 250, 32); }
    }
  }

  busy() { return this._playing; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const a = this._anim;
    const st = this.stage;
    if (st === S_AMOUNT) this._drawAmounts(ctx, c, t, a);
    else if (st === S_THROUGH) this._drawThrough(ctx, c, t, a);
    else if (st === S_LINE) this._drawLine(ctx, c, t, a);
    else if (st === S_SALT) this._drawSalt(ctx, c, t, a);
    else if (st === S_OXIDE) this._drawOxide(ctx, c, t, a);
    else if (st === S_APPLE) this._drawApple(ctx, c, t, a);
    else if (st === S_WORD) this._drawWord(ctx, c, t, a);
    else if (st === S_FIRST) this._drawFirst(ctx, c, t, a);
    else this._drawNext(ctx, c, t, a);
    const head = ['four nails, 30 days', 'through air, through water', 'the waterline',
      'salt water', 'iron oxide', 'a cut apple', 'one word for all three',
      'oxidation', 'first pass'][st];
    pill(ctx, c, head, 20, 30, { bg: c.labelMuted, size: 15, align: 'left' });
  }

  // -- beat 0: how much rust each nail makes ----------------------------------------

  _drawAmounts(ctx, c, t, a) {
    drawShelf(ctx, c, 8, 672, 400);
    const xs = [84, 244, 404, 564];
    // "a lot" and "the most" are the month's verdict, so they wait for the month
    // to finish: a word that arrives while the numbers beside it are still short
    // reads as a conclusion the figures do not support yet.
    const settled = a >= 1;
    for (let i = 0; i < 4; i++) {
      const n = NAILS[i];
      const x = xs[i];
      const rust = rustFrac(n, a);
      const pct = Math.round(this._q[i].v * 100);
      drawStation(ctx, c, x, 400, { nail: n, rust, t, jw: 104, jh: 150, nailH: 118, nw: 12, seed: 3 + i * 4 });
      pill(ctx, c, n.tag, x, 168, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, `${pct}% rust`, x, 196, {
        bg: pct >= 35 ? c.s8 : pct >= 5 ? c.warning : c.labelMuted, size: 14,
      });
      const p = settled ? popAt(this.age, 0.6 + i * 0.25) : null;
      if (p) pill(ctx, c, WORDS[i], x, 428, { bg: i >= 2 ? c.s8 : c.labelMuted, size: 15, ...p });
    }
    const p = settled ? popAt(this.age, 1.5) : null;
    if (p) pill(ctx, c, 'salt water: the most, and fastest', 340, 486, { bg: c.s8, size: 15, ...p });
  }

  // -- beat 1: oxygen's way in -------------------------------------------------------

  /**
   * The same nail twice: in air, where oxygen walks in; under water, where it
   * has to cross the water first. Dots are the oxygen, so the left jar gets a
   * stream and the right jar gets a trickle.
   */
  _drawThrough(ctx, c, t, a) {
    drawShelf(ctx, c, 20, 660, 434);
    const dry = NAILS[0];
    const sub = NAILS[1];
    drawStation(ctx, c, 210, 434, { nail: dry, rust: rustFrac(dry, a), t, nailH: 200, nw: 15, seed: 9, airDots: 14 });
    const box = drawStation(ctx, c, 492, 434, { nail: sub, rust: rustFrac(sub, a), t, jw: 180, jh: 244, nailH: 200, nw: 13, seed: 15, air: false });
    // oxygen motes: many down the air, two or three crossing the water
    const wl = box.y1 - (box.y1 - box.y0) * sub.level;
    const inAir = 16;
    for (let i = 0; i < inAir; i++) {
      const u = (t * 0.22 + i / inAir) % 1;
      ctx.beginPath();
      ctx.arc(118 + u * 130, 210 + Math.sin(u * 7 + i) * 34, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s1, 0.9);
      ctx.fill();
    }
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.06 + i / 2) % 1;
      ctx.beginPath();
      ctx.arc(box.x0 + 22 + u * (box.x1 - box.x0 - 44), wl + (box.y1 - wl) * 0.55, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s1, 0.9);
      ctx.fill();
    }
    const p = popAt(this.age, 0.5);
    if (p) {
      pill(ctx, c, 'through air: easy', 210, 168, { bg: c.s1, size: 15, ...p });
      pill(ctx, c, 'through water: slow', 492, 168, { bg: c.s1, size: 15, ...p });
      pill(ctx, c, 'water everywhere, oxygen short', 492, 496, { bg: c.warning, size: 14, ...p });
    }
  }

  // -- beat 3: salt water ------------------------------------------------------------

  /** The same waterline again in salt water, with the charge that runs along it. */
  _drawSalt(ctx, c, t, a) {
    drawShelf(ctx, c, 20, 660, 434);
    const plain = { ...NAILS[2], level: 0.45, salt: false };
    const salty = { ...NAILS[3], level: 0.72, salt: true, rust30: 0.8, sh: 0.65 };
    drawStation(ctx, c, 200, 434, { nail: plain, rust: rustFrac(plain, a), t, jw: 160, jh: 218, nailH: 178, nw: 13, seed: 9 });
    const box = drawStation(ctx, c, 484, 434, { nail: salty, rust: rustFrac(salty, a), t, jw: 160, jh: 218, nailH: 178, nw: 13, seed: 15 });
    const wl = box.y1 - (box.y1 - box.y0) * salty.level;
    drawRing(ctx, c, 484, wl, 88, c.warning, 0.7);
    for (let i = 0; i < 7; i++) {
      const u = (t * 0.5 + i / 7) % 1;
      ctx.beginPath();
      ctx.arc(box.x0 + 10 + u * (box.x1 - box.x0 - 20), wl + Math.sin(u * 6 + i) * 7, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, 0.9);
      ctx.fill();
    }
    const p = popAt(this.age, 0.5);
    if (p) {
      pill(ctx, c, 'plain water', 200, 172, { bg: c.labelMuted, size: 14, ...p });
      pill(ctx, c, 'salt water conducts', 484, 172, { bg: c.warning, size: 15, ...p });
    }
    const q = popAt(this.age, 1.3);
    if (q) {
      pill(ctx, c, 'rusting is partly electrical', 340, 466, { bg: c.labelMuted, size: 15, ...q });
      pill(ctx, c, 'so salt speeds it', 340, 500, { bg: c.s8, size: 16, ...q });
    }
  }

  // -- beat 2: the waterline ---------------------------------------------------------

  _drawLine(ctx, c, t, a) {
    drawShelf(ctx, c, 20, 660, 434);
    const plain = { ...NAILS[2], level: 0.45, salt: false };
    const box = jarBox(340, 434, 200, 250);
    drawStation(ctx, c, 340, 434, { nail: plain, rust: rustFrac(plain, a), t, jw: 200, jh: 250, nailH: 205, nw: 16, seed: 9 });
    const wl = box.y1 - (box.y1 - box.y0) * plain.level;
    const p = popAt(this.age, 0.5);
    if (p) {
      drawRing(ctx, c, 340, wl, 104, c.warning, 0.55 + 0.35 * Math.sin(t * 3) * p.alpha);
      pill(ctx, c, 'oxygen from the air', 122, 214, { bg: c.s1, size: 15, ...p });
      leader(ctx, 178, 220, box.x0 + 14, wl - 44, c.s1, 0.8);
      pill(ctx, c, 'water from the jar', 122, 366, { bg: c.water, size: 15, ...p });
      leader(ctx, 176, 372, box.x0 + 16, wl + 56, c.water, 0.8);
      pill(ctx, c, 'both, here', 586, wl, { bg: c.warning, size: 15, ...p });
      leader(ctx, 540, wl, 508, wl, c.warning, 0.8);
    }
    pill(ctx, c, 'where the two meet, rust starts', 340, 500, { bg: c.warning, size: 15, ...popAt(this.age, 1.2) });
  }

  // -- beat 4: iron oxide ------------------------------------------------------------

  _drawOxide(ctx, c, t, a) {
    drawShelf(ctx, c, 300, 664, 420);
    const cut = drawCutaway(ctx, c, 196, 232, 96, { kind: 'iron', bond: a });
    pill(ctx, c, BIG, 196, 348, { bg: c.accent, size: 14 });
    const p1 = popAt(this.age, 0.8);
    if (p1) {
      pill(ctx, c, 'iron', 96, 128, { bg: c.labelMuted, size: 14, ...p1 });
      leader(ctx, 96, 142, 150, 200, c.labelMuted, 0.7);
      pill(ctx, c, 'oxygen', 300, 128, { bg: c.s1, size: 14, ...p1 });
      leader(ctx, 300, 142, 250, 186, c.s1, 0.7);
      pill(ctx, c, 'iron + oxygen', 196, 382, { bg: c.s8, size: 16, ...p1 });
    }
    // the black on the steel wool
    drawWool(ctx, c, this._wool, 486, 380, 38, 31, 1, t);
    drawWool(ctx, c, this._wool2, 486, 380, 34, 28, 1, t);
    const p2 = popAt(this.age, 1.4);
    if (p2) {
      pill(ctx, c, 'steel wool, burned', 486, 452, { bg: c.labelMuted, size: 15, ...p2 });
      pill(ctx, c, 'same family', 486, 492, { bg: c.s8, size: 15, ...p2 });
      drawTick(ctx, c, 396, 492, true, 12);
    }
    // some water tangled in the rust
    if (a > 0.4) {
      for (let i = 0; i < 3; i++) {
        const ang = -0.6 + i * 0.55;
        ellipse(ctx, cut.cx + Math.cos(ang) * 46, cut.cy + 0.5 * cut.r + Math.sin(ang) * 22, 5, 4);
        ctx.fillStyle = alpha(c.water, 0.8);
        ctx.fill();
      }
      const p3 = popAt(this.age, 2.0);
      if (p3) pill(ctx, c, 'and some water', 92, 232, { bg: c.water, size: 14, ...p3 });
    }
  }

  // -- beat 5: the cut apple -----------------------------------------------------------

  _drawApple(ctx, c, t, a) {
    drawShelf(ctx, c, 8, 672, 400);
    const xs = [140, 340, 540];
    const tags = ['in the air', 'under a cover', 'nimbu on it'];
    const out = ['goes brown', 'stays pale', 'stays pale'];
    for (let i = 0; i < 3; i++) {
      const brown = i === 0 ? a : 0;
      drawAppleHalf(ctx, c, xs[i], 340, 72, brown, { t });
      if (i === 1) drawCloche(ctx, c, xs[i], 394, 58);
      if (i === 2) {
        for (let k = 0; k < 3; k++) {
          ellipse(ctx, xs[i] - 40 + k * 17, 300 + (k % 2) * 9, 7, 5, 0.4);
          ctx.fillStyle = c.s2;
          ctx.fill();
          ellipse(ctx, xs[i] - 42 + k * 17, 298 + (k % 2) * 9, 2.6, 1.8, 0.4);
          ctx.fillStyle = lighten(c.s2, 0.5);
          ctx.fill();
        }
      }
      const p = popAt(this.age, 0.4 + i * 0.3);
      if (p) {
        pill(ctx, c, tags[i], xs[i], 236, { bg: c.labelMuted, size: 14, ...p });
        pill(ctx, c, out[i], xs[i], 434, { bg: i === 0 ? (a > 0.6 ? c.s8 : c.labelMuted) : c.s1, size: 15, ...p });
      }
    }
    const p = popAt(this.age, 1.6);
    if (p) pill(ctx, c, 'oxygen from the air does it', 340, 486, { bg: c.accent, size: 15, ...p });
  }

  // -- beat 6: one word for three things -------------------------------------------------

  _drawWord(ctx, c, t, a) {
    const cards = [30, 240, 450];
    for (let i = 0; i < 3; i++) {
      const p = popAt(this.age, 0.3 + i * 0.3);
      const x = cards[i];
      drawCard(ctx, c, x, 118, 200, 250, p ? p.alpha : 1);
      if (i === 0) drawNail(ctx, c, x + 100, 320, 120, { rust: 0.6 * a, band: [210, 314], w: 14, seed: 4 });
      if (i === 1) drawCandle(ctx, c, x + 100, 320, 1, 0.8 + 0.2 * Math.sin(t * 9), t, 1.5);
      if (i === 2) drawAppleHalf(ctx, c, x + 100, 232, 62, a, { t });
      if (p) {
        const what = ['iron', 'candle wax', 'apple flesh'][i];
        pill(ctx, c, what, x + 100, 344, { bg: c.labelMuted, size: 14, ...p });
      }
    }
    const p = popAt(this.age, 1.2);
    if (p) {
      pill(ctx, c, 'rust', 130, 400, { bg: c.s8, size: 15, ...p });
      pill(ctx, c, 'soot and flame', 340, 400, { bg: c.warning, size: 15, ...p });
      pill(ctx, c, 'brown', 550, 400, { bg: c.waste, size: 15, ...p });
    }
    const q = popAt(this.age, 2.0);
    if (q) pill(ctx, c, 'the name for a century', 340, 76, { bg: c.accent, size: 15, ...q });
    const r = popAt(this.age, 2.4);
    if (r) pill(ctx, c, 'oxidised', 340, 452, { bg: c.accent, size: 18, display: true, ...r });
  }

  // -- beat 7: the first-pass definition --------------------------------------------------

  _drawFirst(ctx, c, t, a) {
    drawCard(ctx, c, 120, 130, 440, 220);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 30, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('a thing joining', 340, 200);
    ctx.fillText('with oxygen', 340, 244);
    ctx.fillStyle = c.s1;
    ctx.beginPath();
    ctx.arc(340, 300, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(336, 297, 5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.s1, 0.5);
    ctx.fill();
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('oxygen', 340, 324);
    const chips = [['rust', c.s8], ['browning', c.waste], ['burning', c.warning]];
    for (let i = 0; i < 3; i++) {
      const p = popAt(this.age, 0.5 + i * 0.45);
      if (p) pill(ctx, c, chips[i][0], 200 + i * 140, 400, { bg: chips[i][1], size: 16, ...p });
    }
    const q = popAt(this.age, 1.9);
    if (q) pill(ctx, c, 'three of them', 340, 460, { bg: c.labelMuted, size: 15, ...q });
  }

  // -- beat 8: first pass, and tomorrow ----------------------------------------------------

  _drawNext(ctx, c, t, a) {
    drawCard(ctx, c, 110, 140, 460, 180);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 32, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('oxidation', 340, 196);
    ctx.fillStyle = c.warning;
    ctx.font = font(c, 800, 20);
    ctx.fillText('first pass', 340, 240);
    rr(ctx, 250, 264, 180, 4, 2);
    ctx.fillStyle = alpha(c.warning, 0.6);
    ctx.fill();
    // oxygen shrinks to a guest star as the definition grows
    const k = 1 - 0.55 * a;
    ctx.beginPath();
    ctx.arc(340, 380, 18 * k, 0, Math.PI * 2);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(335, 376, 8 * k, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.s1, 0.5);
    ctx.fill();
    const p = popAt(this.age, 0.5);
    if (p) pill(ctx, c, 'oxygen', 340, 340, { bg: c.s1, size: 15, ...p });
    const q = popAt(this.age, 1.2);
    if (q) {
      pill(ctx, c, 'a guest star', 400, 428, { bg: c.accent, size: 15, ...q });
      pill(ctx, c, 'not the point', 200, 428, { bg: c.warning, size: 15, ...q });
    }
    const r = popAt(this.age, 2.0);
    if (r) pill(ctx, c, 'tomorrow: a bigger word', 340, 480, { bg: c.warning, size: 15, ...r });
  }
}
