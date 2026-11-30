/**
 * FixedRecipeScene-no-atoms - blk-l01-01-04-s05 (what-if). Kabir's smooth world:
 * "you can always cut something smaller". With the "stuff is smooth" dial ON the
 * gases are clouds, not balls, and any recipe (1 : 7, 1 : 9) all turns into water
 * with nothing left over, water that looks the same as real water. The scene
 * flags each one: never measured. OFF (grains, the real world) the same recipes
 * make 1 : 8 water and leave the extra gas over.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir and his claim; "predict: water at 1 : 7?". Controls hidden.
 *   1 run   - dial + Recipe + Combine; a "waters made" card collects each water
 *             (smooth ones flagged red); confetti once a smooth water and a real
 *             run of the same odd recipe sit side by side.
 *   2 nails - the smooth 1 : 7 and 1 : 9 waters stay up; "fixed recipes: grains" and
 *             "smooth: recipes free" pop. The dial stays live.
 *
 * Canvas: gas balls or gas clouds flowing into the flask, a spark, water pouring.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, darken, drawWall, drawShelf, drawCard, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawDial } from '../L01-01-03/TakeApartKit.js';
import { RecipeRig, drawBeaker, drawBoard, fmt, O_PER_H } from './RecipeKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const LAYOUT = {
  hJar: { x: 236, y: 178, w: 96, h: 100 },
  oJar: { x: 504, y: 178, w: 96, h: 100 },
  flask: { x: 370, y: 250, r: 50 },
  water: { x: 300, y: 400, w: 100, h: 80 },
  left: { x: 470, y: 400, w: 92, h: 82 },
  balances: true,
  bs: 0.66,
};
const GX = 572, GY = 24, GW = 100, ROW = 72, MAX_ROWS = 5;
const DIAL = { x: 74, y: 96, r: 32 };
const TOP_X = 370;

export class FixedRecipeSceneNoAtoms extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir says you can always cut something smaller, so matter is smooth. Turn the "stuff is smooth" dial on and ' +
    'the gases become clouds: 1 gram of hydrogen with 7 or 9 grams of oxygen all turns into water, nothing left ' +
    'over, and the water looks just like real water. No chemist has ever measured such water. With the dial off, ' +
    'the same recipes make 1 to 8 water and leave the extra gas over.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Stuff is smooth: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Stuff is smooth: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'recipe', label: 'Recipe (g):', options: [
      // 8.3 is the slide's own second guess ("could water be made 1 to 8.3?"), so the
      // learner can run the exact recipe the prose puts to them.
      { value: '7', label: '1 + 7' }, { value: '9', label: '1 + 9' }, { value: '8', label: '1 + 8' },
      { value: '8.3', label: '1 + 8.3' },
    ] },
    { type: 'button', id: 'go', label: 'Combine' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._o = 7;
    this._rig = new RecipeRig(LAYOUT);
    this._rig.set(1, this._o);
    this._made = [];           // [{ o, smooth, ratio }]
    this._doneAt = -1;
    this._cheerAt = -1;
    this._angle = -1;
  }

  enter(stage) {
    this._made = [];
    this._doneAt = -1;
    this._cheerAt = -1;
    if (stage === S_NAILS) {                      // the result the slide nails, drawn at rest
      this.mode = 'on';
      this._dialled = true;
      this._made = [{ o: 7, smooth: true, ratio: 7 }, { o: 9, smooth: true, ratio: 9 }, { o: 7, smooth: false, ratio: 8 }];
      this._rig.smooth = true;
      this._rig.set(1, 9);
      this._rig.finish();
      this._doneAt = -10;
    } else {
      this.mode = 'off';
      this._dialled = false;
      this._rig.smooth = false;
      this._rig.set(1, this._o);
    }
    this._angle = this.mode === 'on' ? 1 : -1;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) {
    if (this._rig.busy) return true;
    return id === 'go' && !this._dialled;
  }
  getControlValue(id) { return id === 'recipe' ? String(this._rig.o) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._rig.smooth = id === 'on';
      this._rig.reset();
      this._doneAt = -1;
    } else if (id === 'recipe') {
      const o = parseFloat(value);
      if (![7, 8, 9, 8.3].includes(o)) return;
      this._o = o;
      this._rig.set(1, o);
      this._doneAt = -1;
    } else if (id === 'go') {
      this._rig.run();
      this._doneAt = -1;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (Math.hypot(p.x - DIAL.x, p.y - DIAL.y) < DIAL.r + 14) this.onControlChange(this.mode === 'on' ? 'off' : 'on');
    else if (Math.hypot(p.x - LAYOUT.flask.x, p.y - LAYOUT.flask.y) < LAYOUT.flask.r + 16 && !this.isControlDisabled('go')) {
      this.onControlChange('go', true);
    }
  }

  update(d) {
    const target = this.mode === 'on' ? 1 : -1;
    this._angle += (target - this._angle) * Math.min(1, d * 10);
    if (Math.abs(target - this._angle) < 0.002) this._angle = target;
    if (this._rig.step(d) !== 'done') return;
    const smooth = this._rig.smooth;
    this._made.push({ o: this._rig.o, smooth, ratio: smooth ? this._rig.o : O_PER_H });
    this._doneAt = this.clock;
    // The find: an odd recipe made smooth, and the same recipe run for real.
    const odd = (m) => m.o !== O_PER_H;
    const both = this._made.some((m) => m.smooth && odd(m) && this._made.some((n) => !n.smooth && n.o === m.o));
    if (both && this._cheerAt < 0) {
      this._cheerAt = this.clock;
      this.celebrate(GX + GW / 2, GY + 120, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() {
    return this._rig.busy || this._angle !== (this.mode === 'on' ? 1 : -1)
      || (this._doneAt >= 0 && this.clock - this._doneAt < 0.6);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const rig = this._rig;
    drawShelf(ctx, c, 180, 300, 178);
    drawShelf(ctx, c, 440, 560, 178);
    rr(ctx, 382, 170, 58, 10, 5);
    ctx.fillStyle = darken(c.wood, 0.45);
    ctx.fill();
    // Kabir behind the bench, then the bench and the rig.
    const flagged = this._made.some((m) => m.smooth && m.o !== O_PER_H);
    const mood = this.stage === S_NAILS || (this.mode === 'on' && flagged) ? 'oops'
      : this.mode === 'on' || this.stage === S_SETUP ? 'proud' : 'think';
    drawKabir(ctx, c, 96, 459, 1.2, mood, t);
    drawShelf(ctx, c, 10, 560, 456);
    rig.draw(ctx, c, t);
    this._drawBenchChips(ctx, c);
    this._drawGallery(ctx, c);
    // Kabir's claim, in his words.
    if (this.stage === S_SETUP || this.mode === 'on') {
      const q = this.stage === S_SETUP ? popAt(this.age, 0.3) : { scale: 1, alpha: 1 };
      if (q) this._speech(ctx, c, q.alpha);
    }
    if (this.stage !== S_SETUP) {
      drawDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, this.mode === 'on', 'stuff is smooth', this._angle,
        this.stage === S_RUN && !this._dialled, t);
    }
    this._drawTopChips(ctx, c, t);
  }

  _speech(ctx, c, a) {
    const x = 16, y = 212, w = 176, h = 62;
    drawCard(ctx, c, x, y, w, h, a);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.beginPath();
    ctx.moveTo(x + 60, y + h - 2); ctx.lineTo(x + 76, y + h + 22); ctx.lineTo(x + 92, y + h - 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('you can always', x + 14, y + 20);
    ctx.fillText('cut it smaller!', x + 14, y + 43);
    ctx.restore();
  }

  _drawBenchChips(ctx, c) {
    const rig = this._rig;
    const smooth = rig.smooth;
    pill(ctx, c, `hydrogen ${fmt(rig.h)} g`, LAYOUT.hJar.x, 206, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, `oxygen ${fmt(rig.o)} g`, LAYOUT.oJar.x, 206, { bg: c.s6, size: 14 });
    pill(ctx, c, smooth ? 'clouds: no grains' : 'balls: grains', TOP_X, 118, { bg: smooth ? c.s4 : c.s5, size: 14 });
    const r = rig.res;
    let wText = 'water', lText = 'left over', lBg = c.labelMuted;
    if (rig.done) {
      wText = `water 1 : ${fmt(r.ratio)}`;
      if (r.leftH < 0.01 && r.leftO < 0.01) { lText = 'nothing left'; lBg = c.good; }
      else if (r.leftH > 0.01) lText = `H ${fmt(r.leftH)} g left`;
      else { lText = `O ${fmt(r.leftO)} g left`; lBg = c.s6; }
    }
    pill(ctx, c, wText, LAYOUT.water.x, 486, { bg: rig.done ? c.water : c.labelMuted, size: 14 });
    pill(ctx, c, lText, LAYOUT.left.x, 486, { bg: lBg, size: 14 });
  }

  _drawGallery(ctx, c) {
    drawBoard(ctx, c, GX - 6, GY, GW + 4, 40 + MAX_ROWS * ROW, 'waters');
    const rows = this._made.slice(-MAX_ROWS);
    rows.forEach((m, i) => {
      const ry = GY + 46 + i * ROW;
      const last = i === rows.length - 1 && this._doneAt >= 0;
      const q = last ? popAt(this.clock - this._doneAt, 0) : { scale: 1, alpha: 1 };
      if (!q) return;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      drawBeaker(ctx, c, GX + 16, ry + 18, 26, 34, 0.6);
      ctx.restore();
      const real = m.ratio === O_PER_H;         // a smooth 1 : 8 matches real water; only odd ones are flagged
      pill(ctx, c, `1 : ${fmt(m.ratio)}`, GX + 30, ry + 2, { bg: real ? c.good : c.bad, size: 14, align: 'left', ...q });
      pill(ctx, c, real ? 'real' : 'never', GX + 30, ry + 32, { bg: real ? c.good : c.bad, size: 14, align: 'left', ...q });
    });
    if (!rows.length) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('none yet', GX + GW / 2 - 4, GY + 70);
    }
  }

  _drawTopChips(ctx, c, t) {
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.8);
      if (q) pill(ctx, c, 'predict: water at 1 : 7?', TOP_X, 30, { bg: c.warning, size: 15, ...q });
      return;
    }
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.5), q2 = popAt(this.age, 1.0);
      if (q) pill(ctx, c, 'fixed recipes: grains', TOP_X, 30, { bg: c.good, size: 15, ...q });
      if (q2) pill(ctx, c, 'smooth: recipes free', TOP_X, 70, { bg: c.bad, size: 15, ...q2 });
      return;
    }
    const rig = this._rig;
    if (rig.done && this._doneAt >= 0) {
      const q = popAt(this.clock - this._doneAt, 0.2);
      if (q && rig.smooth && rig.o !== O_PER_H) pill(ctx, c, 'never measured!', TOP_X, 30, { bg: c.bad, size: 15, ...q });
      else if (q && rig.smooth) pill(ctx, c, 'same as real', TOP_X, 30, { bg: c.good, size: 15, ...q });
      else if (q) pill(ctx, c, 'real: always 1 : 8', TOP_X, 30, { bg: c.good, size: 15, ...q });
    }
    if (this._cheerAt >= 0) {
      const q = popAt(this.clock - this._cheerAt, 0.6);
      if (q) pill(ctx, c, 'recipes free only if smooth', TOP_X, 70, { bg: c.warning, size: 15, ...q });
    }
    if (this._dialled && !rig.busy && !rig.done) {
      pill(ctx, c, 'now Combine', TOP_X, 30, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
