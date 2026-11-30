/**
 * SpliceEditorScene-off-target - blk-l06-05-04-s02 (observe) and
 * blk-l06-05-04-s03 (what-if), one file on two beat maps. The editor of
 * L06-05-02 with the cut forced one letter off target: splice, export, run the
 * ribosome, and read the chain and the frame. Then the other half of the lesson:
 * the bacterium, which has no nucleus, almost no introns and no editing room,
 * and makes its first protein about a minute after copying starts.
 *
 * Beats (splitSteps() counts 4 on s02, 3 STEP beats on s03):
 *   observe  0 Lens     - the editor as before; the cut is forced one letter
 *                          early; the bacterium panel shows DNA, copyist and
 *                          ribosomes in one room at a hundred thousand times,
 *                          with timing in seconds.
 *   observe  1 Early    - splice one letter early, export, run the ribosome:
 *                          the frame shifts, the chain stops short and a stop
 *                          lands early.
 *   observe  2 Late     - one letter late, the same: a stop, and a shorter chain.
 *   observe  3 Bacterium - start the copyist on a gene; ribosomes land on the
 *                          copy's front end while the back is still being
 *                          written; read the time to the first finished protein
 *                          against the plant cell's, which also splices and
 *                          exports.
 *   what-if  0 Setup    - Kabir watches a one-letter splice wreck a protein, then
 *                          a bacterium make one in a minute. The two questions
 *                          the slide asks; every control hidden.
 *   what-if  1 Run      - the cut dial and the no-nucleus dial: the chain the
 *                          chosen cut makes, and the two cells' clocks.
 *   what-if  2 Nails    - the result stays; one letter off is a frameshift, and
 *                          a nucleus costs time.
 *
 * Canvas: the machine working the join, the message coming out through the pore,
 * the chain growing bead by bead, the copyist writing while ribosomes ride the
 * copy are all motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, pill, popAt, mix, rr, drawLensCard,
  drawCard, drawWall, drawShelf, drawClockIcon,
} from '../shared/StoryKit.js';
import {
  GENE, E1N, CUTS, CUT_LIST, TARGET,
  SpliceRun, RaceRun, SPLICE_S, CODON_S,
  TIME_SCALE, BACT_S, PLANT_S, BACT_MIN, PLANT_MIN,
  BACT_STEPS, PLANT_STEPS, PLANT_SPLICE_IX, PLANT_EXPORT_IX,
  STRIP, MAT, BENCH, CARD_A, CARD_B, CARD_C, SHELF_Y, ROOM, ROOM_CHIPS, IN_ROOM,
  copyX, drawPreMrna, drawCutMark, drawMachine, drawMature, drawRibo,
  drawFrameRuler, drawChain, drawBacterium, drawPlantCell,
  drawKabir, drawRnaToken, drawCopyist, drawProtein, arrow,
} from './SpliceKit.js';

const S_LENS = 0, S_EARLY = 1, S_LATE = 2, S_BACT = 3;
const S_SETUP = 4, S_RUN = 5, S_NAILS = 6;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_EARLY, dwellMs: null }],
  [{ idx: S_LATE, dwellMs: null }],
  [{ idx: S_BACT, dwellMs: null }],
];
const MAP_WHATIF = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The cut each observe beat forces on the machine. */
const BEAT_CUT = { [S_EARLY]: 'early', [S_LATE]: 'late' };
/** The beats that show the two rooms and the two clocks. */
const ROOM_STAGES = new Set([S_BACT, S_RUN, S_NAILS]);
/** The beats that run the editor on the bench. */
const BENCH_STAGES = new Set([S_EARLY, S_LATE]);
/** The what-if's own bottom row: the cut's chain, and the two cells' times. */
const CUT_BOX = { x: 20, y: 302, w: 316, h: 124 };
const COMPARE_BOX = { x: 344, y: 302, w: 316, h: 124 };

export class SpliceEditorSceneOffTarget extends StoryScene {
  static CONTINUOUS = false;   // a run and a landing bead: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 4: BEAT_STEP_MAP, 3: MAP_WHATIF };
  // The card is drawn by hand, and only once the host has said this is the
  // four-beat slide: the base class would also draw it in setup()'s own frame,
  // and that frame belongs to beat 0 of the three-beat map, which has no card.
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'The splicing editor, with its cut forced one letter off. A copy with two recipe pieces and a junk stretch '
    + 'between them is cut and joined, exported through a pore, and read by a ribosome. Cut one letter early and '
    + 'the chain is four beads long where six were wanted: the beads after the join are the wrong ones, and a stop '
    + 'lands at the fifth codon. Cut one letter late and the chain is three beads, with a stop at the fourth codon. '
    + 'So a join off by one letter is a frameshift. Beside it, a bacterium panel: no nucleus, almost no introns, no '
    + 'splicing machine, no cap and no tail. The copyist writes a gene and ribosomes land on the copy while its back '
    + 'end is still being written. The first finished protein arrives about a minute after copying starts, while the plant '
    + 'cell, which has to cap, splice, tail and export, takes four minutes.';

  static CONTROLS = [
    {
      type: 'select', id: 'cut', label: 'The cut:',
      options: CUT_LIST.map((k) => ({ value: k, label: CUTS[k].tag })),
    },
    { type: 'button', id: 'go', label: 'Export, then run the ribosome' },
    { type: 'button', id: 'again', label: 'Edit the same gene again' },
    { type: 'button', id: 'race', label: 'Start the copyist' },
    { type: 'button', id: 'plant', label: 'Nucleus: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'bare', label: 'Nucleus: OFF', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new SpliceRun('early');
    this._race = new RaceRun();
    this._plant = true;          // the dial: the plant cell's nucleus ON, or OFF
    this._verdictAt = -1;        // age the verdict chips pop in
    this._found = -1;            // age of the celebration
    this._shownSec = -1;         // the cell seconds the clock card is showing
    this._prev = -1;             // the stage before this one, so nails can keep the result
  }

  // -- beats -------------------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 20, y - 10, 26, 20, 6);
          g.fillStyle = mix(c.s1, c.bgSurface, 0.5);
          g.fill();
          rr(g, x + 4, y - 10, 16, 20, 6);
          g.fill();
          rr(g, x - 4, y - 15, 8, 30, 4);
          g.fillStyle = mix(c.labelMuted, c.bgSurface, 0.4);
          g.fill();
        },
        text: 'the editor, as before',
        sub: 'a real spliceosome is a huge complex',
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.bad;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(x, y, 11, 0, Math.PI * 2);
          g.stroke();
          g.beginPath();
          g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y + 6);
          g.moveTo(x + 6, y - 6); g.lineTo(x - 6, y + 6);
          g.stroke();
        },
        text: 'the cut is one letter early',
        sub: 'forced, so the join misses',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.ellipse(x, y, 18, 9, 0, 0, Math.PI * 2);
          g.fillStyle = mix(c.s3, c.bgSurface, 0.45);
          g.fill();
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.ellipse(x - 7 + i * 7, y, 4, 8, 0, 0, Math.PI * 2);
            g.fillStyle = c.s1;
            g.fill();
          }
        },
        text: 'one room, at 100 000 times',
        sub: 'timing shown in seconds',
      },
    ];
  }

  enter(stage) {
    // the nails beat keeps whatever the run beat left on screen, as the slide says
    const keep = (this._prev === S_RUN || this._prev === S_NAILS)
      && (this._run.done || this._race.done);
    this._prev = stage;
    if (keep) {
      this._plant = this.mode === 'plant';
      return;
    }
    this._run.reset(BEAT_CUT[stage] ?? 'early');
    this._race.reset();
    this._verdictAt = -1;
    this._found = -1;
    this._shownSec = -1;
    this._plant = true;
    this.mode = 'plant';
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS || this.stage === S_SETUP) return true;
    if (BENCH_STAGES.has(this.stage)) return !(id === 'go' || id === 'cut' || id === 'again');
    if (ROOM_STAGES.has(this.stage)) {
      const keep = id === 'cut' || id === 'again' || id === 'race' || id === 'plant' || id === 'bare';
      return !(keep || (id === 'go' && this.stage !== S_BACT));
    }
    return true;
  }

  isControlDisabled(id) {
    if (this._run.busy || this._race.busy) return true;
    if (id === 'go' || id === 'again') return this._run.phase !== 'idle';
    return false;
  }

  getControlValue(id) { return id === 'cut' ? this._run.cut : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'cut') {
      this._run.reset(value);
      this._verdictAt = -1;
      this._found = -1;
    } else if (id === 'go') {
      this._run.start();
    } else if (id === 'again') {
      this._run.reset(this._run.cut);
      this._verdictAt = -1;
      this._found = -1;
    } else if (id === 'race') {
      this._race.start();
      this._shownSec = -1;
    } else if (id === 'plant' || id === 'bare') {
      this._plant = id === 'plant';
      this.mode = id;
      this._race.reset();
      this._shownSec = -1;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._run.busy || this._race.busy) return;
    if (this.stage === S_LENS || this.stage === S_SETUP) return;
    if (ROOM_STAGES.has(this.stage)) {
      if (p.y > ROOM.l.y && p.y < ROOM.l.y + ROOM.l.h) { this._race.start(); this._shownSec = -1; }
      return;
    }
    // tap the message on the bench to export it and read it
    if (p.y > CARD_B.y - 8 && p.y < CARD_B.y + CARD_B.h + 8) {
      this._run.start();
      this.requestUiUpdate?.();
    }
  }

  // -- run --------------------------------------------------------------------

  update(d) {
    const ended = this._run.step(d);
    if (ended === 'done' && this._verdictAt < 0) {
      this._verdictAt = this.age;
      if (this._run.wrongAt >= 0 && this._found < 0) {
        this._found = this.age;
        this.celebrate(CARD_C.x + CARD_C.w / 2, CARD_C.y + 120, 30);
      }
    }
    if (this._race.step(d) === 'bact' && this._found < 0) {
      this._found = this.age;
      this.celebrate(ROOM.l.x + ROOM.l.w / 2, ROOM.l.y + 110, 30);
    }
  }

  busy() { return this._run.busy || this._race.busy; }

  // -- draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LENS) {               // the Lens card covers the bench
      if (this.beatCount === 4) drawLensCard(ctx, c, { age: this.age, t, dim: true, rows: this.lensRows(c) });
      return;
    }
    if (ROOM_STAGES.has(this.stage)) { this._drawRooms(ctx, c, t); return; }
    if (this.stage === S_SETUP) { this._drawSetup(ctx, c, t); return; }
    this._drawBench(ctx, c, t);
    drawShelf(ctx, c, 10, W - 10, SHELF_Y);
  }

  /** The three-card bench: the fresh copy, the exported message, the ribosome. */
  _drawBench(ctx, c, t) {
    const r = this._run;
    const cutting = r.phase === 'splice' || r.phase === 'export';
    const open = r.phase === 'splice' ? Math.min(1, r.t / (SPLICE_S * 0.7))
      : r.phase === 'idle' ? 0 : 1;
    const shown = r.phase === 'read' || r.done ? r.beadsShown : 0;
    const out = r.phase === 'export' || r.phase === 'read' || r.done;

    // --- card A: the fresh copy, with the machine working the join
    drawCard(ctx, c, CARD_A.x, CARD_A.y, CARD_A.w, CARD_A.h);
    pill(ctx, c, 'the fresh copy', CARD_A.x + 16, CARD_A.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, `intron: ${GENE.intron.length} letters`, CARD_A.x + CARD_A.w - 16, CARD_A.y + 20,
      { bg: c.s3, size: 14, align: 'right' });
    const work = cutting ? 0.55 + 0.45 * Math.sin(t * 9) : 0;
    drawPreMrna(ctx, c, { open, t });
    drawMachine(ctx, c, (copyX({}, E1N) + copyX({}, E1N + 1)) / 2, STRIP.y - 30, t,
      { s: 0.62, work, grip: cutting ? 1 : 0 });
    drawCutMark(ctx, c, { cut: r.cut, k: cutting ? 1 : 0.7 });
    const q0 = popAt(this.age, 0.2);
    if (q0) {
      pill(ctx, c, CUTS[r.cut].tag, CARD_A.x + CARD_A.w / 2, CARD_A.y + CARD_A.h - 16,
        { bg: r.cut === 'target' ? c.good : c.bad, size: 14, ...q0 });
    }

    // --- card B: the message the machine is making, and its way out
    drawCard(ctx, c, CARD_B.x, CARD_B.y, CARD_B.w, CARD_B.h);
    pill(ctx, c, 'through the pore', CARD_B.x + 16, CARD_B.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.save();
    ctx.globalAlpha *= out ? 1 : 0.32;
    drawMature(ctx, c, { msg: r.msg, n: r.msg.length, join: out });
    ctx.restore();
    if (r.phase === 'export') {
      arrow(ctx, mix(c.s3, c.bgSurface, 0.2), CARD_B.x + 152, CARD_B.x + 190, CARD_B.y + 20, 4, 1);
      pill(ctx, c, 'export', CARD_B.x + CARD_B.w - 16, CARD_B.y + 20, { bg: c.accent, size: 14, align: 'right' });
    } else if (out) {
      pill(ctx, c, 'a cap, and a tail of As', CARD_B.x + CARD_B.w - 16, CARD_B.y + 20,
        { bg: c.labelMuted, size: 14, align: 'right' });
    } else {
      pill(ctx, c, 'still in the nucleus', CARD_B.x + CARD_B.w - 16, CARD_B.y + 20,
        { bg: c.labelMuted, size: 14, align: 'right' });
    }

    // --- card C: the ribosome reading, and the chain it is making
    drawCard(ctx, c, CARD_C.x, CARD_C.y, CARD_C.w, CARD_C.h);
    pill(ctx, c, 'the ribosome reads in threes', CARD_C.x + 16, CARD_C.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    const nVis = shown > 0 ? Math.min(BENCH.n, shown + 1) : 0;
    for (let i = 0; i < nVis; i++) {
      drawRnaToken(ctx, c, r.msg[i] ?? 'A', BENCH.x0 + i * BENCH.pitch, BENCH.y, BENCH.r, {});
    }
    drawFrameRuler(ctx, c, { n: Math.min(shown, BENCH.n), wrongAt: r.wrongAt, labelX: CARD_C.x + 300, align: 'left' });
    // the chain a right join would have made, ghosted above the one this cut made
    drawChain(ctx, c, {
      beads: TARGET.beads, n: TARGET.beads.length, y: BENCH.ghostY,
      pitch: BENCH.ghostPitch, r: BENCH.ghostR, cx: 196, dim: true,
    });
    pill(ctx, c, 'a right join: 6', 286, BENCH.ghostY - 28, { bg: c.labelMuted, size: 14, align: 'left' });
    drawChain(ctx, c, {
      beads: r.beads, n: shown, wrongAt: r.wrongAt, stopAt: r.stopAt, showStop: r.done,
    });
    if (nVis > 0) {
      const ribX = BENCH.x0 + Math.min(BENCH.n - 1, shown) * BENCH.pitch + BENCH.pitch * 0.5;
      const readU = r.phase === 'read' && !r.done ? (r.t % CODON_S) / CODON_S : 0;
      drawRibo(ctx, c, ribX, BENCH.y, t, { s: 0.7, work: readU });
    }
    this._drawVerdict(ctx, c, t);
  }

  /** The running caption and the resolve chips under the bench. */
  _drawVerdict(ctx, c, t) {
    const r = this._run;
    const y = SHELF_Y - 22;
    const lost = r.wrongAt >= 0;
    // the run's record, down the right of the bench
    // the record holds still: a count that changed every frame would read as a
    // different word in the same place
    const log = [
      { k: 'frame', v: r.done ? (lost ? 'lost' : 'kept') : 'reading', col: lost ? c.warning : c.good },
      { k: 'chain', v: r.done ? `${r.beadsShown} of ${TARGET.beads.length}` : '-', col: c.labelMuted },
      { k: 'stop', v: r.done ? `${r.stop}, codon ${r.stopAt + 1}` : 'not yet', col: c.labelMuted },
    ];
    log.forEach((row, i) => {
      const ry = CARD_C.y + 50 + i * 36;
      pill(ctx, c, row.k, CARD_C.x + CARD_C.w - 224, ry, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, row.v, CARD_C.x + CARD_C.w - 16, ry, { bg: row.col, size: 14, align: 'right' });
    });
    if (r.done) {
      const q2 = this._verdictAt >= 0 ? popAt(this.age, this._verdictAt + 0.28) : null;
      if (q2) {
        pill(ctx, c, lost ? `${r.beads.length} of ${TARGET.beads.length} beads: frame lost` : `all ${r.beads.length} beads: frame kept`,
          CARD_C.x + CARD_C.w / 2, y, { bg: lost ? c.warning : c.good, size: 15, ...q2 });
      }
      return;
    }
    if (r.phase === 'idle') {
      pill(ctx, c, 'export it, then run the ribosome', CARD_C.x + CARD_C.w / 2, y,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const txt = r.phase === 'splice' ? 'the machine works the join'
        : r.phase === 'export' ? 'the message leaves the nucleus'
          : `codon ${Math.min(r.shown + 1, r.codons.length)} of ${r.codons.length}`;
      pill(ctx, c, txt, CARD_C.x + CARD_C.w / 2, y, { bg: c.accent, size: 15 });
    }
  }

  /** The two rooms and the two clocks: observe beat 3, and the what-if's run. */
  _drawRooms(ctx, c, t) {
    const race = this._race;
    const whatIf = this.stage === S_RUN || this.stage === S_NAILS;

    // --- the bacterium: no envelope, DNA on spools, ribosomes on the copy
    drawCard(ctx, c, ROOM.l.x, ROOM.l.y, ROOM.l.w, ROOM.l.h);
    pill(ctx, c, 'a bacterium', ROOM.l.x + 16, IN_ROOM.titleY, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'no nucleus', ROOM.l.x + ROOM.l.w - 16, IN_ROOM.titleY, { bg: c.accent, size: 14, align: 'right' });
    drawBacterium(ctx, c, ROOM.l.x + ROOM.l.w / 2, IN_ROOM.cellY, 112, 50, t);
    const nB = race.on ? Math.min(11, 2 + Math.floor(race.t / 0.15)) : 2;
    for (let i = 0; i < nB; i++) {
      drawRnaToken(ctx, c, GENE.exon1[i] ?? 'A', ROOM.l.x + 46 + i * 21, IN_ROOM.copyY, 7, {});
    }
    if (race.on) {
      const nRib = Math.min(3, 1 + Math.floor(race.t / 0.5));
      for (let k = 0; k < nRib; k++) {
        const rx = ROOM.l.x + 46 + (nB - 1 - k * 3) * 21;
        drawRibo(ctx, c, rx, IN_ROOM.copyY - 26, t + k, { s: 0.28, work: 0.6 });
      }
      drawCopyist(ctx, c, ROOM.l.x + 46 + (nB - 1) * 21 + 18, IN_ROOM.copyY - 26, 14, t,
        { working: 1, col: c.s5 });
    }
    if (race.bactAt >= 0) {
      drawProtein(ctx, c, ROOM.l.x + ROOM.l.w - 58, IN_ROOM.cellY, 18, t, { col: c.good });
      pill(ctx, c, 'first protein', ROOM.l.x + ROOM.l.w / 2, IN_ROOM.chipY, { bg: c.good, size: 14 });
    } else {
      pill(ctx, c, BACT_STEPS[race.bactStep()].tag, ROOM.l.x + ROOM.l.w / 2, IN_ROOM.chipY, { bg: c.s3, size: 14 });
    }

    // --- the plant cell: a nucleus, and everything that happens inside it
    drawCard(ctx, c, ROOM.r.x, ROOM.r.y, ROOM.r.w, ROOM.r.h);
    pill(ctx, c, 'a plant cell', ROOM.r.x + 16, IN_ROOM.titleY, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, this._plant ? 'a nucleus' : 'nucleus: OFF', ROOM.r.x + ROOM.r.w - 16, IN_ROOM.titleY,
      { bg: this._plant ? c.s5 : c.accent, size: 14, align: 'right' });
    const pcx = ROOM.r.x + ROOM.r.w / 2;
    if (this._plant) {
      drawPlantCell(ctx, c, pcx, IN_ROOM.cellY + 6, 92, t);
      for (let i = 0; i < 5; i++) {
        drawRnaToken(ctx, c, GENE.exon1[i] ?? 'A', pcx - 38 + i * 19, IN_ROOM.cellY + 12, 6, {});
      }
      if (race.on && race.plantStep() >= PLANT_SPLICE_IX) {
        drawMachine(ctx, c, pcx, IN_ROOM.cellY - 26, t, { s: 0.4, work: 0.7, grip: 1 });
      }
      // the spliced message on its way out through the pore
      for (let i = 0; i < 5; i++) {
        drawRnaToken(ctx, c, GENE.exon2[i] ?? 'A', pcx - 84 + i * 19, IN_ROOM.copyY, 6, {});
      }
      drawRibo(ctx, c, pcx + 30, IN_ROOM.copyY, t,
        { s: 0.3, work: race.plantStep() >= PLANT_EXPORT_IX ? 0.6 : 0.1 });
      pill(ctx, c, 'through the pore', ROOM.r.x + 20, IN_ROOM.copyY - 24, { bg: c.s3, size: 14, align: 'left' });
      if (race.plantAt >= 0) {
        drawProtein(ctx, c, pcx + 70, IN_ROOM.cellY + 40, 15, t, { col: c.good });
        pill(ctx, c, 'first protein', ROOM.r.x + ROOM.r.w / 2, IN_ROOM.chipY, { bg: c.good, size: 14 });
      } else {
        pill(ctx, c, PLANT_STEPS[race.plantStep()].tag, ROOM.r.x + ROOM.r.w / 2, IN_ROOM.chipY,
          { bg: c.s5, size: 14 });
      }
    } else {
      drawBacterium(ctx, c, pcx, IN_ROOM.cellY, 112, 50, t);
      pill(ctx, c, 'nothing to edit in here', pcx, IN_ROOM.copyY - 6, { bg: c.accent, size: 15 });
      pill(ctx, c, 'no splicing, no cap, no tail', ROOM.r.x + ROOM.r.w / 2, IN_ROOM.chipY, { bg: c.s3, size: 14 });
    }

    if (whatIf) { this._drawCutCard(ctx, c, t); this._drawCompare(ctx, c, t); }
    else { this._drawClock(ctx, c, t, ROOM.cl, 'the bacterium', 'bact', c.s3);
           this._drawClock(ctx, c, t, ROOM.cr, this._plant ? 'the plant cell' : 'no nucleus, no wall', 'plant', c.s5); }
    this._drawRaceChips(ctx, c, t);
    drawShelf(ctx, c, 10, W - 10, ROOM_CHIPS + 30);
  }

  /** The what-if's run: the chain the chosen cut makes, on a card of its own. */
  _drawCutCard(ctx, c, t) {
    const r = this._run;
    const box = CUT_BOX;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, 'the cut', box.x + 16, box.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, CUTS[r.cut].tag, box.x + box.w - 16, box.y + 20,
      { bg: r.cut === 'target' ? c.good : c.bad, size: 14, align: 'right' });
    const shown = r.phase === 'read' || r.done ? r.beadsShown : 0;
    drawChain(ctx, c, {
      beads: r.beads, n: shown, wrongAt: r.wrongAt, stopAt: r.stopAt, showStop: r.done,
      cx: box.x + box.w / 2, y: box.y + 68, pitch: 40, r: 15,
    });
    if (r.done) {
      const q = this.stage === S_NAILS
        ? { scale: 1, alpha: 1 }
        : (this._verdictAt >= 0 ? popAt(this.age, this._verdictAt + 0.1) : null);
      if (q) {
        pill(ctx, c, `${r.beads.length} of ${TARGET.beads.length} beads`, box.x + box.w / 2, box.y + 104,
          { bg: r.wrongAt >= 0 ? c.warning : c.good, size: 14, ...q });
      }
    } else {
      pill(ctx, c, r.phase === 'idle' ? 'export, then read' : 'reading', box.x + box.w / 2, box.y + 104,
        { bg: c.accent, size: 14, scale: r.phase === 'idle' ? 1 + 0.05 * Math.sin(t * 5) : 1 });
    }
  }

  /** The what-if's comparison: the two cells' clocks, one card, side by side. */
  _drawCompare(ctx, c, t) {
    const box = COMPARE_BOX;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, 'time to the first protein', box.x + 16, box.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    const race = this._race;
    const rows = [
      { name: 'bacterium', full: BACT_S, end: race.bactAt, col: c.s3 },
      { name: this._plant ? 'plant cell' : 'no wall', full: PLANT_S, end: race.plantAt, col: c.s5 },
    ];
    const bx = box.x + 20;
    const bw = box.w - 40;
    rows.forEach((row, i) => {
      const y = box.y + 44 + i * 44;
      const u = row.end >= 0 ? 1 : race.on ? Math.min(1, race.t / row.full) : 0;
      pill(ctx, c, row.name, bx, y, { bg: c.labelMuted, size: 14, align: 'left' });
      const secs = row.end >= 0 ? Math.round(row.full * TIME_SCALE)
        : race.on ? Math.round(Math.min(race.t, row.full) * TIME_SCALE) : 0;
      pill(ctx, c, `${secs} s`, bx + bw, y, { bg: row.end >= 0 ? c.good : c.labelMuted, size: 14, align: 'right' });
      rr(ctx, bx, y + 18, bw, 12, 6);
      ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.5);
      ctx.fill();
      if (u > 0) {
        rr(ctx, bx, y + 18, Math.max(10, bw * u), 12, 6);
        ctx.fillStyle = row.end >= 0 ? c.good : row.col;
        ctx.fill();
      }
    });
    void t;
  }

  /** One cell's clock card: a bar that fills, and the cell seconds it reaches. */
  _drawClock(ctx, c, t, box, name, who, col) {
    const race = this._race;
    const full = who === 'bact' ? BACT_S : PLANT_S;
    const end = who === 'bact' ? race.bactAt : race.plantAt;
    const u = end >= 0 ? 1 : race.on ? Math.min(1, race.t / full) : 0;
    const bx = box.x + 16;
    const bw = box.w - 32;
    pill(ctx, c, name, bx, box.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    drawClockIcon(ctx, c, box.x + box.w - 20, box.y + 20, race.on ? t : 0);
    rr(ctx, bx, box.y + 42, bw, 14, 7);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.5);
    ctx.fill();
    if (u > 0) {
      rr(ctx, bx, box.y + 42, Math.max(12, bw * u), 14, 7);
      ctx.fillStyle = end >= 0 ? c.good : col;
      ctx.fill();
    }
    // the reading, held: it moves in whole seconds, never every frame, and it
    // is pinned to the cell's own time the moment that cell is finished
    const secs = Math.round((end >= 0 ? full : Math.min(race.t, full)) * TIME_SCALE);
    if (this._shownSec !== secs) this._shownSec = secs;
    if (end >= 0) {
      pill(ctx, c, 'first protein', bx, box.y + 78, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, `${this._shownSec} s`, bx + bw, box.y + 78, { bg: c.good, size: 15, align: 'right' });
    } else {
      pill(ctx, c, 'counting', bx, box.y + 78, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, `${this._shownSec} s`, bx + bw, box.y + 78, { bg: c.labelMuted, size: 14, align: 'right' });
    }
    void secs;
  }

  /** The chip row under the rooms: the discovery, the next thing to do, or the nails. */
  _drawRaceChips(ctx, c, t) {
    const race = this._race;
    if (this.stage === S_NAILS) {
      const a = popAt(this.age, 0.15);
      if (a) pill(ctx, c, 'one letter off: frame lost', 200, ROOM_CHIPS, { bg: c.warning, size: 14, ...a });
      const b = popAt(this.age, 0.5);
      if (b) pill(ctx, c, 'a nucleus costs time, buys the edit', 520, ROOM_CHIPS, { bg: c.good, size: 14, ...b });
      return;
    }
    if (race.bactAt >= 0) {
      const q = this._found >= 0 ? popAt(this.age, this._found + 0.15) : null;
      if (q) {
        pill(ctx, c, `bacterium first: ${BACT_MIN} min, not ${PLANT_MIN}`, W / 2, ROOM_CHIPS,
          { bg: c.good, size: 15, ...q });
      }
    } else if (!race.on) {
      pill(ctx, c, 'start the copyist on a gene', W / 2, ROOM_CHIPS,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, `cell clock: ${TIME_SCALE}x`, W / 2, ROOM_CHIPS, { bg: c.labelMuted, size: 14 });
    }
  }

  /** The what-if's setup beat: Kabir, the two claims, and the question. */
  _drawSetup(ctx, c, t) {
    drawCard(ctx, c, CARD_A.x, CARD_A.y, CARD_A.w, CARD_A.h);
    pill(ctx, c, 'the editor', CARD_A.x + 16, CARD_A.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, `intron: ${GENE.intron.length} letters`, CARD_A.x + CARD_A.w - 16, CARD_A.y + 20,
      { bg: c.s3, size: 14, align: 'right' });
    drawPreMrna(ctx, c, { t, open: 0 });
    drawCutMark(ctx, c, { cut: 'early' });
    pill(ctx, c, 'one letter early', CARD_A.x + CARD_A.w / 2, CARD_A.y + CARD_A.h - 14, { bg: c.bad, size: 14 });
    drawKabir(ctx, c, 116, 396, 1.05, 'oops', t);
    pill(ctx, c, 'Faster without a nucleus.', 468, 300, { bg: c.s1, size: 15 });
    pill(ctx, c, 'Faster, and no chance to edit.', 468, 334, { bg: c.s2, size: 15 });
    pill(ctx, c, 'Two ways to be a cell.', 468, 368, { bg: c.s3, size: 15 });
    const q = popAt(this.age, 0.4);
    if (q) {
      pill(ctx, c, 'predict: one letter early, what does the ribosome make?', W / 2, 422,
        { bg: c.accent, size: 15, ...q });
    }
    // the slide asks both halves of the prediction, so the bench asks both
    const q2 = popAt(this.age, 0.75);
    if (q2) {
      pill(ctx, c, 'and in the bacterium: how much sooner is the protein made?', W / 2, 456,
        { bg: c.accent, size: 14, ...q2 });
    }
    drawShelf(ctx, c, 10, W - 10, SHELF_Y);
  }

}
