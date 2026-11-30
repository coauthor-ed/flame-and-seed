/**
 * ChargeTheTrnaScene-labelled - blk-l06-04-01-s03 (explain). The same three
 * things the observe scene charges, drawn with their names on: the clover leaf
 * and its anticodon, the charging enzyme and its two pockets, the crossing from
 * four letters to twenty beads, and the ribosome that checks only the anticodon.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Clover  - the real 76-letter fold of IV.7, drawn flat. Three letters on
 *               the bottom loop, a hook at the other end.
 *   1 Pockets - the enzyme clamped on the tRNA: pocket 1 takes the shape,
 *               pocket 2 takes one bead, and the rack of twenty underneath.
 *   2 Crossing- four letters on one side, twenty beads on the other, and the
 *               bead chain the crossing spells.
 *   3 Ribo    - the ribosome of tomorrow, dashed. It checks the anticodon
 *               against the codon and takes whatever bead is on the hook.
 *   4 Sum     - the whole bench at once, with the chain the twenty pockets spell.
 *
 * Canvas: the bead going into the socket and out to the hook, the letters
 * crossing to a bead, and the tRNA docking are the model. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, leader, mix, darken, alpha, drawWall, drawShelf, mulberry32,
} from '../shared/StoryKit.js';
import {
  TRNAS, trnaAt, enzymeFor, drawBigClover, drawAdaptor, adaptorHook, drawEnzyme, drawRibo,
  drawPairing, drawHook, codonRow, baseTile, chainBead, drawCoin, drawMark, cardWithTitle, inBox,
} from './ChargeTrnaKit.js';
import { AMINO } from '../L06-03-02/CodebreakerKit.js';

const S_CLOVER = 0, S_POCKETS = 1, S_CROSS = 2, S_RIBO = 3, S_SUM = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_CLOVER, dwellMs: null }],
  [{ idx: S_POCKETS, dwellMs: null }],
  [{ idx: S_CROSS, dwellMs: null }],
  [{ idx: S_RIBO, dwellMs: null }],
  [{ idx: S_SUM, dwellMs: null }],
];

/** Where the bench sits on the two beats that share it. */
const BENCH = {
  [S_POCKETS]: { leaf: { x: 196, y: 268, s: 1.15 }, enz: { x: 442, y: 182, s: 1.0 }, coin: { x: 610, y: 108 } },
  [S_SUM]: { leaf: { x: 178, y: 252, s: 1.0 }, enz: { x: 410, y: 170, s: 0.9 }, coin: { x: 578, y: 100 } },
};
const BEAD_ROW_Y = 380;
const CHAIN_Y = 452;
const PIP_CARD = { x: 20, y: 428, w: 640, h: 78 };
const CHAIN_CARD = { x: 20, y: 420, w: 640, h: 84 };
const SUM_CHAIN_Y = 480;
const DUR = { try: 0.34, seat: 0.4, pay: 0.45, join: 0.65, swap: 0.5, dock: 0.6, pair: 0.5 };
const MAX_CHAIN = 10;
/** Where the mark from the last move sits, per beat: clear of that beat's parts. */
const MARK_Y = { [S_CLOVER]: 474, [S_POCKETS]: 348, [S_CROSS]: 384, [S_RIBO]: 120, [S_SUM]: 348 };

const easeIn = (u) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};

export class ChargeTheTrnaSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // every replay is a short phase: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A clover leaf drawn as a real folded RNA strand of seventy-six letters, with three letters on its bottom loop ' +
    'and a hook at the other end. A charging enzyme grips it: one pocket takes the tRNA\'s shape, the other takes ' +
    'one bead, and it pays a coin to join the bead to the hook. Twenty such enzymes sit in a rack, one per bead, ' +
    'and one enzyme takes every leaf reading for its bead even when their anticodons differ. ' +
    'Then four letters cross to twenty beads, and a chain of beads forms. Finally a dashed ribosome, which is ' +
    'tomorrow in this lesson, checks only that a tRNA\'s anticodon pairs with the codon, and takes whatever bead ' +
    'is on the hook.';

  static CONTROLS = [
    { type: 'button', id: 'leaf', label: 'Next clover leaf' },
    { type: 'button', id: 'charge', label: 'Charge it' },
    { type: 'button', id: 'codon', label: 'Next codon' },
    { type: 'button', id: 'load', label: 'Load the next tRNA' },
  ];

  constructor(container, config) {
    super(container, config);
    this._k = 0;
    this._chain = [];
    this._tries = [];
    this._ti = 0;
    this._atp = false;
    this._seated = null;
    this._gone = false;          // the bead has left the hook
    this._reset();
  }

  _reset() {
    this._ph = 'idle';
    this._q = [];
    this._t = 0;
    this._mark = null;
  }

  // -- Beats -----------------------------------------------------------------------

  enter(stage) {
    this._reset();
    this._gone = false;
    if (stage === S_CROSS) {
      this._atp = false;
      this._seated = null;
      if (!this._chain.length) this._chain = TRNAS.slice(0, 3).map((t) => t.bead);
    }
    if (stage === S_RIBO && !this._chain.length) this._chain = TRNAS.slice(0, 3).map((t) => t.bead);
    if (stage === S_SUM) {
      // the sum beat shows the whole chain the pockets spell, however the
      // learner reached this beat, so it is set here rather than grown
      this._chain = TRNAS.map((t) => t.bead);
      this.celebrate(340, 230, 28);              // the one celebratory moment
    }
  }

  // -- The three replays -----------------------------------------------------------

  /** Beat 0: another clover leaf, another anticodon. */
  _nextLeaf() {
    this._k = (this._k + 1) % TRNAS.length;
    this._mark = null;
  }

  /** Beats 1 and 4: the enzyme tries beads until one fits, pays, and joins it. */
  _charge() {
    const tr = trnaAt(this._k);
    const rnd = mulberry32(11 + this._k);
    const others = AMINO.map((a) => a.code).filter((b) => b !== tr.bead);
    this._tries = [];
    for (let i = 0; i < 4; i++) {
      let b = others[Math.floor(rnd() * others.length)];
      while (this._tries.includes(b)) b = others[Math.floor(rnd() * others.length)];
      this._tries.push(b);
    }
    this._tries.push(tr.bead);
    this._ti = 0;
    this._atp = false;
    this._seated = null;
    this._gone = false;
    this._mark = null;
    this._begin(['try', 'try', 'try', 'try', 'try', 'seat', 'pay', 'join']);
  }

  /** Beat 2: the next codon crosses to its bead, and the bead joins the chain. */
  _nextCodon() {
    this._k = (this._k + 1) % TRNAS.length;
    this._seated = null;
    this._gone = false;
    this._mark = null;
    this._begin(['swap', 'join']);
  }

  /** Beat 3: a tRNA docks, its anticodon pairs, the bead goes on the chain. */
  _load() {
    this._k = (this._k + 1) % TRNAS.length;
    this._gone = false;
    this._mark = null;
    this._begin(['dock', 'pair', 'join']);
  }

  _begin(list) {
    this._q = list.slice();
    this._t = 0;
    this._ph = this._q.shift();
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._ph === 'idle') return;
    this._t += d;
    if (this._t < (DUR[this._ph] || 0.5)) return;
    this._t = 0;
    this._end(this._ph);
    this._ph = this._q.length ? this._q.shift() : 'idle';
    if (this._ph === 'idle') this.requestUiUpdate?.();
  }

  _end(ph) {
    const t = this.clock;
    const tr = trnaAt(this._k);
    if (ph === 'try') this._ti++;
    else if (ph === 'seat') {
      this._seated = tr.bead;
      this._mark = { text: 'this bead, this pocket', col: this.colors.good, t };
    } else if (ph === 'pay') {
      this._atp = true;
      this._mark = { text: 'one coin spent', col: this.colors.warning, t };
    } else if (ph === 'join') {
      this._seated = null;
      this._gone = true;
      this._atp = false;
      this._chain.push(tr.bead);
      if (this._chain.length > MAX_CHAIN) this._chain.shift();
      this._mark = { text: 'bead on the hook', col: this.colors.good, t };
    }
  }

  // -- Controls --------------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'leaf') return st !== S_CLOVER;
    if (id === 'charge') return st !== S_POCKETS && st !== S_SUM;
    if (id === 'codon') return st !== S_CROSS;
    if (id === 'load') return st !== S_RIBO;
    return true;
  }

  isControlDisabled() {
    return this._ph !== 'idle';
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'leaf') this._nextLeaf();
    else if (id === 'charge') this._charge();
    else if (id === 'codon') this._nextCodon();
    else if (id === 'load') this._load();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._ph !== 'idle') return;
    const b = BENCH[this.stage];
    if (!b) return;
    if (inBox(p, b.coin.x, b.coin.y, 54, 54) || inBox(p, b.enz.x, b.enz.y, 210, 200)) this._charge();
  }

  busy() {
    return this._ph !== 'idle';
  }

  // -- Drawing ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 670, 512);
    if (this.stage === S_CLOVER) this._drawClover(ctx, c, t);
    else if (this.stage === S_CROSS) this._drawCross(ctx, c, t);
    else if (this.stage === S_RIBO) this._drawRiboBeat(ctx, c, t);
    else this._drawBenchBeat(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  _drawChips(ctx, c, t) {
    const tr = trnaAt(this._k);
    const tag = {
      [S_CLOVER]: 'seventy-six letters',
      [S_POCKETS]: this._seated || this._gone ? 'pocket 2: one bead' : 'pocket 1: tRNA shape',
      [S_CROSS]: 'four letters, twenty beads',
      [S_RIBO]: 'the ribosome: tomorrow',
      [S_SUM]: 'the true translators',
    }[this.stage];
    pill(ctx, c, tag, 24, 24, { bg: c.s3, size: 15, align: 'left' });
    const right = {
      [S_CLOVER]: `anticodon ${tr.anticodon}`,
      [S_RIBO]: `codon ${tr.codon}`,
      [S_SUM]: `${this._chain.length} beads on the chain`,
    }[this.stage];
    if (right) pill(ctx, c, right, 656, 24, { bg: c.accent, size: 14, align: 'right' });
    if (this._mark) {
      const p = popAt(this._mark.t, 0);
      if (p) pill(ctx, c, this._mark.text, 340, MARK_Y[this.stage], { bg: this._mark.col, size: 14, ...p });
    }
  }

  /** Beat 0: the real fold, its anticodon, and its hook. */
  _drawClover(ctx, c, t) {
    const tr = trnaAt(this._k);
    const g = drawBigClover(ctx, c, { anticodon: tr.anticodon });
    drawHook(ctx, c, g.hook.x, g.hook.y, 12, { col: c.s7 });
    if (this._gone) chainBead(ctx, c, tr.bead, g.hook.x, g.hook.y, 12);
    pill(ctx, c, '76 letters', 74, 92, { bg: c.s5, size: 14 });
    leader(ctx, 116, 102, 212, 150, alpha(c.s5, 0.9));
    const p = popAt(this.age, 0.3);
    pill(ctx, c, 'anticodon', 162, 474, { bg: c.accent, size: 15, ...(p || {}) });
    leader(ctx, 210, 464, 320, 412, alpha(c.accent, 0.9));
    pill(ctx, c, 'hook', 600, 168, { bg: c.warning, size: 15 });
    leader(ctx, 552, 158, g.hook.x + 14, g.hook.y + 2, alpha(c.warning, 0.9));
  }

  /** Beats 1 and 4: the leaf, the enzyme clamped on it, the coin, and the row. */
  _drawBenchBeat(ctx, c, t) {
    const b = BENCH[this.stage];
    const tr = trnaAt(this._k);
    const sum = this.stage === S_SUM;
    const hook = adaptorHook(b.leaf.x, b.leaf.y, b.leaf.s);
    const grip = { x: b.leaf.x, y: b.leaf.y };
    const p2 = { x: b.enz.x, y: b.enz.y - 46 * b.enz.s, r: 25 * b.enz.s };
    const seated = this._seated;
    drawAdaptor(ctx, c, {
      x: b.leaf.x, y: b.leaf.y, s: b.leaf.s, t, anticodon: tr.anticodon,
    });
    drawEnzyme(ctx, c, {
      x: b.enz.x, y: b.enz.y, s: b.enz.s, t, grip, lift: 1, open: true,
      pocket: seated, mood: seated ? 'happy' : 'calm',
    });
    // the bead: trying, seated, or in flight to the hook
    if (this._ph === 'try') {
      const i = Math.min(4, this._ti);
      const u = easeIn(Math.min(1, this._t / DUR.try));
      const from = { x: 340 + (i - 2) * 46, y: BEAD_ROW_Y };
      const wrong = i < 4;
      const k = wrong ? Math.sin(Math.PI * Math.min(1, u * 1.3)) : 0;
      chainBead(ctx, c, this._tries[i] || tr.bead,
        from.x + (p2.x - from.x) * u, from.y + (p2.y - from.y) * u - 28 * k, 13);
      if (wrong && u > 0.7) drawMark(ctx, c, p2.x, p2.y, false, 13);
    } else if (this._ph === 'pay') {
      const u = easeIn(Math.min(1, this._t / DUR.pay));
      drawCoin(ctx, c, b.coin.x, b.coin.y - 46 + 46 * u, 20, 3);
    } else if (this._ph === 'join') {
      const u = easeIn(Math.min(1, this._t / DUR.join));
      chainBead(ctx, c, tr.bead,
        p2.x + (hook.x - p2.x) * u,
        p2.y + (hook.y - p2.y) * u - 34 * Math.sin(Math.PI * u), 13);
    } else if (seated) {
      chainBead(ctx, c, seated, p2.x, p2.y, Math.max(9, 13 * b.enz.s));
    } else if (this._gone) {
      chainBead(ctx, c, tr.bead, hook.x, hook.y, Math.max(9, 10 * b.leaf.s));
    }
    // the coin and its tag
    if (this._atp || this._ph === 'pay' || (this._ph === 'join')) {
      drawCoin(ctx, c, b.coin.x, b.coin.y, 20, this._gone && this._ph === 'idle' ? 2 : 3,
        { adp: this._gone && this._ph === 'idle' });
    } else if (!this._gone) {
      pill(ctx, c, 'ATP', b.coin.x, b.coin.y + 44, { bg: c.s2, size: 14 });
    }
    // the five beads on offer
    if (!this._gone) {
      for (let i = 0; i < 5; i++) {
        const used = this._ph === 'try' || this._ph === 'seat' || this._ph === 'pay' || i < this._ti;
        chainBead(ctx, c, this._tries[i] || AMINO[i].code,
          340 + (i - 2) * 46, BEAD_ROW_Y, 13, { dim: used });
      }
    }
    pill(ctx, c, 'the tRNA', b.leaf.x, 312, { bg: c.s7, size: 14 });
    pill(ctx, c, 'the charging enzyme', b.enz.x, 312, { bg: c.meat, size: 14 });
    if (sum) this._drawChainCard(ctx, c, t);
    else this._drawPipCard(ctx, c, t);
  }

  _drawPipCard(ctx, c, t) {
    cardWithTitle(ctx, c, PIP_CARD, 'twenty charging enzymes', { bg: c.meat });
    // the lit dot is the ENZYME for this leaf, not the leaf's own number: two
    // leaves reading for one bead must light the same enzyme
    const lit = enzymeFor(this._k).i;
    for (let i = 0; i < 20; i++) {
      const x = 55 + i * 30, y = 482, on = i === lit, r = on ? 11 : 8;
      ctx.beginPath();
      ctx.arc(x, y + 3, r, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.meat, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = on ? c.meat : mix(c.bgSurface, c.meat, 0.3);
      ctx.fill();
      if (on) drawMark(ctx, c, x + 16, y, true, 6);
    }
  }

  _drawChainCard(ctx, c, t) {
    cardWithTitle(ctx, c, CHAIN_CARD, 'one chain, from twenty pockets', { bg: c.good });
    const codes = this._chain.slice(-MAX_CHAIN);
    if (!codes.length) {
      pill(ctx, c, 'no beads yet', 340, SUM_CHAIN_Y, { bg: c.labelMuted, size: 14 });
      return;
    }
    const pitch = Math.min(48, 520 / codes.length);
    const x0 = 340 - ((codes.length - 1) * pitch) / 2;
    ctx.save();
    ctx.strokeStyle = darken(c.stroke, 0.1);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0 - 16, SUM_CHAIN_Y);
    ctx.lineTo(x0 + (codes.length - 1) * pitch + 16, SUM_CHAIN_Y);
    ctx.stroke();
    ctx.restore();
    codes.forEach((b, i) => chainBead(ctx, c, b, x0 + i * pitch, SUM_CHAIN_Y, 16));
  }

  /** A chain lying on the bench, used by the crossing and the ribosome beats. */
  _drawChain(ctx, c, x0, pitch, r) {
    const codes = this._chain.slice(-MAX_CHAIN);
    if (!codes.length) return;
    ctx.save();
    ctx.strokeStyle = darken(c.stroke, 0.1);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0 - 16, CHAIN_Y);
    ctx.lineTo(x0 + (codes.length - 1) * pitch + 16, CHAIN_Y);
    ctx.stroke();
    ctx.restore();
    codes.forEach((b, i) => chainBead(ctx, c, b, x0 + i * pitch, CHAIN_Y, r));
  }

  /** Beat 2: four letters, twenty beads, and the crossing between them. */
  _drawCross(ctx, c, t) {
    const tr = trnaAt(this._k);
    const A = { x: 20, y: 46, w: 210, h: 214 };
    const B = { x: 242, y: 46, w: 196, h: 214 };
    const C = { x: 450, y: 46, w: 210, h: 214 };
    cardWithTitle(ctx, c, A, 'four letters', { bg: c.s1 });
    cardWithTitle(ctx, c, B, 'a codon', { bg: c.s5 });
    cardWithTitle(ctx, c, C, 'twenty beads', { bg: c.s2 });
    'AUCG'.split('').forEach((b, i) => baseTile(ctx, c, b, A.x + 40 + i * 44, 168, 19));
    const cx = B.x + B.w / 2;
    codonRow(ctx, c, tr.codon, cx, 116, 44, 18);
    leader(ctx, cx, 140, cx, 170, alpha(c.s5, 0.8));
    if (this._ph === 'swap') {
      const e = easeIn(Math.min(1, this._t / DUR.swap));
      chainBead(ctx, c, tr.bead, 60 + (cx - 60) * e, 168 + 30 * e, 15);
    } else {
      chainBead(ctx, c, tr.bead, cx, 198, 15);
    }
    pill(ctx, c, 'one codon, one bead', cx, 238, { bg: c.accent, size: 14 });
    for (let i = 0; i < 20; i++) {
      const code = AMINO[i].code;
      const on = code === tr.bead;
      const gx = C.x + 30 + (i % 5) * 38, gy = 100 + Math.floor(i / 5) * 40;
      chainBead(ctx, c, code, gx, gy, on ? 17 : 13, on ? {} : { alpha: 0.5 });
    }
    this._drawChain(ctx, c, 340 - ((Math.min(this._chain.length, MAX_CHAIN) - 1) * 48) / 2, 48, 16);
    const p = popAt(this.age, 0.4);
    pill(ctx, c, 'translation', 340, 384, { bg: c.good, size: 15, ...(p || {}) });
    pill(ctx, c, 'the chain so far', 150, 404, { bg: c.s5, size: 14 });
  }

  /** Beat 3: the ribosome of tomorrow, checking the anticodon only. */
  _drawRiboBeat(ctx, c, t) {
    const tr = trnaAt(this._k);
    const R = { x: 400, y: 290, s: 1.15 };
    const antY = R.y - 14 * R.s;
    const codY = R.y + 16 * R.s;
    const u = this._ph === 'dock' ? easeIn(Math.min(1, this._t / DUR.dock)) : 1;
    const ax = R.x - 170 * (1 - u);
    drawRibo(ctx, c, { x: R.x, y: R.y, s: R.s, ghost: true });
    pill(ctx, c, 'tomorrow', R.x, R.y - 122, { bg: c.s5, size: 14 });
    // the message, with the codon under the channel
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(56, codY);
    ctx.lineTo(652, codY);
    ctx.stroke();
    ctx.restore();
    ['A', 'G', 'C'].forEach((b, i) => {
      baseTile(ctx, c, b, R.x - 210 + i * 40, codY, 12, { dim: true });
      baseTile(ctx, c, b, R.x + 210 - i * 40, codY, 12, { dim: true });
    });
    codonRow(ctx, c, tr.codon, R.x, codY, 30, 14);
    const ad = drawAdaptor(ctx, c, { x: ax, y: antY, s: 1.05, t, anticodon: tr.anticodon });
    if (this._ph !== 'dock' || u >= 1) drawPairing(ctx, c, R.x, antY + 15, codY - 15, 30);
    const hk = ad.hook;
    if (this._ph === 'join') {
      const e = easeIn(Math.min(1, this._t / DUR.join));
      chainBead(ctx, c, tr.bead,
        hk.x + (140 - hk.x) * e, hk.y + (CHAIN_Y - hk.y) * e - 40 * Math.sin(Math.PI * e), 12);
    } else {
      chainBead(ctx, c, tr.bead, hk.x, hk.y, 12, { dim: this._ph === 'dock' && u < 1 });
    }
    this._drawChain(ctx, c, 96, 46, 15);
    pill(ctx, c, 'the chain so far', 150, 404, { bg: c.s5, size: 14 });
    pill(ctx, c, 'checks: anticodon pairs', 140, 62, { bg: c.s3, size: 14 });
    pill(ctx, c, 'never reads the bead', 660, 62, { bg: c.warning, size: 14, align: 'right' });
  }
}
