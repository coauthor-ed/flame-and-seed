/**
 * SodiumChlorineScene-labelled - blk-l03-03-02-s03 (explain). The same electron
 * transfer, once in oxygen and once in chlorine, then the definition that covers
 * both: oxidation is losing electrons, reduction is gaining them, and the two
 * always happen together, so every burning and every rusting is a redox.
 *
 * Beats (the slide's eight paragraphs, splitSteps() counts 8):
 *   0 Oxygen   - sodium gives up its outer electron, oxygen takes it; oxide and
 *                sodium ions, a white lattice in the ratio 2 : 1.
 *   1 Chlorine - the identical transfer, chloride and sodium: salt, 1 : 1.
 *   2 Same     - both transfers at once: the same thing happened to the sodium
 *                both times, and oxygen was never the point.
 *   3 Oxidised - the definition grows: losing electrons is being oxidised.
 *   4 Reduced  - the atom that takes them is reduced.
 *   5 Both     - one event with two names: a redox reaction.
 *   6 Sentence - the grown definition as three big chips, with the confetti.
 *   7 Elsewhere- combustion, rusting and the nail in copper sulphate: three more
 *                redoxes, in one column.
 *
 * The transfer replays on the learner: "Run both transfers again", or tap a card
 * to replay that jar alone. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, mix, alpha, drawWall, drawCard, leader,
  GASES, gasChip, drawPair, drawLattice,
} from './SodiumKit.js';

const S_OXYGEN = 0, S_CHLORINE = 1, S_SAME = 2, S_OXIDATION = 3, S_REDUCTION = 4,
  S_BOTH = 5, S_SENTENCE = 6, S_ELSEWHERE = 7;
const BEAT_STEP_MAP = [
  [{ idx: S_OXYGEN, dwellMs: null }],
  [{ idx: S_CHLORINE, dwellMs: null }],
  [{ idx: S_SAME, dwellMs: null }],
  [{ idx: S_OXIDATION, dwellMs: null }],
  [{ idx: S_REDUCTION, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
  [{ idx: S_SENTENCE, dwellMs: null }],
  [{ idx: S_ELSEWHERE, dwellMs: null }],
];
/** Which jars replay their transfer on each beat. */
const REPLAY = { [S_OXYGEN]: ['oxygen'], [S_CHLORINE]: ['chlorine'] };
/** The beat on which each jar makes its transfer, so enter() can say "already done". */
const GAS_STAGE = { oxygen: S_OXYGEN, chlorine: S_CHLORINE };
const CLAIM = {
  [S_OXYGEN]: 'in oxygen',
  [S_CHLORINE]: 'in chlorine',
  [S_SAME]: 'the same thing, both times',
  [S_OXIDATION]: 'the definition grows',
  [S_REDUCTION]: 'every loss is a gain',
  [S_BOTH]: 'the two always come together',
  [S_SENTENCE]: 'the definition, all together',
  [S_ELSEWHERE]: 'every one of these is a redox',
};
/** The definition, one line per beat, filling the board under the two jars. */
const RULES = [
  { at: S_SAME, text: 'sodium loses 1 e-', bg: 's6' },
  { at: S_OXIDATION, text: 'losing electrons = oxidised', bg: 'warning' },
  { at: S_REDUCTION, text: 'the taker is reduced', bg: 's1' },
  { at: S_BOTH, text: 'always both: redox', bg: 'good' },
];
/**
 * The three other redoxes the last paragraph names, titled with the slide's
 * three kinds so the closing chip's three words each point at a row. Row 1 used
 * to be a second copy of rusting (iron to oxygen), and row 3 was titled
 * "copper sulphate", which the chip's word "displacement" never pointed at.
 * Magnesium for row 1: the course has taught it (L01-05-04, L02-01-03) and it
 * is a metal, so the row reads as a combustion rather than a second rusting.
 */
const EXAMPLES = [
  { title: 'every combustion', a: 'Mg', b: 'O', lose: 'magnesium loses', gain: 'oxygen takes' },
  { title: 'every rusting', a: 'Fe', b: 'O', lose: 'iron loses', gain: 'oxygen takes' },
  { title: 'displacement', a: 'Fe', b: 'Cu', lose: 'iron gives', gain: 'copper ions take' },
];

const CARD = { y: 52, w: 320, h: 228, cy: 162, xs: [16, 344] };
const LAT_Y = 320;
const BOARD = { x: 16, y: 380, w: 648, h: 134 };
const BANNER = { x: 16, y: 316, w: 648, h: 196 };
const ROWS = { y: [66, 190, 314], h: 112 };

export class SodiumChlorineSceneLabelled extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two jars side by side, sodium burning in oxygen and in chlorine. In both, one sodium atom gives up its outer ' +
    'electron to a gas atom: the sodium ends up positive, the gas atom negative, and the product is a white ionic ' +
    'lattice, two sodium to one oxide with oxygen and one to one with chlorine. Losing electrons is called ' +
    'oxidation and gaining them reduction, and because an electron that leaves one atom arrives at another, the ' +
    'two always happen together in a redox reaction. Burning, rusting and an iron nail in copper sulphate are all ' +
    'redoxes: magnesium or iron gives electrons, and oxygen or copper ions take them.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run both transfers again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._x = { oxygen: -1, chlorine: -1 };
    this._live = [];
    this._spot = null;
    this._bannerAge = -1;
    this._fired = false;
  }

  // -- Model ----------------------------------------------------------------------------

  enter(stage) {
    this._fired = false;
    if (stage === S_SENTENCE || stage === S_ELSEWHERE) {
      this._x.oxygen = 1; this._x.chlorine = 1; this._live = [];
    } else {
      this._live = REPLAY[stage] ?? ['oxygen', 'chlorine'];
      for (const g of this._live) this._x[g] = 0;
      // A jar whose beat has already passed is drawn finished, not blank, so a
      // fresh mount on beat 3 looks the same as one that walked here (resume).
      for (const g of ['oxygen', 'chlorine']) {
        if (!this._live.includes(g)) this._x[g] = stage > GAS_STAGE[g] ? 1 : -1;
      }
    }
    this._bannerAge = stage === S_SENTENCE ? 0 : -1;
  }

  /** Replay both transfers, or just the one the learner spotted. */
  replay(only) {
    for (const g of ['oxygen', 'chlorine']) {
      if (only && g !== only) continue;
      if (this._x[g] >= 0) this._x[g] = 0;
    }
    this._live = only ? [only] : ['oxygen', 'chlorine'];
  }

  update(d) {
    for (const g of this._live) this._x[g] = Math.min(1, this._x[g] + d / 1.8);
    if (this._bannerAge >= 0) {
      this._bannerAge += d;
      if (!this._fired && this._bannerAge > 0.3) { this._fired = true; this.celebrate(340, 300, 30); }
    }
  }

  busy() {
    if (this._live.some((g) => this._x[g] < 1)) return true;
    return this._bannerAge >= 0 && this._bannerAge < 1.8;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this.replay(this._spot);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    CARD.xs.forEach((x, i) => {
      if (p.x < x - 6 || p.x > x + CARD.w + 6 || p.y < CARD.y - 6 || p.y > CARD.y + CARD.h + 6) return;
      const g = i === 0 ? 'oxygen' : 'chlorine';
      this._spot = this._spot === g ? null : g;
      this.replay(this._spot);
      this.requestUiUpdate?.();
    });
  }

  // -- Frame ----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, CLAIM[this.stage], 16, 30, { bg: c.accent, size: 15, align: 'left' });
    if (this.stage === S_ELSEWHERE) { this._drawElsewhere(ctx, c, t); return; }
    this._drawJars(ctx, c, t, this.stage !== S_SENTENCE);
    if (this.stage === S_SENTENCE) this._drawBanner(ctx, c);
    else this._drawBoard(ctx, c);
  }

  /** The two jars, the transfer in each, and the lattice each one makes. */
  _drawJars(ctx, c, t, withLattice) {
    ['oxygen', 'chlorine'].forEach((gas, i) => {
      const x = CARD.xs[i], g = GASES[gas], x0 = this._x[gas];
      const lit = this._spot === null || this._spot === gas;
      drawCard(ctx, c, x, CARD.y, CARD.w, CARD.h);
      if (this._spot === gas) {
        rr(ctx, x - 3, CARD.y - 3, CARD.w + 6, CARD.h + 6, 13);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.save();
      if (!lit) ctx.globalAlpha *= 0.4;
      pill(ctx, c, `in ${g.label}`, x + CARD.w / 2, CARD.y + 20, { bg: gasChip(c, gas), size: 15 });
      drawPair(ctx, c, x + CARD.w / 2, CARD.cy, 190, t, x0, {
        a: 'Na', b: g.sym, r0: 17, dr: 13, nucleus: 12, sym: true, happy: true,
      });
      pill(ctx, c, 'Na loses 1', x + 88, 238, { bg: x0 > 0.3 ? c.s6 : c.labelMuted, size: 14 });
      pill(ctx, c, `${g.label} takes ${g.per}`, x + 232, 238,
        { bg: x0 > 0.82 ? c.s1 : c.labelMuted, size: 14 });
      ctx.restore();
      if (withLattice && x0 > 0.82) {
        const q = popAt(x0 - 0.82, 0.08);
        drawLattice(ctx, c, x + CARD.w / 2, LAT_Y, gas, { scale: 0.9 * (q?.scale ?? 1) });
      }
    });
    if (this.stage === S_SAME) {
      pill(ctx, c, '=', 340, CARD.cy, { bg: c.warning, size: 22 });
      pill(ctx, c, 'the same event', 340, LAT_Y + 38, { bg: c.warning, size: 15 });
    }
  }

  /** The definition, growing one line per beat. */
  _drawBoard(ctx, c) {
    const b = BOARD;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'the rule so far', b.x + 16, b.y + 18, { bg: c.accent, size: 15, align: 'left' });
    const filled = RULES.filter((r) => this.stage >= r.at).length;
    pill(ctx, c, `${filled} of ${RULES.length}`, b.x + b.w - 16, b.y + 18,
      { bg: filled === RULES.length ? c.good : c.labelMuted, size: 14, align: 'right' });
    const sw = (b.w - 44) / 2, sh = 38;
    RULES.forEach((r, i) => {
      const x = b.x + 14 + (i % 2) * (sw + 8);
      const y = b.y + 38 + Math.floor(i / 2) * (sh + 6);
      rr(ctx, x, y, sw, sh, 8);
      if (this.stage >= r.at) {
        ctx.fillStyle = mix(c.bgSurface, c[r.bg], 0.16);
        ctx.fill();
        pill(ctx, c, r.text, x + sw / 2, y + sh / 2, { bg: c[r.bg], size: 14 });
      } else {
        ctx.save();
        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = alpha(c.labelMuted, 0.4);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    });
  }

  /** Beat 6: the definition, three big chips instead of a paragraph. */
  _drawBanner(ctx, c) {
    const b = BANNER;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const lines = [
      { text: 'losing electrons = oxidised', bg: 'warning' },
      { text: 'gaining them = reduced', bg: 's1' },
      { text: 'oxygen: a good taker', bg: 's6' },
    ];
    lines.forEach((ln, i) => {
      const q = popAt(this._bannerAge, 0.1 + i * 0.3);
      if (!q) return;
      pill(ctx, c, ln.text, 340, b.y + 52 + i * 44, { bg: c[ln.bg], size: 18, display: true, ...q });
    });
    const q = popAt(this._bannerAge, 1.2);
    if (q) pill(ctx, c, 'one event, two names', 340, b.y + b.h - 26, { bg: c.good, size: 15, ...q });
  }

  /** Beat 7: three more places the same thing happens. */
  _drawElsewhere(ctx, c, t) {
    EXAMPLES.forEach((ex, i) => {
      const y = ROWS.y[i];
      drawCard(ctx, c, 16, y, 648, ROWS.h);
      pill(ctx, c, ex.title, 34, y + 56, { bg: c.accent, size: 15, align: 'left' });
      drawPair(ctx, c, 300, y + 66, 110, t, 1, {
        a: ex.a, b: ex.b, r0: 12, dr: 8.5, nucleus: 11, sym: true, labels: false, happy: true,
      });
      pill(ctx, c, ex.lose, 540, y + 40, { bg: c.s6, size: 14 });
      pill(ctx, c, ex.gain, 540, y + 76, { bg: c.s1, size: 14 });
      const q = popAt(this.age, 0.2 + i * 0.4);
      if (q) {
        leader(ctx, 200, y + 56, 244, y + 62, c.accent, 0.55 * q.alpha);
        leader(ctx, 362, y + 62, 448, y + 58, c.accent, 0.55 * q.alpha);
      }
    });
    const q = popAt(this.age, 1.5);
    if (q) pill(ctx, c, 'burning, rusting, displacement: all redox', 340, 470, { bg: c.good, size: 15, ...q });
  }
}
