/**
 * CuttingScene - blk-l08-01-04-s03 (observe). Grow a moong cutting, a yeast
 * bud and a cut hydra, read each one's genome against its parent, and then
 * take a cutting from the cutting and watch the few differences add up.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens card - plants at true size, yeast and hydra a hundred times bigger,
 *                 and the strip a real method on 200 letters of 300,000,000.
 *   1 The cutting - the pot station, the other two still dark. Grow it, then
 *                   run the comparison: the strip travels, two cells go amber.
 *   2 Bud it, cut it - all three stations lit. Bud a yeast, cut a hydra in
 *                   half, compare each. The record card fills.
 *   3 A cutting from the cutting - one wide bench: the first plant, cutting 1,
 *                   and a cutting from that cutting. Four amber cells, and
 *                   the chip 2 + 2 = 4.
 *
 * Canvas: roots growing, a bud swelling and pinching off, hydra tentacles
 * regrowing, and a strip that travels with its differences flagged. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, rr, mix, darken, alpha, outBack } from '../shared/StoryKit.js';
import {
  SAMPLES, SAMPLE_KEYS, SELECT_KEYS, GenomeScan, STRIP, WINDOW_CHIP, tickMark,
  GROW_SECONDS, drawTapeRow, drawTapeTies, drawScanHead, drawBenchBackdrop,
  drawBenchTop, drawMoongPlant, drawYeastBud, drawHydra, drawHydraBody, slipText,
} from './CuttingKit.js';

const S_LENS = 0, S_GROW = 1, S_MORE = 2, S_SECOND = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_GROW, dwellMs: null }],
  [{ idx: S_MORE, dwellMs: null }],
  [{ idx: S_SECOND, dwellMs: null }],
];

const RECORD = { x: 24, y: 58, w: 186, h: 240 };
const BENCH_X0 = 232, BENCH_X1 = 648, BENCH_Y = 280;
const STATION_ORDER = ['cutting', 'yeast', 'hydra'];
const PARENT_X = 330, COPY_X = 548, POT_Y = 278;
const CARD = { x: 24, y: 320, w: 632, h: 184 };

export class CuttingScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A bench with a moong cutting in a pot, a yeast cell budding and a hydra cut in half. Pick a sample, grow it, ' +
    'then compare its genome with its parent: a strip of letters travels and a couple of cells turn amber. Two ' +
    'letters differ for the cutting, one for the yeast bud and one for the hydra half. Then take a cutting from ' +
    'that cutting: four letters now differ from the first plant, the two it inherited and the two it made.';

  static CONTROLS = [
    { type: 'select', id: 'sample', label: 'Sample:', options: [
      { value: 'cutting', label: 'moong cutting' },
      { value: 'yeast', label: 'yeast bud' },
      { value: 'hydra', label: 'cut hydra' },
    ] },
    { type: 'button', id: 'grow', label: 'Grow it' },
    { type: 'button', id: 'compare', label: 'Compare to the parent' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pick = 'cutting';
    this._scan = new GenomeScan('cutting');
    this._done = {};          // sample key -> how many letters came out different
    this._grow = {};          // sample key -> 0..1
    this._growing = null;     // the sample key being grown right now
    this._growT = 0;
    this._verdictAge = -1;
    this._celebrated = false;
  }

  // -- Lens -----------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => { rr(g, x - 18, y - 10, 36, 20, 6); g.fillStyle = mix(c.bgDeep, c.s3, 0.45); g.fill();
          g.fillStyle = darken(c.s3, 0.2);
          g.fillRect(x - 1.5, y - 14, 3, 8); },
        text: 'plants at true size' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill(); },
        text: 'yeast and hydra: 100\u00d7', sub: 'far too small to see unaided' },
      { icon: (g, x, y) => {
          g.fillStyle = mix(c.bgSurface, c.stroke, 0.5);
          for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x - 14 + i * 12, y, 4, 0, Math.PI * 2); g.fill(); }
          g.beginPath(); g.arc(x + 14, y, 6, 0, Math.PI * 2); g.fillStyle = c.warning; g.fill();
        },
        text: `strip: ${WINDOW_CHIP}`, sub: 'one small region of the tape' },
    ];
  }

  // -- Beats -----------------------------------------------------------------------

  enter(stage) {
    this._growing = null;
    this._growT = 0;
    this._verdictAge = -1;
    if (stage === S_LENS) { this._done = {}; this._grow = {}; this._celebrated = false; }
    if (stage === S_SECOND) {
      this._pick = 'second';
      this._grow.cutting = 1;
      this._grow.second = 0.05;
      this._done.second = null;
      this._scan.load('second');
    } else {
      if (stage === S_MORE) {
        // s03's second paragraph asks for a bud and a hydra, so step the learner
        // to the first of the three they have not compared yet.
        const next = SELECT_KEYS.find((k) => this._done[k] == null);
        if (next) this._pick = next;
      }
      this._scan.load(this._pick);
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'sample' && this.stage === S_SECOND) return true;
    return false;
  }

  isControlDisabled() { return this._moving(); }

  getControlValue(id) { return id === 'sample' ? this._pick : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (this._moving()) return;
    if (id === 'sample') {
      this._pick = value;
      this._scan.load(this._pick);
      this._verdictAge = -1;
    } else if (id === 'grow') {
      this._growing = this._pick;
      this._growT = 0;
      this._grow[this._pick] = 0.04;
      this._verdictAge = -1;
    } else if (id === 'compare') {
      this._scan.start();
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: the record rows pick a sample, the strip card runs the comparison -----

  pointerUp(p) {
    if (this.stage === S_LENS || this.stage === S_SECOND || this._moving()) return;
    if (p.x >= RECORD.x && p.x <= RECORD.x + RECORD.w && p.y >= 80 && p.y <= 262) {
      const i = Math.floor((p.y - 96) / 44);
      if (i >= 0 && i < 3) {
        this._pick = STATION_ORDER[i];
        this._scan.load(this._pick);
        this._verdictAge = -1;
        this.requestUiUpdate?.();
        return;
      }
    }
    if (p.y > CARD.y && p.x > CARD.x && p.x < CARD.x + CARD.w && this.growOf(this._pick) > 0.9) {
      this._scan.start();
      this.requestUiUpdate?.();
    }
  }

  // -- Model --------------------------------------------------------------------------

  _moving() { return this._growing != null || this._scan.running; }

  busy() { return this._moving(); }

  update(d) {
    if (this._growing) {
      this._growT += d;
      const u = Math.min(1, this._growT / GROW_SECONDS);
      this._grow[this._growing] = 0.04 + 0.96 * outBack(u);
      if (u >= 1) { this._grow[this._growing] = 1; this._growing = null; }
    }
    if (this._scan.step(d) === 'scan') this._land();
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  _land() {
    this._done[this._scan.key] = this._scan.count;
    this._verdictAge = 0;
    if (this._scan.key === 'second' && !this._celebrated) {
      this._celebrated = true;
      this.celebrate(STRIP.x + STRIP.w * 0.5, STRIP.y0, 30);
    }
    this.requestUiUpdate?.();
  }

  growOf(key) { return this._grow[key] ?? 0; }
  doneOf(key) { return this._done[key] ?? null; }

  // -- Draw ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBenchBackdrop(ctx, c, t);
    if (this.stage === S_LENS) {
      drawBenchTop(ctx, c, BENCH_X0, BENCH_X1, BENCH_Y);
      drawMoongPlant(ctx, c, 340, POT_Y, 1.0, { grow: 1, t, pod: true });
      drawYeastBud(ctx, c, 520, POT_Y, 1.0, { grow: 0.7, t });
      drawHydra(ctx, c, 620, POT_Y, 1.0, { tent: 1, t });
      return;
    }
    if (this.stage === S_SECOND) this._drawSecondBench(ctx, c, t);
    else this._drawStation(ctx, c, t);
    this._drawRecord(ctx, c);
    this._drawStrip(ctx, c, t);
  }

  /** One sample, big: the parent it was copied from, and the copy itself. */
  _drawStation(ctx, c, t) {
    const key = this._pick;
    const s = SAMPLES[key];
    const g = this.growOf(key);
    const d = this.doneOf(key);
    const title = { [S_GROW]: 'the cutting bench', [S_MORE]: 'bud it, cut it' };
    pill(ctx, c, title[this.stage] ?? 'the cutting bench', W / 2, 30, { bg: c.s5, size: 15 });
    // what the stage is waiting for
    if (d != null) pill(ctx, c, 'compared', 400, 68, { bg: c.good, size: 16, scale: 1 + 0.03 * Math.sin(t * 4) });
    else if (g > 0 && g < 0.9) pill(ctx, c, 'growing...', 400, 68, { bg: c.warning, size: 15 });
    else pill(ctx, c, 'not compared yet', 400, 68, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    pill(ctx, c, s.scaleTag, 580, 68, { bg: c.accent, size: 14 });

    drawBenchTop(ctx, c, BENCH_X0, BENCH_X1, BENCH_Y);
    pill(ctx, c, s.of, PARENT_X, 132, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, s.chip, COPY_X, 132, { bg: c.warning, size: 16, ...(popAt(this.age, 0.2) || {}) });
    if (key === 'cutting') drawMoongPlant(ctx, c, PARENT_X, POT_Y, 0.92, { grow: 1, t, pod: true });
    else if (key === 'yeast') drawYeastBud(ctx, c, PARENT_X, POT_Y, 0.95, { grow: 0, t });
    else drawHydra(ctx, c, PARENT_X, POT_Y, 1.0, { tent: 1, t });

    if (key === 'cutting') drawMoongPlant(ctx, c, COPY_X, POT_Y, 1.25, { grow: Math.max(0.06, g), t, pod: false });
    else if (key === 'yeast') drawYeastBud(ctx, c, COPY_X, POT_Y, 1.25, { grow: g, t });
    else this._drawHalves(ctx, c, COPY_X, POT_Y, 1.15, g, t);

    // the cut itself: a dashed amber tie from the parent to the copy
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(PARENT_X + 34, 214);
    ctx.lineTo(COPY_X - 40, 214);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(COPY_X - 52, 206);
    ctx.lineTo(COPY_X - 40, 214);
    ctx.lineTo(COPY_X - 52, 222);
    ctx.closePath();
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.restore();
  }

  /** The hydra station: one hydra cut in two, and both halves growing back.
   *  Both regrow, because s03 says both halves grow: a half that never put its
   *  tentacles back was a picture of a hydra the slide had not drawn. */
  _drawHalves(ctx, c, x, y, s, g, t) {
    const tent = Math.max(0, Math.min(1, (g - 0.15) / 0.7));
    drawHydraBody(ctx, c, x - 30 * s, y - 4, s, { tent, half: true, t });
    drawHydraBody(ctx, c, x + 30 * s, y - 4, s, { tent, half: true, t });
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 34 * s);
    ctx.lineTo(x + 9, y - 34 * s);
    ctx.stroke();
    ctx.restore();
  }

  _drawSecondBench(ctx, c, t) {
    drawBenchTop(ctx, c, BENCH_X0, BENCH_X1, BENCH_Y);
    pill(ctx, c, 'a cutting from the cutting', W / 2, 30, { bg: c.s5, size: 15 });
    const xs = [288, 448, 608];
    const labels = ['the first plant', 'cutting 1', 'cutting 2'];
    const grows = [1, Math.max(0.06, this.growOf('cutting')), Math.max(0.05, this.growOf('second'))];
    const g2 = this.growOf('second');
    const d = this.doneOf('second');
    if (d != null) pill(ctx, c, '2 + 2 = 4', 400, 64, { bg: c.good, size: 18, display: true, scale: 1 + 0.03 * Math.sin(t * 4) });
    else if (g2 < 0.9) pill(ctx, c, 'growing...', 400, 64, { bg: c.warning, size: 15 });
    else pill(ctx, c, 'compare it to the first plant', 440, 64, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    pill(ctx, c, 'the slips carry on down the line', 448, 100, { bg: c.s7, size: 14, ...(popAt(this.age, 0.6) || {}) });
    for (let i = 0; i < 3; i++) {
      pill(ctx, c, labels[i], xs[i], 132, { bg: i === 2 ? c.warning : c.s3, size: 15, ...(popAt(this.age, 0.15 + i * 0.2) || {}) });
      drawMoongPlant(ctx, c, xs[i], POT_Y, 1.15, { grow: grows[i], t, pod: i === 0 });
      if (i < 2) {
        ctx.save();
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(xs[i] + 44, 206);
        ctx.lineTo(xs[i + 1] - 48, 206);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(xs[i + 1] - 58, 197);
        ctx.lineTo(xs[i + 1] - 46, 206);
        ctx.lineTo(xs[i + 1] - 58, 215);
        ctx.closePath();
        ctx.fillStyle = c.accent;
        ctx.fill();
        ctx.restore();
      }
    }
    if (d != null) {
      pill(ctx, c, 'four amber cells on the strip', 448, 300, { bg: c.warning, size: 15 });
    }
  }

  _drawRecord(ctx, c) {
    const { x, y, w, h } = RECORD;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'your record', x + w / 2, y + 22, { bg: c.s5, size: 15 });
    let total = 0;
    let seen = 0;
    for (let i = 0; i < SAMPLE_KEYS.length; i++) {
      const key = SAMPLE_KEYS[i];
      const ry = y + 58 + i * 44;
      const lit = this._pick === key;
      const d = this.doneOf(key);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = lit ? c.label : c.labelMuted;
      ctx.font = `${lit ? 800 : 700} 15px ${c.fontBody}`;
      ctx.fillText(SAMPLES[key].chip, x + 14, ry);
      ctx.textAlign = 'right';
      ctx.font = `800 20px ${c.fontDisplay}`;
      if (d != null) {
        seen++;
        total += d;
        ctx.fillStyle = c.good;
        ctx.fillText(String(d), x + w - 30, ry);
        tickMark(ctx, x + w - 15, ry, 7, c.good);
      } else {
        ctx.fillStyle = c.labelMuted;
        ctx.fillText('?', x + w - 14, ry);
      }
    }
    if (seen > 0) {
      pill(ctx, c, `${total} slip${total === 1 ? '' : 's'} so far`, x + w / 2, y + h - 22, { bg: c.s2, size: 14, ...(popAt(this.age, 0.9) || {}) });
    } else {
      pill(ctx, c, 'nothing compared', x + w / 2, y + h - 22, { bg: c.labelMuted, size: 14 });
    }
  }

  _drawStrip(ctx, c, t) {
    const { x, y, w, h } = CARD;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'the genome strip', x + 16, y + 20, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, WINDOW_CHIP, x + w - 16, y + 20, { bg: c.s7, size: 14, align: 'right' });

    const scan = this._scan;
    const o = { offset: scan.offset, done: scan.done, flags: scan.flags, key: scan.key };
    pill(ctx, c, 'parent', x + 44, STRIP.y0, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the copy', x + 44, STRIP.y1, { bg: c.labelMuted, size: 14 });
    drawTapeTies(ctx, c, STRIP.y0, STRIP.y1, o);
    drawTapeRow(ctx, c, STRIP.y0, { ...o, parent: true });
    drawTapeRow(ctx, c, STRIP.y1, o);
    drawScanHead(ctx, c, { offset: scan.offset, y: STRIP.y1 });

    if (scan.done) {
      const pop = this._verdictAge >= 0 ? 1 + 0.12 * Math.max(0, 1 - this._verdictAge * 3) : 1;
      pill(ctx, c, slipText(SAMPLES[scan.key]), W / 2, 448, { bg: c.warning, size: 17, display: true, scale: pop });
      const px = popAt(this._verdictAge, 0.1);
      // Never a count over a denominator here: the strip shows a 200-letter
      // region, so "998 of 1,000" would read as a rate over the whole genome
      // and contradict s04's "a few letters out of hundreds of millions".
      if (px) pill(ctx, c, 'the rest of the letters match', W / 2, 484, { bg: c.s2, size: 15, ...px });
    } else if (scan.running) {
      pill(ctx, c, scan.state === 'scan' ? 'reading the letters...' : 'back to the differences...', W / 2, 448, { bg: c.accent, size: 15 });
    } else {
      pill(ctx, c, 'not compared yet', W / 2, 448, { bg: c.labelMuted, size: 15 });
    }
  }
}
