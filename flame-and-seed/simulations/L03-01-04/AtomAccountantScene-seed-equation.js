/**
 * AtomAccountantScene-seed-equation - blk-l03-01-04-s05 (what-if). Kabir reads
 * the seed's own equation off the board. Predict whether it balances, then turn
 * the dial: the seed burning (sugar and oxygen giving carbon dioxide and water,
 * light given out) or the seed building (the same equation written backwards,
 * light taken in). Either way the pans level.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the sprouting moong seed and Kabir with the board. The dial is
 *             hidden; the learner commits by tapping yes or no to the
 *             prediction.
 *   1 run   - the dial appears. Turning it puts the seed: burning on the
 *             pans and counts the atoms up, element by element: six carbons,
 *             twelve hydrogens, eighteen oxygens each side. Turning it the
 *             other way writes the same equation backwards with light on the
 *             left, and the pans still level.
 *   2 nails - both equations on the board, the pans counted, the dial still live.
 *
 * Canvas: the dial swaps the equation, the tally rows pop in one at a time, the
 * seed grows or does not. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  alpha, mix, darken, lighten, font, rr, ellipse, pill, popAt, drawFlame, sparkle,
  drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';
import {
  SEED_BURN, SEED_BUILD, LAYOUT, tallyOf, drawPans, drawTally, drawEquationCard,
} from './AtomKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const COUNT_S = 2.6;              // how long the atom count takes to run
/** The seed needs taller pans: the glucose cluster is 24 atoms wide. */
const SL = {
  eqCard: { x: 16, y: 40, w: 648, h: 42 },
  pans: { x: 16, y: 112, w: 648, h: 240, chipY: 96 },
  tally: { x: 16, y: 372, w: 648, h: 60 },
  verdictY: 458,
};
const YES = { x: 252, y: 444, r: 36 };
const NO = { x: 428, y: 444, r: 36 };

export class AtomAccountantSceneSeedEquation extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The seed\'s own equation: sugar plus six oxygen giving six carbon dioxide and ' +
    'six water. Predict whether it balances, then turn the dial. The seed burning: six ' +
    'carbons, twelve hydrogens and eighteen oxygens on each side, and the pans level, ' +
    'with light given out. The seed building: the same equation written backwards, ' +
    'light on the left, and the pans level just the same. A balanced equation is ' +
    'necessary, and it is not enough.';

  static CONTROLS = [
    { type: 'button', id: 'burn', label: 'The seed: burning', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'build', label: 'The seed: building', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'burn';
    this._side = 'burn';
    this._pred = null;          // the setup prediction, kept across the beats
    this._dialled = false;
    this._count = 0;
    this._doneAt = -1;
    this._predAt = -1;
  }

  lensRows() { return []; }

  enter(stage) {
    if (stage === S_SETUP) {
      this._pred = null;
      this._dialled = false;
      this._count = 0;
      this._doneAt = -1;
    } else if (this._dialled) {
      // The count is already done: carry it on to the nails beat.
      this._count = COUNT_S;
      this._doneAt = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'burn' && id !== 'build') return;
    this.mode = id;
    this._side = id;
    this._dialled = true;
    this._count = 0;
    this._doneAt = -1;
    this.requestUiUpdate?.();
  }

  // -- Pointer: the yes / no prediction on the setup beat -----------------------

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pred) return;
    for (const [k, hit] of [['yes', YES], ['no', NO]]) {
      if (Math.hypot(p.x - hit.x, p.y - hit.y) < hit.r + 8) {
        this._pred = k;
        this._predAt = this.clock;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (!this._dialled || this._count >= COUNT_S) return;
    this._count = Math.min(COUNT_S, this._count + d);
    if (this._count >= COUNT_S && this._doneAt < 0) {
      this._doneAt = this.clock;
      this.celebrate(340, 210, this._side === 'burn' ? 30 : 24);
    }
  }

  busy() { return this._dialled && this._count < COUNT_S; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 6, 674, 496);
    if (this.stage === S_SETUP) { this._drawSetup(ctx, c, t); return; }
    this._drawBench(ctx, c, t);
  }

  // -- Beat 0: the seed, the board, and the prediction -------------------------

  _drawSetup(ctx, c, t) {
    drawEquationCard(ctx, c, SEED_BURN, SL.eqCard, { name: 'the seed: burning' });
    pill(ctx, c, 'not counted yet', 340, 96, { bg: c.labelMuted, size: 14 });
    this._drawPot(ctx, c, 150, 318, 1.1, t, 0.9, 0.5);
    pill(ctx, c, 'the moong seed', 150, 352, { bg: c.labelMuted, size: 14 });
    drawKabir(ctx, c, 556, 496, 1.5, 'think', t);

    const q = popAt(this.age, 0.3);
    if (this._pred) {
      const r = popAt(this.clock - this._predAt, 0);
      if (r) pill(ctx, c, `you said ${this._pred}`, 340, 372, { bg: c.labelMuted, size: 16, ...r });
    } else if (q) {
      pill(ctx, c, 'predict first: will it balance?', 340, 372, { bg: c.warning, size: 16, ...q });
    }
    if (!this._pred) {
      this._choice(ctx, c, YES, 'yes', c.good, t, true);
      this._choice(ctx, c, NO, 'no', c.bad, t, true);
      return;
    }
    this._choice(ctx, c, YES, 'yes', c.good, t, this._pred === 'yes');
    this._choice(ctx, c, NO, 'no', c.bad, t, this._pred === 'no');
  }

  /** A round yes / no button. on: chosen; dim: still choosable. */
  _choice(ctx, c, hit, label, col, t, on) {
    const chosen = on === true;
    const dim = on === false;
    ctx.save();
    if (dim) ctx.globalAlpha *= 0.45;
    ctx.beginPath();
    ctx.arc(hit.x, hit.y + 5, hit.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hit.x, hit.y, hit.r, 0, Math.PI * 2);
    ctx.fillStyle = chosen ? col : mix(c.bgSurface, col, 0.28);
    ctx.fill();
    ellipse(ctx, hit.x - hit.r * 0.3, hit.y - hit.r * 0.38, hit.r * 0.32, hit.r * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    const tw = Math.max(ctx.measureText(label).width, label.length * 19 * 0.55);
    ctx.font = font(c, 800, 19);
    rr(ctx, hit.x - tw / 2 - 12, hit.y - 15, tw + 24, 30, 10);
    ctx.fillStyle = chosen ? col : mix(c.bgSurface, col, 0.5);
    ctx.fill();
    ctx.fillStyle = darken(col, chosen ? 0.7 : 0.2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, hit.x, hit.y + 1);
    if (!on) {
      ctx.beginPath();
      ctx.arc(hit.x, hit.y, hit.r + 6 + 2 * Math.sin(t * 5), 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.accent, 0.7);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }

  // -- Beats 1 and 2: the bench ------------------------------------------------

  _drawBench(ctx, c, t) {
    const burn = this._side === 'burn';
    const eq = burn ? SEED_BURN : SEED_BUILD;
    const rows = tallyOf(eq);
    this._rows = rows;

    drawEquationCard(ctx, c, eq, SL.eqCard, { name: burn ? 'the seed: burning' : 'the seed: building' });
    drawPans(ctx, c, eq, SL.pans, t, { level: true, group: true, chipY: SL.pans.chipY });
    this._drawMark(ctx, c, t, burn);

    if (!this._dialled) {
      drawTally(ctx, c, [], SL.tally.x, SL.tally.y, SL.tally.w, t, { h: SL.tally.h });
      pill(ctx, c, 'turn the dial, then the pans count', 400, SL.verdictY, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    } else {
      const a = this._count;
      drawTally(ctx, c, rows, SL.tally.x, SL.tally.y, SL.tally.w, t, {
        h: SL.tally.h, pop: (i) => popAt(a, 0.35 + i * 0.6),
      });
      this._drawVerdict(ctx, c, t, burn, a);
    }
    this._drawPot(ctx, c, 62, 496, 0.55, t, burn ? 0.25 : 1, burn ? 0.15 : 1);
  }

  /** What rides on the arrow: a flame going out, or light coming in. */
  _drawMark(ctx, c, t, burn) {
    const mx = SL.pans.x + (SL.pans.w - 34) / 2 + 17;
    const my = SL.pans.y + SL.pans.h / 2;
    if (burn) {
      drawFlame(ctx, c, mx, my + 10, 0.8, t);
    } else {
      for (let i = 0; i < 5; i++) {
        const a = t * 0.8 + (i * Math.PI * 2) / 5;
        sparkle(ctx, mx + Math.cos(a) * 26, my + Math.sin(a) * 26, 5, c.warning);
      }
      ctx.beginPath();
      ctx.arc(mx, my, 11, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
      pill(ctx, c, 'light', mx, my + 34, { bg: c.warning, size: 13 });
    }
  }

  _drawVerdict(ctx, c, t, burn, a) {
    const y = SL.verdictY;
    const shown = a >= 0.35 + this._rows.length * 0.6;
    if (!shown) {
      const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
      pill(ctx, c, 'counting every element', 400, y, { bg: c.accent, size: 15, ...pulse });
      return;
    }
    const q = popAt(a, 0.35 + this._rows.length * 0.6 + 0.25);
    const px = 248;
    if (q) pill(ctx, c, burn ? 'light given out' : 'light taken in', px, y, { bg: c.s5, size: 15, ...q });
    if (this._pred && this._doneAt >= 0) {
      const r = popAt(this.clock - this._doneAt, 0.2);
      if (r) pill(ctx, c, this._pred === 'yes' ? 'you said yes: it balances' : 'you said no: it balances',
        494, y, { bg: this._pred === 'yes' ? c.good : c.warning, size: 15, ...r });
    }
  }

  /** The sprouting moong seed in a pot: soil and seed first, then the pot's
   *  front wall, so the root hangs behind the clay instead of floating. */
  _drawPot(ctx, c, x, y, s, t, shoot, root) {
    const pw = 84 * s, ph = 58 * s;
    ellipse(ctx, x, y + 5, pw * 0.62, 12 * s);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    // Rim and soil, behind the seed.
    rr(ctx, x - pw / 2, y - ph, pw, ph, 8);
    ctx.fillStyle = darken(c.wood, 0.3);
    ctx.fill();
    ellipse(ctx, x, y - ph, pw / 2, 11 * s);
    ctx.fillStyle = darken(c.wood, 0.2);
    ctx.fill();
    ellipse(ctx, x, y - ph - 2 * s, pw / 2 - 5 * s, 9 * s);
    ctx.fillStyle = darken(c.waste, 0.3);
    ctx.fill();
    drawSeed(ctx, c, x, y - ph - 4 * s, 1.5 * s, t, { root, shoot, ang: -0.2, glow: true });
    // The pot's front wall, over the root.
    const fy = y - ph * 0.5;
    rr(ctx, x - pw / 2, fy, pw, y - fy, 8);
    ctx.fillStyle = c.wood;
    ctx.fill();
    rr(ctx, x - pw / 2 + 5, fy + 4, pw - 10, 6 * s, 3);
    ctx.fillStyle = lighten(c.wood, 0.3);
    ctx.fill();
  }
}
