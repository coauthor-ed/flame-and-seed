/**
 * ChainBuilderScene - blk-l04-05-02-s02 (observe). Ajji's chain bench: take an
 * oily bead, bring its carboxyl to the amine of a polar bead, join them and
 * catch the water that leaves. Then add a plus bead, a minus bead and six more
 * of your own, read the sequence the bench prints, turn the chain end for end
 * to see which end is which, and build a second chain of the same ten beads in
 * a different order.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens   - beads with their side chains, the core as a repeating unit, the
 *              water real, the chain straight only for now.
 *   1 Join   - one oily bead on the bench and a polar bead beside it; join them
 *              and catch the water.
 *   2 Grow   - a plus bead, a minus bead, then any six of the twenty you like.
 *   3 Read   - read the printed sequence, turn the chain end for end, see which
 *              end keeps a free amine and which a free carboxyl.
 *   4 Two    - build a second chain from the same ten beads in a new order and
 *              compare the two strings.
 *
 * Canvas: beads fly to the end of the chain, the new bond flashes, the water
 * arcs to the dish and is caught or spilt; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, leader, drawCard, drawWall, drawShelf, mix, ellipse, alpha, blob, lighten,
  AMINO, BENCH, TRAY, GUIDED, TARGET_LEN, trayPosOf, slotAt, bondAt,
  Chain, chainBead, drawChainRow, drawGhostRow, drawSeqStrip, drawCatcher, drawWater, drawSideChain,
} from './ChainBuilderKit.js';

const S_LENS = 0, S_JOIN = 1, S_GROW = 2, S_READ = 3, S_TWO = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_JOIN, dwellMs: null }],
  [{ idx: S_GROW, dwellMs: null }],
  [{ idx: S_READ, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
];

/** The six beads the bench adds for you, so any run reaches the ten the slide names. */
const FILLER = ['A', 'G', 'N', 'T', 'C', 'E'];
const CARD = BENCH.card;
/** On the last beat the cards move up, so the catch dish keeps its own corner. */
const DISH2 = { x: 88, y: 412 };
const ROWS2 = [{ y: 124, label: 'chain 1', bg: 'accent' }, { y: 196, label: 'chain 2', bg: 'good' }];
const P = (o) => ({ cx: BENCH.cx, y: BENCH.chainY, pitch: BENCH.pitch, flipped: !!o?.flipped });
const P_B = (o) => ({ cx: 396, y: o.y, pitch: 42, flipped: false });

export class ChainBuilderScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A bench for joining amino acid beads. Take an oily bead and a polar one, bring the carboxyl of the first to ' +
    'the amine of the second, and join: a bond forms between them and a water molecule flies off, which you catch ' +
    'in the dish. Add a plus bead, a minus bead and six more, and the bench prints the sequence, one letter per ' +
    'bead. Turn the chain end for end and the two free ends swap sides: one still has a free amine, the other a ' +
    'free carboxyl, so the chain has a direction. Then build a second chain from the same ten beads in a ' +
    'different order: the two sequences are different strings, and that is what makes two different peptides.';

  static CONTROLS = [
    { type: 'select', id: 'bead', label: 'Bead:', options: AMINO.map((a) => ({ value: a.code, label: a.code })) },
    { type: 'button', id: 'join', label: 'Join it to the chain' },
    { type: 'button', id: 'catch', label: 'Catch the water' },
    { type: 'button', id: 'rotate', label: 'Turn it end for end' },
  ];

  constructor(container, config) {
    super(container, config);
    this._a = new Chain();
    this._b = new Chain();
    this._pick = GUIDED[2];
    this._foundAt = -1;
    this._sameAt = -1;
    this._warnAt = -1;
    this._flipAt = -1;
    this._warnText = '';
    this._joined = 0;
    this._catchable = false;   // the water's flight is the catch window
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y - 2, 11, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.arc(x - 10 + i * 10, y + 14, 3.6, 0, Math.PI * 2);
            g.fillStyle = c.labelMuted;
            g.fill();
          }
        },
        text: 'beads with their side chains',
        sub: 'the core is one repeating unit',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 11, 0, Math.PI * 2);
          g.fillStyle = c.water;
          g.fill();
          g.beginPath();
          g.arc(x - 13, y - 8, 4.4, 0, Math.PI * 2);
          g.fillStyle = c.label;
          g.fill();
          g.beginPath();
          g.arc(x + 13, y - 8, 4.4, 0, Math.PI * 2);
          g.fillStyle = c.label;
          g.fill();
        },
        text: 'the water is real',
        sub: 'it leaves at every join',
      },
      {
        icon: (g, x, y) => {
          g.fillStyle = alpha(c.accent, 0.9);
          g.fillRect(x - 20, y - 2, 40, 4);
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.arc(x - 13 + i * 13, y, 6, 0, Math.PI * 2);
            g.fillStyle = c.s3;
            g.fill();
          }
        },
        text: 'the chain is drawn straight',
        sub: 'it will not stay that way',
      },
    ];
  }

  /**
   * The chain is built across beats, so a stage change only tops the chain up
   * to what that beat needs - never shortens it. A beat reached directly (a
   * resumed lesson) therefore lands on a bench that already makes sense.
   */
  enter(stage) {
    const need = [0, 1, 2, 4, TARGET_LEN][stage];
    if (this._a.n < need) this._a.fill(this._wanted(need).slice(this._a.n));
    if (stage === S_JOIN) this._pick = GUIDED[1];
    else if (stage === S_GROW) this._pick = GUIDED[this._a.n < 3 ? 2 : 3];
    else if (stage === S_READ) this._pick = 'L';
    else if (stage === S_TWO) {
      // both chains are read from the amine end, so the last beat compares strings
      this._a.flipped = false;
      this._pick = this._bMissing()[0] ?? 'A';
    }
    this._layout();
    this._a.snap();
    this._b.snap();
  }

  /** The chain a beat wants, in order: the guided four, then filler. */
  _wanted(n) {
    const out = GUIDED.slice(0, Math.min(4, n));
    for (const code of FILLER) {
      if (out.length >= n) break;
      out.push(code);
    }
    return out;
  }

  /** The chain being built: chain 1 until beat 4, chain 2 after it. */
  get _cur() { return this.stage === S_TWO ? this._b : this._a; }
  /** The beads chain 2 is still missing, in chain 1's order. */
  _bMissing() {
    const used = new Set(this._b.codes);
    return this._a.codes.filter((k) => !used.has(k));
  }

  _layout() {
    if (this.stage === S_TWO) {
      this._layA = P_B({ y: 132 });
      this._layB = P_B({ y: 212 });
      this._a.goal({ ...this._layA, flipped: this._a.flipped });
      this._b.goal(this._layB);
      return;
    }
    this._layA = P({ flipped: this._a.flipped });
    this._layB = P_B({ y: 212 });
    this._a.goal(this._layA);
    this._b.goal(this._layB);
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'bead') return st === S_JOIN;
    if (id === 'rotate') return st !== S_READ;
    if (id === 'join') return st === S_LENS || st === S_READ;
    if (id === 'catch') return st === S_LENS;
    return false;
  }

  isControlDisabled(id) {
    // The catch answers to its own window, not to the blanket busy gate: the
    // water is in the air exactly while the chain is busy, so gating it on busy
    // would grey out "Catch the water" at the only moment it does anything.
    if (id === 'catch') return !this._a.catchable && !this._b.catchable;
    if (this._cur.busy) return true;
    if (id === 'join') return this._cur.n >= TARGET_LEN;
    return false;
  }

  getControlValue(id) { return id === 'bead' ? this._pick : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'bead') this._pick = String(value);
    else if (id === 'join') this._join(this._pick);
    else if (id === 'catch') this._catch();
    else if (id === 'rotate') { this._a.flip(); this._flipAt = 0; }
    this.requestUiUpdate?.();
  }

  _join(code) {
    const chain = this._cur;
    if (chain.busy) return;
    if (chain.n >= TARGET_LEN) { this._warn('ten beads: that is the chain'); return; }
    if (this.stage === S_TWO && chain.codes.includes(code)) {
      this._warn('that bead is already in chain 2');
      return;
    }
    this._layout();
    const from = this._handOf(code);
    const to = slotAt(this.stage === S_TWO ? this._layB : this._layA, chain.n, chain.n + 1);
    if (chain.add(code, from, to)) this._joined++;
  }

  /** Where a bead starts its flight: the bench on beats 1-2, the tray later. */
  _handOf(code) {
    const i = AMINO.findIndex((a) => a.code === code);
    if (this.stage === S_TWO) {
      const j = this._a.codes.indexOf(code);
      return slotAt(this._layA, j < 0 ? 0 : j, this._a.n);
    }
    if (i >= 0) return trayPosOf(i);
    return { x: W / 2, y: 480 };
  }

  _catch() {
    const two = this.stage === S_TWO;
    const d = (two && this._b.drop) ? this._b : this._a;
    if (d.catch(two ? DISH2 : BENCH.dish)) this.requestUiUpdate?.();
  }

  _warn(text) {
    this._warnText = text;
    this._warnAt = 0;
    this.requestUiUpdate?.();
  }

  // -- pointer ------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (this.stage === S_TWO) {
      const r = Math.hypot(p.x - this._layA.cx, p.y - this._layA.y);
      if (r < 130) { this._compare(); return; }
    }
    const dish = this.stage === S_TWO ? DISH2 : BENCH.dish;
    if (Math.hypot(p.x - dish.x, p.y - dish.y) < 62) { this._catch(); return; }
    if (this.stage !== S_READ) for (let i = 0; i < AMINO.length; i++) {
      const q = trayPosOf(i);
      if (Math.hypot(p.x - q.x, p.y - q.y) < 20) {
        this._pick = AMINO[i].code;
        this._join(this._pick);
        this.requestUiUpdate?.();
        return;
      }
    }
    if (this.stage === S_READ && Math.abs(p.y - BENCH.chainY) < 40 && p.x > 140 && p.x < 620) {
      this._a.flip();
      this._flipAt = 0;
      this.requestUiUpdate?.();
    }
  }

  /** On the last beat, looking at both chains is what finds the difference. */
  _compare() {
    if (this._b.n < TARGET_LEN) return;
    const same = this._b.fromAmine().join('') === this._a.fromAmine().join('');
    if (same) {
      this._sameAt = 0;
      return;
    }
    if (this._foundAt < 0) {
      this._foundAt = 0;
      this.celebrate(340, 120, 40);
    }
  }

  // -- model --------------------------------------------------------------------

  update(d) {
    this._layout();
    const before = this._a.nCatch;
    this._a.step(d, { bond: bondAt(this._layA, Math.max(1, this._a.n - 1), this._a.n), dish: BENCH.dish });
    this._b.step(d, { bond: bondAt(this._layB, Math.max(1, this._b.n - 1), this._b.n), dish: DISH2 });
    if (this._a.nCatch !== before && this.stage !== S_TWO) this.requestUiUpdate?.();
    // The catch window opens part-way through the water's flight and closes before
    // it lands, and the control bar only re-reads isControlDisabled when the scene
    // asks it to, so ask on both edges of the window.
    const catchable = this._a.catchable || this._b.catchable;
    if (catchable !== this._catchable) {
      this._catchable = catchable;
      this.requestUiUpdate?.();
    }
    // the resolve moment: chain 2 is finished and the two strings differ
    if (this.stage === S_TWO && this._b.n >= TARGET_LEN) this._compare();
    // Each of these clocks stops at the end of its own pop, so the model really
    // comes to rest instead of counting for ever behind a settled chip.
    tick(this, '_flipAt', 0.5, d);
    tick(this, '_foundAt', 2.4, d);
    tick(this, '_sameAt', 0.9, d);
    tick(this, '_warnAt', 1.6, d);
  }

  busy() {
    return this._a.busy || this._b.busy
      || (this._foundAt >= 0 && this._foundAt < 2.4)
      || (this._sameAt >= 0 && this._sameAt < 0.8);
  }

  // -- paint --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, BENCH.shelfY);
    if (this.stage === S_LENS) return this._drawLensBeat(ctx, c, t);
    if (this.stage === S_TWO) this._drawTwo(ctx, c, t);
    else this._drawOne(ctx, c, t);
    this._drawTops(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  _drawLensBeat(ctx, c, t) {
    // a low row of beads under the card, so the frame is not empty behind it
    for (let i = 0; i < 8; i++) {
      chainBead(ctx, c, AMINO[i * 2].code, 66 + i * 78, 462, 13, {});
    }
    pill(ctx, c, 'a bench for building a chain', W / 2, 400, { bg: c.accent, size: 15 });
  }

  _drawTops(ctx, c, t) {
    if (this.stage === S_TWO) {
      pill(ctx, c, 'the same ten beads, twice over', 24, 34, { bg: c.accent, size: 15, align: 'left' });
      return;
    }
    pill(ctx, c, `chain 1: ${beadWord(this._a.n)}`, 24, 34, {
      bg: c.accent, size: 15, align: 'left',
    });
    const total = this._a.nCatch + this._a.nSpilt;
    pill(ctx, c, total ? `water caught: ${this._a.nCatch} of ${total}` : 'no water yet', W - 24, 34, {
      bg: total ? (this._a.nCatch === total ? c.good : c.warning) : c.raised, size: 14, align: 'right',
      ink: total ? c.bgDeep : c.labelMuted,
    });
  }

  _drawOne(ctx, c, t) {
    const lay = this._layA;
    drawChainRow(ctx, c, this._a, lay, {
      r: BENCH.r, t, charge: true, flashI: this._a.n - 2,
      ends: this.stage === S_READ,
      tEnd: this.stage === S_READ ? Math.min(1, Math.max(0, (this.age - 0.3) / 0.5)) : 0,
    });
    if (this.stage === S_JOIN) this._drawJoinPair(ctx, c, t);
    this._drawCard(ctx, c, t);
    this._drawTray(ctx, c, t);
    this._drawDish(ctx, c, t);
    this._drawFlying(ctx, c, t);
  }

  /** Beat 1: the oily bead with its free carboxyl, and the polar bead waiting
   *  with its free amine - the two ends the slide tells you to bring together. */
  _drawJoinPair(ctx, c, t) {
    if (this._a.n >= 2) return;
    const v = slotAt(this._layA, 0, 1);
    const s = { x: v.x + 118, y: v.y };
    const bob = Math.sin(t * 2.2) * 3;
    drawSideChain(ctx, c, s.x, s.y + 25 + bob, 14, 'S', { t });
    chainBead(ctx, c, 'S', s.x, s.y + bob, BENCH.r, {});
    pill(ctx, c, 'carboxyl', v.x - 30, 206, { bg: c.warning, size: 14 });
    leader(ctx, v.x - 30, 192, v.x + 10, v.y + 8, c.warning, 0.85);
    pill(ctx, c, 'amine', s.x + 32, 206, { bg: c.s7, size: 14 });
    leader(ctx, s.x + 32, 192, s.x - 10, s.y + bob + 8, c.s7, 0.85);
  }

  _drawCard(ctx, c, t) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    const two = this._a.flipped;
    pill(ctx, c, two ? 'the same chain, two ways' : 'sequence', CARD.x + 16, CARD.y + 24, {
      bg: c.accent, size: 15, align: 'left',
    });
    pill(ctx, c, beadWord(this._a.n), CARD.x + CARD.w - 16, CARD.y + 24, {
      bg: c.raised, size: 14, align: 'right', ink: c.label,
    });
    if (two) {
      pill(ctx, c, 'as it lies', CARD.x + 16, CARD.y + 64, { bg: c.labelMuted, size: 14, align: 'left' });
      drawSeqStrip(ctx, c, this._a.asItLies(), CARD.x + 136, CARD.y + 64, 31, { r: 10, ghost: TARGET_LEN });
      const p = popAt(Math.max(0, this._flipAt), 0);
      pill(ctx, c, 'amine first', CARD.x + 16, CARD.y + 98, { bg: c.good, size: 14, align: 'left', ...(p || {}) });
      drawSeqStrip(ctx, c, this._a.fromAmine(), CARD.x + 136, CARD.y + 98, 31, { r: 10, ghost: TARGET_LEN });
      return;
    }
    drawSeqStrip(ctx, c, this._a.asItLies(), CARD.x + 20, CARD.y + 70, 42, { r: 12, ghost: TARGET_LEN });
    const q = popAt(this.age, 0.6);
    if (q) {
      pill(ctx, c, this.stage === S_READ ? 'which end is the amine?' : 'one letter per bead', CARD.x + CARD.w / 2, CARD.y + 100, {
        bg: c.labelMuted, size: 14, ...q,
      });
    }
  }

  _drawTray(ctx, c, t) {
    drawCard(ctx, c, TRAY.x, TRAY.y, TRAY.w, TRAY.h);
    for (let i = 0; i < AMINO.length; i++) {
      const q = trayPosOf(i);
      const code = AMINO[i].code;
      const sel = this._pick === code;
      const used = this.stage === S_TWO && this._b.codes.includes(code);
      chainBead(ctx, c, code, q.x, q.y, TRAY.r, { dim: used, glow: sel && !used });
    }
    // on the join beat the polar bead the slide names is the one to use next
    if (this.stage === S_JOIN) {
      const q = trayPosOf(AMINO.findIndex((a) => a.code === GUIDED[1]));
      ctx.save();
      ctx.beginPath();
      ctx.arc(q.x, q.y, TRAY.r + 9 + 2.5 * Math.sin(t * 5), 0, Math.PI * 2);
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -t * 14;
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, 'the polar bead', TRAY.x + TRAY.w / 2, 214, {
        bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4),
      });
      leader(ctx, TRAY.x + TRAY.w / 2, 228, q.x, q.y - TRAY.r - 10, c.accent, 0.8);
    }
    // the tray's name sits under it, clear of the flying lane above
    pill(ctx, c, this.stage === S_TWO ? 'the ten beads, again' : 'tap a bead to add it', TRAY.x + TRAY.w / 2, 424, {
      bg: c.raised, size: 14, ink: c.labelMuted,
    });
  }

  _drawDish(ctx, c, t, at = BENCH.dish) {
    const hot = this._a.catchable || this._b.catchable;
    drawCatcher(ctx, c, at.x, at.y, this._a.nCatch + this._b.nCatch, t, hot);
    if (this._a.nSpilt > 0 && this._a.splash >= 0) {
      const k = 1 - this._a.splash / 1.2;
      ctx.save();
      ctx.globalAlpha *= k;
      const g = 1 + (1 - k) * 0.4;
      blob(ctx, 258, 430, 34 * g, 9 * g, 7, 0.12, 1.7);
      ctx.fillStyle = mix(c.water, c.bgSurface, 0.25);
      ctx.fill();
      ellipse(ctx, 250, 427, 12, 3.4, -0.2);
      ctx.fillStyle = lighten(c.water, 0.45);
      ctx.fill();
      ctx.restore();
      pill(ctx, c, `${this._a.nSpilt} spilt`, 258, 398, { bg: c.warning, size: 14, alpha: k });
    }
  }

  _drawFlying(ctx, c, t) {
    for (const chain of [this._a, this._b]) {
      const f = chain.fly;
      if (!f) continue;
      drawSideChain(ctx, c, f.x, f.y + 22, 14, f.code, { t });
      chainBead(ctx, c, f.code, f.x, f.y, BENCH.r, {});
    }
    for (const chain of [this._a, this._b]) {
      const d = chain.drop;
      if (d) drawWater(ctx, c, d.x, d.y, 0.72, t, { mood: d.caught ? 'happy' : 'neutral' });
    }
  }

  /** Beat 4: two chains of ten beads and the two strings they print. */
  _drawTwo(ctx, c, t) {
    const done = this._b.n >= TARGET_LEN;
    drawChainRow(ctx, c, this._a, this._layA, { r: 14, side: 10, t, charge: false });
    if (!done) drawGhostRow(ctx, c, this._layB, TARGET_LEN, 14, t);
    drawChainRow(ctx, c, this._b, this._layB, { r: 14, side: 10, t, charge: false });
    pill(ctx, c, 'chain 1', 192, this._layA.y, { bg: c.accent, size: 15, align: 'right' });
    pill(ctx, c, 'chain 2', 192, this._layB.y, { bg: done ? c.good : c.accent, size: 15, align: 'right' });
    this._drawCompareCards(ctx, c, t);
    this._drawTray(ctx, c, t);
    this._drawDish(ctx, c, t, DISH2);
    this._drawFlying(ctx, c, t);
  }

  _drawCompareCards(ctx, c, t) {
    const rows = [
      { y: 250, label: 'chain 1', codes: this._a.fromAmine(), bg: c.accent },
      { y: 308, label: 'chain 2', codes: this._b.fromAmine(), bg: c.good },
    ];
    for (const r of rows) {
      drawCard(ctx, c, CARD.x, r.y, CARD.w, 54);
      pill(ctx, c, r.label, CARD.x + 16, r.y + 16, { bg: r.bg, size: 14, align: 'left' });
      drawSeqStrip(ctx, c, r.codes, CARD.x + 20, r.y + 38, 42, { r: 10, ghost: TARGET_LEN });
    }
    // the verdict, once both strings exist
    if (this._b.n >= TARGET_LEN) {
      const same = this._b.fromAmine().join('') === this._a.fromAmine().join('');
      if (same && this._foundAt < 0) {
        const p = popAt(this._sameAt, 0);
        pill(ctx, c, 'the same sequence: the same peptide', 316, 400, { bg: c.warning, size: 15, ...(p || {}) });
        pill(ctx, c, 'put them in another order', 316, 432, {
          bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4),
        });
      } else if (this._foundAt >= 0) {
        const p = popAt(this._foundAt, 0);
        pill(ctx, c, 'same beads, a different sequence', 316, 400, { bg: c.good, size: 15, ...(p || {}) });
        pill(ctx, c, 'two different machines', 316, 432, { bg: c.good, size: 15, ...(p || {}) });
      }
    }
  }

  _drawFoot(ctx, c, t) {
    if (this._warnAt >= 0 && this._warnAt < 1.6) {
      const p = popAt(this._warnAt, 0);
      pill(ctx, c, this._warnText, 250, 494, { bg: c.warning, size: 15, ...(p || { alpha: 1 - Math.max(0, (this._warnAt - 1) / 0.6) }) });
      return;
    }
    let text = '', bg = c.accent;
    if (this.stage === S_JOIN) {
      text = this._a.n < 2 ? 'bring the two beads together' : 'catch the water';
      bg = this._a.catchable ? c.warning : c.accent;
    } else if (this.stage === S_GROW) {
      text = this._a.n < 4 ? 'a plus bead, then a minus' : this._a.n < TARGET_LEN ? 'then any six you like' : 'ten beads: read them';
      bg = this._a.n < TARGET_LEN ? c.accent : c.good;
    } else if (this.stage === S_READ) {
      text = this._a.flipped ? 'one amine end, one carboxyl end' : 'turn the chain end for end';
      bg = this._a.flipped ? c.good : c.accent;
    } else {
      const need = this._bMissing().length;
      text = need ? `chain 2: ${need} bead${need === 1 ? '' : 's'} to go` : 'the two strings side by side';
      bg = need ? c.accent : c.good;
    }
    pill(ctx, c, text, 250, 494, { bg, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
  }
}

/** Advance one of the scene's pop clocks, but only while it is still inside its
 *  own animation; past the cap it holds, so the loop can park on a settled chip. */
function tick(scene, key, cap, d) {
  const v = scene[key];
  if (v >= 0 && v < cap) scene[key] = Math.min(cap, v + d);
}

/** "1 bead", "4 beads": the number and the noun always agree. */
function beadWord(n) {
  return `${n} bead${n === 1 ? '' : 's'}`;
}
