/**
 * NucleotideBuilderScene-one-base - blk-l04-06-02-s05 (what-if). Kabir's
 * one-base world: adenine is the only ring that exists, so the coin still
 * works and nothing can be spelled. Turn the dial to put the other four back
 * and the same nucleotide carries a message as well. The real measurement is
 * beside it the whole way, and the two never agree.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the one ring on the bench, the coin it can still make, and the
 *             predict question. The dial is hidden, so the learner commits
 *             to an answer before the world is allowed to answer back.
 *   1 run   - the dial. OFF: the real five bases, and a chain whose letters
 *             vary. ON: one base, and a chain of the same letter four times.
 *             Either way the three-phosphate tail still stores a fall.
 *   2 nails - one base is enough for a coin; a message needs letters that can
 *             differ, and the real chains use four kinds; the same piece does
 *             both. The dial stays live.
 *
 * Canvas: units chain onto the spine one at a time, the end phosphate flies
 * off the tail, and the readout swaps between a message and no message.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, rr, font, drawCard, mix, darken, alpha, outBack,
  BASES, CODES, baseOf, drawUnit, drawPhosphate, drawSugar, drawNucleotide, drawTag,
  drawBase, drawMat, drawBenchBackdrop, drawStateChip, pHome, Chain, Tail,
} from './NucleotideKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

// The coin, on the left: one adenine nucleotide with the full tail.
const COIN = { x: 206, y: 250, s: 26 };
// The chain preview, on the right.
const SPINE = { x: 394, y: 176, dx: 56, s: 11, n: 4 };
const READ = { x: 394, y: 264, w: 208 };
// The two worlds' rings, on the top plank.
const SHELF_Y = 462;

export class NucleotideBuilderSceneOneBase extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A world in which adenine is the only base that exists. With that dial on, the coin still works: the adenine ' +
    'nucleotide with three phosphates still stores a fall, and letting the end phosphate go drops the tail from ' +
    'three to two. But a chain of four identical nucleotides has nothing to spell, and the readout says no ' +
    'message. With the dial off, the real five bases are back and the chain of four carries a message. One base is ' +
    'enough for a coin; a message needs letters that can differ, and the real chains use four kinds. The same piece ' +
    'does both jobs.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Only adenine exists: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Only adenine exists: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'spend', label: 'Let the end phosphate go' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._chain = new Chain({ n: SPINE.n, same: false });
    this._tail = new Tail();
    this._cheered = false;
    this._read = -1;
  }

  async setup() {
    await super.setup();
    this.mode = 'off';
    this._dialled = false;
    this._chain = new Chain({ n: SPINE.n, same: false });
    this._tail = new Tail();
    this._cheered = false;
    this._read = -1;
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    return this.stage === S_SETUP;
  }

  isControlDisabled(id) {
    // the dial stays live while a chain is still building: turning it just
    // starts a different one
    if (id === 'spend') return this._tail.busy() || this._tail.released;
    return false;
  }

  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._chain = new Chain({ n: SPINE.n, same: id === 'on' });
      this._read = -1;
    } else if (id === 'spend') {
      this._tail.release();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    const dx = p.x - (COIN.x + 2.42 * COIN.s);
    const dy = p.y - (COIN.y + 1.15 * COIN.s);
    if (dx * dx + dy * dy < 46 * 46) this._tail.release();
  }

  // -- the model --------------------------------------------------------------

  enter() {
    this._read = -1;
  }

  update(d) {
    this._chain.step(d);
    this._tail.step(d);
    if (this._chain.k >= 1 && this._read < 0) this._read = 0;
    if (this._read >= 0) this._read = Math.min(1.4, this._read + d);
    if (this._tail.released && this._tail.t >= 1 && !this._cheered) {
      this._cheered = true;
      this.celebrate(COIN.x + 90, COIN.y + 20, 24);
    }
  }

  busy() {
    return this._chain.busy() || this._tail.busy();
  }

  // -- paint ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBenchBackdrop(ctx, c, { bench: SHELF_Y });
    if (this.stage === S_SETUP) {
      this._drawSetup(ctx, c, t);
      return;
    }
    this._drawCoin(ctx, c, t);
    this._drawChain(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  /** Beat 0: the question, asked before the dial is allowed to appear. */
  _drawSetup(ctx, c, t) {
    drawMat(ctx, c, 132, 128, 416, 232);
    // one ring on the bench, and the coin it can still make
    drawBase(ctx, c, { code: 'A', x: 220, y: 200, s: 30, t, k: 1, bob: true });
    pill(ctx, c, 'A', 220, 270, { bg: c.s4, size: 15 });
    drawNucleotide(ctx, c, {
      code: 'A', nP: 3, x: 400, y: 216, s: 20, t, k: { base: 1, sugar: 1, p: [1, 1, 1] },
      charge: true, face: 'happy',
    });
    pill(ctx, c, 'one ring, and that is all', 340, 300, { bg: c.warning, size: 15 });
    pill(ctx, c, "Kabir's one-base world", 340, 70, { bg: c.warning, size: 15 });
    const p = popAt(this.age, 0.5);
    pill(ctx, c, 'predict: what can you build?', 340, 400, {
      bg: c.accent, size: 16, scale: p ? p.scale : 1 + 0.05 * Math.sin(t * 4),
      ...(p ? { alpha: p.alpha } : {}),
    });
  }

  /** The coin: one adenine nucleotide, and the fall its tail is carrying. */
  _drawCoin(ctx, c, t) {
    drawMat(ctx, c, 56, 84, 300, 330);
    const flying = this._tail.released && this._tail.t > 0;
    drawNucleotide(ctx, c, {
      code: 'A', nP: this._tail.left, x: COIN.x, y: COIN.y, s: COIN.s, t,
      k: { base: 1, sugar: 1, p: [1, 1, 1] }, charge: true, face: 'happy',
    });
    if (flying) {
      const f = outBack(this._tail.t);
      const h = pHome(3);
      const px = COIN.x + h.x * COIN.s;
      const py = COIN.y + h.y * COIN.s - 130 * f;
      drawPhosphate(ctx, c, {
        x: px, y: py, s: COIN.s, k: 1, left: false, charge: false, alpha: 1 - Math.min(1, this._tail.t * 1.5),
      });
      for (let i = 0; i < 7; i++) {
        const a = i * 1.8 + f * 2.4;
        const r = 10 + f * 24;
        ctx.beginPath();
        ctx.arc(px + Math.cos(a) * r, py + Math.sin(a) * r, 3, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? c.warning : c.good;
        ctx.fill();
      }
    }
    pill(ctx, c, 'the coin', COIN.x, 112, { bg: c.s2, size: 15 });
    if (this._tail.released && this._tail.t >= 1) {
      pill(ctx, c, 'the coin still works', COIN.x, 394, { bg: c.good, size: 15 });
    } else {
      pill(ctx, c, 'tap the tail, or use the bench', COIN.x, 394, {
        bg: c.accent, size: 15, scale: this._tail.busy() ? 1 : 1 + 0.04 * Math.sin(t * 5),
      });
    }
  }

  /** The chain: the next module, previewed. The readout is the point. */
  _drawChain(ctx, c, t) {
    drawMat(ctx, c, 372, 84, 252, 330);
    const same = this._chain.same;
    pill(ctx, c, same ? 'one kind of unit' : 'four kinds of unit', 498, 112, {
      bg: same ? c.warning : c.good, size: 15,
    });
    const codes = this._chain.codes;
    for (let i = 0; i < SPINE.n; i++) {
      const x = SPINE.x + i * SPINE.dx;
      const on = i < this._chain.built;
      if (i > 0) {
        ctx.beginPath();
        ctx.moveTo(x - SPINE.dx + 2.42 * SPINE.s, SPINE.y + 1.15 * SPINE.s);
        ctx.lineTo(x - 2, SPINE.y + 1.15 * SPINE.s);
        ctx.strokeStyle = alpha(c.stroke, 0.9);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawUnit(ctx, c, x, SPINE.y, SPINE.s, codes[i], { t, k: on ? 1 : 0, alpha: on ? 1 : 0.25 });
      pill(ctx, c, codes[i], x, SPINE.y + 52, {
        bg: on ? c[baseOf(codes[i]).col] : c.raised, ink: on ? c.bgDeep : c.labelMuted, size: 14,
      });
    }
    drawCard(ctx, c, READ.x, READ.y, READ.w, 84);
    pill(ctx, c, 'the readout', READ.x + 12, READ.y, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._read >= 0) {
      const p = popAt(this._read, 0);
      pill(ctx, c, same ? 'no message' : 'a message', READ.x + READ.w / 2, READ.y + 50, {
        bg: same ? c.bad : c.good, size: 16, ...p,
      });
    } else {
      pill(ctx, c, 'reading...', READ.x + READ.w / 2, READ.y + 50, { bg: c.raised, ink: c.label, size: 15 });
    }
    pill(ctx, c, same ? 'nothing to spell' : 'letters to read', 498, READ.y + 118, {
      bg: same ? c.warning : c.accent, size: 15,
    });
  }

  _drawChips(ctx, c, t) {
    const same = this._chain.same;
    drawStateChip(ctx, c, same ? "Kabir's one-base world" : 'the real five bases',
      same ? c.warning : null);
    if (!this._dialled && !this.busy()) {
      pill(ctx, c, 'turn the dial', W - 20, 32, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this.stage !== S_NAILS) {
      pill(ctx, c, same ? 'one kind of letter' : 'four kinds of letter', W - 20, 32, {
        bg: same ? c.warning : c.good, size: 15, align: 'right',
      });
      return;
    }
    const chips = [
      ['one base: a coin', c.s2, 0],
      ['four: a message', c.s3, 0.4],
      ['same piece, both jobs', c.s5, 0.8],
    ];
    let x = 22;
    for (const [txt, col, at] of chips) {
      const p = popAt(this._read, at);
      if (p) x += pill(ctx, c, txt, x, 440, { bg: col, size: 15, align: 'left', ...p }).w + 8;
    }
  }
}
