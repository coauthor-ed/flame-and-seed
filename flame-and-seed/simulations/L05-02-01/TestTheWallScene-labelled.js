/**
 * TestTheWallScene-labelled - blk-l05-02-01-s03 (explain). The wall in
 * cross-section, one paragraph at a time: the two gases dissolve into the oily
 * middle and come out the far side, water squeezes through the tails, alcohol
 * slides, glucose is turned back, and the ions and a protein never get in. Then
 * the rate chart, the oily middle that decides, and the problem it leaves.
 *
 * Beats (eight blocks, splitSteps() counts 8):
 *   0 Gases    - oxygen and carbon dioxide cross at once; small, uncharged.
 *   1 Water    - slower, polar, but with no full charge.
 *   2 Alcohol  - fast: small and oily enough.
 *   3 Glucose  - bigger, five hydroxyls, turned back at the tails.
 *   4 Ions     - a charge with its water shell cannot enter oil; a protein
 *                has no chance either.
 *   5 Rate     - permeability: a log chart of the five that crossed.
 *   6 Oily     - the oily middle decides, by the oil-and-water rule.
 *   7 Problem  - the cell needs ions and sugar inside, and the wall stops both.
 *
 * Canvas: a ball dissolving into the tails and dots stacking up on a log scale
 * are continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawWall, drawShelf, drawCard, leader, alpha, mix, darken, lighten, font, ellipse,
} from '../shared/StoryKit.js';
import { SUBS, subColor, drawSection, sectionGeo, sectionPos, drawBall } from './WallKit.js';

const S_GAS = 0, S_WATER = 1, S_ALCOHOL = 2, S_GLUCOSE = 3, S_IONS = 4, S_RATE = 5, S_OILY = 6, S_PROBLEM = 7;
const BEAT_STEP_MAP = [
  [{ idx: S_GAS, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_ALCOHOL, dwellMs: null }],
  [{ idx: S_GLUCOSE, dwellMs: null }],
  [{ idx: S_IONS, dwellMs: null }],
  [{ idx: S_RATE, dwellMs: null }],
  [{ idx: S_OILY, dwellMs: null }],
  [{ idx: S_PROBLEM, dwellMs: null }],
];

/**
 * How long each crossing takes, in seconds. The timing is the message: the
 * gases go straight through, water takes its time, glucose barely makes it.
 */
const RUN_S = { [S_GAS]: 1.9, [S_WATER]: 4.2, [S_ALCOHOL]: 2.3, [S_GLUCOSE]: 5.6, [S_IONS]: 2.6, [S_OILY]: 1.9 };
const G = sectionGeo(340, 196);
const G2 = sectionGeo(340, 176);
/** Beats that play a crossing; the other two are diagrams and come to rest at once. */
const PLAYS = [S_GAS, S_WATER, S_ALCOHOL, S_GLUCOSE, S_IONS, S_OILY];

const HEAD = {
  [S_GAS]: 'gases', [S_WATER]: 'water', [S_ALCOHOL]: 'alcohol', [S_GLUCOSE]: 'glucose',
  [S_IONS]: 'ions', [S_RATE]: 'permeability', [S_OILY]: 'the oily middle', [S_PROBLEM]: 'the problem',
};
/** The tags each paragraph earns, in the order the paragraph gives them. */
const TAGS = {
  [S_GAS]: [['small', 'good'], ['no charge', 'good'], ['straight through', 'accent']],
  [S_WATER]: [['polar', 'warning'], ['no full charge', 'accent'], ['through the tails', 's5']],
  [S_ALCOHOL]: [['small', 'good'], ['oily enough', 'good'], ['straight through', 'accent']],
  [S_GLUCOSE]: [['bigger', 'warning'], ['5 hydroxyls', 'warning'], ['hates the oil', 'bad']],
};

/**
 * A row of chips chained by measured width, so no label can ever overlap, each
 * popping in `delay` seconds apart.
 */
function chipRow(ctx, c, items, y, cx, age, from = 0, gap = 8) {
  ctx.save();
  ctx.font = font(c, 800, 15);
  let w = -gap;
  for (const [text] of items) w += ctx.measureText(text).width + 24 + gap;
  ctx.restore();
  let x = cx - w / 2;
  items.forEach(([text, key], i) => {
    const q = popAt(age, from + i * 0.28);
    if (q) pill(ctx, c, text, x, y, { bg: c[key], size: 15, align: 'left', ...q });
    ctx.save();
    ctx.font = font(c, 800, 15);
    x += ctx.measureText(text).width + 24 + gap;
    ctx.restore();
  });
}

export class TestTheWallSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A cut-away of the cell wall: two rows of round lipid heads with their tails meeting in an oily middle. Oxygen ' +
    'and carbon dioxide dissolve into the tails and cross at once. Water crosses more slowly. Alcohol crosses ' +
    'fast. Glucose is turned back, and so are the sodium and chloride ions, which keep a water shell, and a ' +
    'protein, which is far too big. A chart of crossing rates on a log scale shows how wide that spread is, and the ' +
    'oily middle at the centre of the wall is what decides all of it.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Cross it again' }];

  constructor(container, config) {
    super(container, config);
    this._u = 0;
    this._dur = 2.5;
    this._verdict = -1;
  }

  enter() {
    this._u = PLAYS.includes(this.stage) ? 0 : 1;
    this._dur = RUN_S[this.stage] ?? 2.5;
    this._verdict = -1;
  }

  isControlHidden() { return this.stage === S_RATE || this.stage === S_PROBLEM; }
  isControlDisabled() { return this._u < 1; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') { this._u = 0; this._verdict = -1; }
    this.requestUiUpdate?.();
  }

  pointerUp() {
    if (!PLAYS.includes(this.stage) || this._u < 1) return;
    this._u = 0;
    this._verdict = -1;
  }

  update(d) {
    if (!PLAYS.includes(this.stage)) return;
    this._u = Math.min(1, this._u + d / this._dur);
    if (this._u >= 1 && this._verdict < 0) this._verdict = 0;
    if (this._verdict >= 0 && this._verdict < 1.4) this._verdict += d;
  }

  busy() {
    if (!PLAYS.includes(this.stage)) return false;
    return this._u < 1 || (this._verdict >= 0 && this._verdict < 1.1);
  }

  // -- Painting -------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 670, 468);
    const st = this.stage;
    if (HEAD[st]) pill(ctx, c, HEAD[st], 24, 30, { bg: c.s5, size: 15, align: 'left' });
    if (st === S_RATE) { this._drawRate(ctx, c, t); return; }
    if (st === S_OILY) { this._drawOily(ctx, c, t); return; }
    if (st === S_PROBLEM) { this._drawProblem(ctx, c, t); return; }
    drawSection(ctx, c, G, { highlight: false });
    const pair = {
      [S_GAS]: [['oxygen', -48], ['co2', 48]],
      [S_WATER]: [['water', 0]],
      [S_ALCOHOL]: [['alcohol', 0]],
      [S_GLUCOSE]: [['glucose', 0]],
      [S_IONS]: [['sodium', -134, 0.55], ['chloride', -6, 0.55], ['protein', 130, 0.2]],
    }[st] || [];
    for (const [id, off, back] of pair) this._cross(ctx, c, t, G, id, off, back);
    if (TAGS[st]) chipRow(ctx, c, TAGS[st], 452, 340, this.age, 0.9);
    if (st === S_IONS) this._ionTags(ctx, c);
  }

  _cross(ctx, c, t, g, id, off, back) {
    const sub = SUBS[id];
    const big = sub.mark === 'too big';
    const yEnd = sub.p < 0.01 ? g.yBot + 24 : g.yBot + 52;
    const p = sectionPos(g, sub, this._u, { xOff: off, yEnd, back });
    // once it is through, a dotted line shows the route it took
    if (sub.fits && this._u > 0.9) {
      ctx.save();
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(p.x, g.mid);
      ctx.lineTo(p.x, p.y - sub.r - 7);
      ctx.strokeStyle = alpha(subColor(c, id), 0.55);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    drawBall(ctx, c, id, p.x, p.y, p.a, { t, s: big ? 0.8 : 1 });
    if (!sub.fits && !big && this._u >= 0.62) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'stopped', p.x + 62, g.yTop - 24, { bg: c.bad, size: 14, ...q });
    }
  }

  /** Beat 4: the two ions and the protein, each tagged where it fails. */
  _ionTags(ctx, c) {
    const items = [['full charge', 'bad'], ['water shell', 'accent'], ['too big', 'warning']];
    const xs = [206, 334, 470];
    items.forEach(([text, key], i) => {
      const q = popAt(this.age, 1.1 + i * 0.3);
      if (q) pill(ctx, c, text, xs[i], 100, { bg: c[key], size: 15, ...q });
    });
    const q2 = popAt(this.age, 2.2);
    if (q2) pill(ctx, c, 'charge stays out of oil', 340, 496, { bg: c.labelMuted, size: 14, ...q2 });
  }

  // -- Beat 5: the rate chart -----------------------------------------------------------
  _drawRate(ctx, c, t) {
    const X0 = 240, X1 = 600, Y = 360;
    const px = (p) => X0 + (Math.max(-8, Math.log10(p)) + 8) * ((X1 - X0) / 9.5);
    drawCard(ctx, c, 60, 300, 580, 210);
    ctx.beginPath();
    ctx.moveTo(100, Y + 14); ctx.lineTo(X1 + 14, Y + 14);
    for (let d = -8; d <= 1; d++) {
      const x = px(Math.pow(10, d));
      ctx.moveTo(x, Y + 8); ctx.lineTo(x, Y + 20);
    }
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
    // off the scale, on the left: a dashed stub and a cross for the three that never cross
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(100, Y + 14); ctx.lineTo(X0 - 8, Y + 14);
    ctx.strokeStyle = alpha(c.bad, 0.8);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    const q3 = popAt(this.age, 1.3);
    if (q3) {
      ctx.beginPath();
      ctx.moveTo(112, Y - 4); ctx.lineTo(120, Y + 4);
      ctx.moveTo(120, Y - 4); ctx.lineTo(112, Y + 4);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      pill(ctx, c, 'never cross', 134, Y, { bg: c.bad, size: 14, align: 'left', ...q3 });
    }
    // labels on three rows, each tied to its dot with a dashed leader
    const rows = [['glucose', 0], ['water', 1], ['alcohol', 2], ['co2', 1], ['oxygen', 0]];
    rows.forEach(([id, row], i) => {
      const sub = SUBS[id];
      if (this.age < 0.5 + i * 0.22) return;
      const x = px(sub.p);
      const col = subColor(c, id);
      const y = Y + 26 + row * 34;
      leader(ctx, x, Y + 10, x, y - 15, alpha(col, 0.7), 0.8);
      ctx.beginPath();
      ctx.arc(x, Y + 3, 8, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, Y, 8, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      pill(ctx, c, sub.tag, x, y, { bg: col, size: 14 });
    });
    const q1 = popAt(this.age, 0.3);
    if (q1) pill(ctx, c, 'slower', 100, 328, { bg: c.labelMuted, size: 14, align: 'left', ...q1 });
    const q2 = popAt(this.age, 0.4);
    if (q2) pill(ctx, c, 'faster', 614, 328, { bg: c.labelMuted, size: 14, align: 'right', ...q2 });
    chipRow(ctx, c, [['gases: through', 'good'], ['water: a little', 'warning'], ['ions and big: stopped', 'bad']], 240, 340, this.age, 0.4);
  }

  // -- Beat 6: the oily middle decides ----------------------------------------------------
  _drawOily(ctx, c, t) {
    drawSection(ctx, c, G2, { highlight: true });
    const p = sectionPos(G2, SUBS.oxygen, this._u, { xOff: -70, yEnd: G2.yBot + 42 });
    drawBall(ctx, c, 'oxygen', p.x, p.y, p.a, { t });
    const q = popAt(this.age, 0.4);
    if (q) {
      pill(ctx, c, 'oily middle', 132, G2.mid, { bg: c.s2, size: 15, ...q });
      leader(ctx, 208, G2.mid, 246, G2.mid, alpha(c.s2, 0.9), 0.9);
    }
    const oy = 388;
    for (const [x, col, name] of [[254, c.s2, 'oil'], [452, c.water, 'water']]) {
      ctx.beginPath();
      ctx.arc(x, oy + 5, 40, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, oy, 40, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ellipse(ctx, x - 14, oy - 18, 15, 8, -0.5);
      ctx.fillStyle = lighten(col, 0.5);
      ctx.fill();
      pill(ctx, c, name, x, oy + 58, { bg: col, size: 14 });
    }
    const q2 = popAt(this.age, 0.9);
    if (q2) pill(ctx, c, 'never mix', 353, oy, { bg: c.warning, size: 14, ...q2 });
    const q3 = popAt(this.age, 1.5);
    if (q3) pill(ctx, c, 'the oily middle decides', 340, 494, { bg: c.good, size: 15, ...q3 });
  }

  // -- Beat 7: the problem ------------------------------------------------------------------
  _drawProblem(ctx, c, t) {
    drawSection(ctx, c, G, { highlight: false });
    for (const [id, x, y, tag, from] of [
      ['sodium', 220, 149, 'ions in', 0.3],
      ['glucose', 400, G.yTop - 9, 'sugar in', 0.6],
    ]) {
      drawBall(ctx, c, id, x, y, 1, { t });
      const q = popAt(this.age, from);
      if (q) pill(ctx, c, tag, x, 96, { bg: c.accent, size: 15, ...q });
      leader(ctx, x, 110, x, y - 16, alpha(c.accent, 0.8), 0.8);
      const q2 = popAt(this.age, from + 0.3);
      if (q2) pill(ctx, c, 'stopped', x + 62, 172, { bg: c.bad, size: 14, ...q2 });
    }
    for (let i = 0; i < 3; i++) {
      const q = popAt(this.age, 1.2 + i * 0.25);
      if (!q) continue;
      const x = 268 + i * 74;
      ctx.beginPath();
      ctx.arc(x, G.mid, 15, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.good, 0.28);
      ctx.fill();
      pill(ctx, c, '?', x, G.mid, { bg: c.good, size: 15, ...q });
    }
    const q3 = popAt(this.age, 2.2);
    if (q3) pill(ctx, c, 'tomorrow', 340, 490, { bg: c.labelMuted, size: 15, ...q3 });
  }
}
