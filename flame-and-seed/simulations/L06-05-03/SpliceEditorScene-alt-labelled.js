/**
 * SpliceEditorScene-alt-labelled - blk-l06-05-03-s03 (explain). The same gene as
 * the observe slide, taken one claim at a time: the machine can be steered, a
 * skipped exon leaves a gap and a different fold, one gene is many proteins, and
 * the introns are the seams that let any of this happen. Only tags and short
 * callouts are on the canvas; the why stays in the slide's markdown.
 *
 * Beats (splitSteps() counts 5):
 *   0 Steered - a helper protein covers or holds up one boundary sign, and the
 *               machine reads the tape differently because of it.
 *   1 Gap     - skip exon three: a stretch of beads is missing, the fold changes,
 *               and so does the job.
 *   2 Count   - most genes are spliced more than one way: 20 000 genes make far
 *               more proteins.
 *   3 Takeaway- one gene, several proteins: four folds from one copy.
 *   4 Seams   - the introns are the seams a recipe can be recut along.
 *
 * Canvas: the helper flies to the sign it is steering, the splice replays, and the
 * chain folds bead by bead, so every claim arrives as a movement.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, mix, alpha, rr, ellipse, darken, lighten, popAt, leader, drawCard } from '../shared/StoryKit.js';
import {
  TAPE, MACHINE, PORE, TANK, CORNER, EXONS, KEEP_ALL, COUNTS, grouped,
  SpliceRun, drawBench, drawTankBench, drawCopy, drawMachine, drawPore, drawTapeTags,
  drawMessageCard, drawRibbonEmpty, drawRibbon, drawExport, drawFlight, drawFold,
  drawChainRow, drawMiniTape, thumbOf, jobOf, keyOf, proteinOf, exonBox, tankCentre,
} from './SpliceEditorKit.js';

const S_STEER = 0, S_GAP = 1, S_COUNT = 2, S_TAKE = 3, S_SEAMS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_STEER, dwellMs: null }],
  [{ idx: S_GAP, dwellMs: null }],
  [{ idx: S_COUNT, dwellMs: null }],
  [{ idx: S_TAKE, dwellMs: null }],
  [{ idx: S_SEAMS, dwellMs: null }],
];

/** The exon whose sign the helper protein plays with on the first beat. */
const STEER_EXON = 3;
const WITH = KEEP_ALL, WITHOUT = [1, 2, 4, 5];

export class SpliceEditorSceneAltLabelled extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;             // the Lens card belongs to the observe slide
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'One gene, spliced more than one way. A helper protein in the nucleus can hide an exon\'s boundary sign or hold ' +
    'it up, so the machine skips that exon or keeps it. Skip exon three and a stretch of beads is missing from the ' +
    'chain: the fold changes from one that sits in a membrane to a shorter one that binds a partner instead, and the ' +
    'job changes with it. Most human genes are spliced in more than one way, so twenty thousand genes make far more ' +
    'than a hundred thousand proteins. The introns between the exons are the seams along which one recipe can be ' +
    'recut.';

  static CONTROLS = [
    { type: 'button', id: 'hide', label: 'Hide the sign' },
    { type: 'button', id: 'hold', label: 'Hold the sign up' },
    { type: 'button', id: 'again', label: 'Splice again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new SpliceRun();
    this._hide = false;                // is the sign covered over?
    this._dialled = false;
    this._reached = -1;                // seconds since the last run landed
    this._cheered = false;
  }

  /** The subset this beat is about: everything but exon three once it is hidden. */
  get keep() { return this._hide ? WITHOUT : KEEP_ALL; }

  enter(stage) {
    // what the helper did on the gap beat is the gap beat's business: a lesson
    // mounted straight onto a later beat must not inherit its exon choice.
    this._cheered = false;
    if (stage === S_GAP) { this._hide = true; this._run.start(WITHOUT); }
    else if (stage === S_STEER) { this._hide = false; this._run.reset(KEEP_ALL); }
    else { this._hide = false; this._run.reset(KEEP_ALL); }
    this._dialled = stage === S_GAP;
    this._reached = -1;
  }

  isControlHidden() { return this.stage !== S_STEER && this.stage !== S_GAP; }
  isControlDisabled() { return this._run.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (this._run.busy) return;
    if (id === 'hide') this._hide = true;
    else if (id === 'hold') this._hide = false;
    else if (id === 'again') { this._run.start(this.keep); this._reached = -1; this.requestUiUpdate?.(); return; }
    this._dialled = true;
    this._run.start(this.keep);
    this._reached = -1;
    this.requestUiUpdate?.();
  }

  update(d) {
    const ended = this._run.advance(d);
    if (ended === 'done') {
      this._reached = 0;
      if (this._hide && !this._cheered) {
        this._cheered = true;
        const mid = tankCentre();
        this.celebrate(mid.x, mid.y - 20, 26);
      }
      this.requestUiUpdate?.();
    }
    if (this._reached >= 0 && this._reached < 2.5) this._reached = Math.min(2.5, this._reached + d);
  }

  busy() { return this._run.busy; }

  /** Where the helper protein sits, and what it is doing to the sign. */
  _helper(t) {
    const b = exonBox(STEER_EXON - 1);
    const target = { x: b.x - 5, y: b.y + b.h / 2 };
    const p = this._run.phase;
    // it drifts in from beside the sign and holds it while the machine works
    const k = this._run.busy ? Math.min(1, this._run.t / 0.6) : 1;
    const from = { x: target.x + 150, y: target.y - 30 };
    void p;
    return {
      x: from.x + (target.x - from.x) * k,
      y: from.y + (target.y - from.y) * k,
      over: this._hide,
    };
  }

  draw(ctx, c, t) {
    drawBench(ctx, c, 506);
    switch (this.stage) {
      case S_COUNT: this._drawCount(ctx, c, t); break;
      case S_TAKE: this._drawTake(ctx, c, t); break;
      case S_SEAMS: this._drawSeams(ctx, c, t); break;
      default: this._drawBench(ctx, c, t);
    }
  }

  /** The bench, for the first two beats: the tape, the helper, the splice, the fold. */
  _drawBench(ctx, c, t) {
    drawTankBench(ctx, c, t);
    drawPore(ctx, c, PORE.x, PORE.y, t, this._run.busy && this._run.phase.name === 'out' ? this._run.phase.u : 0);
    const signs = this.stage === S_STEER
      ? { [`${STEER_EXON}a`]: this._hide ? 'hidden' : 'on', [`${STEER_EXON}b`]: this._hide ? 'hidden' : 'on' }
      : {};
    drawCopy(ctx, c, { keep: this.keep, t, jump: this._run.jump, signs });
    drawMachine(ctx, c, MACHINE.x0 + (MACHINE.x1 - MACHINE.x0) * (this._run.busy ? this._run.phase.u : 0),
      MACHINE.y, { t, snap: this._run.busy ? 0.6 : 0, moving: this._run.busy });
    pill(ctx, c, 'the splicing machine', 20, MACHINE.y, { bg: c.s6, size: 14, align: 'left' });
    this._drawHelper(ctx, c, t);
    if (this.stage === S_STEER) drawTapeTags(ctx, c, TAPE.y + TAPE.h + 12);

    // the message, and the fold
    drawMessageCard(ctx, c);
    const p = this._run.phase;
    if (this._run.busy && (p.name === 'cut' || p.name === 'join')) drawRibbonEmpty(ctx, c);
    else if (this._run.busy && p.name === 'out') drawExport(ctx, c, this._run.seq, p.u, t);
    else if (this._run.busy && p.name === 'fold') {
      drawRibbon(ctx, c, this._run.seq, { alpha: Math.max(0, 1 - p.u * 1.4), t });
      drawFlight(ctx, c, this._run.cells, this._run.seq, p.u, t);
    } else if (this._reached >= 0) {
      const gaps = this.stage === S_GAP ? [{ spans: this._spans(), gap: STEER_EXON }] : {};
      drawRibbon(ctx, c, this._run.seq, { t, ...gaps });
    } else {
      drawRibbonEmpty(ctx, c);
    }

    const folded = this._reached >= 0;
    if (this._run.busy && p.name === 'fold') {
      pill(ctx, c, 'folding', TANK.x + 20, TANK.y + 16, { bg: c.accent, size: 14, align: 'left' });
    } else if (folded) {
      drawFold(ctx, c, this._run.cells, this._run.seq, t);
    } else {
      pill(ctx, c, 'splice it to see the fold', TANK.x + TANK.cols * TANK.cell / 2,
        TANK.y + TANK.rows * TANK.cell / 2, { bg: c.labelMuted, size: 15 });
    }

    // the two jobs side by side, which is the whole of the second beat
    this._drawCompare(ctx, c, t, folded);
    // and the two chains, so the missing stretch of beads is visible
    this._drawRows(ctx, c, t, 'the chain, exon 3 in and out');
    this._drawCorner(ctx, c, t);
  }

  /** The full chain and the one without exon three, with the scar where beads went. */
  _drawRows(ctx, c, t, title) {
    const b = { x: 20, y: 396, w: 640, h: 104 };
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, title, b.x + b.w / 2, b.y + 20, { bg: c.labelMuted, size: 14 });
    const full = proteinOf(WITH), less = proteinOf(WITHOUT);
    const rows = [
      { p: full, y: b.y + 52, gap: null },
      { p: less, y: b.y + 84, gap: [5, 7] },
    ];
    for (const row of rows) {
      pill(ctx, c, row.p.key, b.x + 12, row.y, { bg: c.labelMuted, size: 14, align: 'left' });
      drawChainRow(ctx, c, row.p.seq, { x: 110, y: row.y, t, gap: row.gap });
      pill(ctx, c, row.p.job.short, b.x + b.w - 12, row.y, {
        bg: c[row.p.job.col], size: 14, align: 'right',
      });
    }
  }

  _spans() {
    // which beads of the message each kept exon contributed, for the gap scar
    let at = 0;
    return this.keep.map((id) => {
      const from = at;
      at += EXONS[id - 1].beads.length;
      return { id, from, to: at - 1 };
    });
  }

  /** The helper protein: it covers the sign, or it holds it up. */
  _drawHelper(ctx, c, t) {
    const h = this._helper(t);
    const r = 13;
    const col = this._hide ? c.s6 : c.accent;
    const bob = Math.sin(t * 2.4) * 1.6;
    const x = h.x + 38, y = h.y - 16 + bob;
    ctx.save();
    // a little blob with a highlight and eyes
    ctx.beginPath();
    ctx.arc(x, y + 3, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - 4, y - 5, 4.4, 2.6, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * 4.6, y - 1, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.78);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + 4, 4.4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
    // the arm that reaches the sign it is steering
    ctx.beginPath();
    ctx.moveTo(x - r + 2, y + 2);
    ctx.lineTo(h.x + (this._hide ? 4 : 9), h.y - 1);
    ctx.strokeStyle = darken(col, 0.25);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
    // a tie from the corner chip, which names what it is doing, down to it
    if (!this._run.busy) leader(ctx, CORNER.x - 236, CORNER.y + 14, x + 4, y + 6, col, 0.65);
  }

  /** The job of the fold, and the one it would have had with exon three in. */
  _drawCompare(ctx, c, t, folded) {
    const b = { x: 366, y: 236, w: 294, h: 116 };
    rr(ctx, b.x + 2, b.y + 4, b.w, b.h, 11);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4);
    ctx.fill();
    rr(ctx, b.x, b.y, b.w, b.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'the job, with and without exon 3', b.x + b.w / 2, b.y + 20, { bg: c.labelMuted, size: 14 });
    const on = jobOf(WITH), off = jobOf(WITHOUT);
    // before the sign is hidden there is no second version to show yet
    const blank = this.stage === S_STEER && !this._hide;
    const cols = [
      { job: on, keep: WITH, x: b.x + 78 },
      { job: off, keep: WITHOUT, x: b.x + 216, blank },
    ];
    for (const col of cols) {
      if (col.blank) {
        ctx.save();
        ctx.strokeStyle = alpha(c.stroke, 0.8);
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        rr(ctx, col.x - 34, b.y + 34, 68, 34, 8);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        pill(ctx, c, '?', col.x, b.y + 51, { bg: c.labelMuted, size: 18, display: true });
        pill(ctx, c, keyOf(col.keep), col.x, b.y + 80, { bg: c.labelMuted, size: 14 });
        pill(ctx, c, 'not yet', col.x, b.y + 104, { bg: c.labelMuted, size: 14 });
        continue;
      }
      thumbOf(ctx, c, proteinOf(col.keep).cells, { x: col.x - 34, y: b.y + 34, w: 68, h: 34 }, c[col.job.col]);
      pill(ctx, c, keyOf(col.keep), col.x, b.y + 80, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, col.job.short, col.x, b.y + 104, { bg: c[col.job.col], size: 14 });
    }
    void t;
    void folded;
  }

  /** Most genes are spliced more than one way: the fleet, then the numbers. */
  _drawCount(ctx, c, t) {
    const b = { x: 20, y: 30, w: 640, h: 386 };
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'most human genes are spliced in more than one way', b.x + b.w / 2, b.y + 30, {
      bg: c.labelMuted, size: 16,
    });
    // a fleet of eight genes, each with the six proteins it spells
    const shown = 8, pitch = (b.w - 120) / shown, series = [c.s1, c.s2, c.s3, c.s4, c.s5, c.s6];
    for (let i = 0; i < shown; i++) {
      const gx = b.x + 60 + i * pitch;
      rr(ctx, gx, b.y + 58, pitch - 14, 20, 4);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.6);
      ctx.fill();
      for (let k = 0; k < 6; k++) {
        const px = gx + (k % 3) * 12, py = b.y + 86 + Math.floor(k / 3) * 15;
        rr(ctx, px, py, 10, 12, 3);
        ctx.fillStyle = darken(series[k % 6], 0.25);
        ctx.fill();
        rr(ctx, px, py - 1.5, 10, 12, 3);
        ctx.fillStyle = series[k % 6];
        ctx.fill();
      }
    }
    pill(ctx, c, 'six proteins a gene, on average', b.x + b.w / 2, b.y + 138, { bg: c.good, size: 15 });
    pill(ctx, c, `${grouped(COUNTS.genes)} genes`, b.x + b.w / 2, b.y + 180, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, `${grouped(COUNTS.proteins)}+ proteins`, b.x + b.w / 2, b.y + 222, {
      bg: c.good, size: 22, display: true,
    });
    const p = popAt(this.age, 0.5);
    pill(ctx, c, 'a gene count says little about complexity', b.x + b.w / 2, b.y + 262, {
      bg: c.accent, size: 16, ...(p || {}),
    });
    pill(ctx, c, 'one tape, read many ways', b.x + b.w / 2, b.y + 300, { bg: c.s4, size: 16 });
    pill(ctx, c, 'nothing was added to the gene', b.x + b.w / 2, b.y + 338, { bg: c.labelMuted, size: 15 });
    // and the two counts as bars, the proteins six times the length
    const bar = (y, frac, col, label, size = 14) => {
      pill(ctx, c, label, b.x, y, { bg: c.labelMuted, size, align: 'left' });
      rr(ctx, 200, y - 10, 440, 20, 10);
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.5);
      ctx.fill();
      rr(ctx, 200, y - 10, Math.max(26, 440 * frac), 20, 10);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
      rr(ctx, 200, y - 12, Math.max(26, 440 * frac), 20, 10);
      ctx.fillStyle = col;
      ctx.fill();
    };
    bar(b.y + 422, 1 / 6, c.labelMuted, `${grouped(COUNTS.genes)} genes`);
    bar(b.y + 462, 1, c.good, `${grouped(COUNTS.proteins)}+ proteins`, 15);
    void t;
  }

  /** The takeaway: one copy, four folds, four jobs, four tapes of exons. */
  _drawTake(ctx, c, t) {
    const picks = [[1, 2, 3, 4, 5], [1, 2, 4, 5], [1, 3, 4, 5], [1, 4, 5]];
    const b = { x: 20, y: 40, w: 640, h: 404 };
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'one gene', b.x + b.w / 2, b.y + 40, { bg: c.s4, size: 16 });
    const tw = (b.w - 80) / picks.length;
    picks.forEach((keep, i) => {
      const job = jobOf(keep);
      const x = b.x + 40 + i * tw;
      const p = popAt(this.age, 0.3 + i * 0.18);
      thumbOf(ctx, c, proteinOf(keep).cells, { x: x + 10, y: b.y + 66, w: tw - 20, h: 84 }, c[job.col]);
      if (i < picks.length - 1) pill(ctx, c, 'or', x + tw, b.y + 108, { bg: c.labelMuted, size: 14 });
      drawMiniTape(ctx, c, keep, x + 20, b.y + 166, tw - 40, 16);
      pill(ctx, c, keyOf(keep), x + tw / 2, b.y + 208, { bg: c.labelMuted, size: 14, ...(p || {}) });
      pill(ctx, c, job.short, x + tw / 2, b.y + 238, { bg: c[job.col], size: 14, ...(p || {}) });
    });
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x + 60, b.y + 274);
    ctx.lineTo(b.x + b.w - 60, b.y + 274);
    ctx.stroke();
    ctx.restore();
    const q = popAt(this.age, 1.1);
    pill(ctx, c, 'one gene, several proteins', b.x + b.w / 2, b.y + 306, {
      bg: c.good, size: 20, display: true, ...(q || {}),
    });
    pill(ctx, c, 'same tape, same length', b.x + b.w / 2, b.y + 344, { bg: c.good, size: 16 });
    pill(ctx, c, 'which exons get joined is the choice', b.x + b.w / 2, b.y + 382, {
      bg: c.accent, size: 16,
    });
    void t;
  }

  /** The last beat: the introns are the seams. */
  _drawSeams(ctx, c, t) {
    drawCopy(ctx, c, { keep: KEEP_ALL, t });
    // scissors marks on every seam, and a seam tag under each
    for (let i = 0; i < EXONS.length - 1; i++) {
      const a = exonBox(i), b2 = exonBox(i + 1);
      const mx = (a.x + a.w + b2.x) / 2, my = a.y + a.h / 2;
      const cut = 0.5 + 0.5 * Math.sin(t * 3 + i);
      ctx.save();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(mx - 6, my + s * 6);
        ctx.lineTo(mx + 6, my + s * 1);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(mx - 5, my - 7 + cut * 1.5, 2.6, 0, Math.PI * 2);
      ctx.arc(mx + 5, my + 7 - cut * 1.5, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
      ctx.restore();
      pill(ctx, c, 'seam', mx, my + 86, { bg: c.warning, size: 14 });
    }
    drawTapeTags(ctx, c, TAPE.y + TAPE.h + 12);
    const p = popAt(this.age, 0.4);
    pill(ctx, c, 'the stretches in between are the seams', 340, 246, { bg: c.warning, size: 16, ...(p || {}), display: true });
    pill(ctx, c, 'a recipe can be recut along a seam', 340, 284, { bg: c.accent, size: 16 });
    this._drawRows(ctx, c, t, 'the same exons, recut at a seam');
  }

  /** Top right: what the helper is doing to the sign, or the phase of a run. */
  _drawCorner(ctx, c, t) {
    if (this.stage === S_STEER || this.stage === S_GAP) {
      if (this._run.busy) {
        const p = this._run.phase;
        const name = p.name === 'out' ? 'exporting' : p.name === 'fold' ? 'folding' : p.name;
        pill(ctx, c, name, CORNER.x, CORNER.y, { bg: c.accent, size: 15, align: 'right' });
        return;
      }
      if (!this._dialled) {
        pill(ctx, c, 'hide the sign, then splice', CORNER.x, CORNER.y, {
          bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
        });
        return;
      }
      pill(ctx, c, this._hide ? 'a protein hides the sign' : 'a protein holds it up', CORNER.x, CORNER.y, {
        bg: this._hide ? c.s6 : c.good, size: 15, align: 'right',
      });
      return;
    }
    pill(ctx, c, this.stage === S_COUNT ? 'more proteins than genes' : this.stage === S_TAKE
      ? 'one copy, four folds' : 'the seams are the introns', CORNER.x, CORNER.y, {
      bg: c.labelMuted, size: 15, align: 'right',
    });
  }
}
