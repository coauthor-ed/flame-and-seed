/**
 * GroupSpotterScene-labelled - blk-l04-03-01-s03 (explain). The same skeletons
 * as the bench, now with the names on: the O-H is a hydroxyl and the molecule
 * an alcohol; the end carbon with two oxygens is a carboxyl and the molecule an
 * organic acid; the cluster is a functional group and the rest of it the
 * hydrocarbon skeleton; and the same two groups do the same job on a long chain.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Spirit   - the polar O-H, its hydrogen bonds to water, "hydroxyl", "alcohol".
 *   1 Acid     - two oxygens on the end carbon; the hydrogen comes off as an ion;
 *                sour; "carboxyl", "organic acid".
 *   2 What     - a functional group is a small cluster that behaves the same
 *                wherever it sits; the rest is the hydrocarbon skeleton.
 *   3 Long     - the long-chain alcohol and acid keep their groups and their
 *                polar spot, and neither mixes any more; only the acid is
 *                still sour, and only faintly.
 *   4 Nails    - the two groups and the one job each does.
 *
 * Canvas: a scripted beat per paragraph (the arrow draws, the ion leaves, the
 * group slides along the chain, the tail lifts the token). Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  MOLS, molGeom, drawWall, drawCard, drawSkeleton, drawGlass, drawVial, drawPolarityBadge,
  drawToken, drawHBond, tokenCol, resultLong, pill, popAt, alpha, leader,
} from './GroupKit.js';

const S_SPIRIT = 0, S_ACID = 1, S_WHAT = 2, S_LONG = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_SPIRIT, dwellMs: null }],
  [{ idx: S_ACID, dwellMs: null }],
  [{ idx: S_WHAT, dwellMs: null }],
  [{ idx: S_LONG, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const CARD = { x: 12, y: 40, w: 656, h: 460 };
const RAIL = 596;              // the chip rail down the right of the card
const TITLES = ['the spirit', "vinegar's acid", 'what a group is', 'long tails', 'the rule'];
const SEQ_S = 2.8;

export class GroupSpotterSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The names on the same skeletons. The spirit\'s oxygen and hydrogen make a polar bond that hydrogen-bonds with ' +
    'water; that group is a hydroxyl, and a molecule carrying one is an alcohol. Vinegar\'s acid has two oxygens on ' +
    'its end carbon, one by a double bond, so the hydrogen comes off as an ion; that group is a carboxyl and the ' +
    'molecule an organic acid. A small cluster that behaves the same wherever it sits is a functional group, and the ' +
    'rest of the molecule is the hydrocarbon skeleton. The long-chain alcohol and acid keep their polar spot and the ' +
    'acid is still faintly sour, but their long tails stop them mixing with water.';

  static CONTROLS = [
    { type: 'button', id: 'hbond', label: 'Show the bonds again' },
    { type: 'button', id: 'release', label: 'Release the ion again' },
    { type: 'button', id: 'slide', label: 'Slide the O-H along the chain' },
    { type: 'button', id: 'again', label: 'Run the water test again' },
    { type: 'button', id: 'reel', label: 'Play the reel' },
  ];

  constructor(container, config) {
    super(container, config);
    this._seqAt = 0;
    this._slid = false;
    this._fired = -1;
  }

  enter(stage) {
    this._seqAt = this.age;
    this._fired = -1;
    if (stage !== S_WHAT) this._slid = false;
  }

  /** Replay the beat's little animation, from the control bar. */
  _replay() { this._seqAt = this.age; }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_SPIRIT) return id !== 'hbond';
    if (st === S_ACID) return id !== 'release';
    if (st === S_WHAT) return id !== 'slide';
    if (st === S_LONG) return id !== 'again';
    return id !== 'reel';
  }

  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'slide') this._slid = !this._slid;
    this._replay();
    this.requestUiUpdate?.();
  }

  /** Seconds since this beat's sequence (re)started. */
  get _u() { return this.age - this._seqAt; }

  busy() { return this._u < SEQ_S; }

  update() {
    if (this.stage === S_NAILS && this._fired < 0 && this._u > SEQ_S * 0.8) {
      this._fired = this._u;
      this.celebrate(340, 250, 30);
    }
  }

  // -- Drawing ------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, TITLES[this.stage], CARD.x + 16, CARD.y + 22, { bg: c.accent, size: 15, align: 'left' });
    const u = this._u;
    if (this.stage === S_SPIRIT) this._spirit(ctx, c, t, u);
    else if (this.stage === S_ACID) this._acid(ctx, c, t, u);
    else if (this.stage === S_WHAT) this._what(ctx, c, t, u);
    else if (this.stage === S_LONG) this._long(ctx, c, t, u);
    else this._nails(ctx, c, t, u);
  }

  /** The chip rail down the right of the card, one chip per name in the paragraph. */
  _rail(ctx, c, items) {
    items.forEach((it, i) => {
      const q = popAt(this._u, it.at);
      if (!q) return;
      pill(ctx, c, it.text, RAIL, CARD.y + 86 + i * 52, { bg: it.bg, size: 15, ...q });
    });
  }

  _skeleton(ctx, c, id, o) {
    return drawSkeleton(ctx, c, id, { t: o.t, wob: o.wob ?? 0, fit: true, ...o });
  }

  // b0: the polar O-H and the hydrogen bonds it makes with water
  _spirit(ctx, c, t, u) {
    const g = this._skeleton(ctx, c, 'spirit', { cx: 196, cy: 208, k: 1.2, t });
    if (u > 0.4) drawPolarityBadge(ctx, c, 420, 150, 0.9);
    const gx = 430, gy = 452, gh = 150;
    const box = drawGlass(ctx, c, gx, gy, 130, gh, { level: 0.6, t });
    if (u > 1.4) {
      const n = Math.min(3, Math.floor((u - 1.4) / 0.4) + 1);
      for (let i = 0; i < n; i++) {
        const tx = gx - 34 + i * 34;
        drawHBond(ctx, c, g.oh.mx + 6, g.oh.my + 4, tx, box.ySurf - 2, 1);
      }
    }
    if (u > 1.9) pill(ctx, c, 'mixes with water', gx, gy + 26, { bg: c.good, size: 15, ...(popAt(u, 1.9) || {}) });
    this._rail(ctx, c, [
      { text: 'polar bond', bg: c.accent, at: 0.5 },
      { text: 'hydroxyl', bg: c.s5, at: 1.1 },
      { text: 'alcohol', bg: c.good, at: 1.7 },
    ]);
    if (u > 1.1) leader(ctx, RAIL - 74, CARD.y + 86, g.oh.o.x + 20, g.oh.o.y, c.s5, 0.6);
  }

  // b1: two oxygens on the end carbon, and the hydrogen leaving as an ion
  _acid(ctx, c, t, u) {
    const g = this._skeleton(ctx, c, 'vinegar', { cx: 200, cy: 210, k: 1.25, t });
    const vx = 430, vy = 452;
    drawVial(ctx, c, vx, vy, 62, 92, { sour: Math.min(1, Math.max(0, (u - 1.5) / 0.8)), t });
    const leave = Math.min(1, Math.max(0, (u - 0.8) / 1.1));
    const sx = g.oh.h.x, sy = g.oh.h.y;
    const ex = 506, ey = 288;
    const ix = sx + (ex - sx) * leave, iy = sy + (ey - sy) * leave;
    if (u > 0.8) {
      if (leave < 1) {
        ctx.save();
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(sx, sy); ctx.lineTo(ix, iy);
        ctx.strokeStyle = alpha(c.accent, 0.7);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      drawToken(ctx, c, ix, iy, 11, c.accent, 1);
      pill(ctx, c, 'H+', ix + 30, iy, { bg: c.accent, size: 14 });
    }
    if (u > 2.1) pill(ctx, c, 'sour', vx, vy + 24, { bg: c.s6, size: 15, ...(popAt(u, 2.1) || {}) });
    this._rail(ctx, c, [
      { text: 'two O here', bg: c.s6, at: 0.4 },
      { text: 'carboxyl', bg: c.s5, at: 1.0 },
      { text: 'organic acid', bg: c.good, at: 1.6 },
    ]);
    if (u > 1.0) leader(ctx, RAIL - 74, CARD.y + 86, g.centres[0].x + 16, g.centres[0].y, c.s5, 0.6);
  }

  // b2: the group is the small cluster; the rest is the skeleton
  _what(ctx, c, t, u) {
    const slid = this._slid ? { 1: 0 } : null;
    const g = this._skeleton(ctx, c, 'spirit', { cx: 250, cy: 250, k: 1.4, t, groupAt: slid, dim: true });
    const o = g.atoms[g.os[0]];
    const k = 1 - 0.06 * (1 - Math.min(1, u / 0.6));
    ctx.beginPath();
    ctx.setLineDash([6, 5]);
    ctx.arc(o.x, o.y, 34 * k, 0, Math.PI * 2);
    ctx.strokeStyle = c.s5;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);
    if (u > 0.5) pill(ctx, c, this._slid ? 'still a hydroxyl' : 'hydroxyl', o.x + 104, o.y + 40, { bg: c.s5, size: 15, ...(popAt(u, 0.5) || {}) });
    // a bracket over the carbons: the rest of the molecule
    const cs = g.atoms.filter((a) => a.el === 'C');
    const x0 = Math.min(...cs.map((a) => a.x)) - 12, x1 = Math.max(...cs.map((a) => a.x)) + 12;
    const by = Math.min(...cs.map((a) => a.y)) - 58;
    ctx.beginPath();
    ctx.moveTo(x0, by + 10); ctx.lineTo(x0, by); ctx.lineTo(x1, by); ctx.lineTo(x1, by + 10);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (u > 1.2) pill(ctx, c, 'hydrocarbon skeleton', (x0 + x1) / 2, by - 16, { bg: c.labelMuted, size: 15, ...(popAt(u, 1.2) || {}) });
    if (u > 1.9) {
      pill(ctx, c, 'same job, wherever it sits', 340, 430, { bg: c.accent, size: 15, ...(popAt(u, 1.9) || {}) });
    }
    this._rail(ctx, c, [
      { text: 'functional group', bg: c.s5, at: 0.2 },
      { text: 'the rest: oily', bg: c.labelMuted, at: 1.2 },
    ]);
  }

  // b3: the same groups on a long tail: both still polar, both no longer mixing,
  // and only the acid still sour. Each molecule carries its own reading, so
  // "faintly sour" cannot be read as the long alcohol's too.
  _long(ctx, c, t, u) {
    const lift = Math.min(1, Math.max(0, u / 1.2));
    [['longalc', 150], ['longacid', 360]].forEach(([id, cy], i) => {
      const g = this._skeleton(ctx, c, id, { cx: 200, cy, k: 1, t, hidH: true });
      if (u > 0.5) {
        for (const o of g.centres) {
          ctx.beginPath();
          ctx.arc(o.x, o.y, 26, 0, Math.PI * 2);
          ctx.strokeStyle = c.s5;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
      const gy = cy + 50;
      drawGlass(ctx, c, 540, gy, 116, 100, { level: 0.6, t });
      drawToken(ctx, c, 540, gy - 60 - 26 * (1 - lift), 15, tokenCol(c, id), 1);
      const q = popAt(u, 0.2 + i * 0.2);
      if (q) pill(ctx, c, MOLS[id].row, 200, cy + 56, { bg: c.labelMuted, size: 15, ...q });
      // The indicator word comes from the molecule's own row in GroupKit, not
      // from a shared list: longalc.ind is 'none', longacid.ind is 'faint'.
      const sour = MOLS[id].ind === 'faint';
      const notes = [
        ['still polar', c.s5, 0.9 + i * 0.3],
        [resultLong('ind', MOLS[id].ind), sour ? c.s6 : c.labelMuted, 1.4 + i * 0.3],
        ['no longer mixes', c.bad, 1.9 + i * 0.3],
      ];
      let x = 40;
      for (const [text, bg, at] of notes) {
        const nq = popAt(u, at);
        if (!nq) continue;
        x += pill(ctx, c, text, x, cy + 94, { bg, size: 15, align: 'left', ...nq }).w + 10;
      }
    });
  }

  // b4: the two groups, and the one job each does
  _nails(ctx, c, t, u) {
    // the reel: the highlight runs from the group to each molecule that carries it
    const jobs = [
      { g: 'spirit', at: 120, k: 0.9, word: 'mixes', col: c.good },
      { g: 'glycerol', at: 310, k: 0.6, word: 'mixes', col: c.good },
      { g: 'longacid', at: 530, k: 0.6, word: 'faintly sour', col: c.s6 },
    ];
    jobs.forEach((j, i) => {
      const on = u > 0.5 + i * 0.7;
      const g = this._skeleton(ctx, c, j.g, { cx: j.at, cy: 300, k: j.k, t, hidH: true, dim: !on });
      if (on) {
        for (const o of g.centres) {
          ctx.beginPath();
          ctx.arc(o.x, o.y, 24 * j.k, 0, Math.PI * 2);
          ctx.strokeStyle = c.s5;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
      const q = popAt(u, 0.5 + i * 0.7);
      if (q) pill(ctx, c, j.word, j.at, 380, { bg: j.col, size: 15, ...q });
    });
    // the two group emblems
    this._emblem(ctx, c, 150, 140, 'hydroxyl', 'loves water', u, 0.2);
    this._emblem(ctx, c, 490, 140, 'carboxyl', 'gives an ion', u, 0.9);
    pill(ctx, c, 'a group is portable', 320, 452, { bg: c.accent, size: 16, ...(popAt(u, 2.0) || {}) });
  }

  /** A big O-H (or carboxyl) with its one job under it. */
  _emblem(ctx, c, x, y, name, job, u, at) {
    const g = molGeom(name === 'hydroxyl' ? 'spirit' : 'vinegar', x, y - 34, 0.95, { hidH: false, fit: true });
    const q = popAt(u, at);
    ctx.save();
    if (q) ctx.globalAlpha *= q.alpha;
    this._skeleton(ctx, c, name === 'hydroxyl' ? 'spirit' : 'vinegar', { cx: x, cy: y - 34, k: 0.95, t: 0, geom: g });
    pill(ctx, c, name, x, y + 32, { bg: c.s5, size: 15 });
    pill(ctx, c, job, x, y + 68, { bg: c.labelMuted, size: 14 });
    ctx.restore();
  }
}
