/**
 * FoldItGridScene - blk-l04-05-03-s02 (observe). Fold a chain of beads on a flat
 * grid of water: pick the hinge bond, swing the tail ninety degrees, and get the
 * oily beads into the middle where the polar ones cannot reach them.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens     - the chain is flat, beads are coloured by personality, water is
 *                the background, the score stands in for free energy.
 *   1 Twelve   - three oily beads among nine polar ones. Get every oily bead in.
 *   2 Twenty   - twenty beads with one plus and one minus: the oily in, and the
 *                two charged beads touching.
 *   3 Sulphur  - fourteen beads, two of them carrying sulphur. Bring those two
 *                together and a bridge staples the fold shut.
 *
 * Canvas: the tail swings and the water ripples, so the fold has to move.
 * Labels are chips and short readings only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  LEVELS, ChainFold, gridFor, drawBench, drawTank, drawPips, drawSequence, drawCard,
  drawScoreBar, drawLensProp, scoreOf, cellAt, alpha, mix, darken, rr, font, pill, popAt, tickPill,
} from './FoldItKit.js';
import { drawKabir } from '../shared/CastKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_TWELVE = 1, S_TWENTY = 2, S_SULPHUR = 3;

const CARD = { x: 8, y: 100, w: 158, h: 184 };
const MOVES = { x: 8, y: 296, w: 158, h: 76 };
const GAUGE = { x: 176, y: 418, w: 240, h: 18 };
const ROWS = {
  oilyOut: { label: 'oily in water', met: (v) => v === 0 },
  buried: { label: 'polar buried', met: (v) => v === 0 },
  charges: { label: 'charges', met: (v) => v >= 1 },
  bridge: { label: 'sulphur bridge', met: (v) => v >= 1 },
  hbonds: { label: 'H-bonds', met: () => true },
};
// which readings this chain's goal turns on; the rest are only a record. L3 asks
// for the bridge alone (FoldItKit LEVELS says why), so its oily and buried rows
// stay a record rather than scoring the learner a failure they cannot avoid.
const GOALROWS = { L1: ['oilyOut', 'buried'], L2: ['oilyOut', 'buried', 'charges'], L3: ['bridge'] };
const READOUTS = {
  L1: ['oilyOut', 'buried', 'hbonds', 'charges'],
  L2: ['oilyOut', 'buried', 'charges', 'hbonds'],
  L3: ['oilyOut', 'buried', 'bridge', 'hbonds'],
};

export class FoldItGridScene extends StoryScene {
  static CONTINUOUS = false;          // comes to rest between folds: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A protein chain of beads folded on a grid of water. Every oily bead wants to be inside the fold, touching ' +
    'other oily beads, and every polar bead wants to touch the water. Swing the tail of the chain ninety degrees ' +
    'about a hinge to fold it. The first chain of twelve beads has three oily beads to bury. The second, of twenty, ' +
    'also has a plus bead and a minus bead that must meet. The third has two cysteine beads, the only kind that ' +
    'can bond its sulphur to another: bring them together and a sulphur bridge staples the fold.';

  static CONTROLS = [
    // a bead number, not a measurement: no unit, and the '%' has to be suppressed
    { type: 'slider', id: 'hinge', label: 'Bend at bead:', min: 0, max: 12, step: 1, value: 3, suffix: '' },
    { type: 'select', id: 'side', label: 'Swing:', options: [
      { value: 'tail', label: 'the tail' }, { value: 'head', label: 'the head' },
    ] },
    { type: 'button', id: 'cw', label: 'Fold right' },
    { type: 'button', id: 'ccw', label: 'Fold left' },
    { type: 'button', id: 'undo', label: 'Undo' },
  ];

  constructor(container, config) {
    super(container, config);
    this._chain = new ChainFold(LEVELS[0], gridFor(LEVELS[0].cols, LEVELS[0].rows));
    this._cheer = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 17, y - 11, 34, 22, 5);
          g.fillStyle = mix(c.bgDeep, c.water, 0.2);
          g.fill();
          g.strokeStyle = alpha(c.glass, 0.9);
          g.lineWidth = 2;
          g.stroke();
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.arc(x - 8 + i * 8, y, 3.2, 0, Math.PI * 2);
            g.fillStyle = c.s2;
            g.fill();
          }
        },
        text: 'the chain is flat', sub: 'a real one folds in three dimensions',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 4, y, 9, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x + 7, y - 5, 9, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
        },
        text: 'coloured by personality', sub: 'real side chains have no colours',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fillStyle = c.accent; g.fill();
          g.beginPath();
          g.moveTo(x - 5, y - 4); g.lineTo(x, y + 5); g.lineTo(x + 6, y - 5);
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
          g.stroke();
        },
        text: 'score stands in for free energy', sub: 'the sim\'s own units',
      },
    ];
  }

  enter(stage) {
    const level = LEVELS[Math.max(0, stage - 1)];
    this._chain = new ChainFold(level, gridFor(level.cols, level.rows));
    this._cheer = false;
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return !!this._chain.anim; }

  getControlValue(id) {
    const chain = this._chain;
    if (id === 'hinge') return Math.max(0, Math.min(chain.hinge, chain.n - 2));
    if (id === 'side') return chain.side;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const chain = this._chain;
    if (id === 'hinge') chain.hinge = Math.max(0, Math.min(Math.round(Number(value) || 0), chain.n - 2));
    else if (id === 'side') chain.side = value === 'head' ? 'head' : 'tail';
    else if (id === 'cw') chain.tryFold(1);
    else if (id === 'ccw') chain.tryFold(-1);
    else if (id === 'undo') chain.undo();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._chain.anim) return;
    const g = this._chain.g;
    const r = g.cell * 0.55;
    const chain = this._chain;
    for (let i = 0; i < chain.n - 1; i++) {
      const q = cellAt(g, chain.cells[i].x, chain.cells[i].y);
      if (Math.hypot(p.x - q.x, p.y - q.y) < r) {
        chain.hinge = i;
        chain.side = 'tail';
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  update(d) {
    const landed = this._chain.advance(d);
    if (landed === 'landed' && this._chain.solved && !this._cheer) {
      this._cheer = true;
      const g = this._chain.g;
      this.celebrate(g.x + (g.cols * g.cell) / 2, g.y + (g.rows * g.cell) / 2, 30);
    }
  }

  busy() { return this._chain.moving; }

  draw(ctx, c, t) {
    const chain = this._chain;
    const g = chain.g;
    drawBench(ctx, c, 500);
    drawTank(ctx, c, g, { t, n: Math.max(9, Math.round((g.cols * g.rows) / 7)) });
    if (this.stage === S_LENS) return;

    const st = chain.stats;
    const level = LEVELS[this.stage - 1];

    chain.draw(ctx, c, g, { t, hinge: chain.hinge });
    chain.drawSweep(ctx, c, g);
    chain.drawGhost(ctx, c, g);
    drawBondMark(ctx, c, chain, t);

    // top: what this chain wants, which chain it is, what it is made of
    const q = popAt(this.age, 0.25);
    if (q) pill(ctx, c, level.goal, 340, 30, { bg: c.accent, size: 15, ...q });
    pill(ctx, c, `chain ${this.stage} of 3`, 16, 66, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, level.name, 664, 66, { bg: c.labelMuted, size: 14, align: 'right' });

    // left: the running record, four readings, each on its own chip so nothing crowds
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'the fold', CARD.x + CARD.w / 2, CARD.y + 22, { bg: c.s4, size: 14 });
    const wanted = GOALROWS[level.id];
    READOUTS[level.id].forEach((key, i) => {
      const row = ROWS[key];
      const v = st[key];
      const bg = !wanted.includes(key) ? c.labelMuted : row.met(v) ? c.good : c.warning;
      pill(ctx, c, `${row.label} \u00b7 ${v}`, CARD.x + 8, CARD.y + 60 + i * 34, { bg, size: 14, align: 'left' });
    });

    // below it, what the folding has cost so far
    drawCard(ctx, c, MOVES.x, MOVES.y, MOVES.w, MOVES.h);
    pill(ctx, c, 'moves', MOVES.x + MOVES.w / 2, MOVES.y + 20, { bg: c.labelMuted, size: 14 });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 34, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(chain.moves), MOVES.x + MOVES.w / 2, MOVES.y + 50);
    if (chain.best != null) {
      pill(ctx, c, `fewest ${chain.best}`, MOVES.x + MOVES.w / 2, MOVES.y + MOVES.h + 22, { bg: c.good, size: 14 });
    }

    // right: how many oily beads are in, the sequence itself, and the two marks
    const inCount = st.oilyTotal - st.oilyOut;
    pill(ctx, c, 'oily inside', 600, 116, { bg: c.s2, size: 14 });
    drawPips(ctx, c, 600, 150, st.oilyTotal, inCount,
      inCount === st.oilyTotal && st.oilyTotal > 0 ? c.good : c.s2);
    const allIn = inCount === st.oilyTotal;
    tickPill(ctx, c, allIn ? `all ${st.oilyTotal} in` : `${inCount} of ${st.oilyTotal} in`, 600, 184, {
      bg: allIn ? c.good : c.labelMuted, size: 14,
    }, allIn);
    pill(ctx, c, 'the sequence', 600, 222, { bg: c.labelMuted, size: 14 });
    const rows = drawSequence(ctx, c, 541, 248, level.seq, 8, 12);
    drawKey(ctx, c, 600, 248 + rows + 24, st, t, false);
    drawKey(ctx, c, 600, 248 + rows + 60, st, t, true);

    // bottom: the sim's own score, and what to do next
    const score = scoreOf(chain.cells, level.seq);
    const base = scoreOf(chain.history[0] ?? chain.cells, level.seq);
    const frac = base > 0.4 ? 1 - score / base : 0;
    // the gauge shows what is left to get rid of: it starts full and empties
    const left = Math.max(0.04, Math.min(1, 1 - frac));
    const scoreCol = chain.solved ? c.good : left < 0.35 ? c.accent : c.warning;
    pill(ctx, c, "the sim's score", GAUGE.x, GAUGE.y - 18, { bg: c.labelMuted, size: 14, align: 'left' });
    drawScoreBar(ctx, c, GAUGE.x, GAUGE.y, GAUGE.w, GAUGE.h, left, { col: scoreCol });
    pill(ctx, c, score.toFixed(1), GAUGE.x + GAUGE.w + 30, GAUGE.y + GAUGE.h / 2, { bg: scoreCol, size: 15 });

    let text = null, bg = c.accent, pop = null;
    if (chain.blockT > 0) { text = 'it will not fit there'; bg = c.bad; }
    else if (chain.solved) { text = level.done; bg = c.good; pop = popAt(chain.solvedT, 0); }
    else if (chain.moves === 0) { text = 'tap a bead, then fold'; bg = c.accent; }
    else if (level.id === 'L3') { text = 'bring the two sulphur beads together'; bg = c.warning; }
    else { text = `oily still in the water \u00b7 ${st.oilyOut}`; bg = c.warning; }
    const scale = pop ? pop.scale : text === 'tap a bead, then fold' ? 1 + 0.05 * Math.sin(t * 5) : 1;
    const alphaK = pop ? pop.alpha : 1;
    if (text) pill(ctx, c, text, 300, 466, { bg, size: 15, scale, alpha: alphaK });

    drawSwingCue(ctx, c, chain, t);
    drawKabir(ctx, c, 60, 496, 0.8, chain.solved ? 'proud' : 'think', t);
    drawLensProp(ctx, c, 574, 456, { t, s: 0.74 });
    pill(ctx, c, 'the Lens', 496, 462, { bg: c.warning, size: 14 });
  }
}

/** The bond the next fold turns about: a bright disc across the middle of it. */
function drawBondMark(ctx, c, chain, t) {
  if (chain.anim) return;
  const g = chain.g;
  const a = cellAt(g, chain.cells[chain.hinge].x, chain.cells[chain.hinge].y);
  const b = cellAt(g, chain.cells[chain.hinge + 1].x, chain.cells[chain.hinge + 1].y);
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const pulse = 1 + 0.05 * Math.sin(t * 4);
  ctx.save();
  ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.arc(0, 2, 10 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.accent, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -1, 10 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.restore();
}

/** Which end of the chain the next fold will swing, named on a chip under that end. */
function drawSwingCue(ctx, c, chain, t) {
  pill(ctx, c, chain.side === 'head' ? 'the head swings' : 'the tail swings', 600, 380, {
    bg: c.accent, size: 14, alpha: 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(t * 3)),
  });
}

/** A key for the two marks the chain can earn: the dashed H-bond and the sulphur dot. */
function drawKey(ctx, c, x, y, st, t, sulphur) {
  if (sulphur) {
    ctx.beginPath();
    ctx.arc(x - 42, y - 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = st.bridge > 0 ? c.warning : mix(c.bgSurface, c.stroke, 0.6);
    ctx.fill();
    pill(ctx, c, 'sulphur', x + 6, y, { bg: st.bridge > 0 ? c.warning : c.labelMuted, size: 14 });
    return;
  }
  ctx.save();
  ctx.strokeStyle = st.hbonds > 0 ? c.accent : mix(c.bgSurface, c.stroke, 0.6);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x - 52, y);
  ctx.lineTo(x - 32, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  pill(ctx, c, 'H-bond', x + 8, y, { bg: st.hbonds > 0 ? c.accent : c.labelMuted, size: 14, alpha: 1 });
  void t;
}
