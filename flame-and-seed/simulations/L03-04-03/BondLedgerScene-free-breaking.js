/**
 * BondLedgerScene-free-breaking - blk-l03-04-03-s05 (what-if). Kabir's rule that
 * breaking a bond costs nothing. With the dial on, the methane, the air's oxygen
 * and the water in the pan all come apart on their own and Ajji's kitchen fills
 * with single atoms. Turn it back off and the water reassembles.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the real kitchen: a pan of water on a lit gas stove and six whole
 *             molecules in the air above it. Controls hidden; the learner
 *             predicts what the pan will do.
 *   1 run   - the dial. OFF is the real world and everything holds. ON takes the
 *             price away: molecule by molecule the bonds snap, the flame goes
 *             out, the pan empties, and the counts fall to 0 and 18.
 *   2 nails - chips mark this world against the real one, and turning the dial
 *             back OFF puts every molecule together again.
 *
 * Canvas: the atoms really do fly apart and come back, so the movement is the
 * model. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, darken, mix, rr } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawLooseAtom, drawStove, drawGasPipe, FogWorld } from './BondLedgerKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

// The kitchen: a counter whose top line is COUNTER, a gas stove on it, the wall's
// gas pipe, and the six molecules this scene is about, enlarged in the air.
const COUNTER = 440, STOVE_X = 300, PIPE_X = 452;
const ITEMS = [
  { id: 'h2o', cx: 252, cy: 302, k: 0.55 },
  { id: 'h2o', cx: 344, cy: 296, k: 0.55 },
  { id: 'h2o', cx: 296, cy: 220, k: 0.55 },
  { id: 'ch4', cx: 452, cy: 214, k: 0.55 },
  { id: 'o2', cx: 548, cy: 306, k: 0.55 },
  { id: 'o2', cx: 596, cy: 190, k: 0.55 },
];
const REAL_MOLS = ITEMS.length;

export class BondLedgerSceneFreeBreaking extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's rule that breaking a bond costs nothing. In the real world a pan of water sits on a lit gas stove and " +
    'the six molecules around it, three water, two oxygen and one methane, all hold together. Turn the dial on and ' +
    'the bonds snap one after another: the molecules fall from six to none, the eighteen atoms drift apart as a ' +
    'fog, the flame goes out and the pan empties. Turn it back off and every molecule comes together again.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Breaking bonds is free: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Breaking bonds is free: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._fog = new FogWorld(ITEMS, 2);
    this._popAge = -1;
    this._wasBroken = false;
    this._wasWhole = true;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  onControlChange(id) {
    if (this.isControlHidden(id) || (id !== 'on' && id !== 'off')) return;
    this.mode = id;
    this._dialled = true;
    this._fog.set(id === 'on');
    this.requestUiUpdate?.();
  }

  update(d) {
    this._fog.step(d);
    if (this._fog.broken && !this._wasBroken) {
      this._wasBroken = true;
      this._popAge = 0;
      this.celebrate(340, 240, 30);
    }
    if (this._fog.whole && !this._wasWhole) {
      this._wasWhole = true;
      this._popAge = 0;
      this.celebrate(300, 330, 30);
    }
    this._wasBroken = this._fog.broken;
    this._wasWhole = this._fog.whole;
    if (this._popAge >= 0) this._popAge += d;
  }

  /** Busy: while the bonds are snapping, or coming back together. */
  busy() { return this._fog.moving; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawKitchen(ctx, c, t);
    this._drawWorld(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  _drawKitchen(ctx, c, t) {
    drawShelf(ctx, c, 8, 672, COUNTER);
    rr(ctx, 8, COUNTER + 18, 664, 62, 10);
    ctx.fillStyle = darken(c.wood, 0.55);
    ctx.fill();
    rr(ctx, 8, COUNTER + 14, 664, 62, 10);
    ctx.fillStyle = darken(c.wood, 0.4);
    ctx.fill();
    drawGasPipe(ctx, c, PIPE_X, 300, COUNTER + 12);
    pill(ctx, c, 'gas', PIPE_X, 288, { bg: c.labelMuted, size: 14 });
    drawStove(ctx, c, STOVE_X, COUNTER, { water: Math.max(0, 1 - this._fog.u * 1.2), lit: Math.max(0, 1 - this._fog.u * 1.7) });
    drawKabir(ctx, c, 618, COUNTER + 12, 0.6,
      this._fog.broken ? 'oops' : this._fog.whole && this._dialled ? 'proud' : 'think', t);
  }

  _drawWorld(ctx, c, t) {
    const fog = this._fog;
    // Bonds first, so the atoms sit on top of them; a bond thins and goes as its
    // molecule comes apart, rather than vanishing all at once.
    for (let i = 0; i < fog.atoms.length; i++) {
      const p = fog.atoms[i];
      if (p.to < 0 || p.to < i) continue;
      const k = 1 - Math.min(fog.drift(p.mi) / 0.34, 1);
      if (k <= 0.02) continue;
      const A = fog.at(i), B = fog.at(p.to);
      ctx.save();
      ctx.globalAlpha *= k;
      ctx.strokeStyle = mix(c.bgDeep, c.label, 0.4);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < fog.atoms.length; i++) {
      const a = fog.at(i);
      drawLooseAtom(ctx, c, a.s, a.x, a.y, a.r, t, { face: a.face });
    }
  }

  _drawChips(ctx, c, t) {
    const fog = this._fog;
    const st = this.stage;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    pill(ctx, c, fog.free ? 'free-breaking world' : 'the real world', 16, 26,
      { bg: fog.free ? c.bad : c.good, size: 15, align: 'left' });
    // The record: how many molecules are left, and how many loose atoms.
    pill(ctx, c, 'in the air', 664, 26, { bg: c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, `molecules: ${fog.mols}`, 664, 60, { bg: fog.mols ? c.s1 : c.bad, size: 14, align: 'right' });
    pill(ctx, c, `single atoms: ${fog.loose}`, 664, 86, { bg: fog.loose ? c.warning : c.labelMuted, size: 14, align: 'right' });

    if (st === S_SETUP) {
      pill(ctx, c, 'predict: the pan of water?', 300, 474, { bg: c.accent, size: 15, ...pulse });
      pill(ctx, c, 'molecules 20\u00d7 bigger', 300, 504, { bg: c.labelMuted, size: 14 });
    } else if (st === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 96, { bg: c.accent, size: 15, ...pulse });
    } else if (st === S_NAILS) {
      pill(ctx, c, `real: ${REAL_MOLS} molecules`, 236, 474, { bg: c.good, size: 14 });
      pill(ctx, c, `here: ${fog.mols} molecules`, 420, 474, { bg: fog.mols ? c.warning : c.bad, size: 14 });
      const p = this._popAge >= 0 ? popAt(this._popAge, 0) : null;
      if (fog.broken) pill(ctx, c, 'nothing holds together', 340, 96, { bg: c.bad, size: 15, ...(p || {}) });
      else if (this._dialled) pill(ctx, c, 'the cost keeps them whole', 340, 96, { bg: c.good, size: 15, ...(p || {}) });
      if (!fog.whole) pill(ctx, c, 'turn it back to OFF', 340, 130, { bg: c.accent, size: 15, ...pulse });
    }
    if (fog.u > 0.5) pill(ctx, c, 'flame: out', 166, 372, { bg: c.labelMuted, size: 14 });
  }
}
