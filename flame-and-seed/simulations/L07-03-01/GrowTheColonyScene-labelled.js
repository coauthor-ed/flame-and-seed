/**
 * GrowTheColonyScene-labelled - blk-l07-03-01-s03 (explain). The same colony,
 * taken apart one paragraph at a time: the leak in a large volume of water and
 * in a small pouch; the signal drifting back into one cell and bending a
 * transcription factor until the glow genes come on; the concentration read as
 * a headcount; the name for that, quorum sensing; and the squid's dawn, which
 * flushes most of the colony out so the glow must start again from a small one.
 *
 * Beats (five blocks, splitSteps() counts 5):
 *   0 Two waters - the same cells in a litre of open sea and in a microlitre of
 *                  pouch: the sea stays near zero, the pouch builds up.
 *   1 The switch - inside one cell: slide the outside signal and watch the
 *                  factors bend one after another until the glow genes come on.
 *   2 A headcount- a ladder of cell counts and the concentration each one makes;
 *                  the glow starts at 150 nM, whatever the count before it.
 *   3 The name   - the three steps together, and the name: quorum sensing.
 *   4 Dawn       - the squid flushes most of the colony out; a small colony again.
 *
 * Canvas: drifting signal, bending factors, filling bars. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, mix, lighten, font, drawCard } from '../shared/StoryKit.js';
import {
  CellCloud, CellInside, K_CELLS, THRESH_NM, METER_MAX,
  cellCount, concFor, drawSeaBackdrop, drawMantle, drawPouch, drawDuct, drawCellDot, drawSignal,
  drawMeter, drawTag,
} from './GrowTheColonyKit.js';

const S_TWO = 0, S_SWITCH = 1, S_HEADCOUNT = 2, S_NAME = 3, S_DAWN = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_SWITCH, dwellMs: null }],
  [{ idx: S_HEADCOUNT, dwellMs: null }],
  [{ idx: S_NAME, dwellMs: null }],
  [{ idx: S_DAWN, dwellMs: null }],
];
const SEA_L = 1;                 // one litre of open sea
const POUCH_L = 1e-6;            // one microlitre of pouch
const FLUSH_S = 3.4;
const FLUSH_KEEP = 400;
const LADDER = [1, 1000, 10000, 25000, 100000];
const ROUND = [
  { head: 'the colony is fed', col: 0 }, { head: 'the glow lasts all night', col: 0 },
  { head: 'dawn: most flushed out', col: 0 }, { head: 'a small colony again', col: 0 },
];

export class GrowTheColonySceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A colony of the squid\'s bacteria, taken apart. The same cells in a litre of open sea keep the leaked signal near ' +
    'zero, while in a microlitre of pouch the same cells build it up. Inside one cell, sliding the outside signal from ' +
    'thin to thick bends the transcription factors one after another, and at 150 nanomolar the glow genes come ' +
    'on together. A ladder of cell counts shows the concentration each makes: one cell adds 0.006 nanomolar, so ten ' +
    'thousand cells make 60 and twenty-five thousand make 150, the concentration at which the glow starts whatever the ' +
    'count before it. Reading a neighbour count as a shared leaked molecule is quorum sensing. Each dawn the squid ' +
    'flushes most of the colony out, so the glow has to start again from a few hundred cells.';

  static CONTROLS = [
    { type: 'slider', id: 'cells', label: 'Cells in the pouch:', min: 100, max: 100000, step: 100, value: 10000, suffix: '' },
    { type: 'slider', id: 'signal', label: 'Signal outside:', min: 0, max: 600, step: 10, value: 0, suffix: ' nM' },
    { type: 'button', id: 'dawn', label: 'Dawn: flush the pouch' },
    { type: 'button', id: 'again', label: 'Night again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cells = 10000;
    this._signal = 0;
    this._t = 0;
    this._moved = false;
    this._flushT = -1;
    this._night = 'full';
    this._litAge = -1;
    this._shown = { night: '', lit: '' };
    this._seaCloud = new CellCloud({ max: 14, seed: 5 });
    this._dawnCloud = new CellCloud({ max: 260, seed: 23 });
    this._inside = new CellInside();
  }

  enter(stage) {
    this._flushT = -1;
    this._night = 'full';
    this._litAge = -1;
    this._t = 0;
    // The Name beat shows the switch fully lit; every other beat starts with
    // the outside signal at zero, so walking past it does not leave the
    // cell bent over at 600 nM.
    if (stage === S_NAME) this._signal = METER_MAX;
    else this._signal = 0;
    this._seaCloud.reset();
    this._dawnCloud.reset();
    this._inside.reset();
    this._inside.set(this._insideNm());
    this._refresh();
  }

  _insideNm() {
    if (this.stage === S_NAME) return METER_MAX;
    return this._signal;
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'cells') return st !== S_TWO && st !== S_HEADCOUNT;
    if (id === 'signal') return st !== S_SWITCH && st !== S_NAME;
    if (id === 'dawn') return st !== S_DAWN || this._night !== 'full';
    if (id === 'again') return st !== S_DAWN || this._night === 'full';
    return false;
  }

  isControlDisabled() { return this._flushT >= 0 && this._flushT < FLUSH_S; }

  getControlValue(id) {
    if (id === 'cells') return String(this._cells);
    if (id === 'signal') return String(this._signal);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'cells') {
      this._cells = Math.max(100, Math.min(K_CELLS, +value || 100));
      this._moved = true;
    } else if (id === 'signal') {
      this._signal = Math.max(0, Math.min(METER_MAX, +value || 0));
      this._moved = true;
    } else if (id === 'dawn') {
      this._flushT = 0;
    } else if (id === 'again') {
      this._flushT = -1;
      this._night = 'full';
      this._dawnCloud.reset();
    }
    this._inside.set(this._insideNm());
    this._refresh();
    this.requestUiUpdate?.();
  }

  // -- Model -----------------------------------------------------------------

  busy() {
    return (this._flushT >= 0 && this._flushT < FLUSH_S) || this._inside.moving;
  }

  update(d) {
    if (this._flushT >= 0) {
      this._flushT = Math.min(FLUSH_S, this._flushT + d);
      this._dawnCloud.mark(this.nightCells(), this._flushT);
      if (this._flushT >= FLUSH_S) this._night = 'small';
    }
    this._inside.set(this._insideNm());
    this._inside.step(d);
    if (this._inside.lit && this._litAge < 0) {
      this._litAge = 0;
      this.celebrate(250, 320, 26);
    }
    if (this._litAge >= 0) this._litAge += d;
    this._t += d;
    if (this._t > 1) { this._t = 0; this._refresh(); }
  }

  nightCells() {
    if (this._flushT < 0) return K_CELLS;
    const u = Math.max(0, Math.min(1, this._flushT / FLUSH_S));
    return FLUSH_KEEP + (K_CELLS - FLUSH_KEEP) * Math.pow(1 - u, 3);
  }

  _refresh() {
    const n = this.nightCells();
    this._shown.night = cellCount(n);
    this._shown.lit = concFor(n, 0) >= THRESH_NM ? 'the glow is on' : 'the pouch is dark';
  }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawSeaBackdrop(ctx, c, t, { moon: false });
    const st = this.stage;
    if (st === S_TWO) this._drawTwo(ctx, c, t);
    else if (st === S_SWITCH) this._drawSwitch(ctx, c, t);
    else if (st === S_HEADCOUNT) this._drawHeadcount(ctx, c, t);
    else if (st === S_NAME) this._drawName(ctx, c, t);
    else this._drawDawn(ctx, c, t);
  }

  // -- Beat 0: one litre against one microlitre ---------------------------------

  _drawTwo(ctx, c, t) {
    pill(ctx, c, 'the same cells, two amounts of water', 16, 40, { bg: c.s5, size: 15, align: 'left' });
    drawCard(ctx, c, 36, 80, 280, 292);
    drawCard(ctx, c, 364, 80, 280, 292);
    // Open sea: a litre, wide and thin, and the signal gone from it.
    pill(ctx, c, 'open sea', 52, 102, { bg: c.s1, size: 15, align: 'left' });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('1 litre', 52, 130);
    rr(ctx, 58, 150, 236, 148, 10);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.34);
    ctx.fill();
    for (let i = 0; i < 10; i += 1) {
      const u = (i * 0.37 + t * 0.05) % 1;
      drawSignal(ctx, c, 72 + u * 208, 176 + (i % 4) * 30, 6, alpha(c.s2, 0.85 * (1 - u)));
    }
    for (let i = 0; i < 6; i += 1) {
      const p = this._seaCloud.pts[i];
      const a = (i / 6) * Math.PI * 2;
      drawCellDot(ctx, c, 176 + Math.cos(a) * 78, 224 + Math.sin(a) * 54, p.r * 1.5, false, t, p.ph);
    }
    ctx.beginPath();
    ctx.moveTo(62, 154);
    ctx.lineTo(290, 154);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.4), 0.4);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    drawMeter(ctx, c, 58, 312, 236, 0);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.fillText('stays near 0 nM', 58, 352);
    pill(ctx, c, 'a million times more water', 176, 386, { bg: c.s1, size: 14 });

    // The pouch: a microlitre, and the signal piling up in it.
    pill(ctx, c, 'the pouch', 380, 102, { bg: c.s5, size: 15, align: 'left' });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'left';
    ctx.fillText('1 microlitre', 380, 130);
    const nm = concFor(this._cells, 0);
    const inner = drawPouch(ctx, c, { x: 504, y: 222, rx: 66, ry: 60 }, { nm, lit: nm >= THRESH_NM, t });
    // The same six dots as the sea panel, at the same size, so the only thing that
    // differs between the two panels is how much water they are standing in.
    for (let i = 0; i < 6; i += 1) {
      const p = this._seaCloud.pts[i];
      const a = (i / 6) * Math.PI * 2;
      drawCellDot(ctx, c, inner.x + Math.cos(a) * inner.rx * 0.66, inner.y + Math.sin(a) * inner.ry * 0.72,
        p.r * 1.5, nm >= THRESH_NM, t, p.ph);
    }
    drawMeter(ctx, c, 386, 312, 236, nm);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 20, true);
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.round(nm)} nM`, 386, 352);
    pill(ctx, c, nm >= THRESH_NM ? 'builds up, then glows' : 'builds up', 504, 386, { bg: c.s2, size: 14 });
    const q = popAt(this.age, 0.3);
    if (q && !this._moved) pill(ctx, c, 'slide the cell count', 340, 440, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...q });
  }

  // -- Beat 1: the switch inside one cell ----------------------------------------

  _drawSwitch(ctx, c, t) {
    const parts = this._inside.draw(ctx, c, { cx: 250, cy: 320, r: 148, t, showOutside: true });
    const a = this.age;
    drawTag(ctx, c, 'cell wall', 470, 208, parts.wall.x - 6, parts.wall.y - 52, c.s5, a, 0.2);
    drawTag(ctx, c, 'the leaked molecule', 470, 272, 356, 224, c.s2, a, 0.45);
    drawTag(ctx, c, 'the factor it bends', 470, 350, parts.factors[1].x + 20, parts.factors[1].y + 18, c.s5, a, 0.7);
    drawTag(ctx, c, 'the glow gene', 470, 424, parts.gene.x + parts.gene.w / 2, parts.gene.y, c.s7, a, 0.95);
    const q = popAt(a, 0.3);
    pill(ctx, c, `outside: ${Math.round(this._signal)} nM`, 250, 56, { bg: c.s2, size: 15, ...(q || {}) });
    const bent = this._inside.bent;
    if (!this._inside.lit) {
      const txt = bent ? `${bent} of 4 bent` : 'nothing bent yet';
      pill(ctx, c, this._moved ? txt : 'slide the signal outside', 250, 486,
        { bg: this._moved ? c.accent : c.labelMuted, size: 14, scale: this._moved ? 1 : 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const p = popAt(Math.max(0, this._litAge), 0.1);
      pill(ctx, c, `past ${THRESH_NM} nM: the genes are on`, 250, 486, { bg: c.s7, size: 14, ...(p || {}) });
    }
  }

  // -- Beat 2: the concentration as a headcount ------------------------------------

  _drawHeadcount(ctx, c, t) {
    pill(ctx, c, 'more cells in the same water', 16, 40, { bg: c.s5, size: 15, align: 'left' });
    const x0 = 200, bw = 380;
    ctx.font = font(c, 800, 14);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('cells', 44, 72);
    ctx.textAlign = 'right';
    ctx.fillText('nM', 650, 72);
    ctx.textAlign = 'center';
    ctx.fillStyle = c.good;
    ctx.fillText(`threshold ${THRESH_NM}`, x0 + bw * 0.25, 72);
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(x0 + bw * 0.25, 92);
    ctx.lineTo(x0 + bw * 0.25, 452);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.good, 0.6);
    ctx.stroke();
    ctx.restore();
    LADDER.forEach((n, i) => {
      const y = 112 + i * 72;
      const nm = concFor(n, 0);
      const w = Math.max(8, bw * (nm / METER_MAX));
      const on = Math.abs(n - 25000) < 1;
      pill(ctx, c, cellCount(n), 44, y, { bg: on ? c.good : c.labelMuted, size: 15, align: 'left' });
      rr(ctx, x0, y - 14, w, 28, 8);
      ctx.fillStyle = on ? c.good : mix(c.bgSurface, c.s2, 0.75);
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16, true);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(nm < 1 ? nm.toFixed(3) : Math.round(nm), 650, y);
      if (on) pill(ctx, c, 'the glow starts here', x0 + w + 16, y, { bg: c.good, size: 14, align: 'left' });
    });
    // Where the slide is now.
    const nmNow = concFor(this._cells, 0);
    pill(ctx, c, `your slide: ${cellCount(this._cells)} cells`, 16, 466, { bg: c.s5, size: 15, align: 'left' });
    const q = popAt(this.age, 0.3);
    pill(ctx, c, `${nmNow < 1 ? nmNow.toFixed(3) : Math.round(nmNow)} nM`, 312, 466, { bg: c.s2, size: 15, ...(q || {}) });
    pill(ctx, c, nmNow >= THRESH_NM ? 'past the line' : 'below the line', 448, 466,
      { bg: nmNow >= THRESH_NM ? c.good : c.labelMuted, size: 15 });
    if (!this._moved) pill(ctx, c, 'slide the cell count', 16, 502, { bg: c.accent, size: 14, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  // -- Beat 3: the name -------------------------------------------------------------

  _drawName(ctx, c, t) {
    this._inside.draw(ctx, c, { cx: 206, cy: 236, r: 126, t, showOutside: true });
    const q = popAt(this.age, 0.2);
    pill(ctx, c, `outside: ${THRESH_NM} nM and past`, 206, 56, { bg: c.s2, size: 15, ...(q || {}) });
    pill(ctx, c, 'every cell, at once', 206, 400, { bg: c.good, size: 15, ...(q || {}) });
    for (let i = 0; i < 6; i += 1) {
      const x = 206 + (i - 2.5) * 34;
      drawCellDot(ctx, c, x, 440, 10, true, t, i * 1.1);
    }
    const steps = ['leak a signal', 'read the concentration', 'past a threshold: on together'];
    steps.forEach((s, i) => {
      const p = popAt(this.age, 0.35 + i * 0.25);
      if (p) pill(ctx, c, s, 380, 170 + i * 50, { bg: [c.s2, c.s5, c.s7][i], size: 15, align: 'left', ...p });
    });
    const p = popAt(this.age, 1.1);
    if (p) pill(ctx, c, 'quorum sensing', 500, 350, { bg: c.accent, size: 19, display: true, ...p });
  }

  // -- Beat 4: dawn -------------------------------------------------------------------

  _drawDawn(ctx, c, t) {
    drawMantle(ctx, c, { t });
    const n = this.nightCells();
    const nm = concFor(n, 0);
    const lit = nm >= THRESH_NM;
    const box = { x: 202, y: 288, rx: 122, ry: 84 };
    const inner = drawPouch(ctx, c, box, { nm, lit, t });
    this._dawnCloud.draw(ctx, c, inner, n, lit, Math.max(0.01, this._flushT));
    const flushing = this._flushT >= 0 && this._flushT < FLUSH_S;
    drawDuct(ctx, c, 330, 288, 386, 288, flushing ? 3 : 1, t);
    if (flushing) {
      const u = Math.min(1, this._flushT / FLUSH_S);
      pill(ctx, c, 'dawn', 202, 96, { bg: c.warning, size: 16, scale: 1 + 0.06 * Math.sin(t * 6) });
      const p = popAt(this._flushT, 0);
      pill(ctx, c, 'flushing out most of it', 202, 128, { bg: c.warning, size: 14, alpha: 1 - u * 0.4, ...p });
    } else if (this._night === 'small') {
      pill(ctx, c, 'dawn', 202, 96, { bg: c.warning, size: 16 });
      pill(ctx, c, 'a small colony again', 202, 128, { bg: c.accent, size: 15 });
    } else {
      pill(ctx, c, 'a full pouch, glowing', 202, 96, { bg: c.good, size: 16 });
      pill(ctx, c, 'the whole night', 202, 128, { bg: c.labelMuted, size: 14 });
    }
    pill(ctx, c, this._shown.night, 202, 452, { bg: lit ? c.good : c.labelMuted, size: 16 });
    pill(ctx, c, this._shown.lit, 202, 484, { bg: lit ? c.s7 : c.labelMuted, size: 15 });
    // The nightly round, down the right.
    drawCard(ctx, c, 396, 168, 268, 244);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('the nightly round', 412, 190);
    const step = this._flushT < 0 ? 1 : (this._flushT >= FLUSH_S ? 3 : 2);
    ROUND.forEach((r, i) => {
      const y = 226 + i * 48;
      const on = i <= step;
      ctx.beginPath();
      ctx.arc(424, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = on ? c.s2 : mix(c.bgSurface, c.stroke, 0.9);
      ctx.fill();
      if (i < ROUND.length - 1) {
        ctx.beginPath();
        ctx.moveTo(424, y + 9);
        ctx.lineTo(424, y + 39);
        ctx.lineWidth = 2;
        ctx.strokeStyle = alpha(c.stroke, 0.8);
        ctx.stroke();
      }
      ctx.fillStyle = i === step ? c.label : c.labelMuted;
      ctx.font = font(c, i === step ? 800 : 700, 15);
      ctx.textAlign = 'left';
      ctx.fillText(r.head, 444, y);
    });
  }
}
