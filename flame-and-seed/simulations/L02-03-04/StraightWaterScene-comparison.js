/**
 * StraightWaterScene (preset: comparison) - blk-l02-03-04-s04 (explain). The
 * hinge in four steps, in the order the slide gives them: shape makes polarity,
 * polarity makes the pulls, the pulls make the ocean, and the same charged
 * corners pull a salt crystal apart. One dial runs all four panels at once, so
 * the learner can check every claim against the same molecule.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 the chain - four numbered panels, none of them walked yet.
 *   1 shape      - bent water is polar, straight water is not.
 *   2 pulls      - hydrogen bonds hold each molecule to its neighbours; straight,
 *                  the molecules hold each other only weakly.
 *   3 the ocean  - 100 degrees, or minus 161.
 *   4 the salt   - the charged corners pull the crystal apart; Book III, Book V.
 *   5 the hinge  - all four lit, the 76 degree bend, the three reasons.
 *
 * Canvas: each panel's own motion (a net arrow growing, links snapping, a sea
 * level rising, a crystal coming apart) is the content, and the dial is live.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix } from '../shared/StoryKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';
import {
  ANGLE_MIN, ANGLE_MAX, BEND, SALT_MIN_POL, drawBench, innerCard, drawMolecule, drawAtomFace,
  netPolarity, hbonds, boilPoint, boilFrac, seaFraction, drawGlobe, drawThermo, drawGlass, SALT_LEVEL,
} from './WaterAngleKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const PANELS = [
  { x: 16, y: 76, w: 318, h: 176, name: '1 shape' },
  { x: 346, y: 76, w: 318, h: 176, name: '2 the pulls' },
  { x: 16, y: 268, w: 318, h: 176, name: '3 the ocean' },
  { x: 346, y: 268, w: 318, h: 176, name: '4 the salt' },
];
const FINALE = { x: 16, y: 450, w: 648, h: 58 };
const HOVER = 0.5;       // a panel that is not the one being walked
const REPLAY_S = 1.7;    // how long one panel's entrance takes

const stateCol = (c, frac) => (frac > 0.45 ? c.good : frac > 0.12 ? c.accent : c.bad);

export class StraightWaterSceneComparison extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy() - only a panel's entrance moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The hinge in four steps, all on one dial. Shape: bent water is polar and straight water is not, so the ' +
    'net arrow falls from 1.00 to nothing. The pulls: four hydrogen bonds per molecule fade, and straight water ' +
    'molecules hold each other only weakly. ' +
    'The ocean: the sea shrinks and the boiling point falls from 100 to minus 161 degrees. The salt: at a bend ' +
    'the crystal comes apart in the glass, and straight water leaves it a rock. One bend of 76 degrees is why ' +
    'there is liquid water on Earth.';

  static CONTROLS = [
    { type: 'slider', id: 'angle', label: 'H-O-H angle:', min: ANGLE_MIN, max: ANGLE_MAX, step: 1, value: ANGLE_MIN, suffix: ' \u00b0' },
    { type: 'button', id: 'replay', label: 'Play this step again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._deg = ANGLE_MIN;
    this._live = 0;              // which panel is being walked
    this._p1 = 2; this._p2 = 2; this._p3 = 2; this._p4 = 2;
    this._fired = -1;
  }

  enter(stage) {
    this._deg = ANGLE_MIN;
    this._p1 = 2; this._p2 = 2; this._p3 = 2; this._p4 = 2;
    this._fired = -1;
    if (stage >= 1 && stage <= 4) { this._live = stage - 1; this._clock2(stage - 1); }
    if (stage === 5) { this._live = 4; this._p1 = 0; this._p2 = 0.7; this._p3 = 1.4; }
  }

  /** Restart panel i's entrance. */
  _clock2(i) { this[`_p${i + 1}`] = 0; }

  getControlValue(id) { return id === 'angle' ? this._deg : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'angle') {
      this._deg = Math.max(ANGLE_MIN, Math.min(ANGLE_MAX, Math.round(Number(value) || ANGLE_MIN)));
    } else if (id === 'replay') {
      this._clock2(this._live);
    }
    this.requestUiUpdate?.();
  }

  /** Tap a panel to walk it again, whatever beat the slide is on. */
  pointerUp(p) {
    for (let i = 0; i < PANELS.length; i++) {
      const b = PANELS[i];
      if (p.x < b.x || p.x > b.x + b.w || p.y < b.y || p.y > b.y + b.h) continue;
      this._live = i;
      this._clock2(i);
      this.requestUiUpdate?.();
      return;
    }
  }

  update(d) {
    for (const k of ['_p1', '_p2', '_p3', '_p4']) {
      if (this[k] < 2) this[k] = Math.min(2, this[k] + d);
    }
  }

  busy() {
    return this._p1 < REPLAY_S || this._p2 < REPLAY_S || this._p3 < REPLAY_S || this._p4 < REPLAY_S;
  }

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const last = this.stage >= 5;
    for (let i = 0; i < PANELS.length; i++) {
      const b = PANELS[i];
      const on = last || this.stage === 0 || i === this._live;
      ctx.save();
      ctx.globalAlpha *= on ? 1 : HOVER;
      innerCard(ctx, c, b.x, b.y, b.w, b.h);
      pill(ctx, c, b.name, b.x + 12, b.y + 22, { bg: on ? c.accent : c.labelMuted, size: 14, align: 'left' });
      const u = Math.min(1, this[`_p${i + 1}`] / 0.55);
      if (i === 0) this._shapePanel(ctx, c, b, t, u);
      else if (i === 1) this._pullsPanel(ctx, c, b, t, u);
      else if (i === 2) this._oceanPanel(ctx, c, b, t, u);
      else this._saltPanel(ctx, c, b, t, u);
      ctx.restore();
    }
    this._finale(ctx, c, t);
    if (this.stage === 0) {
      pill(ctx, c, 'one dial, four consequences', 340, 30, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else if (this.stage < 5 && !this.busy()) {
      pill(ctx, c, 'tap a panel to walk it again', 340, 30, { bg: c.labelMuted, size: 15 });
    }
  }

  /** 1 shape: the molecule, its two bond arrows, and the one they add up to. */
  _shapePanel(ctx, c, b, t, u) {
    const pol = netPolarity(this._deg);
    const m = { x: b.x + 96, y: b.y + 116, len: 48, rO: 17, rH: 11 };
    drawMolecule(ctx, c, m.x, m.y, this._deg, { t, ...m, labels: false, arrow: u });
    pill(ctx, c, pol > 0.08 ? 'polar' : 'not polar', b.x + 306, b.y + 76, {
      bg: pol > 0.08 ? c.good : c.bad, size: 15, align: 'right',
    });
    pill(ctx, c, `net ${pol.toFixed(2)}`, b.x + 306, b.y + 124, { bg: c.accent, size: 15, align: 'right' });
  }

  /** 2 the pulls: four molecules and the links between them, one per hydrogen bond. */
  _pullsPanel(ctx, c, b, t, u) {
    const n = hbonds(this._deg);
    const spread = 1 + (1 - Math.min(1, n / 4)) * 0.3;
    const hCol = mix(c.labelMuted, c.bgDeep, 0.25);
    const spots = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    const mood = n > 0.5 ? 'happy' : 'sad';
    const pos = spots.map(([sx, sy], i) => ({
      x: b.x + 86 + sx * 44 * spread,
      y: b.y + 112 + sy * 38 * spread,
      a: Math.sin(t * 0.8 + i * 1.7) * 0.05 * (n / 4),
    }));
    const pairs = [[0, 1], [3, 2], [0, 2], [1, 3]];
    pairs.forEach(([i, j], k) => {
      if (n < k + 0.5) return;
      const step = Math.max(0, Math.min(1, u * 2.2 - k * 0.3));
      if (step <= 0.02) return;
      const A = pos[i], B = pos[j];
      ctx.save();
      ctx.globalAlpha *= step;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(A.x + (B.x - A.x) * step, A.y + (B.y - A.y) * step);
      ctx.stroke();
      ctx.restore();
    });
    for (const p of pos) {
      drawAtomFace(ctx, c, p.x, p.y, 9, t, { col: c.s6, ph: p.y, mood });
      drawAtomFace(ctx, c, p.x + 11, p.y - 8, 6.5, t, { col: hCol, ph: p.x, mood });
    }
    pill(ctx, c, n > 2.5 ? 'strong hold' : n > 0.8 ? 'weaker hold' : 'weak hold', b.x + 306, b.y + 100, {
      bg: stateCol(c, n / 4), size: 15, align: 'right',
    });
  }

  /** 3 the ocean: the globe's sea, and the thermometer that goes with it. */
  _oceanPanel(ctx, c, b, t, u) {
    const sea = seaFraction(this._deg);
    const bp = boilPoint(this._deg);
    drawGlobe(ctx, c, b.x + 84, b.y + 108, 46, sea * u, t);
    drawThermo(ctx, c, b.x + 158, b.y + 78, 54, boilFrac(this._deg) * u);
    pill(ctx, c, `${bp} \u00b0C`, b.x + 306, b.y + 76, { bg: stateCol(c, boilFrac(this._deg)), size: 15, align: 'right' });
    pill(ctx, c, sea > 0.6 ? 'liquid seas' : sea > 0.15 ? 'shallow seas' : 'no sea', b.x + 306, b.y + 124, {
      bg: stateCol(c, sea), size: 15, align: 'right',
    });
  }

  /** 4 the salt: the crystal in the glass, the seed that keeps water, two books. */
  _saltPanel(ctx, c, b, t) {
    const pol = netPolarity(this._deg);
    const gone = pol < SALT_MIN_POL ? 0 : Math.max(0, Math.min(1, (pol - SALT_MIN_POL) / 0.25));
    // The glass keeps a third of liquid even at 180, so the crystal is seen
    // sitting IN water and not coming apart, rather than sitting in a dry glass.
    // The chip says so; without it a full glass beside "no sea" reads as a bug.
    const held = 0.72 * gone < SALT_LEVEL;
    drawGlass(ctx, c, { x: b.x + 76, top: b.y + 74, w: 62, h: 62 }, {
      t, level: held ? SALT_LEVEL : 0.72 * gone, salt: gone > 0 ? 'mix' : 'whole', mixT: gone,
    });
    drawSeed(ctx, c, b.x + 196, b.y + 108, 1.3, t, { swell: 0.15 + 0.85 * pol, ang: -0.3 });
    pill(ctx, c, 'Book III', b.x + 76, b.y + 52, { bg: c.s3, size: 14 });
    pill(ctx, c, 'Book V', b.x + 196, b.y + 52, { bg: c.s3, size: 14 });
    if (held) pill(ctx, c, 'held liquid', b.x + b.w - 12, b.y + 22, { bg: c.labelMuted, size: 14, align: 'right' });
    const chip = gone >= 1 ? 'dissolved' : gone > 0 ? 'coming apart' : 'still a rock';
    pill(ctx, c, chip, b.x + 159, b.y + 158, {
      bg: gone >= 1 ? c.good : gone > 0 ? c.warning : c.bad, size: 15,
    });
  }

  /** The 76 degree bend, and the three things it explains. */
  _finale(ctx, c, t) {
    const last = this.stage >= 5;
    ctx.save();
    ctx.globalAlpha *= last ? 1 : HOVER;
    innerCard(ctx, c, FINALE.x, FINALE.y, FINALE.w, FINALE.h);
    if (!last) {
      pill(ctx, c, 'one bend of 76 degrees', FINALE.x + FINALE.w / 2, FINALE.y + FINALE.h / 2, {
        bg: c.labelMuted, size: 15,
      });
      ctx.restore();
      return;
    }
    const q = popAt(this.age, 0.1);
    if (q) pill(ctx, c, `${BEND}\u00b0 bend`, FINALE.x + 8, FINALE.y + FINALE.h / 2, {
      bg: c.accent, size: 18, align: 'left', ...q,
    });
    let px = 172;
    const texts = ['liquid seas', 'salt dissolves', 'the seed holds water'];
    for (let i = 0; i < texts.length; i++) {
      const r = popAt(this.age, 0.4 + i * 0.3);
      if (r) px += pill(ctx, c, texts[i], px, FINALE.y + FINALE.h / 2, { bg: c.good, size: 15, align: 'left', ...r }).w + 8;
    }
    ctx.restore();
    if (this._fired < 0 && this.age > 0.55) {
      this._fired = 0;
      this.celebrate(FINALE.x + FINALE.w / 2, 120);
    }
  }
}
