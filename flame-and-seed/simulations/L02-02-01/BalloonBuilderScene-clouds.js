/**
 * BalloonBuilderScene-clouds - blk-l02-02-01-s03 (explain). One paragraph per
 * beat: the two and the three, the pushing that sets them, what a pair really
 * is, the honesty card said again, and the sentence it all adds up to.
 *
 * Beats (splitSteps counts 5):
 *   0 Two     - two balloons at the knot point opposite ways: 180 degrees.
 *   1 Three   - three make a flat Y at 120, and unlike balloons the pairs push
 *               for a stronger reason: every electron is negative, so like
 *               charges repel. Each pair wears its minus sign.
 *   2 Cloud   - a pair is a blurry region, an orbital: s is one round cloud,
 *               p is two lobes on opposite sides. Flip it to hard dots to see
 *               what the cloud is replacing.
 *   3 Honesty - the Book I rings against the cloud: electrons do not circle, a
 *               shell is an energy level, the rings were a way to count.
 *   4 Nail    - four pairs push as far apart as they can: about 109 degrees,
 *               the corners of a pyramid.
 *
 * Canvas: the same knot rig as the observe scene, so the pairs the learner just
 * watched are the ones being named; two panels for the orbital pictures.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, leader, font, alpha, darken } from '../shared/StoryKit.js';
import {
  Pairs, LAY, SHAPE, PAIR_COL, drawRig, drawKnot, drawNucleus, drawBaseTriangle, drawShell,
  drawPeg, drawString, drawSCloud, drawPCloud, drawRings, drawTick, drawCross, pushArrow, tightest,
} from './BalloonKit.js';

const S_TWO = 0, S_THREE = 1, S_CLOUD = 2, S_HONEST = 3, S_NAIL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_CLOUD, dwellMs: null }],
  [{ idx: S_HONEST, dwellMs: null }],
  [{ idx: S_NAIL, dwellMs: null }],
];
const PANEL = { l: { x: 24, y: 58, w: 300, h: 334 }, r: { x: 356, y: 58, w: 300, h: 334 }, mid: 200 };
const SEED = { [S_TWO]: 12, [S_THREE]: 15, [S_NAIL]: 18 };
const STATE = {
  [S_TWO]: ['2 balloons', null], [S_THREE]: ['3 pairs', 's5'], [S_CLOUD]: ['a pair is an orbital', 's5'],
  [S_HONEST]: ['the honesty card', 'accent'], [S_NAIL]: ['4 pairs', 's5'],
};

export class BalloonBuilderSceneClouds extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Why molecules have shapes. Two pairs at a knot point opposite ways, 180 degrees; three spread into a flat Y, ' +
    '120 degrees; four point at the corners of a pyramid, about 109 degrees between any two. Balloons push apart ' +
    'because they take up space, but electron pairs push apart for a stronger reason: every electron is negative, ' +
    'so like charges repel. A pair is not a dot or a ring but a blurry cloud of where the two electrons are most ' +
    'likely to be, and the name for such a region is an orbital: the simplest is one round cloud called s, the next ' +
    'a pair of lobes on opposite sides of the nucleus called p. Electrons do not circle the nucleus, a shell is an ' +
    'energy level, and the rings from Book I were only a way to count.';

  static CONTROLS = [
    { type: 'button', id: 'push', label: 'Push again' },
    { type: 'select', id: 'draw', label: 'Draw a pair as:', options: [{ value: 'cloud', label: 'a cloud' }, { value: 'dots', label: 'two hard dots' }] },
    { type: 'button', id: 'rings', label: 'Show the Book I rings' },
  ];

  constructor(container, config) {
    super(container, config);
    this._p = new Pairs(2, 12);
    this._as = 'cloud';
    this._rings = false;
    this._k = 0;
    this._won = false;
    this._landAge = -1;
    this._deg = 0;
  }

  enter(stage) {
    // Every beat resets what it owns, so the pair model reads the same whether
    // the learner mounted straight onto this beat or walked to it: the push
    // counter restarts here, the "settled at" moment is counted from this
    // beat's own age, and the two panel beats - which draw orbital pictures
    // rather than the rig - still park the model in a fixed tied state.
    this._k = 0;
    this._won = false;
    this._landAge = -1;
    this._deg = 0;
    if (stage === S_HONEST) this._rings = false;
    if (SEED[stage] != null) this._tie(stage);
    else this._idle(stage);
  }

  _tie(stage) {
    this._p.setCount(stage === S_TWO ? 2 : stage === S_THREE ? 3 : 4, SEED[stage] + this._k++);
    this._p.spinTo = 0;
    this._landAge = -1;
    this._p.release();
  }

  /** A panel beat: the rig is not drawn, so park it tied at two. */
  _idle(stage) {
    this._p.setCount(2, 40 + stage);
    this._p.spinTo = 0;
  }

  isControlHidden(id) {
    if (id === 'push') return this.stage !== S_TWO && this.stage !== S_THREE && this.stage !== S_NAIL;
    if (id === 'draw') return this.stage !== S_CLOUD;
    if (id === 'rings') return this.stage !== S_HONEST;
    return false;
  }

  isControlDisabled(id) { return id === 'push' && this._p.busy; }

  getControlValue(id) { return id === 'draw' ? this._as : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'push') this._tie(this.stage);
    else if (id === 'draw') this._as = value === 'dots' ? 'dots' : 'cloud';
    else if (id === 'rings') this._rings = !this._rings;
    this.requestUiUpdate?.();
  }

  update(d) {
    this._p.step(d);
    if (this._p.resting) {
      if (this._landAge < 0) this._landAge = this.age;
      this._deg = this._p.deg;
    }
    if (this.stage === S_NAIL && this._p.resting && !this._won) {
      this._won = true;
      this.celebrate(LAY.knot.x, LAY.knot.y - 70, 30);
    }
  }

  busy() { return this._p.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const [label, tone] = STATE[this.stage] ?? ['', null];
    pill(ctx, c, label, 20, 30, { bg: tone ? c[tone] : c.labelMuted, size: 15, align: 'left' });
    if (this.stage === S_CLOUD) { this._drawOrbitals(ctx, c, t); return; }
    if (this.stage === S_HONEST) { this._drawHonesty(ctx, c, t); return; }
    drawCard(ctx, c, LAY.card.x, LAY.card.y, LAY.card.w, LAY.card.h);
    const K = LAY.knot;
    const clouds = this.stage !== S_TWO;
    drawString(ctx, c, LAY.peg.x, LAY.peg.y + 6, K.y - 9, t, clouds ? 0.3 : 1);
    if (!clouds) drawPeg(ctx, c, LAY.peg.x, LAY.peg.y);
    drawShell(ctx, c, K.x, K.y, clouds ? 64 : 48, 0.45);
    const P = drawRig(ctx, c, this._p, {
      x: K.x, y: K.y, t, balloonAlpha: clouds ? 0 : 1, cloudAlpha: clouds ? 1 : 0, spin: this._p.spin,
    });
    if (clouds) drawNucleus(ctx, c, K.x, K.y, 13, t);
    else drawKnot(ctx, c, K.x, K.y, 11, c.wood);
    if (clouds && this.stage === S_THREE) this._drawRepel(ctx, c, t);
    this._drawBase(ctx, c, P, K);
    this._drawReadout(ctx, c, t, P, clouds);
    this._drawHint(ctx, c, t);
  }

  /** Beat 1: the stronger reason. A shove between every pair of pairs. */
  _drawRepel(ctx, c, t) {
    const K = LAY.knot;
    const show = this._p.phase === 'pushing';
    for (let i = 0; i < this._p.n; i++) {
      for (let j = i + 1; j < this._p.n; j++) {
        const u = this._p.u[i], v = this._p.u[j];
        const ax = K.x + u[0] * 46, ay = K.y - u[1] * 46;
        const bx = K.x + v[0] * 46, by = K.y - v[1] * 46;
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        const dx = ax - bx, dy = ay - by;
        const L = Math.hypot(dx, dy) || 1;
        pushArrow(ctx, c, mx - (dx / L) * 15, my - (dy / L) * 15, mx + (dx / L) * 15, my + (dy / L) * 15,
          c.warning, show ? 0.95 : 0);
      }
    }
    if (this._landAge < 0) return;
    this._p.u.forEach((u, i) => {
      const a = Math.atan2(-u[1], u[0]);
      const q = popAt(this.age - this._landAge, i * 0.14);
      if (q) pill(ctx, c, '\u2212', K.x + Math.cos(a) * 100, K.y + Math.sin(a) * 100, { bg: PAIR_COL(c, i), size: 15, ...q });
    });
    pill(ctx, c, 'like charges repel', K.x, 368, { bg: c.warning, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
  }

  /** Beat 2: the two orbital pictures, and the hard dots they replace. */
  _drawOrbitals(ctx, c, t) {
    drawCard(ctx, c, PANEL.l.x, PANEL.l.y, PANEL.l.w, PANEL.l.h);
    drawCard(ctx, c, PANEL.r.x, PANEL.r.y, PANEL.r.w, PANEL.r.h);
    pill(ctx, c, 's', PANEL.l.x + PANEL.l.w / 2, 84, { bg: c.s7, size: 16 });
    pill(ctx, c, 'p', PANEL.r.x + PANEL.r.w / 2, 84, { bg: c.s5, size: 16 });
    const lx = PANEL.l.x + PANEL.l.w / 2, rx = PANEL.r.x + PANEL.r.w / 2;
    const cloud = this._as === 'cloud';
    if (cloud) {
      drawSCloud(ctx, c, lx, PANEL.mid, 52, c.s7, t);
      drawPCloud(ctx, c, rx, PANEL.mid, 46, c.s5, t, { ang: 0.2 });
    }
    drawNucleus(ctx, c, lx, PANEL.mid, 14, t);
    drawNucleus(ctx, c, rx, PANEL.mid, 14, t);
    if (!cloud) {
      this._drawHardPair(ctx, c, lx, PANEL.mid, c.s7, 0);
      this._drawHardPair(ctx, c, rx, PANEL.mid, c.s5, 0);
    }
    pill(ctx, c, cloud ? 'one round cloud' : 'just two dots', lx, 300, { bg: cloud ? c.labelMuted : c.bad, size: 14 });
    pill(ctx, c, cloud ? 'two lobes, opposite' : 'just two dots', rx, 300, { bg: cloud ? c.labelMuted : c.bad, size: 14 });
    pill(ctx, c, 'blurry, not solid', 340, 352, { bg: c.accent, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
  }

  /** The old way of drawing a pair: two hard dots with nothing in between. */
  _drawHardPair(ctx, c, x, y, col, ang) {
    ctx.save();
    ctx.globalAlpha *= 0.95;
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * 21, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx * 21, -1, 6, 0, Math.PI * 2);
      ctx.fillStyle = c.label;
      ctx.fill();
    }
    ctx.restore();
    drawCross(ctx, c, x + 42, y - 38, c.bad, 1);
  }

  /** Beat 3: the Book I rings, and the cloud that replaces them. */
  _drawHonesty(ctx, c, t) {
    drawCard(ctx, c, PANEL.l.x, PANEL.l.y, PANEL.l.w, PANEL.l.h);
    drawCard(ctx, c, PANEL.r.x, PANEL.r.y, PANEL.r.w, PANEL.r.h);
    pill(ctx, c, 'Book I', PANEL.l.x + PANEL.l.w / 2, 84, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'now', PANEL.r.x + PANEL.r.w / 2, 84, { bg: c.good, size: 15 });
    const lx = PANEL.l.x + PANEL.l.w / 2, rx = PANEL.r.x + PANEL.r.w / 2;
    drawRings(ctx, c, lx, PANEL.mid, [2, 8, 4], t);
    drawNucleus(ctx, c, lx, PANEL.mid, 14, t);
    drawCross(ctx, c, lx + 48, PANEL.mid - 46, c.bad, 1.1);
    if (this._rings) drawRings(ctx, c, rx, PANEL.mid, [2, 8, 4], t, { a: 0.45 });
    if (this._as === 'dots') this._drawHardPair(ctx, c, rx, PANEL.mid, c.s7, 0);
    else drawSCloud(ctx, c, rx, PANEL.mid, 52, c.s7, t);
    drawNucleus(ctx, c, rx, PANEL.mid, 14, t);
    drawTick(ctx, c, rx + 48, PANEL.mid - 46, c.good, 1.1);
    pill(ctx, c, 'not circles', lx, 300, { bg: c.bad, size: 15 });
    pill(ctx, c, 'a way to count', lx, 344, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'likely to be here', rx, 300, { bg: c.good, size: 15 });
    pill(ctx, c, 'a shell = energy level', rx, 344, { bg: c.accent, size: 14 });
  }

  /** The triangle under a settled pyramid of four. */
  _drawBase(ctx, c, P, K) {
    if (this._p.n !== 4 || !this._p.resting || this._p.up < 0.9) return;
    const a = ((this._p.up - 0.9) / 0.1) * 0.9;
    const low = P.slice().sort((p, q) => q.y - p.y).slice(0, 3).map((p) => {
      const ang = Math.atan2(p.y - K.y, p.x - K.x);
      return { x: p.x + Math.cos(ang) * 44, y: p.y + Math.sin(ang) * 44 };
    });
    drawBaseTriangle(ctx, c, low, a);
    const left = low.reduce((m, p) => (p.x < m.x ? p : m), low[0]);
    pill(ctx, c, 'triangle base', 168, 322, { bg: c.accent, size: 14, alpha: a });
    leader(ctx, 232, 322, left.x, left.y, c.accent, 0.4 * a);
  }

  /** The one number this beat is about, in a card on the left. */
  _drawReadout(ctx, c, t, P, clouds) {
    const A = LAY.angle;
    drawCard(ctx, c, A.x, A.y, A.w, A.h);
    pill(ctx, c, clouds ? 'between any two' : 'the angle', A.x + A.w / 2, A.y + 24, { bg: c.labelMuted, size: 14 });
    const resting = this._p.resting;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (resting) {
      const q = popAt(this.age - this._landAge, 0.1);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, Math.round(30 * (q ? q.scale : 1)), true);
      ctx.fillText(`${this._deg}\u00b0`, A.x + A.w / 2, A.y + 68);
      pill(ctx, c, SHAPE[this._p.n].look, A.x + A.w / 2, A.y + 114, { bg: c.s3, size: 14 });
    } else {
      pill(ctx, c, 'spreading', A.x + A.w / 2, A.y + 68, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
      pill(ctx, c, 'pushing apart', A.x + A.w / 2, A.y + 114, { bg: c.labelMuted, size: 14 });
    }
    if (this._p.n <= 3 && Math.abs(this._p.spin) < 0.01) {
      const { pair } = tightest(this._p.u);
      this._arc(ctx, c, P[pair[0]], P[pair[1]], LAY.knot.x, LAY.knot.y, clouds ? 88 : 80);
      leader(ctx, A.x + A.w, A.y + 30, P[pair[0]].x, P[pair[0]].y, c.accent, 0.4);
    }
  }

  /** The angle mark: a dashed line out along each end, and the arc between. */
  _arc(ctx, c, a, b, cx, cy, r) {
    const a0 = Math.atan2(a.y - cy, a.x - cx);
    let d = Math.atan2(b.y - cy, b.x - cx) - a0;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    for (const ang of [a0, a0 + d]) {
      ctx.moveTo(cx + Math.cos(ang) * (r - 12), cy + Math.sin(ang) * (r - 12));
      ctx.lineTo(cx + Math.cos(ang) * (r + 8), cy + Math.sin(ang) * (r + 8));
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a0 + d, d < 0);
    ctx.stroke();
    ctx.restore();
  }

  _drawHint(ctx, c, t) {
    let text;
    if (this._p.busy) text = 'watch them push apart';
    else if (this.stage === S_THREE) text = 'push again: they shove';
    else if (this.stage === S_NAIL) text = 'push again, or turn it';
    else text = 'push again';
    pill(ctx, c, text, 656, LAY.hintY, { bg: c.accent, size: 15, align: 'right', scale: this._p.busy ? 1 : 1 + 0.04 * Math.sin(t * 5) });
  }
}
