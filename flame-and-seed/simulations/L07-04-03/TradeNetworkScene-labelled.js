/**
 * TradeNetworkScene-labelled - blk-l07-04-03-s03 (explain). One beat for each
 * of the slide's four paragraphs: the magnified place where the two walls meet
 * and the trade crosses; the two partners each doing better than alone; one
 * fungus wrapped round many plants, with a marked carbon crossing it and the
 * reading marked disputed; and the takeaway.
 *
 * Beats (splitSteps() counts 4):
 *   0 Walls   - a thousand times bigger: the root's wall on the left, the
 *               fungal one on the right, carriers packed in both, sugar going
 *               out and phosphate and nitrogen coming back.
 *   1 Trade   - fungus alone, tree alone, the two together: the same two bars,
 *               with the alone reading marked on the together one.
 *   2 The net - three plants on one fungal net; a marked carbon crosses it and
 *               a very small number arrives; the panel marks that disputed.
 *   3 Nail    - a fungus wrapped into a root, trading minerals for sugar; how
 *               much passes between trees is open. Confetti.
 *
 * Canvas: carriers crossing a gap, a mark travelling a net, bars filling.
 * Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, pill, popAt, leader, drawCard, mix, darken, font,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  GROUND, P_NEED, drawGround, drawTree, drawRoots, makeNet, drawThread, drawInterface,
  drawWindow, drawBar, drawLoad, threadPoints, pointOn, hyphaCol, rootCol, leafDeep,
} from './MycoKit.js';

/**
 * What the model says for the two cases this beat compares: each partner on
 * its own (a fungus with no carbon at all, and a tree in soil it cannot do
 * much with) and the two together, on the same poor soil.
 */
const CASE = {
  alone: { thread: 0, growth: 5.3 },
  together: { thread: 30.5, growth: 19.4 },
};

const S_WALL = 0, S_TRADE = 1, S_WEB = 2, S_NAIL = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_WALL, dwellMs: null }],
  [{ idx: S_TRADE, dwellMs: null }],
  [{ idx: S_WEB, dwellMs: null }],
  [{ idx: S_NAIL, dwellMs: null }],
];
const FLOW_S = 5.2;      // how long the magnified trade plays on arrival
const BARS = { thread: 50, growth: 25 };
const L = {
  win: { x: 222, y: 244, r: 120 },
  cardA: { x: 400, y: 116, w: 264, h: 284 },
  cmp: { x: 26, y: 128, w: 384, h: 250 },
  read: { x: 424, y: 128, w: 236, h: 250 },
  webCard: { x: 444, y: 140, w: 220, h: 210 },
};

export class TradeNetworkSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - the trade and the mark play, then stop
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A thousand times bigger than life, where the root\'s wall and the fungal wall meet: both are packed with ' +
    'carriers, sugar made by the leaves goes out of the root and phosphate and nitrogen come back in, and the tree ' +
    'gives up to a fifth of what it makes. Alone, the fungus has no carbon and its thread dies back to nothing, and ' +
    'the tree alone adds 5.3 centimetres in poor soil; together the thread reaches 30.5 centimetres and the tree ' +
    'adds 19.4, each better off than alone. One fungus can wrap the roots of many plants, and labelled carbon from ' +
    'one tree has been found in a neighbour, but how much really moves, and whether it matters, is disputed: some ' +
    'studies find transfers and careful reviews find them small and inconsistent. A mycorrhiza is a fungus wrapped ' +
    'into a plant\'s roots, trading soil minerals for the plant\'s sugar.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Show it again' }];

  constructor(container, config) {
    super(container, config);
    this._seq = 0;
    this._cheered = false;
    this._net = makeNet(8811, { x0: 120, x1: 300, y0: 236, y1: 312, n: 11, la: 120, ly: 292, lb: 400, by: 286 });
    this._wide = makeNet(4411, { x0: 140, x1: 500, y0: 238, y1: 318, n: 15, la: 176, ly: 288, lb: 486, by: 280 });
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._seq = 0;
    this._cheered = false;
  }

  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') { this._seq = 0; this._cheered = false; }
  }

  update(d) {
    if (this._seq < FLOW_S) this._seq += d;
    if (this.stage === S_NAIL && !this._cheered) {
      this._cheered = true;
      this.celebrate(W / 2, 210, 30);
    }
  }

  busy() { return this._seq < FLOW_S; }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    if (this.stage === S_WALL) this._walls(ctx, c, t);
    else if (this.stage === S_TRADE) this._trade(ctx, c, t);
    else if (this.stage === S_WEB) this._web(ctx, c, t);
    else this._nail(ctx, c, t);
  }

  // Beat 0: the two walls, magnified a thousand times.
  _walls(ctx, c, t) {
    const w = L.win;
    const s = this._seq;
    const live = s < FLOW_S;
    drawGround(ctx, c, t, { groundY: GROUND, bottom: H, minerals: false });
    drawWindow(ctx, c, w.x, w.y, w.r);
    ctx.save();
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r - 2, 0, Math.PI * 2);
    ctx.clip();
    const face = drawInterface(ctx, c, w.x, w.y, w.r * 0.93, { t, flow: live ? 1 : 0, heldA: live ? 'sugar' : null, heldB: live ? 'n' : null });
    ctx.restore();
    // the two names, on their own walls, with a leader to each
    pill(ctx, c, 'root wall', w.x - w.r * 0.6, 428, { bg: mix(rootCol(c), c.wood, 0.5), size: 14, ...(popAt(s, 0.1) || {}) });
    pill(ctx, c, 'fungal wall', w.x + w.r * 0.6, 428, { bg: mix(hyphaCol(c), c.glass, 0.34), size: 14, ...(popAt(s, 0.2) || {}) });
    leader(ctx, w.x - w.r * 0.6, 414, face.left, w.y + w.r * 0.42, c.labelMuted, 0.5);
    leader(ctx, w.x + w.r * 0.6, 414, face.right, w.y + w.r * 0.42, c.labelMuted, 0.5);
    // what crosses, named above and below the glass so nothing is covered
    pill(ctx, c, '1000\u00d7', w.x, 60, { bg: c.s1, size: 15 });
    pill(ctx, c, 'sugar out', w.x, 96, { bg: c.s2, size: 15, ...(popAt(s, 0.3) || {}) });
    pill(ctx, c, 'phosphate + nitrogen in', w.x, 386, { bg: c.s1, size: 15, ...(popAt(s, 0.7) || {}) });

    // the parts the slide names, one at a time
    const box = L.cardA;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, 'where they meet', box.x + 14, box.y, { bg: c.accent, size: 14, align: 'left' });
    const rows = [
      { y: 176, text: 'carriers, both walls', col: c.s5, at: 0.3 },
      { y: 218, text: 'sugar from the leaves', col: c.s2, at: 0.55 },
      { y: 260, text: 'a fifth of its sugar', col: c.warning, at: 0.8 },
      { y: 302, text: 'threads far out', col: hyphaCol(c), at: 1.05 },
      { y: 344, text: 'soil roots never reach', col: c.s1, at: 1.3 },
    ];
    for (const r of rows) {
      const q = popAt(s, r.at);
      if (!q) continue;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      ctx.beginPath();
      ctx.arc(box.x + 34, r.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = r.col;
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.text, box.x + 54, r.y);
      ctx.restore();
    }
    const q2 = popAt(s, 1.5);
    if (q2) pill(ctx, c, 'a mycorrhiza', w.x, 466, { bg: c.good, size: 20, display: true, ...q2 });
    const q3 = popAt(s, 1.8);
    if (q3) pill(ctx, c, 'fungus + root', w.x, 500, { bg: c.s5, size: 15, ...q3 });
  }

  // Beat 1: alone, and together. The same two bars, three times.
  _trade(ctx, c, t) {
    const box = L.cmp;
    const s = this._seq;
    drawGround(ctx, c, t, { groundY: GROUND, bottom: H });
    pill(ctx, c, 'each side alone, and both together', W / 2, 60, { bg: c.accent, size: 16, ...(popAt(s, 0.1) || {}) });
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    const groups = [
      { key: 'thread', label: 'fungal thread', col: c.s2, at: 0.3 },
      { key: 'growth', label: 'tree growth', col: c.s3, at: 0.75 },
    ];
    pill(ctx, c, 'alone', box.x + 44, box.y + box.h - 22, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'together', box.x + 150, box.y + box.h - 22, { bg: c.accent, size: 14 });
    for (const g of groups) {
      const y0 = box.y + 36 + groups.indexOf(g) * 96;
      const scale = g.key === 'thread' ? BARS.thread : BARS.growth;
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.label, box.x + 20, y0);
      // alone: the fungus starves, the tree does what poor soil lets it
      const qa = popAt(s, g.at);
      if (qa) {
        ctx.save();
        ctx.globalAlpha *= qa.alpha;
        this._bar(ctx, c, box.x, box.x + box.w, y0 + 22, CASE.alone[g.key] / scale, c.labelMuted,
          `${CASE.alone[g.key].toFixed(1)} cm`);
        ctx.restore();
      }
      // together, with a mark where the alone reading would have ended
      const qt = popAt(s, g.at + 0.4);
      if (qt) {
        ctx.save();
        ctx.globalAlpha *= qt.alpha;
        this._bar(ctx, c, box.x, box.x + box.w, y0 + 62, CASE.together[g.key] / scale, g.col,
          `${CASE.together[g.key].toFixed(1)} cm`);
        const mark = CASE.alone[g.key] / scale;
        if (mark > 0.02) {
          const mx = box.x + 20 + 250 * mark;
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(mx, y0 + 54);
          ctx.lineTo(mx, y0 + 78);
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = c.label;
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    }
    // the reading, in a card of its own
    const right = L.read;
    drawCard(ctx, c, right.x, right.y, right.w, right.h);
    pill(ctx, c, 'the reading', right.x + 14, right.y, { bg: c.accent, size: 14, align: 'left' });
    const lines = [
      { text: 'fungus alone: starves', col: c.bad, at: 1.1 },
      { text: 'tree alone: poor soil', col: c.warning, at: 1.35 },
      { text: 'together: both better', col: c.good, at: 1.6 },
    ];
    for (const l of lines) {
      const q = popAt(s, l.at);
      if (!q) continue;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      pill(ctx, c, l.text, right.x + 16, right.y + 46 + lines.indexOf(l) * 50, { bg: l.col, size: 15, align: 'left' });
      ctx.restore();
    }
    const q1 = popAt(s, 1.9);
    if (q1) pill(ctx, c, 'well shown', right.x + right.w / 2, right.y + right.h - 26, { bg: c.good, size: 15, ...q1 });
    const q2 = popAt(s, 1.4);
    if (q2) pill(ctx, c, 'it is trade', W / 2, 414, { bg: c.good, size: 20, display: true, ...q2 });
    const q3 = popAt(s, 1.65);
    if (q3) pill(ctx, c, 'in pots and in the field', W / 2, 448, { bg: c.labelMuted, size: 15, ...q3 });
    drawKabir(ctx, c, 96, 470, 0.4, 'proud', t);
    pill(ctx, c, 'Kabir', 96, 402, { bg: c.s4, size: 14 });
  }

  /** One row: the bar, then the reading it ends on. */
  _bar(ctx, c, bx, bx1, y, frac, col, value) {
    drawBar(ctx, c, bx + 20, y, 250, 16, frac, col);
    ctx.fillStyle = col === c.labelMuted ? c.label : col;
    ctx.font = font(c, 800, 16, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(value, bx1 - 16, y + 8);
  }

  // Beat 2: one fungus, three plants, and a mark that barely arrives.
  _web(ctx, c, t) {
    const s = this._seq;
    drawGround(ctx, c, t, { groundY: GROUND, bottom: H });
    const xs = [124, 262, 400];
    for (const th of this._net) drawThread(ctx, c, th, { grow: 0.35 + 0.65 * Math.min(1, s / 1.4), dim: 0.95 });
    xs.forEach((x, i) => {
      drawRoots(ctx, c, x, GROUND, { depth: 150 });
      drawTree(ctx, c, x, GROUND, 30 + i * 2, { p: P_NEED, t, seed: i * 2.7 });
      pill(ctx, c, `tree ${'ABC'[i]}`, x, 62, { bg: c.s3, size: 14 });
    });
    // the mark leaves tree A and arrives, a very small number, in tree C
    const link = threadPoints(this._net[this._net.length - 1], 16);
    const u = Math.max(0, Math.min(1, (s - 1.2) / 2.4));
    const [mx, my] = pointOn(link, u);
    if (s > 1.2) {
      drawLoad(ctx, c, 'label', mx, my, 6.5);
      if (u >= 1) {
        const q = popAt(s, 3.6);
        pill(ctx, c, 'a trace, in tree C', 372, 404, { bg: c.warning, size: 15, ...(q || {}) });
        leader(ctx, 372, 390, pointOn(link, 1)[0], pointOn(link, 1)[1] - 12, c.warning, 0.6);
      }
    }
    const box = L.webCard;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, 'the wood wide web', box.x + 14, box.y, { bg: c.s5, size: 15, align: 'left' });
    const rows = [
      { y: box.y + 46, text: 'a label turns up', col: c.good, at: 1.0 },
      { y: box.y + 82, text: 'how much: small', col: c.warning, at: 1.25 },
      { y: box.y + 118, text: 'does it help? open', col: c.warning, at: 1.5 },
    ];
    for (const r of rows) {
      const q = popAt(s, r.at);
      if (!q) continue;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      ctx.beginPath();
      ctx.arc(box.x + 32, r.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = r.col;
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.text, box.x + 50, r.y);
      ctx.restore();
    }
    if (s > 2.6) {
      const q3 = popAt(s, 2.6);
      pill(ctx, c, 'this sim: 0.03 %', box.x + box.w / 2, box.y + box.h - 62, { bg: c.good, size: 15, ...(q3 || {}) });
    }
    const q2 = popAt(s, 1.8);
    if (q2) pill(ctx, c, 'disputed', box.x + box.w / 2, box.y + box.h - 24, { bg: c.warning, size: 15, ...q2 });
  }

  // Beat 3: the takeaway, with the net still under it.
  _nail(ctx, c, t) {
    const s = this._seq;
    drawGround(ctx, c, t, { groundY: GROUND, bottom: H });
    for (const th of this._wide) drawThread(ctx, c, th, { grow: 0.9, dim: 0.85 });
    for (const x of [176, 330, 486]) {
      drawRoots(ctx, c, x, GROUND, { depth: 140 });
      drawTree(ctx, c, x, GROUND, 34, { p: P_NEED, t, seed: x * 0.1 });
    }
    pill(ctx, c, 'a fungus wrapped into a root', W / 2, 26, {
      bg: c.good, size: 20, display: true, ...(popAt(s, 0.2) || {}),
    });
    pill(ctx, c, 'trades soil minerals for sugar', W / 2, 54, {
      bg: c.s3, size: 16, ...(popAt(s, 0.6) || {}),
    });
    pill(ctx, c, 'a mycorrhiza', W / 2, 434, { bg: c.s5, size: 18, display: true, ...(popAt(s, 1.1) || {}) });
    pill(ctx, c, 'how much passes between trees: open', W / 2, 468, {
      bg: c.warning, size: 16, ...(popAt(s, 1.5) || {}),
    });
    drawKabir(ctx, c, 614, 250, 0.42, 'think', t);
    pill(ctx, c, 'Kabir', 614, 186, { bg: c.s4, size: 14 });
  }
}
