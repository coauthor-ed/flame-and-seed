/**
 * BeadLinkerScene - blk-l04-04-02-s02 (observe). The learner joins two sugar
 * rings by hand: pick the two rings, bring the reacting hydroxyls together, and
 * catch the water that leaves. Three beats, one sugar each - malt, table, milk.
 * On the last beat a water goes back into the link and the pair comes apart.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens     - rings and hydroxyls drawn far bigger than life; the link forms
 *                only where two hydroxyls meet; the cutter is not drawn, you do
 *                its job by hand.
 *   1 Malt     - glucose + glucose: join, catch the water, malt sugar.
 *   2 Table    - glucose + fructose: join, catch the water, table sugar.
 *   3 Milk     - glucose + galactose: join, catch the water, milk sugar.
 *   4 Split    - one water back at the link of table sugar: watch it come apart.
 *
 * Canvas: two rings closing on a link, a water in flight and a dish to catch it
 * in, are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, drawWall, drawShelf } from '../shared/StoryKit.js';
import {
  SUGAR_KEYS, SUGARS, pairProduct, Linker, drawSugar, drawWater, drawBridge, drawTray, drawO, drawMark,
  OH_R, JOIN_DUR,
} from './BeadLinkerKit.js';

const S_LENS = 0, S_MALT = 1, S_SUC = 2, S_LACT = 3, S_SPLIT = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_MALT, dwellMs: null }],
  [{ idx: S_SUC, dwellMs: null }],
  [{ idx: S_LACT, dwellMs: null }],
  [{ idx: S_SPLIT, dwellMs: null }],
];

// What each beat is after, and the two rings it starts from.
const GOAL = {
  [S_MALT]: { a: 'glucose', b: 'glucose', want: 'maltose', chip: 'make: malt sugar' },
  [S_SUC]: { a: 'glucose', b: 'fructose', want: 'sucrose', chip: 'make: table sugar' },
  [S_LACT]: { a: 'glucose', b: 'galactose', want: 'lactose', chip: 'make: milk sugar' },
  [S_SPLIT]: { a: 'glucose', b: 'fructose', chip: 'one water, at the link' },
};
const SPOT = {
  homeA: { x: 200, y: 320 },
  homeB: { x: 480, y: 320 },
  bridgeAt: { x: 340, y: 330 },
  catchAt: { x: 596, y: 132 },
  floorAt: { x: 330, y: 450 },
};
const TRAY = { x: 596, y: 132 };

export class BeadLinkerScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: the runs are covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Two sugar rings are joined by hand. Pick glucose, fructose or galactose for each ring, press join, and the ' +
    'two hydroxyls that meet collapse into one oxygen bridge while a water flies out; catch it in the dish and ' +
    'glucose with glucose makes maltose, glucose with fructose makes sucrose, glucose with galactose makes ' +
    'lactose. This is the join as it is written on paper; in a cell a carrier leaves instead of a water, as you will see ' +
    'later. Add one water back at the link of the sucrose and the two rings come apart again.';

  static CONTROLS = [
    { type: 'select', id: 'a', label: 'First ring:', options: SUGAR_KEYS.map((k) => ({ value: k, label: SUGARS[k].name })) },
    { type: 'select', id: 'b', label: 'Second ring:', options: SUGAR_KEYS.map((k) => ({ value: k, label: SUGARS[k].name })) },
    { type: 'button', id: 'join', label: 'Bring them together' },
    { type: 'button', id: 'catch', label: 'Catch the water' },
    { type: 'button', id: 'add', label: 'Add one water' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lk = new Linker();
    this._a = 'glucose';
    this._b = 'glucose';
    this._caught = 0;
    this._lost = 0;
    this._madeAt = -1;
    this._verdictAt = -1;
    this._verdict = null;
    this._canCatch = false;
    this._rebuild();
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill(); g.beginPath(); g.arc(x + 13, y - 7, 5, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill(); },
        text: 'rings with -OH sticking out' },
      { icon: (g, x, y) => { g.strokeStyle = c.accent; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 13, y + 8); g.lineTo(x - 2, y - 4); g.lineTo(x + 13, y + 8); g.stroke(); },
        text: 'a link only where two -OH meet' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.strokeStyle = c.warning; g.lineWidth = 3; g.stroke(); g.beginPath(); g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y + 6); g.stroke(); },
        text: 'no cutter: you join by hand' },
    ];
  }

  _rebuild() {
    const split = this.stage === S_SPLIT;
    const from = this._caught > 0 ? SPOT.catchAt : SPOT.floorAt;
    this._lk.reset(this._a, this._b, {
      ...SPOT, joined: split, fromAt: from, catchAt: this._caught > 0 ? SPOT.catchAt : from,
    });
    this._madeAt = -1;
    this._verdictAt = -1;
    this._verdict = null;
  }

  enter(stage) {
    if (stage === S_SPLIT) {
      this._a = 'glucose';
      this._b = 'fructose';
      this._lk.reset('glucose', 'fructose', { ...SPOT, joined: true, fromAt: SPOT.catchAt, catchAt: SPOT.catchAt });
    } else {
      this._a = 'glucose';
      this._b = 'glucose';
      this._lk.reset('glucose', 'glucose', SPOT);
    }
    this._madeAt = -1;
    this._verdictAt = -1;
    this._verdict = null;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_SPLIT) return id !== 'add';
    return id === 'add';
  }

  isControlDisabled(id) {
    const lk = this._lk;
    if (id === 'join') return lk.busy;
    if (id === 'catch') return !lk.catchable;
    if (id === 'add') return lk.busy;
    return lk.busy;                      // no changing the rings mid-run
  }

  getControlValue(id) {
    if (id === 'a') return this._a;
    if (id === 'b') return this._b;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const lk = this._lk;
    if (id === 'a' || id === 'b') {
      if (id === 'a') this._a = value; else this._b = value;
      this._rebuild();
    } else if (id === 'join') {
      lk.join();
    } else if (id === 'add') {
      lk.split();
    } else if (id === 'catch') {
      if (lk.catch()) this._caught += 1;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const lk = this._lk;
    if (lk.busy) return;
    // a tap on either reacting hydroxyl joins, or on a joined pair splits it
    const po = lk.pose();
    const near = (x, y, px, py) => Math.hypot(x - px, y - py) < 30;
    if (this.stage === S_SPLIT) {
      if (near(p.x, p.y, po.brx, po.bry)) { lk.split(); this.requestUiUpdate?.(); }
    } else if (lk.phase === 'idle' && (near(p.x, p.y, po.rx, po.ry) || near(p.x, p.y, po.sx, po.sy))) {
      lk.join();
      this.requestUiUpdate?.();
    } else if (lk.phase === 'idle' && (near(p.x, p.y, po.ax, po.ay) || near(p.x, p.y, po.bx, po.by))) {
      lk.join();
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    const ev = this._lk.step(d);
    const can = this._lk.catchable;
    if (can !== this._canCatch) { this._canCatch = can; this.requestUiUpdate?.(); }
    if (!ev) return;
    const lk = this._lk;
    if (ev === 'met' || ev === 'in') { this._madeAt = -1; this._verdictAt = -1; this._verdict = null; }
    if (ev === 'linked') this._madeAt = this.age;
    if (ev === 'water') {
      if (!lk.caught) this._lost += 1;
      this._judge();
    }
    if (ev === 'apart') {
      this._verdict = { text: 'two rings again', mark: 'tick', col: 'good' };
      this._verdictAt = this.age;
      this.celebrate(340, 250);
    }
    this.requestUiUpdate?.();
  }

  /** The beat's sugar, marked against what the learner actually joined. */
  _judge() {
    const want = GOAL[this.stage]?.want;
    const got = lk0(this._lk);
    if (want && got === want) {
      this._verdict = { text: `${this._alt(want)}: right`, mark: 'tick', col: 'good' };
      this.celebrate(340, 250);
    } else if (got) {
      this._verdict = { text: `made ${got} instead`, mark: 'cross', col: 'warning' };
    } else {
      this._verdict = { text: 'not one you know', mark: 'cross', col: 'warning' };
    }
    this._verdictAt = this.age;
  }

  _alt(key) {
    for (const p of [pairProduct('glucose', 'glucose'), pairProduct('glucose', 'fructose'), pairProduct('glucose', 'galactose')]) {
      if (p && p.key === key) return p.alt;
    }
    return key;
  }

  busy() { return this._lk.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 470);
    const lk = this._lk;
    const po = lk.pose();
    const p = lk.plan;
    const goal = GOAL[this.stage];
    const split = lk.dir === 'split';

    drawTray(ctx, c, TRAY.x, TRAY.y, this._caught, t);
    pill(ctx, c, `caught ${this._caught}`, TRAY.x, 194, { bg: c.s1, size: 15 });
    if (this._lost) pill(ctx, c, `on the bench: ${this._lost}`, TRAY.x, 226, { bg: c.warning, size: 15 });

    // the two rings, and what is or is not left of their reacting hydroxyls
    const st = this._groups(split, po.k);
    const mood = lk.joined ? 'happy' : 'neutral';
    drawSugar(ctx, c, p.aKey, po.ax, po.ay, p.rotA, { ...st.a, t, face: true, faceScale: 1.6, react: st.react ? p.aSub.id : null, mood });
    drawSugar(ctx, c, p.bKey, po.bx, po.by, p.rotB, { ...st.b, t, face: true, faceScale: 1.6, react: st.react ? p.bSub.id : null, mood });
    // the two -OH groups, once they have met, travel on as one and fade away
    if (!split && (lk.phase === 'link' || (lk.phase === 'meet' && po.k >= 0.72))) {
      const u = lk.phase === 'link' ? lk.t / JOIN_DUR.link : (po.k - 0.72) / 0.28;
      const mx = (po.rx + po.sx) / 2, my = (po.ry + po.sy) / 2;
      drawO(ctx, c, mx + (po.brx - mx) * u, my + (po.bry - my) * u, OH_R, 'OH', 1 - u);
    }
    drawBridge(ctx, c, po.brx, po.bry, po.vA, po.vB, po.bk, t);

    // the water, and where it is
    if (lk.water === 'flight') drawWater(ctx, c, lk.wx, lk.wy, 1, t, { mood: lk.caught ? 'happy' : 'neutral' });
    if (lk.water === 'landed') {
      drawWater(ctx, c, lk.wx, lk.wy, 0.9, t, { mood: 'sad' });
      const wp = pill(ctx, c, 'water lost', 170, 450, { bg: c.warning, size: 15 });
      leader(ctx, wp.x0 + wp.w + 4, 450, lk.wx - 34, lk.wy, c.warning, 0.9);
    }

    if (this.stage === S_LENS) return;

    // the two chips that name what is on the bench
    const made = split ? lk.joined : (lk.phase === 'link' || lk.phase === 'leave' || lk.phase === 'done');
    const prod = lk.product;
    const stateText = made
      ? (prod ? prod.name : 'joined')
      : `${SUGARS[p.aKey].name} + ${SUGARS[p.bKey].name}`;
    pill(ctx, c, stateText, 16, 30, { bg: made && prod ? c[prod.col] : c.s4, size: 15, align: 'left' });
    if (goal) pill(ctx, c, goal.chip, 16, 70, { bg: c.accent, size: 15, align: 'left' });

    const closing = lk.phase === 'meet' && po.k < 0.72;
    if (!made && (lk.phase === 'idle' || closing)) {
      const q = pill(ctx, c, 'joins here', 340, 150, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      leader(ctx, 340 - q.w * 0.26, 150 + q.h / 2, po.rx, po.ry, c.accent, 0.85);
      leader(ctx, 340 + q.w * 0.26, 150 + q.h / 2, po.sx, po.sy, c.accent, 0.85);
    }
    if (lk.phase === 'link') pill(ctx, c, 'one O bridge', 340, 150, { bg: c.warning, size: 15 });
    if (lk.phase === 'leave') pill(ctx, c, 'a water leaves', 340, 150, { bg: c.s1, size: 15 });
    if (split && lk.phase === 'idle') {
      ctx.save();
      ctx.beginPath(); ctx.arc(po.brx, po.bry, 22, 0, Math.PI * 2);
      ctx.setLineDash([5, 5]); ctx.lineDashOffset = -t * 12;
      ctx.lineWidth = 3; ctx.strokeStyle = c.accent; ctx.stroke();
      ctx.restore();
      const q = pill(ctx, c, 'the link', 340, 150, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      leader(ctx, 340, 150 + q.h / 2, po.brx, po.bry - 20, c.accent, 0.85);
    }
    if (this._madeAt >= 0) {
      const q = popAt(this.age - this._madeAt, 0.12);
      const name = prod ? prod.name : 'joined';
      if (q) pill(ctx, c, name, 340, 200, { bg: prod ? c[prod.col] : c.labelMuted, size: 17, display: true, ...q });
    }
    if (this._verdictAt >= 0 && this._verdict) {
      const q = popAt(this.age - this._verdictAt, 0);
      if (q) {
        const b = pill(ctx, c, this._verdict.text, 348, 244, { bg: c[this._verdict.col], size: 15, ...q });
        drawMark(ctx, c, b.x0 - 15, 244, 0.9 * (q.scale ?? 1), this._verdict.mark, c[this._verdict.col]);
      }
    }
    const hint = this._hint(c);
    if (hint) pill(ctx, c, hint.text, 490, 444, { bg: hint.bg, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  /** What is left of each reacting hydroxyl on this frame. */
  _groups(split, k) {
    const lk = this._lk;
    const p = lk.plan;
    const away = { a: { hide: [p.aSub.id] }, b: { hide: [p.bSub.id] } };
    const full = { a: {}, b: {} };
    if (!split) {
      if (lk.phase === 'idle' || (lk.phase === 'meet' && k < 0.72)) return { ...full, react: true };
      return { ...away, react: false };
    }
    // joined: the two reacting groups are the one bridge oxygen, until the cut
    if (lk.phase === 'idle' || lk.phase === 'in') return { ...away, react: false };
    if (lk.phase === 'cut' && lk.t < JOIN_DUR.link * 0.6) return { ...away, react: false };
    return { ...full, react: false };
  }

  _hint(c) {
    const lk = this._lk;
    if (lk.busy) {
      if (lk.catchable) return { text: 'catch the water', bg: c.accent };
      if (lk.phase === 'meet' || lk.phase === 'in') return { text: this.stage === S_SPLIT ? 'water going in' : 'rings coming together', bg: c.accent };
      return null;
    }
    if (this.stage === S_SPLIT) return { text: 'add one water', bg: c.accent };
    if (lk.phase === 'done') return { text: 'join them again', bg: c.accent };
    return { text: 'join them', bg: c.accent };
  }
}

/** The disaccharide this pair makes, or null. */
function lk0(l) { return l.product ? l.product.name : null; }
