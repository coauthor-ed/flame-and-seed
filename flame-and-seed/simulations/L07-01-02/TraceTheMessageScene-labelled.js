/**
 * TraceTheMessageScene-labelled - blk-l07-01-02-s03 (explain). The relay the
 * observe scene traced, one paragraph at a time: the gland and the blood, the
 * fit at the wall and the ring of ATP, the chain of phosphate-adding folds with
 * the switch that stops the bank taking deposits, and then the same messenger
 * in a heart cell ending somewhere else.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Hormone - the gland, the blood river and the liver cell: a signal made by
 *                a gland and carried by the blood to cells elsewhere.
 *   1 Ring    - adrenaline fits the receptor; the enzyme in the wall bends ATP
 *                into a ring: cyclic AMP, hundreds a second.
 *   2 Chain   - cyclic AMP fits a pocket on protein kinase A; a phosphate per
 *                step; the last fold is glycogen phosphorylase clipping the bank,
 *                and the same phosphates switch glycogen synthase off.
 *   3 Heart   - the same adrenaline, a receptor of the same kind, and cyclic AMP
 *                in a heart cell, with different enzymes downstream: the muscle
 *                beats harder.
 *   4 Sum     - the summary line as a row of five chips.
 *
 * Canvas: rings streaming, folds opening, glucose beads leaving, a heart beating.
 * Labels are chips only. One live control replays the chain.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, leader, drawCard, drawWall, drawShelf, font, mix, darken } from '../shared/StoryKit.js';
import {
  Relay, drawBody, drawRiver, drawMembrane, drawReceptor, drawCyclase, drawCAMP,
  drawRelay, drawBank, drawSugar, drawHeart, drawCellCircle, drawTestRow, drawP, smooth,
} from './SignalKit.js';

const S_HORMONE = 0, S_RING = 1, S_CHAIN = 2, S_HEART = 3, S_SUM = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_HORMONE, dwellMs: null }],
  [{ idx: S_RING, dwellMs: null }],
  [{ idx: S_CHAIN, dwellMs: null }],
  [{ idx: S_HEART, dwellMs: null }],
  [{ idx: S_SUM, dwellMs: null }],
];

const CHAIN_X = [96, 226, 356, 486];
const CHAIN_Y = 176;
const NAME_ROW = [244, 282];
const NAMES = ['cyclic AMP', 'protein kinase A', 'phosphorylase kinase', 'glycogen phosphorylase'];
const LINK_COL = ['', 's1', 's5', 's4'];
const CELLS = [
  { x: 176, y: 268, r: 100, kind: 'liver', name: 'liver cell', ends: 'sugar out' },
  { x: 504, y: 268, r: 100, kind: 'heart', name: 'heart cell', ends: 'beats harder' },
];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;

export class TraceTheMessageSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The signal, one paragraph at a time. A gland makes adrenaline and the blood carries it to the liver cell in ' +
    'seconds. Adrenaline fits a receptor; the enzyme built into the wall snips two phosphates off ATP and closes the last one into a ring, cyclic AMP, ' +
    'hundreds of them a second. Cyclic AMP fits a pocket on protein kinase A, which puts a phosphate on other ' +
    'enzymes; one of those, phosphorylase kinase, puts a phosphate on glycogen phosphorylase, which clips the ' +
    'sugar bank, and the same phosphates switch glycogen synthase off so the bank stops taking deposits. In a ' +
    'heart cell the same adrenaline finds a receptor of the same kind and the same cyclic AMP, but different '
    + 'enzymes downstream, so the muscle beats harder.';

  static CONTROLS = [{ type: 'button', id: 'replay', label: 'Replay the chain' }];

  constructor(container, config) {
    super(container, config);
    this._relay = new Relay();
    this._auto = -1;          // seconds until the replay fires its next step
    this._sumAge = -1;
    this._heartAge = -1;
  }

  enter(stage) {
    this._relay.reset();
    this._auto = -1;
    this._sumAge = -1;
    this._heartAge = -1;
  }

  isControlHidden() { return this.stage !== S_CHAIN; }

  isControlDisabled() { return this._relay.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') this._auto = 0.4;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_CHAIN || this._relay.busy) return;
    this._auto = -1;
    for (let i = 0; i < CHAIN_X.length; i++) {
      if (Math.hypot(p.x - CHAIN_X[i], p.y - CHAIN_Y) < 48) { this._relay.tap(i); return; }
    }
  }

  update(d) {
    if (this._auto >= 0) {
      this._auto -= d;
      if (this._auto <= 0) {
        this._auto = this._relay.at < 4 ? 0.72 : -1;
        this._relay.tap(this._relay.at);
      }
    }
    this._relay.step(d);
    if (this.stage === S_HEART && this._heartAge < 0 && this.age > 1.5) {
      this._heartAge = 0;
      this.celebrate(CELLS[1].x, CELLS[1].y - 46, 24);
    }
    if (this.stage === S_SUM && this._sumAge < 0 && this.age > 1.1) {
      this._sumAge = 0;
      this.celebrate(340, 300, 30);
    }
    if (this._sumAge >= 0) this._sumAge += d;
    if (this._heartAge >= 0) this._heartAge += d;
  }

  busy() {
    return this._relay.busy || this._auto >= 0
      || (this._sumAge >= 0 && this._sumAge < 1.2)
      || (this._heartAge >= 0 && this._heartAge < 1.2)
      || (this.stage === S_HEART && this.age < 3.4);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 470);
    if (this.stage === S_HORMONE) this._drawHormone(ctx, c, t);
    else if (this.stage === S_RING) this._drawRing(ctx, c, t);
    else if (this.stage === S_CHAIN) this._drawChain(ctx, c, t);
    else if (this.stage === S_HEART) this._drawHeartBeat(ctx, c, t);
    else this._drawSum(ctx, c, t);
  }

  // -- beat 0: the gland, the blood, the cell ---------------------------------------------------------

  _drawHormone(ctx, c, t) {
    drawCard(ctx, c, 18, 44, 300, 440);
    pill(ctx, c, 'the body map', 30, 44, { bg: c.labelMuted, size: 14, align: 'left' });
    drawBody(ctx, c, 146, 248, 0.88, t, { rate: 1, frac: 1, glandHot: true });
    drawRiver(ctx, c, 146, 248, 0.88);
    pill(ctx, c, 'the gland', 262, 240, { bg: c.warning, size: 14 });
    leader(ctx, 240, 244, 188, 288, c.warning, 0.9);
    pill(ctx, c, 'adrenaline', 262, 320, { bg: c.flame, size: 14 });
    leader(ctx, 236, 320, 174, 321, c.flame, 0.9);
    pill(ctx, c, 'liver cell', 70, 250, { bg: c.s6, size: 14 });
    leader(ctx, 80, 256, 116, 272, c.s6, 0.9);
    pill(ctx, c, 'reaches it in seconds', 168, 456, { bg: c.accent, size: 15 });

    drawCard(ctx, c, 336, 44, 326, 440);
    pill(ctx, c, 'a hormone', 348, 44, { bg: c.labelMuted, size: 14, align: 'left' });
    const rows = [
      { label: 'made by a gland', at: 118 },
      { label: 'carried by the blood', at: 186 },
      { label: 'lands on other cells', at: 254 },
    ];
    for (const r of rows) drawTestRow(ctx, c, 348, r.at, 302, 54, { label: r.label, mark: 'yes', live: false });
    const p = popAt(this.age, 0.5);
    if (p) pill(ctx, c, 'this one: adrenaline', 499, 344, { bg: c.good, size: 16, ...p });
    pill(ctx, c, 'a gland sends, the blood carries', 499, 410, { bg: c.labelMuted, size: 14 });
  }

  // -- beat 1: the ring made out of ATP ---------------------------------------------------------------

  _drawRing(ctx, c, t) {
    drawCard(ctx, c, 18, 44, 396, 440);
    const m = { x0: 44, x1: 388, y: 210, h: 54 };
    rr(ctx, m.x0 - 10, m.y - 132, m.x1 - m.x0 + 20, 132, 10);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.16);
    ctx.fill();
    rr(ctx, m.x0 - 10, m.y + m.h, m.x1 - m.x0 + 20, 182, 10);
    ctx.fillStyle = mix(c.bgSurface, c.broth, 0.09);
    ctx.fill();
    drawMembrane(ctx, c, m);
    drawReceptor(ctx, c, 118, m.y, m.h, { fit: 1, inside: 1, scale: 1.2 });
    drawAdrenalineHere(ctx, c, 118, m.y - 32, t);
    drawCyclase(ctx, c, 300, m.y, m.h, 1, t);
    pill(ctx, c, 'in the blood', 216, 96, { bg: c.s1, size: 15 });
    pill(ctx, c, 'an enzyme in the wall', 300, 130, { bg: c.s3, size: 14 });
    leader(ctx, 300, 144, 300, 180, c.s3, 0.9);
    const bend = clamp01((this.age - 0.3) / 0.9);
    drawBentATP(ctx, c, 190, 344, 1.15, bend, c);
    drawCAMP(ctx, c, 306, 352, 1.7, t);
    pill(ctx, c, 'ATP', 186, 300, { bg: c.s1, size: 14 });
    pill(ctx, c, 'cyclic AMP', 300, 300, { bg: c.warning, size: 14 });
    pill(ctx, c, 'a ring bent out of ATP', 216, 428, { bg: c.s3, size: 16 });
    pill(ctx, c, 'hundreds a second', 216, 464, { bg: c.labelMuted, size: 14 });

    drawCard(ctx, c, 430, 44, 232, 440);
    pill(ctx, c, 'the first messenger', 442, 44, { bg: c.labelMuted, size: 14, align: 'left' });
    const rows = [
      { label: 'a sugar', at: 116 },
      { label: 'a base', at: 184 },
      { label: 'a phosphate', at: 252 },
      { label: 'a small ring', at: 320 },
    ];
    for (const r of rows) drawTestRow(ctx, c, 446, r.at, 200, 54, { label: r.label, mark: 'yes', live: false });
    const p = popAt(this.age, 1.2);
    if (p) pill(ctx, c, 'cyclic AMP', 546, 398, { bg: c.good, size: 16, ...p });
    pill(ctx, c, 'the relay starts here', 546, 450, { bg: c.labelMuted, size: 14 });
  }

  // -- beat 2: the chain, and the switch that stops the deposits --------------------------------------

  _drawChain(ctx, c, t) {
    const r = this._relay;
    drawCard(ctx, c, 18, 44, 644, 282);
    pill(ctx, c, 'the relay', 30, 44, { bg: c.labelMuted, size: 14, align: 'left' });
    for (let i = 0; i < 4; i++) {
      const x = CHAIN_X[i];
      if (i === 0) drawCAMP(ctx, c, x, CHAIN_Y - 4, 1.6, t);
      else drawRelay(ctx, c, x, CHAIN_Y, { on: r.on[i], phos: r.phos[i], t, col: c[LINK_COL[i]] });
      const col = i === 0 ? c.s3 : c[LINK_COL[i]];
      pill(ctx, c, NAMES[i], x, NAME_ROW[i % 2], { bg: r.on[i] ? col : c.labelMuted, size: 14 });
    }
    if (r.fly >= 0) {
      const a = CHAIN_X[r.fly - 1], b = CHAIN_X[r.fly];
      const e = smooth(Math.min(1, r.flyT / 0.62));
      drawP(ctx, c, a + (b - a) * e, CHAIN_Y - Math.sin(e * Math.PI) * 34, 8);
    }
    drawBank(ctx, c, 600, 172, 1 - r.pouring);
    pill(ctx, c, 'the bank', 600, 244, { bg: r.pouring > 0.2 ? c.good : c.labelMuted, size: 14 });
    for (const b of r.out) {
      ctx.save();
      ctx.globalAlpha *= Math.max(0, 1 - b.life / b.max);
      drawSugar(ctx, c, b.x, b.y, 9);
      ctx.restore();
    }
    if (r.at < 4) {
      pill(ctx, c, 'tap a fold', CHAIN_X[r.at], 104, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }

    drawCard(ctx, c, 18, 344, 644, 140);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 38, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${r.added}`, 100, 390);
    pill(ctx, c, 'phosphates added', 238, 390, { bg: c.warning, size: 15 });
    pill(ctx, c, 'a phosphate, every step', 515, 390, { bg: c.good, size: 15 });
    drawRelay(ctx, c, 100, 452, { on: 0, phos: r.at >= 2 ? 1 : 0, t, col: c.s6, scale: 0.55 });
    pill(ctx, c, r.at >= 2 ? 'glycogen synthase: off' : 'glycogen synthase', 255, 452, {
      bg: r.at >= 2 ? c.bad : c.labelMuted, size: 14,
    });
  }

  // -- beat 3: the same messenger, a different ending ------------------------------------------------

  _drawHeartBeat(ctx, c, t) {
    for (const cell of CELLS) {
      drawCard(ctx, c, cell.x - 108, 60, 216, 400);
      drawCellCircle(ctx, c, cell.x, cell.y, cell.r);
      pill(ctx, c, cell.name, cell.x, 82, { bg: c.labelMuted, size: 15 });
      drawReceptor(ctx, c, cell.x, cell.y - cell.r + 10, 30, { fit: 1, inside: 1, scale: 0.62 });
      if (cell.kind === 'liver') {
        drawCAMP(ctx, c, cell.x - 40, cell.y - 34, 1.15, t);
        drawBank(ctx, c, cell.x, cell.y + 56, 0.5);
        for (let i = 0; i < 5; i++) {
          const u = (t * 0.45 + i / 5) % 1;
          drawSugar(ctx, c, cell.x - 58 - u * 44, cell.y + 44 - u * 34, 7 - u * 3);
        }
      } else {
        drawCAMP(ctx, c, cell.x + 40, cell.y - 34, 1.15, t);
        drawHeart(ctx, c, cell.x, cell.y + 46, 38, 3, t);
      }
      pill(ctx, c, cell.ends, cell.x, 424, { bg: cell.kind === 'liver' ? c.broth : c.s6, size: 15 });
    }
    pill(ctx, c, 'same adrenaline', CELLS[0].x, 32, { bg: c.flame, size: 14 });
    pill(ctx, c, 'same cyclic AMP', CELLS[1].x, 32, { bg: c.warning, size: 14 });
    pill(ctx, c, 'same start', 340, 240, { bg: c.good, size: 14 });
    leader(ctx, 312, 246, CELLS[0].x + 74, 214, c.good, 0.8);
    leader(ctx, 368, 246, CELLS[1].x - 74, 214, c.good, 0.8);
    pill(ctx, c, 'different', 340, 330, { bg: c.accent, size: 14 });
    leader(ctx, 366, 320, CELLS[1].x - 56, 300, c.accent, 0.8);
  }

  // -- beat 4: the summary ---------------------------------------------------------------------------

  _drawSum(ctx, c, t) {
    drawCard(ctx, c, 18, 44, 644, 420);
    pill(ctx, c, 'the whole relay', 30, 44, { bg: c.labelMuted, size: 14, align: 'left' });
    const steps = [
      { x: 92, name: 'adrenaline', col: c.flame },
      { x: 220, name: 'cyclic AMP', col: c.warning },
      { x: 348, name: 'kinases', col: c.s1 },
      { x: 476, name: 'phosphorylase', col: c.s4 },
      { x: 604, name: 'sugar out', col: c.broth },
    ];
    steps.forEach((s, i) => {
      const p = popAt(this.age, 0.2 + i * 0.18);
      if (!p) return;
      ctx.save();
      ctx.globalAlpha *= p.alpha;
      if (i === 0) drawAdrenalineHere(ctx, c, s.x, 172, t, 1.5);
      else if (i === 1) drawCAMP(ctx, c, s.x, 172, 1.6, t);
      else if (i === 4) drawSugar(ctx, c, s.x, 172, 21);
      else drawRelay(ctx, c, s.x, 172, { on: 1, phos: 1, t, col: s.col });
      pill(ctx, c, s.name, s.x, 234, { bg: s.col, size: 14, ...p });
      if (i < steps.length - 1) {
        ctx.beginPath();
        ctx.moveTo(s.x + 40, 172);
        ctx.lineTo(s.x + 62, 172);
        ctx.strokeStyle = c.labelMuted;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    });
    const p2 = popAt(this.age, 1.15);
    if (p2) pill(ctx, c, 'a phosphate at every step', 340, 294, { bg: c.warning, size: 16, ...p2 });
    const p3 = popAt(this.age, 1.55);
    if (p3) pill(ctx, c, 'the bank pays out', 340, 338, { bg: c.good, size: 16, ...p3 });
    const p4 = popAt(this.age, 1.95);
    if (p4) pill(ctx, c, 'same messenger, different cells', 340, 394, { bg: c.accent, size: 16, ...p4 });
    pill(ctx, c, 'one hormone, from a gland above the kidney', 340, 440, { bg: c.labelMuted, size: 14 });
  }
}

/** Adrenaline, drawn with a face, sitting where a receptor would hold it. */
function drawAdrenalineHere(ctx, c, x, y, t, s = 1) {
  const col = c.flame;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const wob = 1 + 0.05 * Math.sin(t * 4);
  ctx.scale(wob, wob);
  ctx.beginPath();
  ctx.arc(0, 3, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-4, -5, 4, 2.4, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = mix(col, c.warning, 0.55);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sgn * 3.8, -1, 2.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.68);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 4, 3.4, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.strokeStyle = darken(col, 0.62);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** ATP drawn as a chain of three phosphates, bending until the tail closes back onto the sugar. */
function drawBentATP(ctx, c, x, y, s, bend) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const open = [[24, 10], [44, 2], [63, -8]];
  const shut = [[14, 7], [2, 15], [-11, 11]];
  const pts = open.map((p, i) => ({ x: lerp(p[0], shut[i][0], bend), y: lerp(p[1], shut[i][1], bend) }));
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (const p of pts) ctx.quadraticCurveTo((pts[0].x + p.x) / 2 + 4, (pts[0].y + p.y) / 2 + 6, p.x, p.y);
  ctx.strokeStyle = c.s2;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const p of pts) drawP(ctx, c, p.x, p.y, 6);
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * 12, py = Math.sin(a) * 12;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = c.s3;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-4, -25, 9, 0, Math.PI * 2);
  ctx.fillStyle = c.s5;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(-3, -17);
  ctx.strokeStyle = c.s3;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}
