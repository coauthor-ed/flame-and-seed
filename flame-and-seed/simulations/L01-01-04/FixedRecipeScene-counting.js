/**
 * FixedRecipeScene-counting - blk-l01-01-04-s03 (explain). The same bench, always
 * in counting mode (waters drawn as 2 white + 1 red), replays a recipe on each
 * beat while a side card names that paragraph's point.
 *
 * Beats (splitSteps counts 6):
 *   0 Recipe   - 1 : 8; the bench runs 2 + 8 (1 g hydrogen left); card: 2 + 8 and
 *                1 + 10 leftovers, no 1 : 7, no 1 : 9.
 *   1 Every    - card: water, salt, rust, sugar, each with its fixed mass ratio;
 *                "law of definite proportions" chip.
 *   2 Dalton   - card: two white and one red character snap together; a half grain
 *                crossed out ("no half grains").
 *   3 Kanada   - card: "anu: a thought" (no balance) against "atoms: numbers" (can
 *                be checked), placed on a time chip.
 *   4 Evidence - card: atoms predict 1 : 8, 1 : 7 would break it, the bench measures
 *                1 : 8 -> tick and confetti (the prediction survived).
 *   5 Both     - card: mass kept (16 white + 8 red in, 8 waters out, 9 g both) and
 *                fixed recipe (whole balls: 2 + 1).
 * Control: Recipe select + "Join again" replays the join on every beat.
 *
 * Canvas: balls flowing, joining at the spark, waters landing. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, darken, outBack, drawWall, drawShelf, font } from '../shared/StoryKit.js';
import {
  RecipeRig, drawBall, drawWaterMol, drawBoard, cardText, drawMark, gasChip, molOffsets, fmt,
  H_PER_G, O_PER_G,
} from './RecipeKit.js';

const S_RECIPE = 0, S_EVERY = 1, S_DALTON = 2, S_KANADA = 3, S_TEST = 4, S_BOTH = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_RECIPE, dwellMs: null }],
  [{ idx: S_EVERY, dwellMs: null }],
  [{ idx: S_DALTON, dwellMs: null }],
  [{ idx: S_KANADA, dwellMs: null }],
  [{ idx: S_TEST, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
];

const LAYOUT = {
  hJar: { x: 74, y: 178, w: 104, h: 124 },
  oJar: { x: 326, y: 178, w: 104, h: 124 },
  flask: { x: 200, y: 252, r: 52 },
  water: { x: 110, y: 400, w: 108, h: 80 },
  left: { x: 300, y: 400, w: 100, h: 84 },
  balances: true,
};
const RECIPES = { '2-8': [2, 8], '1-10': [1, 10], '1-8': [1, 8], '2-16': [2, 16] };
const PX = 420, PY = 28, PW = 248;

export class FixedRecipeSceneCounting extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Water is always 1 gram of hydrogen to 8 grams of oxygen: 2 and 8 leaves 1 gram of hydrogen, 1 and 10 leaves ' +
    '2 grams of oxygen. Counting mode shows why: each water is two white hydrogen balls joined to one red oxygen ' +
    'ball, and there are no half balls. Salt, sugar and iron oxide (the brown stuff we call rust) have fixed ' +
    'recipes too. Mass is kept because the ' +
    'balls only rearrange.';

  static CONTROLS = [
    { type: 'select', id: 'recipe', label: 'Recipe (g):', options: [
      { value: '2-8', label: '2 + 8' }, { value: '1-10', label: '1 + 10' },
      { value: '1-8', label: '1 + 8' }, { value: '2-16', label: '2 + 16' },
    ] },
    { type: 'button', id: 'again', label: 'Join again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new RecipeRig(LAYOUT);
    this._rig.view = 'counting';
    this._recipe = '2-8';
    this._doneAt = -1;
    this._cheered = false;
  }

  enter(stage) {
    const [h, o] = RECIPES[this._recipe];
    this._rig.set(h, o);
    // age-based, not clock-based: age restarts on every beat, so the stamp and the
    // celebration flag cannot depend on how long the learner watched the earlier ones.
    this._doneAt = -1;
    this._cheered = false;
    if (stage === S_EVERY || stage === S_KANADA) {
      this._rig.finish();              // a quiet beat: the last result stays on the bench
      this._doneAt = -10;
    } else this._rig.run();
  }

  isControlDisabled() { return this._rig.busy; }
  getControlValue(id) { return id === 'recipe' ? this._recipe : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'recipe' && RECIPES[value]) {
      this._recipe = value;
      this._rig.set(...RECIPES[value]);
      this._rig.run();
      this._doneAt = -1;
    } else if (id === 'again') {
      this._rig.run();
      this._doneAt = -1;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    const f = LAYOUT.flask;
    if (!this._rig.busy && Math.hypot(p.x - f.x, p.y - f.y) < f.r + 16) this.onControlChange('again', true);
  }

  update(d) {
    if (this._rig.step(d) !== 'done') return;
    this._doneAt = this.age;
    if (this.stage === S_TEST && !this._cheered) {
      this._cheered = true;
      this.celebrate(PX + PW / 2, 300, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() {
    return this._rig.busy || this.age < 2.6 || (this._doneAt >= 0 && this.age - this._doneAt < 0.5);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 140, 178);
    drawShelf(ctx, c, 260, 394, 178);
    rr(ctx, 212, 170, 52, 10, 5);
    ctx.fillStyle = darken(c.wood, 0.45);
    ctx.fill();
    drawShelf(ctx, c, 10, 400, 456);
    this._rig.draw(ctx, c, t);
    this._drawRigChips(ctx, c);
    const q = popAt(this.age, 0.1);
    const a = q ? q.alpha : 0;
    if (a <= 0) return;
    const draw = [this._recipeCard, this._everyCard, this._daltonCard, this._kanadaCard, this._testCard, this._bothCard][this.stage];
    draw?.call(this, ctx, c, t, a);
  }

  _drawRigChips(ctx, c) {
    const rig = this._rig;
    gasChip(ctx, c, 'H', rig.h, LAYOUT.hJar.x + 4, 206, { size: 14 });
    gasChip(ctx, c, 'O', rig.o, LAYOUT.oJar.x, 206, { size: 14 });
    pill(ctx, c, `${Math.round(rig.h * H_PER_G)} white`, LAYOUT.hJar.x + 4, 240, { bg: mix(c.labelMuted, c.bgDeep, 0.1), size: 14 });
    pill(ctx, c, `${Math.round(rig.o * O_PER_G)} red`, LAYOUT.oJar.x, 240, { bg: c.s6, size: 14 });
    const r = rig.res;
    const none = r.leftH < 0.01 && r.leftO < 0.01;
    let wText = 'water', lText = 'left over', lBg = c.labelMuted;
    if (rig.done) {
      wText = `${r.mol} water${r.mol === 1 ? '' : 's'}`;
      if (none) { lText = 'nothing left'; lBg = c.good; }
      else if (r.leftH > 0.01) lText = `H ${fmt(r.leftH)} g left`;
      else { lText = `O ${fmt(r.leftO)} g left`; lBg = c.s6; }
    }
    pill(ctx, c, wText, LAYOUT.water.x, 486, { bg: rig.done ? c.water : c.labelMuted, size: 14 });
    pill(ctx, c, lText, LAYOUT.left.x, 486, { bg: lBg, size: 14 });
  }

  // -- Beat cards -------------------------------------------------------------------------

  _recipeCard(ctx, c, t, a) {
    drawBoard(ctx, c, PX, PY, PW, 300, 'water\'s recipe', a);
    const y0 = PY + 56;
    drawBall(ctx, c, 'H', PX + 34, y0, 12, { alpha: a });
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1 g  :  8 g', PX + PW / 2 + 4, y0 + 1);
    ctx.restore();
    drawBall(ctx, c, 'O', PX + PW - 34, y0, 14, { alpha: a });
    const rows = [['2 + 8', 'H 1 g left', c.labelMuted], ['1 + 10', 'O 2 g left', c.s6]];
    rows.forEach(([inTxt, out, bg], i) => {
      const q = popAt(this.age, 0.5 + i * 0.35);
      if (!q) return;
      const ry = y0 + 62 + i * 50;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      cardText(ctx, c, inTxt, PX + 20, ry);
      ctx.restore();
      pill(ctx, c, out, PX + PW - 18, ry, { bg, size: 14, align: 'right', ...q });
    });
    const q = popAt(this.age, 1.3);
    if (q) {
      let x = PX + 20;
      for (const txt of ['no 1 : 7', 'no 1 : 9']) x += pill(ctx, c, txt, x, PY + 262, { bg: c.bad, size: 14, align: 'left', ...q }).w + 10;
    }
  }

  _everyCard(ctx, c, t, a) {
    drawBoard(ctx, c, PX, PY, PW, 330, 'fixed, by mass', a);
    const rows = [
      ['water', '1 : 8', 'hydrogen : oxygen'],
      ['salt', '23 : 35.5', 'sodium : chlorine'],
      ['iron oxide', '7 : 3', 'iron : oxygen'],
      ['sugar', '72 : 11 : 88', 'carbon : hydrogen : oxygen'],
    ];
    rows.forEach(([name, ratio, sub], i) => {
      const q = popAt(this.age, 0.3 + i * 0.3);
      if (!q) return;
      const ry = PY + 50 + i * 62;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      cardText(ctx, c, name, PX + 20, ry);
      cardText(ctx, c, ratio, PX + PW - 20, ry, { align: 'right', display: true, size: 18 });
      cardText(ctx, c, sub, PX + 20, ry + 24, { muted: true, size: 14, weight: 700 });
      ctx.restore();
    });
    const q = popAt(this.age, 1.6);
    if (q) pill(ctx, c, 'law of definite proportions', PX + PW / 2, PY + 360, { bg: c.s2, size: 15, ...q });
  }

  _daltonCard(ctx, c, t, a) {
    drawBoard(ctx, c, PX, PY, PW, 330, 'Dalton, 1803', a);
    const cx = PX + PW / 2, cy = PY + 100;
    const k = outBack(Math.max(0, Math.min(1, (this.age - 0.5) / 0.6)));
    const s = 4;
    const offs = molOffsets(s);
    for (const [i, [dx, dy]] of offs.entries()) {
      const fx = cx + (i ? 90 : -90), fy = cy - 20;
      drawBall(ctx, c, 'H', fx + (cx + dx - fx) * k, fy + (cy + dy - fy) * k, 5 * s, { face: true, t, alpha: a });
    }
    drawBall(ctx, c, 'O', cx, cy, 8 * s, { face: true, t, alpha: a });
    const q = popAt(this.age, 1.2);
    if (q) pill(ctx, c, 'atoms: 2 white + 1 red', cx, cy + 82, { bg: c.s5, size: 15, ...q });
    // Dalton's 1803 book gives water as one hydrogen to one oxygen; the 2 : 1 only
    // came after Avogadro, so the card does not let the date carry the formula.
    if (q) pill(ctx, c, 'water 2 : 1 came later', cx, cy + 112, { bg: c.labelMuted, size: 13, ...q });
    // A half grain, crossed out.
    const q2 = popAt(this.age, 1.7);
    if (!q2) return;
    const hy = PY + 262, hx = PX + 58;
    ctx.save();
    ctx.globalAlpha *= q2.alpha;
    ctx.beginPath();
    ctx.rect(hx - 30, hy - 24, 24, 48);
    ctx.clip();
    drawBall(ctx, c, 'H', hx - 6, hy, 16);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha *= q2.alpha;
    ctx.beginPath();
    ctx.rect(hx + 6, hy - 24, 24, 48);
    ctx.clip();
    drawBall(ctx, c, 'H', hx + 6, hy, 16);
    ctx.restore();
    // The cross sits clear of the sliced ball (which ends at hx + 22): drawn over it,
    // the card read as a left half-disc, a right half-disc and a separate cross.
    drawMark(ctx, c, false, hx + 33, hy, 0.7);
    pill(ctx, c, 'no half grains', hx + 46, hy, { bg: c.bad, size: 15, align: 'left', ...q2 });
  }

  _kanadaCard(ctx, c, t, a) {
    const q0 = popAt(this.age, 0.1);
    if (q0) pill(ctx, c, 'Kanada \u00b7 2000 years \u00b7 Dalton', PX + PW / 2, PY + 6, { bg: c.warning, size: 14, ...q0 });
    // Kanada: a thought cloud of small grains.
    const q1 = popAt(this.age, 0.5);
    if (q1) {
      drawBoard(ctx, c, PX, PY + 40, PW, 150, 'anu', q1.alpha, c.s2);
      const bx = PX + 64, by = PY + 108;
      ctx.save();
      ctx.globalAlpha *= q1.alpha;
      for (const [dx, dy, r] of [[-22, 4, 20], [0, -12, 24], [22, 2, 20], [0, 12, 20]]) {
        ctx.beginPath(); ctx.arc(bx + dx, by + dy, r, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.35); ctx.fill();
      }
      for (const [dx, dy] of [[-18, 2], [-4, -10], [10, 0], [22, 6], [2, 12], [-12, 14]]) {
        ctx.beginPath(); ctx.arc(bx + dx, by + dy, 4, 0, Math.PI * 2);
        ctx.fillStyle = c.s2; ctx.fill();
      }
      for (const [dx, dy, r] of [[-30, 40, 6], [-40, 52, 4]]) {
        ctx.beginPath(); ctx.arc(bx + dx, by + dy, r, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.35); ctx.fill();
      }
      cardText(ctx, c, 'a thought', PX + 124, by - 14);
      ctx.restore();
      pill(ctx, c, 'no balance', PX + 124, by + 20, { bg: c.labelMuted, size: 14, align: 'left', ...q1 });
    }
    // Dalton: numbers on a balance.
    const q2 = popAt(this.age, 1.1);
    if (q2) {
      drawBoard(ctx, c, PX, PY + 214, PW, 150, 'atoms', q2.alpha, c.s5);
      const by = PY + 282;
      ctx.save();
      ctx.globalAlpha *= q2.alpha;
      rr(ctx, PX + 22, by - 22, 84, 44, 8);
      ctx.fillStyle = mix(c.bgDeep, c.good, 0.14);
      ctx.fill();
      ctx.fillStyle = c.good;
      ctx.font = font(c, 700, 22, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1 : 8', PX + 64, by + 1);
      cardText(ctx, c, 'numbers', PX + 124, by - 14);
      ctx.restore();
      pill(ctx, c, 'can be checked', PX + 124, by + 20, { bg: c.good, size: 14, align: 'left', ...q2 });
    }
  }

  _testCard(ctx, c, t, a) {
    drawBoard(ctx, c, PX, PY, PW, 330, 'the test', a);
    const rows = [
      ['atoms predict', 'always 1 : 8', c.s5],
      ['would break it', 'water at 1 : 7', c.bad],
    ];
    rows.forEach(([lab, chip, bg], i) => {
      const q = popAt(this.age, 0.3 + i * 0.4);
      if (!q) return;
      const ry = PY + 50 + i * 76;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      cardText(ctx, c, lab, PX + 20, ry, { muted: true, size: 14, weight: 700 });
      ctx.restore();
      pill(ctx, c, chip, PX + 20, ry + 30, { bg, size: 15, align: 'left', ...q });
    });
    const ry = PY + 202;
    ctx.save();
    ctx.globalAlpha *= a;
    cardText(ctx, c, 'the balance says', PX + 20, ry, { muted: true, size: 14, weight: 700 });
    ctx.restore();
    if (!this._rig.done) {
      pill(ctx, c, 'measuring\u2026', PX + 20, ry + 30, { bg: c.labelMuted, size: 15, align: 'left' });
      return;
    }
    const q = this._doneAt >= 0 ? popAt(this.age - this._doneAt, 0) : { scale: 1, alpha: 1 };
    if (!q) return;
    const box = pill(ctx, c, 'water at 1 : 8', PX + 20, ry + 30, { bg: c.good, size: 15, align: 'left', ...q });
    drawMark(ctx, c, true, box.x0 + box.w + 24, ry + 30, 1);
    const q2 = this._doneAt >= 0 ? popAt(this.age - this._doneAt, 0.5) : q;
    if (q2) pill(ctx, c, 'could fail; did not', PX + PW / 2, PY + 300, { bg: c.warning, size: 15, ...q2 });
  }

  _bothCard(ctx, c, t, a) {
    drawBoard(ctx, c, PX, PY, PW, 190, 'mass kept', a, c.s1);
    const r = this._rig.res;
    const hb = Math.round(this._rig.h * H_PER_G), ob = Math.round(this._rig.o * O_PER_G);
    const q1 = popAt(this.age, 0.4);
    if (q1) {
      ctx.save();
      ctx.globalAlpha *= q1.alpha;
      cardText(ctx, c, 'in', PX + 20, PY + 46, { muted: true, size: 14, weight: 700 });
      cardText(ctx, c, `${hb} white + ${ob} red`, PX + 20, PY + 72);
      cardText(ctx, c, 'out', PX + 20, PY + 108, { muted: true, size: 14, weight: 700 });
      const left = r.leftHb ? ` + ${r.leftHb} white` : r.leftOb ? ` + ${r.leftOb} red` : '';
      cardText(ctx, c, `${r.mol} waters${left}`, PX + 20, PY + 134);
      ctx.restore();
      pill(ctx, c, `${fmt(this._rig.h + this._rig.o)} g = ${fmt(r.water + r.leftH + r.leftO)} g`, PX + 20, PY + 168,
        { bg: c.good, size: 15, align: 'left', ...q1 });
    }
    const q2 = popAt(this.age, 1.0);
    if (!q2) return;
    drawBoard(ctx, c, PX, PY + 216, PW, 150, 'fixed recipe', q2.alpha, c.s5);
    drawWaterMol(ctx, c, PX + 60, PY + 272, 2.2, { face: true, t, alpha: q2.alpha });
    ctx.save();
    ctx.globalAlpha *= q2.alpha;
    cardText(ctx, c, 'whole balls', PX + 116, PY + 262);
    cardText(ctx, c, 'only: 2 + 1', PX + 116, PY + 286);
    ctx.restore();
    pill(ctx, c, 'recipes fixed', PX + PW / 2, PY + 336, { bg: c.s5, size: 15, ...q2 });
  }
}
