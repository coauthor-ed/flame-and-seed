/**
 * SpliceEditorScene-alt - blk-l06-05-03-s02 (observe). One gene of five exons on
 * the tape. Tap exons to skip them, splice, and watch the message go out through
 * the pore and fold in the fold-it bench; every different set of kept exons is one
 * more protein from the same gene, and the count is the point of the lesson.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - five exons stand in for a real gene; the fold is IV.5's flat grid;
 *               the jobs are the sim's own.
 *   1 All five- the whole copy is kept. Splice, export, fold, and read the job.
 *   2 Skip 3  - exon three out. Splice again and compare the fold and the job.
 *   3 Skip 2  - exon two out, then only one, four and five. The learner does it.
 *   4 Count   - how many different working proteins one gene has given so far.
 *
 * Canvas: the machine travels the tape, the message flies out through the pore and
 * the chain folds bead by bead into the tank, so the splice has to move. Labels
 * are chips and short readings only; the why stays in the slide's markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { rr, mix, alpha, pill } from '../shared/StoryKit.js';
import {
  MACHINE, PORE, TANK, CORNER, EXONS, KEEP_ALL,
  SpliceRun, Record, drawBench, drawTankBench, drawCopy, drawMachine, drawPore,
  drawMessageCard, drawRibbonEmpty, drawRibbon, drawExport, drawFlight, drawFold,
  drawJobBox, drawRecord, exonBox, keyOf, proteinOf, tankCentre,
} from './SpliceEditorKit.js';

const S_LENS = 0, S_ALL = 1, S_SKIP3 = 2, S_SKIP2 = 3, S_COUNT = 4;
/** Exons the editor will not let go of: a message cannot start without the first one. */
const HELD = [1];
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ALL, dwellMs: null }],
  [{ idx: S_SKIP3, dwellMs: null }],
  [{ idx: S_SKIP2, dwellMs: null }],
  [{ idx: S_COUNT, dwellMs: null }],
];

/** The subset each beat sets up, and what that beat asks for. */
const STEP = {
  [S_ALL]: { keep: KEEP_ALL, ask: 'keep all five', hint: 'splice all five' },
  [S_SKIP3]: { keep: [1, 2, 4, 5], ask: 'skip exon 3', hint: 'splice it again' },
  [S_SKIP2]: { keep: [1, 3, 4, 5], ask: 'skip exon 2', hint: 'then only 1 4 5' },
  [S_COUNT]: { keep: [1, 4, 5], ask: 'only 1 4 5', hint: 'count them' },
};

export class SpliceEditorSceneAlt extends StoryScene {
  static CONTINUOUS = false;          // comes to rest between runs: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'One gene, written as five exons of three beads each. Tap an exon to skip it, then press Splice: the machine ' +
    'cuts out the introns and the skipped exons, joins the ones it kept, sends the message out through the pore, ' +
    'and the chain folds in a grid of water. All five exons give a protein that sits in a membrane. Skipping exon ' +
    'three gives one that binds a partner instead. Keeping only one, four and five gives another, and one that ' +
    'floats free. Every different set of kept exons is one more protein from the same gene, and the card on the ' +
    'right counts them. The first exon is always kept: a message that starts at exon two has lost its start sign.';

  static CONTROLS = [
    { type: 'button', id: 'splice', label: 'Splice it' },
    { type: 'button', id: 'again', label: 'Splice again' },
    { type: 'button', id: 'all', label: 'Keep all five' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new SpliceRun();
    this._rec = new Record();
    this._keep = KEEP_ALL.slice();
    this._folded = null;             // the protein sitting in the tank right now
    this._countAge = -1;             // seconds since the count last moved
    this._cheered = false;
    this._hot = null;                // the exon under the finger
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 3; i++) {
            rr(g, x - 24 + i * 17, y - 9, 13, 18, 3);
            g.fillStyle = mix(c.bgDeep, c.s3, 0.5);
            g.fill();
          }
          g.beginPath();
          g.moveTo(x - 10, y);
          g.lineTo(x + 10, y);
          g.strokeStyle = alpha(c.s2, 0.9);
          g.lineWidth = 2.5;
          g.stroke();
        },
        text: 'the gene has five exons', sub: 'a human gene has eight or nine introns',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 19, y - 12, 38, 24, 5);
          g.fillStyle = mix(c.bgDeep, c.water, 0.28);
          g.fill();
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.arc(x - 11 + i * 11, y, 4.4, 0, Math.PI * 2);
            g.fillStyle = c.s3;
            g.fill();
          }
        },
        text: 'folded in the fold-it grid', sub: 'a real chain folds in three dimensions',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 20, y - 11, 40, 22, 6);
          g.fillStyle = mix(c.bgDeep, c.s1, 0.35);
          g.fill();
          g.beginPath();
          g.arc(x - 8, y, 4, 0, Math.PI * 2);
          g.arc(x + 8, y, 4, 0, Math.PI * 2);
          g.fillStyle = c.bgDeep;
          g.fill();
        },
        text: 'the jobs are the sim\'s own', sub: 'real proteins have jobs, not by this rule',
      },
    ];
  }

  enter(stage) {
    const step = STEP[stage];
    if (step) this._setKeep(step.keep);
    this._hot = null;
  }

  /** A new choice of exons: the run is dropped, the record is not. */
  _setKeep(keep) {
    this._keep = keep.slice();
    this._run.reset(this._keep);
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._run.busy; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (this._run.busy) return;
    if (id === 'splice' || id === 'again') {
      this._run.start(this._keep);
    } else if (id === 'all') {
      this._setKeep(KEEP_ALL);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._run.busy) return;
    for (let i = 0; i < EXONS.length; i++) {
      const b = exonBox(i);
      if (p.x >= b.x - 10 && p.x <= b.x + b.w + 10 && p.y >= b.y - 12 && p.y <= b.y + b.h + 20) {
        const id = EXONS[i].id;
        const on = this._keep.includes(id);
        // never leave the gene with nothing at all to spell
        if (on && this._keep.length === 1) return;
        // exon one carries the start sign, so a message cannot begin without it
        if (on && HELD.includes(id)) return;
        this._setKeep(on ? this._keep.filter((k) => k !== id) : [...this._keep, id].sort((a, b2) => a - b2));
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  update(d) {
    const ended = this._run.advance(d);
    if (ended === 'done') {
      const protein = proteinOf(this._run.keep);
      const isNew = this._rec.add(this._run.keep);
      this._folded = protein;
      this._countAge = 0;
      if (isNew && this._rec.count === 2 && !this._cheered) {
        this._cheered = true;
        const mid = tankCentre();
        this.celebrate(mid.x, mid.y, 30);
      }
      this.requestUiUpdate?.();
    }
    if (this._countAge >= 0) this._countAge += d;
  }

  busy() { return this._run.busy; }

  /** Where the machine is on the tape, and how hard its pincers are closed. */
  _machine() {
    const p = this._run.phase;
    let k = 0, snap = 0;
    if (this._run.busy) {
      if (p.name === 'cut') {
        k = p.u;
        snap = Math.max(0, 1 - ((p.u * 4) % 1) * 5);
      } else if (p.name === 'join') {
        k = 1;
        snap = Math.max(0, 1 - Math.abs(Math.sin(p.u * Math.PI * 4)) * 1.6);
      } else {
        k = 1;
        snap = 0.35;
      }
    }
    const x = MACHINE.x0 + (MACHINE.x1 - MACHINE.x0) * k;
    return { x, snap, moving: this._run.busy };
  }

  draw(ctx, c, t) {
    drawBench(ctx, c, 506);
    drawTankBench(ctx, c, t);
    drawPore(ctx, c, PORE.x, PORE.y, t, this._run.busy && this._run.phase.name === 'out' ? this._run.phase.u : 0);
    drawCopy(ctx, c, { keep: this._keep, t, hot: this._hot, jump: this._run.jump, locked: HELD });

    const p = this._run.phase;
    const running = this._run.busy;
    const m = this._machine();
    drawMachine(ctx, c, m.x, MACHINE.y, { t, snap: m.snap, moving: m.moving });
    pill(ctx, c, 'the splicing machine', 20, MACHINE.y, { bg: c.s6, size: 14, align: 'left' });

    // the message, and where in the run it is
    drawMessageCard(ctx, c);
    if (running && (p.name === 'cut' || p.name === 'join')) {
      drawRibbonEmpty(ctx, c);
    } else if (running && p.name === 'out') {
      drawExport(ctx, c, this._run.seq, p.u, t);
    } else if (running && p.name === 'fold') {
      drawRibbon(ctx, c, this._run.seq, { alpha: Math.max(0, 1 - p.u * 1.4), t });
      drawFlight(ctx, c, this._run.cells, this._run.seq, p.u, t);
    } else if (this._folded) {
      drawRibbon(ctx, c, this._folded.seq, { t });
    } else {
      drawRibbonEmpty(ctx, c);
    }

    // the fold in the tank: the last one, dimmed, while a new one is on its way
    if (running && p.name === 'fold') {
      pill(ctx, c, 'folding', TANK.x + 20, TANK.y + 16, { bg: c.accent, size: 14, align: 'left' });
    } else if (this._folded) {
      drawFold(ctx, c, this._folded.cells, this._folded.seq, t, { links: !running });
      if (running) pill(ctx, c, `last: ${this._folded.key}`, TANK.x + 18, TANK.y + 16, {
        bg: c.labelMuted, size: 14, align: 'left', alpha: 0.9,
      });
    } else {
      pill(ctx, c, 'nothing folded yet', TANK.x + TANK.cols * TANK.cell / 2, TANK.y + TANK.rows * TANK.cell / 2, {
        bg: c.labelMuted, size: 15,
      });
    }

    // the job, and the tally
    const job = this._folded ? this._folded.job : null;
    drawJobBox(ctx, c, job, this._folded ? this._folded.cells : null, t, {
      age: this._countAge < 0 ? 1 : this._countAge,
      at: 0,
      subset: this._folded ? this._folded.key : null,
    });
    drawRecord(ctx, c, this._rec, { t, countAge: this._countAge, newest: this._folded?.key });

    this._drawCorner(ctx, c, t, p, running);
  }

  /** Top right: the phase of the run, or the hint that asks for the next one. */
  _drawCorner(ctx, c, t, p, running) {
    if (this.stage === S_LENS) return;
    if (running) {
      const name = p.name === 'out' ? 'exporting' : p.name === 'fold' ? 'folding' : p.name;
      pill(ctx, c, name, CORNER.x, CORNER.y, { bg: c.accent, size: 15, align: 'right' });
      return;
    }
    const step = STEP[this.stage] ?? STEP[S_COUNT];
    let text = step.hint, col = c.accent;
    if (this._rec.count === 0) { text = 'tap an exon, then splice'; col = c.accent; }
    else if (this.stage === S_COUNT && this._rec.count < 2) { text = 'try another subset'; col = c.warning; }
    else if (this.stage === S_COUNT) { text = 'one gene, many proteins'; col = c.good; }
    else if (keyOf(this._keep) === keyOf(step.keep)) { text = step.hint; col = c.accent; }
    else { text = 'your own subset: splice it'; col = c.warning; }
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    pill(ctx, c, text, CORNER.x, CORNER.y, { bg: col, size: 15, align: 'right', scale: pulse });
  }
}
