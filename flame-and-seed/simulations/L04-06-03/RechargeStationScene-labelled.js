/**
 * RechargeStationScene-labelled - blk-l04-06-03-s03 (explain). The parts of the
 * coin named one beat at a time: ATP with three phosphates, the end phosphate
 * snapping off into water, ADP and a free phosphate, the fall that pays for one
 * small uphill step, the recharge that costs more than the coin is worth, a
 * till that holds only a few hundred of them, the cycle, and the last honest
 * paragraph about why the pieces sit lower apart.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 The coin   - adenine, sugar and three phosphates; the end one snaps off
 *                   into water and 30.5 kJ/mol of fall is left to pay for a step.
 *   1 Recharge   - the phosphate is pushed back on, uphill, for 61 kJ/mol: twice
 *                   the coin. The charger's own bigger fall, and what the charger
 *                   runs on is not drawn; that is Book V.
 *   2 The till   - a hundred coins and no charger: empty in 6.3 s, the same ones
 *                   over and over.
 *   3 The cycle  - the coin spends, the bigger fall recharges it, and the counter
 *                   reaches a million cycles in a second.
 *   4 Honest     - joined, the chain sits high; apart in water, the pieces sit
 *                   far lower, and breaking any bond costs.
 *
 * Canvas: the phosphate flying off, the water closing round it and the pool
 * counting are motion; every label is a chip, a number or a part tag.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, rr, pill, popAt, leader, font, mix, alpha, darken, lighten, drawWall, drawCard, drawCoin, drawShelf,
} from '../shared/HillKit.js';
import {
  L, Shop, ATP_FALL, CHARGE_KJ, EXPLAIN_RUN_S, TILL_LABEL, scaleNote, secs, whole, grouped,
  drawTill, drawPanel, drawTallPair, drawNumRow, drawRateRow, drawBar, drawNucleotide, drawWater,
  drawWaterField, drawLedge, drawArrow, arcArrow,
} from './RechargeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_ATP = 0, S_RECHARGE = 1, S_TILL = 2, S_LOOP = 3, S_HONEST = 4;
const TILL = { x: 24, y: 96, w: 204, h: 126 };
const STAGE_CHIP = ['the coin', 'the recharge', 'the till', 'the cycle', 'once more, honestly'];
const ODO = [0, 240000, 480000, 720000, 1000000];

export class RechargeStationSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: every beat's sequence ends, see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Adenosine triphosphate drawn as a base, a sugar and three phosphates. The end phosphate snaps off into water, ' +
    'leaving ADP and a free phosphate, and 30.5 kilojoules a mole of fall, which is enough for one small uphill ' +
    'step. Putting the phosphate back on costs 61 kilojoules a mole, twice the coin, and the charger runs on ' +
    'a bigger fall this scene does not draw: what that fall is made of comes later. ' +
    'A till of a hundred coins with no charger empties in 6.3 seconds. The pool cycles about a ' +
    'million times a second. And the chain sits high only because the pieces sit far lower apart in water.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Play it again' }];

  constructor(container, config) {
    super(container, config);
    this._t = 0;
    this._readT = 0;
    this._foundAge = -1;
    this._shop = new Shop({ rate: 'sprint', total: 100, runS: EXPLAIN_RUN_S });
    this._shown = this._read();
  }

  _read() {
    const s = this._shop;
    return { charged: s.charged, done: s.done, failed: s.failed, t: s.t };
  }

  enter(stage) {
    this._t = 0;
    this._readT = 0;
    this._foundAge = -1;
    this._shop = new Shop({ rate: 'sprint', total: 100, runS: EXPLAIN_RUN_S });
    if (stage === S_TILL) this._shop.run();
    this._shown = this._read();
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._t = 0;
      this._foundAge = -1;
      this._shop = new Shop({ rate: 'sprint', total: 100, runS: EXPLAIN_RUN_S });
      if (this.stage === S_TILL) this._shop.run();
      this._shown = this._read();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._t += d;
    if (this.stage === S_TILL) this._shop.step(d);
    // The readouts only tick while this beat is still doing something, so a
    // finished beat's numbers stop rather than drifting after the loop parks.
    if (this.busy()) {
      this._readT += d;
      if (this._readT >= 1) { this._readT = 0; this._shown = this._read(); }
    }
    if (this._foundAge >= 0) this._foundAge += d;
    if (this._foundAge < 0 && this.stage === S_LOOP && this._t >= 4) {
      this._foundAge = 0;
      this.celebrate(215, 250, 30);
    }
  }

  busy() {
    const t = this._t;
    if (this.stage === S_TILL) return this._shop.on;
    if (this.stage === S_ATP) return t < 3.0;
    if (this.stage === S_RECHARGE) return t < 3.2;
    if (this.stage === S_LOOP) return t < 4.6;
    return t < 2.6;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    if (st === S_ATP) this._drawCoin(ctx, c, t);
    else if (st === S_RECHARGE) this._drawRecharge(ctx, c, t);
    else if (st === S_TILL) this._drawTill(ctx, c, t);
    else if (st === S_LOOP) this._drawCycle(ctx, c, t);
    else this._drawHonest(ctx, c, t);
    pill(ctx, c, STAGE_CHIP[st], 16, L.top, { bg: c.s5, size: 15, align: 'left' });
  }

  // -- beat 0: the coin, and the end phosphate snapping off ---------------------------

  _drawCoin(ctx, c, t) {
    const t0 = this._t;
    const free = Math.max(0, Math.min(1, (t0 - 0.7) / 0.9));
    const ease = free * free * (3 - 2 * free);
    const mx = 185, my = 200, ms = 1.45;
    drawWaterField(ctx, c, 30, 116, 340, 52, 9, 7);
    drawNucleotide(ctx, c, mx, my, ms, { n: 3, free: ease });
    // the part tags, on a row under the molecule with dashed leaders
    const tags = [[102, 'base', -56], [176, 'sugar', -14], [266, 'phosphate', 16]];
    for (const [tx, name, lx] of tags) {
      leader(ctx, tx, 334, mx + lx * ms, my + 22, alpha(c.labelMuted, 0.85));
      pill(ctx, c, name, tx, 350, { bg: c.labelMuted, size: 14 });
    }
    if (free > 0.05) {
      pill(ctx, c, 'ADP', 190, 110, { bg: c.s1, size: 15 });
      pill(ctx, c, 'P', 288, 110, { bg: c.warning, size: 15 });
      const q = popAt(t0, 0.9);
      if (q) {
        const px = mx + 90 * ms, py = my + 30 * ms;
        leader(ctx, px + 18, py, 430, 152, alpha(c.warning, 0.8));
        pill(ctx, c, '30.5 kJ/mol, a coin', px + 6, py + 36, { bg: c.warning, size: 14, ...q });
      }
    } else {
      pill(ctx, c, 'ATP', 200, 110, { bg: c.s1, size: 15 });
    }
    // the fall, and the one small step it pays for
    drawPanel(ctx, c, 'the fall pays for', { x: 430, y: 62, w: 234, h: 214 });
    drawRateRow(ctx, c, 446, 108, 202, { label: 'the coin', value: ATP_FALL, max: ATP_FALL, col: c.warning, unit: 'kJ/mol' });
    drawRateRow(ctx, c, 446, 162, 202, {
      label: 'one small step', value: ATP_FALL * 0.3, max: ATP_FALL, col: c.s1,
      mark: ATP_FALL, markCol: c.label, showValue: false,
    });
    pill(ctx, c, 'the rest: heat', 547, 226, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'step: not to scale', 547, 302, { bg: c.labelMuted, size: 14 });
    if (t0 > 2.1) {
      const q = popAt(t0, 2.1);
      if (q) pill(ctx, c, 'joined by coupling', 200, 470, { bg: c.good, size: 15, ...q });
    }
  }

  // -- beat 1: the recharge, which costs more than the coin ----------------------------

  _drawRecharge(ctx, c, t) {
    const t0 = this._t;
    const back = Math.max(0, Math.min(1, (t0 - 0.7) / 0.9));
    const free = 1 - back * back * (3 - 2 * back);
    const mx = 185, my = 200, ms = 1.45;
    drawWaterField(ctx, c, 30, 116, 340, 52, 9, 7);
    drawNucleotide(ctx, c, mx, my, ms, { n: 3, free });
    if (free > 0.05) {
      pill(ctx, c, 'ADP', 190, 110, { bg: c.s1, size: 15 });
      drawArrow(ctx, c, 300, 230, 42, false, alpha(c.s4, 0.9), 5);
      pill(ctx, c, 'P pushed back on', 300, 156, { bg: c.warning, size: 14 });
    } else {
      pill(ctx, c, 'ATP', 200, 110, { bg: c.s1, size: 15 });
    }
    drawArrow(ctx, c, 332, 264, 48, true, c.s7, 6);
    pill(ctx, c, 'uphill', 332, 300, { bg: c.s7, size: 15 });
    // a bigger fall than the coin's, drawn as a plain comparison
    drawPanel(ctx, c, 'a bigger fall', { x: 430, y: 62, w: 234, h: 214 });
    drawRateRow(ctx, c, 446, 108, 202, { label: 'the coin', value: ATP_FALL, max: CHARGE_KJ, col: c.warning, unit: 'kJ/mol' });
    drawRateRow(ctx, c, 446, 162, 202, { label: 'the recharge', value: CHARGE_KJ, max: CHARGE_KJ, col: c.s7, mark: ATP_FALL, markCol: c.label, unit: 'kJ/mol' });
    pill(ctx, c, 'twice the coin', 547, 226, { bg: c.s7, size: 14 });
    pill(ctx, c, 'step: not to scale', 547, 302, { bg: c.labelMuted, size: 14 });
    // what the charger runs on is a hole in this picture, and it stays a hole
    rr(ctx, 60, 392, 130, 56, 9);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, '?', 125, 414, { bg: c.labelMuted, size: 18 });
    pill(ctx, c, 'the fuel: comes later', 300, 420, { bg: c.labelMuted, size: 14 });
  }

  // -- beat 2: the till, and the rate that would empty it -----------------------------

  _drawTill(ctx, c, t) {
    const s = this._shop;
    const sh = this._shown;
    drawShelf(ctx, c, 16, 240, TILL.y + TILL.h);
    drawTill(ctx, c, { box: TILL, total: 100, charged: sh.charged, title: TILL_LABEL.hundred, note: scaleNote(100) });
    // the same hundred coins, spending and recharging, all the time
    for (let i = 0; i < 5; i++) {
      const k = (t * 0.6 + i / 5) % 1;
      drawCoin(ctx, c, 76 + i * 72, 322, 28, k < 0.5);
    }
    arcArrow(ctx, 352, 268, 60, 268, 52, alpha(c.accent, 0.9), 4);
    pill(ctx, c, 'the same hundred', 208, 392, { bg: c.labelMuted, size: 15 });
    drawPanel(ctx, c, 'if the charger stopped', { x: 400, y: 62, w: 264, h: 152 });
    pill(ctx, c, 'job rate: sprint', 648, 92, { bg: c.s1, size: 14, align: 'right' });
    drawTallPair(ctx, c, 416, 120, 232, {
      rows: [{ label: 'till empty at', value: secs(100 / s.jobRate), col: c.warning }],
      u: sh.charged / 100, colA: c.warning, colB: mix(c.bgSurface, c.labelMuted, 0.5),
      note: 'a few hundred coins at most',
    });
    drawPanel(ctx, c, 'this drain', { x: 400, y: 226, w: 264, h: 130 });
    drawNumRow(ctx, c, 416, 262, 232, 'jobs done', String(whole(sh.done)), c.good);
    drawNumRow(ctx, c, 416, 294, 232, 'coins left', String(whole(sh.charged)), c.warning);
    drawNumRow(ctx, c, 416, 326, 232, 'shop clock', secs(sh.t), c.label, 18);
    if (s.finished && s.emptyAt != null) {
      const q = popAt(s.t, 0);
      if (q) pill(ctx, c, 'empty in 6.3 s', 532, 424, { bg: c.warning, size: 15, ...q });
      pill(ctx, c, 'no saving up', 532, 472, { bg: c.bad, size: 15 });
    } else {
      pill(ctx, c, 'watch the till', 532, 448, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- beat 3: spend, recharge, repeat -------------------------------------------------

  _drawCycle(ctx, c, t) {
    const t0 = this._t;
    // the same coin, in the middle, bright and dim on the beat
    const k = t0 * 0.6;
    // the coin comes back charged on the beat the pool finishes, so the resolve
    // moment shows a charged coin
    const spent = t0 < 4 && (k % 1) < 0.5;
    drawCoin(ctx, c, 215, 252, 36, spent);
    pill(ctx, c, 'ATP', 215, 192, { bg: c.s1, size: 15 });
    // the one small step it pays for: a block on a low block, and a lift
    rr(ctx, 44, 312, 58, 16, 4);
    ctx.fillStyle = darken(mix(c.s6, c.bgSurface, 0.2), 0.35);
    ctx.fill();
    rr(ctx, 46, 310, 54, 15, 4);
    ctx.fillStyle = mix(c.s6, c.bgSurface, 0.2);
    ctx.fill();
    rr(ctx, 52, 288, 30, 18, 4);
    ctx.fillStyle = darken(c.s1, 0.35);
    ctx.fill();
    rr(ctx, 54, 286, 26, 17, 4);
    ctx.fillStyle = c.s1;
    ctx.fill();
    drawArrow(ctx, c, 68, 272, 30, true, c.s1, 5);
    pill(ctx, c, 'spend', 80, 214, { bg: c.s1, size: 15 });
    // The charger's own fall, which is what pays for the recharge: a thick arrow
    // with three chevrons beside it, so it reads as more than the coin's own fall.
    // It comes DOWN. The push back on is a separate arrow, and it goes up.
    drawArrow(ctx, c, 344, 200, 44, false, c.s7, 8);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(370, 208 + i * 13);
      ctx.lineTo(382, 216 + i * 13);
      ctx.lineTo(370, 224 + i * 13);
      ctx.strokeStyle = alpha(c.s7, 0.8);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    pill(ctx, c, 'the bigger fall', 352, 166, { bg: c.s7, size: 15 });
    // and the push back on, which costs more than the coin was worth: an up
    // arrow of its own, so the recharge never reads as energy handed back
    drawArrow(ctx, c, 400, 320, 44, true, c.s7, 6);
    pill(ctx, c, 'recharge, uphill', 400, 352, { bg: c.s7, size: 14 });
    // the three arrows of the cycle
    arcArrow(ctx, 100, 236, 176, 226, -26, c.s1, 5);
    arcArrow(ctx, 254, 226, 330, 236, -26, c.s7, 5);
    arcArrow(ctx, 352, 330, 80, 330, 84, c.labelMuted, 4);
    pill(ctx, c, 'and round again', 216, 440, { bg: c.labelMuted, size: 15 });
    // the pool, counting. The counter is a RATE: how many times the same coins
    // go round in one second. It is not a count of the coins themselves, which
    // is why nothing here claims how many ATP a cell holds.
    drawPanel(ctx, c, 'the pool', { x: 432, y: 74, w: 232, h: 128 });
    const n = ODO[Math.min(ODO.length - 1, Math.floor(t0))];
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('cycles, one second', 448, 112);
    ctx.fillStyle = n >= 1000000 ? c.good : c.label;
    ctx.font = font(c, 800, 30, true);
    ctx.fillText(grouped(n), 448, 148);
    drawBar(ctx, c, 448, 174, 200, 14, { value: n, max: 1000000, col: n >= 1000000 ? c.good : c.s5 });
    if (n >= 1000000) {
      const q = popAt(this._foundAge, 0);
      if (q) pill(ctx, c, 'a million times a second', 548, 322, { bg: c.good, size: 15, ...q });
    } else {
      pill(ctx, c, 'counting', 548, 322, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    const q2 = popAt(t0, 1.1);
    if (q2) pill(ctx, c, 'ATP is a coin', 548, 428, { bg: c.warning, size: 15, ...q2 });
    const q3 = popAt(t0, 1.9);
    if (q3) pill(ctx, c, 'recharge: a bigger fall', 548, 472, { bg: c.s7, size: 14, ...q3 });
  }

  // -- beat 4: once more, honestly ---------------------------------------------------

  _drawHonest(ctx, c, t) {
    const t0 = this._t;
    // one shelf, high on the left and low on the right: the joined chain sits on
    // the high one, the two pieces sit on the low one in their water
    const shelf = drawLedge(ctx, c, 40, 168, 600, 132, mix(c.labelMuted, c.bgSurface, 0.4));
    drawNucleotide(ctx, c, 172, 144, 1.15, { n: 3, free: 0 });
    pill(ctx, c, 'ATP: three phosphates', 172, 100, { bg: c.warning, size: 15 });
    drawWaterField(ctx, c, 348, 232, 280, 58, 11, 3);
    drawNucleotide(ctx, c, 440, 276, 1.15, { n: 2, free: 0 });
    phosphateLone(ctx, c, 546, 288, 11);
    pill(ctx, c, 'joined: high', 172, 246, { bg: c.s1, size: 15 });
    pill(ctx, c, 'apart in water: far lower', 476, 376, { bg: c.s7, size: 15 });
    // the drop between the two states, and what it costs to go back
    ctx.save();
    ctx.strokeStyle = alpha(c.warning, 0.85);
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(338, shelf.hi);
    ctx.lineTo(338, 226);
    ctx.stroke();
    ctx.restore();
    drawArrow(ctx, c, 338, 232, 54, false, c.warning, 5);
    drawArrow(ctx, c, 292, 288, 48, true, c.s4, 5);
    pill(ctx, c, 'pushing it back: uphill', 214, 404, { bg: c.s4, size: 14 });
    pill(ctx, c, 'breaking a bond costs', 158, 452, { bg: c.warning, size: 15 });
    const q = popAt(t0, 1.0);
    if (q) pill(ctx, c, 'water grips the charges', 476, 452, { bg: c.s7, size: 15, ...q });
    // the same two numbers, so the picture and the sizes agree
    drawPanel(ctx, c, 'the same fall, both ways', { x: 400, y: 76, w: 264, h: 132 });
    drawRateRow(ctx, c, 416, 116, 232, { label: 'the fall', value: ATP_FALL, max: CHARGE_KJ, col: c.warning, unit: 'kJ/mol' });
    drawRateRow(ctx, c, 416, 166, 232, { label: 'pushing back', value: CHARGE_KJ, max: CHARGE_KJ, col: c.s7, unit: 'kJ/mol' });
  }
}

/** A loose phosphate bead, for the honest beat's free piece. */
function phosphateLone(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.16, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, r * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.warning, 0.6);
    ctx.fill();
  }
}
