/**
 * PolarityCheckerScene-kabir-rule - blk-l02-03-01-s05 (what-if). Kabir's rule is
 * "the bigger atom gets the electrons". Three bonds on the bench: hydrogen-oxygen,
 * oxygen-chlorine and carbon-iodine. Turn the dial ON and the whole world follows
 * the rule; turn it OFF and the pull scores from the table decide again.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup  - the rule on the wall, the three bonds, and Kabir waiting for a
 *              prediction. The controls stay hidden: the learner commits first by
 *              tapping the bond they think breaks the rule.
 *   1 run    - the dial. Each row's cloud jumps to whichever model is switched on,
 *              and a dashed ghost shows where the other model would put it. The
 *              pull scores appear and each row is marked.
 *   2 nails  - the same three rows, the reason each one fails or holds, and the
 *              take-away chip. The dial stays live.
 *
 * Canvas: three clouds sliding at once as the dial turns; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  pill, popAt, font, alpha, drawCardBox, drawBench, drawCloudBond,
  drawCloudGhost, cloudGeom, polR, polCol, en, atom, leanOf, sizeLean, splitBond,
} from './PolarityKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The three bonds the slide names, with what is actually true of each. */
const CASES = [
  { key: 'H-O', holds: true, why: 'the winner is right' },
  { key: 'O-Cl', holds: false, why: 'the bigger one loses' },
  { key: 'C-I', holds: false, why: 'shared, not won' },
];
const L = {
  rows: [128, 246, 364], h: 112, ax0: 130, ax1: 285, ay: 54, s: 0.62,
  pullY: 16, textX: 312, whyX: 566, pickX: 480, scoreX: 405, markX: 30,
};

export class PolarityCheckerSceneKabirRule extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's rule is that the bigger atom gets the electrons. On three bonds: hydrogen-oxygen, the bigger atom " +
    'oxygen is also the stronger puller, so the rule happens to hold. Oxygen-chlorine, chlorine is much the ' +
    'bigger atom but oxygen pulls harder, so chlorine loses and the rule fails. Carbon-iodine, iodine is much ' +
    'the bigger atom but the two pull almost equally, 2.66 against 2.55, so the pair is shared rather than won. ' +
    'Turn the dial on and every cloud follows the rule instead of the pull scores, and the dashed ghost shows ' +
    'where the other model would put it. The rule breaks on two of the three bonds, and the bond the learner ' +
    'picked is marked against what actually happens. It is the pull score from table I.5, not size, that decides ' +
    'where the cloud leans.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's rule: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's rule: ON", inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._pick = -1;
    this._tested = [-1, -1, -1];
    this._fired = false;
    this._k = CASES.map(() => 0);
  }

  get _on() { return this.mode === 'on'; }

  enter(stage) {
    this._k = CASES.map((cs, i) => this._leanTo(i, stage));
  }

  /** Where row i's cloud sits: the rule when the dial is on (or we are still on setup). */
  _leanTo(i, stage = this.stage) {
    const b = splitBond(CASES[i].key);
    if (stage === S_SETUP || this.mode === 'on') return sizeLean(b.a, b.b);
    return leanOf(b.a, b.b);
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }
  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this.requestUiUpdate?.();
    }
  }

  pointerUp(p) {
    for (let i = 0; i < CASES.length; i++) {
      const y = L.rows[i];
      if (p.x >= 16 && p.x <= 664 && p.y >= y && p.y <= y + L.h) {
        if (this.stage === S_SETUP) this._pick = i;
        else {
          this._tested[i] = this.clock;
          // The discovery: with the rule on, the cloud jumps to the bigger atom
          // on the bond where the bigger atom is the weaker puller.
          if (i === 1 && this._on && !this._fired) {
            this._fired = true;
            this.celebrate(L.ax0 + (L.ax1 - L.ax0) / 2, L.rows[2] + 30, 26);
          }
        }
        return;
      }
    }
  }

  update(d) {
    for (let i = 0; i < CASES.length; i++) {
      this._k[i] += (this._leanTo(i) - this._k[i]) * Math.min(1, d * 3);
    }
  }
  busy() { return this._k.some((v, i) => Math.abs(this._leanTo(i) - v) > 0.002); }

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const st = this.stage;
    // Kabir, and his rule on the wall.
    drawKabir(ctx, c, 58, 108, 0.4, st === S_NAILS ? 'oops' : st === S_RUN ? 'think' : 'proud', t);
    pill(ctx, c, 'the bigger atom gets the electrons', 396, 44, { bg: c.s2, size: 15 });
    if (st === S_SETUP) {
      pill(ctx, c, 'predict: which bonds break the rule?', 396, 84, { bg: c.accent, size: 14 });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then tap a row', 396, 84,
        { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (st === S_NAILS) {
      // The setup beat asks for one bond, but the rule breaks on two of the
      // three. Say so, or a learner who picked the other breaker is left
      // thinking theirs was the only one.
      const broken = CASES.filter((cs) => !cs.holds).length;
      pill(ctx, c, `the rule breaks on ${broken} of ${CASES.length}`, 200, 84, { bg: c.warning, size: 14 });
      pill(ctx, c, 'the pull score decides', 490, 84, { bg: c.good, size: 14 });
    } else {
      pill(ctx, c, this._on ? 'rule world: size decides' : 'real world: pull decides', 396, 84,
        { bg: this._on ? c.warning : c.accent, size: 14 });
    }
    CASES.forEach((cs, i) => this._row(ctx, c, t, i, cs, st));
    if (st === S_NAILS) {
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, 'the pull score, not size', 340, 500, { bg: c.good, size: 15, ...q });
    }
  }

  _row(ctx, c, t, i, cs, st) {
    const y = L.rows[i];
    const b = splitBond(cs.key);
    const real = leanOf(b.a, b.b);
    const rule = sizeLean(b.a, b.b);
    const geo = { x0: L.ax0, x1: L.ax1, y: y + L.ay, s: L.s };
    const big = polR(b.a) >= polR(b.b) ? b.a : b.b;
    const hard = en(b.a) >= en(b.b) ? b.a : b.b;
    drawCardBox(ctx, c, 16, y, 648, L.h);
    if (st !== S_SETUP) {
      // The ghost is wherever the model that is switched off would put the cloud.
      drawCloudGhost(ctx, c, cloudGeom(b.a, b.b, this._on ? real : rule, geo),
        this._on ? c.accent : c.warning);
    }
    drawCloudBond(ctx, c, b.a, b.b, this._k[i], t, geo);
    pill(ctx, c, cs.key, 46, y + L.pullY, { bg: c.labelMuted, size: 14, align: 'left' });
    if (st !== S_SETUP) {
      pill(ctx, c, `${b.a} ${en(b.a).toFixed(2)}`, L.ax0, y + L.pullY, { bg: polCol(c, b.a), size: 14 });
      pill(ctx, c, `${b.b} ${en(b.b).toFixed(2)}`, L.ax1, y + L.pullY, { bg: polCol(c, b.b), size: 14 });
      // Set the ink after the chips: pill() leaves its own ink behind.
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('bigger: ' + atom(big).name, L.textX, y + 42);
      ctx.fillText('pulls harder: ' + atom(hard).name, L.textX, y + 64);
      pill(ctx, c, cs.holds ? 'the rule holds' : 'the rule fails', L.whyX, y + 52,
        { bg: cs.holds ? c.good : c.bad, size: 15 });
      this._mark(ctx, c, L.markX, y + 54, cs.holds);
      pill(ctx, c, cs.why, L.whyX, y + 90, { bg: cs.holds ? c.s3 : c.s6, size: 14 });
      // The pick is scored, not just echoed. The setup beat asked which bond
      // breaks the rule, so a row that breaks it is a right pick and a row that
      // holds is not. The count on the nails beat covers the other half of the
      // answer: two of the three break it, so one pick was never the whole story.
      if (i === this._pick) {
        const right = !cs.holds;
        pill(ctx, c, right ? 'your pick was right' : 'this one still holds', L.scoreX, y + 90,
          { bg: right ? c.good : c.warning, size: 14 });
      }
    } else {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('bigger: ' + atom(big).name, L.textX, y + 54);
      if (i === this._pick) {
        pill(ctx, c, 'your pick', L.pickX, y + 54, { bg: c.accent, size: 15 });
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        pillStroke(ctx, 20, y + 4, 640, L.h - 8);
      }
    }
    const land = this._tested[i];
    if (land >= 0 && t - 0 >= 0 && this.clock - land < 0.4) {
      const u = (this.clock - land) / 0.4;
      ctx.strokeStyle = alpha(c.good, 1 - u);
      ctx.lineWidth = 3;
      pillStroke(ctx, 20 - u * 6, y + 4 - u * 6, 640 + u * 12, L.h - 8 + u * 12);
    }
  }

  /** A tick or a cross at the row's left edge, once the pull scores are on the bench. */
  _mark(ctx, c, x, y, right) {
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = right ? c.good : c.bad;
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (right) { ctx.moveTo(x - 5, y); ctx.lineTo(x - 1.5, y + 4); ctx.lineTo(x + 5.5, y - 4); }
    else { ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); }
    ctx.stroke();
  }
}

/** A rounded outline stroke (never a fill), so it is not read as a panel. */
function pillStroke(ctx, x, y, w, h) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, 11);
  else ctx.rect(x, y, w, h);
  ctx.stroke();
}
