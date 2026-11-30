/**
 * BalloonBuilderScene-no-repulsion - blk-l02-02-01-s05 (what-if). Kabir's world
 * with the repulsion switched off: the four clouds drift wherever the last shove
 * left them, cross straight through each other, and every molecule ends up a
 * different shape. Turn the dial back and the same shape comes back for good.
 *
 * Beats (the slide's STEP ids, 3):
 *   0 setup - four pairs at a nucleus and the question, with every control
 *             hidden so the prediction comes before the world does.
 *   1 run   - the dial. No repulsion ON scatters the clouds on every shove and
 *             files the shape it left on the shelf; OFF puts the real repulsion
 *             back, wipes that shelf and files the pyramid the pairs settle
 *             into instead.
 *   2 nails - the filed shape stays on the shelf, and the real world's two short
 *             takeaways pop: like charges repel, and the same shape every time.
 *             In Kabir's world the takeaway is his instead: no two match.
 *
 * Canvas: clouds wandering over a sphere is continuous motion; the shelf of
 * filed shapes is the record the learner compares.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, drawShelf, pill, popAt, mix, alpha, darken, lighten } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Drift, Pairs, PAIR_COL, proj, drawCloud, drawNucleus, drawShell, drawBaseTriangle, drawTick, drawCross, sparkle,
} from './BalloonKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const CARD = { x: 24, y: 58, w: 380, h: 322 };
const KNOT = { x: 214, y: 226 };
const R_CLOUD = 66;
const SHELF = { y: 452, x0: 40, x1: 430, slots: [78, 148, 218, 288, 358] };
const SIDE = { x: 452, y: 112, w: 204 };
const KABIR = { x: 556, y: 508, s: 0.55 };
const SHOTS = 8;                    // dots in the crossed-through tally

export class BalloonBuilderSceneNoRepulsion extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s world with the repulsion switched off. Four electron pairs start out at a nucleus. With no repulsion ' +
    'they drift anywhere: every shove sends them off on their own heading, they cross straight through each other, ' +
    'and they come to rest wherever that last shove left them, so every molecule is a different shape from every ' +
    'other molecule of the same kind. With the repulsion back on, the same four pairs push as far apart as they can, ' +
    'settle into the same pyramid every time, and about 109 degrees separate any two of them.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'No repulsion: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'No repulsion: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'nudge', label: 'Nudge them' },
  ];

  constructor(container, config) {
    super(container, config);
    this._d = new Drift(4, 5);
    this._p = new Pairs(4, 21);
    this.mode = 'off';
    this._dialled = false;
    this._shelf = [];
    this._pFiled = false;
    this._clash = -1;
    this._jumbled = false;
    this._won = false;
  }

  enter(stage) {
    // A learner who has not touched the dial yet gets the same fresh record on
    // every beat, so the shelf reads the same whether they mounted straight
    // onto the payoff beat or watched the earlier ones. Once they have dialled,
    // the world they chose and the shelf they filled are theirs to carry.
    if (stage === S_SETUP) this._dialled = false;
    if (!this._dialled) {
      this._d.tie(4, 5);
      this._shelf = [];
      this._pFiled = false;
      this._clash = -1;
      this._jumbled = false;
      this._won = false;
      this.mode = 'off';
      this._p.setCount(4, 21);
      this._p.spinTo = 0;
      if (stage !== S_SETUP) this._p.release();   // at setup, neither world is shown yet
      return;
    }
    this._d.tie(4, 5);
    this._p.setCount(4, 21);
    this._p.spinTo = 0;
    this._p.release();
  }

  _mode(m) {
    this.mode = m;
    if (m === 'on') {
      this._d.tie(4, 5);
      this._d.nudge();
    } else {
      this._shelf = [];                // Kabir's jumbles do not follow us back
      this._pFiled = false;
      this._p.setCount(4, 21);
      this._p.spinTo = 0;
      this._p.release();
    }
  }

  /** The world on show: the drift on setup, then whichever side of the dial. */
  get _w() { return (this.stage === S_SETUP || this.mode === 'on') ? this._d : this._p; }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'nudge' && (this.mode !== 'on' || this._d.busy); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      this._dialled = true;
      this._mode(id);
      if (id === 'off' && this._jumbled) this._checkWin();
    } else if (id === 'nudge') this._d.nudge();
    this.requestUiUpdate?.();
  }

  _checkWin() {
    if (this._won || !this._jumbled || !this._p.resting) return;
    this._won = true;
    this.celebrate(KNOT.x, KNOT.y - 60, 30);
    this.requestUiUpdate?.();
  }

  update(d) {
    const before = this._d.crossed;
    this._w.step(d);
    if (this._d.crossed !== before) this._clash = 0;
    if (this._clash >= 0) this._clash += d;
    this._file();
    if (this.mode === 'off') this._checkWin();
  }

  /**
   * The record on the shelf. Both worlds file what they settled on, and only
   * when they have settled: one silhouette per shove in Kabir's world, each a
   * new jumble, and one per run in the real world, the same pyramid. Nothing is
   * filed at the setup beat, where neither world has been shown yet.
   */
  _file() {
    if (this.stage === S_SETUP) return;
    if (this.mode === 'on') {
      if (this._d.resting && this._shelf.length < 5
        && this._shelf[this._shelf.length - 1]?.sig !== this._d.shape) {
        this._shelf.push({ sig: this._d.shape, u: this._d.u.map((v) => v.slice()) });
        if (this._shelf.length > 1) this._jumbled = true;
      }
      return;
    }
    if (!this._p.resting) { this._pFiled = false; return; }
    if (this._pFiled || this._shelf.length >= 5) return;
    this._pFiled = true;
    this._shelf.push({ sig: this._p.shape, u: this._p.u.map((v) => v.slice()) });
  }

  busy() { return this._w.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    drawShell(ctx, c, KNOT.x, KNOT.y, R_CLOUD, 0.45);
    const w = this._w;
    w.u.forEach((u, i) => {
      const p = proj(u, w.spin, KNOT.x, KNOT.y, R_CLOUD);
      drawCloud(ctx, c, p.x, p.y, Math.atan2(p.y - KNOT.y, p.x - KNOT.x), p.s, PAIR_COL(c, i), t);
    });
    if (this.mode === 'off' && w.resting) this._drawBase(ctx, c, w);
    drawNucleus(ctx, c, KNOT.x, KNOT.y, 14, t);
    if (this._clash >= 0 && this._clash < 0.7) this._clashFlash(ctx, c);
    this._drawSide(ctx, c, t);
    this._drawShelf(ctx, c);
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, this._mood(), t);
    if (this.stage === S_SETUP) return;
    this._drawHint(ctx, c, t);
  }

  /** The triangle the three lower ends stand on: the shape the real world keeps. */
  _drawBase(ctx, c, w) {
    if (w.up < 0.9) return;
    const pts = w.u.slice().sort((a, b) => a[1] - b[1]).slice(0, 3)
      .map((u) => proj(u, w.spin, KNOT.x, KNOT.y, R_CLOUD * 1.45));
    drawBaseTriangle(ctx, c, pts, ((w.up - 0.9) / 0.1) * 0.85);
  }

  _mood() {
    if (this.stage === S_SETUP) return 'think';
    if (this.mode === 'on') return 'oops';
    return this._won ? 'proud' : 'think';
  }

  /** The flash where two clouds pass through each other. */
  _clashFlash(ctx, c) {
    let best = 9, at = null;
    const w = this._w;
    for (let i = 0; i < w.n; i++) {
      for (let j = i + 1; j < w.n; j++) {
        const d = Math.hypot(w.u[i][0] - w.u[j][0], w.u[i][1] - w.u[j][1], w.u[i][2] - w.u[j][2]);
        if (d < best) {
          best = d;
          const a = proj(w.u[i], w.spin, KNOT.x, KNOT.y, R_CLOUD);
          const b = proj(w.u[j], w.spin, KNOT.x, KNOT.y, R_CLOUD);
          at = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        }
      }
    }
    if (!at) return;
    const a = 1 - this._clash / 0.7;
    sparkle(ctx, at.x, at.y, 16 + 26 * (1 - a), alpha(c.warning, a));
  }

  /** The dial's position, what the last shove left, and the crossings tally. */
  _drawSide(ctx, c, t) {
    pill(ctx, c, this.stage === S_SETUP ? 'Kabir\'s world' : (this.mode === 'on' ? 'no repulsion: ON' : 'repulsion: ON'),
      SIDE.x + 16, 84, { bg: this.mode === 'on' ? c.warning : c.good, size: 14, align: 'left' });
    drawCard(ctx, c, SIDE.x, SIDE.y, SIDE.w, 150);
    const mid = SIDE.x + SIDE.w / 2;
    pill(ctx, c, this.stage === S_SETUP ? 'nothing pushed yet' : 'last shove',
      SIDE.x + 16, SIDE.y + 24, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict:', mid, SIDE.y + 68, { bg: c.warning, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
      pill(ctx, c, 'four pairs, what shape?', mid, SIDE.y + 106, { bg: c.warning, size: 14 });
      return;
    }
    if (this.mode === 'on') {
      pill(ctx, c, 'no two match', mid, SIDE.y + 64, { bg: c.warning, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
    } else {
      pill(ctx, c, this._shelf.length ? 'one shape, every time' : 'nothing filed yet', mid, SIDE.y + 64,
        { bg: this._shelf.length ? c.good : c.labelMuted, size: 15 });
    }
    pill(ctx, c, 'crossed through', SIDE.x + 16, SIDE.y + 100, { bg: c.labelMuted, size: 14, align: 'left' });
    const n = Math.min(this._d.crossed, SHOTS);
    for (let i = 0; i < SHOTS; i++) {
      const x = SIDE.x + 24 + i * 20;
      dot(ctx, x, SIDE.y + 128, i < n ? c.warning : mix(c.bgSurface, c.labelMuted, 0.55), i < n ? 5 : 4);
    }
    if (this.stage === S_NAILS) {
      // Each takeaway belongs to one world only. A learner sitting in Kabir's
      // world must not be handed the real world's conclusion, and the other way.
      const q = popAt(this.age, 0.3);
      const q2 = popAt(this.age, 0.9);
      if (this.mode === 'on') {
        if (q) pill(ctx, c, 'no two match', mid, 319, { bg: c.warning, size: 15, ...q });
      } else {
        if (q) pill(ctx, c, 'like charges repel', mid, 300, { bg: c.good, size: 15, ...q });
        if (q2) pill(ctx, c, 'same shape every time', mid, 338, { bg: c.accent, size: 15, ...q2 });
      }
    }
  }

  /**
   * The shelf: one silhouette filed per settle, all at the same viewing angle.
   * It is the record of the world on show and nothing else, so a world with no
   * repulsion fills it with a row of jumbles, and the way back to the real
   * world wipes it before the pairs file the one shape they always settle into.
   */
  _drawShelf(ctx, c) {
    drawShelf(ctx, c, SHELF.x0 - 16, SHELF.x1 + 16, SHELF.y);
    pill(ctx, c, 'shapes so far', SHELF.x0 - 16, SHELF.y - 50, { bg: c.labelMuted, size: 14, align: 'left' });
    if (!this._shelf.length) {
      pill(ctx, c, 'none yet', 250, SHELF.y - 50, { bg: c.labelMuted, size: 14 });
      return;
    }
    this._shelf.forEach((entry, i) => {
      const x = SHELF.slots[i];
      const y = SHELF.y - 6;
      entry.u.forEach((v, k) => {
        const p = proj(v, 0, x, y, 28);
        ctx.save();
        ctx.strokeStyle = PAIR_COL(c, k);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.restore();
        dot(ctx, p.x, p.y, PAIR_COL(c, k), 4);
      });
      dot(ctx, x, y, c.s6, 5);
    });
    if (this._shelf.length > 1) {
      const x = SHELF.slots[this._shelf.length - 1] + 30;
      const same = new Set(this._shelf.map((e) => e.sig)).size === 1;
      if (same) drawTick(ctx, c, x, SHELF.y - 22, c.good);
      else drawCross(ctx, c, x, SHELF.y - 22, c.bad);
    }
  }

  _drawHint(ctx, c, t) {
    let text, bg = c.accent;
    if (this._w.busy) text = this.mode === 'on' ? 'watch them drift' : 'watch them push apart';
    else if (this.stage === S_RUN && !this._dialled) text = 'turn the dial';
    else if (this.mode === 'on') { text = this._jumbled ? 'now the other way' : 'nudge them again'; bg = this._jumbled ? c.good : c.accent; }
    else text = 'turn the dial to compare';
    pill(ctx, c, text, 24, 496, { bg, size: 15, align: 'left', scale: bg === c.accent && !this._w.busy ? 1 + 0.04 * Math.sin(t * 5) : 1 });
  }
}

/** A small filled dot with its cushion, for the tally and the silhouettes. */
function dot(ctx, x, y, col, r = 5) {
  ctx.beginPath();
  ctx.arc(x, y + 1.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r - 0.8, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
}
