/**
 * MolecularPunnettScene - blk-l08-04-01-s02 (observe). Flip a box of the Punnett
 * square and read what is under the letters: the two copies of the gene, the
 * protein each copy makes in the fold-it grid, and the starch the enzyme
 * branches inside a developing seed at a thousand times. Then watch the three
 * seeds dry and see which one wrinkles.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens  - the square as before; the gene tape is a drawing of a real gene,
 *             read in 1990; the starch panel is a seed at a thousand times.
 *   1 RR    - two working copies; the protein's pocket takes a chain; the
 *             starch forks and the seed packs away a lot of it.
 *   2 rr    - no working copy; the 800-letter block sits at the 3' end of the
 *             tape; the protein is the R chain with its C-terminal tail cut off,
 *             so the enzyme does nothing and the starch stays straight.
 *   3 Rr    - both spellings, one working copy, and the starch still forks.
 *   4 Dry   - all three seeds fill and dry in turn. The wrinkle is the
 *             branching shortfall, so only the rr seed puckers.
 *
 * Canvas: the enzyme gripping the chain, the forks landing one at a time and
 * the seeds shrinking as they dry are continuous motion. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, drawShelf, pill, popAt, alpha } from '../shared/StoryKit.js';
import {
  HEAD_Y, GENE, PIPE, GRID, TAPE_ROW_Y, BENCH, TIMES,
  BOXES, GENES, phenotypeOf,
  drawTape, drawAlleleChip, drawProtein, drawStarchPanel, drawSeed, drawSquare, squareHit,
  drawTank, BenchRun,
} from './MolecularPunnettKit.js';

const S_LENS = 0, S_RR = 1, S_RRLOW = 2, S_HYB = 3, S_DRY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_RR, dwellMs: null }],
  [{ idx: S_RRLOW, dwellMs: null }],
  [{ idx: S_HYB, dwellMs: null }],
  [{ idx: S_DRY, dwellMs: null }],
];
/** Which box each beat opens for the learner. */
const STAGE_BOX = { [S_RR]: 'RR', [S_RRLOW]: 'rr', [S_HYB]: 'Rr' };
const DRY_ORDER = ['RR', 'Rr', 'rr'];
/** The boxes the beats before this one have opened, in beat order. */
const BEAT_BOXES = [S_RR, S_RRLOW, S_HYB].map((s) => STAGE_BOX[s]);

/** The starch chip, held until the forks have all landed. */
const STARCH_CHIP = (frac) => (frac > 0.95 ? 'branched' : frac > 0.35 ? 'half branched' : 'straight');

export class MolecularPunnettScene extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A Punnett square for a pea seed\'s shape, flipped over so each box shows what is under the ' +
    'letters. RR carries two working copies of the starch-branching enzyme: the protein folds with a ' +
    'pocket, the enzyme cuts and reattaches glucose to make forks, and the branched starch packs ' +
    'away a seed that swells and dries round. rr carries the broken spelling, which has eight hundred ' +
    'extra letters at the end of the gene, so its message is read into a chain that stops early and is ' +
    'missing its tail: the enzyme does nothing, the starch in the panel takes no forks and stays a ' +
    'straight rod, and the seed dries wrinkled. Rr has one working copy of each, and one copy is ' +
    'enough: its starch is fully branched and its seed is round. Watch all three dry and only the rr ' +
    'seed wrinkles.';

  static CONTROLS = [
    { type: 'select', id: 'box', label: 'Box:', options: [
      { value: 'RR', label: 'RR' }, { value: 'Rr', label: 'Rr' },
      { value: 'rR', label: 'rR' }, { value: 'rr', label: 'rr' },
    ] },
    { type: 'button', id: 'copy', label: 'Read the other copy' },
    { type: 'button', id: 'again', label: 'Watch again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new BenchRun();
    this._box = 'RR';
    this._copy = 0;
    this._seq = 0;
    this._cel = false;
    this._seen = new Set();
  }

  // -- the box currently open ------------------------------------------------------

  /** The square's rR box is the same pair of alleles as Rr; the bench knows it as Rr. */
  get gene() { return this._box === 'rR' ? 'Rr' : this._box; }
  get info() { return GENES[this.gene]; }
  /** The allele of the copy being read, and the run of the open box. */
  get allele() { return this.info.alleles[this._copy]; }
  get run() { return this._bench.run(this.gene); }

  lensRows() {
    return [
      { icon: (g, x, y) => {
        g.strokeStyle = this.colors.accent; g.lineWidth = 2.5;
        for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) g.strokeRect(x - 15 + k * 16, y - 15 + i * 16, 13, 13);
      }, text: 'the square as before', sub: 'two boxes, four letters' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 3, y - 3, 12, 0, Math.PI * 2);
        g.strokeStyle = this.colors.s1; g.lineWidth = 3; g.stroke();
        g.beginPath(); g.moveTo(x + 6, y + 6); g.lineTo(x + 15, y + 15);
        g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
      }, text: `starch in a seed: 1000${TIMES}`, sub: 'a magnified patch of one seed' },
      { icon: (g, x, y) => {
        for (let i = 0; i < 5; i++) {
          g.fillStyle = i >= 1 && i < 4 ? this.colors.warning : this.colors.s3;
          g.fillRect(x - 17 + i * 7, y - 8, 5, 16);
        }
      }, text: 'the gene: found 1990', sub: 'the tape itself is a drawing' },
    ];
  }

  enter(stage) {
    this._cel = false;
    this._seq = 0;
    this._bench.reset();
    // Which boxes the lesson has opened by now, so a beat entered directly
    // shows the same visited chips as a beat walked to.
    this._seen = new Set(BEAT_BOXES.slice(0, stage >= S_HYB ? BEAT_BOXES.length : stage - S_RR + 1));
    const box = STAGE_BOX[stage];
    if (stage === S_DRY) {
      // The drying beat shows all three at once, so the square's open box and the
      // gene panel above it are named here rather than left over from whichever
      // box the learner happened to read last.
      this._box = 'RR';
      this._copy = 0;
      this._bench.run('RR').open();
    } else if (box) {
      this._box = box;
      this._copy = 0;
      this._seen.add(this.gene);
      this._bench.run(this.gene).open();
    }
  }

  // -- controls -----------------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._bench.busy; }
  getControlValue(id) { return id === 'box' ? this._box : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'box') this.flip(value);
    else if (id === 'copy') { this._copy = this._copy === 0 ? 1 : 0; this._syncCopy(); }
    else if (id === 'again') this._replay();
    this.requestUiUpdate?.();
  }

  _syncCopy() {
    if (this.stage === S_DRY) return;
    this._bench.reset();
    this._bench.run(this.gene).open();
  }

  _replay() {
    if (this.stage === S_DRY) {
      this._bench.reset();
      this._seq = 0;
      this._bench.run('RR').open();
    } else if (this.stage !== S_LENS) {
      this._bench.reset();
      this._bench.run(this.gene).open();
    }
  }

  // -- pointer -------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const g = squareHit(p);
    if (g) { this.flip(g); return; }
    for (let i = 0; i < 2; i++) {
      if (Math.abs(p.y - TAPE_ROW_Y[i]) < 22 && p.x > 224 && p.x < 540) {
        this._copy = i;
        this._syncCopy();
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  flip(box) {
    if (!BOXES.includes(box)) return;
    this._box = box;
    this._seen.add(this.gene);
    if (this.stage !== S_DRY) this._syncCopy();
  }

  // -- the frame -----------------------------------------------------------------------

  update(d) {
    if (this.stage === S_DRY) {
      this._bench.step(d);                       // all three, at the bench's own speed
      const g = DRY_ORDER[this._seq];
      if (!g) return;
      const r = this._bench.run(g);
      if (r.phase === 'built') r.startDrying();
      else if (r.phase === 'dryed') {
        this._seq += 1;
        if (this._seq < DRY_ORDER.length) this._bench.run(DRY_ORDER[this._seq]).open();
        else if (!this._cel) { this._cel = true; this.celebrate(340, 300, 30); }
      }
    } else if (this.stage !== S_LENS) {
      this.run.step(d);
    }
  }

  busy() { return this._bench.busy; }

  draw(ctx, c, t) {
    // The Lens card lands on the middle of the board, so the beat it covers is
    // drawn with its apparatus but no lettering: nothing sits under the card.
    const quiet = this.stage === S_LENS;
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 664, 474);
    this._header(ctx, c, t, quiet);
    drawSquare(ctx, c, { open: this._box, t, quiet });
    this._visitChips(ctx, c, quiet);
    this._genePanel(ctx, c, t, quiet);
    this._pipePanel(ctx, c, t, quiet);
    this._benchRow(ctx, c, t, quiet);
  }

  /** A chip, or nothing at all on the beat the Lens card is open. */
  _chip(ctx, c, text, x, y, o) { return this.stage === S_LENS ? null : pill(ctx, c, text, x, y, o); }

  _header(ctx, c, t, quiet) {
    this._chip(ctx, c, 'the gene: found 1990', 664, HEAD_Y, { bg: c.labelMuted, size: 14, align: 'right' });
    if (!quiet && this.stage >= S_RR && this.stage <= S_HYB) {
      pill(ctx, c, 'tap a box to flip it', 40, HEAD_Y,
        { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.04 * Math.sin(t * 4) });
    }
  }

  _visitChips(ctx, c, quiet) {
    if (quiet) return;
    DRY_ORDER.forEach((g, i) => {
      const on = this._seen.has(g) || this.stage === S_DRY;
      pill(ctx, c, g, 60 + i * 49, 220, { bg: on ? c.accent : c.labelMuted, size: 14 });
    });
  }

  // -- the two copies of the gene --------------------------------------------------------

  _genePanel(ctx, c, t, quiet) {
    const info = this.info;
    drawCard(ctx, c, GENE.x, GENE.y, GENE.w, GENE.h);
    this._chip(ctx, c, 'the gene: two copies', 232, 62, { bg: c.labelMuted, size: 14, align: 'left' });
    this._chip(ctx, c, `${info.copies} working ${info.copies === 1 ? 'copy' : 'copies'}`, 646, 62,
      { bg: info.copies > 0 ? c.s3 : c.bad, size: 14, align: 'right' });
    info.alleles.forEach((kind, i) => {
      const cy = TAPE_ROW_Y[i];
      drawTape(ctx, c, kind, cy, { lit: 1 });
      drawAlleleChip(ctx, c, kind, cy, { quiet, scale: this._copy === i ? 1.1 : 1 });
      if (i === 1 && !quiet) {
        const q = popAt(this.age, 0.3);
        if (q) {
          // clear of the strip: the chip sits past the 3' end, where the bracket
          // over the insertion block is still visible
          pill(ctx, c, kind === 'r' ? '800 letters' : 'reads clean', 600, cy,
            { bg: kind === 'r' ? c.warning : c.s3, size: 14, ...q });
        }
      }
    });
  }

  // -- the protein it makes, and the starch the protein builds -----------------------------

  _pipePanel(ctx, c, t, quiet) {
    const r = this.run;
    const frac = r.frac * r.built;
    drawCard(ctx, c, PIPE.x, PIPE.y, PIPE.w, PIPE.h);
    this._chip(ctx, c, 'the protein', 232, 220, { bg: c.labelMuted, size: 14, align: 'left' });
    this._chip(ctx, c, 'the starch', 420, 220, { bg: c.labelMuted, size: 14, align: 'left' });
    this._chip(ctx, c, `1000${TIMES}`, 652, 220, { bg: c.labelMuted, size: 14, align: 'right' });

    drawTank(ctx, c, GRID, { t, n: 5 });
    drawProtein(ctx, c, this.allele, { t });
    this._chip(ctx, c, this.allele === 'R' ? 'the whole chain' : 'stops early', 300, 352,
      { bg: this.allele === 'R' ? c.s3 : c.bad, size: 14 });
    this._chip(ctx, c, `copy ${this._copy + 1}`, 412, 352, { bg: c.accent, size: 14 });

    // the hand-off from the protein to what it builds
    ctx.save();
    ctx.strokeStyle = alpha(c.accent, 0.85);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(391, 272); ctx.lineTo(402, 282); ctx.lineTo(391, 292);
    ctx.stroke();
    ctx.restore();

    drawStarchPanel(ctx, c, {
      t, frac, copies: this.info.copies, running: r.phase === 'build', quiet,
    });
    if (r.settled && !quiet) {
      const q = popAt(this.age, 0);
      if (q) pill(ctx, c, STARCH_CHIP(r.frac), 536, 352, { bg: c.accent, size: 14, ...q });
    }
  }

  // -- the three seeds ---------------------------------------------------------------------

  _benchRow(ctx, c, t, quiet) {
    DRY_ORDER.forEach((g, i) => {
      const r = this._bench.run(g);
      const x = BENCH.xs[i];
      const open = this.stage !== S_DRY && g === this.gene;
      const filled = r.built > 0.03;
      drawSeed(ctx, c, x, BENCH.cy, BENCH.r, {
        t, wrinkle: filled ? r.wrinkle * r.dry : 0, dry: r.dry,
        starch: filled ? r.frac * r.built : null,
        leaving: r.phase === 'dry' ? r.dry : 0,
        lit: this.stage === S_DRY || open ? 1 : 0.6,
      });
      if (quiet) return;
      pill(ctx, c, g, x, BENCH.y, { bg: open || this.stage === S_DRY ? c.accent : c.labelMuted, size: 15 });
      if (r.done) {
        const ph = phenotypeOf(r.frac);
        const q = popAt(this.age, 0);
        if (q) pill(ctx, c, ph.text, x, 500, { bg: c[ph.tone], size: 15, ...q });
      }
    });
  }
}
