/**
 * PolarityCheckerScene (preset: bent-co2) - blk-l02-03-02-s05 (what-if).
 * Kabir's claim: bend carbon dioxide and it turns into something water-like.
 * He is right, and the only thing that changed is the angle.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the straight molecule with its two opposing arrows, the ghost of a
 *             bent one, and the question: is bent carbon dioxide polar? The dial
 *             is hidden, so the learner commits to a prediction first.
 *   1 run   - the dial bends the O-C-O angle from 180 to 104 degrees. The two
 *             arrows stop cancelling, a net arrow appears at the oxygens, the
 *             salt grain in the dish goes into the liquid, and the readout ticks.
 *   2 nails - the result stays up, the dial stays live, and the takeaways land.
 *
 * Canvas: the angle bending, the arrows re-adding and the salt dissolving are all
 * motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, rr, drawWall, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  BENCH, molecule, netOfMol, dipoles, chainAt, drawBench, drawMolecule, drawGhost, drawSaltTest, drawMark, drawEnds,
} from './PolarityKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const ANG_STRAIGHT = 180, ANG_BENT = 104;
const BEND_S = 0.9;            // the dial bending the molecule
const SALT_AT = 0.25, SALT_S = 1.3;
const READ = { x: 436, y: 48, w: 224, h: 212 };
const ROWS = ['dissolves salt', 'clings to itself', 'sticky air'];

export class PolarityCheckerSceneBentCo2 extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s bent carbon dioxide. The molecule is straight, so its two polar oxygen bonds point in opposite ' +
    'directions and cancel. Turn the dial and the angle bends to water\'s 104 degrees: the two arrows no longer ' +
    'cancel, a net arrow points at the two oxygens, the salt grain in the dish dissolves, and the readout ticks ' +
    'dissolves salt, clings to itself and sticky air. Straighten it and the net arrow goes and the salt sits ' +
    'again. A bent carbon dioxide is not a real molecule: real carbon dioxide is straight and hardly dissolves ' +
    'anything, and these same two bonds, held straight, cancel to nothing.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Bend CO2 to 104\u00b0: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Bend CO2 to 104\u00b0: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';                 // the host highlights the dial button
    this._bendT = 0;
    this._saltT = 0;
    this._dialled = false;
    this._won = false;
    this._m = molecule('bentco2', BENCH.cx, BENCH.cy, BENCH.target, { angle: ANG_STRAIGHT });
  }

  // -- Model --------------------------------------------------------------------

  _angle() { return ANG_STRAIGHT + (ANG_BENT - ANG_STRAIGHT) * Math.max(0, Math.min(1, this._bendT)); }
  get _bent() { return this.mode === 'on' && this._bendT > 0.98; }

  enter(stage) {
    // The nails beat opens on the result the run beat produced, and the dial stays live.
    this.mode = stage === S_NAILS ? 'on' : 'off';
    this._bendT = stage === S_NAILS ? 1 : 0;
    this._saltT = stage === S_NAILS ? SALT_S : 0;
    this._dialled = stage === S_NAILS;
    this._won = stage === S_NAILS;      // the burst belongs to the run beat, not to a mount
    this._m = molecule('bentco2', BENCH.cx, BENCH.cy, BENCH.target, { angle: this._angle() });
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._saltT = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Frame -------------------------------------------------------------------------

  update(d) {
    const to = this.mode === 'on' ? 1 : 0;
    if (this._bendT !== to) {
      this._bendT = to > this._bendT ? Math.min(to, this._bendT + d / BEND_S) : Math.max(to, this._bendT - d / BEND_S);
      this._m = molecule('bentco2', BENCH.cx, BENCH.cy, BENCH.target, { angle: this._angle() });
    }
    if (this._bent && this._dialled && this._saltT < SALT_S) this._saltT = Math.min(SALT_S, this._saltT + d);
    if (this._bent && this._dialled && this._saltT >= SALT_AT && !this._won) {
      this._won = true;
      const n = netOfMol(this._m);
      this.celebrate(BENCH.chain[0] + n.x, BENCH.chain[1] + n.y, 28);
    }
  }

  busy() {
    const to = this.mode === 'on' ? 1 : 0;
    if (this._bendT !== to) return true;
    return this._bent && this._saltT < SALT_S;
  }

  // -- Draw ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, { title: 'carbon dioxide', title2: 'the sum' });
    const m = this._m;
    const chain = chainAt(dipoles(m), BENCH.chain[0], BENCH.chain[1]);
    const out = drawMolecule(ctx, c, m, { arrows: 1, chain: 1, net: 1, origin: [chain.x, chain.y] });
    if (this.stage === S_SETUP) this._drawGhost(ctx, c, t);
    if (this.stage !== S_SETUP) {
      pill(ctx, c, out.net.cancels ? 'nothing left' : 'one net arrow', BENCH.chain[0], 292,
        { bg: out.net.cancels ? c.labelMuted : c.accent, size: 15 });
      if (!out.net.cancels) drawEnds(ctx, c, m, out.net, { box: BENCH });
    }
    this._drawSalt(ctx, c, t);
    this._drawReadout(ctx, c, t);
    drawKabir(ctx, c, 62, 512, 0.6, this._bent ? 'proud' : 'think', t);
  }

  /** The shape Kabir claims, not built yet. */
  _drawGhost(ctx, c, t) {
    const ghost = molecule('bentco2', BENCH.cx, 292, { w: 118, h: 62 }, { angle: ANG_BENT });
    drawGhost(ctx, c, ghost, { alpha: 0.65 + 0.2 * Math.sin(t * 3) });
    pill(ctx, c, '?', 252, 292, { bg: c.warning, size: 16 });
    pill(ctx, c, 'bent 104\u00b0', 252, 330, { bg: c.labelMuted, size: 14 });
    const p = popAt(this.age, 0.4);
    pill(ctx, c, 'predict: is bent CO2 polar?', 220, 452, { bg: c.warning, size: 15, ...(p ?? { scale: 1 + 0.05 * Math.sin(t * 5) }) });
    pill(ctx, c, '"so air would be sticky"', 476, 452, { bg: c.s4, size: 14 });
  }

  /** The salt in the dish: the readout the slide promises. */
  _drawSalt(ctx, c, t) {
    if (this.stage === S_SETUP) return;
    const k = this._bent ? Math.max(0, Math.min(1, (this._saltT - SALT_AT) / (SALT_S - SALT_AT))) : 0;
    drawSaltTest(ctx, c, 200, 452, 150, k, { t });
    pill(ctx, c, 'a grain of salt', 200, 500, { bg: c.labelMuted, size: 14 });
    const res = k >= 1 ? { text: 'salt dissolves', col: c.good } : k > 0.02 ? { text: 'salt going in', col: c.warning } : { text: 'salt sits', col: c.labelMuted };
    const pop = k > 0.02 ? { scale: 1 } : {};
    pill(ctx, c, res.text, 340, 452, { bg: res.col, size: 15, ...pop });
  }

  /** The readout: what this carbon dioxide would do, and the honest tag. */
  _drawReadout(ctx, c, t) {
    drawCard(ctx, c, READ.x, READ.y, READ.w, READ.h);
    pill(ctx, c, 'this CO2 would', READ.x + READ.w / 2, READ.y + 24, { bg: c.labelMuted, size: 14 });
    const ask = this.stage === S_SETUP;
    ROWS.forEach((r, i) => {
      const y = READ.y + 66 + i * 38;
      const on = this._bent;
      pill(ctx, c, r, READ.x + 16, y, { bg: c.labelMuted, size: 14, align: 'left' });
      if (ask) pill(ctx, c, '?', READ.x + READ.w - 18, y, { bg: c.warning, size: 18, align: 'right' });
      else drawMark(ctx, c, READ.x + READ.w - 18, y, 11, on);
    });
    if (ask) {
      pill(ctx, c, 'straight, like the real one', READ.x + READ.w / 2, READ.y + READ.h - 24, { bg: c.accent, size: 14 });
      return;
    }
    const p = popAt(this.age, 0.2);
    if (this.stage === S_NAILS) {
      const nails = [
        { text: 'only the angle changed', col: c.s4, at: 0.2 },
        { text: 'polar bonds already', col: c.warning, at: 0.7 },
        { text: 'the shape stops it', col: c.accent, at: 1.2 },
      ];
      nails.forEach((n, i) => {
        const q = popAt(this.age, n.at);
        if (q) pill(ctx, c, n.text, READ.x + READ.w / 2, READ.y + READ.h + 34 + i * 40, { bg: n.col, size: 15, ...q });
      });
      pill(ctx, c, this._bent ? 'a bent CO2 is not real' : 'real CO2: straight', READ.x + READ.w / 2, READ.y + READ.h - 24,
        { bg: this._bent ? c.labelMuted : c.accent, size: 14 });
      return;
    }
    if (this._bent) pill(ctx, c, 'a bent CO2 is not real', READ.x + READ.w / 2, READ.y + READ.h - 24, { bg: c.labelMuted, size: 14, ...(p ?? {}) });
    else if (!this._dialled) pill(ctx, c, 'turn the dial', READ.x + READ.w / 2, READ.y + READ.h - 24, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
