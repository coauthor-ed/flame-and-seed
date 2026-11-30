/**
 * SoapScene-labelled - blk-l04-03-04-s04 (explain). The observe scene's cut-away
 * redrawn as a diagram: molecules start scattered in the water and ease into a
 * ring with their tails in and their heads out, and then a drop of grease slides
 * into the oily core. Every part the paragraph names gets a label and a leader.
 *
 * Beats (splitSteps() counts 5):
 *   0 Gather   - the molecules come together into a ball with an oily inside and
 *                 a watery outside. Labels: head, tail, oily inside, watery
 *                 outside, and the name of the ball.
 *   1 Grease   - a drop of grease slides into the core and the tails turn into
 *                 it. Labels: the grease is the inside, the heads stay out, the
 *                 drop now has a watery coat, and the water carries it.
 *   2 The soap - one molecule, drawn large: a charged end and an oily end beside
 *                 the sodium it took, with the two pulls drawn as arrows.
 *   3 The rule - the whole picture with the rule on it: tails in, heads out,
 *                 oily in and watery out. That is how soap carries oil away.
 *   4 Book V   - the same two loves with two tails does the same thing, and the
 *                 result is not a ball. It is a wall.
 *
 * Canvas: the molecules ease into place and the grease drop slides in, so the
 * arrangement can be replayed on demand. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, drawWall, drawShelf, mix, alpha, darken, lighten, rr, outBack } from '../shared/StoryKit.js';
import {
  Gather, drawCutaway, drawCore, drawGrease, drawSoapMol, drawBottle, arrow, tick, tailCol, TAIL_W,
} from './SoapKit.js';

const S_GATHER = 0, S_GREASE = 1, S_MOLECULE = 2, S_RULE = 3, S_WALL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_GATHER, dwellMs: null }],
  [{ idx: S_GREASE, dwellMs: null }],
  [{ idx: S_MOLECULE, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_WALL, dwellMs: null }],
];

const DISC = { x: 196, y: 224, r: 128 };
const RING_R = 68;
const N = 12;
const CX = 352;                    // the label column's left edge
const SHELF_Y = 408;
const MOL_S = 4.6;                 // the one big molecule's magnification
const SPREAD = 44;                 // label rows are this far apart

export class SoapSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy() - a gather and a slide
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A magnified disc of water with soap molecules in it. The molecules gather with their oily tails together in the ' +
    'middle and their charged heads facing the water: a micelle, an oily inside under a watery outside. A drop of ' +
    'grease slides into the core and the tails turn into it, so the drop now has a charged, water-loving skin and the ' +
    'water can carry it away. One molecule drawn large shows the two ends and the sodium beside the charged head. ' +
    'The charged heads push each other apart, and two tails drawn side by side are squeezed together by the water. ' +
    'The rule is tails in, heads out. Later, a molecule with two tails does the same thing, and makes a wall ' +
    'instead of a ball.';

  static CONTROLS = [
    { type: 'button', id: 'gather', label: 'Gather them again' },
    { type: 'button', id: 'grease', label: 'Slide in the grease' },
  ];

  constructor(container, config) {
    super(container, config);
    this._g = new Gather(N, 21);
    this._greaseU = 0;
    this._slide = -1;
    this._cheered = false;
  }

  enter(stage) {
    this._g.reset();
    this._greaseU = stage === S_GREASE || stage === S_RULE ? 1 : 0;
    this._slide = -1;
    this._cheered = false;
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_GATHER) return id === 'grease';
    if (this.stage === S_GREASE) return id === 'gather';
    if (this.stage === S_RULE) return id === 'grease';
    return true;
  }

  isControlDisabled() { return this._g.forming || this._slide >= 0; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'gather') { this._g.reset(); this._greaseU = 0; this._slide = -1; }
    else if (id === 'grease') { this._slide = 0; this._greaseU = 0; }
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------------

  update(d) {
    this._g.step(d, 2.6);
    if (this._slide >= 0) {
      this._slide += d;
      this._greaseU = Math.min(1, this._slide / 1.5);
      if (this._slide > 1.5) this._slide = -1;
    }
    if (!this._cheered && !this._g.forming && !this.isControlDisabled() && this.age > 3.2) {
      this._cheered = true;
      this.celebrate(DISC.x, DISC.y, 30);
    }
  }

  busy() { return this._g.forming || this._slide >= 0; }

  // -- Draw ------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const bench = this.stage === S_GATHER || this.stage === S_GREASE || this.stage === S_RULE;
    if (bench) {
      drawShelf(ctx, c, 8, 672, SHELF_Y);
      drawBottle(ctx, c, 574, SHELF_Y, 0.9, { face: true, mood: this._greaseU > 0 ? 'happy' : 'ok' });
      pill(ctx, c, 'the soap', 574, SHELF_Y + 20, { bg: c.s1, size: 14 });
    }
    if (this.stage === S_MOLECULE) this._moleculeBeat(ctx, c, t);
    else if (this.stage === S_WALL) this._wall(ctx, c, t);
    else this._disc(ctx, c, t);
    if (this.stage === S_GATHER) this._gatherChips(ctx, c, t);
    if (this.stage === S_GREASE) this._greaseChips(ctx, c, t);
    if (this.stage === S_RULE) this._ruleChips(ctx, c, t);
  }

  /** The magnifier, and whatever is inside it on this beat. */
  _disc(ctx, c, t) {
    drawCutaway(ctx, c, DISC, { kind: 'real', cx: DISC.x, cy: DISC.y, k: 1, dots: WATER_DOTS, mol: [], surf: null, t });
    const g = this._g;
    ctx.save();
    ctx.beginPath();
    ctx.arc(DISC.x, DISC.y, DISC.r - 3, 0, Math.PI * 2);
    ctx.clip();
    if (g.u > 0.5) drawCore(ctx, c, DISC.x, DISC.y, 5 + 24 * Math.min(1, (g.u - 0.5) / 0.5));
    if (this._greaseU > 0) {
      const u = outBack(this._greaseU);
      drawGrease(ctx, c, DISC.x - 150 + 150 * u, DISC.y, 29, t, this._greaseU > 0.9 ? 'happy' : 'worry');
    }
    for (let i = 0; i < N; i++) {
      const p = g.at(i, DISC.x, DISC.y, RING_R, t);
      drawSoapMol(ctx, c, p.x, p.y, p.a, 'real', 1.5, { alpha: Math.min(1, g.u * 2.2) });
    }
    ctx.restore();
    pill(ctx, c, 'cut-away', DISC.x - DISC.r + 44, DISC.y - DISC.r + 10, { bg: c.glass, size: 14 });
  }

  /** A row of chips with a dashed leader to the thing each one names. */
  _rows(ctx, c, t, rows) {
    for (const r of rows) {
      const p = popAt(this.age, r.at);
      if (!p) continue;
      const box = pill(ctx, c, r.chip, CX, r.i * SPREAD + 84, { bg: r.bg, size: 15, align: 'left', ...p });
      leader(ctx, box.x0 + 10, r.i * SPREAD + 84, r.to.x, r.to.y, alpha(c.label, 0.45), 0.9);
    }
  }

  _gatherChips(ctx, c, t) {
    this._rows(ctx, c, t, [
      { at: 1.0, i: 0, chip: 'head: loves water', bg: c.s1, to: { x: DISC.x - 44, y: DISC.y - 66 } },
      { at: 1.5, i: 1, chip: 'tail: loves oil', bg: c.s2, to: { x: DISC.x - 22, y: DISC.y - 10 } },
      { at: 2.1, i: 2, chip: 'oily inside', bg: c.s8, to: { x: DISC.x + 2, y: DISC.y + 2 } },
      { at: 2.7, i: 3, chip: 'watery outside', bg: c.s7, to: { x: DISC.x + 74, y: DISC.y - 34 } },
    ]);
    const q = popAt(this.age, 3.2);
    if (q) pill(ctx, c, 'a micelle', DISC.x, DISC.y + DISC.r + 34, { bg: c.good, size: 20, display: true, ...q });
  }

  _greaseChips(ctx, c, t) {
    this._rows(ctx, c, t, [
      { at: 0.6, i: 0, chip: 'grease: the inside', bg: c.s2, to: { x: DISC.x + 2, y: DISC.y + 2 } },
      { at: 1.2, i: 1, chip: 'the tails turn in', bg: c.s8, to: { x: DISC.x - 34, y: DISC.y - 18 } },
      { at: 1.9, i: 2, chip: 'the heads stay out', bg: c.s1, to: { x: DISC.x + 56, y: DISC.y - 50 } },
      { at: 2.6, i: 3, chip: 'a watery coat', bg: c.s7, to: { x: DISC.x + 66, y: DISC.y + 44 } },
    ]);
    const q = popAt(this.age, 3.1);
    if (q) pill(ctx, c, 'the water carries it', DISC.x, DISC.y + DISC.r + 34, { bg: c.good, size: 17, ...q });
  }

  _ruleChips(ctx, c, t) {
    pill(ctx, c, 'a micelle', CX + 62, 84, { bg: c.good, size: 20, display: true });
    this._rows(ctx, c, t, [
      { at: 0.4, i: 1, chip: 'tails in', bg: c.s8, to: { x: DISC.x - 4, y: DISC.y + 2 } },
      { at: 0.9, i: 2, chip: 'heads out', bg: c.s1, to: { x: DISC.x + 56, y: DISC.y - 50 } },
      { at: 1.4, i: 3, chip: 'oily in, watery out', bg: c.s7, to: { x: DISC.x + 40, y: DISC.y + 60 } },
    ]);
    const q = popAt(this.age, 2.0);
    if (q) pill(ctx, c, 'soap carries oil away', DISC.x, DISC.y + DISC.r + 34, { bg: c.good, size: 18, ...q });
    const q2 = popAt(this.age, 2.4);
    if (q2) pill(ctx, c, 'show it again', CX + 92, 84 + 4 * SPREAD, { bg: c.accent, size: 15, ...q2 });
  }

  /** Beat 2: one molecule, drawn large, with the two pulls on it. */
  _moleculeBeat(ctx, c, t) {
    const bob = Math.sin(t * 1.5) * 3;
    const my = 264 + bob;
    rr(ctx, 50, 151, 584, 226, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, 48, 148, 584, 226, 12);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'a salt of a fatty acid', 340, 96, { bg: c.accent, size: 20, display: true });
    pill(ctx, c, 'one charged end, one oily end', 340, 130, { bg: c.labelMuted, size: 16 });
    drawSoapMol(ctx, c, 340, my, 0, 'real', MOL_S, { face: true });
    // the sodium the head took, out of the soap-maker's pot
    ctx.beginPath();
    ctx.arc(106, my + 46, 15, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.waste, c.labelMuted, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(101, my + 41, 5, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.label, 0.5);
    ctx.fill();
    pill(ctx, c, 'sodium', 106, my + 76, { bg: c.labelMuted, size: 14 });
    leader(ctx, 122, my + 46, 176, my + 4, alpha(c.label, 0.45), 0.9);
    // the two pulls. The heads are charged, so water crowds them and they shove
    // each other apart: the cyan arrows fan outward, away from the head. The
    // tails are the opposite, and a single tail on its own has nothing to be
    // squeezed against, so a second tail is drawn alongside it and the orange
    // arrows run inward, toward each other, closing the gap between the two.
    for (let i = 0; i < 3; i++) {
      const y = my - 36 + i * 34;
      arrow(ctx, 228, y, 160, y, alpha(c.s1, 0.95), 2.5);
    }
    this._tailPair(ctx, c, my);
    pill(ctx, c, 'water pulls water: the heads push apart', 300, 410, { bg: c.s1, size: 15 });
    pill(ctx, c, 'the water squeezes the tails together', 300, 448, { bg: c.s8, size: 15 });
    const q = popAt(this.age, 1.2);
    if (q) {
      const p = pill(ctx, c, 'two loves', 340, 488, { bg: c.good, size: 21, display: true, ...q });
      tick(ctx, p.x0 - 20, 488, 9, c.good);
    }
  }

  /**
   * The tail side of the beat. One tail alone has nothing to be squeezed
   * against, so a second tail is drawn alongside it and the two orange arrows
   * run inward, tip to tip across the gap. That is the opposite of the head
   * arrows next door, which fan outward.
   */
  _tailPair(ctx, c, my) {
    const topY = my - 38, botY = my + 38;
    // the second tail: the same rod, width and colour the molecule's own tail
    // wears at this magnification, so it reads as the same part of a molecule
    for (const y of [topY, botY]) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(452, y);
      ctx.lineTo(608, y);
      ctx.strokeStyle = darken(tailCol(c), 0.32);
      ctx.lineWidth = TAIL_W * MOL_S + 2.5;
      ctx.stroke();
      ctx.strokeStyle = tailCol(c);
      ctx.lineWidth = TAIL_W * MOL_S;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(462, y);
      ctx.lineTo(598, y);
      ctx.strokeStyle = alpha(lighten(tailCol(c), 0.35), 0.9);
      ctx.lineWidth = Math.max(1.5, 2.2 * MOL_S);
      ctx.stroke();
      ctx.restore();
    }
    // the squeeze: inward, toward each other, closing the gap between the two
    for (const x of [500, 566]) {
      arrow(ctx, x, my - 18, x, my + 18, alpha(c.s8, 0.95), 2.5);
      arrow(ctx, x, my + 18, x, my - 18, alpha(c.s8, 0.95), 2.5);
    }
  }

  /** Beat 4: the same two loves, twice over, and a wall instead of a ball. */
  _wall(ctx, c, t) {
    const a = this.age;
    const p = popAt(a, 0.3);
    ctx.save();
    if (p) ctx.globalAlpha = p.alpha;
    // Two rows of Book V molecules, heads out to the water on both sides and
    // the two tails meeting in the middle: the ball's inside, pulled flat.
    for (let row = 0; row < 2; row++) {
      const y = 158 + row * 50;
      const ang = row ? -Math.PI / 2 + 0.1 : Math.PI / 2 - 0.1;
      for (let i = 0; i < 11; i++) {
        const x = 112 + i * 46 + (row ? 23 : 0);
        const wob = Math.sin(t * 1.3 + i * 1.7 + row) * 2;
        drawSoapMol(ctx, c, x, y + wob, ang, 'wall', 1.2);
      }
    }
    // the ball this one would have made, small and faded, on the left
    ctx.save();
    ctx.globalAlpha *= p ? p.alpha * 0.55 : 0.55;
    for (let i = 0; i < 7; i++) {
      const a2 = (i / 7) * Math.PI * 2 + t * 0.2;
      drawSoapMol(ctx, c, 126 + Math.cos(a2) * 40, 372 + Math.sin(a2) * 40, a2 + Math.PI, 'real', 0.85);
    }
    ctx.restore();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = alpha(c.accent, 0.8);
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 8]);
    ctx.beginPath();
    ctx.moveTo(78, 183);
    ctx.lineTo(648, 183);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    pill(ctx, c, 'water above', 96, 112, { bg: c.water, size: 14 });
    pill(ctx, c, 'water below', 96, 256, { bg: c.water, size: 14 });
    pill(ctx, c, 'one ball', 126, 438, { bg: c.labelMuted, size: 15, ...(popAt(a, 0.6) || {}) });
    arrow(ctx, 208, 372, 262, 372, alpha(c.accent, 0.9), 3);
    pill(ctx, c, 'a wall, not a ball', 448, 314, { bg: c.accent, size: 20, display: true, ...(popAt(a, 1.0) || {}) });
    pill(ctx, c, 'two tails, one head each', 448, 354, { bg: c.s8, size: 15, ...(popAt(a, 1.4) || {}) });
    pill(ctx, c, 'a thin oily layer between', 448, 394, { bg: c.s2, size: 15, ...(popAt(a, 1.8) || {}) });
    pill(ctx, c, 'two watery faces', 448, 434, { bg: c.s1, size: 15, ...(popAt(a, 2.2) || {}) });
    pill(ctx, c, 'that comes later', 448, 474, { bg: c.labelMuted, size: 15, ...(popAt(a, 2.6) || {}) });
  }
}

/** The water in the disc: a fixed scatter, so the diagram never re-seeds. */
const WATER_DOTS = (() => {
  const out = [];
  let seed = 5;
  const rnd = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 64; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (DISC.r - 14);
    out.push({ x: DISC.x + Math.cos(a) * r, y: DISC.y + Math.sin(a) * r, r: 2.4 + rnd() * 1.4 });
  }
  return out;
})();
