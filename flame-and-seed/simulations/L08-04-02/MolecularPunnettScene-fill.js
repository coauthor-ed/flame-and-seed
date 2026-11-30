/**
 * MolecularPunnettScene-fill - blk-l08-04-02-s02 (observe). Six genes, four
 * reasons for dominance: read both alleles' proteins, fill the square's three
 * boxes with what shows, say which allele is the dominant one, then check the
 * square against the cell. Six to win.
 *
 * Beats (splitSteps() counts 6):
 *   0 Lens    - the Lens card: the proteins are drawn in the fold-it grid, each
 *               box is judged by the sim's rule for that gene, six genes chosen
 *               to show four different reasons.
 *   1 Gene 1  - the starch-branching enzyme of Book V L02: one allele folds
 *               with a pocket, one is splayed and pocketless. Fill the square.
 *   2 Gene 2  - the relay receptor: one sends, one carries a bolt that jams a
 *               working copy that is there. Fill.
 *   3 Gene 3  - the pigment enzyme: one makes the colour, one makes none. Fill.
 *   4 Gene 4  - the sickle haemoglobin of Book VI L04. Fill, then flip oxygen
 *               high and low and fill again: this square is read twice.
 *   5 Six     - the two more genes, and the sim's summary of why each dominant
 *               allele was dominant. Any row opens for a refill.
 *
 * Canvas: the cell playing its part, the two proteins folding and jamming, and
 * the record rail are motion and evidence, so this is a canvas scene. Labels
 * are chips only; the why stays in the summary and in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, drawCard, pill, popAt, mix, rr } from '../shared/StoryKit.js';
import {
  GENES, NGENES, GTS, geneOf, truthOf, o2Keys, domOptions, domIsRight, mark,
  LAY, railX, cardRect, alleleRect, drawPhen, drawProtein, drawAlleleArt, drawFoldGrid,
  drawSquareCard, drawRail, CheckRun,
} from './PunnettKit.js';

const S_LENS = 0, S_G1 = 1, S_G2 = 2, S_G3 = 3, S_G4 = 4, S_SUM = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_G1, dwellMs: null }],
  [{ idx: S_G2, dwellMs: null }],
  [{ idx: S_G3, dwellMs: null }],
  [{ idx: S_G4, dwellMs: null }],
  [{ idx: S_SUM, dwellMs: null }],
];
const STAGE_GENE = { [S_G1]: 0, [S_G2]: 1, [S_G3]: 2, [S_G4]: 3 };
/** The summary board. */
const SUM = { x: 16, y: 104, w: 648, h: 332, head: 126, rowY: 156, rowH: 50 };

export class MolecularPunnettSceneFill extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Six genes, each with two alleles whose proteins are drawn. For each gene you fill the square: say what ' +
    'shows for the first spelling twice, for the mixed pair, and for the second spelling twice, then say which ' +
    'allele is dominant and check it against what the cell really does. Gene one, a starch enzyme, is the ' +
    'working spelling dominant, because one working copy is enough. Gene two, a relay receptor, is the ' +
    'jamming spelling that is dominant, because it blocks a working copy that is there. Gene three, a pigment ' +
    'enzyme, is the working one. Gene four, the sickle haemoglobin, is neither: with plenty of oxygen the ' +
    'mixed pair is well, and with very little oxygen its blood sickles a little. Gene five, a growth gene, is ' +
    'a rare harmful spelling that is dominant, and gene six, eye colour, has a common recessive spelling. ' +
    'Dominant only means shows in a hybrid.';

  static CONTROLS = [
    { type: 'select', id: 'gene', label: 'Gene:', options: [
      { value: '1', label: '1 enzyme' }, { value: '2', label: '2 receptor' },
      { value: '3', label: '3 pigment' }, { value: '4', label: '4 blood' },
      { value: '5', label: '5 growth' }, { value: '6', label: '6 eye' },
    ] },
    { type: 'button', id: 'why', label: 'Why each one' },
    { type: 'button', id: 'hi', label: 'oxygen: high', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'lo', label: 'oxygen: low', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'check', label: 'Check the square' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rec = GENES.map(() => ({
      fills: { hi: [-1, -1, -1], lo: [-1, -1, -1] },
      dom: null,
      res: { hi: null, lo: null },
      t: -1,
    }));
    this._gene = 0;
    this._view = 'fill';
    this._o2 = 'hi';
    this._run = new CheckRun();
    this._runOn = false;
    this._markAge = -1;
    this._foundAge = -1;
    this._hit = [];
    // a flag, not a counter: hit boxes are stale until the next draw redraws them
    this._hitsStale = true;
    this.mode = '';
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    this._view = stage === S_SUM ? 'sum' : 'fill';
    if (stage in STAGE_GENE) this._gene = STAGE_GENE[stage];
    // the summary names its own gene too: the slide leaves the learner on the
    // last one ("Two more"), so a scene mounted straight onto the summary holds
    // the same highlighted row as one that walked there
    else if (stage === S_SUM) this._gene = NGENES - 1;
    this._o2 = 'hi';
    this._run.reset();
    this._markAge = -1;
    this.mode = this._gene === 3 ? 'hi' : '';
    this._touch();
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------------------

  _filling() { return this._view === 'fill' && this.stage !== S_LENS; }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'gene' || id === 'why') return false;
    if (id === 'check') return !this._filling();
    if (id === 'hi' || id === 'lo') return !(this._filling() && this._gene === 3);
    return true;
  }

  isControlDisabled(id) { return id === 'check' && this._run.busy; }

  getControlValue(id) { return id === 'gene' ? String(this._gene + 1) : undefined; }

  _goto(i, view = 'fill') {
    this._gene = Math.max(0, Math.min(NGENES - 1, i));
    this._view = view;
    this._o2 = 'hi';
    this._run.reset();
    this._markAge = -1;
    this.mode = this._gene === 3 ? 'hi' : '';
    this._touch();
    this.requestUiUpdate?.();
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'gene') this._goto((parseInt(value, 10) || 1) - 1);
    else if (id === 'why') { this._view = 'sum'; this._touch(); this.requestUiUpdate?.(); }
    else if (id === 'hi' || id === 'lo') {
      this._o2 = id;
      this.mode = id;
      this._run.reset();
      this._markAge = -1;
      this._touch();
      this.requestUiUpdate?.();
    } else if (id === 'check') this._check();
  }

  // -- The learner's marks ---------------------------------------------------------------------

  _touch() { this._hitsStale = true; }
  _rec_() { return this._rec[this._gene]; }
  _key() { return this._gene === 3 ? this._o2 : 'hi'; }
  _shownRes() { return this._markAge >= 0 ? this._rec_().res[this._key()] : null; }
  _done(i) {
    const r = this._rec[i];
    return o2Keys(GENES[i]).every((k) => r.res[k] && r.res[k].ok);
  }
  _doneCount() { return GENES.reduce((n, _, i) => n + (this._done(i) ? 1 : 0), 0); }
  /** What the box shows: the learner's claim, or the truth once the cell has played. */
  _shown(gt) {
    const gene = geneOf(this._gene);
    if (this._run.on || this._rec_().res[this._key()]) return truthOf(gene, gt, this._o2);
    const f = this._rec_().fills[this._key()];
    const i = GTS.indexOf(gt);
    return f[i] >= 0 ? gene.phens[f[i]] : null;
  }

  /** The first box still waiting for a pick: the one the ring points at. */
  _nextBox() {
    const f = this._rec_().fills[this._key()];
    const i = f.findIndex((v) => v < 0);
    return i < 0 ? 0 : i;
  }

  _cycle(i) {
    const gene = geneOf(this._gene);
    const f = this._rec_().fills[this._key()];
    f[i] = f[i] + 1 >= gene.phens.length ? -1 : f[i] + 1;
    this._rec_().res[this._key()] = null;
    this._run.reset();
    this._markAge = -1;
    this._touch();
    this.requestUiUpdate?.();
  }

  _chooseDom(pick) {
    this._rec_().dom = pick;
    this._rec_().res[this._key()] = null;
    this._run.reset();
    this._markAge = -1;
    this._touch();
    this.requestUiUpdate?.();
  }

  _check() {
    if (this._run.busy) return;
    const gene = geneOf(this._gene);
    const key = this._key();
    const rec = this._rec_();
    const f = rec.fills[key];
    const marks = GTS.map((gt, i) => f[i] >= 0 && gene.phens[f[i]] === truthOf(gene, gt, key));
    const domOk = domIsRight(gene, rec.dom);
    const nRight = marks.filter(Boolean).length + (domOk ? 1 : 0);
    rec.res[key] = { marks, domOk, nRight, ok: nRight === 4 };
    this._markAge = -1;
    this._run.fire();
    if (this._doneCount() === NGENES && this._foundAge < 0) {
      this._foundAge = 0;
      this.celebrate(W / 2, 250, 34);
    }
    this._touch();
  }

  // -- Pointer ----------------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (this._hitsStale) return;
    for (const h of this._hit) {
      if (p.x < h.x || p.x > h.x + h.w || p.y < h.y - h.h / 2 || p.y > h.y + h.h / 2) continue;
      if (h.k === 'card') this._cycle(h.i);
      else if (h.k === 'dom') this._chooseDom(h.i);
      else if (h.k === 'check') this._check();
      else this._goto(h.i, h.k === 'row' ? 'fill' : this._view);
      return;
    }
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    this._run.step(d);
    if (this._runOn && !this._run.on) this._markAge = 0;
    this._runOn = this._run.on;
    if (this._markAge >= 0) this._markAge += d;
    if (this._foundAge >= 0) this._foundAge += d;
  }

  busy() { return this._run.busy; }

  // -- Draw -------------------------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => drawProtein(g, c, 'work', x, y, 0.5, { t: 0 }), text: 'proteins drawn in the fold-it grid', sub: 'the beads are 1000\u00d7 life size' },
      { icon: (g, x, y) => {
        rr(g, x - 15, y - 11, 30, 22, 6);
        g.fillStyle = mix(c.bgDeep, c.bgSurface, 0.7); g.fill();
        g.beginPath(); g.arc(x - 6, y, 5, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
        g.beginPath(); g.arc(x + 7, y + 1, 4, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
      }, text: 'one rule per gene', sub: 'the sim decides what shows' },
      { icon: (g, x, y) => {
        for (let i = 0; i < 6; i++) {
          rr(g, x - 27 + i * 9, y - 7, 7, 15, 2.5);
          g.fillStyle = i < 4 ? c.good : mix(c.bgSurface, c.labelMuted, 0.8);
          g.fill();
        }
      }, text: 'six genes, four reasons' },
    ];
  }

  draw(ctx, c, t) {
    this._hit = [];
    this._hitsStale = false;
    drawWall(ctx, c);
    if (this._view === 'sum') this._drawSummary(ctx, c, t);
    else this._drawFill(ctx, c, t);
  }

  // -- The fill board ---------------------------------------------------------------------------

  _drawFill(ctx, c, t) {
    const gene = geneOf(this._gene);
    const shelf = this.stage === S_LENS;
    drawShelf(ctx, c, 12, 668, 500);
    const a = pill(ctx, c, `gene ${this._gene + 1} of 6`, 20, LAY.headY, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, gene.name, a.x0 + a.w + 8, LAY.headY, { bg: c[gene.col], size: 15, align: 'left' });
    pill(ctx, c, `${this._doneCount()} of 6 filled`, 660, LAY.headY, { bg: c.s5, size: 15, align: 'right' });
    if (shelf) { this._drawLensBench(ctx, c, t); return; }

    // the two alleles, each with the fold-it grid of its chain
    for (let side = 0; side < 2; side++) {
      const al = side ? gene.B : gene.A;
      const b = alleleRect(side);
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      pill(ctx, c, al.letter, b.x + 42, b.y + 40, { bg: side ? c.s2 : c.s1, size: 26, display: true });
      drawAlleleArt(ctx, c, gene, al, b.x + 156, b.y + 58, 1.1, { t, sub: gene.job === 'enzyme' && side === 0, inK: 0.8, seed: al.seed });
      drawFoldGrid(ctx, c, al.kind, b.x + 232, b.y + 36, 1.04, { seed: al.seed });
    }

    pill(ctx, c, 'what shows in each box', 20, LAY.subY, { bg: mix(c.bgSurface, c.labelMuted, 0.8), size: 15, align: 'left' });
    if (this._gene === 3) {
      pill(ctx, c, `oxygen: ${this._o2 === 'hi' ? 'high' : 'low'}`, 660, LAY.subY, { bg: this._o2 === 'hi' ? c.warning : c.s7, size: 15, align: 'right' });
    } else if (gene.freq) {
      // the pill names its own allele, so gene 6 reads "b: common" and never
      // claims that the dominant brown allele is the common one
      pill(ctx, c, `${gene.freq.letter}: ${gene.freq.text}`, 660, LAY.subY, { bg: c.labelMuted, size: 15, align: 'right' });
    } else {
      pill(ctx, c, 'tap a box', 660, LAY.subY, { bg: c.accent, size: 15, align: 'right' });
    }

    const res = this._shownRes();
    for (let i = 0; i < 3; i++) {
      const box = cardRect(i);
      const gt = GTS[i];
      const shown = this._shown(gt);
      const pick = this._rec_().fills[this._key()][i];
      drawSquareCard(ctx, c, box, {
        t, gene, gt, ph: shown, pick,
        mark: res ? res.marks[i] : null,
        focus: !res && pick < 0 && i === this._nextBox(),
        pale: gene.key === 'pigment' && gt === 'Aa' && shown === 'coloured',
        runK: this._run.on ? this._run.cardK(i) : 1,
        sub: gene.job === 'enzyme' && this._run.on,
        inK: this._run.cardK(i),
        showProt: true,
      });
      this._hit.push({ k: 'card', i, x: box.x, y: box.y + box.h / 2, w: box.w, h: box.h });
    }

    this._drawAnswer(ctx, c, t);
    pill(ctx, c, 'the six genes', 20, LAY.railY + 12, { bg: c.s5, size: 14, align: 'left' });
    for (let i = 0; i < NGENES; i++) {
      this._hit.push({ k: 'gene', i, x: railX(i), y: LAY.railY + 12, w: LAY.railW, h: LAY.railH });
    }
    drawRail(ctx, c, GENES.map((_, i) => this._done(i)), this._gene, LAY.railY);
  }

  _drawAnswer(ctx, c, t) {
    const gene = geneOf(this._gene);
    const res = this._shownRes();
    pill(ctx, c, 'shows in the hybrid:', 20, LAY.ansY, { bg: mix(c.bgSurface, c.labelMuted, 0.8), size: 15, align: 'left' });
    const full = this._rec_().fills[this._key()].every((v) => v >= 0) && this._rec_().dom != null;
    const chk = pill(ctx, c, 'check the square', 660, LAY.ansY, {
      bg: full && !res ? c.accent : c.s5, size: 16, align: 'right',
      scale: full && !res ? 1 + 0.05 * Math.sin(t * 5) : 1,
    });
    this._hit.push({ k: 'check', i: 0, x: chk.x0, y: LAY.ansY, w: chk.w, h: chk.h });

    const opts = domOptions(gene);
    let x = 20;
    for (let i = 0; i < opts.length; i++) {
      const on = this._rec_().dom === i;
      const p = pill(ctx, c, opts[i], x + 14, LAY.chipY, {
        bg: on ? (i === 2 ? c.warning : gene.col) : mix(c.bgSurface, c.labelMuted, 0.8),
        size: 16, align: 'left',
      });
      x += p.w + 8;
      this._hit.push({ k: 'dom', i, x: p.x0, y: LAY.chipY, w: p.w, h: p.h });
    }
    if (res) {
      mark(ctx, c, 468, LAY.chipY, res.domOk, 11);
      const q = popAt(this._markAge, 0) || {};
      pill(ctx, c, res.ok ? 'all four right' : `${res.nRight} of 4 right`, 656, LAY.chipY, {
        bg: res.ok ? c.good : c.warning, size: 15, align: 'right', ...q,
      });
    } else {
      pill(ctx, c, 'three boxes and one letter', 660, LAY.chipY, { bg: mix(c.bgSurface, c.labelMuted, 0.8), size: 14, align: 'right' });
    }
    const rec = this._rec_();
    if (rec.t >= 0 && this._done(this._gene)) {
      const q = popAt(rec.t, 0);
      if (q) pill(ctx, c, 'gene filled', 348, LAY.chipY, { bg: c.good, size: 15, ...q });
    }
  }

  // -- The summary board ------------------------------------------------------------------------

  _drawSummary(ctx, c, t) {
    const n = this._doneCount();
    drawShelf(ctx, c, 12, 668, 500);
    pill(ctx, c, 'why each one is dominant', 20, LAY.headY, { bg: c.s5, size: 16, align: 'left' });
    pill(ctx, c, `${n} of 6 filled`, 660, LAY.headY, { bg: c.s5, size: 15, align: 'right' });
    pill(ctx, c, 'the six genes', 20, 82, { bg: c.s5, size: 14, align: 'left' });
    drawRail(ctx, c, GENES.map((_, i) => this._done(i)), this._gene, 70);
    for (let i = 0; i < NGENES; i++) {
      this._hit.push({ k: 'gene', i, x: railX(i), y: 82, w: LAY.railW, h: LAY.railH });
    }

    drawCard(ctx, c, SUM.x, SUM.y, SUM.w, SUM.h);
    pill(ctx, c, 'gene', 44, SUM.head, { bg: mix(c.bgSurface, c.labelMuted, 0.8), size: 14 });
    pill(ctx, c, 'the two spellings', 240, SUM.head, { bg: mix(c.bgSurface, c.labelMuted, 0.8), size: 14 });
    pill(ctx, c, 'shows', 350, SUM.head, { bg: mix(c.bgSurface, c.labelMuted, 0.8), size: 14 });
    pill(ctx, c, 'why', 420, SUM.head, { bg: mix(c.bgSurface, c.labelMuted, 0.8), size: 14 });

    for (let i = 0; i < NGENES; i++) {
      const g = GENES[i];
      const y = SUM.rowY + i * SUM.rowH;
      const done = this._done(i);
      if (i === this._gene) {
        rr(ctx, SUM.x + 8, y - 18, SUM.w - 16, SUM.rowH - 6, 9);
        ctx.fillStyle = mix(c.bgSurface, c.accent, 0.18);
        ctx.fill();
      }
      pill(ctx, c, String(i + 1), 44, y, { bg: c[g.col], size: 15 });
      pill(ctx, c, g.name, 64, y, { bg: c[g.col], size: 14, align: 'left' });
      pill(ctx, c, g.A.letter, 236, y, { bg: c.s1, size: 15 });
      pill(ctx, c, g.B.letter, 276, y, { bg: c.s2, size: 15 });
      // an unfilled row keeps its answer: the summary only fills in what the
      // learner has actually earned
      const dL = !done ? '?'
        : g.dom === 'A' ? g.A.letter : g.dom === 'B' ? g.B.letter : 'neither';
      pill(ctx, c, dL, 352, y, { bg: done ? c.good : mix(c.bgSurface, c.labelMuted, 0.8), size: 15 });
      if (done) pill(ctx, c, g.reason, 406, y, { bg: mix(c.bgSurface, c.warning, 0.7), size: 14, align: 'left' });
      else pill(ctx, c, 'not filled yet', 406, y, { bg: mix(c.bgSurface, c.labelMuted, 0.8), size: 14, align: 'left' });
      if (done) mark(ctx, c, 640, y, true, 10);
      else {
        ctx.beginPath(); ctx.arc(640, y, 9, 0, Math.PI * 2);
        ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.8); ctx.lineWidth = 2.5; ctx.stroke();
      }
      this._hit.push({ k: 'row', i, x: SUM.x + 8, y, w: SUM.w - 16, h: SUM.rowH - 6 });
    }

    pill(ctx, c, 'dominant = shows in a hybrid', 20, 462, { bg: c.warning, size: 15, align: 'left' });
    if (n === NGENES) {
      pill(ctx, c, 'every row filled', 660, 462, { bg: c.good, size: 15, align: 'right' });
      const q = popAt(this._foundAge, 0) || {};
      pill(ctx, c, 'six genes, four reasons', W / 2, 498, { bg: c.s5, size: 17, ...q });
    } else {
      pill(ctx, c, 'open a row to fill it', 660, 462, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- Beat 0: the bench behind the Lens ---------------------------------------------------------

  _drawLensBench(ctx, c, t) {
    drawShelf(ctx, c, 20, 660, 340);
    for (let i = 0; i < 3; i++) {
      const g = geneOf(i);
      const x = 108 + i * 190;
      const b = { x: x - 88, y: 210, w: 176, h: 130 };
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      pill(ctx, c, g.name, x, b.y + 20, { bg: c[g.col], size: 14 });
      drawAlleleArt(ctx, c, g, g.A, x - 36, b.y + 72, 0.72, { t, sub: g.job === 'enzyme' && i === 0, inK: 0.8 });
      drawAlleleArt(ctx, c, g, g.B, x + 36, b.y + 72, 0.72, { t, seed: g.B.seed });
    }
    pill(ctx, c, 'three of the six, on the bench', 340, 372, { bg: c.s5, size: 16 });
    drawShelf(ctx, c, 20, 660, 500);
    drawPhen(ctx, c, 'round', 130, 452, 26, { t });
    drawPhen(ctx, c, 'no signal', 340, 452, 30, { t });
    drawPhen(ctx, c, 'blue', 560, 452, 28, { t });
    pill(ctx, c, 'six genes, four reasons', 340, 406, { bg: c.s5, size: 16 });
  }
}
