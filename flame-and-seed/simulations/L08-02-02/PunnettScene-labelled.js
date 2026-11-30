/**
 * PunnettScene-labelled - blk-l08-02-02-s03 (explain). Replays the square one
 * paragraph at a time: the two factors a plant carries, the first cross, the
 * hybrid cross, the square as a counting of ways, the rule it adds up to, and
 * what nobody knew about a factor until Book VI.
 *
 * Beats (splitSteps counts 6):
 *   0 Two factors  - a pure tall TT and a pure short tt, and a child that takes
 *                    one token from each parent.
 *   1 Dominant     - TT x tt: four Tt, four tall. The T that shows is dominant,
 *                    the t that hides is recessive. Showing is not being better.
 *   2 Three to one - Tt x Tt: the square counted by what shows, and the t that
 *                    was hiding in every hybrid. Tap a tall box to find its t.
 *   3 The square   - two coins, one per parent: the four ways to pair them.
 *   4 The rule     - four cards, then 3 : 1.
 *   5 History      - 1884, 1900, and Book VI.
 *
 * Canvas: tokens fly from a parent into a child, coins turn over, a dot walks
 * the timeline. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, rr, pill, popAt, leader, mix, darken, lighten, font, W } from '../shared/StoryKit.js';
import {
  drawSquare, drawPea, drawFactors, drawCoin, drawMark, boxesOf, crossLabel, isHybrid, gridMetrics,
} from './PunnettKit.js';

const S_PAIRS = 0, S_DOM = 1, S_SPLIT = 2, S_SQUARE = 3, S_RULE = 4, S_HIST = 5;

const BEAT_STEP_MAP = [
  [{ idx: S_PAIRS, dwellMs: null }],
  [{ idx: S_DOM, dwellMs: null }],
  [{ idx: S_SPLIT, dwellMs: null }],
  [{ idx: S_SQUARE, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_HIST, dwellMs: null }],
];

const PANEL = { x: 16, y: 50, w: 302, h: 274 };
const SQ = { x: 76, y: 122, w: 210, h: 158 };
const ROWS = [{ y: 54, tag: 'a' }, { y: 122, tag: 'b' }];
const PARENT_X = { plant: 466, factors: 542, tag: 628 };
const CARD = { x: 330, y: 186, w: 336, h: 138 };
const HANDOFF_S = 1.5;
const COIN_S = 0.55;
const WALK_S = 1.8;

export class PunnettSceneLabelled extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Why the square says three to one. Each plant carries two factors for a trait: a pure tall is TT, a pure '
    + 'short is tt, and each parent hands one factor to each child at random. Crossing TT with tt gives four Tt '
    + 'children, all tall, so the version that shows with one copy is dominant and the one that hides behind it '
    + 'is recessive. Crossing Tt with Tt gives four boxes, TT, Tt, tT and tt: three tall and one short, three to '
    + 'one, and the short factor was hiding in every hybrid. The square is that count of ways, like two coins, '
    + 'one per parent. Mendel died in 1884 with his paper unread; it was found again in 1900.';

  static CONTROLS = [
    { type: 'button', id: 'hidden', label: 'Show the hidden t' },
    { type: 'button', id: 'again', label: 'Give one factor' },
  ];

  constructor(container, config) {
    super(container, config);
    this._hand = -1;
    this._seqT = 0;
    this._walk = -1;
    this._walkT = 0;
    this._hidden = false;
    this._ring = -1;
    this._ringT = 0;
    this._cheer = -1;
  }

  /** The cross this beat talks about. */
  get _cross() { return this.stage === S_PAIRS || this.stage === S_DOM ? ['TT', 'tt'] : ['Tt', 'Tt']; }
  get _onCoins() { return this.stage === S_SQUARE; }
  get cheerAge() { return this._cheer < 0 ? 99 : this._cheer; }

  enter(stage) {
    this._ring = -1;
    this._ringT = 0;
    this._seqT = 0;
    this._walk = -1;
    this._walkT = 0;
    this._cheer = -1;
    if (stage === S_HIST) { this._hand = -1; this._walk = 0; }
    else if (stage === S_RULE) { this._hand = -1; this._cheer = 0; }
    else if (this._onCoins) { this._hand = -1; }
    else { this._hand = 0; }
  }

  // -- Controls --------------------------------------------------------------------

  isControlHidden(id) { return id === 'hidden' && this.stage === S_HIST; }

  isControlDisabled() {
    return this._hand >= 0 || this._walk >= 0
      || (this._onCoins && this._seqT < 4 * COIN_S);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'hidden') this._hidden = !this._hidden;
    else if (id === 'again') {
      if (this._onCoins) this._seqT = 0;
      else if (this.stage === S_HIST) { this._walk = 0; this._walkT = 0; }
      else if (this.stage === S_RULE) this._cheer = 0;
      else this._hand = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: find the t hiding in a box -------------------------------------------

  pointerUp(p) {
    if (this.stage !== S_SPLIT && this.stage !== S_DOM) return;
    const m = gridMetrics(2, SQ.x, SQ.y, SQ.w, SQ.h);
    for (let i = 0; i < 4; i++) {
      const [bx, by] = m.cellAt(Math.floor(i / 2), i % 2);
      if (p.x < bx || p.x > bx + m.cw || p.y < by || p.y > by + m.ch) continue;
      this._ring = i;
      this._ringT = 0;
      return;
    }
  }

  // -- Sequences ---------------------------------------------------------------------

  update(d) {
    if (this._hand >= 0) {
      this._hand += d;
      if (this._hand > HANDOFF_S + 0.5) this._hand = -1;
    }
    if (this._onCoins) this._seqT = Math.min(4 * COIN_S, this._seqT + d);
    if (this._walk >= 0) {
      this._walkT += d;
      if (this._walkT > WALK_S + 0.4) this._walk = -1;
    }
    if (this._ring >= 0) {
      this._ringT += d;
      if (this._ringT > 2.2) this._ring = -1;
    }
    if (this._cheer >= 0) {
      if (this._cheer < 0.01) this.celebrate(W / 2, 200, 30);
      this._cheer += d;
      if (this._cheer > 1.2) this._cheer = -1;
    }
  }

  busy() {
    return this._hand >= 0 || this._walk >= 0
      || (this._onCoins && this._seqT < 4 * COIN_S) || (this._cheer >= 0 && this._cheer < 0.6);
  }

  // -- Drawing ------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_RULE) { this._drawRule(ctx, c, t); return; }
    if (this.stage === S_HIST) { this._drawHist(ctx, c, t); return; }
    this._drawSquareZone(ctx, c, t);
    this._drawParentZone(ctx, c, t);
    this._drawChips(ctx, c, t);
    this._drawHint(ctx, c, t);
  }

  /** One live thing to press or tap on every beat: the controls are only two. */
  _drawHint(ctx, c, t) {
    const msg = {
      [S_PAIRS]: 'give one factor',
      [S_DOM]: 'tap a box to find its t',
      [S_SPLIT]: 'tap a tall box to find its t',
      [S_SQUARE]: 'again to turn the coins',
      [S_HIST]: 'again to walk the timeline',
    }[this.stage];
    if (!msg) return;
    const p = popAt(this.age, 0.35);
    if (!p) return;
    pill(ctx, c, msg, W / 2, 500, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...p });
  }

  /** The square, always on the left and always the same size: the anchor of the beat. */
  _drawSquareZone(ctx, c, t) {
    const [a, b] = this._cross;
    const boxes = boxesOf(a, b);
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    pill(ctx, c, 'the square', 32, 66, { bg: c.labelMuted, size: 14, align: 'left' });
    const hi = this._onCoins ? Math.min(3, Math.floor(this._seqT / COIN_S)) : this._ring;
    drawSquare(ctx, c, {
      a, b, x: SQ.x, y: SQ.y, w: SQ.w, h: SQ.h, boxes,
      shown: this.stage === S_PAIRS ? 0 : 4, hidden: this._hidden, hi, t,
    });
    let lx = 34;
    for (const [label, key] of [['tall', 's3'], ['short', 's5']]) {
      lx += pill(ctx, c, label, lx, 302, { bg: c[key], size: 14, align: 'left' }).w + 8;
    }
    if (this._ring >= 0 && boxes[this._ring].genes.includes('t')) {
      const p = popAt(this._ringT, 0);
      if (p) pill(ctx, c, 'the t was hiding here', 167, 266, { bg: c.warning, size: 15, ...p });
    }
  }

  _drawParentZone(ctx, c, t) {
    const [a, b] = this._cross;
    for (let i = 0; i < ROWS.length; i++) {
      const r = ROWS[i], p = i ? b : a;
      rr(ctx, 330, r.y, 336, 48, 11);
      ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
      ctx.fill();
      drawPea(ctx, c, PARENT_X.plant, r.y + 46, 0.8, p.includes('T'), { t, ph: i * 2 });
      drawFactors(ctx, c, PARENT_X.factors, r.y + 24, p, { r: 14 });
      pill(ctx, c, r.tag === 'a' ? 'parent A' : 'parent B', 340, r.y + 24, {
        bg: c.labelMuted, size: 14, align: 'left',
      });
      pill(ctx, c, isHybrid(p) ? 'hybrid' : 'pure', PARENT_X.tag, r.y + 24, {
        bg: isHybrid(p) ? c.warning : c.labelMuted, size: 14,
      });
    }
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(345, 107); ctx.lineTo(357, 119);
    ctx.moveTo(357, 107); ctx.lineTo(345, 119);
    ctx.stroke();
    if (this._onCoins) this._drawCoins(ctx, c);
    else this._drawChildren(ctx, c, t);
  }

  /** The child row: one child taking a factor from each, or four children read out. */
  _drawChildren(ctx, c, t) {
    const [a, b] = this._cross;
    const boxes = boxesOf(a, b);
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    if (this.stage === S_PAIRS) {
      pill(ctx, c, 'the child', 346, CARD.y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
      const cx = 498, base = CARD.y + 104;
      drawPea(ctx, c, cx, base, 0.85, true, { t, ph: 1 });
      pill(ctx, c, 'Tt, tall', cx, CARD.y + 16, { bg: c.accent, size: 17 });
      for (let i = 0; i < 2; i++) {
        const letter = (i ? b : a).split('')[0];
        const fx = PARENT_X.factors, fy = ROWS[i].y + 24;
        const tx = cx + (i ? 26 : -26), ty = base - 2;
        const u = this._hand < 0 ? 1 : Math.max(0, Math.min(1, (this._hand - i * 0.42) / 0.9));
        const e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
        const x = fx + (tx - fx) * e;
        const y = fy + (ty - fy) * e - Math.sin(e * Math.PI) * 38;
        if (e < 0.98) leader(ctx, fx, fy, x, y, c.accent, 0.55 * (1 - e));
        drawToken(ctx, c, x, y, 14, letter, e);
      }
      return;
    }
    pill(ctx, c, 'the children', 346, CARD.y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
    for (let i = 0; i < 4; i++) {
      const cx = 384 + i * 74;
      const p = popAt(this.age, 0.3 + i * 0.14);
      drawPea(ctx, c, cx, CARD.y + 100, 0.72, boxes[i].tall, { t, ph: i * 1.4, pop: p ? p.scale : 0.05 });
      if (p) drawFactors(ctx, c, cx, CARD.y + 46, boxes[i].genes, { r: 13, hidden: this._hidden, pop: p.scale });
    }
    if (this.stage === S_SPLIT) {
      const p = popAt(this.age, 1.0);
      if (p) pill(ctx, c, '3 tall : 1 short', 652, CARD.y + 122, { bg: c.accent, size: 15, align: 'right', ...p });
    }
  }

  /** Two coins, one per parent, turning over through the four ways to pair them. */
  _drawCoins(ctx, c) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'two coins, one per parent', 346, CARD.y + 13, { bg: c.labelMuted, size: 13, align: 'left' });
    for (let i = 0; i < 2; i++) {
      const u = Math.max(0, this._seqT - i * 0.1);
      const spin = 0.5 + 0.5 * Math.abs(Math.cos((u % 1) * Math.PI));
      const face = Math.floor(u + 0.5) % 2 === 0 ? 'T' : 't';
      const cx = 424 + i * 150;
      drawCoin(ctx, c, cx, CARD.y + 52, 1.35, face, spin);
      pill(ctx, c, i ? 'parent B' : 'parent A', cx, CARD.y + 86, { bg: c.labelMuted, size: 13 });
    }
    const ways = ['T T', 'T t', 't T', 't t'];
    const k = Math.min(3, Math.floor(this._seqT / COIN_S));
    let wx = 352;
    for (let i = 0; i < 4; i++) {
      wx += pill(ctx, c, ways[i], wx, CARD.y + 118, {
        bg: i === k ? c.accent : c.labelMuted, size: 14, align: 'left',
      }).w + 8;
    }
    const m = gridMetrics(2, SQ.x, SQ.y, SQ.w, SQ.h);
    const [bx, by] = m.cellAt(Math.floor(k / 2), k % 2);
    leader(ctx, 424, CARD.y + 32, bx + m.cw / 2, by + m.ch / 2, c.accent, 0.55);
  }

  // -- Chips, per beat -----------------------------------------------------------------

  _drawChips(ctx, c, t) {
    const [a, b] = this._cross;
    if (this.stage === S_PAIRS) {
      let x = 24;
      x += pill(ctx, c, 'two factors per plant', x, 366, { bg: c.labelMuted, size: 15, align: 'left' }).w + 8;
      x += pill(ctx, c, 'one given, at random', x, 366, { bg: c.accent, size: 15, align: 'left' }).w + 8;
      pill(ctx, c, 'one from each parent', x, 366, { bg: c.s3, size: 15, align: 'left' });
      const p = popAt(this.age, 0.4);
      if (p) pill(ctx, c, 'a pure line breeds true', W / 2, 418, { bg: c.warning, size: 16, ...p });
      return;
    }
    if (this.stage === S_DOM) {
      const m = gridMetrics(2, SQ.x, SQ.y, SQ.w, SQ.h);
      leader(ctx, 250, 344, SQ.x + m.cw / 2 - 17, SQ.y + m.ch * 0.3, c.s3, 0.8);
      let x = 24;
      x += pill(ctx, c, 'dominant', x, 344, { bg: c.s3, size: 15, align: 'left' }).w + 8;
      pill(ctx, c, 'recessive', x, 344, { bg: c.s5, size: 15, align: 'left' });
      drawCard(ctx, c, 16, 370, 650, 58);
      pill(ctx, c, 'every child', 32, 399, { bg: c.labelMuted, size: 15, align: 'left' });
      pill(ctx, c, 'Tt, tall', 206, 399, { bg: c.accent, size: 19, align: 'left' });
      drawMark(ctx, c, 344, 399, 14, true);
      pill(ctx, c, 'one T is enough', 386, 399, { bg: c.s3, size: 15, align: 'left' });
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'showing is not being better', W / 2, 458, { bg: c.warning, size: 16, ...p });
      return;
    }
    if (this.stage === S_SPLIT) {
      pill(ctx, c, crossLabel(a, b), 24, 352, { bg: c.accent, size: 16, align: 'left' });
      drawCard(ctx, c, 152, 326, 214, 56);
      pill(ctx, c, '3 to 1', 259, 354, { bg: c.accent, size: 22, display: true });
      let x = 24;
      x += pill(ctx, c, 'square 3 : 1', x, 404, { bg: c.s3, size: 15, align: 'left' }).w + 8;
      pill(ctx, c, 'garden: 752 tall, 248 short', x, 404, { bg: c.labelMuted, size: 15, align: 'left' });
      const p = popAt(this.age, 0.6);
      if (p) pill(ctx, c, 'the t was in every hybrid', W / 2, 452, { bg: c.warning, size: 16, ...p });
      return;
    }
    // S_SQUARE
    const ways = ['T and T', 'T and t', 't and T', 't and t'];
    pill(ctx, c, ways[Math.min(3, Math.floor(this._seqT / COIN_S))], 24, 352, {
      bg: c.accent, size: 17, align: 'left',
    });
    pill(ctx, c, 'that is a Punnett square', 24, 400, { bg: c.warning, size: 17, align: 'left' });
    const p = popAt(this.age, 2.2);
    if (p) pill(ctx, c, 'four ways to pair two coins', W / 2, 452, { bg: c.s3, size: 16, ...p });
  }

  // -- Beat 4: the rule -------------------------------------------------------------------

  _drawRule(ctx, c, t) {
    const rules = [
      { col: c.s3, text: 'two factors per plant', sub: 'a T and a t' },
      { col: c.accent, text: 'one given, at random', sub: 'to each child' },
      { col: c.s3, text: 'dominant: one is enough', sub: 'so it shows' },
      { col: c.s5, text: 'recessive: two are needed', sub: 'so it hides' },
    ];
    pill(ctx, c, 'what the square adds up to', 24, 36, { bg: c.labelMuted, size: 15, align: 'left' });
    rules.forEach((r, i) => {
      const x = 24 + (i % 2) * 324, y = 62 + Math.floor(i / 2) * 124;
      const p = popAt(this.age, 0.2 + i * 0.16);
      drawCard(ctx, c, x, y, 308, 114, p ? p.alpha : 1);
      ruleIcon(ctx, c, x + 44, y + 38, i, r.col, t);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 18);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.text, x + 24, y + 80);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.fillText(r.sub, x + 24, y + 100);
    });
    const p = popAt(this.cheerAge, 0.15);
    drawCard(ctx, c, 24, 328, 632, 106);
    pill(ctx, c, 'the square counts the ways', 340, 358, { bg: c.labelMuted, size: 16 });
    ctx.fillStyle = c.accent;
    ctx.font = font(c, 800, 44, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('3 : 1', 48, 400);
    pill(ctx, c, 'tall : short', 290, 400, { bg: c.s3, size: 19, ...(p ? { scale: p.scale } : {}) });
    pill(ctx, c, 'two factors, one given', 632, 400, { bg: c.warning, size: 16, align: 'right' });
    const q = popAt(this.cheerAge, 0.4);
    if (q) pill(ctx, c, 'tall : short, every time', W / 2, 470, { bg: c.s3, size: 17, ...q });
  }

  // -- Beat 5: history ----------------------------------------------------------------------

  _drawHist(ctx, c, t) {
    const y = 268, x0 = 96, x1 = 588;
    pill(ctx, c, 'what a factor was made of', 24, 40, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'nobody knew', 656, 40, { bg: c.warning, size: 15, align: 'right' });
    ctx.strokeStyle = lineCol(c);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y); ctx.lineTo(x1, y);
    ctx.stroke();
    if (this._walk >= 0) {
      const u = Math.min(1, this._walkT / WALK_S);
      const e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
      const px = x0 + (x1 - x0) * e;
      ctx.beginPath();
      ctx.arc(px, y + 4, 10, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.accent, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, y, 10, 0, Math.PI * 2);
      ctx.fillStyle = c.accent;
      ctx.fill();
    }
    const stops = [
      { x: x0, year: '1884', chip: 'paper unread', art: drawPaper },
      { x: (x0 + x1) / 2, year: '1900', chip: 'found again', art: drawMagnifier },
      { x: x1, year: 'today', chip: 'made of DNA', art: drawBook },
    ];
    stops.forEach((s, i) => {
      const lit = this._walk < 0 || this._walkT > (i * WALK_S) / 3 + 0.3;
      const pop = lit ? 1 : 0.55;
      ctx.beginPath();
      ctx.arc(s.x, y + 4, 15, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.stroke, 0.2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(s.x, y, 15, 0, Math.PI * 2);
      ctx.fillStyle = lit ? c.accent : mix(c.bgSurface, c.stroke, 0.5);
      ctx.fill();
      ctx.save();
      ctx.globalAlpha *= pop;
      s.art(ctx, c, s.x, y - 58, 1, t);
      ctx.restore();
      pill(ctx, c, s.year, s.x, y - 128, { bg: c.accent, size: 17 });
      pill(ctx, c, s.chip, s.x, y + 40, { bg: c.labelMuted, size: 15 });
    });
    const p = popAt(this.age, 0.7);
    if (p) pill(ctx, c, 'a factor, not yet a molecule', W / 2, 470, { bg: c.warning, size: 16, ...p });
    this._drawThenNow(ctx, c);
  }

  /** Then and now: in 1884 a factor was a letter; in Book VI it is a molecule. */
  _drawThenNow(ctx, c) {
    const y = 350, h = 84;
    drawCard(ctx, c, 24, y, 306, h);
    drawCard(ctx, c, 354, y, 306, h);
    pill(ctx, c, 'in 1884', 42, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    drawToken(ctx, c, 60, y + 52, 20, 'T', 1);
    pill(ctx, c, 'a letter in a paper', 130, y + 52, { bg: c.s3, size: 15, align: 'left' });
    pill(ctx, c, 'today', 372, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    drawHelix(ctx, c, 392, y + 50, 1.5);
    pill(ctx, c, 'a molecule', 452, y + 52, { bg: c.s4, size: 15, align: 'left' });
  }
}

// -- small drawings ---------------------------------------------------------------------

function drawToken(ctx, c, x, y, r, letter, e) {
  const col = letter === 'T' ? c.s3 : c.s5;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x - r, y - r, r * 2, r * 2, r);
  ctx.fillStyle = col;
  ctx.fill();
  if (e > 0.4) {
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, Math.round(r * 1.2));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, x, y + 1);
  }
}

function ruleIcon(ctx, c, x, y, i, col, t) {
  if (i === 0) { drawToken(ctx, c, x - 13, y, 15, 'T', 1); drawToken(ctx, c, x + 13, y, 15, 't', 1); return; }
  if (i === 1) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 10); ctx.lineTo(x + 14, y + 8);
    ctx.moveTo(x + 6, y - 10); ctx.lineTo(x - 14, y + 10);
    ctx.stroke();
    return;
  }
  drawPea(ctx, c, x, y + 20, 0.8, i === 2, { t, face: true });
}

/** A sheet of paper with a sleeping face: nobody read it. */
function drawPaper(ctx, c, x, y, s, t) {
  const w = 72 * s, h = 88 * s;
  rr(ctx, x - w / 2, y - h / 2 + 4, w, h, 8);
  ctx.fillStyle = darken(c.label, 0.55);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 8);
  ctx.fillStyle = c.label;
  ctx.fill();
  ctx.strokeStyle = mix(c.stroke, c.bgDeep, 0.1);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 10, y - h / 2 + 16 + i * 13);
    ctx.lineTo(x + w / 2 - 12, y - h / 2 + 16 + i * 13);
    ctx.stroke();
  }
  ctx.fillStyle = darken(c.bgSurface, 0.05);
  for (const sd of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + sd * 12, y + h / 2 - 20, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = darken(c.bgSurface, 0.05);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y + h / 2 - 11, 6.5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 13);
  ctx.textAlign = 'center';
  ctx.fillText('z', x + w / 2 - 2, y - h / 2 - 5);
}

/** A magnifier: somebody looked at the paper again. */
function drawMagnifier(ctx, c, x, y, s, t) {
  const r = 28 * s;
  ctx.save();
  ctx.translate(x, y - 6);
  ctx.rotate(-0.5);
  rr(ctx, -6 * s, r - 4, 12 * s, 28 * s, 6 * s);
  ctx.fillStyle = darken(c.s2, 0.4);
  ctx.fill();
  rr(ctx, -6 * s, r - 8, 12 * s, 28 * s, 6 * s);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 3, r + 4, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s2, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.42, r * 0.34, 0, Math.PI * 2);
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = lighten(c.s2, 0.6);
  ctx.fill();
  ctx.restore();
}

/** A book: Book VI, which says what a factor is made of. */
function drawBook(ctx, c, x, y, s, t) {
  const w = 44 * s, h = 54 * s;
  for (const sd of [-1, 1]) {
    rr(ctx, x + sd * 2 - w / 2, y - h / 2 + 4, w, h, 6);
    ctx.fillStyle = darken(c.s4, 0.4);
    ctx.fill();
    rr(ctx, x + sd * 2 - w / 2, y - h / 2, w, h, 6);
    ctx.fillStyle = c.s4;
    ctx.fill();
  }
  pill(ctx, c, 'VI', x, y, { bg: c.s4, size: 17 });
}

/** The two strands of a molecule, as a double helix: the answer Book VI gives. */
function drawHelix(ctx, c, x, y, s) {
  const h = 34 * s, w = 9 * s;
  ctx.strokeStyle = c.s4;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const sd of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const px = x + sd * Math.sin(u * Math.PI * 2) * w;
      const py = y - h / 2 + u * h;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = lighten(c.s4, 0.35);
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    const u = i / 6;
    const py = y - h / 2 + u * h;
    const a = Math.sin(u * Math.PI * 2) * w;
    ctx.beginPath();
    ctx.moveTo(x - a, py); ctx.lineTo(x + a, py);
    ctx.stroke();
  }
}

function lineCol(c) { return mix(c.stroke, c.bgDeep, 0.15); }
