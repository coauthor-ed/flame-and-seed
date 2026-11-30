/**
 * FeedbackFactoryScene-labelled - blk-l05-04-05-s03 (explain). One enzyme, big,
 * with both of its pockets named: the active site it works in, and the notch on
 * the far side that the pipeline's own product sits in. Send product in and
 * watch the fold bend, the pocket squeeze and the line slow.
 *
 * Beats (splitSteps counts 5):
 *   0 Two pockets - the active site and the notch get their name tags.
 *   1 Allosteric - a molecule in the notch changes the shape: allosteric.
 *   2 Its own product - the balls that come back are the line's own output.
 *   3 The whole loop - one script: fill, bend, slow, use up, relax. Celebrate
 *                    when the learner has seen the notch full and then empty.
 *   4 The same idea, a body - the same line, a thermometer instead of a crate,
 *                    the seedling, and the thermostat Book VII builds on.
 *
 * Canvas: balls flowing in, a fold bending and relaxing, a column of mercury
 * moving inside a green band are all continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, leader, mix, rr, ellipse, lighten, darken, drawCard } from '../shared/StoryKit.js';
import {
  Notch, STAGE, drawBench, drawHopper, drawEnzyme, drawLine, drawMiniCrate,
  drawPanel, drawThermoTube, drawDial, ball,
} from './FeedbackKit.js';

const S_POCKETS = 0, S_ALLO = 1, S_OWN = 2, S_LOOP = 3, S_BODY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_POCKETS, dwellMs: null }],
  [{ idx: S_ALLO, dwellMs: null }],
  [{ idx: S_OWN, dwellMs: null }],
  [{ idx: S_LOOP, dwellMs: null }],
  [{ idx: S_BODY, dwellMs: null }],
];

const LOOP_S = 11;          // the scripted cycle on the summary beat
const BODY_S = 12;          // the thermostat cycle on the last beat
const SCRIPT = [[0, 0.1], [1.6, 1], [5.2, 0.95], [7.2, 0.05], [9.2, 0.85], [11, 0.2]];

function scriptAt(t) {
  let v = SCRIPT[0][1];
  for (const [s, u] of SCRIPT) if (t >= s) v = u;
  return v;
}

export class FeedbackFactorySceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One large enzyme with two pockets. Balls of the pipeline\'s own product drift back from the crate and dock in ' +
    'the notch on the far side; the fold bends, the active site on the other side squeezes shut, and the line slows. ' +
    'When the product is used up the notch empties, the enzyme relaxes and the line runs full again. A molecule ' +
    'binding somewhere other than the active site and changing the enzyme\'s shape is allostery; when that molecule ' +
    'is the pipeline\'s own product, the pipeline throttles itself. The last beat shows the same line feeding a ' +
    'thermometer that stays inside its green band: the thermostat idea.';

  static CONTROLS = [
    { type: 'slider', id: 'level', label: 'Product around it:', min: 0, max: 100, step: 5, value: 0 },
    { type: 'button', id: 'dose', label: 'Send product in' },
  ];

  constructor(container, config) {
    super(container, config);
    this._n = new Notch();
    this._want = 0;
    this._loopT = 0;
    this._full = false;
    this._empty = false;
    this._won = false;
    this._rate = 100;
    this._h = 0;
    this._made = 0;
    this._shown = 0;
  }

  enter(stage) {
    this._n.fresh();
    this._want = 0;
    this._loopT = 0;
    this._full = false;
    this._empty = false;
    // the celebration latch belongs to the beat that fires it: leaving it set
    // would carry the verdict into the next beat, so a learner who watched the
    // loop to its end would arrive at the body beat already "won"
    this._won = false;
    this._rate = 100;
    this._h = 0;
    this._made = 0;
    this._shown = 0;
    if (stage === S_OWN || stage === S_LOOP) this._n.set(0.55, 3.4);
    if (stage === S_LOOP) this._n.pulse = LOOP_S;
  }

  isControlHidden() { return this.stage === S_BODY; }
  isControlDisabled() { return this.stage === S_LOOP || this._n.pulse > 0; }

  getControlValue(id) { return id === 'level' ? this._want * 100 : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'level') { this._want = value / 100; this._n.set(this._want, 3.2); }
    else if (id === 'dose') { this._want = this._want > 0.5 ? 0 : 0.85; this._n.set(this._want, 3.4); }
    this.requestUiUpdate?.();
  }

  update(d) {
    // the script clocks stop at their end, so the model is identical once the
    // loop parks and a control wakes it again
    if (this.stage === S_LOOP) {
      if (this._loopT < LOOP_S) {
        this._loopT += d;
        this._n.set(scriptAt(this._loopT), 0.2);
        if (this._n.level > 0.7) this._full = true;
        if (this._n.level < 0.2) this._empty = true;
        if (this._full && this._empty && !this._won) {
          this._won = true;
          this.celebrate(STAGE.enzyme.x + 60, STAGE.enzyme.y - 90, 28);
        }
      }
      this._hold(d);
      this._n.step(d, d);
      return;
    }
    if (this.stage === S_BODY) {
      if (this._loopT < BODY_S) {
        this._loopT += d;
        this._n.set(0.2 + 0.6 * (0.5 + 0.5 * Math.sin(this._loopT * 0.8)), 0.2);
      }
      this._n.step(d, d);
      return;
    }
    this._n.step(d, d);
    this._hold(d);
  }

  /**
   * Hold the shown rate: a readout that redraws every frame is unreadable, and
   * reads to the checks as a different label in the same place. _h is the
   * seconds since the rate was last redrawn.
   */
  _hold(d) {
    this._h += d;
    if (this._h < 0.3) return;
    this._h = 0;
    this._rate = Math.round(this._n.rate * 100);
    this._shown = Math.round(this._n.made);
  }

  busy() {
    if (this.stage === S_LOOP) return this._loopT < LOOP_S || this._n.moving();
    if (this.stage === S_BODY) return this._loopT < BODY_S;
    return this._n.moving();
  }

  draw(ctx, c, t) {
    const n = this._n, st = this.stage;
    drawBench(ctx, c);
    if (st === S_BODY) { this._drawBody(ctx, c, t); return; }

    const e = STAGE.enzyme;
    drawHopper(ctx, c, STAGE.hopper);
    drawLine(ctx, c, t, { chew: n.pulse > 0 ? 1 : 0 });
    drawMiniCrate(ctx, c, STAGE.crate, 3 + Math.round(n.level * 3));
    // the enzyme, mirrored so its active site faces the hopper
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.scale(-1, 1);
    drawEnzyme(ctx, c, 0, 0, e.r, {
      col: c.s5, ph: 0.4, bend: n.bend, fill: n.bend,
      face: n.bend > 0.55 ? 'strain' : 'idle',
      sub: n.pulse > 0 ? c.s1 : null, label: null,
    });
    ctx.restore();
    // the two pockets, named
    const pocketX = e.x - e.r * 0.86, notchX = e.x + e.r * 0.86;
    if (st <= S_ALLO) {
      leader(ctx, 150, 150, pocketX + 4, e.y - 6, c.labelMuted, 0.9);
      pill(ctx, c, 'active site', 150, 138, { bg: c.s1, size: 14, align: 'left' });
      leader(ctx, 322, 150, notchX - 4, e.y - 6, n.bend > 0.1 ? c.warning : c.labelMuted, 0.9);
      pill(ctx, c, st === S_ALLO ? 'allosteric site' : 'notch', 322, 138,
        { bg: st === S_ALLO ? c.s4 : c.labelMuted, size: 14, align: 'left' });
    }
    // balls crossing the bench, and the product on its way back
    for (const b of n.flow) ball(ctx, b.x, b.y, 8, c.s1);
    for (const b of n.back) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - Math.pow(b.u, 6));
      ball(ctx, b.x, b.y, 9, c.warning);
      ctx.restore();
    }
    // the readout card: how fast the line still runs
    const L = { x: 20, y: STAGE.card.y, w: 292, h: STAGE.card.h };
    drawPanel(ctx, c, L.x, L.y, L.w, L.h, 'the line still runs');
    const bx = L.x + 14, by = L.y + 48, bw = L.w - 28;
    rr(ctx, bx, by, bw, 18, 9);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
    ctx.fill();
    rr(ctx, bx, by, Math.max(6, bw * n.rate), 18, 9);
    ctx.fillStyle = n.rate > 0.6 ? c.good : n.rate > 0.3 ? c.warning : c.bad;
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 20, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this._rate}%`, bx, by + 40);
    const M = { x: 332, y: STAGE.card.y, w: 292, h: STAGE.card.h };
    drawPanel(ctx, c, M.x, M.y, M.w, M.h, 'balls the line made');
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 34, true);
    ctx.fillText(String(this._shown), M.x + 14, M.y + 58);
    for (let i = 0; i < Math.min(8, Math.ceil(this._shown / 3)); i++) {
      ball(ctx, M.x + 100 + i * 17, M.y + 58, 7, c.warning, { alpha: i * 3 < this._shown ? 1 : 0.35 });
    }

    // the one line that names the state
    if (st === S_ALLO) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, n.bend > 0.3 ? 'shape changed: allosteric' : 'allosteric: other shape', 508, 96, { bg: c.s4, size: 15, ...p });
    } else if (st === S_OWN) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'the product is its own brake', 508, 96, { bg: c.warning, size: 15, ...p });
    } else if (st === S_LOOP) {
      const p = popAt(this.age, 0.3);
      if (p) pill(ctx, c, 'the line throttles itself', 508, 96, { bg: c.good, size: 15, ...p });
    } else if (st === S_POCKETS && !n.moving()) {
      const p = popAt(this.age, 0.4);
      const o = p ?? { scale: 1 + 0.05 * Math.sin(t * 5), alpha: 0.95 };
      pill(ctx, c, 'send product in', 508, 96, { bg: c.accent, size: 15, ...o });
    }
  }

  /** The last beat: the same line, a thermometer instead of a crate. */
  _drawBody(ctx, c, t) {
    const n = this._n;
    const P = { x: 330, y: 100, w: 330, h: 262 };
    drawCard(ctx, c, P.x, P.y, P.w, P.h);
    pill(ctx, c, 'the same line', P.x + 16, P.y + 22, { bg: c.s5, size: 14, align: 'left' });
    drawLine(ctx, c, t, { x0: 372, dx: 84, n: 3, r: 24, y: 160, chew: 1 });
    // the mercury in a tube, and the band it must not leave
    const u = 0.3 + 0.4 * (1 - n.bend);
    drawThermoTube(ctx, c, P.x + 30, P.y + 106, 26, 96, u, [0.3, 0.72]);
    pill(ctx, c, 'steady', P.x + 70, P.y + 244, { bg: c.good, size: 14 });
    drawDial(ctx, c, P.x + 148, P.y + 154, 42, -2.3 + u * 4.6, c.good);
    // the moong seedling in its pot: what a body runs this for
    const px = P.x + 258, py = P.y + 190;
    ctx.beginPath();
    ctx.moveTo(px - 26, py - 4);
    ctx.lineTo(px + 26, py - 4);
    ctx.lineTo(px + 18, py + 26);
    ctx.lineTo(px - 18, py + 26);
    ctx.closePath();
    ctx.fillStyle = darken(c.wood, 0.35);
    ctx.fill();
    ctx.fillStyle = darken(c.wood, 0.1);
    ctx.fill();
    ctx.fillStyle = mix(c.bgSurface, darken(c.wood, 0.3), 0.4);
    rr(ctx, px - 24, py - 8, 48, 8, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px, py - 6);
    ctx.quadraticCurveTo(px + 3, py - 34, px - 1, py - 56);
    ctx.strokeStyle = c.s3;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (const sgn of [-1, 1]) {
      ellipse(ctx, px + sgn * 13, py - 44 + sgn * 4, 13, 6.5, sgn * 0.5);
      ctx.fillStyle = c.mold;
      ctx.fill();
      ellipse(ctx, px + sgn * 13, py - 47 + sgn * 4, 12, 5.5, sgn * 0.5);
      ctx.fillStyle = lighten(c.mold, 0.25);
      ctx.fill();
    }
    pill(ctx, c, 'book VII builds bodies', 495, 398, { bg: c.s4, size: 15 });
    // the notch, still working, on the little enzyme at the left
    const sm = STAGE.small;
    drawHopper(ctx, c, STAGE.hopper);
    ctx.save();
    ctx.translate(sm.x, sm.y);
    ctx.scale(-1, 1);
    drawEnzyme(ctx, c, 0, 0, sm.r, {
      col: c.s5, ph: 0.4, bend: n.bend, fill: n.bend,
      face: n.bend > 0.55 ? 'strain' : 'idle', sub: null,
    });
    ctx.restore();
    leader(ctx, 258, 146, sm.x + sm.r * 0.86 - 4, sm.y - 6, n.bend > 0.1 ? c.warning : c.labelMuted, 0.9);
    pill(ctx, c, 'notch', 258, 134, { bg: c.labelMuted, size: 14, align: 'left' });
    const word = this._loopT < BODY_S ? 'the thermostat idea' : 'a body runs on this';
    pill(ctx, c, word, P.x + P.w / 2, 78, this._loopT < BODY_S
      ? { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) }
      : { bg: c.good, size: 15 });
  }
}
