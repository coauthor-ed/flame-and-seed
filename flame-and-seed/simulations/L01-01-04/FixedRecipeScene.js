/**
 * FixedRecipeScene - blk-l01-01-04-s02 (observe). Pick grams of hydrogen and
 * oxygen, combine them with a spark, and weigh the water and what is left over.
 * Find the recipe that leaves nothing over; then any other recipe still makes
 * 1 : 8 water; then counting mode shows the balls joining 2 white + 1 red.
 *
 * Beats (splitSteps counts 3):
 *   0 Lens    - gases drawn as balls (hydrogen white, oxygen red); real gases have
 *               no colour and pieces too small to draw; the balance is honest.
 *   1 Combine - sliders + Combine: balls flow into the spark flask, water runs to
 *               the left balance, leftover gas to the right one; the log fills.
 *   2 Find    - hint chips: find nothing-left-over (confetti), try another recipe,
 *               then switch to counting mode (waters drawn as 2 white + 1 red).
 *
 * Canvas: gas balls flowing through the necks, a spark, water pooling, leftover
 * gas collecting. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, drawWall, drawShelf, darken } from '../shared/StoryKit.js';
import {
  RecipeRig, drawBall, drawLog, gasChip, fmt, drawBoard, drawWaterMol, cardText, H_PER_G, O_PER_G, O_PER_H,
} from './RecipeKit.js';

const S_LENS = 0, S_TAKE = 1, S_FIND = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TAKE, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
];

const LAYOUT = {
  hJar: { x: 74, y: 178, w: 104, h: 124 },
  oJar: { x: 326, y: 178, w: 104, h: 124 },
  flask: { x: 200, y: 252, r: 52 },
  water: { x: 110, y: 400, w: 108, h: 80 },
  left: { x: 300, y: 400, w: 100, h: 84 },
  balances: true,
};
const LOG_X = 420, LOG_Y = 28, LOG_W = 248;
const CHIP_X = LOG_X + LOG_W / 2;

export class FixedRecipeScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Hydrogen and oxygen, drawn as white and red balls, are combined with a spark into water, and the water and ' +
    'any leftover gas are weighed. Only 1 gram of hydrogen to 8 grams of oxygen leaves nothing over; any other ' +
    'recipe leaves some hydrogen or some oxygen unused, and the water made is always 1 to 8. In counting mode ' +
    'each water is two white balls joined to one red ball.';

  static CONTROLS = [
    { type: 'slider', id: 'h', label: 'Hydrogen:', min: 0.5, max: 3, step: 0.5, value: 2, suffix: ' g' },
    { type: 'slider', id: 'o', label: 'Oxygen:', min: 1, max: 24, step: 1, value: 8, suffix: ' g' },
    { type: 'button', id: 'go', label: 'Combine' },
    { type: 'button', id: 'grams', label: 'Grams mode', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'counting', label: 'Counting mode', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'grams';
    this._rig = new RecipeRig(LAYOUT);
    this._log = [];
    this._foundAt = -1;       // clock when nothing-left-over was first found
    this._otherAt = -1;       // clock when another recipe was tried after that
    this._counted = false;
    this._doneAt = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => { drawBall(g, c, 'H', x - 8, y + 2, 8); drawBall(g, c, 'O', x + 9, y - 2, 11); },
        text: 'hydrogen white, oxygen red',
      },
      {
        icon: (g, x, y) => {
          for (const [dx, dy] of [[-8, -6], [4, -9], [9, 3], [-3, 6], [-10, 5]]) {
            g.beginPath(); g.arc(x + dx, y + dy, 2.5, 0, Math.PI * 2); g.fillStyle = c.labelMuted; g.fill();
          }
        },
        text: 'real gases have no colour', sub: 'their pieces: far too small to draw',
      },
      {
        icon: (g, x, y) => { rr(g, x - 17, y - 11, 34, 22, 6); g.fillStyle = mix(c.bgDeep, c.good, 0.25); g.fill(); },
        text: 'the balance is honest',
      },
    ];
  }

  enter(stage) {
    if (stage === S_LENS) this._rig.reset();
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'grams' || id === 'counting') return this.stage !== S_FIND;
    return false;
  }
  isControlDisabled() { return this._rig.busy; }
  getControlValue(id) {
    if (id === 'h') return this._rig.h;
    if (id === 'o') return this._rig.o;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'h' || id === 'o') {
      const v = parseFloat(value);
      if (!Number.isFinite(v)) return;
      if (id === 'h') this._rig.set(Math.max(0.5, Math.min(3, v)), this._rig.o);
      else this._rig.set(this._rig.h, Math.max(1, Math.min(24, Math.round(v))));
    } else if (id === 'go') {
      this._rig.run();
      this._doneAt = -1;
    } else if (id === 'grams' || id === 'counting') {
      this.mode = id;
      this._rig.view = id;
      if (id === 'counting') this._counted = true;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._rig.busy) return;
    const f = LAYOUT.flask;
    if (Math.hypot(p.x - f.x, p.y - f.y) < f.r + 16) this.onControlChange('go', true);
  }

  update(d) {
    if (this._rig.step(d) !== 'done') return;
    const r = this._rig.res;
    const row = { h: this._rig.h, o: this._rig.o, water: r.water, leftH: r.leftH, leftO: r.leftO };
    this._log.push(row);
    this._doneAt = this.clock;
    const none = r.leftH < 0.01 && r.leftO < 0.01;
    if (none && this._foundAt < 0) {
      this._foundAt = this.clock;
      this.celebrate(LAYOUT.water.x, LAYOUT.water.y - 110, 30);
    } else if (!none && this._foundAt >= 0 && this._otherAt < 0) {
      this._otherAt = this.clock;
    }
    this.requestUiUpdate?.();
  }

  busy() {
    return this._rig.busy || (this._doneAt >= 0 && this.clock - this._doneAt < 0.4);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const rig = this._rig;
    drawShelf(ctx, c, 10, 140, 178);
    drawShelf(ctx, c, 260, 394, 178);
    // A wooden clamp arm holds the flask by its neck.
    rr(ctx, 212, 170, 52, 10, 5);
    ctx.fillStyle = darken(c.wood, 0.45);
    ctx.fill();
    drawShelf(ctx, c, 10, 400, 456);
    rig.draw(ctx, c, t);
    this._drawRigChips(ctx, c);
    if (this.stage === S_LENS) return;
    drawLog(ctx, c, LOG_X, LOG_Y, LOG_W, this._log, { highlight: this._doneAt >= 0 });
    this._drawSideChips(ctx, c, t);
  }

  _drawRigChips(ctx, c) {
    const rig = this._rig;
    const counting = this.mode === 'counting';
    gasChip(ctx, c, 'H', rig.h, LAYOUT.hJar.x + 4, 206, { size: 14 });
    gasChip(ctx, c, 'O', rig.o, LAYOUT.oJar.x, 206, { size: 14 });
    if (counting) {
      const nh = Math.round(rig.h * H_PER_G), no = Math.round(rig.o * O_PER_G);
      pill(ctx, c, `${nh} white`, LAYOUT.hJar.x + 4, 240, { bg: mix(c.labelMuted, c.bgDeep, 0.1), size: 14 });
      pill(ctx, c, `${no} red`, LAYOUT.oJar.x, 240, { bg: c.s6, size: 14 });
    }
    const done = rig.done;
    const r = rig.res;
    const none = r.leftH < 0.01 && r.leftO < 0.01;
    let wText = 'water', lText = 'left over', lBg = c.labelMuted;
    if (done) {
      wText = counting ? `${r.mol} water${r.mol === 1 ? '' : 's'}` : `water: 1 : ${O_PER_H}`;
      if (none) { lText = 'nothing left'; lBg = c.good; }
      else if (r.leftH > 0.01) lText = counting ? `${r.leftHb} white left` : 'hydrogen left';
      else { lText = counting ? `${r.leftOb} red left` : 'oxygen left'; lBg = c.s6; }
    }
    pill(ctx, c, wText, LAYOUT.water.x, 486, { bg: done ? c.water : c.labelMuted, size: 14 });
    pill(ctx, c, lText, LAYOUT.left.x, 486, { bg: lBg, size: 14 });
  }

  _drawSideChips(ctx, c, t) {
    let y = LOG_Y + 300;
    const step = 40;
    const found = this._foundAt >= 0;
    const f = found ? popAt(this.clock - this._foundAt, 0) : null;
    if (f) {
      const row = this._log.find((r) => r.leftH < 0.01 && r.leftO < 0.01);
      pill(ctx, c, `${fmt(row.h)} + ${fmt(row.o)}: nothing left!`, CHIP_X, y, { bg: c.good, size: 15, ...f });
      y += step;
    }
    const o = this._otherAt >= 0 ? popAt(this.clock - this._otherAt, 0) : null;
    if (o) { pill(ctx, c, 'the water: 1 : 8 again', CHIP_X, y, { bg: c.s1, size: 15, ...o }); y += step; }
    if (this.mode === 'counting' && this._rig.done) {
      const q = popAt(this.clock - this._doneAt, 0.3);
      if (q) {
        drawBoard(ctx, c, LOG_X, y - 16, LOG_W, 74, null, q.alpha);
        drawWaterMol(ctx, c, LOG_X + 48, y + 14, 2.1, { face: true, t, alpha: q.alpha });
        cardText(ctx, c, '1 water =', LOG_X + 100, y + 8);
        cardText(ctx, c, '2 white + 1 red', LOG_X + 100, y + 32);
      }
      y += 90;
    }
    // One pulsing hint: what to do next.
    if (this._rig.busy) return;
    let hint = null;
    if (this.stage === S_TAKE && !this._log.length) hint = 'set grams, then Combine';
    else if (this.stage === S_FIND) {
      if (!found) hint = 'find: nothing left over';
      else if (this._otherAt < 0) hint = 'now try another recipe';
      else if (!this._counted) hint = 'now: counting mode';
    }
    if (hint) pill(ctx, c, hint, CHIP_X, 486, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}

