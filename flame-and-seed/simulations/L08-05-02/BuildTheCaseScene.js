/**
 * BuildTheCaseScene - blk-l08-05-02-s02 (observe). Open the four drawers of
 * evidence for shared ancestry: run the Lens down a rock column and note what
 * appears in which layer, lay four forelimbs side by side and match their
 * bones, put six species at one codon table, and compare one gene letter by
 * letter against four partners.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens  - the Lens card: real fossil sequences, real skeletons, the VI.3
 *              table, real genes; the column is not to scale and the sweep is
 *              3 500 years compressed into seven seconds.
 *   1 Layers- the deep-time dial runs down through six bands; each band lights
 *              its first fossil. The dashed line under the first fish is the
 *              fact the drawer rests on.
 *   2 Bones - four forelimbs hang side by side in the same bone colours; the
 *              match runs and every bone of a group lights in all four at once.
 *   3 Code  - one codon table with AUG lit, and six readers who all call it
 *              methionine.
 *   4 Gene  - one gene as a hundred letter tiles, compared with a partner; the
 *              count on the card is the percent, because the percent is the
 *              count.
 *
 * Canvas: a Lens travelling down a column, bones drawing themselves, six
 * readers lighting one at a time and a hundred tiles landing are all motion.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, rr, pill, popAt, font, mix, alpha, drawWall, drawShelf } from '../shared/StoryKit.js';
import {
  LAY, DRAWER_SHORT, DRAWER_NAMES, FINDINGS, CASE_CHIP, BANDS, N_BANDS, MAX_MA, FISH_BAND,
  RABBIT_LINE, ORDER_CHIP, COL, COL_READ, LAYER_FOOT, BAND_H, bandTop, bandMid, yearsOf, rockCol, fossilCol,
  drawColumn, drawColumnLens, drawAppearList, drawLimb, drawRail, drawDrawer, drawDrawerName,
  drawCaseBoard, caseFull,
  LIMBS, LIMB_XS, LIMB_TOP, LIMB_NAME_Y, BONE_KEYS, BONE_LABELS, drawCodeBlock,
  READERS, READER_XS, READER_Y, drawReader, GENE, GENE_N, GRID, TILE, GRID_BOX, PARTNERS,
  PARTNER_BY_ID, drawGeneGrid, drawReadCard, READ_BOX, drawMark, quiet,
} from './CaseKit.js';

const S_LENS = 0, S_LAYERS = 1, S_BONES = 2, S_CODE = 3, S_GENE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_LAYERS, dwellMs: null }],
  [{ idx: S_BONES, dwellMs: null }],
  [{ idx: S_CODE, dwellMs: null }],
  [{ idx: S_GENE, dwellMs: null }],
];

const SWEEP_S = 7;         // the Lens down the whole column
const BONE_S = 2.6;        // the four forelimbs drawing themselves
const READ_S = 3.6;        // six readers, one codon
const GENE_S = 1.8;        // a hundred letter tiles landing
const MATCH_S = 0.42;      // a bone group flashing in all four limbs
const READER_EVERY = READ_S / READERS.length;
const TILE_EVERY = GENE_S / GENE_N;

export class BuildTheCaseScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Four drawers of evidence for shared ancestry. In the rock column, fossils always appear in the same order: '
    + 'single cells, then soft bodies, then fish, then land animals, then mammals, with nothing that has a '
    + 'backbone below the first fish. A human arm, a bat wing, a whale flipper and a horse leg are built from the '
    + 'same bones in the same order: one upper bone, two lower, a wrist cluster and five fingers. Six species, from '
    + 'a bacterium to Kabir, all read the codon AUG as methionine from the same table. One gene compared letter by '
    + 'letter matches a chimpanzee in 99 letters in 100, a mouse in 85, a moong in 60 and a bacterium in 45.';

  static CONTROLS = [
    { type: 'select', id: 'drawer', label: 'Open drawer:', options: [
      { value: '0', label: '1. rock layers' },
      { value: '1', label: '2. forelimbs' },
      { value: '2', label: '3. the code' },
      { value: '3', label: '4. DNA letters' },
    ] },
    { type: 'slider', id: 'ma', label: 'Run the Lens back:', suffix: ' Ma', min: 0, max: MAX_MA, step: 50, value: MAX_MA },
    { type: 'button', id: 'examine', label: 'Examine the drawer' },
    { type: 'button', id: 'note', label: 'Note it' },
    { type: 'button', id: 'assemble', label: 'Assemble the case' },
    { type: 'select', id: 'partner', label: 'Compare with:', options: [
      { value: 'chimp', label: 'a chimpanzee' },
      { value: 'mouse', label: 'a mouse' },
      { value: 'moong', label: 'a moong seed' },
      { value: 'bacterium', label: 'a bacterium' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = '0';
    this._drawer = 0;
    this._partner = 'chimp';
    this._u = 1;             // the Lens's place, 0 at the top of the column
    this._lit = 0;           // bands revealed, from the top
    this._sweepT = -1;
    this._boneT = -1;
    this._readT = -1;
    this._readAt = -1;
    this._geneT = -1;
    this._noted = [false, false, false, false];
    this._caseAt = -1;
  }

  // -- the Lens card ------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        rr(g, x - 20, x * 0 + y - 13, 40, 26, 5);
        g.fillStyle = mix(c.bgSurface, c.waste, 0.4); g.fill();
        for (let i = 0; i < 3; i++) {
          g.fillStyle = i % 2 ? c.s2 : c.s8;
          g.fillRect(x - 20, y - 13 + i * 9, 40, 8);
        }
      }, text: 'real fossil sequences' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
        g.beginPath(); g.arc(x, y + 13, 4, 0, Math.PI * 2); g.fillStyle = c.s7; g.fill();
        g.beginPath(); g.arc(x, y + 26, 4, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
      }, text: 'bones drawn from real skeletons' },
      { icon: (g, x, y) => { drawMark(g, c, x, y, true, 12); }, text: 'one table, six species' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
        g.fillStyle = alpha(c.s5, 0.1); g.fill();
        g.lineWidth = 3; g.strokeStyle = c.s5; g.stroke();
      }, text: 'genes compared letter by letter', sub: 'not to scale \u00b7 deep time in 7 s' },
    ];
  }

  // -- beats and the model ------------------------------------------------------

  enter(stage) {
    this._drawer = Math.max(0, Math.min(3, stage - 1));
    this.mode = String(this._drawer);
    this._u = 1;
    this._lit = 0;
    this._sweepT = -1;
    this._boneT = -1;
    this._readT = -1;
    this._readAt = -1;
    this._geneT = -1;
    this._caseAt = -1;
    this._examined = false;
  }

  getControlValue(id) {
    if (id === 'drawer') return String(this._drawer);
    if (id === 'ma') return Math.round(MAX_MA * this._u);
    if (id === 'partner') return this._partner;
    return undefined;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'ma') return this._drawer !== 0;
    if (id === 'partner') return this._drawer !== 3;
    if (id === 'assemble') return !caseFull(this._noted);
    return false;
  }
  isControlDisabled(id) {
    if (id === 'assemble') return !caseFull(this._noted);
    return this.busy();
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'drawer') this._open(Number(value));
    else if (id === 'ma') this._scrub(Number(value) / MAX_MA);
    else if (id === 'partner') { this._partner = value; this._geneT = -1; }
    else if (id === 'examine') this._examine();
    else if (id === 'note') this._note();
    else if (id === 'assemble') this._assemble();
    this.requestUiUpdate?.();
  }

  /** Open a drawer from the select: the same runs, started by hand. */
  _open(i) {
    if (i === this._drawer) return;
    this._drawer = i;
    this.mode = String(i);
    this._u = 1;
    this._lit = 0;
    this._sweepT = -1;
    this._boneT = -1;
    this._readT = -1;
    this._readAt = -1;
    this._geneT = -1;
    this._examined = false;
  }

  /** Dragging the deep-time dial runs the Lens by hand: same model, no run. */
  _scrub(u) {
    this._u = Math.max(0, Math.min(1, u));
    this._sweepT = -1;
    this._lit = Math.min(N_BANDS, Math.round(this._u * N_BANDS));
  }

  _examine() {
    if (this._drawer === 0) {
      this._u = 0;
      this._lit = 0;
      this._sweepT = 0;
    } else if (this._drawer === 1) this._boneT = 0;
    else if (this._drawer === 2) { this._readT = 0; this._readAt = -1; }
    else this._geneT = 0;
    this._examined = true;
  }

  _note() {
    if (!this._examined || this._noted[this._drawer]) return;
    this._noted[this._drawer] = true;
    if (caseFull(this._noted)) this._caseAt = 0;
  }

  _assemble() {
    if (!caseFull(this._noted)) return;
    if (this._caseAt < 0) this._caseAt = 0;
    if (!this._assembled) {
      this._assembled = true;
      this.celebrate(W / 2, 200, 30);
    }
  }

  update(d) {
    if (this._sweepT >= 0 && this._u < 1) {
      this._sweepT += d;
      this._u = Math.min(1, this._sweepT / SWEEP_S);
      const n = Math.min(N_BANDS, Math.floor(this._u * N_BANDS));
      if (n > this._lit) this._litT = 0;
      this._lit = n;
      if (this._u >= 1) { this._sweepT = -1; this._lit = N_BANDS; this._litT = 0; }
    }
    // the pop timer is read as max(0, 1 - litT), so it stops mattering at 1
    if (this._litT != null && this._litT < 1) this._litT = Math.min(1, this._litT + d);
    if (this._boneT >= 0) {
      this._boneT += d;
      if (this._boneT >= BONE_S + MATCH_S * BONE_KEYS.length) this._boneT = -1;
    }
    if (this._readT >= 0) {
      this._readT += d;
      const n = Math.floor(this._readT / READER_EVERY);
      if (n !== this._readAt && n < READERS.length) this._readAt = n;
      if (this._readT >= READ_S) { this._readT = -1; this._readAt = READERS.length; }
    }
    if (this._geneT >= 0) {
      this._geneT += d;
      if (this._geneT >= GENE_S) this._geneT = -1;
    }
    if (this._caseAt >= 0) this._caseAt += d;
  }

  busy() {
    return this._sweepT >= 0 || this._boneT >= 0 || this._readT >= 0 || this._geneT >= 0
      || (this._caseAt >= 0 && this._caseAt < 1.2);
  }

  // -- tapping the bench ---------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const rail = [0, 1, 2, 3].find((i) => {
      const x = LAY.rail.xs[i];
      return p.x >= x - 4 && p.x <= x + LAY.rail.w + 4 && p.y >= LAY.rail.y - 12 && p.y <= LAY.rail.y + LAY.rail.h + 4;
    });
    if (rail != null) { this._open(rail); this.requestUiUpdate?.(); return; }
    if (this.stage === S_LAYERS) {
      // tapping a band jumps the Lens there
      for (let i = 0; i < N_BANDS; i++) {
        if (p.x >= COL.x - 8 && p.x <= COL.x + COL.w + 8 && p.y >= bandTop(i) && p.y < bandTop(i) + BAND_H) {
          this._scrub((i + 0.5) / N_BANDS);
          this._examined = true;
          this.requestUiUpdate?.();
          return;
        }
      }
    }
    if (this.stage === S_GENE) {
      // tapping a partner row picks it
      const row = Math.floor((p.y - GRID_BOX.y) / TILE);
      if (p.x >= READ_BOX.x - 10 && p.x <= READ_BOX.x + READ_BOX.w + 10 && row >= 0) {
        this._geneT = 0;
        this.requestUiUpdate?.();
      }
    }
  }

  // -- the frame ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 664, 508);
    if (this.stage === S_LENS) {
      // the four closed drawer fronts behind the card, so the card sits on the bench
      drawRail(ctx, c, -1, t);
      return;
    }
    const d = this._drawer;
    drawDrawer(ctx, c, d);
    if (d === 0) this._drawLayers(ctx, c, t);
    else if (d === 1) this._drawBones(ctx, c, t);
    else if (d === 2) this._drawCode(ctx, c, t);
    else this._drawGene(ctx, c, t);
    drawDrawerName(ctx, c, d);
    drawRail(ctx, c, d, t);
    drawCaseBoard(ctx, c, this._noted, { pop: this._caseAt });
    if (this.busy()) return;
    if (this._noted[d] && caseFull(this._noted)) {
      pill(ctx, c, this._assembled ? CASE_CHIP : 'all four noted: assemble the case',
        LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT - 28,
        { bg: c.good, size: 15, scale: this._assembled ? 1 : 1 + 0.04 * Math.sin(t * 5) });
    }
  }

  // -- drawer one: the rock column ------------------------------------------------

  _drawLayers(ctx, c, t) {
    drawColumn(ctx, c, { lit: this._lit, litT: this._litT ?? 1, t });
    if (this._lit > 0 || this._sweepT >= 0) drawColumnLens(ctx, c, this._u, t);
    // the read panel heads itself with whatever the Lens is doing
    const head = this._sweepT >= 0 ? 'running the Lens back'
      : this._lit > 0 ? `${yearsOf(this._u)} Ma back` : 'what appears';
    drawAppearList(ctx, c, this._lit, head);
    if (this._noted[0] && caseFull(this._noted)) return;   // the case line owns the foot
    // the sweep's own order, not the warning: on the way down the Lens passes
    // the first-fish line, and only the foot of the column is the whole finding
    if (this._lit >= N_BANDS) pill(ctx, c, ORDER_CHIP, LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT, { bg: c.good, size: 15 });
    else if (this._lit > FISH_BAND) pill(ctx, c, RABBIT_LINE, LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT, { bg: c.warning, size: 15 });
    else pill(ctx, c, 'run the Lens down the rock', LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT,
      { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
  }

  // -- drawer two: the forelimbs ---------------------------------------------------

  _drawBones(ctx, c, t) {
    const on = this._boneT >= 0 ? Math.min(1, this._boneT / BONE_S) : 1;
    const after = this._boneT >= 0 ? this._boneT - BONE_S : 99;
    // which bone group is flashing in all four limbs at once
    let flash = -1;
    if (this._boneT >= 0 && after >= 0) {
      const k = Math.floor(after / MATCH_S);
      if (k < BONE_KEYS.length && (after % MATCH_S) < MATCH_S * 0.7) flash = k;
    }
    LIMBS.forEach((spec, i) => {
      drawLimb(ctx, c, spec, LIMB_XS[i], LIMB_TOP, 1.0, { t, on, flash, alpha: 0.98 });
      pill(ctx, c, spec.name, LIMB_XS[i], LIMB_NAME_Y, { bg: c[spec.col], size: 14 });
    });
    // the bone key: two rows of two, so the widest pair still fits the drawer
    for (let k = 0; k < 4; k++) {
      const lit = flash < 0 || flash === k;
      const cxk = LAY.drawer.x + LAY.drawer.w * (k % 2 ? 0.72 : 0.28);
      pill(ctx, c, BONE_LABELS[k], cxk, LIMB_NAME_Y + 34 + Math.floor(k / 2) * 34,
        { bg: lit ? c[BONE_KEYS[k]] : mix(c.bgDeep, c[BONE_KEYS[k]], 0.35), size: 14 });
    }
    if (this._boneT >= 0 && after < 0) {
      pill(ctx, c, 'count the bones', LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT, { bg: c.accent, size: 15 });
    } else if (flash >= 0) {
      pill(ctx, c, ['upper bone', 'two lower bones', 'wrist cluster', 'five fingers'][flash],
        LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT, { bg: c[BONE_KEYS[flash]], size: 15 });
    } else if (!this._noted[1]) {
      pill(ctx, c, 'examine the four limbs', LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT,
        { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else if (!caseFull(this._noted)) {
      pill(ctx, c, 'same bones, four jobs', LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT, { bg: c.good, size: 15 });
    }
  }

  // -- drawer three: the code -------------------------------------------------------

  _drawCode(ctx, c, t) {
    const done = this._readAt >= READERS.length;
    const cell = drawCodeBlock(ctx, c, { lit: this._readAt >= 0 ? 'AUG' : null });
    // the reading, once a reader has had its turn, called out beside the cell
    const rx = cell.x + cell.w + 78;
    pill(ctx, c, 'AUG', rx, cell.y + cell.h / 2 - 18, { bg: c.warning, size: 15 });
    pill(ctx, c, this._readAt >= 0 ? 'methionine' : '?', rx, cell.y + cell.h / 2 + 14,
      { bg: done ? c.good : this._readAt >= 0 ? c.accent : quiet(c), size: 15 });
    if (done) pill(ctx, c, 'not free either', rx, cell.y + cell.h / 2 - 52, { bg: c.good, size: 14 });
    READERS.forEach((r, i) => {
      const on = this._readAt === i || done;
      const cur = this._readAt === i;
      drawReader(ctx, c, r.id, READER_XS[i], READER_Y, t, { on, codon: cur || done ? 'AUG' : null });
    });
    const said = done ? 6 : Math.max(0, this._readAt + (this._readT >= 0 ? 1 : 0));
    if (this._readAt < 0 && !caseFull(this._noted)) {
      pill(ctx, c, 'put six species at the table', LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT,
        { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, `${said} of 6 read it the same`, LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT,
        { bg: done ? c.good : c.accent, size: 15 });
    }
  }

  // -- drawer four: the gene ----------------------------------------------------------

  _drawGene(ctx, c, t) {
    const running = this._geneT >= 0;
    const shown = running ? Math.min(GENE_N, Math.floor(this._geneT / TILE_EVERY)) : GENE_N;
    drawGeneGrid(ctx, c, this._partner, { shown });
    pill(ctx, c, 'one gene, 100 letters', LAY.drawer.x + LAY.drawer.w - 18, LAY.drawer.y + 24, { bg: c.s5, size: 15, align: 'right' });
    drawReadCard(ctx, c, this._partner, shown, t);
    // the four partners, chained along the foot of the drawer
    let x = GRID_BOX.x;
    for (const p of PARTNERS) {
      const on = p.id === this._partner;
      const r = pill(ctx, c, p.name, x, LAYER_FOOT + 8, { bg: on ? c[p.key] : quiet(c), size: 14, align: 'left' });
      x += r.w + 8;
    }
    if (running) {
      pill(ctx, c, 'reading the letters', LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT - 28, { bg: c.accent, size: 15 });
    } else if (shown >= GENE_N && !(this._noted[3] && caseFull(this._noted))) {
      const slips = GENE_N - PARTNER_BY_ID[this._partner].pct;
      pill(ctx, c, `${slips} letter${slips === 1 ? '' : 's'} different in 100`, LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT - 28,
        { bg: slips <= 15 ? c.good : c.warning, size: 15 });
    }
  }
}
