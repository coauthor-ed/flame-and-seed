/**
 * BuildTheCaseScene-labelled - blk-l08-05-02-s03 (explain). The four drawers
 * again, one beat to a paragraph, with the part each paragraph names called
 * out on a label rail beside the picture: what the rock column's bands mean,
 * the five groups of the shared bone plan, the two keys of the codon table,
 * and the four percentages falling as the species get further apart.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Layers - the column with its parts named: lower is older, the dashed
 *              line is the first fish, and nothing with a backbone is below it.
 *   1 Bones  - the four limbs with the plan named: one upper bone, two lower,
 *              a wrist cluster, five fingers, and a bat's wing is a hand.
 *   2 Code   - the A block of the table with its two keys, and the six species
 *              that all read AUG as methionine.
 *   3 DNA    - all four percentages at once, so the fall with distance is the
 *              thing the eye gets.
 *   4 Nails  - the four witnesses side by side, each ticked.
 *
 * Canvas: the same apparatus as the observe drawer, replayed - a Lens down a
 * column, bones drawing themselves, a table filling in, tiles landing. One
 * live control runs the beat again. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, H, rr, ellipse, pill, popAt, leader, font, mix, alpha, drawWall, drawShelf } from '../shared/StoryKit.js';
import {
  LAY, DRAWER_SHORT, DRAWER_NAMES, CASE_N, BANDS, N_BANDS, MAX_MA, FISH_BAND, RABBIT_LINE,
  COL, COL_READ, LAYER_FOOT, LAYER_HEAD, BAND_H, bandTop, bandMid, yearsOf, drawColumn,
  drawColumnLens, drawAppearList, drawLimb, drawRail, drawDrawer, drawDrawerName, drawMark, drawCrack,
  LIMBS, LIMB_XS, LIMB_TOP, LIMB_NAME_Y, BONE_KEYS, BONE_LABELS, drawCodeBlock, AUG_CELL,
  READERS, READER_XS, READER_Y, CODE_HEAD_X, CODE_HEAD_Y, CODE_ROW_X, drawReader, GENE, GENE_N, GRID, TILE, GRID_BOX, PARTNERS,
  PARTNER_BY_ID, partnerSeq, isSlip, drawGeneGrid, drawReadCard, READ_BOX, quiet,
  WITNESSES, WITNESS_N, drawWitness, SWEEP_S, BONE_S, READ_S, GENE_S, MATCH_S, READER_EVERY, TILE_EVERY,
} from './CaseKit.js';

const S_LAYERS = 0, S_BONES = 1, S_CODE = 2, S_DNA = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LAYERS, dwellMs: null }],
  [{ idx: S_BONES, dwellMs: null }],
  [{ idx: S_CODE, dwellMs: null }],
  [{ idx: S_DNA, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const RAIL = { x: 482, y: 58, w: 182, h: 366 };
const RAIL_ROWS = [116, 176, 236, 296];
const STEP = 0.45;          // the stagger between the rail's rows
const WON_AT = 2.1;         // when the last of the four ticks over
const WON_GAP = 0.45;       // the stagger between one tick and the next

export class BuildTheCaseSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The four witnesses, one at a time. The rock column: lower layers are older, and nothing with a backbone '
    + 'is ever found below the first fish. The forelimbs: a human arm, a bat wing, a whale flipper and a horse leg '
    + 'all have one upper bone, two lower bones, a cluster of wrist bones and five fingers, and a bat wing is a '
    + 'hand with very long fingers. The code: every species reads the same table, and AUG means methionine in a '
    + 'moong seed, a bacterium, a yeast, a bee, a whale and Kabir alike. DNA: one gene matches a chimpanzee in 99 '
    + 'letters in 100, a mouse in 85, a moong in 60 and a bacterium in 45, so similarity falls with distance.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run it again' },
    { type: 'select', id: 'partner', label: 'Read the gene against:', options: [
      { value: 'chimp', label: 'a chimpanzee' },
      { value: 'mouse', label: 'a mouse' },
      { value: 'moong', label: 'a moong seed' },
      { value: 'bacterium', label: 'a bacterium' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._partner = 'chimp';
    this._u = 1;
    this._lit = 0;
    this._litT = 1;
    this._sweepT = -1;
    this._boneT = -1;
    this._readT = -1;
    this._readAt = -1;
    this._geneT = -1;
    this._wonT = -1;
  }

  enter(stage) {
    this._u = 1;
    this._lit = 0;
    this._litT = 1;
    this._sweepT = -1;
    this._boneT = -1;
    this._readT = -1;
    this._readAt = -1;
    this._geneT = -1;
    this._wonT = stage === S_NAILS ? 0 : -1;
    this._run();
  }

  getControlValue(id) { return id === 'partner' ? this._partner : undefined; }
  isControlHidden(id) {
    if (id === 'partner') return this.stage !== S_DNA;
    return false;
  }
  isControlDisabled() { return this.busy(); }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'partner') { this._partner = value; this._geneT = 0; }
    else if (id === 'again') this._run();
    this.requestUiUpdate?.();
  }

  /** Every beat opens mid-motion, so each one has a sequence to replay. */
  _run() {
    if (this.stage === S_LAYERS) { this._u = 0; this._lit = 0; this._sweepT = 0; }
    else if (this.stage === S_BONES) this._boneT = 0;
    else if (this.stage === S_CODE) { this._readT = 0; this._readAt = -1; }
    else if (this.stage === S_DNA) this._geneT = 0;
    else if (this.stage === S_NAILS) this._wonT = 0;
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
    if (this._litT < 1) this._litT = Math.min(1, this._litT + d);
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
    if (this._geneT >= 0) { this._geneT += d; if (this._geneT >= GENE_S) this._geneT = -1; }
    if (this._wonT >= 0 && this._wonT < WON_AT + 1.4) this._wonT += d;
  }

  busy() {
    return this._sweepT >= 0 || this._boneT >= 0 || this._readT >= 0 || this._geneT >= 0
      || (this._wonT >= 0 && this._wonT < WON_AT + 1.2);
  }

  pointerUp(p) {
    const rail = [0, 1, 2, 3].find((i) => {
      const x = LAY.rail.xs[i];
      return p.x >= x - 4 && p.x <= x + LAY.rail.w + 4 && p.y >= LAY.rail.y - 12 && p.y <= LAY.rail.y + LAY.rail.h + 4;
    });
    if (rail != null && this.stage !== S_NAILS) { this._run(); this.requestUiUpdate?.(); return; }
    if (this.stage === S_DNA) {
      // tapping a partner row reads the gene against that species
      const row = Math.floor((p.y - GRID_BOX.y) / TILE);
      if (p.x >= GRID_BOX.x - 8 && p.x <= GRID_BOX.x + GRID * TILE + 8 && row >= 0) {
        this._geneT = 0;
        this.requestUiUpdate?.();
      }
    }
  }

  // -- the frame ---------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 664, 508);
    if (this.stage === S_NAILS) {
      this._drawNails(ctx, c, t);
      drawRail(ctx, c, 3, t);
      return;
    }
    drawDrawer(ctx, c, this.stage);
    if (this.stage === S_LAYERS) this._layers(ctx, c, t);
    else if (this.stage === S_BONES) this._bones(ctx, c, t);
    else if (this.stage === S_CODE) this._code(ctx, c, t);
    else this._dna(ctx, c, t);
    drawDrawerName(ctx, c, this.stage);
    drawRail(ctx, c, this.stage, t);
    this._rail(ctx, c, t, this.stage);
    pill(ctx, c, this.stage === S_DNA ? 'one gene, 100 letters' : `witness ${this.stage + 1} of 4`,
      LAY.drawer.x + LAY.drawer.w - 18, LAY.drawer.y + 24,
      { bg: this.stage === S_DNA ? c.s5 : quiet(c), size: 15, align: 'right' });
  }

  // -- the label rail: the part each paragraph names ------------------------------

  _rail(ctx, c, t, stage) {
    rr(ctx, RAIL.x, RAIL.y + 5, RAIL.w, RAIL.h, 11);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.4);
    ctx.fill();
    rr(ctx, RAIL.x, RAIL.y, RAIL.w, RAIL.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    pill(ctx, c, 'what to look at', RAIL.x + 14, RAIL.y + 24, { bg: c.accent, size: 15, align: 'left' });
    const rows = this._railRows(stage);
    rows.forEach((r, i) => {
      const p = popAt(this.age, 0.3 + i * STEP);
      if (!p) return;
      const y = RAIL_ROWS[i];
      const b = pill(ctx, c, r.text, RAIL.x + 12, y, { bg: r.key ? c[r.key] : quiet(c), size: 14, align: 'left', ...p });
      if (r.from) leader(ctx, b.x0 - 2, y, r.from[0], r.from[1], alpha(c.labelMuted, 0.45 * p.alpha));
    });
    // two of the four beats point at something on the far side of a panel that
    // sits between the rail and the target: the read panel in the layers beat,
    // the read card in the gene beat. Each is laid again over the leaders, so
    // the line passes behind it instead of striking through its chips
    if (stage === S_LAYERS) drawAppearList(ctx, c, this._lit, this._appearHead());
    else if (stage === S_DNA) drawReadCard(ctx, c, this._partner, this._geneShown(), t);
  }

  /** What the read panel heads itself with, so both draws of it agree. */
  _appearHead() {
    return this._sweepT >= 0 ? 'running the Lens back' : `${yearsOf(this._u)} Ma back`;
  }

  /** How much of the hundred tiles the run has landed, so both draws agree. */
  _geneShown() {
    return this._geneT >= 0 ? Math.min(GENE_N, Math.floor(this._geneT / TILE_EVERY)) : GENE_N;
  }

  _railRows(stage) {
    if (stage === S_LAYERS) {
      return [
        { text: 'lower = older', key: 's2', from: [COL.x + 44, bandMid(5)] },
        { text: 'single cells', key: 's5', from: [COL.x + 44, bandMid(5) + 20] },
        { text: 'the first fish', key: 'warning', from: [COL.x + COL.w - 30, bandTop(FISH_BAND) - 3] },
        { text: 'no backbone below', key: 'bad', from: [COL.x + 44, bandMid(4)] },
      ];
    }
    if (stage === S_BONES) {
      return [
        { text: 'one upper bone', key: 's2', from: [LIMB_XS[0] + 4, LIMB_TOP + 22] },
        { text: 'two lower bones', key: 's7', from: [LIMB_XS[0] + 6, LIMB_TOP + 64] },
        { text: 'wrist cluster', key: 's1', from: [LIMB_XS[2], LIMB_TOP + 100] },
        { text: 'five fingers', key: 's5', from: [LIMB_XS[1], LIMB_TOP + 168] },
      ];
    }
    if (stage === S_CODE) {
      return [
        { text: 'third letter', key: 's2', from: [CODE_HEAD_X, CODE_HEAD_Y] },
        { text: 'first two letters', key: 's7', from: [CODE_ROW_X, AUG_CELL.y + 15] },
        { text: 'AUG: methionine', key: 'good', from: [AUG_CELL.x + 15, AUG_CELL.y + 15] },
        { text: 'one table', key: 's4', from: [READER_XS[5], READER_Y - 30] },
      ];
    }
    return [
      { text: 'chimpanzee 99', key: 's4', from: [GRID_BOX.x + 30, 362] },
      { text: 'mouse 85', key: 's5', from: [GRID_BOX.x + 140, 383] },
      { text: 'moong 60', key: 's3', from: [GRID_BOX.x + 40, 404] },
      { text: 'bacterium 45', key: 's7', from: [GRID_BOX.x + 220, 425] },
    ];
  }

  // -- beat 0: the rock column -----------------------------------------------------

  _layers(ctx, c, t) {
    drawColumn(ctx, c, { lit: this._lit, litT: this._litT, t });
    if (this._lit > 0 || this._sweepT >= 0) drawColumnLens(ctx, c, this._u, t);
    drawAppearList(ctx, c, this._lit, this._appearHead());
    if (this._lit > FISH_BAND) pill(ctx, c, RABBIT_LINE, LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT, { bg: c.warning, size: 15 });
  }

  // -- beat 1: the forelimbs --------------------------------------------------------

  _bones(ctx, c, t) {
    const on = this._boneT >= 0 ? Math.min(1, this._boneT / BONE_S) : 1;
    const after = this._boneT >= 0 ? this._boneT - BONE_S : 99;
    let flash = -1;
    if (this._boneT >= 0 && after >= 0) {
      const k = Math.floor(after / MATCH_S);
      if (k < BONE_KEYS.length && (after % MATCH_S) < MATCH_S * 0.7) flash = k;
    }
    LIMBS.forEach((spec, i) => {
      drawLimb(ctx, c, spec, LIMB_XS[i], LIMB_TOP, 1.0, { t, on, flash, alpha: 0.98 });
      pill(ctx, c, spec.name, LIMB_XS[i], LIMB_NAME_Y, { bg: c[spec.col], size: 14 });
    });
    for (let k = 0; k < 4; k++) {
      const lit = flash < 0 || flash === k;
      const cxk = LAY.drawer.x + LAY.drawer.w * (k % 2 ? 0.72 : 0.28);
      pill(ctx, c, BONE_LABELS[k], cxk, LIMB_NAME_Y + 34 + Math.floor(k / 2) * 34,
        { bg: lit ? c[BONE_KEYS[k]] : mix(c.bgDeep, c[BONE_KEYS[k]], 0.35), size: 14 });
    }
    const said = flash < 0 ? 'a bat wing is a hand' : BONE_LABELS[flash];
    pill(ctx, c, said, LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT,
      { bg: flash < 0 ? c.good : c[BONE_KEYS[flash]], size: 15 });
  }

  // -- beat 2: the code ---------------------------------------------------------------

  _code(ctx, c, t) {
    const done = this._readAt >= READERS.length;
    const cell = drawCodeBlock(ctx, c, { lit: this._readAt >= 0 ? 'AUG' : null });
    const rx = cell.x + cell.w + 78;
    pill(ctx, c, 'AUG', rx, cell.y + cell.h / 2 - 18, { bg: c.warning, size: 15 });
    pill(ctx, c, this._readAt >= 0 ? 'methionine' : '?', rx, cell.y + cell.h / 2 + 14,
      { bg: done ? c.good : this._readAt >= 0 ? c.accent : quiet(c), size: 15 });
    if (done) pill(ctx, c, 'not free either', rx, cell.y + cell.h / 2 - 52, { bg: c.good, size: 14 });
    READERS.forEach((r, i) => {
      const on = this._readAt === i || done;
      drawReader(ctx, c, r.id, READER_XS[i], READER_Y, t, { on, codon: on ? 'AUG' : null });
    });
    const said = done ? 6 : Math.max(0, this._readAt + (this._readT >= 0 ? 1 : 0));
    pill(ctx, c, `${said} of 6 read it the same`, LAY.drawer.x + LAY.drawer.w / 2, LAYER_FOOT,
      { bg: done ? c.good : c.accent, size: 15 });
  }

  // -- beat 3: the gene, all four partners at once ---------------------------------------

  _dna(ctx, c, t) {
    const shown = this._geneShown();
    drawGeneGrid(ctx, c, this._partner, { shown, tile: 24 });
    drawReadCard(ctx, c, this._partner, shown, t);
    // the four percentages, as four bars: the fall with distance is the picture
    const bx = GRID_BOX.x, bw = 210, by = 362;
    for (let i = 0; i < PARTNERS.length; i++) {
      const p = PARTNERS[i];
      const y = by + i * 26;
      pill(ctx, c, p.name, bx, y, { bg: p.id === this._partner ? c[p.key] : quiet(c), size: 14, align: 'left' });
      const x0 = bx + 96;
      rr(ctx, x0, y - 6, bw, 12, 6);
      ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.55);
      ctx.fill();
      rr(ctx, x0, y - 6, Math.max(6, bw * p.pct / 100), 12, 6);
      ctx.fillStyle = c[p.key];
      ctx.fill();
      pill(ctx, c, `${p.pct}`, x0 + bw + 26, y, { bg: c[p.key], size: 14, align: 'left' });
    }

  }

  // -- beat 4: the four witnesses, side by side -------------------------------------------

  _drawNails(ctx, c, t) {
    rr(ctx, 20, 58, 640, 366, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    pill(ctx, c, 'four independent witnesses', 20, 82, { bg: c.accent, size: 15, align: 'left' });
    WITNESSES.forEach((w, i) => {
      const at = WON_AT - WITNESS_N * WON_GAP + i * WON_GAP;
      const on = this._wonT >= at;
      drawWitness(ctx, c, w, 40 + i * 156, 118, 140, 190, t, { on, pop: on ? Math.max(0, 1 - (this._wonT - at) * 1.4) : 0 });
    });
    if (this._wonT >= WON_AT) {
      if (!this._popped) { this._popped = true; this.celebrate(W / 2, 210, 30); }
      pill(ctx, c, 'four witnesses, one case', W / 2, 356, { bg: c.good, size: 16 });
      pill(ctx, c, 'four kinds of record, one ancestry', W / 2, 394, { bg: c.accent, size: 15 });
    } else {
      pill(ctx, c, 'four different kinds of record', W / 2, 394, { bg: c.accent, size: 15 });
    }
  }
}
