/**
 * PickTheSwitchesScene-labelled - blk-l06-06-04-s03 (explain). The lesson in
 * five pictures, one per paragraph: the copyist cannot land on a promoter
 * alone; an enhancer is thousands of letters away and the DNA loops to reach
 * it; the chromatin sits above all of that; a muscle cell and a nerve cell are
 * the same tape set differently; and the three levers, named.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Factors - three proteins on the same control sequence. Tap them in and
 *                out; the rate follows, and the copyist lands or does not.
 *   1 Enhancer- the same gene, with a factor thousands of letters away on an
 *                enhancer. Tap the tape to loop the DNA and let it touch the
 *                copyist; then one gene, three readers: on in muscle, off in
 *                nerve, on again in a wound.
 *   2 Chromatin- the same stretch twice, once wound tight and once loose, with
 *                the same factor on both. Tap a stretch to send the copyist
 *                there: it bounces off the tight one.
 *   3 Cells   - a muscle cell and a nerve cell side by side, and the three
 *                rows that make them different. Tap a row to light it.
 *   4 Levers  - the three levers on one gene, and the punchline.
 *
 * Canvas: the DNA looping, factors gripping and letting go, the copyist landing
 * or bouncing off, and letters coming off a gene being read. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawCard } from '../shared/StoryKit.js';
import {
  LOC, FACTORS3, rateFor, drawLocus, rateChip3, rateBar, drawTape, drawPad, drawPromoter,
  drawGeneBody, drawFactor, drawCellWithNucleus, drawCopyist, drawRegionSign,
  mix, alpha, darken, lighten, rr, leader,
} from './SwitchKit.js';

const S_FACTORS = 0, S_ENHANCER = 1, S_CHROMATIN = 2, S_CELLS = 3, S_LEVERS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_FACTORS, dwellMs: null }],
  [{ idx: S_ENHANCER, dwellMs: null }],
  [{ idx: S_CHROMATIN, dwellMs: null }],
  [{ idx: S_CELLS, dwellMs: null }],
  [{ idx: S_LEVERS, dwellMs: null }],
];

const BOX = {
  gene: { x: 16, y: 44, w: 648, h: 244 },     // 44..288: the gene, blown up
  mid: { x: 16, y: 296, w: 648, h: 132 },     // 296..428: what this beat compares
  low: { x: 16, y: 434, w: 648, h: 70 },      // 434..504: the reading
};
const SLOT = [124, 340, 556];                  // the three columns of the mid card
const REPLAY_S = 3.3;

/** The three readers of one gene: on in muscle, off in nerve, on again in a wound. */
const READERS = [
  { label: 'muscle', col: 's1', on: true, why: 'muscle factor' },
  { label: 'nerve', col: 's5', on: false, why: 'no factor' },
  { label: 'wound', col: 's4', on: true, why: 'wound factor' },
];
/** The three rows that make a muscle cell and a nerve cell different. */
const ROWS = [
  { label: 'muscle', col: 's1', muscle: 'loose, factor on', nerve: 'wound tight' },
  { label: 'nerve', col: 's5', muscle: 'wound tight', nerve: 'loose, factor on' },
  { label: 'housekeeping', col: 's8', muscle: 'loose, always', nerve: 'loose, always' },
];
const LEVERS = [
  { label: 'factors', col: 's3', sil: 0, note: 'grip near the gene' },
  { label: 'enhancers', col: 's4', sil: 2, note: 'loop from far away' },
  { label: 'chromatin', col: 's8', sil: 5, note: 'what can switch' },
];

export class PickTheSwitchesSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One gene, blown up. The copyist cannot land on the promoter by itself: a helper protein on the control sequence '
    + 'just before the gene takes the copying rate to full speed, a hinderer shuts it out altogether, and a third '
    + 'one that grips the same DNA and does nothing leaves the rate exactly where it was. The rate is set by which '
    + 'factors are bound at once. Some of the sequences a factor grips '
    + 'are thousands of letters away, on an enhancer, and the DNA loops so that a factor bound there touches the '
    + 'copyist at the promoter. One gene can carry several, read by different factors, so the same gene is on in '
    + 'muscle, off in nerve, and on again in a wound. Above all of that sits the chromatin: a region wound tight is '
    + 'unreadable whatever factors are around, and a cell keeps that setting for life. A muscle cell has its muscle '
    + 'regions loose with their factors present and its nerve regions wound tight; a nerve cell is the reverse; '
    + 'housekeeping genes are loose in both. Transcription factors set the rate, enhancers reach the promoter from far '
    + 'away, chromatin decides what can be switched at all, and a cell type is a switch setting.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Show it again' }];

  constructor(container, config) {
    super(container, config);
    this._near = ['helper'];
    this._enh = ['helper'];
    this._looped = 1;
    this._stretch = 1;
    this._row = -1;
    this._replay = -1;
    this._lever = -1;
  }

  get _rate() { return rateFor(this._near); }
  /** On the enhancer beat the factor far away is what touches the copyist. */
  get _shownRate() { return this.stage === S_ENHANCER && this._looped > 0.5 ? 1 : this._rate; }

  enter(stage) {
    this._replay = -1;
    this._lever = -1;
    // The loop and the stretch each belong to one beat and are read by nothing
    // on any other, so both start from the same place on every beat. Left to
    // carry over they would hold whatever the previous beat happened to leave,
    // which is how a beat comes to look different depending on the way in.
    this._looped = 0;
    this._stretch = 0;
    if (stage === S_FACTORS) { this._near = ['helper']; this._stretch = 1; }
    if (stage === S_ENHANCER) { this._near = []; this._enh = ['helper']; this._looped = 1; }
    if (stage === S_CHROMATIN) { this._near = ['helper']; this._stretch = 0; this._looped = 0; }
    if (stage === S_CELLS) { this._row = -1; }
    if (stage === S_LEVERS) { this._near = ['helper']; this._replay = 0; }
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage !== S_LEVERS; }
  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id) || id !== 'again') return;
    this._lever = -1;
    this._replay = 0;
    this.requestUiUpdate?.();
  }

  // -- the learner -------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_FACTORS) {
      FACTORS3.forEach((f, i) => {
        if (inBox(p, { x: SLOT[i] - 100, y: 326, w: 200, h: 96 })) {
          this._near = this._near.includes(f.key)
            ? this._near.filter((k) => k !== f.key)
            : [...this._near, f.key];
          this.requestUiUpdate?.();
        }
      });
      return;
    }
    if (this.stage === S_ENHANCER) {
      if (p.y >= BOX.gene.y + 40 && p.y <= BOX.gene.y + 220) {
        this._looped = this._looped > 0.5 ? 0 : 1;
        this.requestUiUpdate?.();
        return;
      }
      READERS.forEach((r, i) => {
        if (p.x >= SLOT[i] - 100 && p.x <= SLOT[i] + 100 && p.y >= 330 && p.y <= 420) {
          r.on = !r.on;
          this.requestUiUpdate?.();
        }
      });
      return;
    }
    if (this.stage === S_CHROMATIN) {
      for (let i = 0; i < 2; i++) {
        if (inBox(p, { x: 28 + i * 332, y: 98, w: 316, h: 184 })) {
          this._stretch = i;
          this.requestUiUpdate?.();
          return;
        }
      }
      return;
    }
    if (this.stage === S_CELLS) {
      ROWS.forEach((r, i) => {
        const y = 352 + i * 34;
        if (p.x >= 20 && p.x <= 660 && p.y >= y - 17 && p.y <= y + 17) {
          this._row = this._row === i ? -1 : i;
          this.requestUiUpdate?.();
        }
      });
    }
  }

  update(d) {
    if (this.stage !== S_LEVERS || this._replay < 0) return;
    if (this._replay >= REPLAY_S) return;         // the clock stops at the end
    this._replay += d;
    const k = Math.floor(this._replay / 1.05);
    if (k === this._lever || k > 3) return;
    this._lever = k;
    if (k === 0) this._near = ['helper'];
    if (k === 1) { this._near = []; this._looped = 1; }
    if (k === 2) { this._looped = 0; this._near = []; this._stretch = 0; }
    if (k === 3) {
      this._replay = REPLAY_S;
      this.celebrate(BOX.low.x + BOX.low.w / 2, BOX.low.y + 24, 26);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this.stage === S_LEVERS && this._replay >= 0 && this._replay < REPLAY_S; }

  // -- the frame ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_FACTORS) return this._factors(ctx, c, t);
    if (this.stage === S_ENHANCER) return this._enhancer(ctx, c, t);
    if (this.stage === S_CHROMATIN) return this._chromatin(ctx, c, t);
    if (this.stage === S_CELLS) return this._cells(ctx, c, t);
    return this._levers(ctx, c, t);
  }

  // -- beat 0: the copyist needs a shape to land on -----------------------------------

  _factors(ctx, c, t) {
    const G = BOX.gene;
    drawLocus(ctx, c, G, { tapeY: G.y + 152, near: this._near, enh: [], loop: 0, rate: this._rate, t });
    this._copyist(ctx, c, G.x + LOC.prom, G.y + 84, this._rate, t);
    pill(ctx, c, 'the copyist cannot land alone', G.x + 190, G.y + 26, { bg: c.s5, size: 15 });
    pill(ctx, c, 'tap to bind', G.x + G.w - 14, G.y + 26, {
      bg: c.accent, size: 14, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
    });
    const M = BOX.mid;
    drawCard(ctx, c, M.x, M.y, M.w, M.h);
    pill(ctx, c, 'which factors are bound', M.x + 14, M.y + 20, { bg: c.accent, size: 14, align: 'left' });
    const bound = this._near.length
      ? this._near.map((k) => FACTORS3.find((f) => f.key === k).label).join(' + ')
      : 'none bound';
    pill(ctx, c, `bound: ${bound}`, M.x + M.w - 14, M.y + 20, {
      bg: this._near.length ? c.s3 : mix(c.bgSurface, c.labelMuted, 0.82),
      ink: this._near.length ? c.bgDeep : c.label, size: 14, align: 'right',
    });
    FACTORS3.forEach((f, i) => {
      const on = this._near.includes(f.key);
      const x = SLOT[i];
      if (on) {
        ctx.save();
        rr(ctx, x - 34, M.y + 36, 68, 34, 11);
        ctx.fillStyle = mix(c.bgSurface, c[f.col], 0.3);
        ctx.fill();
        ctx.restore();
      }
      drawFactor(ctx, c, x, M.y + 52, 0.82, t, {
        col: c[f.col], sil: f.sil, bound: on ? 1 : 0, face: on ? 'happy' : null,
      });
      pill(ctx, c, f.label, x, M.y + 84, { bg: on ? c[f.col] : mix(c.bgSurface, c.labelMuted, 0.82), size: 15 });
      pill(ctx, c, f.says, x, M.y + 110, { bg: c.bgSurface, ink: on ? c.label : c.labelMuted, size: 14 });
    });
    this._rateCard(ctx, c, t);
  }

  _rateCard(ctx, c, t) {
    const L = BOX.low;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    pill(ctx, c, 'the copying rate', L.x + 14, L.y + 28, { bg: c.accent, size: 14, align: 'left' });
    rateBar(ctx, c, L.x + 200, L.y + 21, 210, 15, this._rate);
    pill(ctx, c, 'below this it cannot land', L.x + 231, L.y + 54, {
      bg: c.bgSurface, ink: c.labelMuted, size: 14,
    });
    rateChip3(ctx, c, this._rate, L.x + L.w - 14, L.y + 22, { size: 15, align: 'right' });
  }

  // -- beat 1: the enhancer, and the loop ---------------------------------------------

  _enhancer(ctx, c, t) {
    const G = BOX.gene;
    drawLocus(ctx, c, G, { tapeY: G.y + 166, near: this._near, enh: this._enh, loop: this._looped, rate: this._shownRate, t });
    this._copyist(ctx, c, G.x + LOC.prom, G.y + 108, this._shownRate, t);
    pill(ctx, c, 'thousands of letters away', G.x + 170, G.y + 24, { bg: c.s4, size: 14 });
    leader(ctx, G.x + 118, G.y + 38, G.x + LOC.enhPad, G.y + 144, alpha(c.s4, 0.85));
    if (this._looped > 0.5) {
      pill(ctx, c, 'the DNA loops until it touches', G.x + G.w - 14, G.y + 24, { bg: c.good, size: 15, align: 'right' });
    } else {
      pill(ctx, c, 'tap the tape: loop it', G.x + G.w - 14, G.y + 24, {
        bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
    const M = BOX.mid;
    drawCard(ctx, c, M.x, M.y, M.w, M.h);
    pill(ctx, c, 'one gene, three readers', M.x + 14, M.y + 20, { bg: c.accent, size: 14, align: 'left' });
    READERS.forEach((r, i) => {
      const x = SLOT[i];
      drawTape(ctx, c, x - 48, M.y + 58, 96, 20, c.s1);
      drawFactor(ctx, c, x - 10, M.y + 40, 0.42, t, {
        col: r.on ? c[r.col] : mix(c.bgSurface, c.labelMuted, 0.7), sil: 1, bound: r.on ? 1 : 0,
        face: r.on ? 'happy' : null,
      });
      drawGeneBody(ctx, c, x + 2, M.y + 58, 34, 18, r.on, t);
      pill(ctx, c, r.on ? 'on' : 'off', x, M.y + 86, { bg: r.on ? c.good : c.bad, size: 14 });
      pill(ctx, c, r.why, x, M.y + 110, { bg: c.bgSurface, ink: c.labelMuted, size: 14 });
    });
    const on = READERS.filter((r) => r.on).length;
    pill(ctx, c, `${on} of 3 readers on`, BOX.low.x + 200, BOX.low.y + 28, { bg: c.good, size: 15 });
    pill(ctx, c, 'tap a gene to switch its reader', BOX.low.x + BOX.low.w - 14, BOX.low.y + 28, {
      bg: c.accent, size: 15, align: 'right',
    });
  }

  // -- beat 2: the chromatin sits above all of it ---------------------------------------

  _chromatin(ctx, c, t) {
    const G = BOX.gene;
    drawCard(ctx, c, G.x, G.y, G.w, G.h);
    pill(ctx, c, 'same factor on both, different winding', G.x + 190, G.y + 26, { bg: c.s5, size: 15 });
    pill(ctx, c, 'tap a stretch', G.x + G.w - 14, G.y + 26, {
      bg: c.accent, size: 14, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
    });
    for (let i = 0; i < 2; i++) {
      const loose = i === 1;
      const bx = G.x + 24 + i * 332;
      const bw = 300;
      const sel = this._stretch === i;
      const top = G.y + 52;
      if (sel) {
        ctx.save();
        rr(ctx, bx - 5, top - 5, bw + 10, 186, 13);
        ctx.fillStyle = mix(c.bgSurface, c.accent, 0.18);
        ctx.fill();
        ctx.restore();
      }
      drawCard(ctx, c, bx, top, bw, 176);
      const y = top + 92;
      drawTape(ctx, c, bx + 18, y, bw - 36, 26, c.s1);
      if (!loose) {
        ctx.save();
        ctx.beginPath();
        for (let j = 0; j <= 64; j++) {
          const u = j / 64;
          const px = bx + 24 + u * (bw - 48);
          const py = y + Math.sin(u * Math.PI * 8) * 14;
          j ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.strokeStyle = darken(c.s8, 0.12);
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }
      drawFactor(ctx, c, bx + 62, y - 26, 0.54, t, {
        col: c.s3, sil: 0, bound: 1, face: loose ? 'happy' : null,
      });
      if (sel) this._copyist(ctx, c, bx + 196, y - 50, loose ? 1 : 0, t, loose ? 'happy' : 'oops', true, 18);
      pill(ctx, c, loose ? 'loose' : 'wound tight', bx + bw / 2, y + 34, { bg: loose ? c.s3 : c.s8, size: 15 });
      pill(ctx, c, !sel ? 'not this one' : loose ? 'lands and reads' : 'bounces off', bx + bw / 2, y + 62, {
        bg: !sel ? mix(c.bgSurface, c.labelMuted, 0.82) : loose ? c.good : c.bad, size: 14,
      });
    }
    pill(ctx, c, 'a cell keeps this setting for life', BOX.mid.x + BOX.mid.w / 2, BOX.mid.y + 40, { bg: c.s5, size: 15 });
    pill(ctx, c, 'set while the cell develops', BOX.mid.x + BOX.mid.w / 2, BOX.mid.y + 70, {
      bg: c.bgSurface, ink: c.labelMuted, size: 14,
    });
    pill(ctx, c, 'tight wins', BOX.low.x + 200, BOX.low.y + 28, { bg: c.good, size: 15 });
    pill(ctx, c, 'the factor was on it all along', BOX.low.x + BOX.low.w - 14, BOX.low.y + 28, {
      bg: c.s3, size: 15, align: 'right',
    });
  }

  // -- beat 3: two cells, one tape ---------------------------------------------------------

  _cells(ctx, c, t) {
    const G = BOX.gene;
    drawCard(ctx, c, G.x, G.y, G.w, G.h);
    pill(ctx, c, 'same tape, different pages open', G.x + 200, G.y + 26, { bg: c.s5, size: 15 });
    pill(ctx, c, 'tap a row', G.x + G.w - 14, G.y + 26, { bg: c.accent, size: 14, align: 'right' });
    this._cellAt(ctx, c, G.x + 168, G.y + 136, 0, t);
    this._cellAt(ctx, c, G.x + 480, G.y + 136, 1, t);
    pill(ctx, c, 'muscle loose', G.x + 168, G.y + 66, { bg: c.s3, size: 14 });
    pill(ctx, c, 'nerve tight', G.x + 480, G.y + 66, { bg: c.s8, size: 14 });
    pill(ctx, c, 'a muscle cell', G.x + 168, G.y + 222, { bg: c.s1, size: 15 });
    pill(ctx, c, 'a nerve cell', G.x + 480, G.y + 222, { bg: c.s5, size: 15 });
    const M = BOX.mid;
    drawCard(ctx, c, M.x, M.y, M.w, M.h);
    pill(ctx, c, 'in a', M.x + 14, M.y + 20, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, 'muscle cell', M.x + 300, M.y + 20, { bg: c.s1, size: 14 });
    pill(ctx, c, 'nerve cell', M.x + 520, M.y + 20, { bg: c.s5, size: 14 });
    ROWS.forEach((r, i) => {
      const y = 352 + i * 34;
      const hot = this._row === i;
      if (hot) {
        ctx.save();
        rr(ctx, M.x + 6, y - 15, M.w - 12, 30, 8);
        ctx.fillStyle = mix(c.bgSurface, c[r.col], 0.3);
        ctx.fill();
        ctx.restore();
      }
      drawRegionSign(ctx, c, r.label === 'housekeeping' ? 'house' : r.label, M.x + 26, y, 9,
        hot ? c[r.col] : mix(c.bgSurface, c[r.col], 0.7));
      pill(ctx, c, r.label, M.x + 42, y, {
        bg: hot ? c[r.col] : mix(c.bgSurface, c.labelMuted, 0.82), size: 14, align: 'left',
      });
      for (const [x, txt] of [[M.x + 300, r.muscle], [M.x + 520, r.nerve]]) {
        const on = txt.startsWith('loose');
        pill(ctx, c, txt, x, y, { bg: on ? c.good : c.bgSurface, ink: on ? c.bgDeep : c.label, size: 14 });
      }
    });
    pill(ctx, c, 'a cell type is a switch setting', BOX.low.x + 200, BOX.low.y + 28, { bg: c.good, size: 15 });
    pill(ctx, c, 'the tape never changed', BOX.low.x + BOX.low.w - 14, BOX.low.y + 28, {
      bg: c.s5, size: 15, align: 'right',
    });
  }

  /** A cell of a given type, with a ring on the one patch that is open. */
  _cellAt(ctx, c, x, y, k, t) {
    const col = k === 0 ? c.s1 : c.s5;
    const open = [0, 0, 0, 0, 0, 0];
    open[k] = 1;
    const r = 68;
    drawCellWithNucleus(ctx, c, x, y, r, open, t, { col: mix(c.bgSurface, col, 0.8) });
    const a = -Math.PI / 2 + (k / 6) * Math.PI * 2;
    const nx = x - r * 0.12, ny = y + r * 0.16, nr = r * 0.56 * 0.86 * 0.5;
    ctx.save();
    ctx.beginPath();
    ctx.arc(nx + Math.cos(a) * nr, ny + Math.sin(a) * nr, 13, 0, Math.PI * 2);
    ctx.strokeStyle = lighten(col, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // -- beat 4: the three levers ------------------------------------------------------------

  _levers(ctx, c, t) {
    const G = BOX.gene;
    drawCard(ctx, c, G.x, G.y, G.w, G.h);
    pill(ctx, c, 'three levers on every gene', G.x + 160, G.y + 26, { bg: c.s5, size: 15 });
    this._leverLocus(ctx, c, t);
    const M = BOX.mid;
    drawCard(ctx, c, M.x, M.y, M.w, M.h);
    LEVERS.forEach((f, i) => {
      const x = SLOT[i];
      const on = this._lever === i;
      drawFactor(ctx, c, x, M.y + 54, 0.88, t, {
        col: c[f.col], sil: f.sil, bound: 1, face: on ? 'happy' : null,
      });
      const q = on && this._replay >= 0 ? popAt(this._replay, 0) : null;
      pill(ctx, c, f.label, x, M.y + 88, {
        bg: on ? c[f.col] : mix(c.bgSurface, c.labelMuted, 0.82), size: 15, ...(q || {}),
      });
      pill(ctx, c, f.note, x, M.y + 112, { bg: c.bgSurface, ink: c.labelMuted, size: 14 });
    });
    const L = BOX.low;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    pill(ctx, c, 'a cell type is a switch setting', L.x + 200, L.y + 28, { bg: c.good, size: 15 });
    pill(ctx, c, 'which settings it holds', L.x + L.w - 14, L.y + 28, {
      bg: c.bgSurface, ink: c.labelMuted, size: 15, align: 'right',
    });
  }

  /** The gene under the three levers, with whichever lever is lit brought forward. */
  _leverLocus(ctx, c, t) {
    const G = BOX.gene;
    const y = G.y + 138;
    const at = (v) => G.x + v;
    drawTape(ctx, c, G.x + 26, y, G.w - 52, 30, c.s1);
    const ex = at(LOC.enhPad), px = at(LOC.prom);
    const loopOn = this._lever === 1 || this._lever === 3;
    if (loopOn) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ex, y);
      ctx.bezierCurveTo(ex, y - 104, px - 40, y - 104, px, y - 28);
      ctx.strokeStyle = mix(c.bgSurface, c.s4, 0.85);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
      drawFactor(ctx, c, ex + 18, y - 88, 0.46, t, { col: c.s4, sil: 2, bound: 1, face: 'happy' });
    }
    drawPad(ctx, c, ex, y, 44, loopOn, c.s4);
    pill(ctx, c, 'enhancer', ex, y + 42, {
      bg: loopOn ? c.s4 : mix(c.bgSurface, c.labelMuted, 0.82), size: 14,
    });
    const nearOn = this._lever === 0 || this._lever === 3;
    drawPad(ctx, c, at(LOC.nearPad), y, 30, nearOn, c.accent);
    if (nearOn) {
      drawFactor(ctx, c, at(LOC.nearPad), y - 26, 0.48, t, { col: c.s3, sil: 0, bound: 1, face: 'happy' });
      leader(ctx, at(LOC.nearPad) + 10, y - 14, SLOT[0], BOX.mid.y + 30, alpha(c.s3, 0.8));
    }
    drawPromoter(ctx, c, px, y, 30);
    pill(ctx, c, 'promoter', px, y + 62, { bg: c.warning, size: 14 });
    drawGeneBody(ctx, c, at(LOC.gene[0]), y, at(LOC.gene[1]) - at(LOC.gene[0]), 28, nearOn, t);
    pill(ctx, c, 'gene', (at(LOC.gene[0]) + at(LOC.gene[1])) / 2, y + 62, { bg: c.labelMuted, size: 14 });
    if (this._lever === 2 || this._lever === 3) {
      ctx.save();
      ctx.beginPath();
      for (let j = 0; j <= 72; j++) {
        const u = j / 72;
        const q = G.x + 32 + u * (G.w - 64);
        const py = y - 22 + Math.sin(u * Math.PI * 9) * 9;
        j ? ctx.lineTo(q, py) : ctx.moveTo(q, py);
      }
      ctx.strokeStyle = alpha(c.s8, 0.85);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, 'chromatin', G.x + G.w - 86, y - 58, { bg: c.s8, size: 14 });
    }
    if (this._lever === 3) {
      drawCopyist(ctx, c, px, y - 44, 18, t, { col: c.s8, working: 1, grip: 0.9, spin: t * 8, mood: 'happy' });
    }
  }

  // -- the copyist, wherever this beat puts it -------------------------------------------

  _copyist(ctx, c, x, y, rate, t, mood = null, show = true, r = 20) {
    if (!show) return;
    const landing = rate > 0.15;
    drawCopyist(ctx, c, x, y + (landing ? 0 : 4), r, t, {
      col: c.s8, working: landing ? 1 : 0, grip: landing ? 0.9 : 0.3,
      spin: t * (landing ? 8 : 0.6), mood: mood ?? (landing ? 'happy' : 'sad'),
    });
  }
}

function inBox(p, b) {
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}
