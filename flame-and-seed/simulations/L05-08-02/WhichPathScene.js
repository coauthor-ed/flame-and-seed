/**
 * WhichPathScene - blk-l05-08-02-s02 (observe). Four samples on the bench, three
 * kitchen tests, two bins, and then the brass Lens opened on one pyruvate so
 * the learner can count the carbons that come out.
 *
 * Beats (splitSteps() counts 4):
 *   0 The Lens  - the four samples at a thousand times, three tests, one bead
 *                  for one carbon, the enzymes left out.
 *   1 Test      - taste, look for bubbles, sniff, on all four samples; the
 *                  result grid fills; then sort the four into two bins.
 *   2 The dahi  - open the Lens on a pyruvate in the dahi. Two electrons and a
 *                  hydrogen ion land on the middle carbon. Tap each carbon in
 *                  what is left.
 *   3 The dough - the same Lens on a pyruvate in the dough. One carbon leaves
 *                  as gas first. Count all three, the one that left included.
 *
 * Canvas: a carbon skeleton sliding in, a bucket of electrons handing its pair
 * over and coming back empty, and a gas bubble drifting up are all continuous
 * motion. Labels are chips only; the why is in the slide markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  rr, ellipse, pill, popAt, font, mix, darken, lighten, alpha,
  drawWall, drawShelf, drawCard, drawClockIcon,
} from '../shared/StoryKit.js';
import {
  SAMPLES, TESTS, BINS, FSTAGE, TestRig, FermentRun,
  drawLensFrame, clipLens, drawFermentStage, drawPathTags, drawVessel, drawSampleIcon, drawMark,
} from './WhichPathKit.js';

const S_LENS = 0, S_TEST = 1, S_DAHI = 2, S_DOUGH = 3;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TEST, dwellMs: null }],
  [{ idx: S_DAHI, dwellMs: null }],
  [{ idx: S_DOUGH, dwellMs: null }],
];

/** Where everything stands, in the 680x520 design space. */
const LAY = {
  headY: 26,
  grid: { x: 16, y: 48, w: 330, h: 272 },
  gridHead: 90,
  gridRowY: [128, 168, 208, 248],
  gridLabelR: 148,
  gridColX: [183, 245, 307],
  legendY: 302,
  bins: [
    { x: 368, y: 48, w: 296, h: 130 },
    { x: 368, y: 190, w: 296, h: 130 },
  ],
  binRowY: 88,
  vesselX: [100, 262, 424, 586],
  footY: 428,
  shelfY: 440,
  nameY: 466,
  hintY: 502,
  card: { x: 400, y: 120, w: 264, h: 168 },
  cardRowY: [182, 224, 266],
  small: { x: 532, y: 372, s: 0.72 },
  smallNameY: 414,
  countY: 452,
  resultY: 500,
};

export class WhichPathScene extends StoryScene {
  static CONTINUOUS = false;    // every run has an end; busy() covers it while it plays
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Four samples of fermenting food on a bench: dahi, idli batter, bread dough and calf muscle. Taste, watch for ' +
    'bubbles and sniff each one. Dahi and calf muscle are sour with no gas and no smell; batter and dough bubble and ' +
    'smell of alcohol, and the batter is a little sour from its bacteria. That splits them into two groups of two. Then the Lens opens on one pyruvate: on the lactate ' +
    'path two electrons and a hydrogen ion land on the middle carbon and all three carbons are kept; on the ethanol ' +
    'path one carbon leaves as carbon dioxide first, so two carbons are kept and one is lost as gas.';

  static CONTROLS = [
    { type: 'select', id: 'sample', label: 'Sample:', options: [
      { value: 'dahi', label: 'dahi' },
      { value: 'batter', label: 'idli batter' },
      { value: 'dough', label: 'dough' },
      { value: 'muscle', label: 'calf muscle' },
    ] },
    { type: 'button', id: 'sour', label: 'Taste it' },
    { type: 'button', id: 'gas', label: 'Look for bubbles' },
    { type: 'button', id: 'smell', label: 'Sniff it' },
    { type: 'select', id: 'lactate', label: 'Lens on:', options: [
      { value: 'dahi', label: 'dahi' },
      { value: 'muscle', label: 'calf muscle' },
    ] },
    { type: 'select', id: 'ethanol', label: 'Lens on:', options: [
      { value: 'dough', label: 'dough' },
      { value: 'batter', label: 'idli batter' },
    ] },
    { type: 'button', id: 'run', label: 'Open the Lens' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new TestRig();
    this._run = new FermentRun({ path: 'lactate', x: FSTAGE.LENS.x, y: FSTAGE.LENS.y });
    this._target = 'dahi';
    this._lensOpen = false;
    this._counted = new Set();
    this._found = false;
    this._sortedAt = -1;     // seconds since the last sample landed in a bin
    this._wrongAt = -1;      // seconds since the last bin refused a sample
    this._wrongBin = '';     // which bin refused it, so the refusal shows there
    this._countAt = -1;      // seconds since the last carbon was counted
  }

  // -- The Lens honesty card -------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: 'a thousand times faster',
        sub: 'dahi turns sour overnight',
      },
      {
        icon: (g, x, y) => {
          for (let i = -1; i <= 1; i++) {
            g.beginPath(); g.arc(x + i * 11, y, 6, 0, Math.PI * 2);
            g.fillStyle = i === 0 ? c.broth : mix(c.broth, c.bgDeep, 0.25);
            g.fill();
          }
        },
        text: 'one bead, one carbon',
        sub: 'the middle one takes them',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 2, 13, 0, Math.PI * 2); g.fillStyle = darken(c.s3, 0.4); g.fill();
          g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
          g.strokeStyle = darken(c.s3, 0.7); g.lineWidth = 2.5; g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x - 5, y - 4); g.lineTo(x - 1, y); g.lineTo(x - 5, y + 1);
          g.moveTo(x + 5, y - 4); g.lineTo(x + 1, y); g.lineTo(x + 5, y + 1);
          g.stroke();
        },
        text: 'three kitchen tests',
        sub: 'sour, bubbles, a sniff',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 17, y - 10, 34, 21, 6);
          g.fillStyle = darken(c.raised, 0.35); g.fill();
          rr(g, x - 17, y - 14, 34, 21, 6);
          g.fillStyle = c.raised; g.fill();
        },
        text: 'the enzymes are not drawn',
        sub: 'only the carbons and the pair',
      },
    ];
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    if (stage === S_TEST || stage === S_LENS) {
      this._rig.reset();
      this._sortedAt = -1;
      this._wrongAt = -1;
      return;
    }
    this._target = stage === S_DAHI ? 'dahi' : 'dough';
    this._run.path = this._target === 'dahi' || this._target === 'muscle' ? 'lactate' : 'ethanol';
    this._run.reset();
    this._lensOpen = false;
    this._counted = new Set();
    this._found = false;
    this._countAt = -1;
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_TEST) return !['sample', 'sour', 'gas', 'smell'].includes(id);
    if (this.stage === S_DAHI) return !['lactate', 'run'].includes(id);
    if (this.stage === S_DOUGH) return !['ethanol', 'run'].includes(id);
    return true;
  }

  isControlDisabled(id) {
    if (this.stage === S_TEST) return this._rig.fxOn && id !== 'sample';
    if (id === 'run') return this._run.busy;
    return false;
  }

  getControlValue(id) {
    if (id === 'sample') return this._rig.sel;
    if (id === 'lactate') return this._target === 'muscle' ? 'muscle' : 'dahi';
    if (id === 'ethanol') return this._target === 'batter' ? 'batter' : 'dough';
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sample') this._rig.sel = value;
    else if (id === 'sour' || id === 'gas' || id === 'smell') this._rig.test(this._rig.sel, id);
    else if (id === 'lactate' || id === 'ethanol') {
      this._target = value;
      this._run.reset();
      this._lensOpen = false;
      this._counted = new Set();
      this._found = false;
      this._countAt = -1;
    } else if (id === 'run') this._openLens();
    this.requestUiUpdate?.();
  }

  _openLens() {
    this._lensOpen = true;
    this._run.begin();
    this._counted = new Set();
    this._found = false;
    this._countAt = -1;
  }

  /** The learner has counted every carbon that went in: once, with confetti. */
  _tap(i) {
    if (this._counted.has(i)) return;
    this._counted.add(i);
    if (this._counted.size >= 3 && !this._found) {
      this._found = true;
      this._countAt = 0;
      this.celebrate(FSTAGE.LENS.x, FSTAGE.LENS.y, 30);
      this.requestUiUpdate?.();
    }
  }

  // -- Pointer --------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_TEST) {
      for (let i = 0; i < SAMPLES.length; i++) {
        if (Math.abs(p.x - LAY.vesselX[i]) <= 54 && p.y > LAY.footY - 100 && p.y < LAY.footY + 14) {
          this._rig.sel = SAMPLES[i].id;
          this.requestUiUpdate?.();
          return;
        }
      }
      for (let i = 0; i < BINS.length; i++) {
        const b = LAY.bins[i];
        if (p.x < b.x || p.x > b.x + b.w || p.y < b.y || p.y > b.y + b.h) continue;
        const got = this._rig.drop(this._rig.sel, BINS[i].id);
        if (got === 'ok') this._sortedAt = 0;
        if (got === 'again') { this._wrongAt = 0; this._wrongBin = BINS[i].id; }
        this.requestUiUpdate?.();
        return;
      }
      return;
    }
    if (this.stage !== S_DAHI && this.stage !== S_DOUGH) return;
    const L = FSTAGE.LENS;
    if (Math.hypot(p.x - L.x, p.y - L.y) > L.r) return;
    if (!this._lensOpen || this._run.busy) { this._openLens(); return; }
    for (let i = 0; i < 3; i++) {
      const q = this._run.carbonPos(i);
      if (Math.hypot(p.x - q.x, p.y - q.y) <= 26) { this._tap(i); return; }
    }
    this._openLens();
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    this._rig.step(d);
    if (this._run.busy) this._run.step(d);
    for (const k of ['_sortedAt', '_wrongAt', '_countAt']) {
      if (this[k] >= 0 && this[k] < 3) this[k] += d;
    }
  }

  busy() {
    if (this._rig.fxOn) return true;
    if (this._rig.newest >= 0) return true;
    if (this._run.busy) return true;
    for (const k of ['_sortedAt', '_wrongAt', '_countAt']) if (this[k] >= 0 && this[k] < 1.2) return true;
    return false;
  }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_TEST) this._drawTest(ctx, c, t);
    else if (this.stage === S_LENS) this._drawBench(ctx, c, t, true);
    else this._drawLens(ctx, c, t);
  }

  // -- Beat 1: the bench, the grid and the two bins ----------------------------------

  _drawBench(ctx, c, t, plain) {
    drawShelf(ctx, c, 8, 672, LAY.shelfY);
    const flash = this._rig.fx ? { id: this._rig.fx.id, test: this._rig.fx.test, k: this._rig.fxK } : null;
    SAMPLES.forEach((sp, i) => {
      const on = this._rig.sel === sp.id;
      drawVessel(ctx, c, sp.id, LAY.vesselX[i], LAY.footY, 0.95, t, {
        mood: flash && flash.id === sp.id && flash.test === 'sour' ? 'wince' : 'plain',
        gas: flash && flash.id === sp.id && flash.test === 'gas' ? flash.k : 0,
        smell: flash && flash.id === sp.id && flash.test === 'smell' ? flash.k : 0,
      });
      pill(ctx, c, sp.label, LAY.vesselX[i], LAY.nameY, {
        bg: on ? c.accent : c.s5, size: 15, scale: on ? 1 + 0.02 * Math.sin(t * 5) : 1,
      });
    });
    if (plain) return;
  }

  _drawTest(ctx, c, t) {
    this._drawBench(ctx, c, t, false);
    this._drawGrid(ctx, c);
    this._drawBins(ctx, c, t);
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (!this._rig.allTested) {
      pill(ctx, c, 'test all four, three ways', 340, LAY.hintY, { bg: c.accent, size: 15, scale: pulse });
    } else if (!this._rig.allSorted) {
      pill(ctx, c, 'now sort them into two groups', 340, LAY.hintY, { bg: c.accent, size: 15, scale: pulse });
    } else {
      pill(ctx, c, 'open the lens', 340, LAY.hintY, { bg: c.s5, size: 15, scale: pulse });
    }
  }

  _drawGrid(ctx, c) {
    const g = LAY.grid;
    drawCard(ctx, c, g.x, g.y, g.w, g.h);
    pill(ctx, c, 'your results', g.x + 16, g.y + 24, { bg: c.labelMuted, size: 15, align: 'left' });
    for (let i = 0; i < TESTS.length; i++) {
      pill(ctx, c, TESTS[i].head, LAY.gridColX[i], LAY.gridHead, { bg: c[TESTS[i].col], size: 14 });
    }
    for (let i = 0; i < SAMPLES.length; i++) {
      const sp = SAMPLES[i];
      const y = LAY.gridRowY[i];
      pill(ctx, c, sp.label, LAY.gridLabelR, y, {
        bg: this._rig.sel === sp.id ? c.accent : c.s5, size: 14, align: 'right',
      });
      for (let j = 0; j < TESTS.length; j++) {
        const v = this._rig.cell(sp.id, TESTS[j].id);
        if (v === undefined) {
          ctx.save();
          ctx.strokeStyle = alpha(c.labelMuted, 0.5);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(LAY.gridColX[j], y, 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          continue;
        }
        const age = this._rig.cellAge(sp.id, TESTS[j].id);
        const k = age < 0 ? 1 : Math.min(1, age / 0.4);
        drawMark(ctx, c, LAY.gridColX[j], y, v, 0.45 + 0.55 * k);
      }
    }
    drawMark(ctx, c, g.x + 26, LAY.legendY, 1);
    drawMark(ctx, c, g.x + 118, LAY.legendY, 0.5);
    drawMark(ctx, c, g.x + 212, LAY.legendY, 0);
    for (const [k, txt] of [[40, 'yes'], [132, 'a trace'], [226, 'no']]) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, g.x + k, LAY.legendY);
    }
  }

  _drawBins(ctx, c, t) {
    for (let i = 0; i < BINS.length; i++) {
      const b = BINS[i];
      const bx = LAY.bins[i];
      const inside = SAMPLES.filter((s) => this._rig.sorted.get(s.id) === b.id);
      const full = inside.length === 2;
      drawCard(ctx, c, bx.x, bx.y, bx.w, bx.h);
      const tag = pill(ctx, c, b.label, bx.x + bx.w / 2, bx.y + 28, { bg: c[b.col], size: 16 });
      // a bin with both of its samples earns a tick beside its name
      if (full) {
        const tx = tag.x0 + tag.w - 4;
        const ty = bx.y + 28;
        ctx.save();
        ctx.beginPath();
        ctx.arc(tx, ty + 2, 11, 0, Math.PI * 2);
        ctx.fillStyle = darken(c.good, 0.4);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(tx, ty, 11, 0, Math.PI * 2);
        ctx.fillStyle = c.good;
        ctx.fill();
        ctx.strokeStyle = c.bgDeep;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx - 5, ty);
        ctx.lineTo(tx - 1, ty + 4);
        ctx.lineTo(tx + 5, ty - 4);
        ctx.stroke();
        ctx.restore();
      }
      const y = bx.y + LAY.binRowY;
      let px = bx.x + 18;
      for (const sp of inside) {
        drawSampleIcon(ctx, c, sp.id, px + 13, y, 13);
        px += 30;
        px += pill(ctx, c, sp.label, px, y, { bg: c.s5, size: 15, align: 'left' }).w + 10;
      }
      if (inside.length) continue;
      // an empty bin: the standing hint, or the refusal for a moment
      if (this._wrongAt >= 0 && this._wrongBin === b.id) {
        const q = popAt(this._wrongAt, 0);
        pill(ctx, c, 'not this one', bx.x + bx.w / 2, y, { bg: c.bad, size: 15, ...(q || {}) });
      } else {
        pill(ctx, c, 'tap a sample, then this', bx.x + bx.w / 2, y,
          { bg: c.labelMuted, size: 14, scale: 1 + 0.03 * Math.sin(t * 4 + i) });
      }
    }
  }

  // -- Beats 2 and 3: the Lens on one pyruvate -----------------------------------------

  _drawLens(ctx, c, t) {
    const L = FSTAGE.LENS;
    const spec = this._run.spec;
    pill(ctx, c, spec.pops ? 'the ethanol path' : 'the lactate path', 18, LAY.headY,
      { bg: c.s5, size: 15, align: 'left' });
    drawLensFrame(ctx, c, L.x, L.y, L.r, t);
    clipLens(ctx, c, L.x, L.y, L.r);
    if (this._lensOpen) {
      drawFermentStage(ctx, c, this._run, t);
      drawPathTags(ctx, c, this._run);
      this._drawCounted(ctx, c);
    }
    ctx.restore();
    if (!this._lensOpen) {
      pill(ctx, c, '?', L.x, L.y, { bg: c.s5, size: 40 });
    }
    this._drawCard(ctx, c, spec);
    // the sample the Lens is standing over
    const sp = SAMPLES.find((s) => s.id === this._target);
    drawVessel(ctx, c, this._target, LAY.small.x, LAY.small.y, LAY.small.s, t, { mood: 'plain' });
    pill(ctx, c, sp.label, LAY.small.x, LAY.smallNameY, { bg: c.accent, size: 15 });
    // the ask, and the answer
    if (!this._lensOpen) {
      pill(ctx, c, 'open the lens', L.x, LAY.countY,
        { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this._run.busy) {
      pill(ctx, c, 'watch', L.x, LAY.countY, { bg: c.s5, size: 15 });
      return;
    }
    if (!this._found) {
      pill(ctx, c, 'tap each carbon', L.x, LAY.countY, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
      return;
    }
    const q = this._countAt >= 0 ? popAt(this._countAt, 0) : null;
    if (q) pill(ctx, c, spec.keptChip, L.x, LAY.resultY, { bg: c.good, size: 17, ...q });
  }

  /** Every carbon the learner has counted turns green and gets a tick. */
  _drawCounted(ctx, c) {
    const r = FSTAGE.CR + 1;
    for (let i = 0; i < 3; i++) {
      if (!this._counted.has(i)) continue;
      const q = this._run.carbonPos(i);
      ctx.save();
      ctx.beginPath();
      ctx.arc(q.x, q.y + 2.5, r, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.good, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
      ctx.fillStyle = c.good;
      ctx.fill();
      ellipse(ctx, q.x - r * 0.34, q.y - r * 0.38, r * 0.3, r * 0.16, -0.5);
      ctx.fillStyle = lighten(c.good, 0.55);
      ctx.fill();
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(q.x - r * 0.5, q.y);
      ctx.lineTo(q.x - r * 0.12, q.y + r * 0.42);
      ctx.lineTo(q.x + r * 0.55, q.y - r * 0.46);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawCard(ctx, c, spec) {
    const k = LAY.card;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'the reading', k.x + 16, k.y + 24, { bg: c.s5, size: 15, align: 'left' });
    const rows = [
      { label: 'became', v: spec.made, col: c.good },
      { label: 'carbons in', v: '3', col: c.broth },
      { label: 'carbons out', v: spec.pops ? '2 + 1 gas' : '3', col: spec.pops ? c.s1 : c.broth },
    ];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      // pill() leaves textAlign at centre in the headless harness, which has no
      // save/restore state, so every plain fillText sets its own alignment.
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.label, k.x + 18, LAY.cardRowY[i]);
      pill(ctx, c, r.v, k.x + k.w - 18, LAY.cardRowY[i], { bg: r.col, size: 15, align: 'right' });
    }
  }
}
