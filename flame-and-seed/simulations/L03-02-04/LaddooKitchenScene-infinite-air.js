/**
 * LaddooKitchenScene-infinite-air - blk-l03-02-04-s05 (what-if). A moong seed
 * in a jar, and the question of what the limiting reagent is for a seed in a
 * sealed jar. Turn the air stock down and the oxygen runs out first, though the
 * seed's sugar store is barely touched; turn it up and the seed runs until the
 * store is gone.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir corks the jar, the seed stops, and the forced
 *             prediction chip asks what ran out. Every control stays hidden.
 *   1 run   - the air-stock dial and Run. Finite air: the oxygen goes and the
 *             seed stops with most of the store still in it. Air that never
 *             runs out: the seed burns until the store is gone.
 *   2 nails - three cards, one per case: a flame, a seed in a jar, a seedling in
 *             the open. The third stays a question mark, as the slide leaves it.
 *             The dial stays live and the jar answers it.
 *
 * Canvas: the cork going in, the oxygen dots being eaten, the two store bars
 * draining and the seed's glow are the motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawWall, drawShelf, rr, ellipse, alpha, mix, darken, lighten, font, mulberry32,
} from '../shared/StoryKit.js';
import { drawJar, jarBox, Air } from '../shared/LabKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawMark } from '../L01-01-04/RecipeKit.js';
import { drawBoard, cardText } from './LaddooKit.js';

// Model (the scene's own): a moong seed's sugar-equivalent store is 1.0 g. A
// corked jar holds air worth about 0.32 g of that burn, so sealed, the oxygen
// runs out with 0.68 g of the store still in the seed; open, the store is what
// runs out. 1 g of store is played over 5 s, which the chip on the wall says.
// Air is a diagram, not a clock: the dots are the Lens's air, and it is not to scale.
export const STORE = 1.0;
export const SEALED_AIR = 0.32;
export const RATE = 0.2;             // grams of store burned per second
const CORK_AT = 0.5;                 // the setup beat: the cork drops in here
const CORK_S = 0.55;                 // and the glow is out this many seconds later

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const JAR = { x: 316, y: 398, w: 178, h: 210 };
const BARS = { x: 26, w: 122, y: 296 };
const PANEL = { x: 446, y: 24, w: 220, h: 344 };
const PX = PANEL.x + 14, PW = PANEL.w - 28;
const HINT_X = 300, HINT_Y = 460;

export class LaddooKitchenSceneInfiniteAir extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A moong seed in a jar on a bench, with Kabir beside it. Kabir corks the jar and the seed stops, ' +
    'so the learner has to predict what ran out. Turning the air stock down to a corked jar means the oxygen runs ' +
    'out first: the seed stops having burnt 0.32 grams, with 0.68 grams of its sugar store still in it. Turning ' +
    'the air stock up so there is always more means the seed keeps burning until the whole 1 gram of store is gone. ' +
    'A flame is usually limited by its fuel, a seed in a sealed jar by its oxygen, and a seedling in the open by ' +
    'something a later lesson, on the leaf, explains.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Air stock: finite', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Air stock: never ends', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the seed' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._box = jarBox(JAR.x, JAR.y, JAR.w, JAR.h);
    this._makeAir();
    this._airT = 0;
    this._open = 0;          // 0 corked, 1 the cork is off and the jar is open
    this._u = -1;            // run clock, seconds; -1 before the learner runs
    this._setupT = 0;
    this._burned = 0;
    this._dialled = false;
    this._stopAt = -1;
  }

  _makeAir() {
    this._air = new Air(mulberry32(5), 26, this._box);
    this._air.dots.forEach((d, i) => { d.i = i; });
  }

  enter(stage) {
    this._u = -1;
    this._stopAt = -1;
    this._setupT = 0;
    this._open = 0;
    this._dialled = false;
    this._makeAir();
    this.mode = 'off';
    if (stage === S_NAILS) this._burned = SEALED_AIR;   // the jar holds the corked story
    else this._burned = 0;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this.going; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._stopAt = -1;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._u = -1;
      this._burned = this.stage === S_NAILS ? this._endBurned() : 0;
    } else if (id === 'run') {
      this._u = 0;
      this._burned = 0;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.isControlHidden() || this.isControlDisabled()) return;
    if (Math.hypot(p.x - JAR.x, p.y - (JAR.y - 96)) < 100) this.onControlChange('run');
  }

  /** How much of the store the air can burn, in grams. */
  _endBurned() { return this.mode === 'on' ? STORE : Math.min(STORE, SEALED_AIR); }
  _runLen() { return this._endBurned() / RATE + 0.4; }
  get going() { return this._u >= 0 && this._stopAt < 0 && this._u < this._runLen(); }
  /** How far the cork is out of the neck, 0..1. Finite air means a corked jar. */
  get _openK() {
    if (this.stage === S_SETUP) return 0;
    return this.mode === 'on' ? 1 : 0;
  }
  /** 0..1 how brightly the seed is burning. */
  get _glow() {
    if (this.stage === S_SETUP) {
      if (this._setupT < CORK_AT) return 1;
      return Math.max(0, 1 - (this._setupT - CORK_AT) / CORK_S);
    }
    if (this.going) return 1;
    return 0;
  }
  get state() {
    return {
      burned: this._burned,
      storeLeft: Math.max(0, STORE - this._burned),
      airLeft: this.mode === 'on' ? Infinity : Math.max(0, SEALED_AIR - this._burned),
    };
  }
  get limitName() {
    if (this._stopAt < 0) return null;
    return this.state.airLeft <= 0.001 && this.state.storeLeft > 0.001 ? 'oxygen' : 'sugar';
  }

  update(d) {
    // The air dots drift only while something is happening; idle drift may freeze (S7).
    const live = this.stage === S_SETUP ? this._setupT < CORK_AT + CORK_S + 0.3 : this.going;
    if (live) {
      this._airT += d;
      this._air.update(d, this._airT, this._box, null);
    }
    if (this.stage === S_SETUP) {
      // The cork sequence runs once and then holds, so the beat comes to rest.
      if (this._setupT < CORK_AT + CORK_S + 0.3) this._setupT = Math.min(CORK_AT + CORK_S + 0.3, this._setupT + d);
      return;
    }
    if (!this.going) return;
    this._u = Math.min(this._runLen(), this._u + d);
    this._burned = Math.min(this._endBurned(), this._burned + d * RATE);
    if (this._u >= this._runLen()) this._stopAt = this._u;
  }

  busy() {
    if (this.stage === S_SETUP) return this._setupT < CORK_AT + CORK_S + 0.3;
    if (this.going) return true;
    return this._stopAt >= 0 && this.age - this._stopAt < 0.6;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 428, JAR.y + 8);
    this._drawSeed(ctx, c, t);
    this._drawBars(ctx, c);
    pill(ctx, c, 'the seed in a jar', 20, 34, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, '1 g of store \u2192 5 s', 20, 74, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, this.mode === 'on' ? 'air: always more' : 'air: a corked jar', 20, 112,
      { bg: this.mode === 'on' ? c.accent : c.labelMuted, size: 15, align: 'left' });
    // The wall declares the store's rate, so the air scale declares itself too.
    if (this.mode !== 'on') {
      pill(ctx, c, 'air dots: a diagram', 20, 150, { bg: c.labelMuted, size: 15, align: 'left' });
    }
    if (this.stage === S_NAILS) this._drawNails(ctx, c, t);
    else this._drawPanel(ctx, c, t);
    drawKabir(ctx, c, 118, 506, 0.62, this._mood(), t);
    this._drawHint(ctx, c, t);
  }

  _mood() {
    if (this.stage === S_SETUP) return 'proud';
    if (this._stopAt >= 0) return this.limitName === 'oxygen' ? 'oops' : 'think';
    return 'think';
  }

  // -- the jar, the seed, the glow ------------------------------------------------------

  _drawSeed(ctx, c, t) {
    const b = this._box;
    const r = b.x1 - b.x0;
    const glow = this._glow;
    const openK = this._openK;
    // drawJar lifts its cork out as open goes 0 -> 1, so the drop-in is 1 -> 0.
    const seated = Math.max(0, Math.min(1, (this._setupT - (CORK_AT - 0.4)) / 0.4));
    const setupK = this.stage === S_SETUP ? 1 - seated : 0;
    // The air, fenced inside the jar, thinned as it is used. Drawn before the glass.
    const used = this.mode === 'on' ? 0 : 1 - Math.min(1, this._burned / SEALED_AIR);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(b.x0, b.y1);
    ctx.lineTo(b.x0, b.y0 + r / 2);
    ctx.arc(b.x0 + r / 2, b.y0 + r / 2, r / 2, Math.PI, 0);
    ctx.lineTo(b.x1, b.y1);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = alpha(c.s1, 0.1);
    ctx.fillRect(b.x0, b.y0, r, b.y1 - b.y0);
    for (const d of this._air.dots) {
      if (d.i / 26 > used) continue;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s1, 0.6);
      ctx.fill();
    }
    // The seed, on the jar floor.
    const sy = b.y1 - 30;
    if (glow > 0.02) {
      ctx.beginPath();
      ctx.arc(JAR.x, sy, 46 + 5 * Math.sin(t * 6), 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, 0.2 * glow);
      ctx.fill();
    }
    drawSeed(ctx, c, JAR.x, sy, 2.1, t, { ang: 0.25, swell: 0.5, root: 0.25, shoot: 0.2 });
    ctx.restore();
    drawJar(ctx, c, b, 0, { neck: true, open: Math.max(setupK, openK) });
    // The burn itself: heat inside the seed, and the store smoke leaving the top.
    if (glow > 0.02) {
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.8 + i / 3) % 1;
        ctx.globalAlpha = glow * Math.sin(u * Math.PI) * 0.8;
        ctx.beginPath();
        ctx.moveTo(JAR.x + (i - 1) * 12, b.y0 + r * 0.62);
        ctx.quadraticCurveTo(JAR.x + (i - 1) * 12 + 7, b.y0 + r * 0.46, JAR.x + (i - 1) * 12, b.y0 + r * 0.34);
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  _drawBars(ctx, c) {
    const s = this.state;
    // Both bars are grams of store, never grams of air: the air bar is what
    // the jar's remaining air can still burn. Saying so in the label keeps a
    // learner from reading the two numbers as two masses of different things.
    const rows = [
      { label: 'sugar store', k: s.storeLeft / STORE, col: c.broth, txt: `${s.storeLeft.toFixed(2)} g` },
      { label: this.mode === 'on' ? 'air: more coming' : 'air burns', k: this.mode === 'on' ? 1 : s.airLeft / SEALED_AIR,
        col: c.s1, txt: this.mode === 'on' ? 'plenty' : `${s.airLeft.toFixed(2)} g of store` },
    ];
    rows.forEach((r, i) => {
      const by = BARS.y + i * 58;
      cardText(ctx, c, r.label, BARS.x, by - 18, { size: 14, muted: true });
      rr(ctx, BARS.x, by - 4, BARS.w, 16, 8);
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
      ctx.fill();
      const w = Math.max(0, (BARS.w - 4) * Math.max(0, Math.min(1, r.k)));
      if (w > 2) {
        rr(ctx, BARS.x + 2, by - 2, w, 12, 6);
        ctx.fillStyle = r.col;
        ctx.fill();
        rr(ctx, BARS.x + 4, by, Math.max(0, w - 6), 4, 2);
        ctx.fillStyle = lighten(r.col, 0.4);
        ctx.fill();
      }
      cardText(ctx, c, r.txt, BARS.x + BARS.w, by + 26, { size: 14 });
    });
  }

  // -- the right-hand board, one beat at a time ---------------------------------------------

  _rule(ctx, c, y) {
    rr(ctx, PX, y, PW, 2, 1);
    ctx.fillStyle = alpha(c.stroke, 0.7);
    ctx.fill();
  }

  _drawPanel(ctx, c, t) {
    drawBoard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 'a germinating seed', 1, c.labelMuted);
    const y = PANEL.y + 48;
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, CORK_AT + CORK_S);
      if (q) {
        cardText(ctx, c, 'KABIR CORKED IT', PX, y, { size: 14, muted: true, ...q });
        cardText(ctx, c, 'the burn stopped', PX, y + 34, { size: 18, ...q });
        cardText(ctx, c, 'the store is still in it', PX, y + 62, { size: 14, muted: true, ...popAt(this.age, 1.6) });
      }
      this._rule(ctx, c, y + 88);
      const q2 = popAt(this.age, CORK_AT + CORK_S + 0.2);
      if (q2) {
        cardText(ctx, c, '?', PX + 6, y + 148, { size: 46, display: true, ...q2 });
        cardText(ctx, c, 'predict first', PX + 52, y + 132, { size: 15, muted: true, ...q2 });
        cardText(ctx, c, 'oxygen or sugar?', PX + 52, y + 154, { size: 15, ...q2 });
      }
      return;
    }
    const s = this.state;
    cardText(ctx, c, 'burned so far', PX, y, { size: 15, muted: true });
    cardText(ctx, c, `${s.burned.toFixed(2)} g`, PX, y + 30, { size: 26, display: true });
    cardText(ctx, c, 'still in the seed', PX, y + 68, { size: 15, muted: true });
    cardText(ctx, c, `${s.storeLeft.toFixed(2)} g`, PX, y + 98, { size: 26, display: true });
    const lim = this.limitName;
    if (lim) {
      pill(ctx, c, `${lim} ran out first`, PX, y + 142,
        { bg: c.warning, size: 15, align: 'left', ...popAt(this._stopAt, 0.2) });
      pill(ctx, c, lim === 'oxygen' ? 'most of it is left' : 'just the shell left', PX, y + 180,
        { bg: c.labelMuted, size: 14, align: 'left', ...popAt(this._stopAt, 0.5) });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial first', PX, y + 142, { bg: c.labelMuted, size: 15, align: 'left' });
    }
  }

  _drawNails(ctx, c, t) {
    const a = this.age;
    const cards = [
      { head: 'a flame', tail: 'fuel', mark: true, at: 0.2 },
      { head: 'a seed, corked', tail: 'oxygen', mark: true, at: 0.8 },
      { head: 'a seedling, open', tail: '?', mark: null, at: 1.4 },
    ];
    cards.forEach((k, i) => {
      const q = popAt(a, k.at);
      if (!q) return;
      const y = PANEL.y + 44 + i * 92;
      drawBoard(ctx, c, PANEL.x + 8, y, PANEL.w - 16, 80, null, q.alpha);
      cardText(ctx, c, k.head, PX, y + 26, { size: 15, muted: true, ...q });
      pill(ctx, c, k.tail, PANEL.x + PANEL.w - 12, y + 58,
        { bg: k.mark ? c.good : c.accent, size: 15, align: 'right', ...q });
      cardText(ctx, c, 'the limit is', PX, y + 58, { size: 14, muted: true, ...q });
      if (k.mark) {
        ctx.save();
        ctx.globalAlpha *= q.alpha;
        drawMark(ctx, c, true, PANEL.x + PANEL.w - 28, y + 26, 0.6);
        ctx.restore();
      }
    });
    const q = popAt(a, 2.0);
    if (q) pill(ctx, c, 'the third: comes later', PX + PW / 2, PANEL.y + 332, { bg: c.accent, size: 15, ...q });
  }

  _drawHint(ctx, c, t) {
    if (this.stage === S_NAILS) return;
    if (this.stage === S_SETUP) {
      if (this._setupT > CORK_AT + CORK_S + 0.2) {
        const q = popAt(this.age, CORK_AT + CORK_S + 0.2);
        if (q) pill(ctx, c, 'what ran out in there?', HINT_X, HINT_Y, { bg: c.warning, size: 15, ...q });
      }
      return;
    }
    if (this.going) {
      pill(ctx, c, 'the seed is burning', HINT_X, HINT_Y, { bg: c.flame, size: 15 });
      return;
    }
    if (this._stopAt >= 0) return;
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then run', HINT_X, HINT_Y,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
