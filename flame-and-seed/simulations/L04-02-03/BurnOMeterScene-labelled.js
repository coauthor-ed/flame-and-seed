/**
 * BurnOMeterScene (preset: labelled) - blk-l04-02-03-s04 (explain). The
 * scoreboard explains the three numbers: wax 46, charcoal 33, sugar 16 kilojoules
 * per gram; a hydrocarbon's carbon sits low and falls six or eight points;
 * charcoal falls four; sugar is already half burnt; the long fall is what a fuel
 * is; hydrocarbons are oily because they have no charged sides; fat is twice sugar.
 *
 * Beats (eight paragraphs, splitSteps() counts 8):
 *   0 Numbers  - wax 46, charcoal 33, sugar 16 kJ per gram, as three bars.
 *   1 Ladder   - a hydrocarbon's carbon sits low, methane lowest; after burning
 *                every carbon is carbon dioxide at +4: a fall of six or eight.
 *   2 Charcoal - charcoal's carbons start at 0: a fall of four, less than wax.
 *   3 Sugar    - sugar's carbons already carry oxygens: score 0, and the oxygens
 *                are dead weight in the gram.
 *   4 Fuel     - a long fall by joining oxygen is a fuel; the fall, fuel by fuel.
 *   5 Oily     - carbon and hydrogen differ in pull by only a fraction: no charged
 *                sides, so oil floats on dal.
 *   6 Nails    - a fuel is carbon with a long way to fall.
 *   7 Fat      - fat is mostly hydrocarbon chain, sugar half oxygen: 2x per gram.
 *
 * The scoreboard on the right is the live control: pick any fuel and its fall
 * plays again. Canvas: the falling carbon and the pouring oil are motion; the
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawWall, drawShelf, drawFlame, font, mix, alpha, darken, lighten, rr, ellipse,
} from '../shared/StoryKit.js';
import { drawEnergyBars } from '../shared/HillKit.js';
import { drawMolecule, MOLECULES } from '../shared/TugKit.js';
import {
  FUELS, fuelById, fallOf, scoreText, fuelCol, drawLadder, drawRowBar, drawOilOnDal, drawPile,
  drawChargedWater, drawCardBox, charCol, drawSpoon, pop, kjText, SCORE_TOP,
} from './BurnOKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
  [{ idx: 7, dwellMs: null }],
];
const S_NUMBERS = 0, S_LADDER = 1, S_CHARCOAL = 2, S_SUGAR = 3, S_FUEL = 4, S_OILY = 5, S_NAILS = 6, S_FAT = 7;
const BEAT_FUEL = { 0: 'wax', 1: 'methane', 2: 'charcoal', 3: 'sugar', 4: 'wax', 5: 'wax', 6: 'methane', 7: 'wax' };
const FALL_S = 1.7;

const PANEL = { x: 342, y: 30, w: 322, h: 474 };
const LAD = { x0: 380, x1: 636, y: 112, h: 14 };
const CHART = { x: 356, y: 218, w: 294, full: 8.2 };

/** Fat, for the last beat only: a long chain, almost no oxygen. */
const FAT = { id: 'fat', label: 'fat', kj: 37.0, score: -1.57, cFrac: 0.762, oFrac: 0.112 };

export class BurnOMeterSceneLabelled extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTINUOUS = false;   // comes to rest: see busy()
  static ARIA_LABEL =
    'Why wax beats charcoal and sugar. Wax gives about 46 kilojoules per gram, charcoal about 33, sugar about 16. ' +
    'On the scoreboard a hydrocarbon\'s carbon sits low, around minus 2, and methane at minus 4, while after burning ' +
    'every carbon is in carbon dioxide at plus 4: a fall of six or eight points. Charcoal\'s carbons start at 0, a fall ' +
    'of four. Sugar\'s carbons already carry oxygens, so they also average 0, and those oxygens are dead weight in the ' +
    'gram. A long fall by joining oxygen is what a fuel is. Hydrocarbons are oily because carbon and hydrogen differ in ' +
    'pull by only a fraction, too little to give them charged sides for water to grip, so all that is left is the ' +
    'lopsidedness of a dispersion force. Fat, mostly hydrocarbon chain, holds about twice the energy per gram that sugar ' +
    'does, and carries 11% oxygen against sugar\'s 51%.';

  static CONTROLS = [
    {
      type: 'select', id: 'fuel', label: 'Fall:', options: FUELS.map((f) => ({ value: f.id, label: f.label })),
    },
  ];

  constructor(container, config) {
    super(container, config);
    this._id = 'wax';
    this._fallAge = 0;
    this._colAged = -1;
  }

  enter(stage) {
    this._id = BEAT_FUEL[stage] ?? 'wax';
    this._fallAge = 0;
    this._colAged = -1;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return false; }
  getControlValue(id) { return id === 'fuel' ? this._id : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id !== 'fuel' || !FUELS.some((f) => f.id === value)) return;
    this._id = value;
    this._fallAge = 0;
    this.requestUiUpdate?.();
  }

  update(d) { if (this._fallAge < FALL_S) this._fallAge += d; }

  busy() { return this._fallAge < FALL_S; }

  _f() { return fuelById(this._id); }

  /** 0..1: how far the carbon has dropped to carbon dioxide. */
  get _u() { return Math.max(0, Math.min(1, this._fallAge / FALL_S)); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._bench(ctx, c, t);
    drawShelf(ctx, c, 16, 664, 300);
    this._scoreboard(ctx, c, t);
  }

  // -- the persistent scoreboard on the right -------------------------------------

  _scoreboard(ctx, c, t) {
    const f = this._f();
    drawCardBox(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    const u = this._u;
    pill(ctx, c, f.label, 356, 48, { bg: fuelCol(c, f), size: 15, align: 'left' });
    pill(ctx, c, f.formula, 650, 48, { bg: c.labelMuted, size: 14, align: 'right' });
    const now = u >= 0.999 ? SCORE_TOP : u > 0.02 ? null : f.score;
    drawLadder(ctx, c, {
      x0: LAD.x0, x1: LAD.x1, y: LAD.y, h: LAD.h, from: f.score, k: u, tickY: 152, now, nowSize: 18,
    });
    // The fall bar, with its number once the carbon has landed.
    const bx = LAD.x0 + 4, bw = LAD.x1 - LAD.x0 - 8;
    rr(ctx, bx, 178, bw, 26, 9);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
    ctx.fill();
    const w2 = Math.max(0, bw * u);
    if (w2 > 4) {
      rr(ctx, bx, 178, w2, 26, 9);
      ctx.fillStyle = c.flame;
      ctx.fill();
      rr(ctx, bx, 178, w2, 9, 5);
      ctx.fillStyle = alpha(lighten(c.flame, 0.45), 0.7);
      ctx.fill();
    }
    if (u > 0.92) {
      pop(ctx, c, `falls ${fallOf(f).toFixed(1)} points`, bx + w2 / 2, 191, c.flame, u * FALL_S, 0.92 * FALL_S, { size: 15 });
    }
    // Every fuel's fall, side by side: the selected one lit.
    const rows = FUELS
      .slice()
      .sort((a, b) => fallOf(b) - fallOf(a))
      .map((x) => ({
        label: x.short ?? x.label, value: fallOf(x), text: fallOf(x).toFixed(1),
        col: x.id === f.id ? c.flame : mix(c.raised, c.stroke, 0.3),
      }));
    drawEnergyBars(ctx, c, CHART.x, CHART.y, CHART.w, rows, CHART.full, { title: 'points to fall', labelW: 86 });
  }

  // -- the beat own picture, on the left -------------------------------------------

  _bench(ctx, c, t) {
    const st = this.stage;
    if (st === S_NUMBERS) {
      pill(ctx, c, 'kJ per gram', 173, 46, { bg: c.labelMuted, size: 14 });
      const three = [fuelById('wax'), fuelById('charcoal'), fuelById('sugar')];
      three.forEach((f, i) => {
        const q = popAt(this.age, 0.25 + i * 0.4);
        if (!q) return;
        drawRowBar(ctx, c, { y: 110 + i * 62, name: f.label, k: f.kj / 55, col: fuelCol(c, f), value: kjText(f.kj) });
      });
    }
    if (st === S_LADDER) {
      drawMolecule(ctx, c, MOLECULES.methane, 96, 150, [0, 0, 0, 0], t, { scale: 0.42 });
      drawMolecule(ctx, c, MOLECULES.co2, 244, 150, [0, 0], t, { scale: 0.42 });
      pill(ctx, c, 'methane', 96, 232, { bg: c.s1, size: 14 });
      pill(ctx, c, 'carbon dioxide', 244, 232, { bg: c.flame, size: 14 });
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'every carbon ends at +4', 173, 56, { bg: c.accent, size: 15, ...q });
    }
    if (st === S_CHARCOAL) {
      this._pair(ctx, c, t);
      pill(ctx, c, 'charcoal: fall 4', 84, 236, { bg: charCol(c), size: 14 });
      pill(ctx, c, 'wax: fall 6.1', 260, 236, { bg: c.flame, size: 14 });
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'less far than wax', 173, 56, { bg: c.accent, size: 15, ...q });
    }
    if (st === S_SUGAR) {
      this._pair(ctx, c, t);
      // _pair puts sugar on the left spoon and wax on the right, so the chips follow
      // the spoons: 51% oxygen over the sugar, none over the wax.
      pill(ctx, c, '51% oxygen', 96, 236, { bg: c.s3, size: 14 });
      pill(ctx, c, 'no oxygen', 250, 236, { bg: c.s1, size: 14 });
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'dead weight in the gram', 173, 56, { bg: c.accent, size: 15, ...q });
    }
    if (st === S_FUEL) {
      // Two columns, bottom-aligned: the long fall and the short one, side by side.
      this._column(ctx, c, 96, 256, 176, -4);
      this._column(ctx, c, 252, 256, 88, 0);
      const q = popAt(this.age, 0.9);
      if (q) pill(ctx, c, 'methane: fall 8', 96, 276, { bg: c.flame, size: 14, ...q });
      pill(ctx, c, 'charcoal: fall 4', 256, 276, { bg: charCol(c), size: 14 });
    }
    if (st === S_OILY) {
      drawChargedWater(ctx, c, 104, 100, 0.4);
      drawMolecule(ctx, c, MOLECULES.methane, 256, 100, [0, 0, 0, 0], t, { scale: 0.4 });
      pill(ctx, c, 'partial charges', 104, 172, { bg: c.s1, size: 14 });
      pill(ctx, c, 'no charged sides', 256, 172, { bg: c.s5, size: 14 });
      drawOilOnDal(ctx, c, 103, 222, 140, 74, t);
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'floats on dal', 173, 204, { bg: c.warning, size: 15, ...q });
    }
    if (st === S_NAILS) {
      this._column(ctx, c, 173, 250, 168, -4);
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'more hydrogen: lower score', 173, 48, { bg: c.s1, size: 15, ...q });
      const q2 = popAt(this.age, 1.5);
      if (q2) pill(ctx, c, 'long way to fall', 173, 268, { bg: c.flame, size: 16, ...q2 });
      if (this._colAged < 0 && this._fallAge >= FALL_S) {
        this._colAged = 0;
        this.celebrate(173, 200, 26);
      }
    }
    if (st === S_FAT) {
      pill(ctx, c, 'kJ per gram', 173, 46, { bg: c.labelMuted, size: 14 });
      const two = [FAT, fuelById('sugar')];
      two.forEach((f, i) => {
        const q = popAt(this.age, 0.25 + i * 0.4);
        if (!q) return;
        drawRowBar(ctx, c, { y: 106 + i * 62, name: f.label, k: f.kj / 55, col: fuelCol(c, f), value: kjText(f.kj) });
      });
      // Fat is a triglyceride, so it is not oxygen-free: 11% of the gram, against
      // sugar's 51%. The chip quotes the number rather than claiming none.
      pill(ctx, c, '11% oxygen', 96, 202, { bg: c.s1, size: 14 });
      pill(ctx, c, '51% oxygen', 250, 202, { bg: c.s3, size: 14 });
      const q = popAt(this.age, 1.1);
      if (q) pill(ctx, c, 'fat: 2\u00d7 sugar per gram', 173, 248, { bg: c.good, size: 15, ...q });
    }
  }

  /** A gram of each of the two fuels this beat is about, on its own spoon. */
  _pair(ctx, c, t) {
    const a = this.stage === S_CHARCOAL ? fuelById('charcoal') : fuelById('sugar');
    for (const [x, f] of [[90, a], [246, fuelById('wax')]]) {
      drawSpoon(ctx, c, x, 150);
      drawPile(ctx, c, f, x - 2, 146, t);
    }
  }

  /** A column of what is left to give, with a carbon ball dropping down it. */
  _column(ctx, c, x, yBase, h, topScore) {
    const t = this.clock;
    const y = yBase - h;
    const w = 74;
    rr(ctx, x - w / 2, y + 4, w, h, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x - w / 2, y, w, h, 12);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
    ctx.fill();
    const u = this._u;
    const top = y + 16 + u * Math.max(0, h - 40);
    // The energy still to give is warm and sits under the ball; above it is spent.
    ctx.save();
    rr(ctx, x - w / 2, y, w, h, 12);
    ctx.clip();
    ctx.fillStyle = mix(c.bgSurface, c.flame, 0.34);
    ctx.fillRect(x - w / 2, top, w, Math.max(0, yBase - top));
    ctx.restore();
    const ball = mix(c.waste, c.labelMuted, 0.45);
    ctx.beginPath();
    ctx.arc(x, top + 4, 14, 0, Math.PI * 2);
    ctx.fillStyle = darken(ball, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, top, 14, 0, Math.PI * 2);
    ctx.fillStyle = ball;
    ctx.fill();
    ellipse(ctx, x - 5, top - 5, 5, 3, -0.5);
    ctx.fillStyle = alpha(lighten(ball, 0.6), 0.9);
    ctx.fill();
    if (u < 0.999) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = c.flame;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(x, top + 18);
      ctx.lineTo(x, yBase - 10);
      ctx.stroke();
      ctx.restore();
    }
    drawFlame(ctx, c, x, yBase + 2, 0.7 + 0.12 * Math.sin(t * 9), t);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scoreText(topScore), x, y - 12);
  }
}
