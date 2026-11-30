/**
 * GriffithScene-labelled - blk-l06-01-01-s04 (explain). Griffith's result, told
 * one part at a time: the three single injections, then the mixture and what came
 * out of the blood, then the something that passed, then the thirteen years
 * nobody knew, and what the lesson takes away.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Three   - live smooth: the mouse dies. Live rough: it lives. Heat-killed
 *               smooth: it lives; the dead cannot infect.
 *   1 Mixture - the mixture kills it, the blood grows smooth coated live bacteria,
 *               and they stay smooth in every generation after.
 *   2 Passing - a dead cell, a live rough cell, and the something that passes from
 *               one to the other and puts a coat on it.
 *   3 Waiting - 1928 to 1941: Griffith never found out what it was.
 *   4 Take    - a dead cell's instructions pass into a living cell, the change is
 *               inherited, and in 1928 nobody knew which molecule it was.
 *
 * Canvas: the mice breathe and tip over, the colonies grow across three plates of
 * successive generations, and the principle drifts from a dead cell into a rough
 * one. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawTile } from '../shared/LabKit.js';
import {
  W, H, font, rr, pill, popAt, leader, alpha, mix, darken, lighten, drawWall, drawShelf, drawCard,
  drawMouse, drawBacterium, drawSyringe, drawDish, drawPlate, drawPrinciple, drawTimeline,
  deadColour, deadChip, strainColour, plateSites, KILL_C, SMOOTH, ROUGH,
} from './GriffithKit.js';

const B_THREE = 0, B_MIX = 1, B_PASS = 2, B_WAIT = 3, B_TAKE = 4;
const BEAT_STEP_MAP = [
  [{ idx: B_THREE, dwellMs: null }],
  [{ idx: B_MIX, dwellMs: null }],
  [{ idx: B_PASS, dwellMs: null }],
  [{ idx: B_WAIT, dwellMs: null }],
  [{ idx: B_TAKE, dwellMs: null }],
];
const DUR = [1.4, 5.4, 4.4, 1.6, 2.2];

const COL = [105, 320, 535];
const FIRST = [
  { tag: 'live smooth', cells: [{ dx: -0.3, dy: 0.1, r: 11, kind: SMOOTH }, { dx: 0.3, dy: -0.1, r: 11, kind: SMOOTH }], kills: true },
  { tag: 'live rough', cells: [{ dx: -0.3, dy: 0.1, r: 11, kind: ROUGH, coat: 0 }, { dx: 0.3, dy: -0.1, r: 11, kind: ROUGH, coat: 0 }], kills: false },
  { tag: 'heat-killed smooth', cells: [{ dx: -0.3, dy: 0.1, r: 11, kind: SMOOTH, dead: true }, { dx: 0.3, dy: -0.1, r: 11, kind: SMOOTH, dead: true }], kills: false },
];
const BENCH = 410;
const MIX = {
  tag: 'the mixture',
  cells: [
    { dx: -0.32, dy: 0.14, r: 10, kind: SMOOTH, dead: true },
    { dx: 0.02, dy: -0.14, r: 10, kind: SMOOTH, dead: true },
    { dx: 0.32, dy: 0.12, r: 10, kind: ROUGH, coat: 0 },
    { dx: -0.02, dy: 0.36, r: 10, kind: ROUGH, coat: 0 },
  ],
  kills: true,
};
const FIELD = { x: 270, y: 250, r: 150 };
const SITES = plateSites(5, 7);

export class GriffithSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The result of Griffith\'s experiment, one part at a time. Live smooth bacteria kill the mouse, live rough ' +
    'bacteria and heat-killed smooth bacteria leave it alive, and the dead ones cannot infect. The mixture of ' +
    'heat-killed smooth and live rough kills it, and the blood grows smooth coated bacteria that stay smooth in ' +
    'later generations. Something passed from the dead cells into the live rough ones and put a coat on them. ' +
    'Griffith died in 1941 without knowing what it was.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Watch it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._seq = 0;
    this._fired = false;
  }

  enter(stage) {
    this._seq = 0;
    this._fired = false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._seq = 0;
      this._fired = false;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._seq = Math.min(DUR[this.stage], this._seq + d);
    if (this.stage === B_PASS && !this._fired && this._seq > 2.6) {
      this._fired = true;
      this.celebrate(FIELD.x + 96, FIELD.y + 66, 28);
    }
  }

  busy() { return this._seq < DUR[this.stage]; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === B_WAIT) this._drawWait(ctx, c, t);
    else if (this.stage === B_TAKE) this._drawTake(ctx, c, t);
    else {
      drawShelf(ctx, c, 10, 670, BENCH);
      if (this.stage === B_THREE) this._drawThree(ctx, c, t);
      else if (this.stage === B_MIX) this._drawMix(ctx, c, t);
      else this._drawPass(ctx, c, t);
    }
  }

  // -- beat 0: the three single injections --------------------------------------------
  _drawThree(ctx, c, t) {
    FIRST.forEach((f, i) => {
      const x = COL[i];
      const p = popAt(this._seq, 0.2 + i * 0.35);
      if (!p) return;
      ctx.save();
      ctx.globalAlpha *= p.alpha;
      pill(ctx, c, f.tag, x, 66, {
        bg: i === 0 ? strainColour(c, SMOOTH) : i === 1 ? strainColour(c, ROUGH) : deadChip(c), size: 15, ...p,
      });
      drawDish(ctx, c, x, 150, 30, { cells: f.cells, t });
      drawSyringe(ctx, c, x + 42, 326, 2.54, {
        s: 0.7,
        load: i === 1 ? strainColour(c, ROUGH) : i === 0 ? strainColour(c, SMOOTH) : mix(strainColour(c, ROUGH), deadColour(c), 0.5),
      });
      drawTile(ctx, c, x, BENCH, 128);
      drawMouse(ctx, c, x, 404, 0.62, { t, dead: f.kills });
      pill(ctx, c, f.kills ? 'mouse dies' : 'mouse lives', x, 442, { bg: f.kills ? c.bad : c.good, size: 15, ...p });
      if (i === 2) pill(ctx, c, 'the dead cannot infect', x, 476, { bg: c.labelMuted, size: 14, ...p });
      ctx.restore();
    });
  }

  // -- beat 1: the mixture, the plate, three generations --------------------------------
  _drawMix(ctx, c, t) {
    const s = this._seq;
    const p = popAt(s, 0.1);
    if (p) {
      pill(ctx, c, MIX.tag, 170, 66, { bg: c.accent, size: 15, ...p });
      drawDish(ctx, c, 170, 150, 32, { cells: MIX.cells, t });
    }
    drawSyringe(ctx, c, 218, 250, 2.54, { s: 0.8, load: mix(strainColour(c, ROUGH), deadColour(c), 0.5) });
    drawTile(ctx, c, 170, BENCH, 176);
    drawMouse(ctx, c, 170, 404, 0.86, { t, dead: s > 1.1 });
    if (s > 1.4) {
      const q = popAt(s, 1.4);
      if (q) pill(ctx, c, 'mouse dies', 170, 442, { bg: c.bad, size: 15, ...q });
    }
    // the blood plate, then three generations of the same colony
    drawCard(ctx, c, 340, 44, 328, 416);
    pill(ctx, c, 'grows from the blood', 354, 68, { bg: c.labelMuted, size: 14, align: 'left' });
    const g = Math.max(0, Math.min(1, (s - 1.5) / 1.9));
    drawPlate(ctx, c, 504, 196, 142, 52, { sites: SITES, colonies: grow(SITES, g, SMOOTH) });
    if (g > 0.9) {
      const q = popAt(s, 3.4);
      if (q) pill(ctx, c, 'smooth, coated, live', 504, 276, { bg: strainColour(c, SMOOTH), size: 15, ...q });
    }
    [400, 504, 608].forEach((x, i) => {
      const gg = Math.max(0, Math.min(1, (s - (3.6 + i * 0.45)) / 0.8));
      if (gg <= 0) return;
      const q = popAt(s, 3.6 + i * 0.45);
      drawPlate(ctx, c, x, 344, 56, 20, { sites: SITES, colonies: grow(SITES, gg, SMOOTH) });
      pill(ctx, c, `gen ${i + 1}`, x, 386, { bg: c.labelMuted, size: 14, ...(q || {}) });
    });
    const last = Math.max(0, Math.min(1, (s - 4.5) / 0.7));
    if (last > 0) {
      const q = popAt(s, 4.5);
      pill(ctx, c, 'still smooth', 504, 424, { bg: c.good, size: 15, alpha: last, ...(q || {}) });
    }
  }

  // -- beat 2: the something passes -----------------------------------------------------
  _drawPass(ctx, c, t) {
    const s = this._seq;
    const { x, y, r } = FIELD;
    drawShelf(ctx, c, 10, 670, BENCH);
    drawTile(ctx, c, 60, BENCH, 104);
    drawMouse(ctx, c, 60, 404, 0.45, { t, dead: true });
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y + 8, r + 10, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.wood, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r + 10, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.wood, 0.12);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.09);
    ctx.fill();
    ctx.restore();
    const dx = x - 52, dy = y - 60;
    const rx = x + 62, ry = y + 70;
    drawBacterium(ctx, c, dx, dy, 30, SMOOTH, t, { dead: true });
    drawBacterium(ctx, c, rx, ry, 28, ROUGH, t, { coat: Math.max(0, Math.min(1, (s - 1.7) / 1.1)), ph: 2 });
    // the principle drifts from the dead cell into the rough one
    const k = Math.max(0, Math.min(1, (s - 0.5) / 1.4));
    const px = dx + (rx - dx) * k;
    const py = dy + (ry - dy) * k + Math.sin(t * 3) * 3;
    drawPrinciple(ctx, c, px, py, 2.6, 'heatproof', t);
    pill(ctx, c, 'heat-killed smooth', 24, 50, { bg: deadChip(c), size: 15, align: 'left', ...(popAt(s, 0) || {}) });
    leader(ctx, 110, 64, dx - 26, dy - 18, alpha(c.labelMuted, 0.85));
    pill(ctx, c, 'the transforming principle', 340, 50, { bg: c.accent, size: 15, ...(popAt(s, 0.6) || {}) });
    leader(ctx, 340, 64, px, py - 34, alpha(c.labelMuted, 0.85));
    pill(ctx, c, 'live rough', 420, 470, { bg: strainColour(c, ROUGH), size: 15, align: 'right', ...(popAt(s, 0.3) || {}) });
    leader(ctx, 381, 456, rx + 20, ry + 32, alpha(c.labelMuted, 0.85));
    pill(ctx, c, `survives ${KILL_C} \u00b0C`, 180, 470, { bg: c.s5, size: 15, ...(popAt(s, 1.1) || {}) });
    if (s > 2.6) {
      pill(ctx, c, 'now coated', 240, 372, { bg: strainColour(c, SMOOTH), size: 15, ...popAt(s, 2.6) });
      leader(ctx, 293, 368, rx - 30, ry + 22, alpha(c.labelMuted, 0.85));
    }
    // the claim list on the right
    drawCard(ctx, c, 448, 96, 220, 234);
    pill(ctx, c, 'the something', 558, 120, { bg: c.labelMuted, size: 14, ...(popAt(s, 0.5) || {}) });
    [['a molecule', c.accent, 0.9], ['no enzymes left', c.labelMuted, 1.6],
      ['transformation', c.s5, 2.3]].forEach((r, i) => {
      const q = popAt(s, r[2]);
      if (q) pill(ctx, c, r[0], 558, 172 + i * 54, { bg: r[1], size: 15, ...q });
    });
  }

  // -- beat 3: 1928 to 1941 -------------------------------------------------------------
  _drawWait(ctx, c, t) {
    drawCard(ctx, c, 48, 48, 250, 194);
    const p1 = popAt(this._seq, 0.2);
    if (p1) {
      pill(ctx, c, 'in 1928', 173, 72, { bg: c.accent, size: 14, ...p1 });
      drawPlate(ctx, c, 173, 142, 92, 34, { sites: SITES, colonies: grow(SITES, 1, SMOOTH) });
      pill(ctx, c, 'and nobody knew why', 173, 212, { bg: c.accent, size: 15, ...p1 });
    }
    drawCard(ctx, c, 382, 48, 250, 194);
    const p2 = popAt(this._seq, 0.7);
    if (p2) {
      pill(ctx, c, 'in 1941', 507, 72, { bg: c.warning, size: 14, ...p2 });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 54, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 507, 146);
      pill(ctx, c, 'still not knowing', 507, 212, { bg: c.warning, size: 15, ...p2 });
    }
    drawTimeline(ctx, c, 120, 560, 296, {
      marks: [{ k: 0, label: '1928', col: c.accent }, { k: 1, label: '1941', col: c.warning }],
      mid: '13 years',
    });
    const p3 = popAt(this._seq, 1.1);
    if (p3) {
      drawCard(ctx, c, 200, 372, 280, 128);
      drawPrinciple(ctx, c, 280, 424, 1.9, 'heatproof', t);
      pill(ctx, c, 'the DNA you know', 402, 424, { bg: c.s5, size: 15, ...p3 });
    }
  }

  // -- beat 4: what the lesson takes away -------------------------------------------------
  _drawTake(ctx, c, t) {
    drawShelf(ctx, c, 10, 670, 474);
    pill(ctx, c, 'grows from the blood', 340, 66, { bg: c.labelMuted, size: 14, ...(popAt(this._seq, 0) || {}) });
    const g = Math.max(0, Math.min(1, this._seq / 1.1));
    drawPlate(ctx, c, 340, 186, 168, 60, { sites: SITES, colonies: grow(SITES, g, SMOOTH) });
    if (g > 0.9) {
      const q = popAt(this._seq, 0.9);
      pill(ctx, c, 'smooth, and still smooth', 340, 278, { bg: strainColour(c, SMOOTH), size: 15, ...q });
    }
    [['a recipe passes from the dead', c.accent, 0.5, 352],
      ['the change is inherited', c.good, 0.9, 396],
      ['in 1928 nobody knew which', c.warning, 1.3, 440]].forEach((r) => {
      const q = popAt(this._seq, r[2]);
      if (q) pill(ctx, c, r[0], 340, r[3], { bg: r[1], size: 15, ...q });
    });
    drawTile(ctx, c, 96, 474, 96);
    drawTile(ctx, c, 588, 474, 96);
    drawMouse(ctx, c, 96, 472, 0.42, { t, dead: true });
    drawMouse(ctx, c, 588, 472, 0.42, { t, dead: false });
  }
}

/** Colony growth 0..1 across a fixed set of sites. */
function grow(sites, g, kind) {
  const out = {};
  sites.forEach((s, i) => { out[i] = { kind, g: Math.max(0, Math.min(1, g * 1.3 - i * 0.08)) }; });
  return out;
}
