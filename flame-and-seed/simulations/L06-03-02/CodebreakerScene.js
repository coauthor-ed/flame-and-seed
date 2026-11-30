/**
 * CodebreakerScene - blk-l06-03-02-s02 (observe). Nirenberg's cell-free test
 * tube. Build a made-to-order message on Khorana's synthesiser, run it, watch
 * the beads of the chain land on the record board one codon at a time, and
 * write what each codon named into the table.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Lens   - the Lens card: a real cell-free system, the message drawn as you
 *              build it, the chain read bead by bead, which 1961 never had to do.
 *   1 U      - UUUUUUUUU. Run it. One bead, three times over. Which bead is UUU?
 *   2 ACG    - AAAAAAAAA, then CCC, then GGG: three more codons named.
 *   3 Pair   - UCUCUCUCU. Two beads, alternating. Assign both, in the order
 *              you can defend: one experiment cannot say which is which.
 *   4 Tri    - UUCUUCUUC read from three starting points: three chains, three
 *              codons at once. The open question from the pair gets settled.
 *   5 Play   - empty the table and fill in as much of it as you can.
 *
 * Canvas: the strip scrolling, the bead flying from the P site to the board and
 * the ribosome's face following the codon are the model; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, W } from '../shared/StoryKit.js';
import {
  Reader, MESSAGES, LAY, setBoardRows, setTableCells, drawBench, drawTube, drawSoup, drawSynth,
  drawRibosome, drawMrna, drawCodonChip, drawFrameKey, drawRecord, drawRecordRows, drawTable,
  hitCell, hitBead, synthKeys,
  beadOfCodon, slotPos, chainBead, drawKabir,
} from './CodebreakerKit.js';

const S_LENS = 0, S_U = 1, S_ACG = 2, S_PAIR = 3, S_TRI = 4, S_PLAY = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_U, dwellMs: null }],
  [{ idx: S_ACG, dwellMs: null }],
  [{ idx: S_PAIR, dwellMs: null }],
  [{ idx: S_TRI, dwellMs: null }],
  [{ idx: S_PLAY, dwellMs: null }],
];

/** What each beat asks for: the message it opens with, the table it shows, and
 *  the cells that beat can fill from the evidence on screen. */
const STAGES = {
  [S_U]: { unit: 'U', cells: ['UUU'], seeded: [], target: ['UUU'] },
  [S_ACG]: { unit: 'A', cells: ['UUU', 'AAA', 'CCC', 'GGG'], seeded: ['UUU'], target: ['AAA', 'CCC', 'GGG'] },
  [S_PAIR]: {
    unit: 'UC', cells: ['UUU', 'AAA', 'CCC', 'GGG', 'UCU', 'CUC'],
    seeded: ['UUU', 'AAA', 'CCC', 'GGG'], target: ['UCU', 'CUC'],
  },
  [S_TRI]: {
    unit: 'UUC', cells: ['UUU', 'AAA', 'CCC', 'GGG', 'UCU', 'CUC', 'UUC', 'CUU'],
    seeded: ['UUU', 'AAA', 'CCC', 'GGG'], target: ['UUC', 'UCU', 'CUU'],
  },
  [S_PLAY]: {
    unit: 'UUC', cells: ['UUU', 'AAA', 'CCC', 'GGG', 'UCU', 'CUC', 'UUC', 'CUU'],
    seeded: ['UUU', 'AAA', 'CCC', 'GGG'], target: [],
  },
};

const MAX_CELLS = 8;
const HINT = { x: 118, y: 206 };

export class CodebreakerScene extends StoryScene {
  static CONTINUOUS = false;   // a run and a landing bead: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A cell-free test tube with a ribosome on a strip of synthetic messenger RNA, and a machine beside it that ' +
    'builds the message four letters at a time. Build a message of one letter, run it, and the chain that comes ' +
    'out is a single bead repeated, so that three-letter word names that bead. A repeating pair of two letters ' +
    'gives a chain of two beads alternating, so two words are named, but this one experiment cannot say which is ' +
    'which. A repeating triplet read from three starting points gives three chains of one bead each, so three ' +
    'words are named at once and the open question from the pair is settled. Every answer goes into a codon table ' +
    'on the bench.';

  static CONTROLS = [
    {
      type: 'select', id: 'message', label: 'Message:',
      options: MESSAGES.map((m) => ({ value: m.unit, label: m.label })),
    },
    { type: 'button', id: 'run', label: 'Run the tube' },
    { type: 'button', id: 'clear', label: 'Empty the table' },
  ];

  constructor(container, config) {
    super(container, config);
    this._reader = new Reader();
    this._cells = [];
    this._known = {};            // what the learner has written, kept across beats
    this._pick = null;           // { bead } or { codon }
    this._note = null;           // { text, col, t } after an assignment
    this._found = -1;            // age of the celebration for this beat
  }

  lensRows() {
    const c = this.colors;
    return [
      {
        icon: (g, x, y) => {
          miniRR(g, x - 9, y - 13, 18, 26, 5);
          g.fillStyle = mix(c.glass, c.bgSurface, 0.3);
          g.fill();
          miniRR(g, x - 6, y - 4, 12, 15, 3);
          g.fillStyle = mix(c.water, c.bgSurface, 0.35);
          g.fill();
        },
        text: 'a real cell-free system',
        sub: 'the machinery, no cell around it',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fillStyle = c.bgDeep; g.fill();
          g.beginPath();
          g.moveTo(x, y - 14); g.lineTo(x, y - 6);
          g.strokeStyle = c.s2; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
        },
        text: 'every chain read bead by bead',
        sub: 'the 1961 tube did not need to',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x - 3, y - 4, 3, 0, Math.PI * 2); g.fillStyle = c.bgDeep; g.fill();
        },
        text: 'amino acids drawn as beads',
        sub: 'the same beads as IV.5',
      },
    ];
  }

  // -- Beats -----------------------------------------------------------------------

  enter(stage) {
    const cfg = STAGES[stage];
    this._pick = null;
    this._note = null;
    this._found = -1;
    this._cells = cfg
      ? cfg.cells.map((codon) => ({
        codon,
        bead: this._known[codon] ?? (cfg.seeded.includes(codon) ? beadOfCodon(codon) : null),
      }))
      : [];
    this._reader.reset(cfg ? cfg.unit : 'U');
    setBoardRows(this._reader.frames);
    setTableCells(Math.max(1, this._cells.length));
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden() {
    return this.stage === S_LENS;
  }

  isControlDisabled(id) {
    if (id === 'run') return this._reader.busy();
    if (id === 'clear') return this._reader.busy() || !this._cells.some((c0) => c0.bead);
    return false;
  }

  getControlValue(id) {
    return id === 'message' ? this._reader.unit : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'message') this._setUnit(value);
    else if (id === 'run') this._run();
    else if (id === 'clear') this._clear();
    this.requestUiUpdate?.();
  }

  _setUnit(unit) {
    if (!MESSAGES.some((m) => m.unit === unit)) return;
    this._reader.reset(unit);
    setBoardRows(this._reader.frames);
    setTableCells(Math.max(1, this._cells.length));
    this._pick = null;
    this._note = null;
  }

  _run() {
    if (this._reader.run()) {
      this._pick = null;
      this._note = null;
    }
  }

  _clear() {
    for (const cell of this._cells) {
      cell.bead = null;
      delete this._known[cell.codon];
    }
    this._pick = null;
    this._note = null;
    this._found = -1;
  }

  /** A letter key: the first tap makes a message of one letter, then of two, then of three. */
  _tapKey(letter) {
    const cur = this._reader.unit;
    const next = cur.length >= 3 || cur[cur.length - 1] === letter ? letter : cur + letter;
    this._setUnit(next);
  }

  /** Write a bead against a codon. False when the table is full. */
  _assign(codon, bead) {
    const c = this.colors;
    let cell = this._cells.find((c0) => c0.codon === codon);
    if (!cell) {
      if (this._cells.length >= MAX_CELLS) return false;
      cell = { codon, bead: null };
      this._cells.push(cell);
      setTableCells(this._cells.length);
    }
    const was = cell.bead;
    cell.bead = bead;
    this._known[codon] = bead;
    this._note = {
      text: was && was !== bead ? `${codon}: ${was}, now ${bead}` : `${codon} = ${bead}`,
      col: !was || was === bead ? c.good : c.warning,
      t: 0,
    };
    return true;
  }

  // -- Pointer --------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._reader.busy()) return;
    for (const k of synthKeys()) {
      if (p.x >= k.x && p.x <= k.x + k.w && p.y >= k.y && p.y <= k.y + k.h) {
        this._tapKey(k.letter);
        this.requestUiUpdate?.();
        return;
      }
    }
    const bead = hitBead(this._reader.rows, p);
    if (bead) {
      if (this._pick && this._pick.codon) this._write(this._pick.codon, bead.bead);
      else this._pick = { bead: bead.bead };
      this.requestUiUpdate?.();
      return;
    }
    const k = hitCell(this._cells, p);
    if (k >= 0) {
      const cell = this._cells[k];
      if (this._pick && this._pick.bead) this._write(cell.codon, this._pick.bead);
      else this._pick = { codon: cell.codon };
      this.requestUiUpdate?.();
      return;
    }
    const t = LAY.tube;
    if (p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h) this._run();
  }

  _write(codon, bead) {
    if (this._assign(codon, bead)) this._checkFound();
    this._pick = null;
    this.requestUiUpdate?.();
  }

  /** The beat's own codons: the moment every one of them is answered is the win. */
  _checkFound() {
    const cfg = STAGES[this.stage];
    if (this._found >= 0) return;
    const want = cfg ? cfg.target : [];
    if (want.length) {
      const done = want.every((codon) => {
        const cell = this._cells.find((c0) => c0.codon === codon);
        return !!(cell && cell.bead);
      });
      if (done) {
        this._found = 0;
        const p = slotPos(0, 0);
        this.celebrate(p.x + 40, p.y, 26);
        return;
      }
    }
    if (this.stage === S_PLAY && this._filled() === MAX_CELLS) {
      this._found = 0;
      this.celebrate(W / 2, 400, 32);
    }
  }

  _filled() {
    return this._cells.filter((c0) => c0.bead).length;
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    if (this._reader.step(d)) this.requestUiUpdate?.();
    if (this._note && this._note.t < 2.2) this._note.t += d;
    if (this._found >= 0 && this._found < 1.6) this._found += d;
  }

  busy() {
    return this._reader.busy()
      || !!(this._note && this._note.t < 2.2)
      || (this._found >= 0 && this._found < 1.6);
  }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    const r = this._reader;
    drawBench(ctx, c);
    drawTube(ctx, c, { t });
    drawSoup(ctx, c, { t });
    drawMrna(ctx, c, {
      msg: r.msg,
      offset: r.offset,
      current: r.currentCodon(),
    });
    drawRibosome(ctx, c, { t, reading: r.busy(), docking: !!r.docked() });
    drawCodonChip(ctx, c, r.currentCodon());
    drawRecord(ctx, c, {
      empty: r.rows.every((row) => !row.codons.length) ? 'nothing read yet' : null,
    });
    drawRecordRows(ctx, c, r.rows, { pick: this._pick?.bead ?? null, t });
    if (r.frames > 1) drawFrameKey(ctx, c, r.msg, { t });
    drawSynth(ctx, c, { unit: r.unit, live: this.stage !== S_LENS });
    drawTable(ctx, c, this._cells, {
      tally: `${this._filled()} of ${this._cells.length} named`,
      tallyCol: this._filled() === this._cells.length ? c.good : c.labelMuted,
      hot: this._pick?.codon ?? null,
    });
    const fly = r.docked();
    if (fly) chainBead(ctx, c, fly.bead, fly.x, fly.y, fly.r, { glow: fly.docked });
    this._chips(ctx, c, t);
  }

  _chips(ctx, c, t) {
    const r = this._reader;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    pill(ctx, c, `message: ${r.msg}`, 24, LAY.chipsY, { bg: c.labelMuted, size: 15, align: 'left' });
    if (this.stage === S_LENS) return;
    // Nirenberg, watching his own tube
    drawKabir(ctx, c, 630, 138, 0.62, this._mood(), t);
    pill(ctx, c, 'Nirenberg, 1961', W - 24, LAY.chipsY, { bg: c.labelMuted, size: 14, align: 'right' });
    const waiting = !r.busy() && r.rows.every((row) => !row.codons.length);
    const unassigned = !r.busy() && r.rows.some((row) => row.beads.some((b) => b && !this._isNamed(b)));
    if (waiting) {
      pill(ctx, c, 'run the tube', HINT.x, HINT.y, { bg: c.accent, size: 16, scale: pulse });
    } else if (unassigned) {
      pill(ctx, c, 'name each bead', HINT.x, HINT.y, { bg: c.accent, size: 16, scale: pulse });
    } else if (this._found >= 0) {
      const q = popAt(this._found, 0);
      pill(ctx, c, this.stage === S_PLAY ? 'the table is full' : 'message named',
        HINT.x, HINT.y, { bg: c.good, size: 16, ...(q || {}) });
    }
    if (this._note && this._note.t < 2.2) {
      const fade = this._note.t > 1.4 ? Math.max(0, 1 - (this._note.t - 1.4) / 0.8) : 1;
      const q = popAt(this._note.t, 0);
      pill(ctx, c, this._note.text, 330, LAY.chipsY, {
        bg: this._note.col, size: 15, ...(q || {}), alpha: (q?.alpha ?? 1) * fade,
      });
    }
  }

  /** How Kabir looks at this moment: thinking while a question is open, proud
   *  once the message is named, startled when the table is full. */
  _mood() {
    if (this._found >= 0) return 'proud';
    if (this.stage === S_PAIR) return 'think';
    if (this._filled() >= this._cells.length) return 'oops';
    return 'think';
  }

  /** Has this bead already been written under some codon of the table? */
  _isNamed(bead) {
    return this._cells.some((c0) => c0.bead === bead);
  }
}

function miniRR(g, x, y, w, h, r) {
  g.beginPath();
  if (typeof g.roundRect === 'function') g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
}
