/**
 * ChargaffScene-labelled - blk-l04-08-03-s03 (explain). The rule in five beats:
 * three samples with the pairs equal, all five with the split moving, the
 * pairs inside the double helix in 1953, one strand written into its
 * complement, and the rule itself.
 *
 * Beats (splitSteps() counts 5):
 *   0 Three  - human, cow, bacterium: A sits with T, G with C.
 *   1 Split  - all five, and the A-T : G-C share moves from sample to sample.
 *   2 Pairs  - 1953: the pairs go inside the double helix, every A faces a T.
 *   3 Write  - one strand, and the other written letter by letter.
 *   4 Rule   - the two strands, and the rule they add up to.
 *
 * Canvas: the helix turns and the second strand is written letter by letter;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawCard, pill, popAt, rr, mix, alpha, font,
} from '../shared/StoryKit.js';
import {
  SPECIES, SPECIES_BY_KEY, baseCol, partnerOf, bondsOf, pairSplit,
  drawHelix, drawStrand, STRAND_A, complement, makeStrand,
} from './ChargaffKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_THREE = 0, S_SPLIT = 1, S_PAIRS = 2, S_WRITE = 3, S_RULE = 4;

const HELIX = { x: 210, yTop: 96, yBot: 424, half: 42, r: 16 };
const STR_Y_TOP = 145, STR_Y_BOT = 240, STR_STEP = 62, STR_R = 19;
const HOLD_S = 0.9, WRITE_STEP = 0.3;

export class ChargaffSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Chargaff\'s rule: in every double-stranded sample the adenine share equals the thymine share and guanine equals ' +
    'cytosine. ' +
    'Human is 30, 30, 20, 20 and cow 29, 29, 21, 21, while bacterium is 25 of each, so what changes between ' +
    'samples is the split between the two pairs. Inside the double helix every adenine faces a thymine and every ' +
    'guanine faces a cytosine, so the strands are complementary: give one strand and the other can be written by ' +
    'swapping each letter for its partner and reading it backwards.';

  static CONTROLS = [
    { type: 'button', id: 'next', label: 'Next sample' },
    { type: 'button', id: 'write', label: 'Write the other strand' },
    { type: 'button', id: 'new', label: 'Give me a new strand' },
  ];

  constructor(container, config) {
    super(container, config);
    this._hi = 0;
    this._strand = STRAND_A;
    this._partner = complement(STRAND_A);
    this._written = 0;
    this._wait = 0;
    this._t = 0;
    this._picked = -1;
    this._newCount = 0;
    this._found = false;
  }

  // -- Model ---------------------------------------------------------------------------------

  enter(stage) {
    this._t = 0;
    this._picked = -1;
    this._newCount = 0;
    this._written = 0;
    this._wait = 0;
    // The write is finished or not; that verdict belongs to the Write beat and
    // must not ride along onto the Rule beat behind it.
    this._found = false;
  }

  isControlHidden(id) {
    if (id === 'next') return this.stage !== S_SPLIT;
    if (id === 'new' || id === 'write') return this.stage !== S_WRITE;
    return false;
  }

  isControlDisabled(id) { return id === 'write' && this._written >= this._strand.length; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'next') this._hi = (this._hi + 1) % SPECIES.length;
    else if (id === 'new') { this._newStrand(); this._restart(); }
    else if (id === 'write') this._restart();
    this.requestUiUpdate?.();
  }

  _restart() {
    this._written = 0;
    this._wait = 0;
  }

  /**
   * A fresh strand to write. The rung the learner tapped on the Pairs beat still
   * counts, but it is not enough on its own: the button is only reachable on the
   * Write beat, and enter() has cleared _picked by then, so the press counter
   * carries the seed or every press hands back the same six letters.
   */
  _newStrand() {
    this._newCount += 1;
    this._strand = makeStrand(11 + this._picked + 1000 * this._newCount, 6);
    this._partner = complement(this._strand);
  }

  pointerDown(p) {
    if (this.stage === S_PAIRS) {
      const step = (HELIX.yBot - HELIX.yTop) / 5;
      const i = Math.round((p.y - HELIX.yTop) / step);
      if (p.x < HELIX.x - 78 || p.x > HELIX.x + 78) return;
      if (i < 0 || i > 5) return;
      this._picked = this._picked === i ? -1 : i;
      return;
    }
    if (this.stage === S_WRITE && p.y > STR_Y_BOT - 44 && p.y < STR_Y_BOT + 44) this._written = this._strand.length;
  }

  update(d) {
    if (this.stage === S_PAIRS || this.stage === S_RULE) this._t += d * 0.3;
    if (this.stage !== S_WRITE) return;
    if (this._written >= this._strand.length) return;
    if (this._wait < HOLD_S) { this._wait += d; return; }
    this._written++;
    if (this._written >= this._strand.length && !this._found) {
      this._found = true;
      this.celebrate(W / 2, STR_Y_BOT, 28);
    }
  }

  busy() { return this.stage === S_WRITE && this._written < this._strand.length; }

  // -- Draw ----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_THREE) this._drawThree(ctx, c, t);
    else if (this.stage === S_SPLIT) this._drawSplit(ctx, c, t);
    else if (this.stage === S_PAIRS) this._drawPairs(ctx, c, t);
    else if (this.stage === S_WRITE) this._drawWrite(ctx, c, t);
    else this._drawRule(ctx, c, t);
  }

  /** Beat 0: three samples, each with its two pairs sitting side by side. */
  _drawThree(ctx, c, t) {
    pill(ctx, c, 'three samples, four heaps each', 20, 30, { bg: c.s5, size: 15, align: 'left' });
    const three = ['human', 'cow', 'bacterium'];
    const gx = [150, 210, 310, 370];
    for (let i = 0; i < three.length; i++) {
      const s = SPECIES_BY_KEY[three[i]];
      const y = 70 + i * 130;
      const q = popAt(this.age, 0.15 + i * 0.35);
      if (!q) continue;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, q.alpha);
      drawCard(ctx, c, 20, y, 640, 126);
      pill(ctx, c, s.name, 36, y + 22, { bg: c.labelMuted, size: 15, align: 'left' });
      for (let k = 0; k < 2; k++) {
        const base = k === 0 ? 'A' : 'G';
        for (let j = 0; j < 2; j++) {
          const b = j ? partnerOf(base) : base;
          const x = gx[k * 2 + j];
          rr(ctx, x - 26, y + 40, 52, 44, 8);
          ctx.fillStyle = mix(c.bgSurface, baseCol(c, b), j ? 0.3 : 0.8);
          ctx.fill();
          ctx.fillStyle = j ? c.label : c.bgDeep;
          ctx.font = font(c, 800, 22, true);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(s.v[b]), x, y + 63);
        }
        pill(ctx, c, base === 'A' ? 'A = T' : 'G = C', (gx[k * 2] + gx[k * 2 + 1]) / 2, y + 106, {
          bg: baseCol(c, base), size: 14,
        });
      }
      const sp = pairSplit(s.v);
      const bx = 450, bw = 190;
      this._splitBar(ctx, c, bx, y + 62, bw, sp.at, 14);
      pill(ctx, c, `A+T ${sp.at}`, bx + bw / 2, y + 106, { bg: c.s1, size: 14 });
      ctx.restore();
    }
    const q = popAt(this.age, 1.3);
    pill(ctx, c, 'every double strand: A = T, G = C', 340, 492, { bg: c.good, size: 16, ...(q || { scale: 0.7 }) });
  }

  /** The A-T share as the first part of a bar, the G-C share as the rest. */
  _splitBar(ctx, c, x, y, w, at, h) {
    rr(ctx, x, y - h / 2, w, h, 5);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.12);
    ctx.fill();
    rr(ctx, x, y - h / 2, (w * at) / 100, h, 5);
    ctx.fillStyle = c.s1;
    ctx.fill();
    rr(ctx, x + (w * at) / 100, y - h / 2, (w * (100 - at)) / 100, h, 5);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }

  /** Beat 1: all five, and the split moving. */
  _drawSplit(ctx, c, t) {
    pill(ctx, c, 'the split moves from sample to sample', 20, 30, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'A-T share', 20, 74, { bg: c.s1, size: 14, align: 'left' });
    pill(ctx, c, 'G-C share', 660, 74, { bg: c.s2, size: 14, align: 'right' });
    for (let i = 0; i < SPECIES.length; i++) {
      const sp = SPECIES[i];
      const y = 130 + i * 60;
      const on = i === this._hi;
      const q = popAt(this.age, 0.1 + i * 0.1);
      if (!q) continue;
      const at = sp.v.A + sp.v.T;
      rr(ctx, 20, y - 22, 640, 48, 9);
      ctx.fillStyle = on ? mix(c.bgSurface, c.accent, 0.24) : mix(c.bgSurface, c.bgDeep, 0.3);
      ctx.fill();
      pill(ctx, c, sp.name, 32, y + 2, { bg: on ? c.accent : c.labelMuted, size: 15, align: 'left' });
      const x0 = 170, w = 290;
      this._splitBar(ctx, c, x0, y + 2, w, at, 16);
      pill(ctx, c, `${at} / ${100 - at}`, 500, y + 2, { bg: c.labelMuted, size: 14 });
      if (on) {
        const rich = at > 55 ? 'A-T rich' : at < 45 ? 'G-C rich' : 'even split';
        pill(ctx, c, rich, 636, y + 2, {
          bg: at > 55 ? c.s1 : at < 45 ? c.s2 : c.good, size: 14, ...(q || {}),
        });
      }
    }
    pill(ctx, c, 'turn the samples: Next sample', 340, 470, { bg: c.accent, size: 15 });
  }

  /** Beat 2: 1953, the pairs inside the double helix. */
  _drawPairs(ctx, c, t) {
    pill(ctx, c, '1953', 20, 30, { bg: c.s2, size: 15, align: 'left' });
    const q = popAt(this.age, 0.2);
    pill(ctx, c, 'the pairs, inside the helix', 104, 30, { bg: c.s5, size: 15, align: 'left', ...(q || { scale: 0.8 }) });
    const rungs = [];
    for (let i = 0; i < 6; i++) rungs.push({ top: STRAND_A[i], bot: partnerOf(STRAND_A[i]) });
    drawHelix(ctx, c, rungs, { ...HELIX, t, drift: this._t });
    drawCard(ctx, c, 370, 84, 296, 352);
    pill(ctx, c, 'the six pairs', 518, 108, { bg: c.s5, size: 15 });
    for (let i = 0; i < 6; i++) {
      const y = 150 + i * 48;
      const a = rungs[i].top;
      const on = this._picked === i;
      rr(ctx, 382, y - 19, 272, 38, 9);
      ctx.fillStyle = on ? mix(c.bgSurface, c.accent, 0.24) : mix(c.bgSurface, c.bgDeep, 0.3);
      ctx.fill();
      pill(ctx, c, `${a} faces ${partnerOf(a)}`, 396, y, {
        bg: on ? (bondsOf(a) === 3 ? c.s3 : c.s1) : c.labelMuted, size: 15, align: 'left',
      });
      pill(ctx, c, `${bondsOf(a)} bonds`, 640, y, {
        bg: on ? c.warning : c.labelMuted, size: 14, align: 'right',
      });
    }
    if (this._picked < 0) {
      pill(ctx, c, 'tap a rung to name the pair', 210, 470, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    }
    const q2 = popAt(this.age, 0.7);
    pill(ctx, c, 'every base faces its pair', 210, 500, { bg: c.good, size: 16, ...(q2 || { scale: 0.7 }) });
  }

  /** Beat 3: one strand, and the other written letter by letter. */
  _drawWrite(ctx, c, t) {
    pill(ctx, c, 'one strand', 20, 30, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'swap each letter, read it backwards', 660, 30, { bg: c.s5, size: 15, align: 'right' });
    drawCard(ctx, c, 20, 70, 640, 230);
    const yMid = (STR_Y_TOP + STR_Y_BOT) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(W / 2 - 190, yMid); ctx.lineTo(W / 2 + 190, yMid);
    ctx.strokeStyle = alpha(c.labelMuted, 0.4);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.stroke();
    ctx.restore();
    drawStrand(ctx, c, this._strand, W / 2, STR_Y_TOP, { step: STR_STEP, r: STR_R, t, shown: this._strand.length });
    drawStrand(ctx, c, this._partner, W / 2, STR_Y_BOT, { step: STR_STEP, r: STR_R, t, shown: this._written, reverse: true });
    let x = 20;
    for (const txt of ['A swaps with T', 'G swaps with C', 'and read backwards']) {
      x += pill(ctx, c, txt, x, 340, { bg: c.labelMuted, size: 15, align: 'left' }).w + 8;
    }
    pill(ctx, c, `${this._written} of ${this._strand.length} written`, 644, 100, { bg: c.s5, size: 15, align: 'right' });
    if (this._written < this._strand.length) {
      pill(ctx, c, 'tap the empty strand, or press Write', 340, 410, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else {
      const q = popAt(this.age, 0.15);
      pill(ctx, c, 'one strand is enough', 340, 410, { bg: c.good, size: 16, ...(q || { scale: 0.7 }) });
    }
  }

  /** Beat 4: the two strands and the rule. */
  _drawRule(ctx, c, t) {
    pill(ctx, c, 'two strands, one message', 20, 30, { bg: c.s5, size: 15, align: 'left' });
    drawCard(ctx, c, 20, 60, 640, 300);
    drawStrand(ctx, c, this._strand, W / 2, 150, { step: STR_STEP, r: STR_R, t, shown: this._strand.length });
    drawStrand(ctx, c, this._partner, W / 2, 250, { step: STR_STEP, r: STR_R, t, shown: this._partner.length, reverse: true });
    const x0 = W / 2 - ((this._strand.length - 1) * STR_STEP) / 2;
    for (let i = 0; i < this._strand.length; i++) {
      const nb = bondsOf(this._strand[i]);
      for (let k = 0; k < nb; k++) {
        const ox = x0 + i * STR_STEP + (k - (nb - 1) / 2) * 9;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ox, 172); ctx.lineTo(ox, 228);
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.restore();
      }
    }
    const q = popAt(this.age, 0.2);
    pill(ctx, c, 'every A faces a T', 190, 320, { bg: c.s1, size: 15, ...(q || { scale: 0.7 }) });
    pill(ctx, c, 'every G faces a C', 490, 320, { bg: c.s3, size: 15, ...(q || { scale: 0.7 }) });
    const q2 = popAt(this.age, 0.8);
    pill(ctx, c, "Chargaff's rule", 340, 396, { bg: c.accent, size: 16, ...(q2 || { scale: 0.7 }) });
    pill(ctx, c, 'every double strand: A = T, G = C', 340, 436, { bg: c.good, size: 16, ...(q2 || { scale: 0.7 }) });
    pill(ctx, c, 'the counts are a fingerprint of pairing', 340, 480, {
      bg: c.s5, size: 15, ...(popAt(this.age, 1.4) || { scale: 0.7 }),
    });
  }
}
