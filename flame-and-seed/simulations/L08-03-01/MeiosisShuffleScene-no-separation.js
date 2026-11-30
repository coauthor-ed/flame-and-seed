/**
 * MeiosisShuffleScene-no-separation - blk-l08-03-01-s06 (what-if). Kabir's
 * seeds, made by letting the pairs sort by count alone. The dial is the one
 * thing the slide says to turn: off, every pair separates as a pair and every
 * seed comes up; on, a sex cell is a random half of the set by count, so a
 * pair doubles here and is missing there, and the field empties over three
 * generations.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir, his rule, fifteen seeds sown, and the question the learner
 *             has to commit to first. Every control hidden.
 *   1 run   - the "Sort by count only" dial. One division plays: the plant
 *             cell's chromosomes sort into one line, and the line splits. Off,
 *             the line is three pairs and each pair gives one to each side, so
 *             the seed comes out matched and 15, 15, 15 come up. On, the split
 *             falls by count, one side takes two of a pair and none of another,
 *             the seed comes out carrying three of one, and the field goes
 *             15 sown and 3 up, then 3 sown and 1 up, then 1 sown and none.
 *   2 nails - the same field, the same dial still live, and what the line-up
 *             buys.
 *
 * Canvas: chromosomes walking out of a line into a sex cell, and a row of pots
 * that thins from fifteen to none, are both motion; every label is a chip.
 *
 * NUMBERS. The drawn cell is three homologous pairs, six chromosomes; a moong
 * cell has eleven. A random half of six is one of each pair 2^3 of C(6,3), so
 * 8 in 20, but a seed is viable only when every pair totals two across its two
 * sex cells, which is 88 of the 400 pairings, about one seed in five; in a
 * moong's eleven, about 1 in 6,600. The field is sown with 15 and the odds are
 * the one in the run, so the three generations read 15, 3, 1, 0 every time.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt, outBack, alpha } from '../shared/StoryKit.js';
import {
  N_PAIRS_W, pairCol, FieldRun, FIELD, drawSoil, drawFieldPot, drawCell, drawChrom,
  drawCellFace, gridXY, gameteChip, childChip,
} from './MeiosisKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const PLANT = { x: 200, y: 140, rx: 68, ry: 60 };
const GAMS = { x: 352, y: 140, dy: 56, r: 38 };   // the two sex cells, above and below
const MIDS = { x: GAMS.x, y: GAMS.y };               // where they meet
const CHILD = { x: 536, y: 140, r: 56 };
const LABELS = 248;
const VERDICT = 284;
const VERDICT2 = 316;
const REALITY = 348;
const LADDER = 380;
const LADDER_X = [130, 330, 530];
const GONE = 416;
const HINT = 496;
const ROD_L = 22;
const ROD_W = 14;
const TAKES = ['the pairs must separate as pairs', 'one of each pair, at random'];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerpN = (a, b, u) => a + (b - a) * u;
/** Where a chromosome sits while it is still loose in the nucleus. */
const LOOSE = (i) => ({ x: i % 2 ? 22 : -22, y: ((i >> 1) - 1) * 36 });
/** Where chromosome i of the sorted line stands, relative to the plant cell. */
const lx = (i) => (i - 2.5) * 24;

/** The child's chromosomes, one row per pair, so a doubled pair and a missing one both show. */
function childRows(counts) {
  const out = [];
  counts.forEach((n, p) => {
    for (let j = 0; j < n; j++) out.push({ p, x: (j - (n - 1) / 2) * 20, y: (p - 1) * 32 });
  });
  return out;
}

export class MeiosisShuffleSceneNoSeparation extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A field of fifteen moong seeds, and above it a plant cell of three homologous pairs being made into two sex '
    + 'cells and then a seed. Turn the dial to sort by count alone: the chromosomes sort into one line, the line is '
    + 'split by count rather than by pair, so one sex cell carries two of a pair and none of another, the seed comes '
    + 'out carrying three of one chromosome, and only about one seed in five is viable. Over three generations the '
    + 'field goes from fifteen sown and three up, to three sown and one up, to one sown and none. With the real rule, '
    + 'where the pairs separate as pairs, every seed comes up and all fifteen are still there.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Sort by count only: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Sort by count only: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Sow the field again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._field = new FieldRun(N_PAIRS_W, FIELD.n);
    this._doneAt = -1;
    this._fired = false;
    this._waveAt = [-1, -1, -1];
  }

  enter(stage) {
    this._doneAt = -1;
    this._fired = false;
    this._waveAt = [-1, -1, -1];
    this._field.reset();
    // a learner who walks straight to the nails beat still finds the run going
    if (stage === S_NAILS) this._field.start(this.mode);
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._field.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._start();
    } else if (id === 'again') { this._dialled = true; this._start(); }
    else return;
    this.requestUiUpdate?.();
  }

  _start() {
    this._doneAt = -1;
    this._fired = false;
    this._waveAt = [-1, -1, -1];
    this._field.start(this.mode);
  }

  // -- the model --------------------------------------------------------------

  update(d) {
    const ended = this._field.step(d);
    if (ended === 'wave') this._waveAt[this._field.wave] = 0;
    if (ended === 'done') {
      this._doneAt = 0;
      if (this.mode === 'off' && !this._fired) {
        this._fired = true;
        this.celebrate(340, 400, 40);
      }
    }
    for (let i = 0; i < 3; i++) if (this._waveAt[i] >= 0) this._waveAt[i] = Math.min(3, this._waveAt[i] + d);
    if (this._doneAt >= 0) this._doneAt = Math.min(3, this._doneAt + d);
  }

  busy() { return this._field.busy || (this._doneAt >= 0 && this._doneAt < 1.6); }

  // -- draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, "Kabir's seeds", 24, 30, { bg: c.s1, size: 16, align: 'left' });
    pill(ctx, c, '3 pairs drawn; a moong cell has 11', 656, 30,
      { bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right' });
    this._cells(ctx, c, t);
    this._fieldRow(ctx, c, t);
    this._labels(ctx, c, t);
  }

  /** The one division the learner watches, drawn across the top. */
  _cells(ctx, c, t) {
    const f = this._field;
    const u = f.cellU;
    const line = clamp01(u / 0.5);
    const out = clamp01((u - 0.46) / 0.54);
    const born = clamp01((u - 0.66) / 0.34);
    const byPairs = this.mode !== 'on';
    const order = f.gamA.concat(f.gamB);          // the sorted line, six rods

    drawCell(ctx, c, PLANT.x, PLANT.y, PLANT.rx, PLANT.ry, { face: null, t, ph: 0 });
    drawCellFace(ctx, c, PLANT.x - 36, PLANT.y - 32, 14, byPairs ? 'full' : 'grip', t);
    // the plant's own six, loose, fading to a record as the line takes them over
    ctx.save();
    ctx.globalAlpha *= 1 - 0.7 * line;
    for (let i = 0; i < 6; i++) {
      drawChrom(ctx, c, PLANT.x + LOOSE(i).x, PLANT.y + LOOSE(i).y, pairCol(c, i >> 1),
        { len: ROD_L, w: ROD_W, ph: i >> 1 });
    }
    ctx.restore();

    const slotA = this._slot(GAMS.x, GAMS.y - GAMS.dy, f.gamA);
    const slotB = this._slot(GAMS.x, GAMS.y + GAMS.dy, f.gamB);
    ctx.save();
    ctx.globalAlpha *= line;
    order.forEach((p, i) => {
      // loose, then into the line, then out to the sex cell it belongs to
      let px = lerpN(LOOSE(i).x, lx(i), line);
      let py = lerpN(LOOSE(i).y, 0, line);
      const toA = byPairs ? i % 2 === 0 : i < 3;
      const gi = byPairs ? i >> 1 : i % 3;
      const dest = toA ? slotA[gi] : slotB[gi];
      px = lerpN(PLANT.x + px, dest.x, out);
      py = lerpN(PLANT.y + py, dest.y, out);
      drawChrom(ctx, c, px, py, pairCol(c, p), { len: ROD_L, w: ROD_W, ph: p });
    });
    ctx.restore();
    this._splitMark(ctx, c, line, byPairs, out);

    this._arrow(ctx, c, PLANT.x + PLANT.rx + 12, GAMS.x - GAMS.r - 8, PLANT.y);
    this._arrow(ctx, c, GAMS.x + GAMS.r + 12, CHILD.x - CHILD.r - 8, CHILD.y);
    this._gamete(ctx, c, GAMS.x, GAMS.y - GAMS.dy, f.gamA, slotA, t, 0, f.stage === 'rest');
    this._gamete(ctx, c, GAMS.x, GAMS.y + GAMS.dy, f.gamB, slotB, t, 1.7, f.stage === 'rest');
    if (f.stage !== 'rest') pill(ctx, c, '+', MIDS.x, MIDS.y, { bg: c.bgSurface, ink: c.label, size: 15 });

    const k = outBack(born);
    ctx.save();
    ctx.translate(CHILD.x, CHILD.y);
    ctx.scale(k, k);
    ctx.translate(-CHILD.x, -CHILD.y);
    drawCell(ctx, c, CHILD.x, CHILD.y, CHILD.r, CHILD.r * 0.9, { face: null, t, ph: 0.5 });
    drawCellFace(ctx, c, CHILD.x - 32, CHILD.y - 32, 12, byPairs ? 'full' : 'grip', t);
    for (const r of childRows(f.childCount)) {
      drawChrom(ctx, c, CHILD.x + r.x, CHILD.y + r.y, pairCol(c, r.p), { len: ROD_L, w: ROD_W, ph: r.p });
    }
    ctx.restore();
    if (f.stage === 'rest' || born < 0.55) {
      if (f.stage === 'rest') pill(ctx, c, '?', MIDS.x, MIDS.y, { bg: c.s5, size: 22 });
      pill(ctx, c, '?', CHILD.x, CHILD.y, { bg: c.s5, size: 22 });
    }
  }

  /**
   * The mark that says how the line was cut: three pair bars when the pairs
   * separate as pairs, one divider down the middle when it is cut by count.
   */
  _splitMark(ctx, c, line, byPairs, out) {
    if (line < 0.15) return;
    const a = clamp01((line - 0.15) / 0.3) * (1 - out);
    ctx.save();
    ctx.strokeStyle = byPairs ? c.good : c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.globalAlpha *= a;
    if (byPairs) {
      for (let k = 0; k < N_PAIRS_W; k++) {
        const y = PLANT.y + 16;
        const x0 = PLANT.x + (k * 2 - 2.5) * 24 - 8;
        ctx.beginPath();
        ctx.moveTo(x0, y); ctx.lineTo(x0 + 40, y);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(PLANT.x, PLANT.y - 16); ctx.lineTo(PLANT.x, PLANT.y + 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** A chunky arrow, so the flow reads even while the chromosomes are in flight. */
  _arrow(ctx, c, x0, x1, y) {
    ctx.save();
    ctx.fillStyle = alpha(c.labelMuted, 0.8);
    ctx.beginPath();
    ctx.moveTo(x0, y - 5);
    ctx.lineTo(x1 - 10, y - 5);
    ctx.lineTo(x1 - 10, y - 12);
    ctx.lineTo(x1, y);
    ctx.lineTo(x1 - 10, y + 12);
    ctx.lineTo(x1 - 10, y + 5);
    ctx.lineTo(x0, y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Where the j-th chromosome of a sex cell's set sits, in canvas coordinates. */
  _slot(cx, cy, set) {
    return gridXY(set.length).map((p) => ({ x: cx + p.x * 0.78, y: cy + p.y * 0.78 }));
  }

  _gamete(ctx, c, x, y, set, slot, t, ph, empty) {
    drawCell(ctx, c, x, y, GAMS.r, GAMS.r * 0.9, { face: null, t, ph });
    drawCellFace(ctx, c, x - 20, y - 22, 12, this.mode === 'on' ? 'grip' : 'full', t);
    if (empty) return;                       // not made yet: the question mark is the answer
    for (let i = 0; i < set.length; i++) {
      drawChrom(ctx, c, slot[i].x, slot[i].y, pairCol(c, set[i]), { len: ROD_L, w: ROD_W, ph: set[i] });
    }
  }

  /** The field, and the three numbers it produced. */
  _fieldRow(ctx, c, t) {
    drawSoil(ctx, c);
    const n = this._field.shown;
    for (let i = 0; i < n; i++) drawFieldPot(ctx, c, this._field, i, t);
    if (this._field.got === 0 && this._field.stage === 'done') {
      pill(ctx, c, 'none left', 340, GONE, { bg: c.bad, size: 16 });
    }
    for (let i = 0; i < 3; i++) {
      if (this._waveAt[i] < 0) continue;
      const q = popAt(this._waveAt[i], 0.1);
      if (!q) continue;
      const w = this._field.waves[i];
      if (!w) continue;
      pill(ctx, c, `gen ${i + 1}: ${w.up} of ${w.sown} up`, LADDER_X[i], LADDER,
        { bg: w.up === w.sown ? c.good : w.up ? c.warning : c.bad, size: 14, ...q });
    }
  }

  _labels(ctx, c, t) {
    const f = this._field;
    pill(ctx, c, 'a plant cell', PLANT.x, LABELS, { bg: c.s5, size: 14 });
    pill(ctx, c, 'two sex cells', GAMS.x, LABELS, { bg: c.s5, size: 14 });
    pill(ctx, c, 'the seed', CHILD.x, LABELS, { bg: c.s5, size: 14 });
    drawKabir(ctx, c, 46, 306, 0.76, this.mode === 'on' ? 'oops' : 'proud', t);
    pill(ctx, c, 'sort by count only', 90, 336, { bg: c.warning, size: 14 });
    if (f.stage === 'rest') return;

    if (this._doneAt >= 0) {
      const q = popAt(this._doneAt, 0);
      if (q) {
        const on = this.mode === 'on';
        pill(ctx, c, gameteChip(f.gamA, N_PAIRS_W), GAMS.x, VERDICT, { bg: on ? c.bad : c.good, size: 15, ...q });
        pill(ctx, c, childChip(f.gamA, f.gamB, N_PAIRS_W, this.mode), CHILD.x, VERDICT2,
          { bg: on ? c.bad : c.good, size: 15, ...q });
        if (on) pill(ctx, c, 'the real rule: 15 of 15', 340, REALITY, { bg: c.good, size: 15, ...q });
      }
    }

    if (this.stage === S_NAILS) {
      let x = 40;
      TAKES.forEach((text, i) => {
        const q = popAt(this.age, 0.25 * i);
        if (!q) return;
        x += pill(ctx, c, text, x, HINT, { bg: i ? c.s7 : c.good, size: 15, align: 'left', ...q }).w + 12;
      });
      return;
    }
    if (f.stage === 'rest' && !this._dialled) {
      pill(ctx, c, 'turn the dial', 340, HINT, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (f.stage === 'rest') {
      pill(ctx, c, 'sow the field again', 340, HINT, { bg: c.s5, size: 15 });
    }
  }
}
