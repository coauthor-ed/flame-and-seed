/**
 * SpliceEditorScene-off-target-labelled - blk-l06-05-04-s04 (explain). The
 * lesson in five pictures, one per paragraph: the frame ruler with the join one
 * letter off and nothing marking the codons; the bacterium, which skips the
 * whole editing room and doubles every twenty minutes; the plant cell, which
 * pays several minutes a message and gets protection, a room to edit in,
 * alternative splicing and a set of control points; the four rooms Book VI.6
 * takes over; and the three words the whole thing comes down to.
 *
 * Beats (splitSteps() counts 5):
 *   0 Frame     - the same gene, the same off-target cut, with the three-in-
 *                  threes marks under it: every bead after the join is wrong and
 *                  the chain comes up short of the six beads it should have. The
 *                  two boundary signs are what let a real machine get it right
 *                  nearly every time.
 *   1 Bacterium - no nucleus, almost no introns, no splicing machine, no cap,
 *                  no tail. The copyist writes and the ribosomes read the same
 *                  strand at the same moment; a protein within the minute, and
 *                  the cell doubles every twenty minutes.
 *   2 Plant     - several minutes a message, and what the nucleus buys: the
 *                  tape behind a wall, a room to edit in, alternative splicing,
 *                  control points on the pores and the chromatin.
 *   3 VI6       - the four rooms the next book takes over: the pores, the
 *                  chromatin, the exons, the cap and tail.
 *   4 Nails     - the chain the cut made, and the three words it comes down to.
 *
 * Canvas: the frame marks filling in, the copyist writing while ribosomes ride
 * the copy, the clock climbing and the cell dividing are all motion. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, pill, popAt, mix, rr,
  drawCard, drawWall, drawShelf, drawClockIcon, drawMicrobe,
} from '../shared/StoryKit.js';
import {
  GENE, E1N, CUTS, CUT_LIST, messageFor, TARGET,
  SpliceRun, CODON_S, BACT_S, PLANT_S, BACT_MIN, PLANT_MIN,
  SHELF_Y,
  drawPreMrna, drawCutMark, drawMachine, drawRibo, drawFrameRuler,
  drawChain, drawBacterium, drawPlantCell,
  drawRnaToken, drawCopyist, drawMark,
} from './SpliceKit.js';

const S_FRAME = 0, S_BACTERIUM = 1, S_PLANT = 2, S_VI6 = 3, S_NAILS = 4;

const BEAT_STEP_MAP = [
  [{ idx: S_FRAME, dwellMs: null }],
  [{ idx: S_BACTERIUM, dwellMs: null }],
  [{ idx: S_PLANT, dwellMs: null }],
  [{ idx: S_VI6, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The two-card layout of this scene, and the clock each beat runs on. */
const CA = { x: 20, y: 40, w: 640, h: 190 };
const CC = { x: 20, y: 242, w: 640, h: 188 };
const NAIL_A = { x: 20, y: 40, w: 640, h: 152 };
const NAIL_B = { x: 20, y: 208, w: 640, h: 200 };
/** The bacterium writes for 1.8 s, then doubles once every 0.8 s, three times. */
const DOUBLE_MIN = 20;    // the slide: a bacterium doubles every twenty minutes
const WRITE_S = 1.8;
const DOUBLE_EVERY = 0.8;
const DOUBLE_N = 3;
const RUN_END = WRITE_S + DOUBLE_EVERY * DOUBLE_N + 0.5;
/** The frame marks fill one codon at a time, then the boundary signs light. */
const FRAME_END = 0.44 * 6 + 0.9;

export class SpliceEditorSceneOffTargetLabelled extends StoryScene {
  static CONTINUOUS = false;   // a filling ruler and a dividing cell: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The lesson in four pictures. First the message read in threes with nothing marking the codons, and the join '
    + 'one letter off: every bead after the join is the wrong one, and a stop codon turns up a little further along, '
    + 'so the chain comes up short, four beads where six were wanted on a cut one letter early and three on a cut one '
    + 'letter late. The two short sequences at each end of the junk stretch are what let '
    + 'the real machine get this right nearly every time. Second a bacterium: no nucleus, almost no introns, no '
    + 'splicing machine, no cap and no tail, and the copyist writes while the ribosomes read the same strand, so a '
    + 'protein is made within the minute and the cell doubles every twenty minutes. Third a plant cell, which pays four '
    + 'minutes a message for the nucleus and gets four things for it: protection for the tape, a room to edit in, '
    + 'alternative splicing, and control points on the pores and the chromatin. Fourth the three words: exact, fast, '
    + 'editable.';

  static CONTROLS = [
    {
      type: 'select', id: 'cut', label: 'The cut:',
      options: CUT_LIST.map((k) => ({ value: k, label: CUTS[k].tag })),
    },
    { type: 'button', id: 'again', label: 'Read it again in threes' },
    { type: 'button', id: 'double', label: 'One cell doubles' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new SpliceRun('early');
    this._t = 0;              // seconds since this beat began
    this._doublings = 0;      // how many times the bacterium has divided
    this._found = -1;
  }

  // -- beats -------------------------------------------------------------------

  enter(stage) {
    this._t = 0;
    this._found = -1;
    this._doublings = 0;
    this._run.reset('early');
    // only the frame beat starts with an unread chain; the rest show the result
    if (stage !== S_FRAME) this._run.shown = this._run.codons.length;
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'double') return this.stage !== S_BACTERIUM;
    return !(id === 'cut' || id === 'again');
  }

  isControlDisabled() { return this.busy(); }

  getControlValue(id) { return id === 'cut' ? this._run.cut : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'cut') this._run.reset(value);
    this._t = 0;
    this._found = -1;
    this._doublings = 0;
    this._run.shown = this.stage === S_FRAME ? 0 : this._run.codons.length;
    this.requestUiUpdate?.();
  }

  // -- run --------------------------------------------------------------------

  update(d) {
    this._t += d;
    if (this.stage === S_FRAME) {
      const n = Math.min(this._run.codons.length, Math.floor(this._t / CODON_S) + 1);
      this._run.shown = n;
      if (n >= this._run.codons.length && this._found < 0) {
        this._found = this._t;
        this.celebrate(CC.x + CC.w / 2, CC.y + 100, 28);
      }
      return;
    }
    if (this.stage === S_BACTERIUM) {
      this._doublings = Math.min(DOUBLE_N, Math.floor(Math.max(0, this._t - WRITE_S) / DOUBLE_EVERY));
    }
  }

  busy() {
    if (this.stage === S_FRAME) return this._t < FRAME_END;
    if (this.stage === S_BACTERIUM) return this._t < RUN_END;
    return false;
  }

  // -- draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_BACTERIUM) this._drawBacterium(ctx, c, t);
    else if (this.stage === S_PLANT) this._drawPlant(ctx, c, t);
    else if (this.stage === S_VI6) this._drawVi6(ctx, c, t);
    else if (this.stage === S_NAILS) this._drawNails(ctx, c, t);
    else this._drawFrame(ctx, c, t);
    drawShelf(ctx, c, 10, W - 10, SHELF_Y);
  }

  /** Beat 0: the three-in-threes marks, and the join one letter off. */
  _drawFrame(ctx, c, t) {
    const r = this._run;
    const shown = r.shown;
    drawCard(ctx, c, CA.x, CA.y, CA.w, CA.h);
    pill(ctx, c, 'one gene, one copy', CA.x + 16, CA.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    // the band is drawn with only its two ends lettered, so it says how long it is
    pill(ctx, c, `intron: ${GENE.intron.length} letters`, CA.x + CA.w / 2, CA.y + 18, { bg: c.s3, size: 14 });
    pill(ctx, c, CUTS[r.cut].tag, CA.x + CA.w - 16, CA.y + 18,
      { bg: r.cut === 'target' ? c.good : c.bad, size: 14, align: 'right' });
    drawPreMrna(ctx, c, { t, open: 0 });
    drawCutMark(ctx, c, { cut: r.cut });
    pill(ctx, c, 'no marks between codons', CA.x + 16, CA.y + CA.h - 18, { bg: c.warning, size: 14, align: 'left' });

    drawCard(ctx, c, CC.x, CC.y, CC.w, CC.h);
    pill(ctx, c, 'read from the front end, in threes', CC.x + 16, CC.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'a join one letter off', CC.x + CC.w - 16, CC.y + 20, { bg: c.bad, size: 14, align: 'right' });
    const bx = CC.x + 44;
    const by = CC.y + 58;
    const nVis = shown > 0 ? Math.min(7, shown + 1) : 0;
    for (let i = 0; i < nVis; i++) {
      drawRnaToken(ctx, c, r.msg[i] ?? 'A', bx + i * 34, by, 12, {});
    }
    drawFrameRuler(ctx, c, { n: Math.min(shown, 7), wrongAt: r.wrongAt, labelX: CC.x + 300, labelY: by + 50, align: 'left' });
    drawChain(ctx, c, {
      beads: r.beads, n: r.beadsShown, wrongAt: r.wrongAt, stopAt: r.stopAt,
      showStop: shown >= r.codons.length, cx: bx + 3 * 34, y: by + 84, pitch: 46, r: 16,
    });
    if (nVis > 0) {
      const ribX = bx + Math.min(6, shown - 1) * 34 + 17;
      const work = this.busy() ? (this._t % CODON_S) / CODON_S : 0;
      drawRibo(ctx, c, ribX, by, t, { s: 0.66, work });
    }
    // the run's record, down the right of the bench
    const lost = r.wrongAt >= 0;
    const read = shown >= r.codons.length;
    const log = [
      { k: 'frame', v: read ? (lost ? 'lost' : 'kept') : 'reading', col: lost ? c.warning : c.good },
      { k: 'chain', v: read ? `${r.beadsShown} of ${TARGET.beads.length}` : '-', col: c.labelMuted },
      { k: 'stop', v: read ? `${r.stop}, codon ${r.stopAt + 1}` : 'not yet', col: c.labelMuted },
    ];
    log.forEach((row, i) => {
      const ry = by + 18 + i * 36;
      pill(ctx, c, row.k, CC.x + CC.w - 224, ry, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, row.v, CC.x + CC.w - 16, ry, { bg: row.col, size: 14, align: 'right' });
    });
    if (this._found >= 0) {
      const q = popAt(this._t, this._found + 0.12);
      if (q) {
        pill(ctx, c, lost ? `a stop at codon ${r.stopAt + 1}: ${r.beads.length} of ${TARGET.beads.length} beads`
          : `all ${r.beads.length} beads, frame kept`,
        CC.x + CC.w / 2, CC.y + CC.h - 16, { bg: lost ? c.warning : c.good, size: 15, ...q });
      }
      const q2 = popAt(this._t, this._found + 0.55);
      if (q2) {
        pill(ctx, c, 'the signs get it right', CA.x + CA.w - 16,
          CA.y + CA.h - 18, { bg: c.s3, size: 14, align: 'right', ...q2 });
      }
    } else {
      pill(ctx, c, 'read it again in threes', CC.x + CC.w / 2, CC.y + CC.h - 16,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** Beat 1: the bacterium, its clock, and the twenty-minute doubling. */
  _drawBacterium(ctx, c, t) {
    drawCard(ctx, c, CA.x, CA.y, CA.w, CA.h);
    pill(ctx, c, 'a bacterium', CA.x + 16, CA.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'no nucleus, no splicing machine', CA.x + CA.w - 16, CA.y + 18, { bg: c.accent, size: 14, align: 'right' });
    drawBacterium(ctx, c, 176, CA.y + 88, 108, 46, t);

    // the copy being written, with ribosomes already riding its front end
    const msg = messageFor('target');
    const nB = Math.max(2, Math.min(msg.length, Math.floor(this._t / 0.1) + 1));
    for (let i = 0; i < nB; i++) {
      drawRnaToken(ctx, c, msg[i], CA.x + 34 + i * 28, CA.y + 164, 10, {});
    }
    if (this._t > 0.2) {
      const nRib = Math.min(3, 1 + Math.floor((this._t - 0.2) / 0.5));
      for (let k = 0; k < nRib; k++) {
        const rx = CA.x + 34 + (nB - 1 - k * 4) * 28;
        drawRibo(ctx, c, rx, CA.y + 140, t + k, { s: 0.3, work: 0.6 });
      }
      drawCopyist(ctx, c, CA.x + 34 + (nB - 1) * 28 + 20, CA.y + 138, 15, t, { working: 1, col: c.s5 });
    }
    pill(ctx, c, 'read as it is written', CA.x + 20, CA.y + 136, { bg: c.s5, size: 14, align: 'left' });

    // the four things this cell does not have, one beat at a time
    const NOTS = ['no nucleus', 'almost no introns', 'no splicing machine', 'no cap, no tail'];
    NOTS.forEach((s, i) => {
      const q = popAt(this._t, 0.5 + i * 0.3);
      if (!q) return;
      const gx = 330 + (i % 2) * 180;
      const gy = CA.y + 60 + Math.floor(i / 2) * 44;
      pill(ctx, c, s, gx, gy, { bg: c.s3, size: 14, align: 'left', ...q });
    });

    // the clock, and the doubling
    drawCard(ctx, c, CC.x, CC.y, CC.w, CC.h);
    pill(ctx, c, 'time to the first protein', CC.x + 16, CC.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    drawClockIcon(ctx, c, CC.x + CC.w - 22, CC.y + 20, this._t);
    const u = Math.min(1, this._t / BACT_S);
    rr(ctx, CC.x + 16, CC.y + 42, CC.w - 32, 14, 7);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.5);
    ctx.fill();
    if (u > 0) {
      rr(ctx, CC.x + 16, CC.y + 42, Math.max(12, (CC.w - 32) * u), 14, 7);
      ctx.fillStyle = u >= 1 ? c.good : c.s3;
      ctx.fill();
    }
    const qc = popAt(this._t, BACT_S);
    if (qc) {
      pill(ctx, c, `first protein: ${BACT_MIN} min`, CC.x + 16, CC.y + 78, { bg: c.good, size: 15, align: 'left', ...qc });
    } else {
      pill(ctx, c, 'counting', CC.x + 16, CC.y + 78, { bg: c.labelMuted, size: 14, align: 'left' });
    }
    pill(ctx, c, `${DOUBLE_MIN} min: one doubling`, CC.x + CC.w - 16, CC.y + 78, { bg: c.labelMuted, size: 14, align: 'right' });

    // the cell divides, once every twenty minutes, three times over
    const nShow = Math.min(8, 1 << this._doublings);
    for (let i = 0; i < nShow; i++) {
      drawMicrobe(ctx, CC.x + 44 + i * 66, CC.y + 134, 16, c.s3, t, { face: true });
    }
    if (this._doublings < DOUBLE_N) {
      pill(ctx, c, 'one cell doubles', CC.x + CC.w / 2, CC.y + CC.h - 20,
        { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const q2 = popAt(this._t, WRITE_S + DOUBLE_EVERY * DOUBLE_N - 0.2);
      if (q2) {
        pill(ctx, c, 'eight cells, from one, in an hour', CC.x + CC.w / 2, CC.y + CC.h - 20,
          { bg: c.good, size: 14, ...q2 });
      }
    }
  }

  /** Beat 2: what the nucleus costs, and the four things it buys. */
  _drawPlant(ctx, c, t) {
    drawCard(ctx, c, CA.x, CA.y, CA.w, CA.h);
    pill(ctx, c, 'a plant or animal cell', CA.x + 16, CA.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'a nucleus', CA.x + CA.w - 16, CA.y + 18, { bg: c.s5, size: 14, align: 'right' });

    // the cell, with its nucleus and the message worked on inside
    const cx = CA.x + CA.w - 138;
    const cy = CA.y + 108;
    drawPlantCell(ctx, c, cx, cy, 74, t);
    for (let i = 0; i < 4; i++) {
      drawRnaToken(ctx, c, GENE.exon1[i] ?? 'A', cx - 22 + i * 15, cy + 2, 5, {});
    }
    drawMachine(ctx, c, cx, cy - 30, t, { s: 0.32, work: 0.7, grip: 1 });
    for (let i = 0; i < 4; i++) {
      drawRnaToken(ctx, c, GENE.exon2[i] ?? 'A', cx - 22 + i * 15, cy + 48, 5, {});
    }
    drawRibo(ctx, c, cx + 30, cy + 48, t, { s: 0.26, work: 0.6 });
    const qo = popAt(this._t, 0.4);
    if (qo) pill(ctx, c, 'capped, spliced, tailed, out', cx, cy + 76, { bg: c.s5, size: 14, ...qo });

    // the cost, measured against the bacterium
    const bx = CA.x + 20;
    const bw = 380;
    pill(ctx, c, 'what the nucleus costs', bx, CA.y + 54, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, `${PLANT_MIN} min a message`, bx, CA.y + 80, { bg: c.warning, size: 15, align: 'left' });
    rr(ctx, bx, CA.y + 100, bw, 14, 7);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.5);
    ctx.fill();
    rr(ctx, bx, CA.y + 100, Math.max(12, bw * (BACT_S / PLANT_S)), 14, 7);
    ctx.fillStyle = c.s3;
    ctx.fill();
    pill(ctx, c, `the bacterium: ${BACT_MIN} min`, bx, CA.y + 140, { bg: c.s3, size: 15, align: 'left' });
    pill(ctx, c, 'a room of its own', bx + bw, CA.y + 140, { bg: c.labelMuted, size: 14, align: 'right' });

    // the four things it buys, one tick at a time
    drawCard(ctx, c, CC.x, CC.y, CC.w, CC.h);
    pill(ctx, c, 'what the nucleus buys', CC.x + 16, CC.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'the next lessons use these', CC.x + CC.w - 16, CC.y + 20, { bg: c.s4, size: 14, align: 'right' });
    const BUYS = [
      { t: 'protected', s: 'the tape', c: c.s1 },
      { t: 'a room to edit', s: 'splicing happens', c: c.s5 },
      { t: 'alt. splicing', s: 'several ways', c: c.s3 },
      { t: 'control points', s: 'pores, chromatin', c: c.s4 },
    ];
    BUYS.forEach((b, i) => {
      const gx = CC.x + 74 + i * 150;
      const q = popAt(this._t, 0.5 + i * 0.28);
      if (!q) return;
      drawMark(ctx, c, gx, CC.y + 76, true, 12);
      pill(ctx, c, b.t, gx, CC.y + 114, { bg: b.c, size: 15, ...q });
      pill(ctx, c, b.s, gx, CC.y + 144, { bg: c.labelMuted, size: 14, ...q });
    });
    const qf = popAt(this._t, 1.8);
    if (qf) pill(ctx, c, 'and the joining must land on the letter', CC.x + CC.w / 2, CC.y + CC.h - 14,
      { bg: c.warning, size: 14, ...qf });
  }

  /** Beat 3: the one-line hook - the next book takes these four and runs with them. */
  _drawVi6(ctx, c, t) {
    drawCard(ctx, c, NAIL_A.x, NAIL_A.y, NAIL_A.w, NAIL_A.h);
    pill(ctx, c, 'what the next lessons use', NAIL_A.x + 16, NAIL_A.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'four things, two places', NAIL_A.x + NAIL_A.w - 16, NAIL_A.y + 20,
      { bg: c.s4, size: 14, align: 'right' });
    const BUYS = [
      { t: 'the pores', s: 'open and shut', c: c.s5 },
      { t: 'the chromatin', s: 'tight or loose', c: c.s3 },
      { t: 'the exons', s: 'which get joined', c: c.s6 },
      { t: 'the cap and tail', s: 'set on or left off', c: c.s4 },
    ];
    BUYS.forEach((b, i) => {
      const gx = NAIL_A.x + 82 + i * 160;
      const q = popAt(this._t, 0.2 + i * 0.26);
      if (!q) return;
      drawMark(ctx, c, gx, NAIL_A.y + 82, true, 11);
      pill(ctx, c, b.t, gx, NAIL_A.y + 112, { bg: b.c, size: 15, ...q });
      pill(ctx, c, b.s, gx, NAIL_A.y + 140, { bg: c.labelMuted, size: 14, ...q });
    });

    drawCard(ctx, c, NAIL_B.x, NAIL_B.y, NAIL_B.w, NAIL_B.h);
    pill(ctx, c, 'the next lessons use them', NAIL_B.x + 16, NAIL_B.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    const qz = popAt(this._t, 1.4);
    pill(ctx, c, 'four rooms a bacterium does not have',
      NAIL_B.x + NAIL_B.w / 2, NAIL_B.y + 72, { bg: c.s5, size: 18, display: true, ...(qz || {}) });
    if (qz) {
      pill(ctx, c, 'next: switches, what turns a gene on, and when',
        NAIL_B.x + NAIL_B.w / 2, NAIL_B.y + 118, { bg: c.accent, size: 15, ...qz });
      pill(ctx, c, 'the bacterium has one dial, this cell has many',
        NAIL_B.x + NAIL_B.w / 2, NAIL_B.y + 152, { bg: c.labelMuted, size: 15, ...qz });
    }
    void t;
  }

  /** Beat 4: the chain the cut made, and the three words it comes down to. */
  _drawNails(ctx, c, t) {
    const r = this._run;
    drawCard(ctx, c, NAIL_A.x, NAIL_A.y, NAIL_A.w, NAIL_A.h);
    pill(ctx, c, 'the chain this cut makes', NAIL_A.x + 16, NAIL_A.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, CUTS[r.cut].tag, NAIL_A.x + NAIL_A.w - 16, NAIL_A.y + 20,
      { bg: r.cut === 'target' ? c.good : c.bad, size: 14, align: 'right' });
    drawChain(ctx, c, {
      beads: r.beads, n: r.beads.length, wrongAt: r.wrongAt, stopAt: r.stopAt, showStop: true,
      cx: NAIL_A.x + NAIL_A.w / 2, y: NAIL_A.y + 78, pitch: 46, r: 16,
    });
    void 0;
    const q0 = popAt(this._t, 0.15);
    if (q0) {
      pill(ctx, c, r.wrongAt >= 0
        ? `a stop at codon ${r.stopAt + 1}: ${r.beads.length} of ${TARGET.beads.length} beads`
        : `all ${r.beads.length} beads, frame kept`,
      NAIL_A.x + NAIL_A.w / 2, NAIL_A.y + 128, { bg: r.wrongAt >= 0 ? c.warning : c.good, size: 15, ...q0 });
    }

    drawCard(ctx, c, NAIL_B.x, NAIL_B.y, NAIL_B.w, NAIL_B.h);
    pill(ctx, c, 'what it comes down to', NAIL_B.x + 16, NAIL_B.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    const THREE = [
      { t: 'exact', s: 'one letter off', c: c.warning },
      { t: 'fast', s: 'reads as it writes', c: c.s3 },
      { t: 'editable', s: 'edits before it reads', c: c.s5 },
    ];
    THREE.forEach((k, i) => {
      const gx = NAIL_B.x + 150 + i * 190;
      const q = popAt(this._t, 0.45 + i * 0.28);
      if (!q) return;
      pill(ctx, c, k.t, gx, NAIL_B.y + 78, { bg: k.c, size: 15, ...q });
      pill(ctx, c, k.s, gx, NAIL_B.y + 108, { bg: c.labelMuted, size: 14, ...q });
      drawMark(ctx, c, gx - 66, NAIL_B.y + 78, true, 11);
    });
    const qz = popAt(this._t, 1.5);
    if (qz) {
      pill(ctx, c, `the bacterium: ${BACT_MIN} min  \u00b7  the plant cell: ${PLANT_MIN} min`,
        NAIL_B.x + NAIL_B.w / 2, NAIL_B.y + NAIL_B.h - 22, { bg: c.labelMuted, size: 14, ...qz });
    }
    void t;
  }
}
