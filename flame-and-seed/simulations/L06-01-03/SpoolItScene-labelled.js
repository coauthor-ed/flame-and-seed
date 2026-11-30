/**
 * SpoolItScene-labelled - blk-l06-01-03-s03 (explain). The lesson's five
 * paragraphs, one beat each: the four levels of packing, the thread is not one
 * piece, a gene is one stretch of it, the genome is all of it, and a gene is a
 * recipe rather than a drawing.
 *
 * Beats (the slide's six steps, splitSteps() counts 6):
 *   0 Ladder  - 2 m of thread, 0.20 m on spools, 2 cm coiled, and it fits.
 *   1 Pieces  - not one piece: 46 in a human cell, 22 in the moong, 1 loop in
 *               a bacterium. One packed piece is a chromosome.
 *   2 Gene    - a stretch with a recipe on it is a gene; most of the thread is
 *               between the genes.
 *   3 Genome  - all of it, every letter on every chromosome.
 *   4 Labels  - spools, chromosome, gene, genome, each pointed at.
 *   5 Recipe  - the same letters fold into different chains: a recipe, not a
 *               drawing.
 *
 * Canvas: the packing replay, the chromosomes appearing one by one and the
 * chain refolding are all motion, and the labels have to sit on the art.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, ellipse, font, mix, lighten, darken, alpha, drawWall, drawCard, leader, outBack,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LEVELS, SPOOL_CHIP, baseAt, baseCol, weavePath, drawHelix, drawSpool, drawFoldedBody,
  drawNucleusInside, drawNucleusRim, drawChromosome, chromGrid, drawCellCircle,
  drawTapeStrip, drawGeneBlock, drawArrow, crossMark, tickMark, drawBeads, FOLDS, Explain,
} from './SpoolItKit.js';

const S_LADDER = 0, S_PIECES = 1, S_GENE = 2, S_GENOME = 3, S_LABELS = 4, S_RECIPE = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LADDER, dwellMs: null }],
  [{ idx: S_PIECES, dwellMs: null }],
  [{ idx: S_GENE, dwellMs: null }],
  [{ idx: S_GENOME, dwellMs: null }],
  [{ idx: S_LABELS, dwellMs: null }],
  [{ idx: S_RECIPE, dwellMs: null }],
];

const CYT = { x: 14, y: 36, w: 652, h: 376 };
const CHIP_Y = 462;
const WHO = {
  human: { name: 'a human cell', n: 46, r: 104, tag: 'human' },
  moong: { name: 'a moong cell', n: 22, r: 86, tag: 'the moong' },
  bacterium: { name: 'a bacterium', n: 1, r: 52, tag: 'a bacterium' },
};
const LADDER = [
  { key: 'loose', n: 'the thread', v: '2.00 m', s: 'the full 2 m' },
  { key: 'wound', n: 'on spools', v: '0.20 m', s: '10\u00d7 shorter' },
  { key: 'coiled', n: 'a rope', v: '2 cm', s: '10\u00d7 again' },
  { key: 'folded', n: 'the nucleus', v: 'fits', s: '4,000× shorter' },
];
const GENE_TAPE = [
  { a: 0.035, b: 0.07 }, { a: 0.19, b: 0.225 }, { a: 0.36, b: 0.40 },
  { a: 0.55, b: 0.585 }, { a: 0.72, b: 0.755 }, { a: 0.88, b: 0.915 },
];

export class SpoolItSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives no Lens card for this slide
  static ARIA_LABEL =
    'Two metres of DNA packed in three levels: two metres of thread, 0.20 metres wound on protein spools, two ' +
    'centimetres coiled into a rope, and folded into loops that fit a nucleus five micrometres across. The thread ' +
    'is not one piece: a human cell holds 46 chromosomes, the moong 22, and a bacterium one loop. A gene is one ' +
    'stretch of the tape carrying one recipe; the genome is every letter on every chromosome. The same letters ' +
    'fold into different protein chains, so a gene is a recipe, not a drawing.';

  static CONTROLS = [
    {
      type: 'select', id: 'who', label: 'Cell:',
      options: [
        { value: 'human', label: 'a human cell' },
        { value: 'moong', label: 'a moong cell' },
        { value: 'bacterium', label: 'a bacterium' },
      ],
    },
    { type: 'button', id: 'replay', label: 'Pack it again' },
    { type: 'button', id: 'fold', label: 'Fold it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._ex = new Explain();
    this._found = -1;
  }

  enter(stage) {
    // The Cell dial is the learner's own: keep their pick across the beat change,
    // so only the replay and the fold are cleared.
    this._ex.reset(true);
    if (stage === S_LADDER || stage === S_GENOME) this._ex.play();
    if (stage === S_RECIPE) this._found = -1;
  }

  isControlHidden(id) {
    if (id === 'who') return !(this.stage === S_PIECES || this.stage === S_GENOME);
    if (id === 'replay') return !(this.stage === S_LADDER || this.stage === S_GENE || this.stage === S_GENOME || this.stage === S_LABELS);
    if (id === 'fold') return this.stage !== S_RECIPE;
    return true;
  }

  isControlDisabled() { return this._ex.busy; }

  getControlValue(id) { return id === 'who' ? this._ex.who : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'who') this._ex.pick(value);
    else if (id === 'replay') this._ex.play();
    else if (id === 'fold') {
      this._ex.refold();
      if (this._found < 0) { this._found = 0; }
      else if (this._found === 0) { this._found = 1; this.celebrate(430, 210, 28); }
    }
    this.requestUiUpdate?.();
  }

  update(d) { this._ex.step(d); }

  busy() { return this._ex.busy; }

  // -- drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._cytoplasm(ctx, c, t);
    pill(ctx, c, this._head(), 26, 22, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, SPOOL_CHIP, 654, 22, { bg: c.labelMuted, size: 14, align: 'right' });
    const st = this.stage;
    if (st === S_LADDER) this._ladder(ctx, c, t);
    else if (st === S_PIECES) this._pieces(ctx, c, t);
    else if (st === S_GENE) this._gene(ctx, c, t);
    else if (st === S_GENOME) this._genome(ctx, c, t);
    else if (st === S_LABELS) this._labels(ctx, c, t);
    else this._recipe(ctx, c, t);
  }

  _head() {
    return [
      'the levels of packing', 'not one piece', 'a gene: one recipe',
      'the genome: all of it', 'the four names', 'a recipe, not a drawing',
    ][this.stage];
  }

  _cytoplasm(ctx, c, t) {
    rr(ctx, CYT.x, CYT.y, CYT.w, CYT.h, 26);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.14);
    ctx.fill();
    rr(ctx, CYT.x, CYT.y, CYT.w, CYT.h, 26);
    ctx.strokeStyle = alpha(c.s1, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 22; i++) {
      const x = CYT.x + 26 + ((i * 109) % (CYT.w - 52));
      const y = CYT.y + 24 + ((i * 71) % (CYT.h - 48)) + Math.sin(t * 0.5 + i * 1.9) * 4;
      const r = 3 + (i % 3);
      ellipse(ctx, x, y, r, r * 0.86);
      ctx.fillStyle = alpha(mix(c.s1, c.s7, (i % 2) ? 0.55 : 0), 0.28);
      ctx.fill();
    }
  }

  /** Chips chained by their measured width. */
  _chips(ctx, c, list) {
    let x = 30;
    for (const [text, col] of list) {
      const box = pill(ctx, c, text, x, CHIP_Y, { bg: col, size: 15, align: 'left' });
      x = box.x0 + box.w + 10;
    }
  }

  // -- beat 0: the four levels, one after another ------------------------------

  _ladder(ctx, c, t) {
    const e = this._ex;
    for (let i = 0; i < 4; i++) {
      const u = clamp01(e.stage(i));
      const cx = 97 + i * 162;
      drawCard(ctx, c, cx - 75, 76, 150, 234, 0.5 + 0.5 * u);
      pill(ctx, c, LADDER[i].n, cx, 108, { bg: u > 0.5 ? c.s1 : c.labelMuted, size: 14, alpha: 0.45 + 0.55 * u });
      if (u <= 0) continue;
      const s = 0.7 + 0.3 * outBack(u);
      ctx.save();
      ctx.globalAlpha *= u;
      this._station(ctx, c, LADDER[i].key, cx, 176, s, t);
      ctx.restore();
      ctx.fillStyle = u > 0.6 ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 24, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(LADDER[i].v, cx, 250);
      pill(ctx, c, LADDER[i].s, cx, 286, { bg: i === 3 ? c.good : c.warning, size: 14, alpha: u });
      if (i < 3 && e.stage(i + 1) > 0) drawArrow(ctx, c, cx + 77, cx + 85, 176, { col: c.s1, alpha: 0.8 });
    }
    this._chips(ctx, c, [['2 m of thread', c.s1], ['into a 5 \u00b5m room', c.good], ['any stretch can come back out', c.accent]]);
  }

  /** One rung of the ladder, drawn small. */
  _station(ctx, c, key, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (key === 'loose') {
      drawHelix(ctx, c, weavePath(-52, 0, 52, 0, 34, { amp: 11, waves: 2.4 }), { half: 8, w: 4, bases: true, rungEvery: 3 });
      drawArrow(ctx, c, -62, -54, 0, { col: c.s1 });
      drawArrow(ctx, c, 54, 62, 0, { col: c.s1 });
    } else if (key === 'wound') {
      for (let i = 0; i < 4; i++) drawSpool(ctx, c, -45 + i * 30, 0, 14, t, { face: i === 1 });
    } else if (key === 'coiled') {
      for (let r = 0; r < 2; r++) {
        for (let k = 0; k < 3; k++) {
          const col = k === 1 && r === 1;
          drawSpool(ctx, c, -30 + k * 30 + (r % 2 ? 15 : 0), -15 + r * 30, 14, t, { face: col });
        }
      }
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, c.s7, 0.16);
      ctx.fill();
      ctx.strokeStyle = mix(c.bgSurface, c.glass, 0.7);
      ctx.lineWidth = 3;
      ctx.stroke();
      drawFoldedBody(ctx, c, 0, 0, 42, 52, t, { loops: 4 });
      pill(ctx, c, '5 \u00b5m', 0, 42, { bg: c.good, size: 13 });
    }
    ctx.restore();
  }

  // -- beat 1: the thread is not one piece -------------------------------------

  _pieces(ctx, c, t) {
    const who = this._ex.who;
    const put = (key, cx, cy) => {
      const w = WHO[key];
      const on = key === who;
      if (key !== 'bacterium') {
        drawCellCircle(ctx, c, cx, cy, w.r, { tint: on ? 0.2 : 0.09, ring: on ? c.accent : mix(c.bgSurface, c.glass, 0.55), ringW: on ? 4 : 3 });
      }
      if (key === 'bacterium') {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.5);
        rr(ctx, -w.r * 0.72, -w.r * 0.4, w.r * 1.44, w.r * 0.8, w.r * 0.4);
        ctx.fillStyle = darken(c.bgSurface, 0.35);
        ctx.fill();
        rr(ctx, -w.r * 0.72, -w.r * 0.44, w.r * 1.44, w.r * 0.8, w.r * 0.4);
        ctx.fillStyle = mix(c.bgSurface, c.s3, 0.4);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 0, w.r * 0.3, w.r * 0.26, 0, 0, Math.PI * 2);
        ctx.strokeStyle = c.s1;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();
        ellipse(ctx, -w.r * 0.4, -w.r * 0.2, w.r * 0.2, w.r * 0.08, -0.4);
        ctx.fillStyle = lighten(c.s3, 0.5);
        ctx.fill();
        ctx.restore();
      } else {
        for (const g of chromGrid(w.n, w.r * 0.86)) {
          const s = (w.r / 104) * 0.7;
          drawChromosome(ctx, c, cx + g.x, cy + g.y, s, { ang: g.ang, col: on ? c.s5 : mix(c.s5, c.bgSurface, 0.4) });
        }
      }
      ctx.fillStyle = on ? c.label : c.labelMuted;
      ctx.font = font(c, 800, on ? 30 : 24, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(w.n === 1 ? '1' : String(w.n), cx, cy + w.r + 26);
      pill(ctx, c, w.tag, cx, cy + w.r + 54, { bg: on ? c.s5 : c.labelMuted, size: 15 });
    };
    put('human', 148, 190);
    put('moong', 348, 190);
    put('bacterium', 508, 190);
    pill(ctx, c, 'one packed piece = a chromosome', 648, 84, { bg: c.accent, size: 15, align: 'right' });
    this._chips(ctx, c, [
      ['each piece packed on its own', c.s5],
      ['the bacterium: one loop, no spools', c.s1],
    ]);
  }

  // -- beat 2: a gene is one stretch -------------------------------------------

  _gene(ctx, c, t) {
    const e = this._ex;
    const u = clamp01(e.p);
    const x0 = 40, w = 600, y = 226, h = 34;
    drawTapeStrip(ctx, c, x0, y, w, h, {});
    const shown = Math.round(u * GENE_TAPE.length * 3) / 3;
    GENE_TAPE.forEach((g, i) => {
      if (i > shown) return;
      const grow = clamp01((shown - i) * 3);
      drawGeneBlock(ctx, c, x0 + w * g.a, y - 3, w * (g.b - g.a) * grow, h + 6, {});
    });
    // the long stretch that carries no recipe
    const ga = GENE_TAPE[2], gb = GENE_TAPE[3];
    const bx0 = x0 + w * ga.b, bx1 = x0 + w * gb.a;
    ctx.beginPath();
    ctx.moveTo(bx0, y + h + 22);
    ctx.lineTo(bx0, y + h + 12);
    ctx.lineTo(bx1, y + h + 12);
    ctx.lineTo(bx1, y + h + 22);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    pill(ctx, c, 'no recipe here', (bx0 + bx1) / 2, y + h + 38, { bg: c.labelMuted, size: 14, alpha: u });
    // one gene, opened up
    const gx = 128, gy = 108;
    drawCard(ctx, c, 44, 76, 168, 66, 0.96);
    drawTapeStrip(ctx, c, gx - 56, gy, 112, 20, { ticks: 14 });
    drawGeneBlock(ctx, c, gx - 32, gy - 4, 64, 28, {});
    pill(ctx, c, 'a gene: one recipe', gx, gy + 44, { bg: c.s3, size: 15, alpha: u });
    drawArrow(ctx, c, 226, 258, gy, { col: c.labelMuted });
    const nums = pill(ctx, c, '6 billion letters', 300, gy, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, '20,000 genes', nums.x0 + nums.w + 12, gy, { bg: c.s3, size: 15, align: 'left' });
    this._chips(ctx, c, [
      ['most letters sit between the genes', c.labelMuted],
      ['20,000 genes on 6 billion letters', c.s3],
    ]);
  }

  // -- beat 3: the genome is all of it ----------------------------------------

  _genome(ctx, c, t) {
    const e = this._ex;
    const u = clamp01(e.p * 2);
    const w = WHO[this._ex.who];
    drawCellCircle(ctx, c, 150, 200, 96, { tint: 0.18, ring: c.accent, ringW: 4 });
    for (const g of chromGrid(w.n, 96 * 0.86)) {
      drawChromosome(ctx, c, 150 + g.x, 200 + g.y, 0.74, { ang: g.ang, alpha: u, col: c.s5 });
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(w.n), 150, 200);
    pill(ctx, c, w.n === 1 ? `${w.tag}, 1 chromosome` : `${w.tag}, ${w.n} chromosomes`, 150, 330, { bg: c.s5, size: 15 });
    const tx = 286, tw = 354;
    drawCard(ctx, c, tx - 10, 140, tw + 20, 120, 0.96);
    drawTapeStrip(ctx, c, tx, 176, tw, 28, {});
    const n = Math.round(u * 46);
    for (let i = 0; i < n; i++) {
      drawChromosome(ctx, c, tx + 10 + (i * (tw - 20)) / 45, 230, 0.5, { col: i % 2 ? c.s5 : c.s3 });
    }
    pill(ctx, c, 'all of them, end to end', tx + tw / 2, 156, { bg: c.accent, size: 15, alpha: u });
    drawArrow(ctx, c, 250, 274, 190, { col: c.accent, alpha: u });
    this._chips(ctx, c, [
      ['the genome: the full tape', c.accent],
      ['every letter on every chromosome', c.s5],
    ]);
  }

  // -- beat 4: the four names, pointed at -------------------------------------

  _labels(ctx, c, t) {
    const nx = 206, ny = 206, nr = 100;
    drawNucleusInside(ctx, c, nx, ny, nr, { t });
    drawFoldedBody(ctx, c, nx - 6, ny + 12, 54, 62, t, { loops: 4 });
    drawHelix(ctx, c, weavePath(nx - 62, ny - 40, nx + 62, ny - 40, 34, { amp: 13, waves: 2.2 }), {
      half: 9, w: 4, bases: true, rungEvery: 3,
    });
    drawNucleusRim(ctx, c, nx, ny, nr, { t });
    const marks = [
      ['spools', 40, 108, nx - 22, ny - 12, c.s5],
      ['a chromosome', 40, 330, nx - 6, ny + 40, c.s7],
      ['a gene', 372, 140, nx + 44, ny - 50, c.s3],
    ];
    for (const [text, lx, ly, tx2, ty2, col] of marks) {
      const left = lx < 340;
      pill(ctx, c, text, lx, ly, { bg: col, size: 15, align: left ? 'left' : 'right' });
      leader(ctx, left ? lx + 20 : lx - 20, ly, tx2, ty2, col, 0.8);
    }
    // the genome: the whole tape, running out to the right
    const tx = 380, tw = 268;
    drawCard(ctx, c, tx - 12, 212, tw + 24, 112, 0.96);
    drawTapeStrip(ctx, c, tx, 238, tw, 30, {});
    for (const g of GENE_TAPE.slice(0, 4)) drawGeneBlock(ctx, c, tx + tw * g.a, 235, tw * (g.b - g.a), 36, {});
    pill(ctx, c, 'the genome: all of it', tx + tw / 2, 306, { bg: c.accent, size: 15 });
    leader(ctx, 380, 306, nx + nr - 8, ny + 50, c.accent, 0.8);
    this._chips(ctx, c, [['2 m, wound, coiled, folded', c.s1]]);
  }

  // -- beat 5: a recipe, not a drawing ----------------------------------------

  _recipe(ctx, c, t) {
    const e = this._ex;
    const k = e.fold % FOLDS.length;
    const blend = e.spinning ? 1 - e.spin : 1;
    // the gene, and the letters it lists
    drawCard(ctx, c, 40, 132, 152, 116, 0.96);
    drawTapeStrip(ctx, c, 62, 160, 108, 22, { ticks: 12 });
    drawGeneBlock(ctx, c, 86, 156, 60, 30, {});
    pill(ctx, c, 'a gene', 116, 224, { bg: c.s3, size: 15 });
    drawArrow(ctx, c, 200, 232, 190, { col: c.labelMuted });
    // the chain of beads, folded one way then another
    const bx = 444, by = 176;
    drawCard(ctx, c, bx - 148, 118, 296, 150, 0.96);
    if (blend >= 1) drawBeads(ctx, c, bx, by, k, t, { n: 14, w: 236, h: 104 });
    else {
      drawBeads(ctx, c, bx, by, (k - 1 + FOLDS.length) % FOLDS.length, t, { n: 14, w: 236, h: 104 });
      ctx.save();
      ctx.globalAlpha *= blend;
      drawBeads(ctx, c, bx, by, k, t, { n: 14, w: 236, h: 104 });
      ctx.restore();
    }
    pill(ctx, c, FOLDS[k], bx, 250, { bg: c.accent, size: 15 });
    // Kabir's version, crossed out
    drawKabir(ctx, c, 598, 302, 0.5, null, t);   // confident, and wrong
    const claim = pill(ctx, c, 'a picture of an eye', 578, 348, { bg: c.bad, size: 14 });
    crossMark(ctx, claim.x0 - 18, 348, 11, c.bad);
    const good = pill(ctx, c, 'a recipe, not a drawing', 186, 348, { bg: c.good, size: 15 });
    tickMark(ctx, good.x0 - 20, 348, 11, c.good);
    this._chips(ctx, c, [
      ['the same letters, a new fold', c.accent],
      ['what it looks like is not in the gene', c.s5],
    ]);
  }
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
