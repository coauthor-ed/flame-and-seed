/**
 * SugarBankScene-labelled - blk-l05-05-02-s03 (explain). The same bench as the
 * observe slide, but every beat plays itself: glycogenin primes the chain, the
 * synthase carries an activated glucose in and spends a coin to join it, the
 * branching enzyme cuts six beads off the end and reattaches them as a fork,
 * one chain is set against a tree, and the store's coin ledger closes with a
 * repayment of about thirty a bead.
 *
 * Beats (splitSteps counts 6):
 *   0 Start  - glycogenin attaches the first few glucoses to itself and hands
 *              the short chain over.
 *   1 Add    - the synthase takes an activated glucose off its carrier, pays a
 *              coin, and joins it by an alpha 1,4 link: one bead, one join.
 *   2 Fork   - the branching enzyme moves six beads to the side by an alpha 1,6
 *              link: two ends where there was one.
 *   3 Many   - a long unbranched chain beside a tree of the same beads. One end
 *              against many.
 *   4 All    - start, extend, fork, all three named at once, confetti.
 *   5 Repay  - each bead, burned, recharges about thirty.
 *
 * Canvas: a bead flying in on a carrier, coins leaving the purse, six beads
 * lifting off an end and settling as a fork are all continuous motion. Labels
 * are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, sparkle, rr, font, drawWall } from '../shared/StoryKit.js';
import {
  L, TOOLS, BRANCH_MOVE, BRANCH_EVERY, STARTER_BEADS, REPAY, BLOOD_HIGH,
  GlycogenTree, SugarBankRun, drawCellBackdrop, drawTree, drawStore, drawPurse,
  drawReadouts, drawBlood, drawTimer, drawToolCard, drawCoin, drawEndMark, panel,
} from './SugarBankKit.js';

const S_START = 0, S_ADD = 1, S_FORK = 2, S_MANY = 3, S_ALL = 4, S_REPAY = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_START, dwellMs: null }],
  [{ idx: S_ADD, dwellMs: null }],
  [{ idx: S_FORK, dwellMs: null }],
  [{ idx: S_MANY, dwellMs: null }],
  [{ idx: S_ALL, dwellMs: null }],
  [{ idx: S_REPAY, dwellMs: null }],
];
/** The two stores the comparison beat sets side by side: the same beads, both of them. */
const CMP_BEADS = 120;
const CMP_A = { x: 44, y: 140, w: 276, h: 232 };
const CMP_B = { x: 360, y: 140, w: 276, h: 232 };
/** The chip rows, per stage. */
const CHIP_Y = [L.chipY[0], L.chipY[1], L.chipY[2]];

export class SugarBankSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The three enzymes that build a glycogen store, one step at a time. Glycogenin starts the chain by ' +
    'attaching the first four glucose beads to itself. Glycogen synthase then carries an activated glucose to ' +
    'the end of the chain, spends one coin, and joins it by an alpha 1,4 link: one bead, one join, one coin. ' +
    'The branching enzyme takes six beads off the end of a chain and reattaches them to the side by an alpha 1,6 ' +
    'link, which makes a second free end. The same 120 beads as one long chain has one free end; the same 120 ' +
    'beads forked every ten has 12. A real store of ten thousand beads has about a thousand ends. Finally, each ' +
    'bead, burned for energy, recharges about thirty coins, so the store repays what it cost.';

  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Play this step again' },
    { type: 'button', id: 'whole', label: 'Start, extend, branch' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new SugarBankRun({ autoBranch: false });
    this._shown = { beads: 0, ends: 0, coins: 0, blood: BLOOD_HIGH };
    this._readT = 0;
    this._ev = 0;
    this._script = [];
    this._scriptEnd = 0;
    this._done = false;
    this._cmpA = null;
    this._cmpB = null;
  }

  enter(stage) {
    this._ev = 0;
    // a latch, not a timestamp: this.clock counts from the mount, so storing it
    // made the same beat read differently depending on how long the learner
    // watched the ones before it
    this._done = false;
    // the two comparison trees belong to the beat that draws them
    this._cmpA = null;
    this._cmpB = null;
    this._run.reset({ autoBranch: false });
    this._script = SCRIPT[stage] || [];
    this._scriptEnd = this._script.reduce((m, e) => Math.max(m, e.at + e.dur), 0);
    if (stage === S_MANY) this._buildCompare();
    this._hold(true);
  }

  /** The two stores for the comparison beat, both holding CMP_BEADS. */
  _buildCompare() {
    const a = new GlycogenTree(CMP_A);
    a.seed(4);
    while (a.count < CMP_BEADS) if (!a.addRoundRobin()) break;
    const b = new GlycogenTree(CMP_B);
    b.seed(4);
    let since = 0;
    while (b.count < CMP_BEADS) {
      if (since >= BRANCH_EVERY && b.branch(b.donor())) { since = 0; continue; }
      if (!b.addRoundRobin()) break;
      since++;
    }
    this._cmpA = a;
    this._cmpB = b;
  }

  /** Nothing to replay on the two static beats: both cards are already drawn. */
  isControlDisabled() { return this.stage === S_MANY || this.stage === S_REPAY; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') this._restart();
    else if (id === 'whole') {
      this._restart();
      this._script = WHOLE;
      this._scriptEnd = WHOLE.reduce((m, e) => Math.max(m, e.at + e.dur), 0);
    }
    this.requestUiUpdate?.();
  }

  _restart() { this._enterStage(this.stage); }

  update(d) {
    const run = this._run;
    while (this._ev < this._script.length && this.age >= this._script[this._ev].at) {
      this._script[this._ev].go(run, this);
      this._ev++;
    }
    run.step(d);
    if (this.stage === S_ALL && this.age > 4.8 && !this._done) {
      this._done = true;
      this.celebrate(L.cell.x + L.cell.w / 2, L.cell.y + 110, 30);
    }
    this._hold(false);
  }

  _hold(force) {
    if (!force && this.clock - this._readT < 0.5) return;
    this._readT = this.clock;
    this._shown = { beads: this._run.beads, ends: this._run.ends, coins: this._run.coins, blood: this._run.blood };
  }

  busy() {
    const r = this._run;
    return this.age < this._scriptEnd + 0.9 || r.busy || r.flies.length > 0 || r.coinFlies.length > 0;
  }

  draw(ctx, c, t) {
    if (this.stage === S_MANY) { this._drawCompare(ctx, c, t); return; }
    if (this.stage === S_REPAY) { this._drawRepay(ctx, c, t); return; }
    const run = this._run;
    drawCellBackdrop(ctx, c, t);
    TOOLS.forEach((tool, i) => drawToolCard(ctx, c, t, tool, i, this._toolLit(tool.id)));
    drawTree(ctx, c, t, run, { started: run.beads > 0 });
    drawPurse(ctx, c);
    drawReadouts(ctx, c, this._shown);
    drawBlood(ctx, c, t, run.blood, this._shown.blood);
    drawTimer(ctx, c, 60, this.age < this._scriptEnd);
    this._drawStep(ctx, c, t, run);
  }

  /** The enzyme the beat is about, lit on its card. */
  _toolLit(id) {
    if (this.stage === S_START) return id === 'starter';
    if (this.stage === S_ADD) return id === 'extender';
    if (this.stage === S_FORK) return id === 'brancher';
    return true;
  }

  _drawStep(ctx, c, t, run) {
    const y = CHIP_Y;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this.stage === S_START) {
      const root = run.tree.px(run.tree.root);
      leader(ctx, 250, y[0] - 16, root.x - 10, root.y + 10, c.s3);
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'glycogenin', 250, y[0], { bg: c.s3, size: 16, ...q });
      const q2 = popAt(this.age, 1.1);
      if (q2) pill(ctx, c, 'beads on itself', 340, y[1], { bg: c.labelMuted, size: 14, ...q2 });
      const q3 = popAt(this.age, 1.7);
      if (q3) pill(ctx, c, `${STARTER_BEADS} beads, no coin`, 340, y[2], { bg: c.good, size: 15, ...q3 });
      return;
    }
    if (this.stage === S_ADD) {
      const tip = run.tree.tipPx(0);
      if (tip && this.age > 0.5) leader(ctx, 250, y[0] - 16, tip.x, tip.y, c.s4);
      const q = popAt(this.age, 0.9);
      if (q) pill(ctx, c, 'activated glucose', 250, y[0], { bg: c.s4, size: 16, ...q });
      const q2 = popAt(this.age, 1.5);
      if (q2) pill(ctx, c, '1 bead, 1 join, 1 coin', 340, y[1], { bg: c.warning, size: 15, ...q2 });
      const q3 = popAt(this.age, 2.3);
      if (q3) pill(ctx, c, 'alpha 1,4 link', 340, y[2], { bg: c.s1, size: 15, ...q3 });
      if (this.age < 0.9) pill(ctx, c, 'watch the coins', 340, y[2], { bg: c.accent, size: 15, scale: pulse });
      return;
    }
    if (this.stage === S_FORK) {
      const fork = run.tree.forks[run.tree.forks.length - 1];
      if (fork) leader(ctx, 250, y[0] - 16, run.tree.px(fork.a).x, run.tree.px(fork.a).y, c.s5);
      const q = popAt(this.age, 0.9);
      if (q) pill(ctx, c, `${BRANCH_MOVE} beads moved`, 250, y[0], { bg: c.s7, size: 16, ...q });
      const q2 = popAt(this.age, 1.6);
      if (q2) pill(ctx, c, 'alpha 1,6 fork', 340, y[1], { bg: c.s5, size: 15, ...q2 });
      const q3 = popAt(this.age, 2.4);
      if (q3) pill(ctx, c, '2 ends where there was 1', 340, y[2], { bg: c.good, size: 15, ...q3 });
      return;
    }
    // the summary beat: all three named, and the store they built
    const rows = [
      ['glycogenin starts', c.s3, 0.3],
      ['synthase adds', c.s4, 0.9],
      ['brancher forks', c.s7, 1.5],
    ];
    let x = 122;
    for (const [text, col, at] of rows) {
      const q = popAt(this.age, at);
      if (q) x += pill(ctx, c, text, x, y[0], { bg: col, size: 15, align: 'left', ...q }).w + 10;
    }
    const q2 = popAt(this.age, 2.4);
    if (q2) pill(ctx, c, 'the store is a tree', 340, y[1], { bg: c.good, size: 16, ...q2 });
    if (q2 && q2.alpha >= 1) sparkle(ctx, 258, y[1], 7, c.good);
    const q3 = popAt(this.age, 3.2);
    if (q3) pill(ctx, c, 'many ends', 340, y[2], { bg: c.broth, size: 15, ...q3 });
  }

  /** The comparison beat: the same beads, one chain against a tree. */
  _drawCompare(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, 'the same beads, stored two ways', 340, 32, { bg: c.accent, size: 16 });
    const A = this._cmpA, B = this._cmpB;
    panel(ctx, c, { x: CMP_A.x - 14, y: CMP_A.y - 34, w: CMP_A.w + 28, h: CMP_A.h + 74 });
    panel(ctx, c, { x: CMP_B.x - 14, y: CMP_B.y - 34, w: CMP_B.w + 28, h: CMP_B.h + 74 });
    pill(ctx, c, 'one long chain', CMP_A.x + CMP_A.w / 2, CMP_A.y - 14, { bg: c.s1, size: 16 });
    pill(ctx, c, 'the same beads, forked', CMP_B.x + CMP_B.w / 2, CMP_B.y - 14, { bg: c.s7, size: 16 });
    if (A) { drawStore(ctx, c, t, A, { showEnds: false }); drawEndMark(ctx, c, A.tipPx(0), 8); }
    if (B) {
      drawStore(ctx, c, t, B, { showEnds: false });
      for (let i = 0; i < B.chains.length; i++) { const p = B.tipPx(i); if (p) drawEndMark(ctx, c, p, 7); }
    }
    const q = popAt(this.age, 0.4);
    if (A && q) pill(ctx, c, `${A.ends} free end`, CMP_A.x + CMP_A.w / 2, CMP_A.y + CMP_A.h + 18, { bg: c.warning, size: 17, ...q });
    if (B && q) pill(ctx, c, `${B.ends} free ends`, CMP_B.x + CMP_B.w / 2, CMP_B.y + CMP_B.h + 18, { bg: c.good, size: 17, ...q });
    const q2 = popAt(this.age, 1.3);
    if (q2) pill(ctx, c, `a real store: about 1,000 ends`, 340, 470, { bg: c.broth, size: 15, ...q2 });
  }

  /** The ledger beat: one coin spent, thirty-odd back, counted out. */
  _drawRepay(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, 'the coin ledger', 340, 32, { bg: c.accent, size: 16 });
    pill(ctx, c, '1 bead stored', 148, 150, { bg: c.labelMuted, size: 14 });
    drawCoin(ctx, c, 148, 196, 13, t);
    pill(ctx, c, '1 coin in', 148, 240, { bg: c.warning, size: 15 });
    // the repayment, counted out: REPAY coins, fading in a few at a time
    const cols = 6, pitch = 22, r = 8;
    const gx0 = 420 - ((cols - 1) * pitch) / 2, gy0 = 132;
    for (let i = 0; i < REPAY; i++) {
      const q = popAt(this.age, 0.3 + i * 0.035);
      if (!q) continue;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      drawCoin(ctx, c, gx0 + (i % cols) * pitch, gy0 + Math.floor(i / cols) * pitch, r, t);
      ctx.restore();
    }
    pill(ctx, c, 'same bead, burned', 420, 292, { bg: c.labelMuted, size: 14 });
    const q = popAt(this.age, 1.5);
    if (q) pill(ctx, c, `about ${REPAY} coins back`, 420, 322, { bg: c.good, size: 17, display: true, ...q });
    const q2 = popAt(this.age, 2.1);
    if (q2) pill(ctx, c, 'each bead, when burned', 340, 386, { bg: c.good, size: 15, ...q2 });
    const q3 = popAt(this.age, 2.8);
    if (q3) pill(ctx, c, 'it repays with interest', 340, 422, { bg: c.broth, size: 15, ...q3 });
    pill(ctx, c, '1 in, 30 out', 250, 196, { bg: c.accent, size: 15 });
  }

}

/**
 * Each beat's script: what happens, and how long it keeps the loop awake.
 * go(run, scene) does the work; dur is the tail of motion after it.
 */
const SCRIPT = {
  [S_START]: [
    { at: 0.3, go: (r) => r.useStarterStep(), dur: 0.2 },
    { at: 0.55, go: (r) => r.useStarterStep(), dur: 0.2 },
    { at: 0.8, go: (r) => r.useStarterStep(), dur: 0.2 },
    { at: 1.05, go: (r) => r.useStarterStep(), dur: 0.2 },
  ],
  [S_ADD]: [
    { at: 0.2, go: (r) => r.prefill(STARTER_BEADS), dur: 0.1 },
    { at: 0.5, go: (r) => r.useExtender(), dur: 0.4 },
    { at: 0.9, go: (r) => r.useExtender(), dur: 0.4 },
    { at: 1.5, go: (r) => r.useExtender(), dur: 0.4 },
    { at: 2.1, go: (r) => r.useExtender(), dur: 0.4 },
    { at: 2.7, go: (r) => r.useExtender(), dur: 0.4 },
  ],
  [S_FORK]: [
    { at: 0.25, go: (r) => r.prefill(30), dur: 0.1 },
    { at: 1.0, go: (r) => r.useBrancher(), dur: 0.6 },
    { at: 2.4, go: (r) => r.useBrancher(), dur: 0.6 },
  ],
  [S_ALL]: [
    { at: 0.2, go: (r) => r.useStarterStep(), dur: 0.1 },
    { at: 0.35, go: (r) => r.useStarterStep(), dur: 0.1 },
    { at: 0.5, go: (r) => r.useStarterStep(), dur: 0.1 },
    { at: 0.65, go: (r) => r.useStarterStep(), dur: 0.1 },
    ...Array.from({ length: 20 }, (_, i) => ({ at: 0.95 + i * 0.18, go: (r) => r.useExtender(), dur: 0.3 })),
    { at: 3.9, go: (r) => r.useBrancher(), dur: 0.5 },
    { at: 4.3, go: (r) => r.useBrancher(), dur: 0.5 },
  ],
};
/** The button that plays all three steps in one go. */
const WHOLE = SCRIPT[S_ALL];
