/**
 * GrowTheCellScene (preset: mango-labelled) - blk-l05-01-05-s04 (explain). The
 * three things a cell has to be, one beat each: an inside kept different from the
 * outside, small enough to be fed through its skin, and a two-tailed bilayer to have
 * an inside at all - and then the moong, which grows by making more cells, not bigger
 * ones. One cell is on the bench the whole time, magnified; the radius dial on the
 * card drives how much of it the supply can reach, so the key moment (the core going
 * dark) can be replayed and varied on every beat.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Anatomy  - the inside is different: pH, what is folded in it, ATP charged
 *                against spent. The wall, the acid bag and the power plant named.
 *   1 Small    - the radius dial is live. Past 0.1 mm the lit band stops covering the
 *                cell and the core goes dark, then dead. Finding the last lit radius
 *                is the beat's finding, and it is what the confetti is for.
 *   2 Bilayer  - the wall molecule is live. Two tails make a bag with water in; one
 *                tail makes balls with no inside.
 *   3 Many     - the moong. The big cell's outline stays as a ghost, the same volume
 *                fills with small lit cells, and Grow the seedling counts them up.
 *   4 Takeaway - all three ticks lit, one chip, confetti.
 *
 * Canvas: organelles draining and coins disappearing as the core starves, and cells
 * dividing in, are continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, drawCard, drawWall, drawShelf, leader, mix } from '../shared/StoryKit.js';
import {
  MangoCell, WALLS, CELL_MM, FEED_MM, MANGO_MM, CELL_COUNT, GROW_S,
  U_MAX, mmFromU, uFromMm, mmLabel, starveTo, groupNum, drawCell, drawGreaseBall,
  drawDepthBar, drawWallZoom, drawCluster, rungChip, TAU,
} from './MangoCellKit.js';

const S_ANATOMY = 0, S_SMALL = 1, S_BILAYER = 2, S_MANY = 3, S_TAKEAWAY = 4;

const BEAT_STEP_MAP = [
  [{ idx: S_ANATOMY, dwellMs: null }],
  [{ idx: S_SMALL, dwellMs: null }],
  [{ idx: S_BILAYER, dwellMs: null }],
  [{ idx: S_MANY, dwellMs: null }],
  [{ idx: S_TAKEAWAY, dwellMs: null }],
];

const HERO = { cx: 186, cy: 236, r: 100 };
const COL = { x: 372, w: 288 };
// The rungs are the sizes the lesson names - one root cell, the depth supply reaches,
// a millimetre, a centimetre, a mango - each placed by the dial's own scale, so the card
// cannot drift away from the radius the frame reads out. (Hard-coding the dial positions
// is what put "0.1" on a 0.3 mm cell when CELL_MM moved.)
const LADDER = [CELL_MM, FEED_MM, 1, 10, MANGO_MM].map((mm) => ({ u: Math.round(uFromMm(mm)), label: mmLabel(mm) }));
const MUSTS = ['an inside', 'small enough to feed', 'a bilayer'];
const NO_POP = null;
const DIM_BG = 'var(--sim-bg-surface)';

export class GrowTheCellSceneMangoLabelled extends StoryScene {
  static CONTINUOUS = false;         // the wall rebuild and the seedling run are covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One cell, magnified, with its wall, its acid bag and its power plant named. The radius dial changes how much ' +
    'of it the supply can reach: up to 0.1 millimetres the whole cell is lit, and past that the lit band stays a ' +
    'skin and the core goes dark and then dead. Switching the wall molecule from a phospholipid to soap replaces ' +
    'the bag with solid grease balls that have no inside. The last beat fills the same volume with millions of ' +
    'small cells, each fed through its own skin.';

  static CONTROLS = [
    { type: 'slider', id: 'radius', label: 'Cell radius:', min: 0, max: U_MAX, step: 1, value: 0, suffix: '' },
    { type: 'select', id: 'wall', label: 'Wall molecule:', options: [
      { value: 'phospholipid', label: 'phospholipid: two tails' },
      { value: 'soap', label: 'soap: one tail' },
    ] },
    { type: 'button', id: 'grow', label: 'Grow the seedling', inactiveBg: DIM_BG },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new MangoCell();
    this._u = 0;
    this._n = 1;
    this._growT = 0;
    this._growOn = false;
    this._found = false;
    this._cheered = false;
  }

  enter(stage) {
    // the takeaway beat sits on the largest radius that still works, lit all the way in
    this._u = stage === S_MANY ? U_MAX : stage === S_TAKEAWAY ? Math.round(uFromMm(FEED_MM)) : 0;
    this._n = 1;
    this._growT = 0;
    this._growOn = false;
    this._found = false;
    this._cheered = false;
    this._cell.reset(mmFromU(this._u), 'phospholipid');
    this._applyDial();
  }

  /** The dial drives the model: how deep supply reaches is fixed, so a bigger cell is a darker cell. */
  _applyDial() {
    const m = this._cell;
    m.mm = mmFromU(this._u);
    m.front = 1;                 // the 0.1 mm band is always there; the question is what it covers
    m.t = starveTo(m.mm);
    m.on = false;
  }

  // -- Controls ---------------------------------------------------------------------------

  isControlHidden(id) { return id === 'grow' && this.stage !== S_MANY; }
  isControlDisabled() { return this._cell.moving || this._growOn; }
  getControlValue(id) { return id === 'radius' ? this._u : (id === 'wall' ? this._cell.mol : undefined); }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'radius') {
      this._u = Math.max(0, Math.min(U_MAX, Math.round(Number(value) || 0)));
      this._applyDial();
      if (!this._found && this._cell.lit && this._cell.mm > FEED_MM * 0.55) {
        this._found = true;
        this.celebrate(HERO.cx, HERO.cy - 30, 28);
      }
    } else if (id === 'wall') { this._cell.setMol(value); this._applyDial(); }
    else if (id === 'grow') { this._growOn = true; this._growT = 0; }
    this.requestUiUpdate?.();
  }

  // -- The run -----------------------------------------------------------------------------

  update(d) {
    this._cell.step(d);
    if (this._growOn) {
      this._growT += d;
      const u = Math.min(1, this._growT / GROW_S);
      this._n = Math.round(1 + (CELL_COUNT - 1) * (u * u * (3 - 2 * u)));
      if (u >= 1) { this._growOn = false; this._n = CELL_COUNT; }
    }
  }

  busy() { return this._cell.moving || this._growOn; }

  // -- The frame ----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 664, 402);
    const m = this._cell;
    this._drawHero(ctx, c, t, m);
    this._drawColumn(ctx, c, t, m);
    this._drawMusts(ctx, c, m);
    this._drawHint(ctx, c, t, m);
  }

  _drawHero(ctx, c, t, m) {
    const { cx, cy, r } = HERO;
    pill(ctx, c, `radius ${mmLabel(m.mm)}`, 24, 44, { bg: c.s5, size: 15, align: 'left' });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('one cell, drawn 200x', 356, 44);
    if (this.stage === S_MANY) {
      // the same volume, filled with small cells; the big one stays as a ghost outline
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = mix(c.labelMuted, c.bgDeep, 0.35);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      const frac = (this._n - 1) / (CELL_COUNT - 1);
      drawCluster(ctx, c, cx, cy, r - 4, Math.max(1, Math.round(1 + 63 * frac)), t);
      pill(ctx, c, 'the same volume', cx, cy + r + 26, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (!m.inside) {
      drawGreaseBall(ctx, c, cx, cy, r, m, t);
      pill(ctx, c, 'no inside', cx, cy + r + 26, { bg: c.bad, size: 16 });
      return;
    }
    drawCell(ctx, c, cx, cy, r, m, t);
    if (this.stage === S_BILAYER) return;
    labelPartText(ctx, c, 24, 104, 'skin: 2 layers', 108, 166, c.glass);
    labelPartText(ctx, c, 196, 104, 'inside: pH 7.2', 202, 188, c.water);
    labelPartText(ctx, c, 24, 368, 'acid bag: pH 5', 150, 208, c.s6);
    labelPartText(ctx, c, 196, 368, 'power plant', 222, 266, c.flame);
  }

  _drawColumn(ctx, c, t, m) {
    const x = COL.x, w = COL.w;
    // how it is fed
    drawCard(ctx, c, x, 44, w, 116);
    pill(ctx, c, 'how it is fed', x + 14, 66, { bg: c.labelMuted, size: 14, align: 'left' });
    const fed = m.fedFrac * 100;
    const many = this.stage === S_MANY;
    ctx.fillStyle = m.lit || many ? c.good : m.dead > 0.02 ? c.bad : c.warning;
    ctx.font = font(c, 800, 20, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(many ? 'each one lit' : !m.inside ? 'no inside'
      : m.lit ? 'all of it' : m.dead > 0.02 ? 'a dead core' : 'a dark core', x + 14, 94);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.fillText(many ? `${mmLabel(CELL_MM)} each`
      : !m.inside ? 'no supply in'
      : `fed ${fed < 1 ? fed.toFixed(2) : fed.toFixed(0)}%`, x + w - 14, 94);
    drawDepthBar(ctx, c, x + 14, 140, w - 28, m);

    // the wall
    drawCard(ctx, c, x, 168, w, 100);
    pill(ctx, c, 'the wall', x + 14, 190, { bg: c.labelMuted, size: 14, align: 'left' });
    drawWallZoom(ctx, c, x + 40, 236, 30, m, t);
    const wl = WALLS[m.mol];
    pill(ctx, c, wl.tailTag, x + 86, 212, { bg: c.s1, size: 14, align: 'left' });
    pill(ctx, c, wl.tag, x + 86, 250, { bg: m.inside ? c.good : c.bad, size: 14, align: 'left' });

    // this beat's own card
    drawCard(ctx, c, x, 276, w, 116);
    if (this.stage === S_ANATOMY) this._cardInside(ctx, c, x, w);
    else if (this.stage === S_SMALL) this._cardSmall(ctx, c, x, w, m);
    else if (this.stage === S_BILAYER) this._cardBilayer(ctx, c, x, w, m);
    else if (this.stage === S_MANY) this._cardMany(ctx, c, x, w);
    else this._cardTakeaway(ctx, c, x, w, t);
  }

  _cardInside(ctx, c, x, w) {
    pill(ctx, c, 'inside, against outside', x + 14, 296, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('inside', x + 16, 320);
    ctx.textAlign = 'right';
    ctx.fillText('outside', x + w - 16, 320);
    // "outside" is the apoplast around a plant cell: mildly acid against the cytosol
    // at 7.2, and no ATP of its own, which is why the cell has to make its own.
    const rows = [['pH 7.2', 'about pH 6'], ['folded protein', 'plain water'], ['ATP charged', 'no ATP']];
    ctx.fillStyle = c.label;
    rows.forEach((r, i) => {
      ctx.textAlign = 'left';
      ctx.fillText(r[0], x + 16, 340 + i * 21);
      ctx.textAlign = 'right';
      ctx.fillText(r[1], x + w - 16, 340 + i * 21);
    });
  }

  _cardSmall(ctx, c, x, w, m) {
    pill(ctx, c, 'how big can it be?', x + 14, 296, { bg: c.labelMuted, size: 14, align: 'left' });
    // The rungs are measured and wrapped, so a label that reads "0.05 mm" instead of
    // "0.01" cannot run into its neighbour on a fixed 70 px grid.
    ctx.save();
    ctx.font = font(c, 800, 14);
    let rx = x + 16, ry = 322;
    for (const rung of LADDER) {
      const rw = ctx.measureText(rung.label).width + 30;
      if (rx > x + 16 && rx + rw > x + w - 16) { rx = x + 16; ry += 26; }
      rungChip(ctx, c, rx, ry, rung.label, Math.abs(this._u - rung.u) <= 6, c.accent);
      rx += rw + 8;
    }
    ctx.restore();
    if (m.lit) pill(ctx, c, 'fed through its skin', x + w / 2, 376, { bg: c.good, size: 15 });
    else if (m.dead > 0.02) pill(ctx, c, 'a thin shell, a dead core', x + w / 2, 376, { bg: c.bad, size: 15 });
    else pill(ctx, c, 'the centre is dark', x + w / 2, 376, { bg: c.warning, size: 15 });
  }

  _cardBilayer(ctx, c, x, w, m) {
    pill(ctx, c, 'one tail, or two', x + 14, 296, { bg: c.labelMuted, size: 14, align: 'left' });
    const soap = m.mol === 'soap';
    rungChip(ctx, c, x + 16, 322, 'one tail', soap, c.warning);
    rungChip(ctx, c, x + 118, 322, 'balls, no inside', soap, c.bad);
    rungChip(ctx, c, x + 16, 352, 'two tails', !soap, c.accent);
    rungChip(ctx, c, x + 118, 352, 'a bag, water in', !soap, c.good);
  }

  _cardMany(ctx, c, x, w) {
    pill(ctx, c, 'the moong', x + 14, 296, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.fillStyle = c.good;
    ctx.font = font(c, 800, 24, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${groupNum(this._n)} cell${this._n === 1 ? '' : 's'}`, x + w / 2, 334);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText('more of them, not bigger', x + w / 2, 368);
  }

  _cardTakeaway(ctx, c, x, w, t) {
    pill(ctx, c, 'the whole lesson', x + 14, 296, { bg: c.labelMuted, size: 14, align: 'left' });
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, 'a different inside', x + w / 2, 330, { bg: c.good, size: 16, ...q });
    const q2 = popAt(this.age, 0.7);
    if (q2) pill(ctx, c, 'and it must feed through', x + w / 2, 362, { bg: c.warning, size: 14, ...q2 });
  }

  _drawMusts(ctx, c, m) {
    if (this.stage === S_TAKEAWAY && !this._cheered) {
      this._cheered = true;
      this.celebrate(HERO.cx, HERO.cy - 20, 28);
    }
    let px = 24;
    MUSTS.forEach((name, i) => {
      px += rungChip(ctx, c, px, 440, name, this.stage >= i, c.good, 15, true) + 12;
    });
  }

  _drawHint(ctx, c, t, m) {
    const pulse = { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this.stage === S_SMALL && !this._found) pill(ctx, c, 'turn the radius dial', 340, 472, pulse);
    else if (this.stage === S_SMALL && this._found) pill(ctx, c, 'found: 0.1 mm', 340, 472, { bg: c.good, size: 15 });
    else if (this.stage === S_BILAYER) pill(ctx, c, 'switch the wall to soap', 340, 472, pulse);
    else if (this.stage === S_MANY && this._n < CELL_COUNT) {
      pill(ctx, c, this._growOn ? 'dividing' : 'grow the seedling', 340, 472, pulse);
    }
  }
}

/** A named part: a chip with a dashed leader to the thing it names. */
function labelPartText(ctx, c, x, y, text, tx, ty, col) {
  const r = pill(ctx, c, text, x, y, { bg: col, size: 14, align: 'left' });
  leader(ctx, r.x0 + r.w / 2, y + r.h / 2, tx, ty, col, 0.7);
}
