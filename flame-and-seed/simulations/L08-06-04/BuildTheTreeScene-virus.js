/**
 * BuildTheTreeScene (preset: virus) - blk-l08-06-04-s04 (explain). The Prologue's
 * virus card, seen close: a protein coat around a tape. Outside a cell it is a
 * crystal; put it in a cell and its tape is read and four new coats are built,
 * every part borrowed. Then the tree it has no branch on, the Ledger lines it
 * passes and fails, and the open question.
 *
 * Beats (splitSteps() counts 4):
 *   0 Crystal  - outside a cell: no wall, no fire, no coins, no ribosome, no copying. Then it borrows a cell.
 *   1 No branch- three origins, RNA or DNA in one or two strands, filed off the tree.
 *   2 Alive?   - it carries a tape and evolves fast; the Ledger's lines, one way and the other.
 *   3 Nails    - habitat mispredicts, descent predicts, and a virus has no branch.
 *
 * Canvas: the coat travels into the cell, the machines work, the coats come out,
 * and six generations drift apart. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, font, mix, alpha, drawWall, drawShelf, drawCard } from '../shared/StoryKit.js';
import { L, VirusRun, drawVirus, drawCell, drawTape, drawTree, mark } from './TreeKit.js';

const S_CRYSTAL = 0, S_BRANCH = 1, S_ALIVE = 2, S_NAILS = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_CRYSTAL, dwellMs: null }],
  [{ idx: S_BRANCH, dwellMs: null }],
  [{ idx: S_ALIVE, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const CELL = { x: 486, y: 186, r: 78 };
const OUTSIDE = [
  { f: 'a wall of its own', in: 'a wall from the cell' },
  { f: 'a slow fire', in: 'a fire from the cell' },
  { f: 'coins', in: 'coins from the cell' },
  { f: 'a ribosome', in: 'a ribosome from the cell' },
  { f: 'copies itself', in: 'the copying, done by the cell' },
];
const BRANCH_ROWS = [
  { f: 'a branch of its own', v: 'none', hit: false },
  { f: 'one family of tapes', v: 'many origins', hit: false },
  { f: 'the tape it carries', v: 'RNA or DNA', hit: true },
  { f: 'where it copies', v: 'only in a cell', hit: true },
];
const LEDGER_PASS = ['carries a tape', 'evolves, fast'];
const LEDGER_FAIL = ['a wall of its own', 'a slow fire', 'machines of its own'];

const STATE = {
  [S_CRYSTAL]: 'outside a cell',
  [S_BRANCH]: 'on the tree of descent',
  [S_ALIVE]: 'is it alive?',
  [S_NAILS]: 'filed off the tree',
};

/** One chip per phase, at its own x, so no two labels ever share a place. */
const HINT = {
  [S_CRYSTAL]: ['tap the coat, five times', 'now put it in a cell', 'borrowed, every part'],
  [S_BRANCH]: ['tap a virus on the tree', null, 'no branch of its own'],
  [S_ALIVE]: ['run the generations', null, 'the question stays open'],
  [S_NAILS]: [null, null, null],
};

const cardH = (n) => 34 + n * L.rowPitch;

export class BuildTheTreeSceneVirus extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'A virus is a protein coat around a tape. Outside a cell it is an inert particle, and some viruses can even be packed into crystals: no wall of its own, no slow fire, no ' +
    'coins, no ribosome, and it cannot copy itself. Put it inside a cell and the cell reads its tape and builds four ' +
    'new coats, so it reproduces by borrowing every part. On the tree of descent it has no branch of its own: ' +
    'different viruses seem to have arisen many times, their tapes are RNA or DNA in one or two strands, and they are ' +
    'filed off the tree as things that need a cell. It carries a tape and evolves fast, but it has no ' +
    'wall, no slow fire and no machines of its own, so the Ledger has lines it passes and lines it fails, and the ' +
    'question is left open.';

  static CONTROLS = [
    { type: 'select', id: 'tape', label: 'Tape:', options: [
      { value: 'rna', label: 'RNA, one strand' },
      { value: 'dna', label: 'DNA, two strands' },
    ] },
    { type: 'button', id: 'borrow', label: 'Inside a cell: borrow' },
    { type: 'button', id: 'evolve', label: 'Run the generations' },
  ];

  constructor(container, config) {
    super(container, config);
    this._tape = 'rna';
    this._taps = 0;          // the five crosses, one per tap, on beat 0
    this._run = null;        // the borrow sequence
    this._gen = 0;           // generations drawn, on beat 2
    this._genOn = false;
    this._genT = 0;
    this._keys = 0;          // viruses placed on the tree, beat 1
    this._celebrated = -1;
  }

  enter(stage) {
    this._taps = 0;
    this._keys = 0;
    this._celebrated = -1;
    this._gen = 0;
    this._genOn = false;
    this._genT = 0;
    this._run = stage === S_CRYSTAL ? new VirusRun() : null;   // it starts when the learner says so
  }

  _newRun() {
    const r = new VirusRun();
    r.start();
    return r;
  }

  // -- Controls --------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'tape') return this.stage > S_BRANCH;
    if (id === 'borrow') return this.stage > S_BRANCH;
    if (id === 'evolve') return this.stage !== S_ALIVE;
    return true;
  }

  isControlDisabled(id) { return id === 'evolve' ? this._genOn : !!this._run?.busy; }

  getControlValue(id) { return id === 'tape' ? this._tape : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'tape' && (value === 'rna' || value === 'dna')) this._tape = value;
    else if (id === 'borrow') { this._run = this._newRun(); this._celebrated = -1; }
    else if (id === 'evolve') { this._genOn = true; this._genT = 0; this._gen = 0; this._celebrated = -1; }
    this.requestUiUpdate?.();
  }

  // -- Pointer ---------------------------------------------------------------

  pointerUp(p) {
    const st = this.stage;
    if (st === S_CRYSTAL && this._run && !this._run.busy) {
      const dx = p.x - 200, dy = p.y - 190;
      if (dx * dx + dy * dy < 90 * 90) { this._taps = Math.min(OUTSIDE.length, this._taps + 1); return; }
    }
    if (st === S_BRANCH && p.x < 400) this._keys = Math.min(3, this._keys + 1);
  }

  // -- Frame -----------------------------------------------------------------

  update(d) {
    if (this._run && this._run.step(d) === 'done' && this._celebrated < 0) {
      this._celebrated = 0;
      this.celebrate(CELL.x - CELL.r - 40, CELL.y + 96, 26);
    }
    if (this._genOn) {
      this._genT += d;
      this._gen = Math.min(5, Math.floor(this._genT / 0.55));
      if (this._gen >= 5 && this._genT > 3.4) this._genOn = false;
    }
  }

  busy() { return !!this._run?.busy || this._genOn; }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    if (st === S_CRYSTAL) this._drawCrystal(ctx, c, t);
    else if (st === S_BRANCH) this._drawBranch(ctx, c, t);
    else if (st === S_ALIVE) this._drawAlive(ctx, c, t);
    else this._drawNails(ctx, c, t);
    pill(ctx, c, STATE[st], 16, L.stateY, { bg: c.accent, size: 15, align: 'left' });
  }

  _drawCrystal(ctx, c, t) {
    const r = this._run;
    drawShelf(ctx, c, 16, 664, L.worldBot);
    // the cell on the right, waiting
    drawCell(ctx, c, CELL.x, CELL.y, CELL.r, t, { open: r && r.t > 1.0 && r.t < 2.6 ? 1 : 0 });
    pill(ctx, c, 'a cell', CELL.x, L.worldBot - 4, { bg: c.s3, size: 15 });
    const k = r ? r.dockK : 1;
    const vx = 200 + (CELL.x - CELL.r - 46 - 200) * k;
    const vy = 190;
    if (!r || r.t < 2.4) drawVirus(ctx, c, vx, vy, 46 * (r && r.t > 1.2 ? 1 - 0.5 * r.inK : 1), t, { strand: this._tape === 'dna' ? 2 : 1 });
    if (r && r.t >= 2.4) {
      // the tape in the cytoplasm, and the coats being built round it
      drawTape(ctx, c, CELL.x, CELL.y - 6, 84, this._tape === 'dna' ? 2 : 1, t);
      ctx.globalAlpha = Math.max(0, 1 - r.outK);
      for (let i = 0; i < r.made; i++) {
        const a = (i / 4) * Math.PI * 2 + t * 0.6;
        drawVirus(ctx, c, CELL.x + Math.cos(a) * 40, CELL.y + Math.sin(a) * 34, 15, t + i,
          { strand: i % 2 ? 2 : 1, col: mix(c.s4, c.s6, i / 4) });
      }
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < r?.made ?? 0; i++) {
      const out = Math.max(0, Math.min(1, r.outK * 1.5 - i * 0.12));
      const tx = 104 + i * 64, ty = L.worldBot - 26;
      const pore = CELL.x - CELL.r - 4;
      const ox = pore + (tx - pore) * out;
      const oy = CELL.y + (ty - CELL.y) * out;
      drawVirus(ctx, c, ox, oy, 18 + 6 * out, t + i, { strand: i % 2 ? 2 : 1, col: mix(c.s4, c.s6, i / 4) });
    }
    if (!r || r.t < 1.0) {
      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = alpha(c.accent, 0.8);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(252, 176);
      ctx.quadraticCurveTo(330, 120, CELL.x - CELL.r - 40, 168);
      ctx.stroke();
      ctx.restore();
    }
    this._card(ctx, c, [
      { x: L.caseX[0], w: L.colW - 16, head: 'outside a cell', rows: OUTSIDE.map((o) => o.f), marks: r && (r.on || r.everDone) ? 5 : this._taps, kind: 'no' },
      { x: L.caseX[1], w: L.colW - 16, head: 'inside a cell', rows: OUTSIDE.map((o) => o.in), marks: r ? Math.min(5, r.lends) : 0, kind: 'yes' },
    ], 5);
    const slot = !r || (!r.on && !r.everDone) ? (this._taps >= 5 ? 1 : 0) : 2;
    const q = popAt(this.age, 0.2);
    pill(ctx, c, HINT[S_CRYSTAL][slot], L.hintX[slot], L.hintY, {
      bg: slot === 2 ? c.good : c.accent, size: 15, scale: 1 + 0.05 * Math.sin(this.clock * 5), ...(q || {}),
    });
  }

  _drawBranch(ctx, c, t) {
    const box = { x: 64, y: 96, w: 330, h: 166 };
    const tree = drawTree(ctx, c, box, { t, scatter: this._keys / 3 });
    pill(ctx, c, 'the tree of descent', box.x + box.w / 2, 78, { bg: c.labelMuted, size: 14 });
    const tips = tree.tips;
    pill(ctx, c, 'mammals', tips[0].tx, tips[0].ty + 24, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'birds', tips[1].tx, tips[1].ty + 24, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'fish', tips[2].tx, tips[2].ty + 24, { bg: c.labelMuted, size: 14 });
    // a bracket holding the three viruses off the tree
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(28, 112);
    ctx.lineTo(28, 244);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'off the tree', 28, 100, { bg: c.warning, size: 14, align: 'left' });
    drawShelf(ctx, c, 424, 664, L.worldBot);
    drawVirus(ctx, c, 546, L.worldBot - 78, 40, t, { strand: this._tape === 'dna' ? 2 : 1 });
    pill(ctx, c, 'a tape in a coat', 546, L.worldBot - 6, { bg: c.s4, size: 15 });
    pill(ctx, c, this._tape === 'dna' ? 'DNA, two strands' : 'RNA, one strand', 546, 120, {
      bg: c.s7, size: 14,
    });
    this._card(ctx, c, [{
      x: L.caseX[0], w: 624, head: 'on the tree, and off it',
      rows: BRANCH_ROWS.map((b) => b.f), vals: BRANCH_ROWS.map((b) => b.v),
      marks: 4, kind: 'mixed', hits: BRANCH_ROWS.map((b) => b.hit),
    }], 4);
    const slot = this._keys === 0 ? 0 : this._keys < 3 ? 1 : 2;
    pill(ctx, c, HINT[S_BRANCH][slot], L.hintX[slot], L.hintY, {
      bg: slot === 2 ? c.warning : c.accent, size: 15, scale: slot < 2 ? 1 + 0.05 * Math.sin(this.clock * 5) : 1,
    });
  }

  _drawAlive(ctx, c, t) {
    // generations: one coat, then a kind that changes
    const n = this._genOn ? this._gen : 5;
    const gy = L.worldBot - 30;
    for (let i = 0; i < n; i++) {
      const x = 150 + i * 78;
      const pop = i === n - 1 && this._genOn ? 0.4 : 1;
      drawVirus(ctx, c, x, gy, 28 * pop, t + i, { strand: i % 3 === 2 ? 2 : 1, col: mix(c.s4, c.s6, i / 5) });
      if (i > 0) {
        ctx.save();
        ctx.strokeStyle = alpha(c.labelMuted, 0.8);
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 56, gy);
        ctx.lineTo(x - 46, gy);
        ctx.moveTo(x - 50, gy - 5);
        ctx.lineTo(x - 46, gy);
        ctx.lineTo(x - 50, gy + 5);
        ctx.stroke();
        ctx.restore();
      }
    }
    pill(ctx, c, 'one coat, then a kind that changes', 340, 116, { bg: c.accent, size: 15 });
    if (!this._genOn && n >= 5) pill(ctx, c, 'no proofreading', 340, 152, { bg: c.warning, size: 15 });
    drawShelf(ctx, c, 16, 664, L.worldBot);
    // the Ledger page: the lines it passes, the lines it fails
    const y = 288, h = cardH(3) + 26;
    drawCard(ctx, c, L.caseX[0], y, L.colW, h);
    drawCard(ctx, c, L.caseX[1], y, L.colW, h);
    pill(ctx, c, 'it passes', L.caseX[0] + 16, y + 20, { bg: c.good, size: 15, align: 'left' });
    pill(ctx, c, 'it fails', L.caseX[1] + 16, y + 20, { bg: c.bad, size: 15, align: 'left' });
    LEDGER_PASS.forEach((s, i) => {
      const ry = y + 48 + i * L.rowPitch;
      mark(ctx, c, L.caseX[0] + 26, ry, 9, 'yes');
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(s, L.caseX[0] + 46, ry);
    });
    LEDGER_FAIL.forEach((s, i) => {
      const ry = y + 48 + i * L.rowPitch;
      mark(ctx, c, L.caseX[1] + 26, ry, 9, 'no');
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(s, L.caseX[1] + 46, ry);
    });
    // the open question, in the Ledger's own hand
    const qy = y + 48 + 2 * L.rowPitch + 30;
    pill(ctx, c, '?', L.caseX[0] + 30, qy, { bg: c.warning, size: 22, display: true });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('one of the four cards', L.caseX[0] + 52, qy);
    mark(ctx, c, L.caseX[1] + 26, qy, 12, 'open');
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('and no line settles it', L.caseX[1] + 46, qy);
    const slot = this._genOn || n < 5 ? 0 : 2;
    pill(ctx, c, HINT[S_ALIVE][slot], L.hintX[slot], L.hintY, {
      bg: slot === 2 ? c.warning : c.accent, size: 15, scale: slot < 2 ? 1 + 0.05 * Math.sin(this.clock * 5) : 1,
    });
  }

  _drawNails(ctx, c, t) {
    const box = { x: 16, y: 96, w: 288, h: 166 };
    const tips = drawTree(ctx, c, box, { t, scatter: 1 }).tips;
    pill(ctx, c, 'the tree of descent', box.x + box.w / 2, 78, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'mammals', tips[0].tx, tips[0].ty + 24, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'birds', tips[1].tx, tips[1].ty + 24, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'fish', tips[2].tx, tips[2].ty + 24, { bg: c.labelMuted, size: 14 });
    drawShelf(ctx, c, 356, 664, L.worldBot);
    drawVirus(ctx, c, 500, L.worldBot - 78, 40, t, { strand: 2 });
    pill(ctx, c, 'a virus', 500, L.worldBot - 6, { bg: c.s4, size: 15 });
    mark(ctx, c, 596, L.worldBot - 86, 22, 'open');
    pill(ctx, c, 'no branch', 596, L.worldBot - 40, { bg: c.warning, size: 14 });
    this._card(ctx, c, [{
      x: L.caseX[0], w: 624, head: 'what the two filings do',
      rows: ['a filing by habitat', 'a filing by descent', 'this card'],
      vals: ['predicts the habitat only', 'predicts what is unchecked', 'neither: no branch'],
      marks: 3, kind: 'text', hits: [true, true, false],
    }], 3);
    pill(ctx, c, 'a tape in a coat, on loan', 170, 496, { bg: c.accent, size: 15 });
    pill(ctx, c, 'and an open question', 470, 496, { bg: c.warning, size: 15 });
  }

  /** The card: one or two columns of rows, each with a mark or a value. */
  _card(ctx, c, cols, n) {
    const w = cols.length > 1 ? L.colW : 648;
    rr(ctx, L.caseX[0], L.cardY + 4, w, cardH(n), 11);
    ctx.fillStyle = alpha(c.bgDeep, 0.5);
    ctx.fill();
    rr(ctx, L.caseX[0], L.cardY, w, cardH(n), 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    for (const col of cols) {
      pill(ctx, c, col.head, col.x + 4, L.cardY + 17, { bg: c.labelMuted, size: 14, align: 'left' });
      col.rows.forEach((txt, i) => {
        const ry = L.cardY + 40 + i * L.rowPitch;
        rr(ctx, col.x, ry - 13, col.w, 26, 8);
        ctx.fillStyle = i % 2 ? mix(c.raised, c.bgSurface, 0.5) : c.raised;
        ctx.fill();
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 15);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, col.x + 12, ry);
        if (col.vals) {
          ctx.fillStyle = c.labelMuted;
          ctx.font = font(c, 700, 14);
          ctx.fillText(col.vals[i], col.x + 320, ry);
          if (i < col.marks) mark(ctx, c, col.x + col.w - 22, ry, 10, col.hits[i] ? 'yes' : 'no');
        } else if (i < col.marks) {
          mark(ctx, c, col.x + col.w - 22, ry, 10, col.kind === 'yes' ? 'yes' : 'no');
        } else {
          mark(ctx, c, col.x + col.w - 22, ry, 10, 'open');
        }
      });
    }
  }
}
