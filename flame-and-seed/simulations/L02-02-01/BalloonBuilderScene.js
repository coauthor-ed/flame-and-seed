/**
 * BalloonBuilderScene - blk-l02-02-01-s02 (observe). Tie two, three, four
 * balloons at one knot, let go, and note the angle; then swap the balloons for
 * electron clouds around a nucleus and compare. Same model, two costumes.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens   - balloons are balloons; the clouds are a blurry picture, the
 *              nucleus is a dot.
 *   1 Two    - tie two, release: they push apart to 180 degrees.
 *   2 Three  - three push out to 120, a flat Y.
 *   3 Four   - four push out to 109, the corners of a pyramid with a triangle
 *              base. Rotate it and watch where the four ends point.
 *   4 Clouds - the learner's beat: swap in the clouds, put two, three, four
 *              pairs around a nucleus, and compare each with the balloons. The
 *              compare card fills in, and all three matching is the payoff.
 *
 * Canvas: pairs easing apart on a sphere is continuous motion; labels are
 * chips only, and the one number that matters lives in a card on the left.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, leader, font, mix, darken } from '../shared/StoryKit.js';
import {
  Pairs, LAY, PAIRS, SHAPE, countChipX, drawRig, drawKnot, drawNucleus, drawBaseTriangle,
  drawAngleArc, drawShell, drawPeg, drawString, tightest,
} from './BalloonKit.js';

const S_LENS = 0, S_TWO = 1, S_THREE = 2, S_FOUR = 3, S_CLOUDS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_FOUR, dwellMs: null }],
  [{ idx: S_CLOUDS, dwellMs: null }],
];

export class BalloonBuilderScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Balloons tied at one knot, then the same pairs drawn as electron clouds. Two pairs push apart to 180 degrees, ' +
    'three to 120 degrees in a flat Y, and four to about 109 degrees, the corners of a pyramid with a triangle base. ' +
    'Turning the four shows the ends point at the corners of the pyramid, not around in a ring. Swapping the balloons ' +
    'for clouds around a nucleus gives exactly the same angles, so the shape comes from the pairs pushing apart.';

  static CONTROLS = [
    { type: 'select', id: 'n', label: 'Pairs:', options: PAIRS.map((k) => ({ value: String(k), label: `${k} pairs` })) },
    { type: 'button', id: 'tie', label: 'Tie & release' },
    { type: 'button', id: 'spin', label: 'Rotate the view' },
    { type: 'button', id: 'swap', label: 'Swap for clouds' },
  ];

  constructor(container, config) {
    super(container, config);
    this._p = new Pairs(2, 11);
    this._n = 2;
    this._clouds = false;
    this._swapK = 0;
    this._deg = 0;
    this._landAge = -1;
    this._seen = { balloon: new Set(), cloud: new Set() };
    this._won = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.ellipse(x + 4, y + 1, 13, 9, 0, 0, Math.PI * 2);
          g.fillStyle = darken(c.s1, 0.36);
          g.fill();
          g.beginPath();
          g.ellipse(x + 4, y, 13, 9, 0, 0, Math.PI * 2);
          g.fillStyle = c.s1;
          g.fill();
          g.beginPath();
          g.ellipse(x + 1, y - 3, 4, 2, -0.4, 0, Math.PI * 2);
          g.fillStyle = mix(c.s1, c.label, 0.55);
          g.fill();
        },
        text: 'balloons are balloons',
        sub: 'the ones on the table are real',
      },
      {
        icon: (g, x, y) => {
          for (const [k, a] of [[1.2, 0.28], [0.85, 0.5], [0.5, 0.85]]) {
            g.beginPath();
            g.ellipse(x, y, 15 * k, 12 * k, 0, 0, Math.PI * 2);
            g.fillStyle = mix(c.bgDeep, c.s7, a);
            g.fill();
          }
        },
        text: 'clouds are blurry lobes',
        sub: 'not solid: where electrons likely are',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y + 1, 9, 0, Math.PI * 2);
          g.fillStyle = darken(c.s6, 0.4);
          g.fill();
          g.beginPath();
          g.arc(x, y - 1, 9, 0, Math.PI * 2);
          g.fillStyle = c.s6;
          g.fill();
        },
        text: 'the nucleus is a dot',
      },
    ];
  }

  enter(stage) {
    // Every beat starts from the same state however the learner got to it, so
    // the compared-record on the last beat reads the same for a learner who
    // mounted straight onto it as for one who watched the earlier beats. The
    // balloon column is seeded with 2, 3 and 4 because beats two, three and
    // four each tied that count in balloons; the cloud column starts empty and
    // is the learner's own work on this beat.
    this._seen = { balloon: new Set(PAIRS), cloud: new Set() };
    this._won = false;
    this._deg = 0;
    if (stage === S_LENS) { this._clouds = false; this._swapK = 0; this._retie(2, false); this._p.release(); }
    else if (stage === S_TWO) this._retie(2);
    else if (stage === S_THREE) this._retie(3);
    else if (stage === S_FOUR) this._retie(4);
    // beat 4 is the learner's: two pairs wait tied at the nucleus until they are
    // let go, and the card is worked through two, three, four, in clouds
    else if (stage === S_CLOUDS) this._retie(2, false);
  }

  /** Tie n pairs at the knot, all bunched up; let go unless told to wait. */
  _retie(n, go = true) {
    this._n = n;
    this._p.setCount(n, 11 + n * 3);
    this._p.spinTo = 0;
    if (go) this._p.release();
    this._landAge = -1;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'swap') return this.stage !== S_CLOUDS;
    if (id === 'spin') return this.stage !== S_FOUR && this.stage !== S_CLOUDS;
    return false;
  }

  isControlDisabled() { return this._p.busy; }

  getControlValue(id) { return id === 'n' ? String(this._n) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'n') {
      const n = Number(value);
      if (PAIRS.includes(n)) this._retie(n);
    } else if (id === 'tie') this._retie(this._n);
    else if (id === 'swap') { this._clouds = !this._clouds; this._p.spinTo = 0; }
    else if (id === 'spin') this._p.nudge();
    this.requestUiUpdate?.();
  }

  update(d) {
    this._p.step(d);
    const gap = (this._clouds ? 1 : 0) - this._swapK;
    if (Math.abs(gap) > 0.002) this._swapK += gap * Math.min(1, d * 8);
    else this._swapK = this._clouds ? 1 : 0;
    if (this._p.resting) {
      if (this._landAge < 0) this._landAge = this.age;
      this._deg = this._p.deg;
      (this._clouds ? this._seen.cloud : this._seen.balloon).add(this._n);
      if (!this._won && this._seen.cloud.size === 3 && this._seen.balloon.size === 3) {
        this._won = true;
        this.celebrate(LAY.knot.x, LAY.knot.y - 80, 30);
        this.requestUiUpdate?.();
      }
    }
  }

  busy() { return this._p.busy || Math.abs((this._clouds ? 1 : 0) - this._swapK) > 0.002; }

  pointerUp(p) {
    if (this.stage === S_LENS || this._p.busy) return;
    PAIRS.forEach((n, i) => {
      if (Math.abs(p.x - countChipX(i)) < 31 && Math.abs(p.y - LAY.counts.y) < 21) this.onControlChange('n', String(n));
    });
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawCard(ctx, c, LAY.card.x, LAY.card.y, LAY.card.w, LAY.card.h);
    const K = LAY.knot;
    const cloud = this._swapK;
    drawString(ctx, c, LAY.peg.x, LAY.peg.y + 6, K.y - 9, t, 1 - cloud);
    if (cloud < 0.5) drawPeg(ctx, c, LAY.peg.x, LAY.peg.y);
    drawShell(ctx, c, K.x, K.y, 48, 0.5);
    const P = drawRig(ctx, c, this._p, {
      x: K.x, y: K.y, t, balloonAlpha: 1 - cloud, cloudAlpha: cloud, spin: this._p.spin,
    });
    if (cloud > 0.5) drawNucleus(ctx, c, K.x, K.y, 13, t);
    else drawKnot(ctx, c, K.x, K.y, 11, c.wood);
    this._drawBase(ctx, c, P, K);
    this._drawAngle(ctx, c, t, P);
    this._drawCounts(ctx, c, t);
    if (this.stage === S_CLOUDS) this._drawCompare(ctx, c);
    if (this.stage === S_LENS) return;
    pill(ctx, c, `${this._n} ${this._clouds ? 'clouds' : 'balloons'}`, 20, 30,
      { bg: this._clouds ? c.s5 : c.labelMuted, size: 15, align: 'left' });
    this._drawHint(ctx, c, t);
  }

  /** The triangle the three lower ends of a pyramid stand on. */
  _drawBase(ctx, c, P, K) {
    if (this._n !== 4 || !this._p.resting || this._p.up < 0.9) return;
    const a = ((this._p.up - 0.9) / 0.1) * 0.9;
    const low = P.slice().sort((p, q) => q.y - p.y).slice(0, 3).map((p) => {
      const ang = Math.atan2(p.y - K.y, p.x - K.x);
      return { x: p.x + Math.cos(ang) * 48, y: p.y + Math.sin(ang) * 48 };
    });
    drawBaseTriangle(ctx, c, low, a);
    const left = low.reduce((m, p) => (p.x < m.x ? p : m), low[0]);
    pill(ctx, c, 'triangle base', 168, 322, { bg: c.accent, size: 14, alpha: a });
    leader(ctx, 232, 322, left.x, left.y, c.accent, 0.4 * a);
  }

  /** The angle, in one card on the left; the arc only where the view is true. */
  _drawAngle(ctx, c, t, P) {
    const A = LAY.angle;
    drawCard(ctx, c, A.x, A.y, A.w, A.h);
    pill(ctx, c, 'the angle', A.x + A.w / 2, A.y + 24, { bg: c.labelMuted, size: 14 });
    const resting = this._p.resting;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (resting) {
      // the number lands once, when the run does: a live count-up would redraw
      // different words in the same place, which reads as a flicker
      const q = popAt(this.age - this._landAge, 0.1);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, Math.round(30 * (q ? q.scale : 1)), true);
      ctx.fillText(`${this._deg}\u00b0`, A.x + A.w / 2, A.y + 68);
      pill(ctx, c, SHAPE[this._n].look, A.x + A.w / 2, A.y + 114, { bg: c.s3, size: 14 });
    } else if (this._p.phase === 'tied') {
      pill(ctx, c, 'tied at the knot', A.x + A.w / 2, A.y + 68, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, 'spreading', A.x + A.w / 2, A.y + 68, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
      pill(ctx, c, 'pushing apart', A.x + A.w / 2, A.y + 114, { bg: c.labelMuted, size: 14 });
    }
    if (this._n <= 3 && Math.abs(this._p.spin) < 0.01) {
      const { pair } = tightest(this._p.u);
      drawAngleArc(ctx, c, P[pair[0]], P[pair[1]], LAY.knot.x, LAY.knot.y, 80, c.accent, 0.9);
      leader(ctx, A.x + A.w, A.y + 30, P[pair[0]].x, P[pair[0]].y, c.accent, 0.4);
    }
  }

  /** The three tappable count chips. */
  _drawCounts(ctx, c, t) {
    pill(ctx, c, 'tie at one knot:', 196, LAY.counts.y, { bg: c.labelMuted, size: 14, align: 'right' });
    PAIRS.forEach((n, i) => {
      const on = n === this._n;
      pill(ctx, c, String(n), countChipX(i), LAY.counts.y,
        { bg: on ? c.accent : c.labelMuted, size: 15, scale: on ? 1 + 0.03 * Math.sin(t * 4) : 1 });
    });
  }

  /** The learner's record: which pair counts have been compared, both ways. */
  _drawCompare(ctx, c) {
    const L = LAY.log;
    const q = popAt(this.age, 0.3);
    drawCard(ctx, c, L.x, L.y, L.w, L.h, q ? Math.min(1, q.alpha) : 1);
    pill(ctx, c, 'compared', L.x + L.w / 2, L.y + 26, { bg: c.s5, size: 14 });
    PAIRS.forEach((n, i) => {
      const y = L.y + 68 + i * 42;
      const both = this._seen.cloud.has(n) && this._seen.balloon.has(n);
      pill(ctx, c, both ? `${n} \u2192 ${SHAPE[n].deg}\u00b0` : `${n}: not yet`,
        L.x + L.w / 2, y, { bg: both ? c.good : c.labelMuted, size: 14 });
    });
    if (this._won) {
      const w = popAt(this.age, 0.4);
      if (w) pill(ctx, c, 'same angle, both ways', L.x + L.w / 2, L.y + L.h - 18, { bg: c.good, size: 14, ...w });
    }
  }

  _drawHint(ctx, c, t) {
    let text, bg;
    if (this._p.phase === 'tied') { text = 'let them go'; bg = c.accent; }
    else if (this._p.busy) { text = 'watch them push apart'; bg = c.accent; }
    else if (this.stage === S_CLOUDS && !this._clouds) { text = 'swap in the clouds'; bg = c.accent; }
    else if (this.stage === S_CLOUDS && this._seen.cloud.size < 3) { text = 'now two, three, four'; bg = c.accent; }
    else if (this._won) { text = 'clouds and balloons agree'; bg = c.good; }
    else { text = 'tie again, or turn it'; bg = c.accent; }
    pill(ctx, c, text, 656, LAY.hintY, { bg, size: 15, align: 'right', scale: bg === c.accent ? 1 + 0.04 * Math.sin(t * 5) : 1 });
  }
}
