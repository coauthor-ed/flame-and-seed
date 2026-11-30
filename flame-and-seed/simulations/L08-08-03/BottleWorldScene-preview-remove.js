/**
 * BottleWorldScene-preview-remove - blk-l08-08-03-s05 (what-if). The book's
 * three removals, run side by side on the same bottle: take the decomposers
 * out, take the top predator out, or double the carbon dioxide. The learner
 * predicts which one of the three turns the jar fastest before the dial
 * unlocks, then runs them and reads the day each jar turned.
 *
 * Beats (the slide's three STEP blocks, splitSteps counts 3):
 *   0 setup  - the three bottles at day 0 and the question: which change turns
 *              the bottle fastest? Tapping a bottle sets the pick.
 *              Every control is hidden until the prediction is committed.
 *   1 run    - the dial, one button per change, and "run all three". The
 *              hundred days pass in twelve seconds.
 *   2 nails  - the three verdicts, the pick marked, and which one was fastest.
 *
 * Canvas: three jars on a shelf with their plants, animals and piles moving as
 * the days pass. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  mix, alpha, darken, font, rr, pill, popAt, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { Bottle, DAYS_PER_S, SABOTAGE, drawMiniBottle } from './BottleWorldKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const COL = { w: 196, h: 380, y: 112, x0: 24, gap: 12 };
const TOP = { x: 24, y: 32, w: 576, h: 72 };
const colX = (i) => COL.x0 + i * (COL.w + COL.gap);
const SHELF = 404;

export class BottleWorldScenePreviewRemove extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'Three sealed bottles side by side, each with one change made to it. With no decomposers the dead pile up, the ' +
    'soil runs out of usable nitrogen and the plants yellow in the second month. With no top predator the snails ' +
    'are uneaten: they strip the plants in the first month. With double the carbon dioxide nothing dies at all. ' +
    'Taking out the top predator turns the bottle fastest.';

  static CONTROLS = [
    { type: 'button', id: 'decomp', label: 'Take out: decomposers', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'predator', label: 'Take out: top predator', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'co2', label: 'Change: double the CO2', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'all', label: 'Run all three' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bots = this._fresh();
    this.mode = 'decomp';
    this._pick = null;
    this._dialled = false;
    this._results = [null, null, null];
    this._doneAge = -1;
    this._heldDay = -1;
    this._shown = ['0', '0', '0'];
    this._numbers = this._blank();
  }

  _fresh() {
    const a = new Bottle(11);
    a.configure({ decomp: 'none' });
    a.reset();
    const b = new Bottle(11);
    b.configure({ decomp: 'many', beetle: 0 });
    b.reset();
    const c = new Bottle(11);
    c.configure({ decomp: 'many', co2: 800 });
    c.reset();
    return [a, b, c];
  }

  _blank() {
    return this._bots.map((b) => ({
      day: '0', n: String(Math.round(b.nFree)), dead: b.dead.toFixed(1), co2: String(Math.round(b.co2)),
    }));
  }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    this._doneAge = -1;
    this._bots = this._fresh();
    this._results = [null, null, null];
    this._dialled = false;
    this._heldDay = -1;
    if (stage === S_NAILS) {
      // the runs stay on screen, so replay them at once
      this.mode = 'all';
      this._startAll();
      return;
    }
    this._numbers = this._blank();
    if (stage === S_RUN) { this.mode = 'decomp'; return; }
    this.mode = 'decomp';
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._bots.some((b) => b.running); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'all') { this.mode = 'all'; this._startAll(); }
    else {
      const i = SABOTAGE.findIndex((s) => s.key === id);
      if (i < 0) return;
      this.mode = id;
      this._dialled = true;
      this._bots = this._fresh();
      this._results[i] = null;
      this._bots[i].start();
    }
    this.requestUiUpdate?.();
  }

  _startAll() {
    this._bots = this._fresh();
    this._results = [null, null, null];
    this._dialled = true;
    for (const b of this._bots) b.start();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) {
      const i = this._hitCol(p);
      if (i >= 0) { this._pick = SABOTAGE[i].key; this.requestUiUpdate?.(); }
      return;
    }
    if (this.stage !== S_RUN || this._bots.some((b) => b.running)) return;
    const i = this._hitCol(p);
    if (i < 0) return;
    this.mode = SABOTAGE[i].key;
    this._dialled = true;
    this._bots = this._fresh();
    this._results[i] = null;
    this._bots[i].start();
    this.requestUiUpdate?.();
  }

  _hitCol(p) {
    for (let i = 0; i < 3; i++) {
      const x = colX(i);
      if (p.x >= x - 6 && p.x <= x + COL.w + 6 && p.y >= COL.y - 26 && p.y <= COL.y + COL.h) return i;
    }
    return -1;
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._doneAge >= 0) this._doneAge += d;
    let live = false;
    for (let i = 0; i < 3; i++) {
      const b = this._bots[i];
      if (!b.running) continue;
      live = true;
      b.advance(d * DAYS_PER_S);
      if (!b.running) {
        this._results[i] = {
          yellow: b.yellowDay,
          n: Math.round(b.nFree),
          dead: b.dead,
          co2: Math.round(b.co2),
          alive: b.verdict().alive,
        };
        this._heldDay = -1;
        this.requestUiUpdate?.();
      }
    }
    if (this._heldDay < 0 || this._bots[0].day - this._heldDay >= 8) this._hold();
    if (!live && this.stage === S_RUN && this._results.every(Boolean) && this._doneAge < 0) {
      this._doneAge = 0;
    }
  }

  busy() {
    return this._bots.some((b) => b.running) || (this._doneAge >= 0 && this._doneAge < 2.2);
  }

  /** Each column's readings hold their value between refreshes. */
  _hold() {
    this._heldDay = this._bots[0].day;
    this._shown = this._bots.map((b) => String(Math.floor(b.day)));
    this._numbers = this._bots.map((b) => ({
      day: String(Math.floor(b.day)),
      n: String(Math.round(b.nFree)),
      dead: b.dead.toFixed(1),
      co2: String(Math.round(b.co2)),
    }));
  }

  /** Which change turned its jar first: a day, or null for one that never did. */
  _fastest() {
    let best = -1, day = Infinity;
    this._results.forEach((r, i) => {
      if (r && r.yellow >= 0 && r.yellow < day) { day = r.yellow; best = i; }
    });
    return { i: best, day: best < 0 ? null : day };
  }

  // -- Draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 664, SHELF);
    drawKabir(ctx, c, 648, 112, 0.45, 'proud', t);
    this._drawTop(ctx, c, t);
    for (let i = 0; i < 3; i++) this._drawColumn(ctx, c, t, i);
    if (this.stage === S_NAILS && this._doneAge < 0) { this._doneAge = 0; this.celebrate(340, 300); }
  }

  /** The card along the top: the question to predict on, the state after. */
  _drawTop(ctx, c, t) {
    rr(ctx, TOP.x, TOP.y + 4, TOP.w, TOP.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, TOP.x, TOP.y, TOP.w, TOP.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.accent, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict first', TOP.x + 20, TOP.y + 24, { bg: c.accent, size: 14, align: 'left' });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 17);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('which change turns the bottle fastest?', TOP.x + 152, TOP.y + 25);
      const p = this._pick ? null : 1 + 0.05 * Math.sin(t * 5);
      pill(ctx, c, this._pick ? `your pick: ${SABOTAGE.find((s2) => s2.key === this._pick).short}` : 'tap a bottle: your pick',
        TOP.x + TOP.w / 2, TOP.y + 54, { bg: this._pick ? c.warning : c.accent, size: 15, scale: p ?? 1 });
      return;
    }
    const f = this._fastest();
    let x = TOP.x + 16;
    if (this.stage === S_NAILS && f.i >= 0) {
      const p = popAt(this.age, 0.4);
      if (p) x += pill(ctx, c, `fastest: ${SABOTAGE[f.i].short}, day ${f.day}`, x, TOP.y + 24, { bg: c.good, size: 15, align: 'left', ...p }).w + 10;
    } else if (this.stage === S_NAILS) {
      x += pill(ctx, c, 'all three, one hundred days', x, TOP.y + 24, { bg: c.labelMuted, size: 15, align: 'left' }).w + 10;
    } else if (this._dialled) {
      x += pill(ctx, c, 'turn the dial, then run', x, TOP.y + 24, { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.04 * Math.sin(t * 5) }).w + 10;
    } else {
      x += pill(ctx, c, 'your prediction is locked in', x, TOP.y + 24, { bg: c.labelMuted, size: 15, align: 'left' }).w + 10;
    }
    const pickI = SABOTAGE.findIndex((s2) => s2.key === this._pick);
    // the pick's verdict sits on the second line: on the first it collides with
    // the winner's, and both name a change in full
    const pickTxt = pickI >= 0 && this._results.every(Boolean)
      ? (f.i === pickI ? 'your pick was right'
        : `your pick: ${SABOTAGE[pickI].short}, day ${this._results[pickI].yellow}`)
      : null;
    pill(ctx, c, pickTxt ?? 'the same jar, three changes', TOP.x + TOP.w / 2, TOP.y + 54, {
      bg: pickTxt ? (f.i === pickI ? c.good : c.warning) : c.labelMuted, size: 14,
    });
  }

  _drawColumn(ctx, c, t, i) {
    const s = SABOTAGE[i];
    const b = this._bots[i];
    const x = colX(i);
    const picked = this._pick === s.key;
    rr(ctx, x, COL.y + 4, COL.w, COL.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, x, COL.y, COL.w, COL.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = picked ? c.warning : alpha(c.stroke, 0.8);
    ctx.lineWidth = picked ? 4 : 2;
    ctx.stroke();
    pill(ctx, c, s.short, x + COL.w / 2, COL.y + 20, { bg: this.mode === s.key ? c.accent : c.labelMuted, size: 15 });
    pill(ctx, c, s.sub, x + COL.w / 2, COL.y + 48, { bg: mix(c.bgSurface, c.stroke, 0.2), ink: c.labelMuted, size: 13 });
    const n = this._numbers[i] ?? { day: '0' };
    pill(ctx, c, `day ${n.day}`, x + COL.w / 2, COL.y + 66, { bg: b.running ? c.accent : c.labelMuted, size: 14 });
    drawMiniBottle(ctx, c, x + COL.w / 2, SHELF - 2, 150, b, t);
    // the two readings the slide's question turns on
    const y = COL.y + COL.h - 50;
    rr(ctx, x + 10, y, COL.w - 20, 50, 9);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.35);
    ctx.fill();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 13);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('usable N', x + 16, y + 15);
    ctx.fillText('dead matter', x + 16, y + 37);
    pill(ctx, c, `${n.n} mg/kg`, x + COL.w - 16, y + 15, { bg: c.s3, size: 13, align: 'right' });
    pill(ctx, c, `${n.dead} g`, x + COL.w - 16, y + 37, { bg: c.s5, size: 13, align: 'right' });
    // the verdict
    const r = this._results[i];
    const vy = COL.y + 96;
    if (this.stage === S_SETUP) {
      pill(ctx, c, '?', x + COL.w / 2, vy, { bg: c.labelMuted, size: 16 });
    } else if (r) {
      const pop = {};
      const txt = r.yellow >= 0 ? `yellow, day ${r.yellow}` : 'never yellow';
      pill(ctx, c, txt, x + COL.w / 2, vy, { bg: r.yellow >= 0 ? c.warning : c.good, size: 15, ...(pop || {}) });
    } else if (b.running) {
      pill(ctx, c, 'running', x + COL.w / 2, vy, { bg: c.accent, size: 14 });
    } else {
      pill(ctx, c, 'not run', x + COL.w / 2, vy, { bg: mix(c.bgSurface, c.stroke, 0.25), ink: c.labelMuted, size: 14 });
    }
    if (picked) {
      // a tick badge, so the pick never sits on top of the column's own name
      ctx.beginPath();
      ctx.arc(x + 18, COL.y + 20, 11, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.warning, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 18, COL.y + 19, 11, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 13, COL.y + 19);
      ctx.lineTo(x + 17, COL.y + 23);
      ctx.lineTo(x + 24, COL.y + 14);
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }
}
