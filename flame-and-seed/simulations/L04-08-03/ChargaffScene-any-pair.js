/**
 * ChargaffScene-any-pair - blk-l04-08-03-s05 (what-if). Kabir's world, where any
 * base can face any base: predict what Chargaff's balance shows there, then
 * turn the dial. With the rule on, the four shares wander apart in every
 * sample, the helix bulges and pinches (big faces big, small faces small), and
 * one strand no longer pins down the other.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup - Kabir and the four loose bases, the shares all still ?, and the
 *              learner's own prediction. No controls.
 *   1 run   - the OFF/ON dial. OFF is the real world; ON is Kabir's, and the
 *              board re-rolls for seven seconds before it settles.
 *   2 nails - the board stays, the prediction is marked, the takeaway pops.
 *
 * Canvas: the helix bulges and pinches and the shares re-roll; labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawCard, pill, popAt, rr, mix, alpha, mulberry32,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  BASES, SPECIES_BY_KEY, baseCol, isBig, partnerOf, drawHelix, drawStrand,
  drawBaseToken, mark, STRAND_A, complement,
} from './ChargaffKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const HEAD = { x: 14, y: 20, w: 652, h: 76 };
const ROWS = ['human', 'cow', 'bacterium'];
const ROWY = 98, ROWW = 300;
const HELIX = { x: 500, yTop: 108, yBot: 302, r: 12 };
const BOX = { x: 20, y: 358, w: 644, h: 150 };
const STR_TOP = 390, STR_BOT = 440, STR_STEP = 76, STR_R = 17;
const PRED = [
  { key: 'pairs', text: 'A = T, G = C' },
  { key: 'none', text: 'nothing matches' },
  { key: 'even', text: 'all four equal' },
];
const WANDER_S = 7, REROLL_S = 0.45;

export class ChargaffSceneAnyPair extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A world in which any base can face any base. Predict first, then turn the dial. In the real world the adenine ' +
    'share equals the thymine share and guanine equals cytosine in every double-stranded sample, the helix is the same ' +
    'width at every rung, and one strand pins the other down to a single partner. With any-pair pairing on, the four ' +
    'shares wander apart and nothing makes them match, the helix bulges where a big base faces a big one and pinches where a small one ' +
    'faces a small one, and one strand of six letters leaves 4096 possible partners instead of one.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Any base can face any base: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Any base can face any base: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'write', label: 'Write the other strand' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._pick = null;
    this._written = 0;
    this._writing = false;
    this._writeWait = 0;
    this._failed = false;
    this._found = false;
    this._t = 0;
    this._wT = WANDER_S;
    this._reroll = 0;
    this._shares = this._realShares();
    this._rungs = this._buildRungs(3);
  }

  // -- The two worlds ------------------------------------------------------------------------

  _realShares() {
    const out = {};
    for (const k of ROWS) out[k] = { ...SPECIES_BY_KEY[k].v };
    return out;
  }

  /** Rung partners: each base's own partner, or any base at all in Kabir's world. */
  _buildRungs(seed) {
    const rnd = mulberry32(seed);
    return STRAND_A.split('').map((b) => ({
      top: b,
      bot: this.mode === 'on' ? BASES[Math.floor(rnd() * 4)] : partnerOf(b),
    }));
  }

  /** Rung half-width: one big with one small is 28, big with big bulges to 36, small with small pinches to 20. */
  _halfOf(r) {
    const big = (isBig(r.top) ? 1 : 0) + (isBig(r.bot) ? 1 : 0);
    return big === 2 ? 38 : big === 0 ? 22 : 30;
  }

  /** The same width, eased between rungs so the backbones stay smooth. */
  _halfAt(i) {
    const n = this._rungs.length;
    const j = Math.max(0, Math.min(n - 1, Math.floor(i)));
    const a = this._halfOf(this._rungs[j]);
    const b = this._halfOf(this._rungs[Math.min(n - 1, j + 1)]);
    return a + (b - a) * (i - j);
  }

  /** Four shares that add to 100 and in which no two are equal. */
  _rollShares(rnd) {
    const lo = 13, hi = 45;
    for (let attempt = 0; attempt < 80; attempt++) {
      const v = [0, 1, 2].map(() => lo + Math.floor(rnd() * (hi - lo + 1)));
      const sum = v[0] + v[1] + v[2];
      if (sum < 100 - hi || sum > 100 - lo) continue;
      const all = [...v, 100 - sum];
      if (new Set(all).size === 4) return { A: all[0], T: all[1], G: all[2], C: all[3] };
    }
    return { A: 30, T: 24, G: 27, C: 19 };
  }

  _setDial(id) {
    this.mode = id;
    this._dialled = true;
    this._rungs = this._buildRungs(id === 'on' ? 3 : 11);
    this._written = 0;
    this._writing = false;
    this._failed = false;
    if (id === 'on') {
      const rnd = mulberry32(19);
      for (const k of ROWS) this._shares[k] = this._rollShares(rnd);
      this._wT = 0;
      this._reroll = REROLL_S;
    } else {
      this._shares = this._realShares();
      this._wT = WANDER_S;
    }
  }

  // -- Model ---------------------------------------------------------------------------------

  enter(stage) {
    this._t = 0;
    if (stage === S_SETUP) { this._pick = null; this._dialled = false; }
    if (stage === S_NAILS && !this._dialled) this._setDial('on');
  }

  isControlHidden() { return this.stage === S_SETUP; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') this._setDial(id);
    else if (id === 'write') {
      if (this.mode === 'on') { this._failed = true; this._written = 0; this._writing = false; }
      else { this._failed = false; this._written = 0; this._writing = true; this._writeWait = 0; }
    }
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (this.stage !== S_SETUP) return;
    if (p.y < 356 || p.y > 442) return;
    const i = Math.floor((p.x - 20) / 220);
    if (i < 0 || i > 2) return;
    this._pick = PRED[i].key;
  }

  update(d) {
    if (this.stage !== S_SETUP) this._t += d * 0.3;
    // The shares wander, then hold: no two of them ever match.
    if (this._wT >= 0 && this._wT < WANDER_S) {
      this._wT = Math.min(WANDER_S, this._wT + d);
      this._reroll += d;
      if (this._reroll >= REROLL_S) {
        this._reroll = 0;
        const rnd = mulberry32(Math.round(this._wT * 100) + 5);
        this._shares[ROWS[Math.floor(this._wT / REROLL_S) % ROWS.length]] = this._rollShares(rnd);
      }
    }
    if (!this._writing) return;
    this._writeWait += d;
    if (this._writeWait < 0.3) return;
    this._writeWait = 0;
    this._written++;
    if (this._written >= STRAND_A.length) {
      this._writing = false;
      if (!this._found) { this._found = true; this.celebrate(W / 2, STR_BOT, 26); }
    }
  }

  busy() {
    if (this._wT >= 0 && this._wT < WANDER_S) return true;
    return this._writing;
  }

  // -- Draw ----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawHead(ctx, c, t);
    this._drawBoard(ctx, c, t);
    if (this.stage === S_SETUP) this._drawPredict(ctx, c, t);
    else { this._drawHelix(ctx, c, t); this._drawWriter(ctx, c, t); }
    if (this.stage === S_NAILS) this._drawNails(ctx, c, t);
  }

  _drawHead(ctx, c, t) {
    drawCard(ctx, c, HEAD.x, HEAD.y, HEAD.w, HEAD.h);
    const q = popAt(this.age, 0.1);
    pill(ctx, c, "Kabir's rule", 32, HEAD.y + 20, { bg: c.s2, size: 15, align: 'left', ...(q || { scale: 0.8 }) });
    const nails = this.stage === S_NAILS;
    pill(ctx, c, nails ? 'choosy pairing = a template' : 'any base faces any base', 32, HEAD.y + 52, {
      bg: nails ? c.good : c.labelMuted, size: 15, align: 'left',
    });
    drawKabir(ctx, c, 610, HEAD.y + 82, 0.6, this.mode === 'on' ? 'proud' : 'think', t);
    if (this.stage === S_SETUP) return;
    const cx = 400, cy = HEAD.y + 38, r = 26;
    ctx.beginPath(); ctx.arc(cx, cy + 4, r, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.1); ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 4; ctx.stroke();
    const on = this.mode === 'on';
    const a = on ? Math.PI : 0;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8));
    ctx.strokeStyle = on ? c.bad : c.good;
    ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.label; ctx.fill();
    pill(ctx, c, 'real', cx - 80, cy, { bg: on ? c.labelMuted : c.good, size: 14 });
    pill(ctx, c, 'any pair', cx + 86, cy, { bg: on ? c.bad : c.labelMuted, size: 14 });
  }

  _drawBoard(ctx, c, t) {
    const h = 60, step = 68;
    const known = this.stage !== S_SETUP;
    for (let i = 0; i < ROWS.length; i++) {
      const k = ROWS[i];
      const y = ROWY + i * step;
      rr(ctx, 20, y, ROWW, h, 10);
      ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.3);
      ctx.fill();
      const live = this._wT < WANDER_S;
      pill(ctx, c, SPECIES_BY_KEY[k].name, 32, y + 18, {
        bg: live ? c.warning : c.labelMuted, size: 14, align: 'left',
      });
      let x = 32;
      const v = this._shares[k];
      for (const b of BASES) {
        x += pill(ctx, c, known ? `${b} ${v[b]}` : `${b} ?`, x, y + 44, {
          bg: known ? baseCol(c, b) : c.labelMuted, size: 14, align: 'left',
        }).w + 4;
      }
    }
    if (this.stage === S_NAILS) return;
    const sy = ROWY + 2 * step + h + 26;
    if (!known) pill(ctx, c, 'nothing weighed yet', 170, sy, { bg: c.labelMuted, size: 15 });
    else if (this._wT < WANDER_S) pill(ctx, c, 'the shares wander', 170, sy, { bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 6) });
    else if (this.mode === 'on') pill(ctx, c, 'nothing makes them match', 170, sy, { bg: c.bad, size: 15 });
    else pill(ctx, c, 'A = T, G = C', 170, sy, { bg: c.good, size: 15 });
  }

  _drawPredict(ctx, c, t) {
    pill(ctx, c, 'what does the balance show?', 500, 120, {
      bg: c.warning, size: 16, ...(popAt(this.age, 0.3) || { scale: 0.8 }),
    });
    const pos = [[380, 230], [460, 230], [540, 230], [620, 230]];
    BASES.forEach((b, i) => {
      const x = pos[i][0];
      drawBaseToken(ctx, c, b, x, 230, 26, t, {});
      pill(ctx, c, '?', x, 292, { bg: c.labelMuted, size: 14 });
    });
    for (let i = 0; i < PRED.length; i++) {
      const x = 20 + i * 220;
      const on = this._pick === PRED[i].key;
      rr(ctx, x, 356, 200, 86, 10);
      ctx.fillStyle = on ? mix(c.bgSurface, c.accent, 0.3) : mix(c.bgSurface, c.bgDeep, 0.3);
      ctx.fill();
      if (on) { ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke(); }
      pill(ctx, c, PRED[i].text, x + 100, 384, { bg: on ? c.accent : c.labelMuted, size: 15 });
      pill(ctx, c, on ? 'your answer' : 'tap to answer', x + 100, 418, {
        bg: on ? c.accent : c.labelMuted, size: 14,
      });
    }
    if (this._pick) pill(ctx, c, 'now turn the dial', 340, 480, { bg: c.good, size: 16, ...(popAt(this.age, 0) || {}) });
    else pill(ctx, c, 'predict first: tap an answer', 340, 480, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _drawHelix(ctx, c, t) {
    const on = this.mode === 'on';
    const step = (HELIX.yBot - HELIX.yTop) / (this._rungs.length - 1);
    drawHelix(ctx, c, this._rungs, { ...HELIX, t, drift: this._t, halfAt: (i) => this._halfAt(i), showBonds: !on });
    let wide = -1, narrow = -1;
    for (let i = 0; i < this._rungs.length; i++) {
      const h = this._halfAt(i);
      if (on && h === 38) wide = i;
      if (on && h === 22) narrow = i;
    }
    for (let i = 0; i < this._rungs.length; i++) {
      const y = HELIX.yTop + i * step;
      const r = this._rungs[i];
      pill(ctx, c, on ? `${r.top} - ${r.bot}` : `${r.top} = ${r.bot}`, 660, y, {
        bg: on ? c.labelMuted : baseCol(c, r.top), size: 14, align: 'right',
      });
      if (i === wide) pill(ctx, c, 'bulge', 388, y, { bg: c.bad, size: 14, align: 'right' });
      if (i === narrow) pill(ctx, c, 'pinch', 388, y, { bg: c.warning, size: 14, align: 'right' });
    }
    if (this.stage !== S_NAILS) {
      pill(ctx, c, on ? 'big faces big, small faces small' : 'one big, one small, every rung', 500, 336, {
        bg: on ? c.bad : c.s5, size: 15,
      });
    }
  }

  _drawWriter(ctx, c, t) {
    drawCard(ctx, c, BOX.x, BOX.y, BOX.w, BOX.h);
    const on = this.mode === 'on';
    const partner = complement(STRAND_A);
    drawStrand(ctx, c, STRAND_A, W / 2, STR_TOP, { step: STR_STEP, r: STR_R, t, shown: STRAND_A.length });
    drawStrand(ctx, c, partner, W / 2, STR_BOT, { step: STR_STEP, r: STR_R, t, shown: on ? 0 : this._written, reverse: true });
    if (on && this._failed) {
      let x = 20;
      x += pill(ctx, c, 'no partner can be written', x, 478, { bg: c.bad, size: 16, align: 'left' }).w + 10;
      pill(ctx, c, '4096 strands fit this one', x, 478, { bg: c.labelMuted, size: 14, align: 'left' });
    } else if (!on && this._written >= partner.length) {
      pill(ctx, c, 'one strand, one partner', 340, 478, { bg: c.good, size: 16, ...(popAt(this.age, 0.1) || { scale: 0.7 }) });
    } else {
      pill(ctx, c, on ? 'write it: nothing fits' : 'write the other strand', 340, 478, {
        bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5),
      });
    }
  }

  _drawNails(ctx, c, t) {
    const q = popAt(this.age, 0.1);
    if (!this._pick) {
      pill(ctx, c, 'no prediction made', 20, 332, { bg: c.labelMuted, size: 14, align: 'left', ...(q || { scale: 0.8 }) });
      return;
    }
    // The verdict is judged against the world on the board, and the pill names
    // that world rather than asserting the opposite of what the learner can see:
    // a prediction that predicted the real world's rule must not be told, in the
    // frame above four unmatching heaps, that the pairs still match.
    const on = this.mode === 'on';
    const ok = on ? this._pick === 'none' : this._pick === 'pairs';
    const shown = on ? 'nothing makes them match' : 'the pairs still match';
    mark(ctx, c, 32, 332, ok, 11);
    pill(ctx, c, `you said: ${PRED.find((p) => p.key === this._pick).text}`, 52, 332, {
      bg: c.labelMuted, size: 14, align: 'left', ...(q || { scale: 0.8 }),
    });
    const q2 = popAt(this.age, 0.5);
    pill(ctx, c, ok ? `right: ${shown}` : shown, 664, 332, {
      bg: ok ? c.good : c.warning, size: 15, align: 'right', ...(q2 || { scale: 0.8 }),
    });
  }
}
